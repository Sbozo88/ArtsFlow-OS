import { BaseRepository } from './BaseRepository';
import type { StaffSubstitution, SubstitutionStatus, ResultSet } from '../types';
import { where, or } from 'firebase/firestore';

class StaffSubstitutionRepository extends BaseRepository<StaffSubstitution> {
  constructor() {
    super('staffSubstitutions');
  }

  async getBySessionId(organisationId: string, sessionId: string): Promise<ResultSet<StaffSubstitution>> {
    return this.getAllByOrganisation(organisationId, [
      where('sessionId', '==', sessionId),
      where('substitutionStatus', '!=', 'cancelled')
    ]);
  }

  async getByStaffId(organisationId: string, staffId: string): Promise<ResultSet<StaffSubstitution>> {
    return this.getAllByOrganisation(organisationId, [
      or(where('originalStaffId', '==', staffId), where('substituteStaffId', '==', staffId)),
      where('substitutionStatus', '!=', 'cancelled')
    ]);
  }

  async updateStatus(
    organisationId: string,
    actorId: string,
    id: string,
    substitutionStatus: SubstitutionStatus,
    updates?: Partial<StaffSubstitution>
  ): Promise<void> {
    await this.update(organisationId, actorId, id, {
      substitutionStatus,
      ...updates
    });
  }
}

export const staffSubstitutionRepository = new StaffSubstitutionRepository();
