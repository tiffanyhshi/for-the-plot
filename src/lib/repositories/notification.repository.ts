import { prisma } from "../db";
import { Notification, NotificationType, Prisma } from "@prisma/client";
import { apnsService } from "@/lib/services/apns.service";

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
}

interface NotificationPreferences {
  goalCompleted?: boolean;
  friendRequest?: boolean;
  friendAccepted?: boolean;
  boardEdited?: boolean;
  likesAndComments?: boolean;
  mentions?: boolean;
}

export interface CreateManyNotificationsData {
  notifications: CreateNotificationData[];
}

export class NotificationRepository {
  /**
   * Check if user wants to receive this type of notification
   */
  private static async shouldSendPushNotification(
    userId: string,
    type: NotificationType,
  ): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { pushToken: true, notificationPreferences: true },
    });

    // No push token = can't send push notifications
    if (!user?.pushToken) {
      return false;
    }

    // If no preferences set, default to all enabled
    if (!user.notificationPreferences) {
      return true;
    }

    const prefs = user.notificationPreferences as NotificationPreferences;

    // Map notification type to preference setting
    switch (type) {
      case "GOAL_COMPLETED":
        return prefs.goalCompleted !== false;
      case "FRIEND_REQUEST":
      case "GROUP_INVITE":
        return prefs.friendRequest !== false;
      case "FRIEND_ACCEPTED":
        return prefs.friendAccepted !== false;
      case "BOARD_EDITED":
        return prefs.boardEdited !== false;
      case "COMMENT_RECEIVED":
      case "REACTION_RECEIVED":
        return prefs.likesAndComments !== false;
      case "MENTION":
        return prefs.mentions !== false;
      default:
        // For unknown types, default to enabled
        return true;
    }
  }

  static async findByUserId(userId: string, limit: number = 20): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  static async create(data: CreateNotificationData): Promise<Notification> {
    // Create in-app notification
    const notification = await prisma.notification.create({
      data,
    });

    // Send push notification (non-blocking)
    this.sendPushNotification(data).catch((error) => {
      console.error("[Notification] Failed to send push notification:", error);
    });

    return notification;
  }

  /**
   * Send a push notification based on notification type
   */
  private static async sendPushNotification(data: CreateNotificationData): Promise<void> {
    // Check if user wants to receive this notification type
    const shouldSend = await this.shouldSendPushNotification(data.userId, data.type);
    if (!shouldSend) {
      return;
    }

    const metadata = data.metadata as Record<string, string> | null | undefined;

    try {
      switch (data.type) {
        case "COMMENT_RECEIVED":
          if (
            metadata &&
            typeof metadata.authorName === "string" &&
            typeof metadata.commentBody === "string" &&
            typeof metadata.feedItemId === "string"
          ) {
            await apnsService.sendCommentNotification(
              data.userId,
              metadata.authorName,
              metadata.commentBody,
              metadata.feedItemId,
            );
          }
          break;

        case "REACTION_RECEIVED":
          if (
            metadata &&
            typeof metadata.actorName === "string" &&
            typeof metadata.feedItemId === "string"
          ) {
            await apnsService.sendReactionNotification(
              data.userId,
              metadata.actorName,
              metadata.feedItemId,
            );
          }
          break;

        case "MENTION":
          if (
            metadata &&
            typeof metadata.authorName === "string" &&
            typeof metadata.commentBody === "string" &&
            typeof metadata.feedItemId === "string"
          ) {
            await apnsService.sendMentionNotification(
              data.userId,
              metadata.authorName,
              metadata.commentBody,
              metadata.feedItemId,
            );
          }
          break;

        case "FRIEND_REQUEST":
          if (metadata && typeof metadata.requesterName === "string") {
            await apnsService.sendFriendRequestNotification(data.userId, metadata.requesterName);
          }
          break;

        case "FRIEND_ACCEPTED":
          if (metadata && typeof metadata.friendName === "string") {
            await apnsService.sendFriendAcceptedNotification(data.userId, metadata.friendName);
          }
          break;

        case "GOAL_COMPLETED":
          if (
            metadata &&
            typeof metadata.friendName === "string" &&
            typeof metadata.goalLabel === "string"
          ) {
            await apnsService.sendGoalCompletedNotification(
              data.userId,
              metadata.friendName,
              metadata.goalLabel,
            );
          }
          break;

        case "BOARD_EDITED":
          if (metadata && typeof metadata.friendName === "string") {
            await apnsService.sendBoardEditedNotification(data.userId, metadata.friendName);
          }
          break;

        default:
          // For other notification types, send a generic push
          const unreadCount = await this.countUnread(data.userId);
          await apnsService.sendToUser(data.userId, {
            title: data.title,
            body: data.message,
            badge: unreadCount,
            data: {
              type: data.type,
              ...(metadata as Record<string, unknown>),
            },
          });
      }
    } catch (error) {
      console.error("[Notification] Error sending push notification:", error);
      // Don't throw - push notification failure shouldn't block in-app notification
    }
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
