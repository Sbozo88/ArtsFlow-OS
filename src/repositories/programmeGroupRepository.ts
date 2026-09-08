import { BaseRepository } from './BaseRepository';
import type { ProgrammeGroup } from '../types';
import { query, where, getDocs } from 'firebase/firestore';
import { normaliseProgrammeGroup } from './normaliseTeachingRecords';

class ProgrammeGroupRepository extends BaseRepository<ProgrammeGroup> {
  constructor() {
    super('programmeGroups');
  }

  protected override decodeRecord(data: Record<string, unknown>): ProgrammeGroup {
    return normaliseProgrammeGroup(data);
  }

  async getByProgrammeId(orgId: string, programmeId: string): Promise<ProgrammeGroup[]> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('programmeId', '==', programmeId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(doc => this.decodeRecord(doc.data()))
      .filter(doc => doc.status !== 'deleted');
  }
}

export const programmeGroupRepository = new ProgrammeGroupRepository();
