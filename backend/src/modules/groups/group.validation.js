import { z } from 'zod';
import { GROUP_STATUSES, GROUP_TRACK_TYPES } from './group.model.js';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

const scheduleSlotSchema = z.object({
  day: z.string().trim().min(1, 'Schedule day is required').max(30),
  time: z.string().trim().min(1, 'Schedule time is required').max(40),
});

export const groupIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createGroupSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(120),
    branchId: objectIdSchema.optional(),
    teacherId: objectIdSchema.nullable().optional(),
    trackType: z.enum(GROUP_TRACK_TYPES).default('QURAN_MEMORIZATION'),
    subject: z.string().trim().max(120).optional().default(''),
    curriculumDescription: z.string().trim().max(1000).optional().default(''),
    schedule: z.array(scheduleSlotSchema).optional().default([]),
    level: z.string().trim().max(60).optional().default(''),
    status: z.enum(GROUP_STATUSES).optional().default('ACTIVE'),
  }),
};

export const listGroupsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    branchId: objectIdSchema.optional(),
    teacherId: objectIdSchema.optional(),
    trackType: z.enum(GROUP_TRACK_TYPES).optional(),
    status: z.enum(GROUP_STATUSES).optional(),
    search: z.string().trim().min(1).optional(),
  }),
};

export const updateGroupSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      teacherId: objectIdSchema.nullable().optional(),
      trackType: z.enum(GROUP_TRACK_TYPES).optional(),
      subject: z.string().trim().max(120).optional(),
      curriculumDescription: z.string().trim().max(1000).optional(),
      schedule: z.array(scheduleSlotSchema).optional(),
      level: z.string().trim().max(60).optional(),
      status: z.enum(GROUP_STATUSES).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update the group',
    }),
};

export const enrollStudentSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    studentId: objectIdSchema,
  }),
};

export const removeStudentSchema = {
  params: z.object({
    id: objectIdSchema,
    studentId: objectIdSchema,
  }),
};
