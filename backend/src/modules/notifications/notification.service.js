import { Notification } from './notification.model.js';
import { User } from '../users/user.model.js';
import { Student } from '../students/student.model.js';
import { Parent } from '../parents/parent.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { pushProvider } from './providers/pushProvider.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import { ForbiddenError, NotFoundError } from '../../common/errors/index.js';

export const createNotificationService = ({
  NotificationModel = Notification,
  UserModel = User,
  StudentModel = Student,
  ParentModel = Parent,
  pushAdapter = pushProvider,
  auditService = systemAuditService,
} = {}) => {
  const sendNotification = async ({
    recipientUserId,
    branchId = null,
    title,
    message,
    deliveryChannels = ['IN_APP'],
  }) => {
    const normalizedChannels = [
      ...new Set(
        Array.isArray(deliveryChannels) && deliveryChannels.length > 0
          ? deliveryChannels
          : ['IN_APP']
      ),
    ];

    const notification = await NotificationModel.create({
      recipientUserId,
      branchId: branchId ?? null,
      title,
      message,
      deliveryChannels: normalizedChannels,
      isRead: false,
    });

    let pushResult = null;
    if (normalizedChannels.includes('PUSH')) {
      const recipient = await UserModel.findById(recipientUserId)
        .select('fcmTokens status')
        .lean();

      if (recipient && recipient.status === 'ACTIVE' && recipient.fcmTokens?.length > 0) {
        pushResult = await pushAdapter.sendPush(recipient.fcmTokens, {
          notificationId: String(notification._id),
          title,
          message,
        });
      }
    }

    return {
      notification,
      pushResult,
    };
  };

  /**
   * Age-Aware Notification Routing:
   * - Minor (< 18 / !isIndependent): notifies linked Parent user accounts AND the student.
   * - Independent (18+ / isIndependent): notifies the student directly (does NOT notify parents).
   */
  const notifyStudentContext = async ({
    studentId,
    title,
    message,
    deliveryChannels = ['IN_APP', 'PUSH'],
  }) => {
    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    const recipientIds = new Set();
    if (student.userId) {
      recipientIds.add(String(student.userId));
    }

    if (!student.isIndependent && student.parentIds?.length > 0) {
      const parents = await ParentModel.find({ _id: { $in: student.parentIds } })
        .select('userId')
        .lean();
      for (const parent of parents) {
        if (parent.userId) {
          recipientIds.add(String(parent.userId));
        }
      }
    }

    const notifiedUserIds = [...recipientIds];
    const results = await Promise.all(
      notifiedUserIds.map((recipientUserId) =>
        sendNotification({
          recipientUserId,
          branchId: student.branchId ?? null,
          title,
          message,
          deliveryChannels,
        })
      )
    );

    return {
      studentId: student._id,
      isIndependent: Boolean(student.isIndependent),
      notifiedUserIds,
      notifications: results.map((r) => r.notification),
    };
  };

  const listMyNotifications = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination(query);
    const baseFilter = { recipientUserId: actor.userId };
    const filter = query.unreadOnly ? { ...baseFilter, isRead: false } : baseFilter;

    const [items, totalItems, unreadCount] = await Promise.all([
      NotificationModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      NotificationModel.countDocuments(filter),
      NotificationModel.countDocuments({ recipientUserId: actor.userId, isRead: false }),
    ]);

    return {
      items,
      unreadCount,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const markAsRead = async ({ notificationId, actor }) => {
    const notification = await NotificationModel.findById(notificationId);
    if (!notification) {
      throw new NotFoundError('Notification not found', 'RESOURCE_NOT_FOUND');
    }

    if (String(notification.recipientUserId) !== String(actor.userId)) {
      throw new ForbiddenError(
        'You can only mark your own notifications as read',
        'RBAC_FORBIDDEN'
      );
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    return notification;
  };

  const markAllAsRead = async ({ actor }) => {
    const result = await NotificationModel.updateMany(
      { recipientUserId: actor.userId, isRead: false },
      { $set: { isRead: true } }
    );

    return {
      modifiedCount: result?.modifiedCount ?? 0,
    };
  };

  const broadcastNotification = async ({ payload, actor, ipAddress }) => {
    let targetBranchId = payload.branchId ?? null;

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      if (targetBranchId && String(targetBranchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Branch managers can only broadcast within their own branch',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      targetBranchId = actor.branchId;
    }

    const userFilter = { status: 'ACTIVE' };
    if (targetBranchId) {
      userFilter.branchId = targetBranchId;
    }
    if (payload.roles?.length > 0) {
      userFilter.role = { $in: payload.roles };
    }

    const recipients = await UserModel.find(userFilter)
      .select('_id branchId fcmTokens')
      .lean();

    const channels = [
      ...new Set(payload.deliveryChannels?.length > 0 ? payload.deliveryChannels : ['IN_APP']),
    ];

    if (recipients.length === 0) {
      return {
        recipientCount: 0,
        branchId: targetBranchId,
        pushResult: null,
      };
    }

    const docs = recipients.map((user) => ({
      recipientUserId: user._id,
      branchId: targetBranchId ?? user.branchId ?? null,
      title: payload.title,
      message: payload.message,
      deliveryChannels: channels,
      isRead: false,
    }));

    await NotificationModel.insertMany(docs);

    let pushResult = null;
    if (channels.includes('PUSH')) {
      const allTokens = recipients.flatMap((u) => u.fcmTokens || []);
      if (allTokens.length > 0) {
        pushResult = await pushAdapter.sendPush(allTokens, {
          title: payload.title,
          message: payload.message,
          broadcast: true,
        });
      }
    }

    await auditService.logAudit({
      action: `NOTIFICATION_BROADCAST:${targetBranchId || 'GLOBAL'}:${recipients.length}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      recipientCount: recipients.length,
      branchId: targetBranchId,
      pushResult,
    };
  };

  return {
    sendNotification,
    notifyStudentContext,
    listMyNotifications,
    markAsRead,
    markAllAsRead,
    broadcastNotification,
  };
};

export const notificationService = createNotificationService();
export default notificationService;
