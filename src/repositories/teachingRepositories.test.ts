import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ getDocs: vi.fn(), getDoc: vi.fn() }));
vi.mock('../lib/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(), doc: vi.fn(), setDoc: vi.fn(), updateDoc: vi.fn(),
  query: vi.fn(), where: vi.fn(), limit: vi.fn(),
  getDocs: mocks.getDocs, getDoc: mocks.getDoc,
}));

import { sessionRepository } from './sessionRepository';
import { programmeGroupRepository } from './programmeGroupRepository';

describe('teaching repository read boundaries', () => {
  beforeEach(() => vi.resetAllMocks());

  it('normalises organisation lists, details and group session queries', async () => {
    const data = {
      id: 'session',
      organisationId: 'demo',
      sessionDate: '2026-09-02',
      staffId: 'teacher',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      createdBy: 'user1',
      updatedBy: 'user1',
      status: 'active',
      groupId: 'group',
      sessionType: 'lesson',
      sessionStatus: 'scheduled',
      startTime: '09:00',
      endTime: '10:00'
    };
    mocks.getDocs.mockResolvedValue({ docs: [{ data: () => data }] });
    mocks.getDoc.mockResolvedValue({ exists: () => true, data: () => data });
    for (const records of [await sessionRepository.getByOrganisation('demo'), await sessionRepository.getByGroupId('demo', 'group')]) {
      expect(records[0]).toMatchObject({ date: '2026-09-02', teacherIds: ['teacher'] });
    }
    expect(await sessionRepository.getById('demo', 'session')).toMatchObject({ date: '2026-09-02', teacherIds: ['teacher'] });
    expect(await sessionRepository.getById('other', 'session')).toBeNull();
  });

  it('normalises groups while preserving soft deletion', async () => {
    const baseFields = {
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      createdBy: 'user1',
      updatedBy: 'user1',
      programmeId: 'prog1',
      name: 'Group 1',
      groupStatus: 'active'
    };
    mocks.getDocs.mockResolvedValue({ docs: [
      { data: () => ({ ...baseFields, id: 'active', organisationId: 'demo', status: 'active' }) },
      { data: () => ({ ...baseFields, id: 'deleted', organisationId: 'demo', status: 'deleted' }) },
    ] });
    const result = await programmeGroupRepository.getByOrganisation('demo');
    expect(result.length).toBe(1);
    expect(result[0]).toMatchObject({ ...baseFields, id: 'active', organisationId: 'demo', status: 'active', groupType: 'unspecified', schemaVersion: 1 });
    expect(result.completeness).toBeDefined();
  });

  it('never drops caller filters on a missing-index error', async () => {
    const error = { code: 'failed-precondition', message: 'index required' };
    mocks.getDocs.mockRejectedValueOnce(error);
    const { where } = await import('firebase/firestore');
    await expect(sessionRepository.getByOrganisation('demo', [where('groupId', '==', 'group')])).rejects.toEqual(error);
    expect(mocks.getDocs).toHaveBeenCalledTimes(1);
  });
});
