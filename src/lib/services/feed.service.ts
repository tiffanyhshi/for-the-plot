import { FeedRepository, FeedItemWithDetails } from "@/lib/repositories/feed.repository";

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
}

export class FeedService {
  /**
   * Get formatted feed items for a user
   */
  static async getUserFeed(
    userId: string,
    cursor?: string,
    limit = 25,
  ): Promise<{
    items: FormattedFeedItem[];
    nextCursor: string | null;
  }> {
    // Get friend IDs
    const friendIds = await FeedRepository.getFriendIds(userId);
    const actorIds = [userId, ...friendIds];

    // Fetch feed items (filters by isPublic for non-self items)
    const feedItems = await FeedRepository.getFeedItems(actorIds, cursor, limit, userId);

    // Format items
    const formattedItems = this.formatFeedItems(feedItems, userId);

    // Calculate next cursor
    const nextCursor =
      feedItems.length === limit ? feedItems[feedItems.length - 1].createdAt.toISOString() : null;

    return { items: formattedItems, nextCursor };
  }

  /**
   * Format raw feed items for API response
   */
  static formatFeedItems(items: FeedItemWithDetails[], viewerId: string): FormattedFeedItem[] {
    return items.map((item) => this.formatFeedItem(item, viewerId));
  }

  /**
   * Format a single feed item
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
