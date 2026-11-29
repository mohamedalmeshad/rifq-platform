import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createGroupSchema,
  enrollStudentSchema,
  groupIdParamSchema,
  listGroupsSchema,
  removeStudentSchema,
  updateGroupSchema,
} from './group.validation.js';
import * as groupController from './group.controller.js';

const router = Router();

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(createGroupSchema),
  groupController.createGroup
);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT'),
  enforceBranchIsolation(),
  validateRequest(listGroupsSchema),
  groupController.listGroups
);

router.get(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT'),
  validateRequest(groupIdParamSchema),
  groupController.getGroupById
);

router.patch(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(updateGroupSchema),
  groupController.updateGroup
);

router.post(
  '/:id/students',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(enrollStudentSchema),
  groupController.enrollStudent
);

router.delete(
  '/:id/students/:studentId',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(removeStudentSchema),
  groupController.removeStudent
);

export default router;
