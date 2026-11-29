import { sendSuccess } from '../../common/utils/response.js';
import { notificationService } from './notification.service.js';

export const listMyNotifications = async (req, res, next) => {
  try {
    const { items, unreadCount, pagination } = await notificationService.listMyNotifications({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notifications retrieved successfully',
      data: {
        notifications: items,
        unreadCount,
      },
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markAsRead({
      notificationId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (err) {
    return next(err);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllAsRead({ actor: req.user });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'All notifications marked as read',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const broadcastNotification = async (req, res, next) => {
  try {
    const result = await notificationService.broadcastNotification({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: `Broadcast sent to ${result.recipientCount} recipient(s)`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};
