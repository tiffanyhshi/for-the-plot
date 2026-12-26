import { prisma } from "../db";
import {
  FeedComment,
  FeedReaction,
  ReactionType,
  Prisma,
  ActivityEventType,
  ActivityEntityType,
} from "@prisma/client";
import { isMissingSchemaError } from "../db-resilience";

export interface CreateCommentData {
  feedItemId: string;
  authorId: string;
  body: string;
}

export interface CreateReactionData {
  feedItemId: string;
  userId: string;
  type: ReactionType;
}

export interface CommentWithAuthor extends FeedComment {
  author: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
}

export interface FeedItemWithDetails {
  id: string;
  actorId: string;
  type: string;
  entityType: string;
  entityId: string;
  cardId: string | null;
  cellId: string | null;
  summary: string;
  metadata: unknown;
  createdAt: Date;
  updatedAt: Date;
  isPublic: boolean;
  deletedAt: Date | null;
  actor: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
  comments: CommentWithAuthor[];
  reactions: {
    id: string;
    userId: string;
    type: ReactionType;
  }[];
  _count: {
    comments: number;
    reactions: number;
  };
}

export interface FeedItemRecord {
  id: string;
  actorId: string;
  entityType: ActivityEntityType;
  entityId: string;
  cardId: string | null;
  cellId: string | null;
  type: ActivityEventType;
  summary: string;
  metadata: Prisma.JsonValue | null;
  windowStart: Date;
  windowEnd: Date;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const actorSelect = {
  id: true,
  username: true,
  name: true,
  image: true,
} as const;

const feedItemDetailsRelations = {
  actor: { select: actorSelect },
  comments: {
    orderBy: { createdAt: "asc" as const },
    take: 2,
    include: {
      author: { select: actorSelect },
    },
  },
  reactions: {
    select: {
      id: true,
      userId: true,
      type: true,
    },
  },
  _count: {
    select: {
      comments: true,
      reactions: true,
    },
  },
};

const legacyFeedItemBaseSelect = {
  id: true,
  actorId: true,
  entityType: true,
  entityId: true,
  cardId: true,
  cellId: true,
  type: true,
  summary: true,
  metadata: true,
  windowStart: true,
  windowEnd: true,
  isPublic: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class FeedRepository {
  // Feed Item operations
  static async findFeedItemById(feedItemId: string): Promise<FeedItemRecord | null> {
    try {
      const item = await prisma.feedItem.findUnique({
        where: { id: feedItemId },
        select: {
          ...legacyFeedItemBaseSelect,
          deletedAt: true,
        },
      });
      return item;
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.feedItem.findUnique({
        where: { id: feedItemId },
        select: legacyFeedItemBaseSelect,
      });
      return legacy ? { ...legacy, deletedAt: null } : null;
    }
  }

  static async findActiveFeedItemById(feedItemId: string): Promise<FeedItemRecord | null> {
    const item = await this.findFeedItemById(feedItemId);
    if (!item || item.deletedAt !== null) {
      return null;
    }
    return item;
  }

  static async findVisibilitySnapshotsByIds(
    feedItemIds: string[],
  ): Promise<
    Map<string, { id: string; actorId: string; isPublic: boolean; deletedAt: Date | null }>
  > {
    const result = new Map<
      string,
      { id: string; actorId: string; isPublic: boolean; deletedAt: Date | null }
    >();
    const uniqueIds = Array.from(new Set(feedItemIds.filter(Boolean)));
    if (uniqueIds.length === 0) return result;

    try {
      const rows = await prisma.feedItem.findMany({
        where: { id: { in: uniqueIds } },
        select: {
          id: true,
          actorId: true,
          isPublic: true,
          deletedAt: true,
        },
      });
      for (const row of rows) {
        result.set(row.id, row);
      }
      return result;
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const rows = await prisma.feedItem.findMany({
        where: { id: { in: uniqueIds } },
        select: {
          id: true,
          actorId: true,
          isPublic: true,
        },
      });
      for (const row of rows) {
        result.set(row.id, { ...row, deletedAt: null });
      }
      return result;
    }
  }

  static async getFeedItems(
    actorIds: string[],
    cursor?: string,
    limit = 25,
    currentUserId?: string,
  ): Promise<FeedItemWithDetails[]> {
    const baseVisibilityWhere: Prisma.FeedItemWhereInput = currentUserId
      ? {
          OR: [{ actorId: currentUserId }, { actorId: { in: actorIds }, isPublic: true }],
          ...(cursor && { createdAt: { lt: new Date(cursor) } }),
        }
      : {
          actorId: { in: actorIds },
          ...(cursor && { createdAt: { lt: new Date(cursor) } }),
        };

    try {
      return await prisma.feedItem.findMany({
        where: {
          ...baseVisibilityWhere,
          deletedAt: null,
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: feedItemDetailsRelations,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.feedItem.findMany({
        where: baseVisibilityWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          ...legacyFeedItemBaseSelect,
          ...feedItemDetailsRelations,
        },
      });
      return legacy.map((item) => ({ ...item, deletedAt: null }));
    }
  }

  static async getFriendIds(userId: string): Promise<string[]> {
    const friendshipsA = await prisma.friendship.findMany({
      where: { userAId: userId },
      select: { userBId: true },
    });

    const friendshipsB = await prisma.friendship.findMany({
      where: { userBId: userId },
      select: { userAId: true },
    });

    return Array.from(
      new Set([...friendshipsA.map((f) => f.userBId), ...friendshipsB.map((f) => f.userAId)]),
    );
  }

  /**
   * Get GOAL_ADDED, GOAL_EDITED, and standalone COMPLETED feed items for the social feed
   */
  static async getGoalFeedItems(
    actorIds: string[],
    cursor?: string,
    limit = 25,
    currentUserId?: string,
    excludeFeedItemIds: string[] = [],
  ): Promise<FeedItemWithDetails[]> {
    const baseWhere: Prisma.FeedItemWhereInput = {
      actorId: { in: actorIds },
      type: {
        in: [
          ActivityEventType.GOAL_ADDED,
          ActivityEventType.GOAL_EDITED,
          ActivityEventType.COMPLETED,
        ],
      },
      ...(excludeFeedItemIds.length > 0 && { id: { notIn: excludeFeedItemIds } }),
      ...(currentUserId && {
        OR: [{ actorId: currentUserId }, { isPublic: true }],
      }),
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    try {
      return await prisma.feedItem.findMany({
        where: {
          ...baseWhere,
          deletedAt: null,
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: feedItemDetailsRelations,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.feedItem.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          ...legacyFeedItemBaseSelect,
          ...feedItemDetailsRelations,
        },
      });
      return legacy.map((item) => ({ ...item, deletedAt: null }));
    }
  }

  /**
   * Get feed items for a user's profile activity section.
   * Strictly enforces privacy: private (`isPublic: false`) items are ONLY visible to the owner.
   */
  static async getProfileFeedItems(
    targetUserId: string,
    viewerId: string | undefined,
    options: { cursor?: string; limit?: number; excludeFeedItemIds?: string[] } = {},
  ): Promise<FeedItemWithDetails[]> {
    const { cursor, limit = 25, excludeFeedItemIds = [] } = options;
    const isOwner = viewerId === targetUserId;

    const baseWhere: Prisma.FeedItemWhereInput = {
      actorId: targetUserId,
      type: {
        in: [
          ActivityEventType.GOAL_ADDED,
          ActivityEventType.GOAL_EDITED,
          ActivityEventType.COMPLETED,
        ],
      },
      ...(excludeFeedItemIds.length > 0 && { id: { notIn: excludeFeedItemIds } }),
      ...(!isOwner && { isPublic: true }),
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    try {
      return await prisma.feedItem.findMany({
        where: {
          ...baseWhere,
          deletedAt: null,
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: feedItemDetailsRelations,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.feedItem.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          ...legacyFeedItemBaseSelect,
          ...feedItemDetailsRelations,
        },
      });
      return legacy.map((item) => ({ ...item, deletedAt: null }));
    }
  }

  // Activity / aggregation helpers (keeps Prisma inside repositories)
  static async createActivityEvent(data: {
    actorId: string;
    entityType: ActivityEntityType;
    entityId: string;
    cardId?: string | null;
    cellId?: string | null;
    type: ActivityEventType;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.activityEvent.create({
      data,
      select: { id: true },
    });
  }

  static async findAggregatableFeedItem(params: {
    actorId: string;
    entityType: ActivityEntityType;
    entityId: string;
    type: ActivityEventType;
    windowStart: Date;
  }): Promise<{ id: string; metadata: Prisma.JsonValue | null } | null> {
    const baseWhere: Prisma.FeedItemWhereInput = {
      actorId: params.actorId,
      entityType: params.entityType,
      entityId: params.entityId,
      type: params.type,
      windowEnd: { gte: params.windowStart },
    };

    try {
      return await prisma.feedItem.findFirst({
        where: { ...baseWhere, deletedAt: null },
        orderBy: { windowEnd: "desc" },
        select: { id: true, metadata: true },
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      return prisma.feedItem.findFirst({
        where: baseWhere,
        orderBy: { windowEnd: "desc" },
        select: { id: true, metadata: true },
      });
    }
  }

  static async updateFeedItemAggregation(
    feedItemId: string,
    data: { summary: string; metadata: Prisma.InputJsonValue; windowEnd: Date },
  ): Promise<void> {
    await prisma.feedItem.update({
      where: { id: feedItemId },
      data,
      select: { id: true },
    });
  }

  static async createFeedItem(data: {
    actorId: string;
    entityType: ActivityEntityType;
    entityId: string;
    cardId?: string | null;
    cellId?: string | null;
    type: ActivityEventType;
    summary: string;
    metadata?: Prisma.InputJsonValue;
    isPublic?: boolean;
    windowStart: Date;
    windowEnd: Date;
  }): Promise<{ id: string }> {
    return prisma.feedItem.create({
      data,
      select: { id: true },
    });
  }

  // Comment operations
  static async createComment(data: CreateCommentData): Promise<CommentWithAuthor> {
    return prisma.feedComment.create({
      data,
      include: {
        author: { select: actorSelect },
      },
    });
  }

  static async getCommentsByFeedItem(feedItemId: string): Promise<CommentWithAuthor[]> {
    return prisma.feedComment.findMany({
      where: { feedItemId },
      orderBy: { createdAt: "asc" },
      include: {
        author: { select: actorSelect },
      },
    });
  }

  // Reaction operations
  static async findReaction(feedItemId: string, userId: string, type: ReactionType) {
    return prisma.feedReaction.findUnique({
      where: {
        feedItemId_userId_type: {
          feedItemId,
          userId,
          type,
        },
      },
    });
  }

  static async createReaction(data: CreateReactionData): Promise<FeedReaction> {
    return prisma.feedReaction.create({
      data,
    });
  }

  static async deleteReaction(reactionId: string): Promise<void> {
    await prisma.feedReaction.delete({
      where: { id: reactionId },
    });
  }

  // Friendship check
  static async checkFriendship(userAId: string, userBId: string): Promise<boolean> {
    const friendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userAId, userBId },
          { userAId: userBId, userBId: userAId },
        ],
      },
    });
    return !!friendship;
  }
}
