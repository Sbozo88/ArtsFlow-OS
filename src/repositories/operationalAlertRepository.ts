import { BaseRepository } from './BaseRepository';
import { OperationalAlert, AlertStatus, OperationalAlertType, ResultSet } from '../types';
import { where, or } from 'firebase/firestore';

class OperationalAlertRepository extends BaseRepository<OperationalAlert> {
  constructor() {
    super('operationalAlerts');
  }

  async getActiveAlerts(organisationId: string): Promise<ResultSet<OperationalAlert>> {
    const alerts = await this.getAllByOrganisation(organisationId, [
      or(where('alertStatus', '==', 'active'), where('alertStatus', '==', 'acknowledged'))
    ]);
    alerts.sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
    return alerts;
  }

  async getByStatus(organisationId: string, status: AlertStatus): Promise<ResultSet<OperationalAlert>> {
    const alerts = await this.getAllByOrganisation(organisationId, [
      where('alertStatus', '==', status)
    ]);
    alerts.sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
    return alerts;
  }

  async getByType(organisationId: string, alertType: OperationalAlertType): Promise<ResultSet<OperationalAlert>> {
    return this.getAllByOrganisation(organisationId, [where('alertType', '==', alertType)]);
  }
}

export const operationalAlertRepository = new OperationalAlertRepository();
