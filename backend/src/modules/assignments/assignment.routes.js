import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  assignmentIdParamSchema,
  createAssignmentSchema,
  gradeSubmissionSchema,
  listAssignmentsSchema,
  listSubmissionsSchema,
  submitAssignmentSchema,
} from './assignment.validation.js';
import * as assignmentController from './assignment.controller.js';

const assignmentRouter = Router();

assignmentRouter.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  enforceBranchIsolation(),
  validateRequest(createAssignmentSchema),
  assignmentController.createAssignment
);

assignmentRouter.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(listAssignmentsSchema),
  assignmentController.listAssignments
);

assignmentRouter.get(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(assignmentIdParamSchema),
  assignmentController.getAssignmentById
);

assignmentRouter.post(
  '/:id/submissions',
  authenticateJWT,
  authorizeRoles('STUDENT'),
  validateRequest(submitAssignmentSchema),
  assignmentController.submitAssignment
);

assignmentRouter.post(
  '/:id/submit',
  authenticateJWT,
  authorizeRoles('STUDENT'),
  validateRequest(submitAssignmentSchema),
  assignmentController.submitAssignment
);

assignmentRouter.get(
  '/:id/submissions',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(listSubmissionsSchema),
  assignmentController.listAssignmentSubmissions
);

export const submissionRoutes = Router();

submissionRoutes.patch(
  '/:submissionId/grade',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(gradeSubmissionSchema),
  assignmentController.gradeSubmission
);

export default assignmentRouter;
