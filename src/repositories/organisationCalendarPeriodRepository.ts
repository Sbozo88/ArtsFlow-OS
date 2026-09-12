import { where, doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { BaseRepository } from './BaseRepository';
import type { OrganisationCalendarPeriod, CalendarPeriodStatus } from '../types';
import { filterResultSet, type ResultSet } from '../types';

export class OrganisationCalendarPeriodRepository extends BaseRepository<OrganisationCalendarPeriod> {
  constructor() {
    super('organisationCalendarPeriods');
  }

  async getByYear(organisationId: string, year: number): Promise<ResultSet<OrganisationCalendarPeriod>> {
    return this.getAllByOrganisation(organisationId, [where('calendarYear', '==', year)]);
  }

  async getActive(organisationId: string): Promise<ResultSet<OrganisationCalendarPeriod>> {
    return this.getAllByOrganisation(organisationId, [where('periodStatus', '==', 'active')]);
  }

  async getForDate(organisationId: string, date: string): Promise<ResultSet<OrganisationCalendarPeriod>> {
    const all = await this.getAllByOrganisation(organisationId);
    return filterResultSet(
      all,
      p => p.startDate <= date && p.endDate >= date && p.periodStatus !== 'archived',
    );
  }

  async updateStatus(
    organisationId: string,
    actorId: string,
    id: string,
    periodStatus: CalendarPeriodStatus
  ): Promise<void> {
    await this.update(organisationId, actorId, id, { periodStatus } as unknown as Partial<Omit<OrganisationCalendarPeriod, keyof import('../types').BaseRecord>>);
  }

  async save(period: OrganisationCalendarPeriod): Promise<void> {
    const docRef = doc(db, this.collectionName, period.id);
    await setDoc(docRef, period, { merge: true });
  }
}

export const organisationCalendarPeriodRepository = new OrganisationCalendarPeriodRepository();
