import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createSessionSchema,
  listSessionsSchema,
  sessionIdParamSchema,
  updateSessionSchema,
} from './session.validation.js';
import * as sessionController from './session.controller.js';

const router = Router();

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  enforceBranchIsolation(),
  validateRequest(createSessionSchema),
  sessionController.createSession
);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT'),
  enforceBranchIsolation(),
  validateRequest(listSessionsSchema),
  sessionController.listSessions
);

router.get(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT'),
  validateRequest(sessionIdParamSchema),
  sessionController.getSessionById
);

router.patch(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(updateSessionSchema),
  sessionController.updateSession
);

export default router;
