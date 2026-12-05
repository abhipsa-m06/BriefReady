import crypto from 'crypto';
import { evaluateFeasibility } from './feasibilityService.js';

function uid(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex')}`;
}

export function syncChecklistFromRequirements(project) {
  const existingByReqId = new Map();
  const customItems = [];

  for (const item of project.checklist || []) {
    if (item.requirementId) {
      existingByReqId.set(item.requirementId, item);
    } else {
      customItems.push(item);
    }
  }

  const confirmedReqs = (project.analysis?.requirements || []).filter(
    (r) => r.classification === 'CONFIRMED' && r.includedInBrief !== false
  );

  const syncedReqItems = confirmedReqs.map((req) => {
    const existing = existingByReqId.get(req.reqId);
    if (existing) {
      return {
        itemId: existing.itemId,
        requirementId: req.reqId,
        title: req.title,
        completed: existing.completed,
        completedAt: existing.completedAt,
      };
    }
    return {
      itemId: uid('CHK'),
      requirementId: req.reqId,
      title: req.title,
      completed: false,
      completedAt: null,
    };
  });

  project.checklist = [...syncedReqItems, ...customItems];
}

export function syncBriefDerivedFields(project) {
  const reqs = project.analysis?.requirements || [];
  const includedIds = new Set(
    project.brief?.includedRequirementIds?.length
      ? project.brief.includedRequirementIds
      : reqs.filter((r) => r.includedInBrief !== false && r.classification === 'CONFIRMED').map((r) => r.reqId)
  );

  const selectedReqs = reqs.filter((r) => includedIds.has(r.reqId));
  project.brief.includedRequirementIds = selectedReqs.map((r) => r.reqId);
  project.brief.confirmedRequirements = selectedReqs.map(
    (r) => `${r.title}: ${r.explanation}`
  );
  project.brief.unresolvedQuestions = (project.analysis?.clientQuestions || [])
    .filter((q) => !q.resolved)
    .map((q) => q.question);
  project.brief.lastUpdatedAt = new Date();
}

export function deriveProjectStatus(project) {
  if (!project.analysis?.isAnalyzed) {
    return 'draft';
  }
  const hasChecklist = (project.checklist || []).length > 0;
  const allChecked = hasChecklist && project.checklist.every((i) => i.completed);
  const hasUnresolvedReqs = (project.analysis?.requirements || []).some(
    (r) => r.classification === 'UNCLEAR' || r.classification === 'MISSING'
  );

  if (allChecked && !hasUnresolvedReqs) {
    return 'completed';
  }
  if (hasUnresolvedReqs) {
    return 'needs_clarification';
  }
  return 'ready';
}

export function createSnapshot(project) {
  return {
    status: project.status,
    requirements: JSON.parse(JSON.stringify(project.analysis?.requirements || [])),
    clientQuestions: JSON.parse(JSON.stringify(project.analysis?.clientQuestions || [])),
    brief: JSON.parse(JSON.stringify(project.brief || {})),
    checklist: JSON.parse(JSON.stringify(project.checklist || [])),
  };
}

export function applyComparisonDecisions(project, decisionsMap, actorEmail) {
  const pending = project.pendingComparison;
  if (!pending) return { approvedCount: 0, rejectedCount: 0 };

  const previousSnapshot = createSnapshot(project);
  const reqs = [...(project.analysis?.requirements || [])];
  const questions = [...(project.analysis?.clientQuestions || [])];

  let approvedCount = 0;
  let rejectedCount = 0;
  const appliedSummary = {
    newlyConfirmed: [],
    modified: [],
    added: [],
    removed: [],
    rejected: [],
  };

  const getDecision = (changeId) => decisionsMap?.[changeId] || 'rejected';

  // 1. Newly confirmed
  for (const item of pending.proposedChanges?.newlyConfirmed || []) {
    const decision = getDecision(item.changeId);
    if (decision === 'approved') {
      approvedCount += 1;
      const target = reqs.find((r) => r.reqId === item.targetReqId);
      if (target) {
        target.classification = 'CONFIRMED';
        target.explanation = item.explanation || target.explanation;
        if (item.sourceQuote) {
          target.sourceQuote = target.sourceQuote
            ? `${target.sourceQuote} | Client reply: "${item.sourceQuote}"`
            : item.sourceQuote;
        }
        target.clarificationReason = '';
        target.includedInBrief = true;
      }
      for (const q of questions) {
        if (q.relatedRequirementId === item.targetReqId) {
          q.resolved = true;
        }
      }
      appliedSummary.newlyConfirmed.push(item.title);
    } else {
      rejectedCount += 1;
      appliedSummary.rejected.push(item.title);
    }
  }

  // 2. Modified
  for (const item of pending.proposedChanges?.modified || []) {
    const decision = getDecision(item.changeId);
    if (decision === 'approved') {
      approvedCount += 1;
      const target = reqs.find((r) => r.reqId === item.targetReqId);
      if (target) {
        target.explanation = item.newExplanation || target.explanation;
        if (['CONFIRMED', 'UNCLEAR', 'MISSING'].includes(item.newClassification)) {
          target.classification = item.newClassification;
        }
        if (item.sourceQuote) {
          target.sourceQuote = target.sourceQuote
            ? `${target.sourceQuote} | Updated: "${item.sourceQuote}"`
            : item.sourceQuote;
        }
      }
      appliedSummary.modified.push(item.title);
    } else {
      rejectedCount += 1;
      appliedSummary.rejected.push(item.title);
    }
  }

  // 3. Added
  let nextNum = reqs.length + 1;
  for (const item of pending.proposedChanges?.added || []) {
    const decision = getDecision(item.changeId);
    if (decision === 'approved') {
      approvedCount += 1;
      const reqId = `REQ-${nextNum++}`;
      reqs.push({
        reqId,
        title: item.title,
        explanation: item.explanation,
        sourceQuote: item.sourceQuote || '',
        clarificationReason: item.classification === 'UNCLEAR' ? 'Needs follow-up clarification.' : '',
        classification: item.classification || 'CONFIRMED',
        includedInBrief: item.classification === 'CONFIRMED',
      });
      appliedSummary.added.push(item.title);
    } else {
      rejectedCount += 1;
      appliedSummary.rejected.push(item.title);
    }
  }

  // 4. Removed
  const removedTargetIds = new Set();
  for (const item of pending.proposedChanges?.removed || []) {
    const decision = getDecision(item.changeId);
    if (decision === 'approved') {
      approvedCount += 1;
      removedTargetIds.add(item.targetReqId);
      for (const q of questions) {
        if (q.relatedRequirementId === item.targetReqId) {
          q.resolved = true;
        }
      }
      appliedSummary.removed.push(item.title);
    } else {
      rejectedCount += 1;
      appliedSummary.rejected.push(item.title);
    }
  }

  const finalReqs = reqs.filter((r) => !removedTargetIds.has(r.reqId));
  project.analysis.requirements = finalReqs;
  project.analysis.clientQuestions = questions;

  // Update includedRequirementIds to keep existing selections + newly confirmed/added confirmed items
  const currentIncluded = new Set(project.brief?.includedRequirementIds || []);
  for (const r of finalReqs) {
    if (r.classification === 'CONFIRMED' && r.includedInBrief !== false) {
      currentIncluded.add(r.reqId);
    }
    if (removedTargetIds.has(r.reqId)) {
      currentIncluded.delete(r.reqId);
    }
  }
  project.brief.includedRequirementIds = finalReqs
    .filter((r) => currentIncluded.has(r.reqId))
    .map((r) => r.reqId);

  syncBriefDerivedFields(project);
  syncChecklistFromRequirements(project);
  project.analysis.feasibility = evaluateFeasibility({
    originalRequest: `${project.originalRequest}\n${pending.clientResponseText || ''}`,
    requirements: project.analysis.requirements,
    risks: project.analysis.risks || [],
    teamContext: project.teamContext || {},
  });
  project.status = deriveProjectStatus(project);

  project.history.unshift({
    eventId: uid('HIST'),
    eventType: approvedCount > 0 ? 'changes_applied' : 'changes_rejected',
    timestamp: new Date(),
    actor: actorEmail,
    summary:
      approvedCount > 0
        ? `Approved ${approvedCount} change(s) and rejected ${rejectedCount} change(s) from client follow-up.`
        : `Rejected all ${rejectedCount} proposed change(s) from client follow-up.`,
    clientResponseText: pending.clientResponseText,
    analysisSource: pending.analysisSource,
    previousSnapshot,
    appliedChangesSummary: appliedSummary,
  });

  project.pendingComparison = null;
  return { approvedCount, rejectedCount, appliedSummary };
}
