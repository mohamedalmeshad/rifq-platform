import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import { listTeachersSchema, teacherIdParamSchema } from './teacher.validation.js';
import * as teacherController from './teacher.controller.js';

const router = Router();

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  enforceBranchIsolation(),
  validateRequest(listTeachersSchema),
  teacherController.listTeachers
);

router.get(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(teacherIdParamSchema),
  teacherController.getTeacherById
);

export default router;
