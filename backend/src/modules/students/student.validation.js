import { z } from 'zod';
import { STUDENT_STATUSES } from './student.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

const guardianContactSchema = z
  .object({
    name: z.string().trim().max(120).optional().default(''),
    phone: z.string().trim().max(30).optional().default(''),
    relation: z.string().trim().max(50).optional().default(''),
  })
  .optional();

export const studentIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createStudentSchema = {
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().trim().email('Valid email address is required').toLowerCase(),
    password: z.string().min(8).max(128).optional(),
    dateOfBirth: z.coerce.date(),
    branchId: objectIdSchema.optional(),
    primaryGroupId: objectIdSchema.nullable().optional(),
    secondaryGroupIds: z.array(objectIdSchema).optional().default([]),
    parentIds: z.array(objectIdSchema).optional().default([]),
    guardianContact: guardianContactSchema,
  }),
};

export const listStudentsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    search: z.string().trim().min(1).optional(),
    status: z.enum(STUDENT_STATUSES).optional(),
    groupId: objectIdSchema.optional(),
    branchId: objectIdSchema.optional(),
  }),
};

export const updateStudentSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      fullName: z.string().trim().min(2).max(120).optional(),
      dateOfBirth: z.coerce.date().optional(),
      primaryGroupId: objectIdSchema.nullable().optional(),
      secondaryGroupIds: z.array(objectIdSchema).optional(),
      parentIds: z.array(objectIdSchema).optional(),
      guardianContact: guardianContactSchema,
      status: z.enum(STUDENT_STATUSES).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update the student',
    }),
};
