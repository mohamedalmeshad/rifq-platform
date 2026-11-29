import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createUserSchema,
  listUsersSchema,
  updateUserStatusSchema,
} from './user.validation.js';
import * as userController from './user.controller.js';

const router = Router();

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(createUserSchema),
  userController.createUser
);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(listUsersSchema),
  userController.listUsers
);

router.patch(
  '/:id/status',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(updateUserStatusSchema),
  userController.updateUserStatus
);

export default router;
