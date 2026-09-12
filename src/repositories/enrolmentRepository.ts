import { BaseRepository } from './BaseRepository';
import type { Enrolment, ResultSet } from '../types';
import { query, where, getDocs } from 'firebase/firestore';

import { EnrolmentSchema } from '../schemas/entities';

class EnrolmentRepository extends BaseRepository<Enrolment> {
  constructor() {
    super('enrolments', EnrolmentSchema);
  }

  async getByLearnerId(orgId: string, learnerId: string): Promise<ResultSet<Enrolment>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('learnerId', '==', learnerId)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getByLearner(orgId: string, learnerId: string): Promise<ResultSet<Enrolment>> {
    return this.getByLearnerId(orgId, learnerId);
  }

  async getByGroupId(orgId: string, groupId: string): Promise<ResultSet<Enrolment>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('groupId', '==', groupId)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getActiveByGroupId(orgId: string, groupId: string): Promise<ResultSet<Enrolment>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('groupId', '==', groupId),
      where('enrolmentStatus', '==', 'active')
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getActiveDuplicate(orgId: string, learnerId: string, groupId: string): Promise<Enrolment | null> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('learnerId', '==', learnerId),
      where('groupId', '==', groupId),
      where('enrolmentStatus', '==', 'active')
    );
    const snapshot = await getDocs(q);
    if (snapshot.docs.length > 0) {
      return this.decodeRecord(snapshot.docs[0].data(), snapshot.docs[0].id);
    }
    return null;
  }
}

export const enrolmentRepository = new EnrolmentRepository();
