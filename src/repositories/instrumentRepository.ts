import { BaseRepository } from './BaseRepository';
import type { Instrument } from '../types';
import { query, where, getDocs } from 'firebase/firestore';

class InstrumentRepository extends BaseRepository<Instrument> {
  constructor() {
    super('instruments');
  }

  async getByAssetNumber(orgId: string, assetNumber: string): Promise<Instrument | null> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('assetNumber', '==', assetNumber)
    );
    const snap = await getDocs(q);
    const docs = snap.docs
      .map(doc => doc.data() as Instrument)
      .filter(doc => doc.status !== 'deleted');
    if (docs.length === 0) return null;
    return docs[0];
  }
}

export const instrumentRepository = new InstrumentRepository();
