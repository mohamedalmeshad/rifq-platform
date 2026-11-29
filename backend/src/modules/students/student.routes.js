import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createStudentSchema,
  listStudentsSchema,
  studentIdParamSchema,
  updateStudentSchema,
} from './student.validation.js';
import * as studentController from './student.controller.js';

const router = Router();

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(createStudentSchema),
  studentController.createStudent
);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  enforceBranchIsolation(),
  validateRequest(listStudentsSchema),
  studentController.listStudents
);

router.get(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(studentIdParamSchema),
  studentController.getStudentById
);

router.patch(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(updateStudentSchema),
  studentController.updateStudent
);

export default router;
