import { z } from 'zod';
import { EVALUATION_TYPES } from './evaluation.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const createEvaluationSchema = {
  body: z.object({
    studentId: objectIdSchema,
    groupId: objectIdSchema,
    teacherId: objectIdSchema.optional(),
    type: z.enum(EVALUATION_TYPES),
    overallScore: z.coerce.number().min(1, 'overallScore must be between 1 and 10').max(10),
    comments: z.string().trim().max(2000).optional().default(''),
  }),
};

export const listStudentEvaluationsSchema = {
  params: z.object({
    studentId: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    groupId: objectIdSchema.optional(),
    type: z.enum(EVALUATION_TYPES).optional(),
  }),
};
