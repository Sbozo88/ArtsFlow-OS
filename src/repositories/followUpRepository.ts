import { BaseRepository } from './BaseRepository';
import type { FollowUp } from '../types';
import { query, where, getDocs } from 'firebase/firestore';

class FollowUpRepository extends BaseRepository<FollowUp> {
  constructor() {
    super('followUps');
  }

  async getByLearnerId(orgId: string, learnerId: string): Promise<FollowUp[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('learnerId', '==', learnerId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => doc.data() as FollowUp)
      .filter(doc => doc.status !== 'deleted');
  }

  async getByOwnerId(orgId: string, ownerId: string): Promise<FollowUp[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('ownerId', '==', ownerId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => doc.data() as FollowUp)
      .filter(doc => doc.status !== 'deleted');
  }

  async getByStatus(orgId: string, followUpStatus: string): Promise<FollowUp[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('followUpStatus', '==', followUpStatus)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => doc.data() as FollowUp)
      .filter(doc => doc.status !== 'deleted');
  }
}

export const followUpRepository = new FollowUpRepository();
