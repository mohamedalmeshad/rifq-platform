import { z } from 'zod';
import { SESSION_TYPES } from './session.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const sessionIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createSessionSchema = {
  body: z.object({
    groupId: objectIdSchema,
    teacherId: objectIdSchema.optional(),
    date: z.coerce.date(),
    type: z.enum(SESSION_TYPES),
    onlineClassId: objectIdSchema.nullable().optional(),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
};

export const listSessionsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    groupId: objectIdSchema.optional(),
    type: z.enum(SESSION_TYPES).optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
  }),
};

export const updateSessionSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      teacherId: objectIdSchema.optional(),
      date: z.coerce.date().optional(),
      type: z.enum(SESSION_TYPES).optional(),
      onlineClassId: objectIdSchema.nullable().optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update the session',
    }),
};
