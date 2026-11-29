import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createParentSchema,
  linkStudentSchema,
  listParentsSchema,
  unlinkStudentSchema,
} from './parent.validation.js';
import * as parentController from './parent.controller.js';

const router = Router();

router.get('/me/children', authenticateJWT, authorizeRoles('PARENT'), parentController.getMyChildren);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(listParentsSchema),
  parentController.listParents
);

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(createParentSchema),
  parentController.createParent
);

router.post(
  '/:id/link-student',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(linkStudentSchema),
  parentController.linkStudent
);

router.delete(
  '/:id/unlink-student/:studentId',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(unlinkStudentSchema),
  parentController.unlinkStudent
);

export default router;
