import { FeedRepository, FeedItemWithDetails } from "@/lib/repositories/feed.repository";
import { ProgressUpdateService, ProgressUpdateOutput } from "./progress-update.service";

export interface FormattedFeedItem {
  id: string;
  actorId: string;
  actor: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
  type: string;
  entityType: string;
  summary: string;
  metadata: unknown;
  createdAt: string;
  commentCount: number;
  congratsCount: number;
  viewerHasCongratulated: boolean;
  isPublic: boolean;
  comments: {
    id: string;
    authorId: string;
    author: {
      id: string;
      username: string | null;
      name: string | null;
      image: string | null;
    };
    body: string;
    createdAt: string;
  }[];
  // Progress Update specific fields
  caption?: string | null;
  photos?: Array<{
    id: string;
    url: string;
    thumbnailUrl: string | null;
    alt: string | null;
    displayOrder: number;
  }>;
  cellId?: string;
  cellLabel?: string;
  visibility?: "PRIVATE" | "FRIENDS" | "EVERYONE";
}

export class FeedService {
  /**
   * Get formatted feed items for a user (combines progress updates + goal added/edited events)
   */
  static async getUserFeed(
    userId: string,
    cursor?: string,
    limit = 25,
  ): Promise<{
    items: FormattedFeedItem[];
    nextCursor: string | null;
  }> {
    // Fetch friend IDs first
    const friendIds = await FeedRepository.getFriendIds(userId);
    const relevantActorIds = [userId, ...friendIds];

    // Fetch both sources in parallel with extra items to account for merging
    const [progressUpdates, goalFeedItems] = await Promise.all([
      ProgressUpdateService.getProgressUpdatesForFeed(userId, {
        cursor,
        limit: limit + 10, // Fetch extra to have enough after merging
      }),
      FeedRepository.getGoalFeedItems(relevantActorIds, cursor, limit + 10, userId),
    ]);

    // Format progress updates
    const formattedProgressUpdates = this.formatProgressUpdatesAsFeedItems(progressUpdates, userId);

    // Format goal feed items (GOAL_ADDED, GOAL_EDITED)
    const formattedGoalItems = this.formatFeedItems(goalFeedItems, userId);

    // Merge and sort by createdAt descending
    const allItems = [...formattedProgressUpdates, ...formattedGoalItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    // Take only the requested limit
    const items = allItems.slice(0, limit);

    // Calculate next cursor based on the oldest item in the result
    const nextCursor = items.length === limit ? items[items.length - 1].createdAt : null;

    return { items, nextCursor };
  }

  /**
   * Format raw feed items for API response (legacy)
   */
  static formatFeedItems(items: FeedItemWithDetails[], viewerId: string): FormattedFeedItem[] {
    return items.map((item) => this.formatFeedItem(item, viewerId));
  }

  /**
   * Format a single feed item (legacy)
   */
  static formatFeedItem(item: FeedItemWithDetails, viewerId: string): FormattedFeedItem {
    // Extract cellLabel and cellId from metadata for goal events
    const metadata = item.metadata as {
      count?: number;
      cellLabel?: string;
      cellLabels?: string[];
      cellId?: string;
      cellIds?: string[];
    } | null;

    // For single-goal events, use the single label; for multi-goal, use the first label
    const cellLabels = metadata?.cellLabels || (metadata?.cellLabel ? [metadata.cellLabel] : []);
    const cellIds = metadata?.cellIds || (metadata?.cellId ? [metadata.cellId] : []);

    return {
      id: item.id,
      actorId: item.actorId,
      actor: item.actor,
      type: item.type,
      entityType: item.entityType,
      summary: item.summary,
      metadata: item.metadata,
      createdAt: item.createdAt.toISOString(),
      commentCount: item._count.comments,
      congratsCount: item._count.reactions,
      viewerHasCongratulated: item.reactions.some((r) => r.userId === viewerId),
      isPublic: item.isPublic,
      comments: item.comments.map((c) => ({
        id: c.id,
        authorId: c.authorId,
        author: c.author,
        body: c.body,
        createdAt: c.createdAt.toISOString(),
      })),
      // Extract cellLabel and cellId from metadata for goal events (show first if multiple)
      cellLabel: cellLabels.length === 1 ? cellLabels[0] : undefined,
      cellId: cellIds.length === 1 ? cellIds[0] : undefined,
    };
  }

  /**
   * Format progress updates as feed items
   */
  static formatProgressUpdatesAsFeedItems(
    updates: ProgressUpdateOutput[],
    _viewerId: string,
  ): FormattedFeedItem[] {
    return updates.map((update) => ({
      id: update.id,
      actorId: update.actorId,
      actor: update.actor,
      type: "PROGRESS_UPDATE",
      entityType: "CELL",
      summary: update.summary,
      metadata: {
        cellLabel: update.cellLabel,
        cellId: update.cellId,
        count: update.photos.length,
      },
      createdAt: update.createdAt,
      commentCount: update.commentCount,
      congratsCount: update.congratsCount,
      viewerHasCongratulated: update.viewerHasCongratulated,
      isPublic: update.visibility === "EVERYONE",
      comments: update.comments.map((c) => ({
        id: c.id,
        authorId: c.authorId,
        author: c.author,
        body: c.body,
        createdAt: c.createdAt,
      })),
      // Progress update specific fields
      caption: update.caption,
      photos: update.photos,
      cellId: update.cellId,
      cellLabel: update.cellLabel,
      visibility: update.visibility,
    }));
  }

  /**
   * Get all comments for a feed item
   */
  static async getComments(feedItemId: string, userId: string) {
    // Verify access
    const feedItem = await FeedRepository.findFeedItemById(feedItemId);
    if (!feedItem) {
      throw new Error("Feed item not found");
    }

    const isSelf = feedItem.actorId === userId;
    if (!isSelf) {
      const isFriend = await FeedRepository.checkFriendship(userId, feedItem.actorId);
      if (!isFriend) {
        throw new Error("Not authorized to view comments");
      }
    }

    // Get comments
    const comments = await FeedRepository.getCommentsByFeedItem(feedItemId);

    return comments.map((c) => ({
      id: c.id,
      authorId: c.authorId,
      author: c.author,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  /**
   * Verify user has access to interact with a feed item
   */
  static async verifyFeedItemAccess(feedItemId: string, userId: string): Promise<string> {
    const feedItem = await FeedRepository.findFeedItemById(feedItemId);

    if (!feedItem) {
      throw new Error("Feed item not found");
    }

    const isSelf = feedItem.actorId === userId;
    if (!isSelf) {
      const isFriend = await FeedRepository.checkFriendship(userId, feedItem.actorId);
      if (!isFriend) {
        throw new Error("Not authorized");
      }
    }

    return feedItem.actorId;
  }
}
