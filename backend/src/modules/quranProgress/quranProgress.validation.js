import { z } from 'zod';
import { QURAN_PROGRESS_TYPES } from './quranProgress.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const createQuranProgressSchema = {
  body: z.object({
    studentId: objectIdSchema,
    sessionId: objectIdSchema.nullable().optional(),
    surah: z.coerce.number().int().min(1, 'Surah must be between 1 and 114').max(114),
    startAyah: z.coerce.number().int().min(1, 'startAyah must be >= 1'),
    endAyah: z.coerce.number().int().min(1, 'endAyah must be >= 1'),
    type: z.enum(QURAN_PROGRESS_TYPES),
    score: z.coerce.number().min(1, 'score must be between 1 and 10').max(10),
    tajweedScore: z.coerce.number().min(1, 'tajweedScore must be between 1 and 10').max(10),
    mistakeCount: z.coerce.number().int().min(0).optional().default(0),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
};

export const listStudentQuranProgressSchema = {
  params: z.object({
    studentId: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    surah: z.coerce.number().int().min(1).max(114).optional(),
    type: z.enum(QURAN_PROGRESS_TYPES).optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
  }),
};

export const studentWeaknessAnalyticsSchema = {
  params: z.object({
    studentId: objectIdSchema,
  }),
};
