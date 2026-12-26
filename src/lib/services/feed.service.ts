import { FeedRepository, FeedItemWithDetails } from "@/lib/repositories/feed.repository";
import { ProgressUpdateRepository } from "@/lib/repositories/progress-update.repository";
import { BingoRepository } from "@/lib/repositories/bingo.repository";
import { UserRepository } from "@/lib/repositories/user.repository";
import { ProgressUpdateService, ProgressUpdateOutput } from "./progress-update.service";
import { FeedForbiddenError, FeedNotFoundError } from "./feed-mutation.service";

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
  progressUpdateType?: "PHOTOS_ADDED" | "COMPLETED";
  cellCompletedAt?: string | null;
  isFreeSpace?: boolean;
  targetType?: "PROGRESS_UPDATE" | "FEED_ITEM";
}

export interface FeedServiceDeps {
  feedRepo?: Pick<
    typeof FeedRepository,
    | "getFriendIds"
    | "getGoalFeedItems"
    | "getProfileFeedItems"
    | "findActiveFeedItemById"
    | "checkFriendship"
    | "getCommentsByFeedItem"
  >;
  progressUpdateRepo?: Pick<
    typeof ProgressUpdateRepository,
    "findLinkedFeedItemIds" | "findForProfile"
  >;
  bingoRepo?: Pick<typeof BingoRepository, "findCellsCompletionMap">;
  userRepo?: Pick<typeof UserRepository, "findPublicProfileByUsername">;
  progressUpdateService?: Pick<typeof ProgressUpdateService, "getProgressUpdatesForFeed">;
}

function hydrateCellsOntoItems(
  items: FormattedFeedItem[],
  cellMap: Record<string, { id: string; index: number; label: string; completedAt: Date | null }>,
): FormattedFeedItem[] {
  return items.map((item) => {
    const metadata = (item.metadata ?? {}) as {
      cellIds?: string[];
      completedAt?: string;
    };
    const singleCellId = item.cellId;
    const cell = singleCellId ? cellMap[singleCellId] : undefined;

    if (cell) {
      return {
        ...item,
        cellCompletedAt: cell.completedAt ? cell.completedAt.toISOString() : null,
        isFreeSpace: cell.index === 12,
      };
    }

    if (item.type === "COMPLETED" && metadata.completedAt) {
      return {
        ...item,
        cellCompletedAt: metadata.completedAt,
      };
    }

    return item;
  });
}

export class FeedService {
  /**
   * Get formatted feed items for a user (combines progress updates + goal/completed feed items)
   */
  static async getUserFeed(
    userId: string,
    cursor?: string,
    limit = 25,
    deps: FeedServiceDeps = {},
  ): Promise<{
    items: FormattedFeedItem[];
    nextCursor: string | null;
  }> {
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const progressUpdateRepo = deps.progressUpdateRepo ?? ProgressUpdateRepository;
    const bingoRepo = deps.bingoRepo ?? BingoRepository;
    const progressUpdateSvc = deps.progressUpdateService ?? ProgressUpdateService;

    const friendIds = await feedRepo.getFriendIds(userId);
    const relevantActorIds = [userId, ...friendIds];

    const linkedFeedItemIds = await progressUpdateRepo.findLinkedFeedItemIds(relevantActorIds);

    const [progressUpdates, goalFeedItems] = await Promise.all([
      progressUpdateSvc.getProgressUpdatesForFeed(userId, {
        cursor,
        limit: limit + 10,
      }),
      feedRepo.getGoalFeedItems(relevantActorIds, cursor, limit + 10, userId, linkedFeedItemIds),
    ]);

    const formattedProgressUpdates = this.formatProgressUpdatesAsFeedItems(progressUpdates);
    const formattedGoalItems = this.formatFeedItems(goalFeedItems, userId);

    const allMerged = [...formattedProgressUpdates, ...formattedGoalItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const sliced = allMerged.slice(0, limit);
    const cellIds = sliced
      .map((item) => item.cellId)
      .filter((id): id is string => typeof id === "string" && id.length > 0);
    const cellMap = await bingoRepo.findCellsCompletionMap(cellIds);

    const items = hydrateCellsOntoItems(sliced, cellMap);
    const nextCursor = items.length === limit ? items[items.length - 1].createdAt : null;

    return { items, nextCursor };
  }

  /**
   * Get formatted feed items for a specific user's profile page.
   * Strictly enforces privacy: private items (`PRIVATE` / `isPublic: false`) are ONLY visible to the owner.
   */
  static async getProfileFeed(
    username: string,
    viewerId?: string,
    options: { cursor?: string; limit?: number } = {},
    deps: FeedServiceDeps = {},
  ): Promise<{
    items: FormattedFeedItem[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const { cursor, limit = 25 } = options;
    const userRepo = deps.userRepo ?? UserRepository;
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const progressUpdateRepo = deps.progressUpdateRepo ?? ProgressUpdateRepository;
    const bingoRepo = deps.bingoRepo ?? BingoRepository;

    const targetUser = await userRepo.findPublicProfileByUsername(username);
    if (!targetUser) {
      throw new FeedNotFoundError("User not found");
    }

    const isOwner = viewerId === targetUser.id;
    const isFriend =
      !isOwner && viewerId ? await feedRepo.checkFriendship(viewerId, targetUser.id) : false;

    if (!targetUser.isProfilePublic && !isOwner && !isFriend) {
      return { items: [], nextCursor: null, hasMore: false };
    }

    const linkedFeedItemIds = await progressUpdateRepo.findLinkedFeedItemIds([targetUser.id]);

    const [progressUpdates, goalFeedItems] = await Promise.all([
      progressUpdateRepo.findForProfile(targetUser.id, viewerId, isFriend, {
        cursor,
        limit: limit + 10,
      }),
      feedRepo.getProfileFeedItems(targetUser.id, viewerId, {
        cursor,
        limit: limit + 10,
        excludeFeedItemIds: linkedFeedItemIds,
      }),
    ]);

    const effectiveViewerId = viewerId ?? "";
    const formattedProgressUpdates = this.formatProgressUpdatesAsFeedItems(
      progressUpdates.map((u) => ({
        id: u.id,
        cellId: u.cellId,
        actorId: u.actorId,
        caption: u.caption,
        type: u.type,
        visibility: u.visibility,
        summary: u.summary,
        cellLabel: u.cellLabel,
        cardId: u.cardId,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
        actor: u.actor,
        photos: u.photos,
        comments: u.comments.map((c) => ({
          id: c.id,
          progressUpdateId: c.progressUpdateId,
          authorId: c.authorId,
          body: c.body,
          createdAt: c.createdAt.toISOString(),
          author: c.author,
        })),
        viewerHasCongratulated: u.reactions.some((r) => r.userId === effectiveViewerId),
        commentCount: u._count.comments,
        congratsCount: u._count.reactions,
      })),
    );
    const formattedGoalItems = this.formatFeedItems(goalFeedItems, effectiveViewerId);

    const allMerged = [...formattedProgressUpdates, ...formattedGoalItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const sliced = allMerged.slice(0, limit);
    const cellIds = sliced
      .map((item) => item.cellId)
      .filter((id): id is string => typeof id === "string" && id.length > 0);
    const cellMap = await bingoRepo.findCellsCompletionMap(cellIds);

    const items = hydrateCellsOntoItems(sliced, cellMap);
    const hasMore = allMerged.length > limit;
    const nextCursor = hasMore ? items[items.length - 1].createdAt : null;

    return { items, nextCursor, hasMore };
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
    const metadata = item.metadata as {
      count?: number;
      cellLabel?: string;
      cellLabels?: string[];
      cellId?: string;
      cellIds?: string[];
      caption?: string | null;
      completedAt?: string;
    } | null;

    const cellLabels = metadata?.cellLabels || (metadata?.cellLabel ? [metadata.cellLabel] : []);
    const cellIds =
      metadata?.cellIds ||
      (metadata?.cellId ? [metadata.cellId] : item.cellId ? [item.cellId] : []);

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
      visibility: item.isPublic ? "EVERYONE" : "PRIVATE",
      caption: metadata?.caption ?? null,
      comments: item.comments.map((c) => ({
        id: c.id,
        authorId: c.authorId,
        author: c.author,
        body: c.body,
        createdAt: c.createdAt.toISOString(),
      })),
      cellLabel: cellLabels.length === 1 ? cellLabels[0] : undefined,
      cellId: cellIds.length === 1 ? cellIds[0] : undefined,
      cellCompletedAt: metadata?.completedAt ?? null,
      targetType: "FEED_ITEM",
    };
  }

  /**
   * Format progress updates as feed items
   */
  static formatProgressUpdatesAsFeedItems(updates: ProgressUpdateOutput[]): FormattedFeedItem[] {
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
      caption: update.caption,
      photos: update.photos,
      cellId: update.cellId,
      cellLabel: update.cellLabel,
      visibility: update.visibility,
      progressUpdateType: update.type,
      targetType: "PROGRESS_UPDATE",
    }));
  }

  /**
   * Get all comments for a feed item (checks deletedAt & privacy)
   */
  static async getComments(feedItemId: string, userId: string, deps: FeedServiceDeps = {}) {
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const feedItem = await feedRepo.findActiveFeedItemById(feedItemId);
    if (!feedItem) {
      throw new FeedNotFoundError("Feed item not found");
    }

    const isSelf = feedItem.actorId === userId;
    if (!isSelf) {
      if (!feedItem.isPublic) {
        throw new FeedForbiddenError("Not authorized to view comments");
      }
      const isFriend = await feedRepo.checkFriendship(userId, feedItem.actorId);
      if (!isFriend) {
        throw new FeedForbiddenError("Not authorized to view comments");
      }
    }

    const comments = await feedRepo.getCommentsByFeedItem(feedItemId);

    return comments.map((c) => ({
      id: c.id,
      authorId: c.authorId,
      author: c.author,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  /**
   * Verify user has access to interact with a feed item (checks deletedAt & privacy)
   */
  static async verifyFeedItemAccess(
    feedItemId: string,
    userId: string,
    deps: FeedServiceDeps = {},
  ): Promise<string> {
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const feedItem = await feedRepo.findActiveFeedItemById(feedItemId);

    if (!feedItem) {
      throw new FeedNotFoundError("Feed item not found");
    }

    const isSelf = feedItem.actorId === userId;
    if (!isSelf) {
      if (!feedItem.isPublic) {
        throw new FeedForbiddenError("Not authorized");
      }
      const isFriend = await feedRepo.checkFriendship(userId, feedItem.actorId);
      if (!isFriend) {
        throw new FeedForbiddenError("Not authorized");
      }
    }

    return feedItem.actorId;
  }
}
