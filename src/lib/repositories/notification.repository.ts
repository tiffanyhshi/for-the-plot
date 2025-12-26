import { prisma } from "../db";
import { Notification, NotificationType, Prisma } from "@prisma/client";

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
}

export interface CreateManyNotificationsData {
  notifications: CreateNotificationData[];
}

export class NotificationRepository {
  static async findByUserId(userId: string, limit: number = 20): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  static async create(data: CreateNotificationData): Promise<Notification> {
    return prisma.notification.create({
      data,
    });
  }

  static async createMany(notifications: CreateNotificationData[]): Promise<void> {
    if (notifications.length === 0) return;

    await prisma.notification.createMany({
      data: notifications,
    });
  }

  static async markAsRead(notificationId: string, userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId, // Ensure user can only mark their own notifications
      },
      data: {
        readAt: new Date(),
      },
    });
  }

  static async markAllAsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });
  }

  static async countUnread(userId: string): Promise<number> {
    return prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    });
  }

  static async findById(id: string): Promise<Notification | null> {
    return prisma.notification.findUnique({
      where: { id },
    });
  }

  static async deleteOldNotifications(olderThanDays: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await prisma.notification.deleteMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
      },
    });

    return result.count;
  }

  static async deleteByMetadata(
    userId: string,
    type: NotificationType,
    metadata: Record<string, string>,
  ): Promise<void> {
    await prisma.notification.deleteMany({
      where: {
        userId,
        type,
        metadata: {
          path: Object.keys(metadata),
          equals: Object.values(metadata)[0] as string,
        },
      },
    });
  }
}
