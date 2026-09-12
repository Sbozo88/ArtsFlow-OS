import { z } from 'zod';

export const RecordStatusSchema = z.enum(['active', 'inactive', 'archived', 'deleted']);

export const BaseRecordSchema = z.object({
  id: z.string(),
  organisationId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: z.string(),
  updatedBy: z.string(),
  status: RecordStatusSchema,
  isDemoRecord: z.boolean().optional(),
  schemaVersion: z.number().default(1),
});
