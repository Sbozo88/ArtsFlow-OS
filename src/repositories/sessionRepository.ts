import { BaseRepository } from './BaseRepository';
import type { Session } from '../types';
import { query, where, getDocs } from 'firebase/firestore';
import { normaliseSession } from './normaliseTeachingRecords';

class SessionRepository extends BaseRepository<Session> {
  constructor() {
    super('sessions');
  }

  protected override decodeRecord(data: Record<string, unknown>): Session {
    return normaliseSession(data);
  }

  async getByGroupId(orgId: string, groupId: string): Promise<Session[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('groupId', '==', groupId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => this.decodeRecord(doc.data()))
      .filter(doc => doc.status !== 'deleted');
  }

  async getByGroup(orgId: string, groupId: string): Promise<Session[]> {
    return this.getByGroupId(orgId, groupId);
  }

  async getByDate(orgId: string, date: string): Promise<Session[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('date', '==', date)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => this.decodeRecord(doc.data()))
      .filter(doc => doc.status !== 'deleted');
  }

  async getByDateRange(orgId: string, startDate: string, endDate: string): Promise<Session[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => this.decodeRecord(doc.data()))
      .filter(doc => doc.status !== 'deleted');
  }
}

export const sessionRepository = new SessionRepository();
