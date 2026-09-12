import { BaseRepository } from './BaseRepository';
import type { TimesheetEntry, TimesheetEntryStatus, ResultSet } from '../types';
import { where } from 'firebase/firestore';

class TimesheetEntryRepository extends BaseRepository<TimesheetEntry> {
  constructor() {
    super('timesheetEntries');
  }

  async getByTimesheetId(organisationId: string, timesheetId: string): Promise<ResultSet<TimesheetEntry>> {
    const items = await this.getAllByOrganisation(organisationId, [where('timesheetId', '==', timesheetId)]);
    items.sort((a, b) => a.workDate.localeCompare(b.workDate));
    return items;
  }

  async getByWorkRecordId(organisationId: string, workRecordId: string): Promise<ResultSet<TimesheetEntry>> {
    return this.getAllByOrganisation(organisationId, [
      where('workRecordId', '==', workRecordId),
      where('entryStatus', '!=', 'excluded')
    ]);
  }

  async updateStatus(
    organisationId: string,
    actorId: string,
    id: string,
    entryStatus: TimesheetEntryStatus
  ): Promise<void> {
    await this.update(organisationId, actorId, id, { entryStatus });
  }
}

export const timesheetEntryRepository = new TimesheetEntryRepository();
