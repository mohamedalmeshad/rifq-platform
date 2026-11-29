import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  broadcastNotificationSchema,
  listNotificationsSchema,
  notificationIdParamSchema,
} from './notification.validation.js';
import * as notificationController from './notification.controller.js';

const router = Router();

router.get(
  '/',
  authenticateJWT,
  validateRequest(listNotificationsSchema),
  notificationController.listMyNotifications
);

router.patch('/read-all', authenticateJWT, notificationController.markAllAsRead);

router.patch(
  '/:id/read',
  authenticateJWT,
  validateRequest(notificationIdParamSchema),
  notificationController.markAsRead
);

router.post(
  '/broadcast',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(broadcastNotificationSchema),
  notificationController.broadcastNotification
);

export default router;
