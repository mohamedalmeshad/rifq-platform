import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createOnlineClassSchema,
  listOnlineClassesSchema,
  onlineClassIdParamSchema,
  updateOnlineClassSchema,
} from './onlineClass.validation.js';
import * as onlineClassController from './onlineClass.controller.js';

const router = Router();

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  enforceBranchIsolation(),
  validateRequest(createOnlineClassSchema),
  onlineClassController.createOnlineClass
);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  enforceBranchIsolation(),
  validateRequest(listOnlineClassesSchema),
  onlineClassController.listOnlineClasses
);

router.patch(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(updateOnlineClassSchema),
  onlineClassController.updateOnlineClass
);

router.delete(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(onlineClassIdParamSchema),
  onlineClassController.deleteOnlineClass
);

export default router;
