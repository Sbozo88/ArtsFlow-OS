import { BaseRepository } from './BaseRepository';
import type { StaffAvailability, AvailabilityStatus } from '../types';
import { filterResultSet, type ResultSet } from '../types';
import { where } from 'firebase/firestore';

class StaffAvailabilityRepository extends BaseRepository<StaffAvailability> {
  constructor() {
    super('staffAvailability');
  }

  async getByStaffId(organisationId: string, staffId: string): Promise<ResultSet<StaffAvailability>> {
    return this.getAllByOrganisation(organisationId, [
      where('staffId', '==', staffId),
      where('availabilityStatus', '==', 'active')
    ]);
  }

  async getForDate(organisationId: string, staffId: string, date: string, dayOfWeek: number): Promise<ResultSet<StaffAvailability>> {
    const items = await this.getByStaffId(organisationId, staffId);
    return filterResultSet(
      items,
      a => (a.date && a.date === date) || (a.dayOfWeek !== undefined && a.dayOfWeek === dayOfWeek),
    );
  }

  async updateStatus(organisationId: string, actorId: string, id: string, availabilityStatus: AvailabilityStatus): Promise<void> {
    await this.update(organisationId, actorId, id, { availabilityStatus });
  }
}

export const staffAvailabilityRepository = new StaffAvailabilityRepository();
