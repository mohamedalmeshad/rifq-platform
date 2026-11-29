import { z } from 'zod';
import { DELIVERY_CHANNELS } from './notification.model.js';
import { USER_ROLES } from '../users/user.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const listNotificationsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    unreadOnly: z
      .enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),
  }),
};

export const notificationIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const broadcastNotificationSchema = {
  body: z.object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(150),
    message: z.string().trim().min(2, 'Message must be at least 2 characters').max(2000),
    branchId: objectIdSchema.optional(),
    roles: z.array(z.enum(USER_ROLES)).optional(),
    deliveryChannels: z
      .array(z.enum(DELIVERY_CHANNELS))
      .min(1)
      .optional()
      .default(['IN_APP']),
  }),
};
