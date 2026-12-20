import { prisma } from "../db";
import {
  ProgressUpdate,
  ProgressUpdateComment,
  ProgressUpdateReaction,
  ProgressUpdateReactionType,
  ProgressUpdateVisibility,
  Prisma,
} from "@prisma/client";
import { isMissingSchemaError } from "../db-resilience";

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

const legacyProgressUpdateSelect = {
  id: true,
  cellId: true,
  actorId: true,
  caption: true,
  type: true,
  visibility: true,
  summary: true,
  cellLabel: true,
  cardId: true,
  createdAt: true,
  updatedAt: true,
  legacyFeedItemId: true,
} as const;

const progressUpdateDetailsInclude = {
  actor: { select: authorSelect },
  photos: {
    orderBy: { displayOrder: "asc" as const },
    select: {
      id: true,
      url: true,
      thumbnailUrl: true,
      alt: true,
      displayOrder: true,
    },
  },
  comments: {
    orderBy: { createdAt: "asc" as const },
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
};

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
    try {
      return await prisma.progressUpdate.create({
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
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const created = await prisma.progressUpdate.create({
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
        select: legacyProgressUpdateSelect,
      });
      return { ...created, deletedAt: null };
    }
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
   * Find an active (non-deleted) progress update by ID
   */
  static async findById(id: string): Promise<ProgressUpdate | null> {
    try {
      return await prisma.progressUpdate.findFirst({
        where: { id, deletedAt: null },
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findUnique({
        where: { id },
        select: legacyProgressUpdateSelect,
      });
      return legacy ? { ...legacy, deletedAt: null } : null;
    }
  }

  /**
   * Find a progress update by ID regardless of deletedAt (used for permission/audit checks)
   */
  static async findByIdIncludingDeleted(
    id: string,
  ): Promise<(ProgressUpdate & { photos: Array<{ legacyCellImageId: string | null }> }) | null> {
    try {
      return await prisma.progressUpdate.findUnique({
        where: { id },
        include: {
          photos: {
            select: { legacyCellImageId: true },
          },
        },
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findUnique({
        where: { id },
        select: {
          ...legacyProgressUpdateSelect,
          photos: {
            select: { legacyCellImageId: true },
          },
        },
      });
      return legacy ? { ...legacy, deletedAt: null } : null;
    }
  }

  /**
   * Find a progress update by ID with all details (excludes soft-deleted)
   */
  static async findByIdWithDetails(id: string): Promise<ProgressUpdateWithDetails | null> {
    try {
      return await prisma.progressUpdate.findFirst({
        where: { id, deletedAt: null },
        include: progressUpdateDetailsInclude,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findUnique({
        where: { id },
        select: {
          ...legacyProgressUpdateSelect,
          ...progressUpdateDetailsInclude,
        },
      });
      return legacy ? { ...legacy, deletedAt: null } : null;
    }
  }

  /**
   * Look up a progress update linked to a legacy FeedItem ID
   */
  static async findByLegacyFeedItemId(legacyFeedItemId: string): Promise<ProgressUpdate | null> {
    try {
      return await prisma.progressUpdate.findFirst({
        where: { legacyFeedItemId, deletedAt: null },
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findUnique({
        where: { legacyFeedItemId },
        select: legacyProgressUpdateSelect,
      });
      return legacy ? { ...legacy, deletedAt: null } : null;
    }
  }

  /**
   * Collect all legacyFeedItemId values linked to ProgressUpdates for a set of actors
   * so FeedService does not double-render linked FeedItems.
   */
  static async findLinkedFeedItemIds(actorIds: string[]): Promise<string[]> {
    if (actorIds.length === 0) return [];
    const rows = await prisma.progressUpdate.findMany({
      where: {
        actorId: { in: actorIds },
        legacyFeedItemId: { not: null },
      },
      select: { legacyFeedItemId: true },
    });
    return rows
      .map((r) => r.legacyFeedItemId)
      .filter((id): id is string => typeof id === "string" && id.length > 0);
  }

  /**
   * Look up visibility/deletion state for a batch of progress update IDs (for notifications)
   */
  static async findVisibilitySnapshotsByIds(ids: string[]): Promise<
    Map<
      string,
      {
        id: string;
        actorId: string;
        visibility: ProgressUpdateVisibility;
        deletedAt: Date | null;
      }
    >
  > {
    const result = new Map<
      string,
      {
        id: string;
        actorId: string;
        visibility: ProgressUpdateVisibility;
        deletedAt: Date | null;
      }
    >();
    const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
    if (uniqueIds.length === 0) return result;

    try {
      const rows = await prisma.progressUpdate.findMany({
        where: { id: { in: uniqueIds } },
        select: {
          id: true,
          actorId: true,
          visibility: true,
          deletedAt: true,
        },
      });
      for (const row of rows) {
        result.set(row.id, row);
      }
      return result;
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const rows = await prisma.progressUpdate.findMany({
        where: { id: { in: uniqueIds } },
        select: {
          id: true,
          actorId: true,
          visibility: true,
        },
      });
      for (const row of rows) {
        result.set(row.id, { ...row, deletedAt: null });
      }
      return result;
    }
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
   * Check if user owns a non-deleted progress update
   */
  static async isOwner(progressUpdateId: string, userId: string): Promise<boolean> {
    const update = await this.findById(progressUpdateId);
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

    const friendIds = await this.getFriendIds(viewerId);

    const baseWhere: Prisma.ProgressUpdateWhereInput = {
      cellId,
      OR: [
        { actorId: viewerId },
        {
          actorId: { in: friendIds },
          visibility: { in: [ProgressUpdateVisibility.FRIENDS, ProgressUpdateVisibility.EVERYONE] },
        },
        { visibility: ProgressUpdateVisibility.EVERYONE },
      ],
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    try {
      return await prisma.progressUpdate.findMany({
        where: { ...baseWhere, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: progressUpdateDetailsInclude,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          ...legacyProgressUpdateSelect,
          ...progressUpdateDetailsInclude,
        },
      });
      return legacy.map((item) => ({ ...item, deletedAt: null }));
    }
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

    const friendIds = await this.getFriendIds(viewerId);
    const relevantActorIds = [viewerId, ...friendIds];

    const baseWhere: Prisma.ProgressUpdateWhereInput = {
      OR: [
        { actorId: viewerId },
        {
          actorId: { in: friendIds },
          visibility: { in: [ProgressUpdateVisibility.FRIENDS, ProgressUpdateVisibility.EVERYONE] },
        },
      ],
      actorId: { in: relevantActorIds },
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    try {
      return await prisma.progressUpdate.findMany({
        where: { ...baseWhere, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: progressUpdateDetailsInclude,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          ...legacyProgressUpdateSelect,
          ...progressUpdateDetailsInclude,
        },
      });
      return legacy.map((item) => ({ ...item, deletedAt: null }));
    }
  }

  /**
   * Get progress updates for a user's profile activity section.
   * Strictly enforces visibility:
   * - Owner: PRIVATE, FRIENDS, EVERYONE
   * - Friend: FRIENDS, EVERYONE
   * - Public / non-friend: EVERYONE only
   */
  static async findForProfile(
    targetUserId: string,
    viewerId: string | undefined,
    isFriend: boolean,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<ProgressUpdateWithDetails[]> {
    const { cursor, limit = 25 } = options;
    const isOwner = viewerId === targetUserId;

    const allowedVisibilities: ProgressUpdateVisibility[] = isOwner
      ? [
          ProgressUpdateVisibility.PRIVATE,
          ProgressUpdateVisibility.FRIENDS,
          ProgressUpdateVisibility.EVERYONE,
        ]
      : isFriend
        ? [ProgressUpdateVisibility.FRIENDS, ProgressUpdateVisibility.EVERYONE]
        : [ProgressUpdateVisibility.EVERYONE];

    const baseWhere: Prisma.ProgressUpdateWhereInput = {
      actorId: targetUserId,
      visibility: { in: allowedVisibilities },
      ...(cursor && { createdAt: { lt: new Date(cursor) } }),
    };

    try {
      return await prisma.progressUpdate.findMany({
        where: { ...baseWhere, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: progressUpdateDetailsInclude,
      });
    } catch (error) {
      if (!isMissingSchemaError(error)) throw error;
      const legacy = await prisma.progressUpdate.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          ...legacyProgressUpdateSelect,
          ...progressUpdateDetailsInclude,
        },
      });
      return legacy.map((item) => ({ ...item, deletedAt: null }));
    }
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

    return Array.from(
      new Set([...friendshipsA.map((f) => f.userBId), ...friendshipsB.map((f) => f.userAId)]),
    );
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
   * Get the actor ID of a non-deleted progress update (for notifications)
   */
  static async getActorId(progressUpdateId: string): Promise<string | null> {
    const update = await this.findById(progressUpdateId);
    return update?.actorId ?? null;
  }
}
