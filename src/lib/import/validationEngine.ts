import { z } from 'zod';
import {
  LearnerSchema, StaffSchema, GuardianSchema,
  ProgrammeSchema, ProgrammeGroupSchema, EnrolmentSchema
} from '../../schemas/entities';

export type EntitySchemaResolver = (entityType: string) => z.ZodTypeAny | null;

const baseFieldsToOmit = {
  id: true,
  organisationId: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true,
  updatedBy: true,
  status: true,
  isDemoRecord: true,
  schemaVersion: true,
} as const;

export const coreSchemas: Record<string, z.ZodTypeAny> = {
  learner: LearnerSchema.omit({ ...baseFieldsToOmit, learnerStatus: true }),
  staff: StaffSchema.omit({ ...baseFieldsToOmit, staffStatus: true }),
  guardian: GuardianSchema.omit(baseFieldsToOmit),
  programme: ProgrammeSchema.omit({ ...baseFieldsToOmit, programmeStatus: true }),
  group: ProgrammeGroupSchema.omit({ ...baseFieldsToOmit, groupStatus: true }),
  enrolment: EnrolmentSchema.omit(baseFieldsToOmit),
};

export interface ValidationResult<T> {
  isValid: boolean;
  data?: T;
  errors?: string[];
}

export function validateSystemObject<T = any>(
  entityType: string,
  data: Partial<T>
): ValidationResult<T> {
  const schema = coreSchemas[entityType];

  if (!schema) {
    return { isValid: false, errors: [`No schema found for entity type: ${entityType}`] };
  }

  const result = schema.safeParse(data);

  if (result.success) {
    return { isValid: true, data: result.data as T };
  } else {
    return {
      isValid: false,
      errors: result.error.issues.map(e => `${e.path.length > 0 ? e.path.join('.') + ': ' : ''}${e.message}`)
    };
  }
}

export async function detectDuplicates(
  entityType: string,
  data: any[],
  existingRecords: any[]
): Promise<number[]> {
  const duplicateIndices: number[] = [];

  // Basic duplicate detection based on email or phone
  data.forEach((row, index) => {
    let isDuplicate = false;

    if (entityType === 'learner') {
      if (row.email) {
        isDuplicate = existingRecords.some(r => r.email?.toLowerCase() === row.email.toLowerCase());
      } else if (row.firstName && row.lastName) {
        // Fallback for learners without email
        isDuplicate = existingRecords.some(r =>
          r.firstName?.toLowerCase() === row.firstName.toLowerCase() &&
          r.lastName?.toLowerCase() === row.lastName.toLowerCase()
        );
      }
    } else if (entityType === 'staff' || entityType === 'guardian') {
      if (row.email) {
        isDuplicate = existingRecords.some(r => r.email?.toLowerCase() === row.email.toLowerCase());
      } else if (row.mobileNumber) {
        isDuplicate = existingRecords.some(r => r.mobileNumber === row.mobileNumber);
      }
    }

    if (isDuplicate) {
      duplicateIndices.push(index);
    }
  });

  return duplicateIndices;
}
