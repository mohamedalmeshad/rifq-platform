import { z } from 'zod';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const createParentSchema = {
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().trim().email('Valid email address is required').toLowerCase(),
    password: z.string().min(8).max(128).optional(),
    phone: z.string().trim().max(30).optional().default(''),
    branchId: objectIdSchema.optional(),
    studentIds: z.array(objectIdSchema).optional().default([]),
  }),
};

export const listParentsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    search: z.string().trim().min(1).optional(),
    branchId: objectIdSchema.optional(),
  }),
};

export const linkStudentSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    studentId: objectIdSchema,
  }),
};

export const unlinkStudentSchema = {
  params: z.object({
    id: objectIdSchema,
    studentId: objectIdSchema,
  }),
};
