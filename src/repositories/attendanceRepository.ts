import { BaseRepository } from './BaseRepository';
import type { Attendance, ResultSet } from '../types';
import { query, where, getDocs } from 'firebase/firestore';

import { AttendanceSchema } from '../schemas/entities';

class AttendanceRepository extends BaseRepository<Attendance> {
  constructor() {
    super('attendance', AttendanceSchema);
  }

  async getBySessionId(orgId: string, sessionId: string): Promise<ResultSet<Attendance>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('sessionId', '==', sessionId)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getByLearnerId(orgId: string, learnerId: string): Promise<ResultSet<Attendance>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('learnerId', '==', learnerId)
    );
    const snapshot = await getDocs(q);
    return this.decodeResultSet(snapshot.docs);
  }

  async getByLearner(orgId: string, learnerId: string): Promise<ResultSet<Attendance>> {
    return this.getByLearnerId(orgId, learnerId);
  }

  async getDuplicate(orgId: string, sessionId: string, learnerId: string): Promise<Attendance | null> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('sessionId', '==', sessionId),
      where('learnerId', '==', learnerId)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const data = this.decodeRecord(snapshot.docs[0].data(), snapshot.docs[0].id);
    if (data && data.status !== 'deleted') return data;
    return null;
  }
}

export const attendanceRepository = new AttendanceRepository();
