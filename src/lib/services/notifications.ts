import { prisma } from '../db'
import { NotificationType } from '../../../generated/prisma'

export interface NotificationData {
  id: string
  type: NotificationType
  title: string
  message: string
  read: boolean
  createdAt: Date
}

export class NotificationService {
  static async getUserNotifications(userId: string, limit: number = 20): Promise<NotificationData[]> {
    try {
      const notifications = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit
      })

      return notifications
    } catch (error) {
      console.error('Error fetching user notifications:', error)
      throw error
    }
  }

  static async markNotificationAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.notification.updateMany({
        where: {
          id: notificationId,
          userId // Ensure user can only mark their own notifications
        },
        data: {
          read: true
        }
      })
    } catch (error) {
      console.error('Error marking notification as read:', error)
      throw error
    }
  }

  static async markAllNotificationsAsRead(userId: string): Promise<void> {
    try {
      await prisma.notification.updateMany({
        where: {
          userId,
          read: false
        },
        data: {
          read: true
        }
      })
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      throw error
    }
  }

  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const count = await prisma.notification.count({
        where: {
          userId,
          read: false
        }
      })

      return count
    } catch (error) {
      console.error('Error getting unread notification count:', error)
      throw error
    }
  }

  static async createNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string
  ): Promise<NotificationData> {
    try {
      const notification = await prisma.notification.create({
        data: {
          userId,
          type,
          title,
          message
        }
      })

      return notification
    } catch (error) {
      console.error('Error creating notification:', error)
      throw error
    }
  }
} 