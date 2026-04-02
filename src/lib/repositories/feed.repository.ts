import { prisma } from "../db";
import { FeedComment, FeedReaction, ReactionType, Prisma, ActivityEventType } from "@prisma/client";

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
  summary: string;
  metadata: unknown;
  createdAt: Date;
  isPublic: boolean;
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

export class FeedRepository {
  // Feed Item operations
  static async findFeedItemById(feedItemId: string) {
    return prisma.feedItem.findUnique({
      where: { id: feedItemId },
      select: { actorId: true },
    });
  }

  static async getFeedItems(
    actorIds: string[],
    cursor?: string,
    limit = 25,
    currentUserId?: string,
  ) {
    const whereClause: Prisma.FeedItemWhereInput = currentUserId
      ? {
          OR: [
            { actorId: currentUserId }, // Show all items from self
            { actorId: { in: actorIds }, isPublic: true }, // Show only public items from others
          ],
          ...(cursor && { createdAt: { lt: new Date(cursor) } }),
        }
      : {
          actorId: { in: actorIds },
          ...(cursor && { createdAt: { lt: new Date(cursor) } }),
        };

    return prisma.feedItem.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        actor: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          take: 2,
          include: {
            author: {
              select: {
                id: true,
                username: true,
                name: true,
                image: true,
              },
            },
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
      },
    });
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

    return [...friendshipsA.map((f) => f.userBId), ...friendshipsB.map((f) => f.userAId)];
  }

  /**
   * Get GOAL_ADDED and GOAL_EDITED feed items for the social feed
   */
  static async getGoalFeedItems(
    actorIds: string[],
    cursor?: string,
    limit = 25,
    currentUserId?: string,
  ) {
    const whereClause: Prisma.FeedItemWhereInput = {
      actorId: { in: actorIds },
      type: { in: [ActivityEventType.GOAL_ADDED, ActivityEventType.GOAL_EDITED] },
      ...(currentUserId && {
        OR: [
          { actorId: currentUserId }, // Show all items from self
          { isPublic: true }, // Show only public items from others
        ],
      }),
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    return prisma.feedItem.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        actor: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          take: 2,
          include: {
            author: {
              select: {
                id: true,
                username: true,
                name: true,
                image: true,
              },
            },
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
      },
    });
  }

  // Comment operations
  static async createComment(data: CreateCommentData): Promise<CommentWithAuthor> {
    return prisma.feedComment.create({
      data,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
      },
    });
  }

  static async getCommentsByFeedItem(feedItemId: string): Promise<CommentWithAuthor[]> {
    return prisma.feedComment.findMany({
      where: { feedItemId },
      orderBy: { createdAt: "asc" },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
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
