import { BaseRepository } from './BaseRepository';
import type { Timesheet, TimesheetStatus, ResultSet } from '../types';
import { where, or } from 'firebase/firestore';

class TimesheetRepository extends BaseRepository<Timesheet> {
  constructor() {
    super('timesheets');
  }

  async getByStaffId(organisationId: string, staffId: string): Promise<ResultSet<Timesheet>> {
    const items = await this.getAllByOrganisation(organisationId, [where('staffId', '==', staffId)]);
    items.sort((a, b) => b.periodStart.localeCompare(a.periodStart));
    return items;
  }

  async getPendingReview(organisationId: string): Promise<ResultSet<Timesheet>> {
    const items = await this.getAllByOrganisation(organisationId, [
      or(where('timesheetStatus', '==', 'submitted'), where('timesheetStatus', '==', 'under_review'), where('timesheetStatus', '==', 'verified'))
    ]);
    items.sort((a, b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt));
    return items;
  }

  async updateStatus(
    organisationId: string,
    actorId: string,
    id: string,
    timesheetStatus: TimesheetStatus,
    updates?: Partial<Timesheet>
  ): Promise<void> {
    await this.update(organisationId, actorId, id, {
      timesheetStatus,
      ...updates
    });
  }
}

export const timesheetRepository = new TimesheetRepository();
