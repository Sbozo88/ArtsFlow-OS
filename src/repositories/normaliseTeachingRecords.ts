import type { ProgrammeGroup, Session } from '../types';

const stringValue = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

// Older demo/import records predate the current teaching schema. Adapt on read;
// do not overwrite historical dates or infer a different organisation.
export function normaliseSession(data: Record<string, unknown>): Session {
  return {
    ...data,
    date: stringValue(data.date, stringValue(data.sessionDate)),
    startTime: stringValue(data.startTime),
    endTime: stringValue(data.endTime),
    teacherIds: Array.isArray(data.teacherIds)
      ? data.teacherIds.filter((id): id is string => typeof id === 'string')
      : typeof data.staffId === 'string' ? [data.staffId] : [],
  } as unknown as Session;
}

export function normaliseProgrammeGroup(data: Record<string, unknown>): ProgrammeGroup {
  return {
    ...data,
    groupType: stringValue(data.groupType, 'unspecified'),
  } as unknown as ProgrammeGroup;
}
