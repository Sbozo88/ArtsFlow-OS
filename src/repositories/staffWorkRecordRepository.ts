import { BaseRepository } from './BaseRepository';
import type { StaffWorkRecord, WorkStatus } from '../types';
import { filterResultSet, type ResultSet } from '../types';
import { where, or } from 'firebase/firestore';

class StaffWorkRecordRepository extends BaseRepository<StaffWorkRecord> {
  constructor() {
    super('staffWorkRecords');
  }

  async getByStaffId(organisationId: string, staffId: string): Promise<ResultSet<StaffWorkRecord>> {
    const items = await this.getAllByOrganisation(organisationId, [
      where('staffId', '==', staffId),
      where('workStatus', '!=', 'cancelled')
    ]);
    items.sort((a, b) => b.workDate.localeCompare(a.workDate));
    return items;
  }

  async getByStaffAndDateRange(organisationId: string, staffId: string, startDate: string, endDate: string): Promise<ResultSet<StaffWorkRecord>> {
    const items = await this.getByStaffId(organisationId, staffId);
    return filterResultSet(items, w => w.workDate >= startDate && w.workDate <= endDate);
  }

  async getBySource(organisationId: string, staffId: string, sourceType: string, sourceRecordId: string, workType: string): Promise<StaffWorkRecord | null> {
    const items = await this.getAllByOrganisation(organisationId, [
      where('staffId', '==', staffId),
      where('sourceType', '==', sourceType),
      where('sourceRecordId', '==', sourceRecordId),
      where('workType', '==', workType),
      where('workStatus', '!=', 'cancelled')
    ]);
    return items.length > 0 ? items[0] : null;
  }

  async getUnverified(organisationId: string): Promise<ResultSet<StaffWorkRecord>> {
    const items = await this.getAllByOrganisation(organisationId, [
      or(where('workStatus', '==', 'recorded'), where('workStatus', '==', 'draft'))
    ]);
    items.sort((a, b) => b.workDate.localeCompare(a.workDate));
    return items;
  }

  async updateStatus(
    organisationId: string,
    actorId: string,
    id: string,
    workStatus: WorkStatus,
    extra?: Partial<StaffWorkRecord>
  ): Promise<void> {
    await this.update(organisationId, actorId, id, {
      workStatus,
      ...extra
    });
  }
}

export const staffWorkRecordRepository = new StaffWorkRecordRepository();
