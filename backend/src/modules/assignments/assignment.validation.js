import { z } from 'zod';
import { ASSIGNMENT_TYPES } from './assignment.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const assignmentIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createAssignmentSchema = {
  body: z
    .object({
      groupId: objectIdSchema.nullable().optional(),
      studentId: objectIdSchema.nullable().optional(),
      teacherId: objectIdSchema.optional(),
      title: z.string().trim().min(2, 'Assignment title must be at least 2 characters').max(160),
      instructions: z.string().trim().max(2000).optional().default(''),
      assignmentType: z.enum(ASSIGNMENT_TYPES),
      targetSurah: z.coerce.number().int().min(1).max(114).nullable().optional(),
      maxScore: z.coerce.number().min(1).max(1000).optional().default(10),
      dueDate: z.coerce.date(),
      timeLimitMinutes: z.coerce.number().int().min(1).nullable().optional(),
      isLiveRecordingOnly: z.boolean().optional().default(false),
      randomizeQuestions: z.boolean().optional().default(false),
    })
    .superRefine((data, ctx) => {
      if (!data.groupId && !data.studentId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['groupId'],
          message: 'Either groupId or studentId must be provided (Dual Targeting)',
        });
      }
    }),
};

export const listAssignmentsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    groupId: objectIdSchema.optional(),
    studentId: objectIdSchema.optional(),
    assignmentType: z.enum(ASSIGNMENT_TYPES).optional(),
  }),
};

export const submitAssignmentSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    submissionContent: z.string().trim().min(1, 'submissionContent is required').max(5000),
    submissionDurationSeconds: z.coerce.number().min(0).nullable().optional(),
    tabSwitchesCount: z.coerce.number().int().min(0).optional(),
    pasteEventCount: z.coerce.number().int().min(0).optional(),
    isLiveAudioVerified: z.boolean().optional(),
  }),
};

export const listSubmissionsSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
  }),
};

export const gradeSubmissionSchema = {
  params: z.object({
    submissionId: objectIdSchema,
  }),
  body: z.object({
    score: z.coerce.number().min(0, 'Score must be greater than or equal to 0'),
    feedback: z.string().trim().max(2000).optional().default(''),
  }),
};
