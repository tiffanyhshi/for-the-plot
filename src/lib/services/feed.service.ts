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
   * Get formatted feed items for a user (now using progress updates)
   */
  static async getUserFeed(
    userId: string,
    cursor?: string,
    limit = 25,
  ): Promise<{
    items: FormattedFeedItem[];
    nextCursor: string | null;
  }> {
    // Fetch progress updates for feed
    const progressUpdates = await ProgressUpdateService.getProgressUpdatesForFeed(userId, {
      cursor,
      limit,
    });

    // Format items
    const formattedItems = this.formatProgressUpdatesAsFeedItems(progressUpdates, userId);

    // Calculate next cursor
    const nextCursor =
      progressUpdates.length === limit
        ? progressUpdates[progressUpdates.length - 1].createdAt
        : null;

    return { items: formattedItems, nextCursor };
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
