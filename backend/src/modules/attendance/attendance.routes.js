import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  recordAttendanceSchema,
  sessionAttendanceParamSchema,
  studentAttendanceSummarySchema,
} from './attendance.validation.js';
import * as attendanceController from './attendance.controller.js';

const router = Router();

router.post(
  '/sessions/:sessionId/attendance',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(recordAttendanceSchema),
  attendanceController.recordSessionAttendance
);

router.get(
  '/sessions/:sessionId/attendance',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER'),
  validateRequest(sessionAttendanceParamSchema),
  attendanceController.getSessionAttendance
);

router.get(
  '/students/:studentId/attendance-summary',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(studentAttendanceSummarySchema),
  attendanceController.getStudentAttendanceSummary
);

export default router;
