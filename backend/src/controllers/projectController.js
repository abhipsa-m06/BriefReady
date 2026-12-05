import crypto from 'crypto';
import { Project } from '../models/Project.js';
import { HttpError } from '../middleware/errorHandler.js';
import { analyzeProjectRequirements, compareClientResponse, getActiveAiProvider } from '../services/aiService.js';
import {
  applyComparisonDecisions,
  createSnapshot,
  deriveProjectStatus,
  syncBriefDerivedFields,
  syncChecklistFromRequirements,
} from '../services/briefService.js';
import { evaluateFeasibility } from '../services/feasibilityService.js';

function uid(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex')}`;
}

async function findOwnedProject(projectId, userId) {
  const project = await Project.findOne({ _id: projectId, owner: userId });
  if (!project) {
    throw new HttpError(404, 'Project not found.');
  }
  return project;
}

export async function listProjects(req, res, next) {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 });

    const stats = {
      total: projects.length,
      needsClarification: projects.filter((p) => p.status === 'needs_clarification').length,
      ready: projects.filter((p) => p.status === 'ready').length,
      completed: projects.filter((p) => p.status === 'completed').length,
      draft: projects.filter((p) => p.status === 'draft').length,
    };

    res.json({
      stats,
      aiStatus: getActiveAiProvider(),
      projects,
    });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req, res, next) {
  try {
    const { name, clientName, originalRequest, teamContext } = req.validatedBody;
    const project = await Project.create({
      owner: req.user._id,
      name,
      clientName: clientName || '',
      originalRequest,
      teamContext: teamContext || {},
      status: 'draft',
    });
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    res.json({ project, aiStatus: getActiveAiProvider() });
  } catch (err) {
    next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const updates = req.validatedBody;

    if (updates.name !== undefined) project.name = updates.name;
    if (updates.clientName !== undefined) project.clientName = updates.clientName;
    if (updates.originalRequest !== undefined) project.originalRequest = updates.originalRequest;
    if (updates.teamContext !== undefined) {
      project.teamContext = { ...project.teamContext?.toObject?.(), ...updates.teamContext };
      if (project.analysis?.isAnalyzed) {
        project.analysis.feasibility = evaluateFeasibility({
          originalRequest: project.originalRequest,
          requirements: project.analysis.requirements || [],
          risks: project.analysis.risks || [],
          teamContext: project.teamContext,
        });
      }
    }
    if (updates.status !== undefined) project.status = updates.status;

    await project.save();
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    await project.deleteOne();
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

export async function analyzeProject(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const { forceDemo, teamContext } = req.validatedBody;

    if (teamContext) {
      project.teamContext = { ...project.teamContext?.toObject?.(), ...teamContext };
    }

    const previousSnapshot = project.analysis?.isAnalyzed ? createSnapshot(project) : null;

    const result = await analyzeProjectRequirements({
      projectName: project.name,
      clientName: project.clientName,
      originalRequest: project.originalRequest,
      teamContext: project.teamContext,
      forceDemo,
    });

    project.analysis = {
      isAnalyzed: true,
      analysisSource: result.analysisSource,
      modelName: result.modelName,
      analyzedAt: new Date(),
      summary: result.summary,
      requirements: result.requirements,
      risks: result.risks,
      feasibility: result.feasibility,
      suggestions: result.suggestions,
      clientQuestions: result.clientQuestions,
      draftClientMessage: result.draftClientMessage,
    };

    project.brief = result.brief;
    syncChecklistFromRequirements(project);
    project.status = deriveProjectStatus(project);

    project.history.unshift({
      eventId: uid('HIST'),
      eventType: 'initial_analysis',
      timestamp: new Date(),
      actor: req.user.email,
      summary: `Ran requirement analysis (${result.analysisSource.toUpperCase()}): ${result.summary}`,
      analysisSource: result.analysisSource,
      previousSnapshot,
    });

    await project.save();
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function toggleRequirementInBrief(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const { reqId } = req.params;

    const reqItem = project.analysis?.requirements?.find((r) => r.reqId === reqId);
    if (!reqItem) {
      throw new HttpError(404, `Requirement ${reqId} not found.`);
    }

    reqItem.includedInBrief = !reqItem.includedInBrief;
    const includedSet = new Set(project.brief?.includedRequirementIds || []);
    if (reqItem.includedInBrief) {
      includedSet.add(reqId);
    } else {
      includedSet.delete(reqId);
    }
    project.brief.includedRequirementIds = [...includedSet];

    syncBriefDerivedFields(project);
    syncChecklistFromRequirements(project);
    await project.save();

    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function updateBrief(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const data = req.validatedBody;
    const previousSnapshot = createSnapshot(project);

    if (data.overview !== undefined) project.brief.overview = data.overview;
    if (data.objectives !== undefined) project.brief.objectives = data.objectives;
    if (data.features !== undefined) project.brief.features = data.features;
    if (data.deliverables !== undefined) project.brief.deliverables = data.deliverables;
    if (data.technicalRequirements !== undefined) {
      project.brief.technicalRequirements = data.technicalRequirements;
    }
    if (data.deadlines !== undefined) project.brief.deadlines = data.deadlines;
    if (data.responsibilities !== undefined) project.brief.responsibilities = data.responsibilities;
    if (data.unresolvedQuestions !== undefined) {
      project.brief.unresolvedQuestions = data.unresolvedQuestions;
    }
    if (data.customNotes !== undefined) project.brief.customNotes = data.customNotes;

    if (data.includedRequirementIds !== undefined) {
      const selected = new Set(data.includedRequirementIds);
      for (const r of project.analysis?.requirements || []) {
        r.includedInBrief = selected.has(r.reqId);
      }
      project.brief.includedRequirementIds = data.includedRequirementIds;
      syncBriefDerivedFields(project);
      syncChecklistFromRequirements(project);
    } else {
      project.brief.lastUpdatedAt = new Date();
    }

    if (data.status !== undefined) {
      project.status = data.status;
    }

    project.history.unshift({
      eventId: uid('HIST'),
      eventType: 'brief_updated',
      timestamp: new Date(),
      actor: req.user.email,
      summary: 'Updated editable project brief.',
      previousSnapshot,
    });

    await project.save();
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function toggleChecklistItem(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const item = project.checklist.find((c) => c.itemId === req.params.itemId);
    if (!item) {
      throw new HttpError(404, 'Checklist item not found.');
    }

    item.completed = req.validatedBody.completed;
    item.completedAt = item.completed ? new Date() : null;
    project.status = deriveProjectStatus(project);

    await project.save();
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function addChecklistItem(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    project.checklist.push({
      itemId: uid('CHK'),
      requirementId: '',
      title: req.validatedBody.title,
      completed: false,
      completedAt: null,
    });
    project.status = deriveProjectStatus(project);
    await project.save();
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
}

export async function toggleQuestionResolved(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const q = project.analysis?.clientQuestions?.find(
      (item) => item.questionId === req.params.questionId
    );
    if (!q) {
      throw new HttpError(404, 'Question not found.');
    }
    q.resolved = !q.resolved;
    syncBriefDerivedFields(project);
    await project.save();
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function compareResponse(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    if (!project.analysis?.isAnalyzed) {
      throw new HttpError(400, 'Please run initial requirement analysis before comparing a client response.');
    }

    const { clientResponseText, forceDemo } = req.validatedBody;
    const comparison = await compareClientResponse({
      project,
      clientResponseText,
      forceDemo,
    });

    // Store as pendingComparison — NEVER overwrite existing requirements automatically
    project.pendingComparison = comparison;
    project.history.unshift({
      eventId: uid('HIST'),
      eventType: 'response_compared',
      timestamp: new Date(),
      actor: req.user.email,
      summary: `Generated comparison proposal (${comparison.analysisSource.toUpperCase()}): ${comparison.summary}`,
      clientResponseText,
      analysisSource: comparison.analysisSource,
    });

    await project.save();
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function resolveComparison(req, res, next) {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    if (!project.pendingComparison) {
      throw new HttpError(400, 'No pending client response comparison to resolve.');
    }

    const outcome = applyComparisonDecisions(
      project,
      req.validatedBody.decisions,
      req.user.email
    );

    await project.save();
    res.json({ project, outcome });
  } catch (err) {
    next(err);
  }
}
