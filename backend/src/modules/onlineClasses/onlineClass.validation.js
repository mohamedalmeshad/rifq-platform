import { z } from 'zod';

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character ObjectId');

const httpsUrlSchema = z
  .string()
  .trim()
  .url('meetingUrl must be a valid URL')
  .refine(
    (value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'meetingUrl must use the HTTPS protocol' }
  );

export const onlineClassIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createOnlineClassSchema = {
  body: z.object({
    groupId: objectIdSchema,
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(150),
    meetingUrl: httpsUrlSchema,
    scheduledAt: z.coerce.date(),
    createSession: z.boolean().optional().default(false),
    sessionId: objectIdSchema.optional(),
    sessionNotes: z.string().trim().max(500).optional(),
  }),
};

export const listOnlineClassesSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().trim().min(1).optional(),
    groupId: objectIdSchema.optional(),
    upcoming: z
      .enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),
  }),
};

export const updateOnlineClassSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(2).max(150).optional(),
      meetingUrl: httpsUrlSchema.optional(),
      scheduledAt: z.coerce.date().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update the online class',
    }),
};
