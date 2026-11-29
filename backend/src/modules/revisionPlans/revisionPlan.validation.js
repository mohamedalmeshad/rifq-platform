import { z } from 'zod';
import { REVISION_PLAN_STATUSES } from './revisionPlan.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const generateRevisionPlanSchema = {
  body: z.object({
    studentId: objectIdSchema,
    maxItems: z.coerce.number().int().min(1).max(30).optional().default(5),
  }),
};

export const listStudentRevisionPlansSchema = {
  params: z.object({
    studentId: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    status: z.enum(REVISION_PLAN_STATUSES).optional(),
  }),
};

export const updateDraftPlanSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    items: z
      .array(
        z.object({
          surah: z.coerce.number().int().min(1).max(114),
          startAyah: z.coerce.number().int().min(1),
          endAyah: z.coerce.number().int().min(1),
          priorityIndex: z.coerce.number().min(0).optional().default(0),
          isCompleted: z.boolean().optional().default(false),
        })
      )
      .min(1, 'A revision plan must contain at least one item'),
  }),
};

export const transitionPlanStatusSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    status: z.enum(['APPROVED', 'ACTIVE', 'COMPLETED', 'CANCELLED']),
  }),
};

export const togglePlanItemSchema = {
  params: z.object({
    id: objectIdSchema,
    itemId: objectIdSchema,
  }),
};
