import crypto from 'crypto';
import { evaluateFeasibility } from './feasibilityService.js';

function uid(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex')}`;
}

function splitSentences(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
}

function findQuote(text, patterns) {
  const sentences = splitSentences(text);
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    if (patterns.some((p) => lower.includes(p))) {
      return sentence;
    }
  }
  return '';
}

function findMatchingPhrase(text, regex) {
  const match = text.match(regex);
  return match ? match[0].trim() : '';
}

const VAGUE_TERM_EXPLANATIONS = [
  {
    regex: /\b(modern|clean|sleek|nice|good-looking|intuitive|user[- ]friendly|beautiful|awesome)\b/i,
    title: 'Subjective UI/UX expectation',
    reason:
      'Adjectives like "modern", "clean", or "user-friendly" are subjective. Without visual references, brand guidelines, or layout examples, design expectations may clash.',
  },
  {
    regex: /\b(fast|scalable|high[- ]performance|secure|robust|enterprise[- ]grade)\b/i,
    title: 'Unquantified non-functional quality target',
    reason:
      'Terms like "fast" or "scalable" lack measurable metrics (e.g. target concurrent users, response time SLA, compliance standard).',
  },
  {
    regex: /\b(asap|soon|quickly|urgent|couple of days|few days|\d+\s*days?)\b/i,
    title: 'Compressed or ambiguous delivery timeline',
    reason:
      'Timeline expectations must be tied to a firm date, milestone schedule, and agreed MVP scope to avoid unrealistic delivery pressure.',
  },
  {
    regex: /\b(simple|basic|lightweight|small|mvp|just a)\b/i,
    title: 'Ambiguous scope boundary ("simple / basic")',
    reason:
      '"Simple" means different things to clients and engineers. Exact included and excluded screens/workflows must be listed explicitly.',
  },
  {
    regex: /\b(like\s+[A-Z]?[a-zA-Z0-9]+|similar to\s+[^.,;!?]+|etc\.?|and more|things like that)\b/i,
    title: 'Open-ended or comparison-based scope',
    reason:
      'References like "similar to X" or "etc." leave feature boundaries open-ended and frequently cause scope creep later.',
  },
  {
    regex: /\b(ai|smart|intelligent|automated|analytics|dashboard|reports?)\b/i,
    title: 'Unspecified AI or analytics depth',
    reason:
      'Mentioning AI, automation, or analytics without specifying exact inputs, outputs, data sources, or accuracy expectations creates major estimation risk.',
  },
];

const CONFIRMED_PATTERNS = [
  {
    keywords: ['login', 'signup', 'sign up', 'auth', 'authentication', 'register', 'account'],
    title: 'User authentication & account access',
    explanation: 'Client explicitly requested user login/registration or account functionality.',
  },
  {
    keywords: ['dashboard', 'admin panel', 'admin', 'overview'],
    title: 'Dashboard / management interface',
    explanation: 'Client explicitly mentioned a dashboard or management panel.',
  },
  {
    keywords: ['payment', 'stripe', 'checkout', 'billing', 'subscription', 'invoice', 'pay'],
    title: 'Payment or billing integration',
    explanation: 'Client explicitly referenced payment, checkout, or subscription handling.',
  },
  {
    keywords: ['mobile', 'ios', 'android', 'responsive', 'phone'],
    title: 'Mobile / responsive support',
    explanation: 'Client explicitly stated mobile or responsive usage requirements.',
  },
  {
    keywords: ['notification', 'email', 'alert', 'sms', 'reminder'],
    title: 'Notifications & messaging',
    explanation: 'Client explicitly requested email, SMS, or in-app notifications.',
  },
  {
    keywords: ['search', 'filter', 'sort', 'booking', 'appointment', 'calendar', 'schedule'],
    title: 'Search, filtering, or scheduling workflow',
    explanation: 'Client explicitly mentioned search, filtering, booking, or scheduling capabilities.',
  },
  {
    keywords: ['upload', 'export', 'pdf', 'csv', 'report', 'file'],
    title: 'File upload or document export',
    explanation: 'Client explicitly requested file handling, reporting, or export functionality.',
  },
  {
    keywords: ['web app', 'website', 'web application', 'portal', 'saas', 'api', 'backend', 'database'],
    title: 'Core web platform & data persistence',
    explanation: 'Client explicitly requested a web application, portal, or backend data system.',
  },
];

export function runDemoInitialAnalysis({ projectName, originalRequest, teamContext = {} }) {
  const text = originalRequest.trim();
  const sentences = splitSentences(text);
  const requirements = [];
  const usedQuotes = new Set();

  // 1. Extract CONFIRMED requirements anchored to actual sentences
  for (const pattern of CONFIRMED_PATTERNS) {
    const quote = findQuote(text, pattern.keywords);
    if (quote && !usedQuotes.has(quote)) {
      // Check if sentence is purely vague or actually states a concrete feature
      const reqId = `REQ-${requirements.length + 1}`;
      requirements.push({
        reqId,
        title: pattern.title,
        explanation: pattern.explanation,
        sourceQuote: quote,
        clarificationReason: '',
        classification: 'CONFIRMED',
        includedInBrief: true,
      });
      usedQuotes.add(quote);
    }
  }

  // Ensure at least one confirmed item if first sentence has concrete nouns
  if (requirements.length === 0 && sentences.length > 0) {
    requirements.push({
      reqId: 'REQ-1',
      title: `Core deliverable for ${projectName}`,
      explanation: 'Client stated the primary goal of the requested application.',
      sourceQuote: sentences[0],
      clarificationReason: '',
      classification: 'CONFIRMED',
      includedInBrief: true,
    });
    usedQuotes.add(sentences[0]);
  }

  // 2. Extract UNCLEAR requirements from vague phrases in the actual text
  for (const rule of VAGUE_TERM_EXPLANATIONS) {
    const phrase = findMatchingPhrase(text, rule.regex);
    if (phrase) {
      // Find the sentence containing this phrase for context, or use the exact phrase
      const sentence =
        sentences.find((s) => s.toLowerCase().includes(phrase.toLowerCase())) || phrase;
      const quoteToUse = !usedQuotes.has(sentence) ? sentence : phrase;
      const reqId = `REQ-${requirements.length + 1}`;
      requirements.push({
        reqId,
        title: rule.title,
        explanation: `Client used "${phrase}" without concrete acceptance criteria.`,
        sourceQuote: quoteToUse,
        clarificationReason: rule.reason,
        classification: 'UNCLEAR',
        includedInBrief: false,
      });
      usedQuotes.add(quoteToUse);
    }
  }

  // 3. Identify MISSING requirements not stated by the client
  const lowerText = text.toLowerCase();
  const missingChecks = [
    {
      condition: !/\b(role|admin|customer|user type|permission|rbac)\b/i.test(lowerText),
      title: 'User roles & access permissions',
      explanation:
        'The request does not define distinct user roles (e.g., Admin, Staff, Customer) or what each role is permitted to view or edit.',
    },
    {
      condition: !/\b(deadline|launch|date|week|month|day|timeline|by\s+[a-z]+)\b/i.test(lowerText),
      title: 'Target delivery timeline & milestones',
      explanation:
        'No concrete launch date, milestone schedule, or review cadence was provided by the client.',
    },
    {
      condition: !/\b(budget|cost|price|pricing|\$|usd|eur|tier)\b/i.test(lowerText),
      title: 'Budget range & third-party service limits',
      explanation:
        'No budget constraints or willingness to pay for third-party APIs/hosting were specified.',
    },
    {
      condition: !/\b(host|deploy|aws|vercel|domain|server|cloud|database|mongo|postgres)\b/i.test(
        lowerText
      ),
      title: 'Hosting, deployment & data ownership',
      explanation:
        'The client did not specify where the application will be hosted, who owns cloud accounts, or expected backup/maintenance responsibilities.',
    },
    {
      condition: !/\b(design|figma|brand|logo|colors|wireframe)\b/i.test(lowerText),
      title: 'Design assets & branding guidelines',
      explanation:
        'It is unclear whether the client will supply Figma mockups/brand assets or expects UI/UX design from scratch.',
    },
  ];

  for (const check of missingChecks) {
    if (check.condition) {
      requirements.push({
        reqId: `REQ-${requirements.length + 1}`,
        title: check.title,
        explanation: check.explanation,
        sourceQuote: '',
        clarificationReason: 'Not mentioned in the original client request.',
        classification: 'MISSING',
        includedInBrief: false,
      });
    }
  }

  // 4. Risk Detector (strictly grounded in actual text + teamContext)
  const risks = [];
  const tightDeadlineMatch = text.match(/\b([1-7]\s*days?|24\s*hours?|48\s*hours?|tomorrow|asap|this\s*week|next\s*week)\b/i);
  if (tightDeadlineMatch) {
    risks.push({
      riskId: uid('RISK'),
      title: 'Aggressive timeline vs. unclarified scope',
      category: 'deadline',
      severity: 'high',
      explanation: `The client mentioned "${tightDeadlineMatch[0]}", which creates severe delivery risk if full scope, integrations, and QA expectations are not narrowed to a strict MVP immediately.`,
      evidenceQuote: tightDeadlineMatch[0],
    });
  }

  const unclearCount = requirements.filter((r) => r.classification === 'UNCLEAR').length;
  const missingCount = requirements.filter((r) => r.classification === 'MISSING').length;

  if (unclearCount >= 2 || missingCount >= 3) {
    risks.push({
      riskId: uid('RISK'),
      title: 'High scope-creep & rework risk',
      category: 'scope',
      severity: 'high',
      explanation: `${unclearCount} vague requirements and ${missingCount} missing specifications leave critical assumptions open. Starting build before alignment risks mid-project rework.`,
      evidenceQuote: requirements.find((r) => r.classification === 'UNCLEAR')?.sourceQuote || '',
    });
  }

  if (/\b(payment|stripe|ai|integration|third[- ]party|api|sync)\b/i.test(lowerText)) {
    const depMatch = text.match(/\b(payment|stripe|ai|integration|third[- ]party|api|sync)\b/i);
    risks.push({
      riskId: uid('RISK'),
      title: 'External dependency & account setup bottleneck',
      category: 'dependencies',
      severity: 'medium',
      explanation:
        'Third-party integrations (payments, AI, or external APIs) require client-owned API credentials, sandbox testing, and compliance checks that can stall delivery.',
      evidenceQuote: depMatch ? depMatch[0] : '',
    });
  }

  if (!teamContext?.teamSize || !teamContext?.availableTime) {
    risks.push({
      riskId: uid('RISK'),
      title: 'Incomplete delivery capacity context',
      category: 'resources',
      severity: 'medium',
      explanation:
        'Team size, available weekly hours, or stack constraints have not been fully recorded, making effort estimation uncertain.',
      evidenceQuote: '',
    });
  }

  // 5. Feasibility Checker (multi-factor dynamic evaluation)
  const feasibility = evaluateFeasibility({
    originalRequest: text,
    requirements,
    risks,
    teamContext,
  });

  // 6. Client Questions (prioritized)
  const clientQuestions = [];
  for (const req of requirements) {
    if (req.classification === 'UNCLEAR') {
      clientQuestions.push({
        questionId: uid('Q'),
        priority: /timeline|scope|ai|payment/i.test(req.title) ? 'high' : 'medium',
        relatedRequirementId: req.reqId,
        question: `Regarding "${req.sourceQuote.slice(0, 90)}${req.sourceQuote.length > 90 ? '...' : ''}": could you clarify the specific features, examples, or measurable criteria expected for ${req.title.toLowerCase()}?`,
        reason: req.clarificationReason || req.explanation,
        resolved: false,
      });
    } else if (req.classification === 'MISSING') {
      clientQuestions.push({
        questionId: uid('Q'),
        priority: /timeline|roles|budget/i.test(req.title) ? 'high' : 'medium',
        relatedRequirementId: req.reqId,
        question: `Could you confirm your expectations for ${req.title.toLowerCase()}?`,
        reason: req.explanation,
        resolved: false,
      });
    }
  }

  // Sort high priority first
  const priorityRank = { high: 0, medium: 1, low: 2 };
  clientQuestions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  // 7. Draft Client Message
  const topQuestions = clientQuestions.slice(0, 6);
  const draftClientMessage = [
    `Hi${projectName ? ` — regarding ${projectName}` : ''},`,
    '',
    'Thank you for sharing the project overview! I have reviewed your initial notes and mapped out the confirmed goals. Before we lock the scope, timeline, and build plan, could you please clarify a few quick points so we stay 100% aligned?',
    '',
    ...topQuestions.map((q, idx) => `${idx + 1}. [${q.priority.toUpperCase()}] ${q.question}`),
    '',
    'Once you reply to these points, I will finalize the project brief, milestones, and deliverables checklist for your sign-off.',
    '',
    'Best regards,',
  ].join('\n');

  // 8. Improvement Suggestions (strictly separate from confirmed requirements)
  const suggestions = [
    {
      suggestionId: uid('SUG'),
      title: 'Phased MVP vs. Phase-2 Backlog Split',
      category: 'process',
      description:
        'Deliver core confirmed workflows in Milestone 1 and defer secondary enhancements to Phase 2.',
      rationale: 'Protects the initial launch date while preserving flexibility.',
    },
    {
      suggestionId: uid('SUG'),
      title: 'Empty States, Validation & Error Recovery',
      category: 'usability',
      description:
        'Include clear inline form validation, loading skeletons, and friendly error banners across key user flows.',
      rationale: 'Improves perceived quality without inflating core backend complexity.',
    },
    {
      suggestionId: uid('SUG'),
      title: 'Role-Based Access & Audit Trail',
      category: 'security',
      description:
        'Enforce server-side authorization checks and basic activity logging for sensitive actions.',
      rationale: 'Prevents unauthorized access once user roles are finalized.',
    },
  ];

  // 9. Build initial structured brief
  const confirmedReqs = requirements.filter((r) => r.classification === 'CONFIRMED');
  const brief = {
    overview: `Scoping brief for "${projectName}" derived strictly from the submitted client request. ${confirmedReqs.length} requirement(s) are currently confirmed, while ${unclearCount + missingCount} item(s) require client clarification.`,
    objectives: confirmedReqs.map((r) => r.title),
    confirmedRequirements: confirmedReqs.map((r) => `${r.title}: ${r.explanation}`),
    includedRequirementIds: confirmedReqs.map((r) => r.reqId),
    features: confirmedReqs.map((r) => r.title),
    deliverables: confirmedReqs.map((r) => `Implement and verify: ${r.title}`),
    technicalRequirements: [
      teamContext?.tools
        ? `Requested/available tools: ${teamContext.tools}`
        : 'Tech stack and hosting environment pending client confirmation.',
    ],
    deadlines: tightDeadlineMatch
      ? `Client mentioned "${tightDeadlineMatch[0]}" — milestone dates require scope confirmation.`
      : 'Not specified by client yet.',
    responsibilities:
      'Client: provide clarifications, branding assets, and third-party credentials. Developer: deliver agreed MVP scope and status updates.',
    unresolvedQuestions: clientQuestions.map((q) => q.question),
    customNotes: '',
    lastUpdatedAt: new Date(),
  };

  return {
    analysisSource: 'demo',
    modelName: 'BriefReady Demo Analyzer (No LLM API key configured)',
    summary: `Extracted ${requirements.length} scoping items (${confirmedReqs.length} confirmed, ${unclearCount} unclear, ${missingCount} missing) and flagged ${risks.length} risk(s).`,
    requirements,
    risks,
    feasibility,
    suggestions,
    clientQuestions,
    draftClientMessage,
    brief,
  };
}

export function runDemoResponseComparison({ project, clientResponseText }) {
  const response = clientResponseText.trim();
  const responseSentences = splitSentences(response);
  const existingReqs = project.analysis?.requirements || [];
  const existingQuestions = project.analysis?.clientQuestions || [];

  const newlyConfirmed = [];
  const modified = [];
  const added = [];
  const removed = [];
  const stillUnresolved = [];

  const matchedResponseSentences = new Set();

  // Check if any UNCLEAR or MISSING requirement is answered in the response
  for (const req of existingReqs) {
    if (req.classification === 'CONFIRMED') {
      // Check if client explicitly drops or modifies a confirmed requirement
      const reqWords = req.title
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length >= 4);
      const hitSentence = responseSentences.find((s) =>
        reqWords.some((w) => s.toLowerCase().includes(w))
      );
      if (hitSentence) {
        matchedResponseSentences.add(hitSentence);
        if (/\b(remove|skip|drop|cancel|no longer|don't need|do not need|without)\b/i.test(hitSentence)) {
          removed.push({
            changeId: uid('CHG'),
            targetReqId: req.reqId,
            title: req.title,
            reason: `Client response indicates removing or skipping this item: "${hitSentence}"`,
            sourceQuote: hitSentence,
            decision: 'pending',
          });
        } else {
          modified.push({
            changeId: uid('CHG'),
            targetReqId: req.reqId,
            title: req.title,
            previousExplanation: req.explanation,
            newExplanation: `${req.explanation} Updated with client note: "${hitSentence}"`,
            previousClassification: req.classification,
            newClassification: 'CONFIRMED',
            sourceQuote: hitSentence,
            decision: 'pending',
          });
        }
      }
      continue;
    }

    // Match UNCLEAR / MISSING items against client response
    const topicKeywords = req.title
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length >= 4 && !['with', 'from', 'that', 'this', 'need', 'needs'].includes(w));

    // Add extra domain synonyms for common missing items
    if (req.title.toLowerCase().includes('role')) {
      topicKeywords.push('admin', 'customer', 'staff', 'user', 'role', 'viewer', 'editor');
    }
    if (req.title.toLowerCase().includes('timeline') || req.title.toLowerCase().includes('deadline')) {
      topicKeywords.push('week', 'weeks', 'month', 'day', 'days', 'launch', 'friday', 'monday', 'deadline');
    }
    if (req.title.toLowerCase().includes('budget')) {
      topicKeywords.push('$', 'usd', 'budget', 'cost', 'price', 'free');
    }
    if (req.title.toLowerCase().includes('host') || req.title.toLowerCase().includes('deploy')) {
      topicKeywords.push('vercel', 'aws', 'render', 'heroku', 'mongo', 'atlas', 'host', 'cloud');
    }
    if (req.title.toLowerCase().includes('design') || req.title.toLowerCase().includes('ui')) {
      topicKeywords.push('figma', 'linear', 'notion', 'clean', 'color', 'brand', 'mockup', 'design');
    }

    const hitSentence = responseSentences.find((s) =>
      topicKeywords.some((kw) => s.toLowerCase().includes(kw))
    );

    if (hitSentence) {
      matchedResponseSentences.add(hitSentence);
      if (/\b(skip|remove|drop|not needed|don't need|later|phase 2)\b/i.test(hitSentence)) {
        removed.push({
          changeId: uid('CHG'),
          targetReqId: req.reqId,
          title: req.title,
          reason: `Client deferred or removed this item: "${hitSentence}"`,
          sourceQuote: hitSentence,
          decision: 'pending',
        });
      } else {
        newlyConfirmed.push({
          changeId: uid('CHG'),
          targetReqId: req.reqId,
          title: req.title,
          explanation: `Clarified by client: "${hitSentence}"`,
          sourceQuote: hitSentence,
          previousClassification: req.classification,
          decision: 'pending',
        });
      }
    }
  }

  // Any remaining unmatched sentences in the client's response become ADDED requirements
  for (const sentence of responseSentences) {
    if (matchedResponseSentences.has(sentence)) continue;
    if (sentence.length < 10) continue;
    if (/^(hi|hello|thanks|thank you|regards|best)/i.test(sentence)) continue;

    const isVague = VAGUE_TERM_EXPLANATIONS.some((r) => r.regex.test(sentence));
    added.push({
      changeId: uid('CHG'),
      title: sentence.length > 60 ? `${sentence.slice(0, 57)}...` : sentence,
      explanation: `New requirement stated in client follow-up: "${sentence}"`,
      sourceQuote: sentence,
      classification: isVague ? 'UNCLEAR' : 'CONFIRMED',
      decision: 'pending',
    });
  }

  // Unresolved questions = existing open questions whose relatedRequirementId wasn't confirmed/removed
  const resolvedIds = new Set([
    ...newlyConfirmed.map((c) => c.targetReqId),
    ...removed.map((c) => c.targetReqId),
  ]);
  for (const q of existingQuestions) {
    if (!q.resolved && !resolvedIds.has(q.relatedRequirementId)) {
      stillUnresolved.push({
        questionId: q.questionId,
        question: q.question,
        reason: q.reason || 'Not directly addressed in the client response.',
      });
    }
  }

  return {
    comparisonId: uid('CMP'),
    clientResponseText: response,
    createdAt: new Date(),
    analysisSource: 'demo',
    modelName: 'BriefReady Demo Analyzer (No LLM API key configured)',
    summary: `Demo comparison detected ${newlyConfirmed.length} newly confirmed, ${modified.length} modified, ${added.length} added, and ${removed.length} removed/deferred item(s), with ${stillUnresolved.length} unresolved question(s).`,
    proposedChanges: {
      newlyConfirmed,
      modified,
      added,
      removed,
      stillUnresolved,
    },
  };
}
