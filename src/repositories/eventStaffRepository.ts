import { BaseRepository } from './BaseRepository';
import { EventStaff, ResultSet } from '../types';
import { where } from 'firebase/firestore';

class EventStaffRepository extends BaseRepository<EventStaff> {
  constructor() {
    super('eventStaff');
  }

  async getByEvent(organisationId: string, eventId: string): Promise<ResultSet<EventStaff>> {
    return this.getAllByOrganisation(organisationId, [where('eventId', '==', eventId)]);
  }
}

export const eventStaffRepository = new EventStaffRepository();
