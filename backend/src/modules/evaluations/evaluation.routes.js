import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createEvaluationSchema,
  listStudentEvaluationsSchema,
} from './evaluation.validation.js';
import * as evaluationController from './evaluation.controller.js';

const router = Router();

router.post(
  '/evaluations',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(createEvaluationSchema),
  evaluationController.createEvaluation
);

router.get(
  '/students/:studentId/evaluations',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(listStudentEvaluationsSchema),
  evaluationController.listStudentEvaluations
);

export default router;
