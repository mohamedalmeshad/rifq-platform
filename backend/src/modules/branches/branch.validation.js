import { z } from 'zod';
import { BRANCH_STATUSES } from './branch.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const branchIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createBranchSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Branch name must be at least 2 characters').max(120),
    address: z.string().trim().max(300).optional().default(''),
    phone: z.string().trim().max(30).optional().default(''),
    managerUserId: objectIdSchema.nullable().optional(),
    status: z.enum(BRANCH_STATUSES).optional(),
  }),
};

export const listBranchesSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    status: z.enum(BRANCH_STATUSES).optional(),
    search: z.string().trim().min(1).optional(),
  }),
};

export const updateBranchSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      address: z.string().trim().max(300).optional(),
      phone: z.string().trim().max(30).optional(),
      managerUserId: objectIdSchema.nullable().optional(),
      status: z.enum(BRANCH_STATUSES).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update the branch',
    }),
};
