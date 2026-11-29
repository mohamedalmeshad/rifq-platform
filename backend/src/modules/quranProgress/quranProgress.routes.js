import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  createQuranProgressSchema,
  listStudentQuranProgressSchema,
  studentWeaknessAnalyticsSchema,
} from './quranProgress.validation.js';
import * as quranProgressController from './quranProgress.controller.js';

const router = Router();

router.post(
  '/quran-progress',
  authenticateJWT,
  authorizeRoles('TEACHER'),
  validateRequest(createQuranProgressSchema),
  quranProgressController.logQuranProgress
);

router.get(
  '/students/:studentId/quran-progress',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(listStudentQuranProgressSchema),
  quranProgressController.listStudentQuranProgress
);

router.get(
  '/students/:studentId/weakness-analytics',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'),
  validateRequest(studentWeaknessAnalyticsSchema),
  quranProgressController.getWeaknessAnalytics
);

export default router;
