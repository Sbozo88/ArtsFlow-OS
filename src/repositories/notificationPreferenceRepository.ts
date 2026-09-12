import { BaseRepository } from './BaseRepository';
import type { NotificationPreference } from '../types';
import { where } from 'firebase/firestore';

class NotificationPreferenceRepository extends BaseRepository<NotificationPreference> {
  constructor() {
    super('notificationPreferences');
  }

  async getForUser(organisationId: string, userId: string): Promise<NotificationPreference | null> {
    const prefs = await this.getAllByOrganisation(organisationId, [where('userId', '==', userId)]);
    return prefs.length > 0 ? prefs[0] : null;
  }

  async getOrDefault(organisationId: string, userId: string): Promise<NotificationPreference> {
    const existing = await this.getForUser(organisationId, userId);
    if (existing) return existing;

    const defaultPref: NotificationPreference = {
      id: `pref_${userId}`,
      organisationId,
      userId,
      attendance: true,
      finance: true,
      events: true,
      consent: true,
      transport: true,
      assets: true,
      followUps: true,
      communication: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: userId,
      updatedBy: userId,
      status: 'active'
    };

    return defaultPref;
  }
}

export const notificationPreferenceRepository = new NotificationPreferenceRepository();
