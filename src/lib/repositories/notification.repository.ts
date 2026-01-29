import { prisma } from "../db";
import { Notification, NotificationType, Prisma } from "@prisma/client";
import { apnsService } from "../services/apns.service";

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
    const notification = await prisma.notification.create({
      data,
    });

    // Send push notification (fire and forget - don't block on this)
    apnsService
      .sendToUser(data.userId, data.title, data.message, {
        type: data.type,
        notificationId: notification.id,
        ...(typeof data.metadata === "object" && data.metadata !== null ? data.metadata : {}),
      })
      .catch(() => {
        // Push notification failed - not critical, user will see it in-app
      });

    return notification;
  }

  static async createMany(notifications: CreateNotificationData[]): Promise<void> {
    if (notifications.length === 0) return;

    await prisma.notification.createMany({
      data: notifications,
    });

    // Send push notifications for each (fire and forget)
    notifications.forEach((data) => {
      apnsService
        .sendToUser(data.userId, data.title, data.message, {
          type: data.type,
          ...(typeof data.metadata === "object" && data.metadata !== null ? data.metadata : {}),
        })
        .catch(() => {
          // Push notification failed - not critical
        });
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
