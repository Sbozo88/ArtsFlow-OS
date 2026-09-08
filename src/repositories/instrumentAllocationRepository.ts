import { BaseRepository } from './BaseRepository';
import type { InstrumentAllocation } from '../types';
import { query, where, getDocs } from 'firebase/firestore';

class InstrumentAllocationRepository extends BaseRepository<InstrumentAllocation> {
  constructor() {
    super('instrumentAllocations');
  }

  async getActiveByInstrumentId(orgId: string, instrumentId: string): Promise<InstrumentAllocation | null> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('instrumentId', '==', instrumentId)
    );
    const snap = await getDocs(q);
    const docs = snap.docs
      .map(doc => doc.data() as InstrumentAllocation)
      .filter(doc => doc.status !== 'deleted' && doc.allocationStatus === 'active');
    if (docs.length === 0) return null;
    return docs[0];
  }
}

export const instrumentAllocationRepository = new InstrumentAllocationRepository();
