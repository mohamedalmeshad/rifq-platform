import { z } from 'zod';
import { USER_ROLES, USER_STATUSES } from './user.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const createUserSchema = {
  body: z
    .object({
      email: z.string().trim().email('Valid email address is required').toLowerCase(),
      password: z
        .string()
        .min(8, 'Password must be at least 8 characters long')
        .max(128, 'Password must not exceed 128 characters'),
      role: z.enum(['MANAGER', 'TEACHER']),
      fullName: z.string().trim().min(2).max(120).optional(),
      branchId: objectIdSchema.optional(),
      academyId: objectIdSchema.optional(),
      assignedGroupIds: z.array(objectIdSchema).optional().default([]),
    })
    .superRefine((data, ctx) => {
      if (data.role === 'TEACHER' && !data.fullName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fullName'],
          message: 'fullName is required when creating a TEACHER account',
        });
      }
    }),
};

export const listUsersSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    role: z.enum(USER_ROLES).optional(),
    status: z.enum(USER_STATUSES).optional(),
    branchId: objectIdSchema.optional(),
    search: z.string().trim().min(1).optional(),
  }),
};

export const updateUserStatusSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    status: z.enum(USER_STATUSES),
    unlockAccount: z.boolean().optional(),
  }),
};
