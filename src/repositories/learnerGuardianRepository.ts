import { BaseRepository } from './BaseRepository';
import type { LearnerGuardian } from '../types';
import { query, where, getDocs } from 'firebase/firestore';

class LearnerGuardianRepository extends BaseRepository<LearnerGuardian> {
  constructor() {
    super('learnerGuardians');
  }

  async getGuardiansForLearner(orgId: string, learnerId: string): Promise<LearnerGuardian[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('learnerId', '==', learnerId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(doc => doc.data() as LearnerGuardian)
      .filter(doc => doc.status !== 'deleted');
  }

  async getLearnersForGuardian(orgId: string, guardianId: string): Promise<LearnerGuardian[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('guardianId', '==', guardianId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(doc => doc.data() as LearnerGuardian)
      .filter(doc => doc.status !== 'deleted');
  }
}

export const learnerGuardianRepository = new LearnerGuardianRepository();
