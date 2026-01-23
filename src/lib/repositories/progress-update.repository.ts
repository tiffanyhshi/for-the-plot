import { prisma } from "../db";
import {
  ProgressUpdate,
  ProgressUpdateComment,
  ProgressUpdateReaction,
  ProgressUpdateReactionType,
  ProgressUpdateVisibility,
  Prisma,
} from "@prisma/client";

// ============================================
// Types
// ============================================

export interface CreateProgressUpdateData {
  cellId: string;
  actorId: string;
  caption?: string | null;
  visibility?: ProgressUpdateVisibility;
  summary: string;
  cellLabel: string;
  cardId: string;
  legacyFeedItemId?: string | null;
}

export interface CreateProgressUpdatePhotoData {
  progressUpdateId: string;
  url: string;
  objectKey?: string | null;
  thumbnailUrl?: string | null;
  alt?: string | null;
  displayOrder?: number;
  legacyCellImageId?: string | null;
}

export interface CreateCommentData {
  progressUpdateId: string;
  authorId: string;
  body: string;
  legacyFeedCommentId?: string | null;
}

export interface CreateReactionData {
  progressUpdateId: string;
  userId: string;
  type: ProgressUpdateReactionType;
  legacyFeedReactionId?: string | null;
}

const authorSelect = {
  id: true,
  username: true,
  name: true,
  image: true,
} as const;

export interface CommentWithAuthor extends ProgressUpdateComment {
  author: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
}

export interface ProgressUpdateWithDetails extends ProgressUpdate {
  actor: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
  photos: {
    id: string;
    url: string;
    thumbnailUrl: string | null;
    alt: string | null;
    displayOrder: number;
  }[];
  comments: CommentWithAuthor[];
  reactions: {
    id: string;
    userId: string;
    type: ProgressUpdateReactionType;
  }[];
  _count: {
    comments: number;
    reactions: number;
  };
}

// ============================================
// Repository
// ============================================

export class ProgressUpdateRepository {
  // ============================================
  // CRUD Operations (REPO-1)
  // ============================================

  /**
   * Create a new progress update
   */
  static async create(data: CreateProgressUpdateData): Promise<ProgressUpdate> {
    return prisma.progressUpdate.create({
      data: {
        cellId: data.cellId,
        actorId: data.actorId,
        caption: data.caption,
        visibility: data.visibility ?? ProgressUpdateVisibility.FRIENDS,
        summary: data.summary,
        cellLabel: data.cellLabel,
        cardId: data.cardId,
        legacyFeedItemId: data.legacyFeedItemId,
      },
    });
  }

  /**
   * Create a progress update photo
   */
  static async createPhoto(data: CreateProgressUpdatePhotoData) {
    return prisma.progressUpdatePhoto.create({
      data: {
        progressUpdateId: data.progressUpdateId,
        url: data.url,
        objectKey: data.objectKey,
        thumbnailUrl: data.thumbnailUrl,
        alt: data.alt,
        displayOrder: data.displayOrder ?? 0,
        legacyCellImageId: data.legacyCellImageId,
      },
    });
  }

  /**
   * Create multiple progress update photos
   */
  static async createPhotos(photos: CreateProgressUpdatePhotoData[]) {
    return prisma.progressUpdatePhoto.createMany({
      data: photos.map((photo, index) => ({
        progressUpdateId: photo.progressUpdateId,
        url: photo.url,
        objectKey: photo.objectKey,
        thumbnailUrl: photo.thumbnailUrl,
        alt: photo.alt,
        displayOrder: photo.displayOrder ?? index,
        legacyCellImageId: photo.legacyCellImageId,
      })),
    });
  }

  /**
   * Find a progress update by ID
   */
  static async findById(id: string): Promise<ProgressUpdate | null> {
    return prisma.progressUpdate.findUnique({
      where: { id },
    });
  }

  /**
   * Find a progress update by ID with all details
   */
  static async findByIdWithDetails(id: string): Promise<ProgressUpdateWithDetails | null> {
    return prisma.progressUpdate.findUnique({
      where: { id },
      include: {
        actor: { select: authorSelect },
        photos: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            url: true,
            thumbnailUrl: true,
            alt: true,
            displayOrder: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          take: 2,
          include: {
            author: { select: authorSelect },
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

  /**
   * Delete a progress update (cascades to photos, comments, reactions)
   */
  static async delete(id: string): Promise<ProgressUpdate> {
    return prisma.progressUpdate.delete({
      where: { id },
    });
  }

  /**
   * Check if user owns a progress update
   */
  static async isOwner(progressUpdateId: string, userId: string): Promise<boolean> {
    const update = await prisma.progressUpdate.findUnique({
      where: { id: progressUpdateId },
      select: { actorId: true },
    });
    return update?.actorId === userId;
  }

  // ============================================
  // Find by Cell with Pagination (REPO-2)
  // ============================================

  /**
   * Get progress updates for a cell with pagination
   * Respects visibility based on viewer's relationship to the actor
   */
  static async findByCellId(
    cellId: string,
    viewerId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<ProgressUpdateWithDetails[]> {
    const { cursor, limit = 10 } = options;

    // Get friend IDs for visibility check
    const friendIds = await this.getFriendIds(viewerId);

    // Build where clause based on visibility
    const whereClause: Prisma.ProgressUpdateWhereInput = {
      cellId,
      OR: [
        // Own updates (all visibility levels)
        { actorId: viewerId },
        // Friends' updates (FRIENDS or EVERYONE)
        {
          actorId: { in: friendIds },
          visibility: { in: [ProgressUpdateVisibility.FRIENDS, ProgressUpdateVisibility.EVERYONE] },
        },
        // Public updates from anyone
        { visibility: ProgressUpdateVisibility.EVERYONE },
      ],
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    return prisma.progressUpdate.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        actor: { select: authorSelect },
        photos: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            url: true,
            thumbnailUrl: true,
            alt: true,
            displayOrder: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          take: 2,
          include: {
            author: { select: authorSelect },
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

  // ============================================
  // Find for Feed with Visibility (REPO-3)
  // ============================================

  /**
   * Get progress updates for the social feed
   * Shows updates from friends and self, respecting visibility
   */
  static async findForFeed(
    viewerId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<ProgressUpdateWithDetails[]> {
    const { cursor, limit = 25 } = options;

    // Get friend IDs
    const friendIds = await this.getFriendIds(viewerId);
    const relevantActorIds = [viewerId, ...friendIds];

    // Build where clause
    const whereClause: Prisma.ProgressUpdateWhereInput = {
      OR: [
        // Own updates (all visibility levels)
        { actorId: viewerId },
        // Friends' updates (FRIENDS or EVERYONE)
        {
          actorId: { in: friendIds },
          visibility: { in: [ProgressUpdateVisibility.FRIENDS, ProgressUpdateVisibility.EVERYONE] },
        },
      ],
      actorId: { in: relevantActorIds },
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    return prisma.progressUpdate.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        actor: { select: authorSelect },
        photos: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            url: true,
            thumbnailUrl: true,
            alt: true,
            displayOrder: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          take: 2,
          include: {
            author: { select: authorSelect },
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

  /**
   * Helper: Get friend IDs for a user
   */
  private static async getFriendIds(userId: string): Promise<string[]> {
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

  // ============================================
  // Comment Operations (REPO-4)
  // ============================================

  /**
   * Create a comment on a progress update
   */
  static async createComment(data: CreateCommentData): Promise<CommentWithAuthor> {
    return prisma.progressUpdateComment.create({
      data: {
        progressUpdateId: data.progressUpdateId,
        authorId: data.authorId,
        body: data.body,
        legacyFeedCommentId: data.legacyFeedCommentId,
      },
      include: {
        author: { select: authorSelect },
      },
    });
  }

  /**
   * Get all comments for a progress update
   */
  static async getComments(progressUpdateId: string): Promise<CommentWithAuthor[]> {
    return prisma.progressUpdateComment.findMany({
      where: { progressUpdateId },
      orderBy: { createdAt: "asc" },
      include: {
        author: { select: authorSelect },
      },
    });
  }

  /**
   * Delete a comment
   */
  static async deleteComment(commentId: string): Promise<void> {
    await prisma.progressUpdateComment.delete({
      where: { id: commentId },
    });
  }

  /**
   * Check if user owns a comment
   */
  static async isCommentOwner(commentId: string, userId: string): Promise<boolean> {
    const comment = await prisma.progressUpdateComment.findUnique({
      where: { id: commentId },
      select: { authorId: true },
    });
    return comment?.authorId === userId;
  }

  // ============================================
  // Reaction Operations (REPO-5)
  // ============================================

  /**
   * Find a reaction by user and progress update
   */
  static async findReaction(
    progressUpdateId: string,
    userId: string,
    type: ProgressUpdateReactionType,
  ) {
    return prisma.progressUpdateReaction.findUnique({
      where: {
        progressUpdateId_userId_type: {
          progressUpdateId,
          userId,
          type,
        },
      },
    });
  }

  /**
   * Create a reaction
   */
  static async createReaction(data: CreateReactionData): Promise<ProgressUpdateReaction> {
    return prisma.progressUpdateReaction.create({
      data: {
        progressUpdateId: data.progressUpdateId,
        userId: data.userId,
        type: data.type,
        legacyFeedReactionId: data.legacyFeedReactionId,
      },
    });
  }

  /**
   * Delete a reaction
   */
  static async deleteReaction(reactionId: string): Promise<void> {
    await prisma.progressUpdateReaction.delete({
      where: { id: reactionId },
    });
  }

  /**
   * Get the actor ID of a progress update (for notifications)
   */
  static async getActorId(progressUpdateId: string): Promise<string | null> {
    const update = await prisma.progressUpdate.findUnique({
      where: { id: progressUpdateId },
      select: { actorId: true },
    });
    return update?.actorId ?? null;
  }
}
