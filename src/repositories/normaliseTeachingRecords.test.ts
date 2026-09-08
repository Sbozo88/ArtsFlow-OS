import { describe, expect, it } from 'vitest';
import { normaliseProgrammeGroup, normaliseSession } from './normaliseTeachingRecords';

describe('legacy teaching records', () => {
  it('preserves demo session dates and teacher assignments', () => {
    const session = normaliseSession({ organisationId: 'demo', sessionDate: '2026-09-02', staffId: 'teacher', status: 'deleted' });
    expect(session.date).toBe('2026-09-02');
    expect(session.teacherIds).toEqual(['teacher']);
    expect(session.organisationId).toBe('demo');
    expect(session.status).toBe('deleted');
  });

  it('prefers current fields, including intentionally empty teacher lists', () => {
    expect(normaliseSession({ date: '2026-09-03', sessionDate: '2026-09-02', teacherIds: [], staffId: 'old' })).toMatchObject({ date: '2026-09-03', teacherIds: [] });
  });

  it('handles missing and malformed sortable fields without throwing', () => {
    const session = normaliseSession({ date: null, startTime: 12, teacherIds: [null, 'teacher'] });
    expect(session.date.localeCompare('')).toBe(0);
    expect(session.startTime).toBe('');
    expect(session.teacherIds).toEqual(['teacher']);
  });

  it('labels missing group types honestly and preserves valid values', () => {
    expect(normaliseProgrammeGroup({}).groupType.replace('_', ' ')).toBe('unspecified');
    expect(normaliseProgrammeGroup({ groupType: 'small_group' }).groupType).toBe('small_group');
  });
});
