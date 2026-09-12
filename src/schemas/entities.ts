import { z } from 'zod';
import { BaseRecordSchema, RecordStatusSchema } from './base';

// ── Users & Memberships ──

export const AuthRoleSchema = z.enum([
  'super_admin',
  'organisation_admin',
  'programme_director',
  'teacher',
  'finance',
  'viewer',
  'guardian',
  'learner'
]);

export const PlatformRoleSchema = z.enum(['super_admin']).nullable().optional();

export const AuthUserSchema = z.object({
  uid: z.string(),
  email: z.string().nullable(),
  displayName: z.string().nullable(),
  role: AuthRoleSchema.optional(),
  platformRole: PlatformRoleSchema,
  organisationId: z.string().optional(),
  accountStatus: z.enum(['active', 'disabled']).optional(),
  activeMembershipId: z.string().optional(),
  schemaVersion: z.number().default(1),
});

export const MembershipStatusSchema = z.enum(['invited', 'active', 'disabled', 'revoked']);

export const OrganisationMembershipSchema = BaseRecordSchema.extend({
  userId: z.string(),
  email: z.string(),
  displayName: z.string().optional(),
  role: AuthRoleSchema,
  membershipStatus: MembershipStatusSchema,
  isDefaultOrganisation: z.boolean().optional(),
  joinedAt: z.string(),
  invitedAt: z.string().optional(),
  acceptedAt: z.string().optional(),
  disabledAt: z.string().optional(),
  revokedAt: z.string().optional(),
  lastActiveAt: z.string().optional(),
});

// ── People ──

export const StaffSchema = BaseRecordSchema.extend({
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().optional(),
  mobileNumber: z.string().optional(),
  role: z.string(),
  specialisation: z.string().optional(),
  employmentType: z.string().optional(),
  startDate: z.string().optional(),
  staffStatus: RecordStatusSchema,
  notes: z.string().optional(),
});

export const LearnerSchema = BaseRecordSchema.extend({
  firstName: z.string(),
  lastName: z.string(),
  preferredName: z.string().optional(),
  dateOfBirth: z.string().optional(),
  school: z.string().optional(),
  gradeOrClass: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  emergencyInformation: z.string().optional(),
  medicalNotes: z.string().optional(),
  learnerStatus: RecordStatusSchema,
  notes: z.string().optional(),
  photoUrl: z.string().optional(),
  sourceRegistryStatus: z.string().optional(),
  requiresVerification: z.boolean().optional(),
  verificationNote: z.string().optional(),
  demoSource: z.string().optional(),
  demoSeedVersion: z.string().optional(),
});

export const GuardianSchema = BaseRecordSchema.extend({
  firstName: z.string(),
  lastName: z.string(),
  mobileNumber: z.string(),
  email: z.string().optional(),
  address: z.string().optional(),
  communicationPreference: z.string().optional(),
  notes: z.string().optional(),
});

// ── Core Operations ──

export const ProgrammeSchema = BaseRecordSchema.extend({
  name: z.string(),
  programmeType: z.string(),
  description: z.string().optional(),
  programmeStatus: RecordStatusSchema,
});

export const ProgrammeGroupSchema = BaseRecordSchema.extend({
  programmeId: z.string(),
  name: z.string(),
  groupType: z.string(),
  level: z.string().optional(),
  danceLevelId: z.string().optional(),
  teacherId: z.string().optional(),
  venue: z.string().optional(),
  capacity: z.number().optional(),
  groupStatus: RecordStatusSchema,
});

export const EnrolmentStatusSchema = z.enum(['active', 'paused', 'completed', 'withdrawn']);

export const EnrolmentSchema = BaseRecordSchema.extend({
  learnerId: z.string(),
  groupId: z.string(),
  programmeId: z.string(),
  startDate: z.string(),
  endDate: z.string().optional(),
  enrolmentStatus: EnrolmentStatusSchema,
  notes: z.string().optional(),
});

// ── Sessions & Attendance ──

export const SessionTypeSchema = z.enum(['lesson', 'rehearsal', 'workshop', 'performance', 'assessment', 'audition']);
export const SessionStatusSchema = z.enum(['scheduled', 'completed', 'cancelled', 'postponed']);

export const SessionSchema = BaseRecordSchema.extend({
  groupId: z.string(),
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  venue: z.string().optional(),
  teacherIds: z.array(z.string()),
  sessionType: SessionTypeSchema,
  sessionStatus: SessionStatusSchema,
  notes: z.string().optional(),
});

export const AttendanceStatusSchema = z.enum(['present', 'absent', 'late', 'excused']);

export const AttendanceSchema = BaseRecordSchema.extend({
  sessionId: z.string(),
  learnerId: z.string(),
  attendanceStatus: AttendanceStatusSchema,
  arrivalTime: z.string().optional(),
  departureTime: z.string().optional(),
  notes: z.string().optional(),
  markedBy: z.string(),
});

// ── Imports ──

export const ImportJobStatusSchema = z.enum(['draft', 'mapping', 'validating', 'ready', 'processing', 'completed', 'failed', 'cancelled']);
export const ImportModeSchema = z.enum(['create_only', 'create_update', 'dry_run']);

export const ImportJobSchema = BaseRecordSchema.extend({
  entityType: z.enum(['learner', 'staff', 'guardian', 'programme', 'group', 'enrolment']),
  jobStatus: ImportJobStatusSchema,
  totalRows: z.number(),
  validRows: z.number(),
  invalidRows: z.number(),
  importedRows: z.number(),
  updatedRows: z.number(),
  skippedRows: z.number(),
  failedRows: z.number(),
  validationSummary: z.object({
    valid: z.boolean(),
    errors: z.array(z.object({ row: z.number(), message: z.string() })).optional(),
  }).optional(),
  fileUrl: z.string().optional(),
  mappingConfig: z.record(z.string(), z.any()).optional(),
  mode: ImportModeSchema,
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
});
