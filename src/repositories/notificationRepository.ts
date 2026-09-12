import { BaseRepository } from './BaseRepository';
import { AppNotification, NotificationStatus, ResultSet } from '../types';
import { where } from 'firebase/firestore';

class NotificationRepository extends BaseRepository<AppNotification> {
  constructor() {
    super('notifications');
  }

  async getForUser(organisationId: string, userId: string): Promise<ResultSet<AppNotification>> {
    const notifications = await this.getAllByOrganisation(organisationId, [
      where('recipientUserId', '==', userId),
      where('notificationStatus', '!=', 'dismissed')
    ]);
    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return notifications;
  }

  async getByUser(organisationId: string, userId: string): Promise<ResultSet<AppNotification>> {
    return this.getForUser(organisationId, userId);
  }

  async getUnreadForUser(organisationId: string, userId: string): Promise<ResultSet<AppNotification>> {
    const notifications = await this.getAllByOrganisation(organisationId, [
      where('recipientUserId', '==', userId),
      where('notificationStatus', '==', 'unread')
    ]);
    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return notifications;
  }

  async markAsRead(organisationId: string, notificationId: string, actorId: string): Promise<void> {
    await this.update(organisationId, actorId, notificationId, {
      notificationStatus: 'read' as NotificationStatus,
      readAt: new Date().toISOString()
    });
  }

  async markAllAsRead(organisationId: string, userId: string, actorId: string): Promise<void> {
    const unread = await this.getUnreadForUser(organisationId, userId);
    const now = new Date().toISOString();
    for (const notif of unread) {
      await this.update(organisationId, actorId, notif.id, {
        notificationStatus: 'read' as NotificationStatus,
        readAt: now
      });
    }
  }

  async dismiss(organisationId: string, notificationId: string, actorId: string): Promise<void> {
    await this.update(organisationId, actorId, notificationId, {
      notificationStatus: 'dismissed' as NotificationStatus,
      dismissedAt: new Date().toISOString()
    });
  }
}

export const notificationRepository = new NotificationRepository();
