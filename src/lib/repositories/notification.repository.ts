import { prisma } from "../db";
import {
  Notification,
  NotificationType,
  Prisma,
  PushNotificationType,
} from "@prisma/client";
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

// Map in-app notification types to push notification types
const NOTIFICATION_TYPE_MAP: Record<NotificationType, PushNotificationType> = {
  GROUP_SUBMISSION: "SYSTEM",
  STREAK_MILESTONE: "GOAL_REMINDER",
  GROUP_INVITE: "FRIEND_REQUEST",
  COMMENT_RECEIVED: "COMMENT_RECEIVED",
  REACTION_RECEIVED: "REACTION_RECEIVED",
  MENTION: "MENTION",
  FRIEND_ACCEPTED: "FRIEND_ACCEPTED",
};

// Map notification types to user preference keys
const PREFERENCE_KEY_MAP: Record<NotificationType, string> = {
  GROUP_SUBMISSION: "boardEdited",
  STREAK_MILESTONE: "goalCompleted",
  GROUP_INVITE: "friendRequest",
  COMMENT_RECEIVED: "likesAndComments",
  REACTION_RECEIVED: "likesAndComments",
  MENTION: "mentions",
  FRIEND_ACCEPTED: "friendAccepted",
};

// Check if user has this notification type enabled
async function shouldSendPush(userId: string, type: NotificationType): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { notificationPreferences: true },
  });

  // If no preferences set, default to sending
  if (!user?.notificationPreferences) {
    return true;
  }

  const prefs = user.notificationPreferences as Record<string, boolean>;
  const prefKey = PREFERENCE_KEY_MAP[type];

  // If preference key exists and is explicitly false, don't send
  if (prefKey && prefs[prefKey] === false) {
    return false;
  }

  return true;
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

    // TODO: Re-enable push notifications when ready
    // Check user preferences before sending push
    // const shouldSend = await shouldSendPush(data.userId, data.type);
    // if (!shouldSend) {
    //   return notification;
    // }

    // // Send push notification (fire and forget - don't block on this)
    // apnsService
    //   .sendToUser(
    //     data.userId,
    //     data.title,
    //     data.message,
    //     {
    //       type: data.type,
    //       notificationId: notification.id,
    //       ...(typeof data.metadata === "object" && data.metadata !== null ? data.metadata : {}),
    //     },
    //     {
    //       type: NOTIFICATION_TYPE_MAP[data.type] || "SYSTEM",
    //       sourceType: "Notification",
    //       sourceId: notification.id,
    //     },
    //   )
    //   .catch(() => {
    //     // Push notification failed - not critical, user will see it in-app
    //   });

    return notification;
  }

  static async createMany(notifications: CreateNotificationData[]): Promise<void> {
    if (notifications.length === 0) return;

    await prisma.notification.createMany({
      data: notifications,
    });

    // TODO: Re-enable push notifications when ready
    // Send push notifications for each (fire and forget, respecting preferences)
    // notifications.forEach(async (data) => {
    //   const shouldSend = await shouldSendPush(data.userId, data.type);
    //   if (!shouldSend) return;

    //   apnsService
    //     .sendToUser(
    //       data.userId,
    //       data.title,
    //       data.message,
    //       {
    //         type: data.type,
    //         ...(typeof data.metadata === "object" && data.metadata !== null ? data.metadata : {}),
    //       },
    //       {
    //         type: NOTIFICATION_TYPE_MAP[data.type] || "SYSTEM",
    //       },
    //     )
    //     .catch(() => {
    //       // Push notification failed - not critical
    //     });
    // });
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
