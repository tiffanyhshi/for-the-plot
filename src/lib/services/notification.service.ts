import { Notification, ProgressUpdateVisibility } from "@prisma/client";
import { NotificationRepository } from "../repositories/notification.repository";
import { FeedRepository } from "../repositories/feed.repository";
import { ProgressUpdateRepository } from "../repositories/progress-update.repository";

export interface NotificationServiceDeps {
  notificationRepo?: Pick<typeof NotificationRepository, "findByUserId">;
  feedRepo?: Pick<typeof FeedRepository, "findVisibilitySnapshotsByIds" | "getFriendIds">;
  progressUpdateRepo?: Pick<typeof ProgressUpdateRepository, "findVisibilitySnapshotsByIds">;
}

function getMetadataIds(metadata: unknown): {
  feedItemId?: string;
  progressUpdateId?: string;
} {
  if (!metadata || typeof metadata !== "object") {
    return {};
  }
  const record = metadata as Record<string, unknown>;
  return {
    feedItemId: typeof record.feedItemId === "string" ? record.feedItemId : undefined,
    progressUpdateId:
      typeof record.progressUpdateId === "string" ? record.progressUpdateId : undefined,
  };
}

export class NotificationService {
  /**
   * Filter out notifications referencing feed items or progress updates that were
   * soft-deleted or made private by their owner.
   */
  static async filterVisibleNotifications(
    userId: string,
    notifications: Notification[],
    deps: NotificationServiceDeps = {},
  ): Promise<Notification[]> {
    if (notifications.length === 0) return [];

    const feedRepo = deps.feedRepo ?? FeedRepository;
    const progressUpdateRepo = deps.progressUpdateRepo ?? ProgressUpdateRepository;

    const feedItemIds: string[] = [];
    const progressUpdateIds: string[] = [];

    for (const n of notifications) {
      const ids = getMetadataIds(n.metadata);
      if (ids.feedItemId) feedItemIds.push(ids.feedItemId);
      if (ids.progressUpdateId) progressUpdateIds.push(ids.progressUpdateId);
    }

    if (feedItemIds.length === 0 && progressUpdateIds.length === 0) {
      return notifications;
    }

    const [feedSnapshots, progressSnapshots, friendIds] = await Promise.all([
      feedRepo.findVisibilitySnapshotsByIds(feedItemIds),
      progressUpdateRepo.findVisibilitySnapshotsByIds(progressUpdateIds),
      feedRepo.getFriendIds(userId),
    ]);

    const friendSet = new Set(friendIds);

    return notifications.filter((notification) => {
      const { feedItemId, progressUpdateId } = getMetadataIds(notification.metadata);

      if (progressUpdateId) {
        const snapshot = progressSnapshots.get(progressUpdateId);
        // Deleted or removed target should not show
        if (!snapshot || snapshot.deletedAt !== null) {
          return false;
        }
        if (snapshot.actorId !== userId) {
          if (snapshot.visibility === ProgressUpdateVisibility.PRIVATE) {
            return false;
          }
          if (
            snapshot.visibility === ProgressUpdateVisibility.FRIENDS &&
            !friendSet.has(snapshot.actorId)
          ) {
            return false;
          }
        }
      }

      if (feedItemId) {
        const snapshot = feedSnapshots.get(feedItemId);
        if (!snapshot || snapshot.deletedAt !== null) {
          return false;
        }
        if (snapshot.actorId !== userId && !snapshot.isPublic) {
          return false;
        }
      }

      return true;
    });
  }

  static async getNotificationsForUser(
    userId: string,
    limit = 50,
    deps: NotificationServiceDeps = {},
  ): Promise<Notification[]> {
    const notificationRepo = deps.notificationRepo ?? NotificationRepository;
    const raw = await notificationRepo.findByUserId(userId, limit);
    return this.filterVisibleNotifications(userId, raw, deps);
  }

  static async getUnreadCountForUser(
    userId: string,
    deps: NotificationServiceDeps = {},
  ): Promise<number> {
    const notificationRepo = deps.notificationRepo ?? NotificationRepository;
    // Fetch recent notifications (capped generously) and count visible unread ones
    // so notifications for deleted/made-private feed items never inflate the badge.
    const raw = await notificationRepo.findByUserId(userId, 200);
    const unread = raw.filter((n) => n.readAt === null);
    if (unread.length === 0) return 0;

    const visibleUnread = await this.filterVisibleNotifications(userId, unread, deps);
    return visibleUnread.length;
  }
}
