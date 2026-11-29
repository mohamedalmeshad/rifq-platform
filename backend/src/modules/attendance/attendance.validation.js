import { z } from 'zod';
import { ATTENDANCE_STATUSES } from './attendance.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

export const recordAttendanceSchema = {
  params: z.object({
    sessionId: objectIdSchema,
  }),
  body: z.object({
    records: z
      .array(
        z.object({
          studentId: objectIdSchema,
          status: z.enum(ATTENDANCE_STATUSES),
          notes: z.string().trim().max(500).optional().default(''),
        })
      )
      .min(1, 'At least one attendance record is required'),
  }),
};

export const sessionAttendanceParamSchema = {
  params: z.object({
    sessionId: objectIdSchema,
  }),
};

export const studentAttendanceSummarySchema = {
  params: z.object({
    studentId: objectIdSchema,
  }),
  query: z.object({
    groupId: objectIdSchema.optional(),
  }),
};
