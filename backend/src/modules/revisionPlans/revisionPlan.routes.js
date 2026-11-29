import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  generateRevisionPlanSchema,
  listStudentRevisionPlansSchema,
  togglePlanItemSchema,
  transitionPlanStatusSchema,
  updateDraftPlanSchema,
} from './revisionPlan.validation.js';
import * as revisionPlanController from './revisionPlan.controller.js';

const router = Router();

router.post(
  '/revision-plans/generate',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(generateRevisionPlanSchema),
  revisionPlanController.generateRevisionPlan
);

router.get(
  '/students/:studentId/revision-plans',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(listStudentRevisionPlansSchema),
  revisionPlanController.listStudentRevisionPlans
);

router.patch(
  '/revision-plans/:id',
  authenticateJWT,
  authorizeRoles('TEACHER'),
  validateRequest(updateDraftPlanSchema),
  revisionPlanController.updateDraftPlan
);

router.patch(
  '/revision-plans/:id/status',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(transitionPlanStatusSchema),
  revisionPlanController.transitionPlanStatus
);

router.patch(
  '/revision-plans/:id/items/:itemId/toggle',
  authenticateJWT,
  authorizeRoles('TEACHER', 'STUDENT'),
  validateRequest(togglePlanItemSchema),
  revisionPlanController.togglePlanItem
);

export default router;
