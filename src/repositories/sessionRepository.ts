import { BaseRepository } from './BaseRepository';
import type { Session, ResultSet } from '../types';
import { query, where, getDocs } from 'firebase/firestore';
import { normaliseSession } from './normaliseTeachingRecords';

import { SessionSchema } from '../schemas/entities';

class SessionRepository extends BaseRepository<Session> {
  constructor() {
    super('sessions', SessionSchema);
  }

  protected override normalizeLegacyRecord(data: Record<string, unknown>): Record<string, unknown> {
    const base = super.normalizeLegacyRecord(data);
    return normaliseSession(base) as unknown as Record<string, unknown>;
  }

  async getByGroupId(orgId: string, groupId: string): Promise<ResultSet<Session>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('groupId', '==', groupId)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getByGroup(orgId: string, groupId: string): Promise<ResultSet<Session>> {
    return this.getByGroupId(orgId, groupId);
  }

  async getByDate(orgId: string, date: string): Promise<ResultSet<Session>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('date', '==', date)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getByDateRange(orgId: string, startDate: string, endDate: string): Promise<ResultSet<Session>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }
}

export const sessionRepository = new SessionRepository();
