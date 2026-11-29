import { z } from 'zod';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const listTeachersSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    branchId: objectIdSchema.optional(),
    search: z.string().trim().min(1).optional(),
  }),
};

export const teacherIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};
