import { z } from 'zod';
import { TrustedError } from '../core/errors.js';

const identifier = z.string().trim().min(1).max(160);
const idempotencyKey = z.string().trim().min(8).max(160);
const entityType = z.enum(['learner', 'staff', 'guardian', 'programme', 'group', 'enrolment']);
const reservedFields = new Set([
  'id', 'organisationId', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy',
  'status', 'schemaVersion', 'isDemoRecord',
]);

const importRow = z.record(z.string(), z.unknown()).superRefine((row, ctx) => {
  const keys = Object.keys(row);
  if (keys.length === 0 || keys.length > 40) {
    ctx.addIssue({ code: 'custom', message: 'Each row must contain between 1 and 40 fields.' });
  }
  for (const key of keys) {
    if (reservedFields.has(key)) {
      ctx.addIssue({ code: 'custom', message: `Reserved field is not allowed: ${key}` });
    }
    const value = row[key];
    if (typeof value === 'string' && value.length > 2_000) {
      ctx.addIssue({ code: 'custom', message: `Field ${key} exceeds 2000 characters.` });
    }
    if (value !== null && !['string', 'number', 'boolean', 'undefined'].includes(typeof value)) {
      ctx.addIssue({ code: 'custom', message: `Field ${key} must be a scalar value.` });
    }
  }
});

export const bulkImportCommandSchema = z.object({
  organisationId: identifier,
  idempotencyKey,
  entityType,
  fileName: z.string().trim().min(1).max(255).optional(),
  rows: z.array(importRow).min(1).max(500),
}).strict();

export const membershipRoleCommandSchema = z.object({
  organisationId: identifier,
  idempotencyKey,
  membershipId: identifier,
  newRole: z.enum(['organisation_admin', 'programme_director', 'teacher', 'finance', 'viewer']),
}).strict();

export type BulkImportCommand = z.infer<typeof bulkImportCommandSchema>;
export type MembershipRoleCommand = z.infer<typeof membershipRoleCommandSchema>;

export function validateImportRows(command: BulkImportCommand): Array<Record<string, unknown>> {
  const required: Record<BulkImportCommand['entityType'], readonly string[]> = {
    learner: ['firstName', 'lastName'],
    staff: ['firstName', 'lastName', 'role'],
    guardian: ['firstName', 'lastName'],
    programme: ['name'],
    group: ['name', 'programmeId'],
    enrolment: ['learnerId', 'programmeId'],
  };

  return command.rows.map((row, index) => {
    for (const field of required[command.entityType]) {
      if (typeof row[field] !== 'string' || row[field].trim().length === 0) {
        throw new TrustedError('invalid-input', `Row ${index + 1}: ${field} is required.`);
      }
    }
    return Object.fromEntries(
      Object.entries(row)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]),
    );
  });
}
