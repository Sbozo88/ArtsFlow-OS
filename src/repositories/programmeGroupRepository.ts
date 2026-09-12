import { BaseRepository } from './BaseRepository';
import type { ProgrammeGroup, ResultSet } from '../types';
import { ProgrammeGroupSchema } from '../schemas/entities';
import { query, where, getDocs } from 'firebase/firestore';
import { normaliseProgrammeGroup } from './normaliseTeachingRecords';

class ProgrammeGroupRepository extends BaseRepository<ProgrammeGroup> {
  constructor() {
    super('programmeGroups', ProgrammeGroupSchema);
  }

  protected override normalizeLegacyRecord(data: Record<string, unknown>): Record<string, unknown> {
    const base = super.normalizeLegacyRecord(data);
    return normaliseProgrammeGroup(base) as unknown as Record<string, unknown>;
  }

  async getByProgrammeId(orgId: string, programmeId: string): Promise<ResultSet<ProgrammeGroup>> {
    const q = query(
      this.getCollection(),
      where('organisationId', '==', orgId),
      where('programmeId', '==', programmeId)
    );
    const snap = await getDocs(q);
    return this.decodeResultSet(snap.docs);
  }
}

export const programmeGroupRepository = new ProgrammeGroupRepository();
