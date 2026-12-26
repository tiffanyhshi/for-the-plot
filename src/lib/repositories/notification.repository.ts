import { prisma } from "@/lib/db";
import { Notification, NotificationType, Prisma, PushNotificationType } from "@prisma/client";
import { apnsService } from "@/lib/services/apns.service";
import { createRequestLogger } from "@/lib/services/logger.service";

const log = createRequestLogger("notification.repository", "PUSH");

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
  GOAL_COMPLETED: "GOAL_REMINDER",
  FRIEND_REQUEST: "FRIEND_REQUEST",
  FRIEND_ACCEPTED: "FRIEND_ACCEPTED",
  BOARD_EDITED: "SYSTEM",
};

// Map notification types to user preference keys
const PREFERENCE_KEY_MAP: Record<NotificationType, string> = {
  GROUP_SUBMISSION: "boardEdited",
  STREAK_MILESTONE: "goalCompleted",
  GROUP_INVITE: "friendRequest",
  COMMENT_RECEIVED: "likesAndComments",
  REACTION_RECEIVED: "likesAndComments",
  MENTION: "mentions",
  GOAL_COMPLETED: "goalCompleted",
  FRIEND_REQUEST: "friendRequest",
  FRIEND_ACCEPTED: "friendAccepted",
  BOARD_EDITED: "boardEdited",
};

async function shouldSendPush(userId: string, type: NotificationType): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { pushToken: true, notificationPreferences: true },
  });

  if (!user?.pushToken) {
    return false;
  }

  if (!user.notificationPreferences) {
    return true;
  }

  const prefs = user.notificationPreferences as Record<string, boolean>;
  const prefKey = PREFERENCE_KEY_MAP[type];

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

    const send = await shouldSendPush(data.userId, data.type);
    if (send) {
      const metadata =
        typeof data.metadata === "object" && data.metadata !== null
          ? (data.metadata as Record<string, unknown>)
          : {};
      void apnsService
        .sendToUser(
          data.userId,
          data.title,
          data.message,
          {
            type: data.type,
            ...metadata,
            inAppNotificationId: notification.id,
          },
          {
            type: NOTIFICATION_TYPE_MAP[data.type] ?? "SYSTEM",
            sourceType: "Notification",
            sourceId: notification.id,
          },
        )
        .then((result) => {
          if (result.success) return;
          log.warn("Push failed after in-app notification created", {
            userId: data.userId,
            inAppNotificationId: notification.id,
            pushNotificationId: result.notificationId,
            error: result.error,
          });
        });
    }

    return notification;
  }

  static async createMany(notifications: CreateNotificationData[]): Promise<void> {
    if (notifications.length === 0) return;

    const created = await prisma.notification.createManyAndReturn({
      data: notifications,
    });

    for (const notification of created) {
      const send = await shouldSendPush(notification.userId, notification.type);
      if (!send) continue;

      const metadata =
        typeof notification.metadata === "object" && notification.metadata !== null
          ? (notification.metadata as Record<string, unknown>)
          : {};
      void apnsService
        .sendToUser(
          notification.userId,
          notification.title,
          notification.message,
          {
            type: notification.type,
            ...metadata,
            inAppNotificationId: notification.id,
          },
          {
            type: NOTIFICATION_TYPE_MAP[notification.type] ?? "SYSTEM",
            sourceType: "Notification",
            sourceId: notification.id,
          },
        )
        .then((result) => {
          if (result.success) return;
          log.warn("Push failed after in-app notification created", {
            userId: notification.userId,
            inAppNotificationId: notification.id,
            pushNotificationId: result.notificationId,
            error: result.error,
          });
        });
    }
  }

  static async markAsRead(notificationId: string, userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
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

  /**
   * Remove notifications pointing to a soft-deleted feed item or progress update
   * (except owner-only records if any) so stale/deleted targets disappear everywhere.
   */
  static async deleteByFeedTargetIds(
    params: {
      feedItemId?: string | null;
      progressUpdateId?: string | null;
    },
    tx: Prisma.TransactionClient = prisma,
  ): Promise<void> {
    const conditions: Prisma.NotificationWhereInput[] = [];
    if (params.feedItemId) {
      conditions.push({
        metadata: {
          path: ["feedItemId"],
          equals: params.feedItemId,
        },
      });
    }
    if (params.progressUpdateId) {
      conditions.push({
        metadata: {
          path: ["progressUpdateId"],
          equals: params.progressUpdateId,
        },
      });
    }

    if (conditions.length === 0) return;

    await tx.notification.deleteMany({
      where: {
        OR: conditions,
      },
    });
  }
}
