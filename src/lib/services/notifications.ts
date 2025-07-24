import { NotificationType } from "@prisma/client";
import { NotificationRepository } from "../repositories/notification.repository";

export interface NotificationData {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

export class NotificationService {
  static async getUserNotifications(
    userId: string,
    limit: number = 20,
  ): Promise<NotificationData[]> {
    try {
      const notifications = await NotificationRepository.findByUserId(
        userId,
        limit,
      );
      return notifications;
    } catch (error) {
      console.error("Error fetching user notifications:", error);
      throw error;
    }
  }

  static async markNotificationAsRead(
    notificationId: string,
    userId: string,
  ): Promise<void> {
    try {
      await NotificationRepository.markAsRead(notificationId, userId);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  }

  static async markAllNotificationsAsRead(userId: string): Promise<void> {
    try {
      await NotificationRepository.markAllAsRead(userId);
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  }

  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const count = await NotificationRepository.countUnread(userId);
      return count;
    } catch (error) {
      console.error("Error getting unread notification count:", error);
      throw error;
    }
  }

  static async createNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
  ): Promise<NotificationData> {
    try {
      const notification = await NotificationRepository.create({
        userId,
        type,
        title,
        message,
      });

      return notification;
    } catch (error) {
      console.error("Error creating notification:", error);
      throw error;
    }
  }
}
