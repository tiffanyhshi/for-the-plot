/**
 * APNs Push Notification Service (Server-Side)
 *
 * Handles sending push notifications to iOS devices via Apple Push Notification service (APNs)
 */

import apn from "@parse/node-apn";
import { prisma } from "@/lib/db";

// APNs configuration (uses .p8 key content for token-based authentication)
const APNS_KEY_ID = process.env.APNS_KEY_ID; // Key ID from Apple Developer Portal
const APNS_TEAM_ID = process.env.APNS_TEAM_ID; // Team ID from Apple Developer Portal
const APNS_KEY_CONTENT = process.env.APNS_KEY_CONTENT; // Raw .p8 key content
const APNS_BUNDLE_ID = process.env.APNS_BUNDLE_ID || "com.fortheplot.bingo"; // iOS Bundle ID
const APNS_PRODUCTION = process.env.APNS_PRODUCTION === "true"; // true for production, false for sandbox

interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  badge?: number;
}

class APNsService {
  private provider: apn.Provider | null = null;

  constructor() {
    this.initializeProvider();
  }

  /**
   * Initialize APNs provider with configuration
   */
  private initializeProvider(): void {
    // Only initialize if all required env vars are present
    if (!APNS_KEY_ID || !APNS_TEAM_ID || !APNS_KEY_CONTENT) {
      console.warn(
        "[APNs] Missing configuration. Set APNS_KEY_ID, APNS_TEAM_ID, and APNS_KEY_CONTENT environment variables.",
      );
      console.warn("[APNs] Push notifications will not be sent.");
      return;
    }

    try {
      // Convert key content to Buffer, handling escaped newlines
      const keyBuffer = Buffer.from(APNS_KEY_CONTENT.replace(/\\n/g, "\n"), "utf-8");

      this.provider = new apn.Provider({
        token: {
          key: keyBuffer,
          keyId: APNS_KEY_ID,
          teamId: APNS_TEAM_ID,
        },
        production: APNS_PRODUCTION,
      });

      console.log(`[APNs] Initialized (${APNS_PRODUCTION ? "production" : "sandbox"})`);
    } catch (error) {
      console.error("[APNs] Failed to initialize provider:", error);
    }
  }

  /**
   * Send a push notification to a specific user
   */
  async sendToUser(userId: string, payload: PushNotificationPayload): Promise<boolean> {
    if (!this.provider) {
      console.warn("[APNs] Provider not initialized, skipping push notification");
      return false;
    }

    try {
      // Fetch user's push token
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { pushToken: true },
      });

      if (!user?.pushToken) {
        console.log(`[APNs] No push token for user ${userId}, skipping notification`);
        return false;
      }

      return await this.sendToToken(user.pushToken, payload);
    } catch (error) {
      console.error(`[APNs] Error sending notification to user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Send a push notification to a specific device token
   */
  async sendToToken(token: string, payload: PushNotificationPayload): Promise<boolean> {
    if (!this.provider) {
      console.warn("[APNs] Provider not initialized, skipping push notification");
      return false;
    }

    try {
      const notification = new apn.Notification();

      // Set alert content
      notification.alert = {
        title: payload.title,
        body: payload.body,
      };

      // Set badge (unread count)
      if (payload.badge !== undefined) {
        notification.badge = payload.badge;
      }

      // Set custom data
      if (payload.data) {
        notification.payload = payload.data;
      }

      // Set sound
      notification.sound = "default";

      // Set topic (Bundle ID)
      notification.topic = APNS_BUNDLE_ID!;

      // Send notification
      const result = await this.provider.send(notification, token);

      // Check for failures
      if (result.failed.length > 0) {
        const failure = result.failed[0];
        console.error("[APNs] Send failed:", failure.response);

        // If token is invalid, remove it from database
        if (failure.status === 410 || failure.response?.reason === "BadDeviceToken") {
          console.log(`[APNs] Removing invalid token: ${token}`);
          await this.removeInvalidToken(token);
        }

        return false;
      }

      console.log(`[APNs] Notification sent successfully to ${token.substring(0, 10)}...`);
      return true;
    } catch (error) {
      console.error("[APNs] Error sending notification:", error);
      return false;
    }
  }

  /**
   * Remove an invalid token from the database
   */
  private async removeInvalidToken(token: string): Promise<void> {
    try {
      await prisma.user.updateMany({
        where: { pushToken: token },
        data: { pushToken: null },
      });
      console.log(`[APNs] Removed invalid token from database`);
    } catch (error) {
      console.error("[APNs] Error removing invalid token:", error);
    }
  }

  /**
   * Send a notification for a comment
   */
  async sendCommentNotification(
    recipientUserId: string,
    authorName: string,
    commentBody: string,
    feedItemId: string,
  ): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: `${authorName} commented`,
      body: commentBody,
      badge: unreadCount,
      data: {
        type: "COMMENT_RECEIVED",
        feedItemId,
      },
    });
  }

  /**
   * Send a notification for a reaction
   */
  async sendReactionNotification(
    recipientUserId: string,
    actorName: string,
    feedItemId: string,
  ): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: "someone loved your post!",
      body: `${actorName} reacted to your update`,
      badge: unreadCount,
      data: {
        type: "REACTION_RECEIVED",
        feedItemId,
      },
    });
  }

  /**
   * Send a notification for a mention
   */
  async sendMentionNotification(
    recipientUserId: string,
    authorName: string,
    commentBody: string,
    feedItemId: string,
  ): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: `${authorName} mentioned you`,
      body: commentBody,
      badge: unreadCount,
      data: {
        type: "MENTION",
        feedItemId,
      },
    });
  }

  /**
   * Send a notification for a friend request
   */
  async sendFriendRequestNotification(
    recipientUserId: string,
    requesterName: string,
  ): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: "new friend request!",
      body: `${requesterName} wants to be friends`,
      badge: unreadCount,
      data: {
        type: "FRIEND_REQUEST",
      },
    });
  }

  /**
   * Send a notification when someone accepts your friend request
   */
  async sendFriendAcceptedNotification(recipientUserId: string, friendName: string): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: "new friend!",
      body: `${friendName} accepted your friend request`,
      badge: unreadCount,
      data: {
        type: "FRIEND_ACCEPTED",
      },
    });
  }

  /**
   * Send a notification when a friend completes a goal
   */
  async sendGoalCompletedNotification(
    recipientUserId: string,
    friendName: string,
    goalLabel: string,
  ): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: `${friendName} completed a goal!`,
      body: goalLabel,
      badge: unreadCount,
      data: {
        type: "GOAL_COMPLETED",
      },
    });
  }

  /**
   * Send a notification when a friend updates their board
   */
  async sendBoardEditedNotification(recipientUserId: string, friendName: string): Promise<void> {
    const unreadCount = await this.getUnreadCount(recipientUserId);

    await this.sendToUser(recipientUserId, {
      title: "board update!",
      body: `${friendName} updated their goals`,
      badge: unreadCount,
      data: {
        type: "BOARD_EDITED",
      },
    });
  }

  /**
   * Get the unread notification count for a user (for badge)
   */
  private async getUnreadCount(userId: string): Promise<number> {
    try {
      const count = await prisma.notification.count({
        where: {
          userId,
          readAt: null,
        },
      });
      return count;
    } catch (error) {
      console.error("[APNs] Error getting unread count:", error);
      return 0;
    }
  }

  /**
   * Shutdown the provider (for graceful shutdown)
   */
  async shutdown(): Promise<void> {
    if (this.provider) {
      await this.provider.shutdown();
      console.log("[APNs] Provider shut down");
    }
  }
}

// Export singleton instance
export const apnsService = new APNsService();
