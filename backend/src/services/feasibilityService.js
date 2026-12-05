function parseDurationDays(text = '') {
  if (!text) return null;
  const lower = text.toLowerCase();

  if (/\b(tomorrow|24\s*hours?|1\s*day)\b/.test(lower)) return 1;
  if (/\b(48\s*hours?|2\s*days?)\b/.test(lower)) return 2;
  if (/\basap\b/.test(lower)) return 3;

  const dayMatch = lower.match(/\b(\d+(?:\.\d+)?)\s*days?\b/);
  if (dayMatch) return Number(dayMatch[1]);

  const weekMatch = lower.match(/\b(\d+(?:\.\d+)?)\s*weeks?\b/);
  if (weekMatch) return Math.round(Number(weekMatch[1]) * 7);

  const monthMatch = lower.match(/\b(\d+(?:\.\d+)?)\s*months?\b/);
  if (monthMatch) return Math.round(Number(monthMatch[1]) * 30);

  if (/\bthis\s*week\b/.test(lower)) return 5;
  if (/\bnext\s*week\b/.test(lower)) return 7;

  return null;
}

function estimateScopeDays(originalRequest = '', requirements = []) {
  const lower = originalRequest.toLowerCase();
  const activeReqs = requirements.filter((r) => r.classification !== 'MISSING');
  let days = 3 + activeReqs.length * 1.5;

  const complexityWeights = [
    { regex: /\b(payment|stripe|billing|checkout|subscription)\b/i, days: 3 },
    { regex: /\b(auth|login|signup|role|rbac|permission)\b/i, days: 2 },
    { regex: /\b(dashboard|admin|analytics|report)\b/i, days: 3 },
    { regex: /\b(booking|calendar|schedule|appointment)\b/i, days: 3 },
    { regex: /\b(ai|llm|chatbot|automation|ml)\b/i, days: 4 },
    { regex: /\b(mobile|ios|android|react native|flutter)\b/i, days: 5 },
    { regex: /\b(realtime|real-time|socket|chat|video)\b/i, days: 4 },
    { regex: /\b(export|csv|pdf|upload|email|sms|notification)\b/i, days: 2 },
  ];

  for (const item of complexityWeights) {
    if (item.regex.test(lower)) {
      days += item.days;
    }
  }

  return Math.round(days);
}

function parseTeamSizeCount(teamSize = '') {
  if (!teamSize.trim()) return 0;
  const numMatch = teamSize.match(/\d+/);
  if (numMatch) return Math.max(1, Number(numMatch[0]));
  return 1;
}

export function evaluateFeasibility({
  originalRequest = '',
  requirements = [],
  risks = [],
  teamContext = {},
}) {
  const totalReqs = requirements.length;
  const confirmedCount = requirements.filter((r) => r.classification === 'CONFIRMED').length;
  const unclearCount = requirements.filter((r) => r.classification === 'UNCLEAR').length;
  const missingCount = requirements.filter((r) => r.classification === 'MISSING').length;

  // 1. Scope Clarity (0 - 30)
  const clarityRatio = totalReqs > 0 ? confirmedCount / totalReqs : 0;
  const rawClarity = Math.round(clarityRatio * 30 - unclearCount * 2.5 - missingCount * 3);
  const clarityScore = Math.max(2, Math.min(30, rawClarity + (confirmedCount > 0 ? 6 : 0)));
  const clarityStatus =
    clarityScore >= 22 ? 'strong' : clarityScore >= 13 ? 'moderate' : 'risk';

  // 2. Timeline vs Complexity (0 - 25)
  const estimatedDays = estimateScopeDays(originalRequest, requirements);
  const clientDeadlineDays = parseDurationDays(originalRequest);
  const availableDays = parseDurationDays(teamContext?.availableTime || '');
  const effectiveDays = clientDeadlineDays ?? availableDays;

  let timelineScore = 10;
  let timelineStatus = 'missing';
  let timelineDetail = 'No delivery deadline or available schedule has been specified yet.';

  if (effectiveDays !== null) {
    const ratio = effectiveDays / Math.max(estimatedDays, 1);
    if (ratio >= 1.2) {
      timelineScore = 24;
      timelineStatus = 'strong';
      timelineDetail = `~${effectiveDays} day(s) available vs. ~${estimatedDays} estimated dev-days gives healthy buffer.`;
    } else if (ratio >= 0.85) {
      timelineScore = 19;
      timelineStatus = 'moderate';
      timelineDetail = `~${effectiveDays} day(s) available is tight against ~${estimatedDays} estimated dev-days; scope must stay disciplined.`;
    } else if (ratio >= 0.5) {
      timelineScore = 11;
      timelineStatus = 'risk';
      timelineDetail = `~${effectiveDays} day(s) is compressed for an estimated ~${estimatedDays} dev-days of work.`;
    } else {
      timelineScore = 4;
      timelineStatus = 'risk';
      timelineDetail = `Severe timeline mismatch: ~${effectiveDays} day(s) requested vs. ~${estimatedDays} estimated dev-days.`;
    }

    if (clientDeadlineDays !== null && availableDays !== null && clientDeadlineDays < availableDays) {
      timelineScore = Math.min(timelineScore, 8);
      timelineStatus = 'risk';
      timelineDetail = `Client asked for ~${clientDeadlineDays} day(s), while your available capacity is ~${availableDays} day(s).`;
    }
  }

  // 3. Team Capacity (0 - 15)
  const devCount = parseTeamSizeCount(teamContext?.teamSize || '');
  let teamScore = 4;
  let teamStatus = 'missing';
  let teamDetail = 'Team size and assigned developer capacity were not provided.';
  if (devCount >= 2) {
    teamScore = 15;
    teamStatus = 'strong';
    teamDetail = `${teamContext.teamSize} provides parallel frontend/backend capacity.`;
  } else if (devCount === 1) {
    teamScore = estimatedDays > 16 ? 9 : 12;
    teamStatus = estimatedDays > 16 ? 'moderate' : 'strong';
    teamDetail =
      estimatedDays > 16
        ? `Solo developer (${teamContext.teamSize}) handling multi-module scope (~${estimatedDays} est. days).`
        : `Solo developer (${teamContext.teamSize}) fits current scope complexity.`;
  }

  // 4. Skills & Stack Alignment (0 - 15)
  const skillsText = (teamContext?.skills || '').trim();
  let skillsScore = 4;
  let skillsStatus = 'missing';
  let skillsDetail = 'Developer technical stack and domain experience were not specified.';
  if (skillsText.length > 0) {
    const tokens = skillsText.split(/[,\s/]+/).filter((t) => t.length >= 2);
    skillsScore = tokens.length >= 3 ? 14 : 11;
    skillsStatus = tokens.length >= 3 ? 'strong' : 'moderate';
    skillsDetail = `Declared skills: ${skillsText}.`;
  }

  // 5. Tools, Resources & Constraints (0 - 15)
  const toolsText = (teamContext?.tools || '').trim();
  const constraintsText = (teamContext?.constraints || '').trim();
  let resourcesScore = 4;
  let resourcesStatus = 'missing';
  let resourcesDetail = 'Hosting, third-party tools, and operational constraints are not defined.';
  if (toolsText && constraintsText) {
    resourcesScore = 14;
    resourcesStatus = 'strong';
    resourcesDetail = `Tools (${toolsText}) and constraints (${constraintsText}) are documented.`;
  } else if (toolsText || constraintsText) {
    resourcesScore = 10;
    resourcesStatus = 'moderate';
    resourcesDetail = toolsText
      ? `Tools specified (${toolsText}); budget/compliance constraints still open.`
      : `Constraints noted (${constraintsText}); target tools/hosting not specified.`;
  }

  // Risk adjustment
  const highRisks = risks.filter((r) => r.severity === 'high').length;
  const mediumRisks = risks.filter((r) => r.severity === 'medium').length;
  const riskPenalty = highRisks * 4 + mediumRisks * 2;

  const rawTotal = clarityScore + timelineScore + teamScore + skillsScore + resourcesScore - riskPenalty;
  const score = Math.max(8, Math.min(96, Math.round(rawTotal)));

  // Determine overall status
  const hasAnyTeamContext = Boolean(
    teamContext?.availableTime?.trim() ||
      teamContext?.teamSize?.trim() ||
      teamContext?.skills?.trim() ||
      teamContext?.tools?.trim()
  );

  let status = 'at_risk';
  if (timelineStatus === 'risk' && clientDeadlineDays !== null && clientDeadlineDays <= 5 && estimatedDays >= 12) {
    status = 'unrealistic';
  } else if (!hasAnyTeamContext || (missingCount >= 4 && !teamContext?.availableTime?.trim())) {
    status = 'insufficient_info';
  } else if (score >= 74 && timelineStatus !== 'risk' && highRisks === 0) {
    status = 'achievable';
  } else if (score < 35) {
    status = 'unrealistic';
  } else {
    status = 'at_risk';
  }

  // Concerns & Missing Info
  const concerns = [];
  if (timelineStatus === 'risk') concerns.push(timelineDetail);
  if (unclearCount > 0) {
    concerns.push(`${unclearCount} requirement(s) remain vague or subjective and need client sign-off.`);
  }
  if (devCount === 1 && estimatedDays > 16) {
    concerns.push(`Single-developer capacity may bottleneck parallel UI, API, and QA tasks.`);
  }
  if (highRisks > 0) {
    concerns.push(`${highRisks} high-severity risk(s) detected in current scope.`);
  }

  const missingInfo = [];
  if (!teamContext?.availableTime?.trim()) missingInfo.push('Available delivery timeline / weekly hours');
  if (!teamContext?.teamSize?.trim()) missingInfo.push('Assigned team size and roles');
  if (!skillsText) missingInfo.push('Developer/team technical stack & skills');
  if (!toolsText) missingInfo.push('Approved tools, hosting, and third-party accounts');
  for (const r of requirements.filter((item) => item.classification === 'MISSING')) {
    missingInfo.push(r.title);
  }

  const summaryMap = {
    achievable: `Scope appears achievable (${score}/100): requirements are well-defined and capacity aligns with estimated ~${estimatedDays} dev-days.`,
    at_risk: `Project is at risk (${score}/100): ${unclearCount} unclear and ${missingCount} missing item(s) or timeline pressure need resolution before coding.`,
    insufficient_info: `Insufficient context (${score}/100): critical team capacity or missing client specifications prevent reliable estimation.`,
    unrealistic: `Timeline/scope mismatch (${score}/100): requested schedule (~${clientDeadlineDays || '?'} days) is unrealistic for ~${estimatedDays} estimated dev-days without cutting MVP scope.`,
  };

  return {
    status,
    score,
    summary: summaryMap[status],
    concerns,
    missingInfo: [...new Set(missingInfo)],
    breakdown: [
      {
        factor: 'Scope Clarity',
        status: clarityStatus,
        score: Math.round((clarityScore / 30) * 100),
        detail: `${confirmedCount} confirmed, ${unclearCount} unclear, ${missingCount} missing.`,
      },
      {
        factor: 'Timeline vs. Complexity',
        status: timelineStatus,
        score: Math.round((timelineScore / 25) * 100),
        detail: timelineDetail,
      },
      {
        factor: 'Team Capacity',
        status: teamStatus,
        score: Math.round((teamScore / 15) * 100),
        detail: teamDetail,
      },
      {
        factor: 'Technical Skills',
        status: skillsStatus,
        score: Math.round((skillsScore / 15) * 100),
        detail: skillsDetail,
      },
      {
        factor: 'Tools & Resources',
        status: resourcesStatus,
        score: Math.round((resourcesScore / 15) * 100),
        detail: resourcesDetail,
      },
    ],
    disclaimer:
      'AI-assisted assessment based solely on available inputs and complexity heuristics. This is decision support, not a delivery guarantee.',
  };
}
