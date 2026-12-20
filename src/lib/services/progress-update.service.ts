import { prisma } from "../db";
import {
  ProgressUpdate,
  ProgressUpdateVisibility,
  ProgressUpdateReactionType,
  ProgressUpdateType,
  ActivityEntityType,
  ActivityEventType,
} from "@prisma/client";
import {
  ProgressUpdateRepository,
  ProgressUpdateWithDetails,
  CommentWithAuthor,
} from "../repositories/progress-update.repository";
import { BingoRepository } from "../repositories/bingo.repository";
import { NotificationRepository } from "../repositories/notification.repository";
import { FeedRepository } from "../repositories/feed.repository";
import {
  FeedForbiddenError,
  FeedMutationService,
  FeedNotFoundError,
} from "./feed-mutation.service";

// ============================================
// Types
// ============================================

export interface CreateProgressUpdateParams {
  cellId: string;
  actorId: string;
  caption?: string | null;
  visibility?: ProgressUpdateVisibility;
  markAsComplete?: boolean;
  photos: Array<{
    url: string;
    objectKey?: string | null;
    thumbnailUrl?: string | null;
    alt?: string | null;
  }>;
}

export interface ProgressUpdateOutput {
  id: string;
  cellId: string;
  actorId: string;
  caption: string | null;
  type: ProgressUpdateType;
  visibility: ProgressUpdateVisibility;
  summary: string;
  cellLabel: string;
  cardId: string;
  createdAt: string;
  updatedAt: string;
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
  comments: {
    id: string;
    progressUpdateId: string;
    authorId: string;
    body: string;
    createdAt: string;
    author: {
      id: string;
      username: string | null;
      name: string | null;
      image: string | null;
    };
  }[];
  viewerHasCongratulated: boolean;
  commentCount: number;
  congratsCount: number;
}

export interface ProgressUpdateAccessDeps {
  progressUpdateRepo?: Pick<typeof ProgressUpdateRepository, "findById">;
  feedRepo?: Pick<typeof FeedRepository, "checkFriendship">;
}

// ============================================
// Service
// ============================================

export class ProgressUpdateService {
  /**
   * Verify a viewer is allowed to read or interact with a non-deleted ProgressUpdate.
   */
  static async verifyProgressUpdateAccess(
    progressUpdateId: string,
    viewerId: string,
    deps: ProgressUpdateAccessDeps = {},
  ): Promise<ProgressUpdate> {
    const progressUpdateRepo = deps.progressUpdateRepo ?? ProgressUpdateRepository;
    const feedRepo = deps.feedRepo ?? FeedRepository;

    const update = await progressUpdateRepo.findById(progressUpdateId);
    if (!update) {
      throw new FeedNotFoundError("Progress update not found");
    }

    if (update.actorId === viewerId) {
      return update;
    }

    if (update.visibility === ProgressUpdateVisibility.PRIVATE) {
      throw new FeedForbiddenError("Not authorized to access this progress update");
    }

    if (update.visibility === ProgressUpdateVisibility.FRIENDS) {
      const isFriend = await feedRepo.checkFriendship(viewerId, update.actorId);
      if (!isFriend) {
        throw new FeedForbiddenError("Not authorized to access this progress update");
      }
    }

    return update;
  }

  /**
   * Create a progress update with double-write to legacy models
   */
  static async createProgressUpdate(
    params: CreateProgressUpdateParams,
  ): Promise<ProgressUpdateOutput> {
    const {
      cellId,
      actorId,
      caption,
      visibility = ProgressUpdateVisibility.FRIENDS,
      markAsComplete = false,
      photos,
    } = params;

    const cell = await BingoRepository.findCellByIdWithCard(cellId);
    if (!cell) {
      throw new Error("Cell not found");
    }

    const cellLabel = cell.label || "untitled goal";
    const cardId = cell.card.id;
    const photoCount = photos.length;

    const type = markAsComplete ? ProgressUpdateType.COMPLETED : ProgressUpdateType.PHOTOS_ADDED;
    const summary = markAsComplete
      ? `marked '${cellLabel}' as done`
      : `added ${photoCount} ${photoCount === 1 ? "photo" : "photos"} to goal '${cellLabel}'`;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create ProgressUpdate (select: { id: true } keeps pre-migration inserts compatible)
      const progressUpdate = await tx.progressUpdate.create({
        data: {
          cellId,
          actorId,
          caption,
          visibility,
          type,
          summary,
          cellLabel,
          cardId,
        },
        select: { id: true },
      });

      // 2. Create ProgressUpdatePhotos
      const progressPhotos = await Promise.all(
        photos.map((photo, index) =>
          tx.progressUpdatePhoto.create({
            data: {
              progressUpdateId: progressUpdate.id,
              url: photo.url,
              objectKey: photo.objectKey,
              thumbnailUrl: photo.thumbnailUrl,
              alt: photo.alt,
              displayOrder: index,
            },
          }),
        ),
      );

      // 3. DOUBLE-WRITE: Create legacy BingoCellImage records
      const legacyCellImages = await Promise.all(
        photos.map((photo) =>
          tx.bingoCellImage.create({
            data: {
              cellId,
              url: photo.url,
              objectKey: photo.objectKey,
              thumbnailUrl: photo.thumbnailUrl,
              kind: "PROGRESS",
            },
          }),
        ),
      );

      // 4. Link progress photos to legacy images
      await Promise.all(
        progressPhotos.map((photo, index) =>
          tx.progressUpdatePhoto.update({
            where: { id: photo.id },
            data: { legacyCellImageId: legacyCellImages[index].id },
          }),
        ),
      );

      // 5. DOUBLE-WRITE: Create legacy FeedItem
      const now = new Date();
      const feedItemType = markAsComplete
        ? ActivityEventType.COMPLETED
        : ActivityEventType.PHOTOS_ADDED;
      const feedItem = await tx.feedItem.create({
        data: {
          actorId,
          entityType: ActivityEntityType.CELL,
          entityId: cellId,
          cardId,
          cellId,
          type: feedItemType,
          summary,
          metadata: {
            count: photoCount,
            cellLabel,
            imageUrls: photos.map((p) => p.thumbnailUrl || p.url),
            progressUpdateId: progressUpdate.id,
            ...(markAsComplete && { completedAt: now.toISOString() }),
          },
          isPublic: visibility === ProgressUpdateVisibility.EVERYONE,
          windowStart: now,
          windowEnd: now,
        },
        select: { id: true },
      });

      // 6. Link ProgressUpdate to FeedItem
      await tx.progressUpdate.update({
        where: { id: progressUpdate.id },
        data: { legacyFeedItemId: feedItem.id },
        select: { id: true },
      });

      // 7. Create ActivityEvent for audit trail
      await tx.activityEvent.create({
        data: {
          actorId,
          entityType: ActivityEntityType.CELL,
          entityId: cellId,
          cardId,
          cellId,
          type: feedItemType,
          metadata: {
            count: photoCount,
            cellLabel,
            progressUpdateId: progressUpdate.id,
            ...(markAsComplete && { completedAt: now.toISOString() }),
          },
        },
      });

      return progressUpdate.id;
    });

    const fullUpdate = await ProgressUpdateRepository.findByIdWithDetails(result);
    if (!fullUpdate) {
      throw new Error("Failed to fetch created progress update");
    }

    return this.formatProgressUpdate(fullUpdate, actorId);
  }

  /**
   * Soft-delete a progress update via FeedMutationService (enforces audit log & sync)
   */
  static async deleteProgressUpdate(progressUpdateId: string, userId: string): Promise<void> {
    await FeedMutationService.deleteFeedEntry({
      entryId: progressUpdateId,
      userId,
      targetType: "PROGRESS_UPDATE",
    });
  }

  /**
   * Add a comment to a progress update (double-writes to legacy FeedComment)
   */
  static async addComment(
    progressUpdateId: string,
    authorId: string,
    body: string,
  ): Promise<CommentWithAuthor> {
    const update = await this.verifyProgressUpdateAccess(progressUpdateId, authorId);

    const author = await prisma.user.findUnique({
      where: { id: authorId },
      select: { username: true, name: true },
    });

    const result = await prisma.$transaction(async (tx) => {
      const comment = await tx.progressUpdateComment.create({
        data: {
          progressUpdateId,
          authorId,
          body,
        },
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

      if (update.legacyFeedItemId) {
        const legacyComment = await tx.feedComment.create({
          data: {
            feedItemId: update.legacyFeedItemId,
            authorId,
            body,
          },
        });

        await tx.progressUpdateComment.update({
          where: { id: comment.id },
          data: { legacyFeedCommentId: legacyComment.id },
        });
      }

      return comment;
    });

    if (update.actorId !== authorId) {
      await NotificationRepository.create({
        userId: update.actorId,
        type: "COMMENT_RECEIVED",
        title: "New comment",
        message: `@${author?.username || author?.name || "Someone"} commented on your progress`,
        metadata: {
          progressUpdateId,
          commentId: result.id,
          actorId: authorId,
          actorUsername: author?.username,
          commentPreview: body.substring(0, 100),
        },
      });
    }

    return result;
  }

  /**
   * Toggle a reaction on a progress update (double-writes to legacy FeedReaction)
   */
  static async toggleReaction(
    progressUpdateId: string,
    userId: string,
    type: ProgressUpdateReactionType = ProgressUpdateReactionType.CONGRATS,
  ): Promise<{ added: boolean; reactionCount: number }> {
    const update = await this.verifyProgressUpdateAccess(progressUpdateId, userId);

    const existingReaction = await ProgressUpdateRepository.findReaction(
      progressUpdateId,
      userId,
      type,
    );

    if (existingReaction) {
      await prisma.$transaction(async (tx) => {
        if (existingReaction.legacyFeedReactionId) {
          await tx.feedReaction
            .delete({
              where: { id: existingReaction.legacyFeedReactionId },
            })
            .catch(() => {});
        }

        await tx.progressUpdateReaction.delete({
          where: { id: existingReaction.id },
        });
      });

      if (update.actorId !== userId) {
        await NotificationRepository.deleteByMetadata(update.actorId, "REACTION_RECEIVED", {
          progressUpdateId,
        });
      }

      const count = await prisma.progressUpdateReaction.count({
        where: { progressUpdateId },
      });

      return { added: false, reactionCount: count };
    } else {
      const reactor = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true, name: true },
      });

      await prisma.$transaction(async (tx) => {
        const reaction = await tx.progressUpdateReaction.create({
          data: {
            progressUpdateId,
            userId,
            type,
          },
        });

        if (update.legacyFeedItemId) {
          const legacyReaction = await tx.feedReaction.create({
            data: {
              feedItemId: update.legacyFeedItemId,
              userId,
              type: "CONGRATS",
            },
          });

          await tx.progressUpdateReaction.update({
            where: { id: reaction.id },
            data: { legacyFeedReactionId: legacyReaction.id },
          });
        }
      });

      if (update.actorId !== userId) {
        await NotificationRepository.create({
          userId: update.actorId,
          type: "REACTION_RECEIVED",
          title: "Someone cheered you on!",
          message: `@${reactor?.username || reactor?.name || "Someone"} sent congrats on your progress`,
          metadata: {
            progressUpdateId,
            actorId: userId,
            actorUsername: reactor?.username,
          },
        });
      }

      const count = await prisma.progressUpdateReaction.count({
        where: { progressUpdateId },
      });

      return { added: true, reactionCount: count };
    }
  }

  /**
   * Get progress updates for a cell
   */
  static async getProgressUpdatesForCell(
    cellId: string,
    viewerId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<ProgressUpdateOutput[]> {
    const updates = await ProgressUpdateRepository.findByCellId(cellId, viewerId, options);
    return updates.map((u) => this.formatProgressUpdate(u, viewerId));
  }

  /**
   * Get progress updates for the feed
   */
  static async getProgressUpdatesForFeed(
    viewerId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<ProgressUpdateOutput[]> {
    const updates = await ProgressUpdateRepository.findForFeed(viewerId, options);
    return updates.map((u) => this.formatProgressUpdate(u, viewerId));
  }

  /**
   * Get all comments for a progress update (enforcing visibility & non-deleted status)
   */
  static async getComments(
    progressUpdateId: string,
    viewerId?: string,
  ): Promise<CommentWithAuthor[]> {
    if (viewerId) {
      await this.verifyProgressUpdateAccess(progressUpdateId, viewerId);
    } else {
      const update = await ProgressUpdateRepository.findById(progressUpdateId);
      if (!update) {
        throw new FeedNotFoundError("Progress update not found");
      }
      if (update.visibility !== ProgressUpdateVisibility.EVERYONE) {
        throw new FeedForbiddenError("Not authorized to access this progress update");
      }
    }

    return ProgressUpdateRepository.getComments(progressUpdateId);
  }

  private static formatProgressUpdate(
    update: ProgressUpdateWithDetails,
    viewerId: string,
  ): ProgressUpdateOutput {
    const viewerHasCongratulated = update.reactions.some((r) => r.userId === viewerId);

    return {
      id: update.id,
      cellId: update.cellId,
      actorId: update.actorId,
      caption: update.caption,
      type: update.type,
      visibility: update.visibility,
      summary: update.summary,
      cellLabel: update.cellLabel,
      cardId: update.cardId,
      createdAt: update.createdAt.toISOString(),
      updatedAt: update.updatedAt.toISOString(),
      actor: update.actor,
      photos: update.photos,
      comments: update.comments.map((c) => ({
        id: c.id,
        progressUpdateId: c.progressUpdateId,
        authorId: c.authorId,
        body: c.body,
        createdAt: c.createdAt.toISOString(),
        author: c.author,
      })),
      viewerHasCongratulated,
      commentCount: update._count.comments,
      congratsCount: update._count.reactions,
    };
  }
}
