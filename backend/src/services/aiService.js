import crypto from 'crypto';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import { runDemoInitialAnalysis, runDemoResponseComparison } from './demoDataService.js';
import { evaluateFeasibility } from './feasibilityService.js';

function uid(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex')}`;
}

export function getActiveAiProvider() {
  if (env.aiMode === 'demo') {
    return { mode: 'demo', provider: 'demo', model: 'BriefReady Demo Analyzer' };
  }
  if (env.aiMode === 'gemini' || (env.aiMode === 'auto' && env.geminiApiKey)) {
    if (!env.geminiApiKey) {
      return { mode: 'demo', provider: 'demo', model: 'BriefReady Demo Analyzer (GEMINI_API_KEY missing)' };
    }
    return { mode: 'live', provider: 'gemini', model: env.geminiModel };
  }
  if (env.aiMode === 'groq' || (env.aiMode === 'auto' && env.groqApiKey)) {
    if (!env.groqApiKey) {
      return { mode: 'demo', provider: 'demo', model: 'BriefReady Demo Analyzer (GROQ_API_KEY missing)' };
    }
    return { mode: 'live', provider: 'groq', model: env.groqModel };
  }
  return { mode: 'demo', provider: 'demo', model: 'BriefReady Demo Analyzer (No API key set)' };
}

function parseModelJson(rawText, providerLabel) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new HttpError(502, `${providerLabel} returned invalid JSON.`);
  }
}

async function callGeminiJson(prompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new HttpError(502, `Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const rawText = parts
    .filter((part) => !part?.thought && typeof part?.text === 'string')
    .map((part) => part.text)
    .join('')
    .trim();
  if (!rawText) {
    throw new HttpError(502, 'Gemini API returned an empty response.');
  }

  return parseModelJson(rawText, 'Gemini API');
}

async function callGroqJson(prompt) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.groqApiKey}`,
    },
    body: JSON.stringify({
      model: env.groqModel,
      temperature: 0.15,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are BriefReady, a precise software scoping assistant. Return strictly valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new HttpError(502, `Groq API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const rawText = data?.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new HttpError(502, 'Groq API returned an empty response.');
  }

  return parseModelJson(rawText, 'Groq API');
}

async function callStructuredLlm(prompt, provider) {
  if (provider === 'gemini') return callGeminiJson(prompt);
  if (provider === 'groq') return callGroqJson(prompt);
  throw new HttpError(500, `Unsupported AI provider: ${provider}`);
}

function buildInitialAnalysisPrompt({ projectName, clientName, originalRequest, teamContext }) {
  return `Analyze the following informal client project request and return a strictly structured JSON object.

RULES:
1. NEVER invent client facts or present AI assumptions as CONFIRMED requirements.
2. Classify each extracted requirement as:
   - "CONFIRMED": Explicitly and clearly stated by the client.
   - "UNCLEAR": Mentioned by the client, but vague or ambiguous and needs clarification.
   - "MISSING": Important project detail NOT provided by the client.
3. For CONFIRMED and UNCLEAR items, "sourceQuote" MUST be an exact verbatim substring copied from the client request below so the UI can highlight it. For MISSING items, "sourceQuote" MUST be "".
4. For UNCLEAR items, fill "clarificationReason" explaining specifically why that phrase is ambiguous.
5. Keep "suggestions" (optional improvements) strictly separate from confirmed client requirements.
6. In "risks" and "feasibility", do NOT invent timeline, budget, or team facts that were not provided. Explicitly list missing info.

PROJECT NAME: ${projectName}
CLIENT NAME: ${clientName || 'Not provided'}
DEVELOPER/TEAM CONTEXT: ${JSON.stringify(teamContext || {})}

ORIGINAL CLIENT REQUEST:
"""
${originalRequest}
"""

Return JSON matching this exact shape:
{
  "summary": "string",
  "requirements": [
    {
      "reqId": "REQ-1",
      "title": "string",
      "explanation": "string",
      "sourceQuote": "exact substring from ORIGINAL CLIENT REQUEST or empty string for MISSING",
      "clarificationReason": "string",
      "classification": "CONFIRMED | UNCLEAR | MISSING"
    }
  ],
  "risks": [
    {
      "title": "string",
      "category": "scope | deadline | complexity | team | dependencies | resources | constraints",
      "severity": "low | medium | high",
      "explanation": "string",
      "evidenceQuote": "exact substring or empty string"
    }
  ],
  "feasibility": {
    "status": "achievable | at_risk | insufficient_info | unrealistic",
    "score": 0,
    "summary": "string",
    "concerns": ["string"],
    "missingInfo": ["string"],
    "breakdown": [
      {
        "factor": "Scope Clarity | Timeline vs. Complexity | Team Capacity | Technical Skills | Tools & Resources",
        "status": "strong | moderate | risk | missing",
        "score": 0,
        "detail": "string"
      }
    ]
  },
  "suggestions": [
    {
      "title": "string",
      "category": "feature | usability | architecture | security | process",
      "description": "string",
      "rationale": "string"
    }
  ],
  "clientQuestions": [
    {
      "priority": "high | medium | low",
      "relatedRequirementId": "REQ-...",
      "question": "string",
      "reason": "string"
    }
  ],
  "draftClientMessage": "professional email/message ready to send to the client",
  "brief": {
    "overview": "string",
    "objectives": ["string"],
    "features": ["string"],
    "deliverables": ["string"],
    "technicalRequirements": ["string"],
    "deadlines": "string",
    "responsibilities": "string"
  }
}`;
}

function normalizeInitialAnalysis(raw, providerInfo, contextInput = {}) {
  const allowedClassifications = new Set(['CONFIRMED', 'UNCLEAR', 'MISSING']);
  const requirements = (Array.isArray(raw.requirements) ? raw.requirements : []).map((r, i) => {
    const classification = allowedClassifications.has(r.classification)
      ? r.classification
      : 'UNCLEAR';
    return {
      reqId: r.reqId || `REQ-${i + 1}`,
      title: String(r.title || `Requirement ${i + 1}`).trim(),
      explanation: String(r.explanation || '').trim(),
      sourceQuote: classification === 'MISSING' ? '' : String(r.sourceQuote || ''),
      clarificationReason: String(r.clarificationReason || ''),
      classification,
      includedInBrief: classification === 'CONFIRMED',
    };
  });

  const confirmedReqs = requirements.filter((r) => r.classification === 'CONFIRMED');
  const clientQuestions = (Array.isArray(raw.clientQuestions) ? raw.clientQuestions : []).map((q) => ({
    questionId: uid('Q'),
    priority: ['high', 'medium', 'low'].includes(q.priority) ? q.priority : 'medium',
    relatedRequirementId: String(q.relatedRequirementId || ''),
    question: String(q.question || '').trim(),
    reason: String(q.reason || '').trim(),
    resolved: false,
  }));

  const risks = (Array.isArray(raw.risks) ? raw.risks : []).map((rk) => ({
    riskId: uid('RISK'),
    title: String(rk.title || 'Identified Risk'),
    category: ['scope', 'deadline', 'complexity', 'team', 'dependencies', 'resources', 'constraints'].includes(
      rk.category
    )
      ? rk.category
      : 'scope',
    severity: ['low', 'medium', 'high'].includes(rk.severity) ? rk.severity : 'medium',
    explanation: String(rk.explanation || ''),
    evidenceQuote: String(rk.evidenceQuote || ''),
  }));

  const fallbackFeasibility = evaluateFeasibility({
    originalRequest: contextInput.originalRequest || '',
    requirements,
    risks,
    teamContext: contextInput.teamContext || {},
  });

  const normalizedBreakdown =
    Array.isArray(raw.feasibility?.breakdown) && raw.feasibility.breakdown.length > 0
      ? raw.feasibility.breakdown.map((b) => ({
          factor: String(b.factor || 'Factor'),
          status: ['strong', 'moderate', 'risk', 'missing'].includes(b.status)
            ? b.status
            : 'moderate',
          score: Math.min(100, Math.max(0, Number(b.score ?? 50))),
          detail: String(b.detail || ''),
        }))
      : fallbackFeasibility.breakdown;

  return {
    analysisSource: providerInfo.provider,
    modelName: providerInfo.model,
    summary: String(raw.summary || 'Analysis completed.'),
    requirements,
    risks,
    feasibility: {
      status: ['achievable', 'at_risk', 'insufficient_info', 'unrealistic'].includes(
        raw.feasibility?.status
      )
        ? raw.feasibility.status
        : fallbackFeasibility.status,
      score: Math.min(100, Math.max(0, Number(raw.feasibility?.score ?? fallbackFeasibility.score))),
      summary: String(raw.feasibility?.summary || fallbackFeasibility.summary),
      concerns: Array.isArray(raw.feasibility?.concerns)
        ? raw.feasibility.concerns.map(String)
        : fallbackFeasibility.concerns,
      missingInfo: Array.isArray(raw.feasibility?.missingInfo)
        ? raw.feasibility.missingInfo.map(String)
        : fallbackFeasibility.missingInfo,
      breakdown: normalizedBreakdown,
      disclaimer:
        'AI-assisted assessment based solely on available inputs. This is decision support, not a delivery guarantee.',
    },
    suggestions: (Array.isArray(raw.suggestions) ? raw.suggestions : []).map((s) => ({
      suggestionId: uid('SUG'),
      title: String(s.title || 'Suggestion'),
      category: ['feature', 'usability', 'architecture', 'security', 'process'].includes(s.category)
        ? s.category
        : 'feature',
      description: String(s.description || ''),
      rationale: String(s.rationale || ''),
    })),
    clientQuestions,
    draftClientMessage: String(raw.draftClientMessage || ''),
    brief: {
      overview: String(raw.brief?.overview || ''),
      objectives: Array.isArray(raw.brief?.objectives) ? raw.brief.objectives.map(String) : [],
      confirmedRequirements: confirmedReqs.map((r) => `${r.title}: ${r.explanation}`),
      includedRequirementIds: confirmedReqs.map((r) => r.reqId),
      features: Array.isArray(raw.brief?.features) ? raw.brief.features.map(String) : [],
      deliverables: Array.isArray(raw.brief?.deliverables) ? raw.brief.deliverables.map(String) : [],
      technicalRequirements: Array.isArray(raw.brief?.technicalRequirements)
        ? raw.brief.technicalRequirements.map(String)
        : [],
      deadlines: String(raw.brief?.deadlines || 'Not specified by client yet.'),
      responsibilities: String(raw.brief?.responsibilities || ''),
      unresolvedQuestions: clientQuestions.map((q) => q.question),
      customNotes: '',
      lastUpdatedAt: new Date(),
    },
  };
}

export async function analyzeProjectRequirements({
  projectName,
  clientName,
  originalRequest,
  teamContext,
  forceDemo = false,
}) {
  const providerInfo = forceDemo
    ? { mode: 'demo', provider: 'demo', model: 'BriefReady Demo Analyzer (User selected Demo Mode)' }
    : getActiveAiProvider();

  if (providerInfo.mode === 'demo') {
    return runDemoInitialAnalysis({ projectName, clientName, originalRequest, teamContext });
  }

  const prompt = buildInitialAnalysisPrompt({
    projectName,
    clientName,
    originalRequest,
    teamContext,
  });
  const raw = await callStructuredLlm(prompt, providerInfo.provider);
  return normalizeInitialAnalysis(raw, providerInfo, { originalRequest, teamContext });
}

function buildComparisonPrompt({ project, clientResponseText }) {
  return `Compare a client's follow-up response against the existing project requirements and open questions.
Do NOT overwrite anything; output proposed changes for human approval.

EXISTING REQUIREMENTS:
${JSON.stringify(project.analysis?.requirements || [])}

OPEN QUESTIONS:
${JSON.stringify(project.analysis?.clientQuestions || [])}

CLIENT FOLLOW-UP RESPONSE:
"""
${clientResponseText}
"""

Return valid JSON matching this exact shape:
{
  "summary": "string",
  "proposedChanges": {
    "newlyConfirmed": [
      {
        "targetReqId": "existing REQ-id",
        "title": "string",
        "explanation": "updated explanation",
        "sourceQuote": "exact substring from client response",
        "previousClassification": "UNCLEAR | MISSING"
      }
    ],
    "modified": [
      {
        "targetReqId": "existing REQ-id",
        "title": "string",
        "previousExplanation": "string",
        "newExplanation": "string",
        "previousClassification": "CONFIRMED | UNCLEAR | MISSING",
        "newClassification": "CONFIRMED | UNCLEAR | MISSING",
        "sourceQuote": "exact substring from client response"
      }
    ],
    "added": [
      {
        "title": "string",
        "explanation": "string",
        "sourceQuote": "exact substring from client response",
        "classification": "CONFIRMED | UNCLEAR | MISSING"
      }
    ],
    "removed": [
      {
        "targetReqId": "existing REQ-id",
        "title": "string",
        "reason": "string",
        "sourceQuote": "exact substring from client response"
      }
    ],
    "stillUnresolved": [
      {
        "questionId": "existing Q-id if applicable",
        "question": "string",
        "reason": "string"
      }
    ]
  }
}`;
}

export async function compareClientResponse({ project, clientResponseText, forceDemo = false }) {
  const providerInfo = forceDemo
    ? { mode: 'demo', provider: 'demo', model: 'BriefReady Demo Analyzer (User selected Demo Mode)' }
    : getActiveAiProvider();

  if (providerInfo.mode === 'demo') {
    return runDemoResponseComparison({ project, clientResponseText });
  }

  const prompt = buildComparisonPrompt({ project, clientResponseText });
  const raw = await callStructuredLlm(prompt, providerInfo.provider);
  const pc = raw.proposedChanges || {};

  return {
    comparisonId: uid('CMP'),
    clientResponseText,
    createdAt: new Date(),
    analysisSource: providerInfo.provider,
    modelName: providerInfo.model,
    summary: String(raw.summary || 'Client response comparison generated.'),
    proposedChanges: {
      newlyConfirmed: (Array.isArray(pc.newlyConfirmed) ? pc.newlyConfirmed : []).map((c) => ({
        changeId: uid('CHG'),
        targetReqId: String(c.targetReqId || ''),
        title: String(c.title || ''),
        explanation: String(c.explanation || ''),
        sourceQuote: String(c.sourceQuote || ''),
        previousClassification: String(c.previousClassification || 'UNCLEAR'),
        decision: 'pending',
      })),
      modified: (Array.isArray(pc.modified) ? pc.modified : []).map((c) => ({
        changeId: uid('CHG'),
        targetReqId: String(c.targetReqId || ''),
        title: String(c.title || ''),
        previousExplanation: String(c.previousExplanation || ''),
        newExplanation: String(c.newExplanation || ''),
        previousClassification: String(c.previousClassification || 'CONFIRMED'),
        newClassification: String(c.newClassification || 'CONFIRMED'),
        sourceQuote: String(c.sourceQuote || ''),
        decision: 'pending',
      })),
      added: (Array.isArray(pc.added) ? pc.added : []).map((c) => ({
        changeId: uid('CHG'),
        title: String(c.title || ''),
        explanation: String(c.explanation || ''),
        sourceQuote: String(c.sourceQuote || ''),
        classification: ['CONFIRMED', 'UNCLEAR', 'MISSING'].includes(c.classification)
          ? c.classification
          : 'CONFIRMED',
        decision: 'pending',
      })),
      removed: (Array.isArray(pc.removed) ? pc.removed : []).map((c) => ({
        changeId: uid('CHG'),
        targetReqId: String(c.targetReqId || ''),
        title: String(c.title || ''),
        reason: String(c.reason || ''),
        sourceQuote: String(c.sourceQuote || ''),
        decision: 'pending',
      })),
      stillUnresolved: (Array.isArray(pc.stillUnresolved) ? pc.stillUnresolved : []).map((u) => ({
        questionId: String(u.questionId || ''),
        question: String(u.question || ''),
        reason: String(u.reason || ''),
      })),
    },
  };
}
