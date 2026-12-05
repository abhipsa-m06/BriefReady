import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  addChecklistItemSchema,
  analyzeProjectSchema,
  compareResponseSchema,
  createProjectSchema,
  resolveComparisonSchema,
  toggleChecklistSchema,
  updateBriefSchema,
  updateProjectSchema,
} from '../validators/projectSchemas.js';
import {
  addChecklistItem,
  analyzeProject,
  compareResponse,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  resolveComparison,
  toggleChecklistItem,
  toggleQuestionResolved,
  toggleRequirementInBrief,
  updateBrief,
  updateProject,
} from '../controllers/projectController.js';

const router = Router();

router.use(requireAuth);

router.get('/', listProjects);
router.post('/', validateBody(createProjectSchema), createProject);
router.get('/:id', getProject);
router.patch('/:id', validateBody(updateProjectSchema), updateProject);
router.delete('/:id', deleteProject);

router.post('/:id/analyze', validateBody(analyzeProjectSchema), analyzeProject);
router.patch('/:id/requirements/:reqId/toggle-brief', toggleRequirementInBrief);
router.patch('/:id/questions/:questionId/toggle', toggleQuestionResolved);

router.patch('/:id/brief', validateBody(updateBriefSchema), updateBrief);

router.post('/:id/checklist', validateBody(addChecklistItemSchema), addChecklistItem);
router.patch('/:id/checklist/:itemId', validateBody(toggleChecklistSchema), toggleChecklistItem);

router.post('/:id/compare', validateBody(compareResponseSchema), compareResponse);
router.post('/:id/compare/resolve', validateBody(resolveComparisonSchema), resolveComparison);

export default router;
