import { prisma } from "../db";
import {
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

// ============================================
// Types
// ============================================

export interface CreateProgressUpdateParams {
  cellId: string;
  actorId: string;
  caption?: string | null;
  visibility?: ProgressUpdateVisibility;
  markAsComplete?: boolean; // If true, type=COMPLETED and summary shows completion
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
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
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
    createdAt: string; // ISO string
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

// ============================================
// Service
// ============================================

export class ProgressUpdateService {
  // ============================================
  // Create Progress Update (SVC-2)
  // ============================================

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

    // Get cell info for summary and cardId
    const cell = await BingoRepository.findCellByIdWithCard(cellId);
    if (!cell) {
      throw new Error("Cell not found");
    }

    const cellLabel = cell.label || "untitled goal";
    const cardId = cell.card.id;
    const photoCount = photos.length;

    // Determine type and summary based on whether this is a completion
    const type = markAsComplete ? ProgressUpdateType.COMPLETED : ProgressUpdateType.PHOTOS_ADDED;
    const summary = markAsComplete
      ? `marked '${cellLabel}' as done`
      : `added ${photoCount} ${photoCount === 1 ? "photo" : "photos"} to goal '${cellLabel}'`;

    // Use transaction for all writes
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create ProgressUpdate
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
      });

      // 6. Link ProgressUpdate to FeedItem
      await tx.progressUpdate.update({
        where: { id: progressUpdate.id },
        data: { legacyFeedItemId: feedItem.id },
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

    // Fetch the full progress update with details
    const fullUpdate = await ProgressUpdateRepository.findByIdWithDetails(result);
    if (!fullUpdate) {
      throw new Error("Failed to fetch created progress update");
    }

    return this.formatProgressUpdate(fullUpdate, actorId);
  }

  // ============================================
  // Delete Progress Update (SVC-3)
  // ============================================

  /**
   * Delete a progress update (also deletes legacy records)
   */
  static async deleteProgressUpdate(progressUpdateId: string, userId: string): Promise<void> {
    // Verify ownership
    const isOwner = await ProgressUpdateRepository.isOwner(progressUpdateId, userId);
    if (!isOwner) {
      throw new Error("Not authorized to delete this progress update");
    }

    // Get the progress update with legacy links
    const update = await prisma.progressUpdate.findUnique({
      where: { id: progressUpdateId },
      include: {
        photos: true,
      },
    });

    if (!update) {
      throw new Error("Progress update not found");
    }

    // Delete in transaction
    await prisma.$transaction(async (tx) => {
      // Delete legacy FeedItem (if linked)
      if (update.legacyFeedItemId) {
        await tx.feedItem
          .delete({
            where: { id: update.legacyFeedItemId },
          })
          .catch(() => {
            // Ignore if already deleted
          });
      }

      // Delete legacy BingoCellImages (if linked)
      const legacyImageIds = update.photos
        .map((p) => p.legacyCellImageId)
        .filter((id): id is string => id !== null);

      if (legacyImageIds.length > 0) {
        await tx.bingoCellImage.deleteMany({
          where: { id: { in: legacyImageIds } },
        });
      }

      // Delete the progress update (cascades to photos, comments, reactions)
      await tx.progressUpdate.delete({
        where: { id: progressUpdateId },
      });
    });
  }

  // ============================================
  // Add Comment (SVC-4)
  // ============================================

  /**
   * Add a comment to a progress update (double-writes to legacy FeedComment)
   */
  static async addComment(
    progressUpdateId: string,
    authorId: string,
    body: string,
  ): Promise<CommentWithAuthor> {
    // Get the progress update for legacy link and author info
    const update = await prisma.progressUpdate.findUnique({
      where: { id: progressUpdateId },
      select: { legacyFeedItemId: true, actorId: true },
    });

    if (!update) {
      throw new Error("Progress update not found");
    }

    // Get author info for notification
    const author = await prisma.user.findUnique({
      where: { id: authorId },
      select: { username: true, name: true },
    });

    // Use transaction for double-write
    const result = await prisma.$transaction(async (tx) => {
      // Create the progress update comment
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

      // DOUBLE-WRITE: Create legacy FeedComment (if linked)
      if (update.legacyFeedItemId) {
        const legacyComment = await tx.feedComment.create({
          data: {
            feedItemId: update.legacyFeedItemId,
            authorId,
            body,
          },
        });

        // Link the comments
        await tx.progressUpdateComment.update({
          where: { id: comment.id },
          data: { legacyFeedCommentId: legacyComment.id },
        });
      }

      return comment;
    });

    // Create notification for the progress update author (if not commenting on their own post)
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

  // ============================================
  // Toggle Reaction (SVC-5)
  // ============================================

  /**
   * Toggle a reaction on a progress update (double-writes to legacy FeedReaction)
   */
  static async toggleReaction(
    progressUpdateId: string,
    userId: string,
    type: ProgressUpdateReactionType = ProgressUpdateReactionType.CONGRATS,
  ): Promise<{ added: boolean; reactionCount: number }> {
    // Get the progress update for legacy link and actor
    const update = await prisma.progressUpdate.findUnique({
      where: { id: progressUpdateId },
      select: { legacyFeedItemId: true, actorId: true },
    });

    if (!update) {
      throw new Error("Progress update not found");
    }

    // Check if reaction exists
    const existingReaction = await ProgressUpdateRepository.findReaction(
      progressUpdateId,
      userId,
      type,
    );

    if (existingReaction) {
      // Remove reaction
      await prisma.$transaction(async (tx) => {
        // Delete legacy reaction if linked
        if (existingReaction.legacyFeedReactionId) {
          await tx.feedReaction
            .delete({
              where: { id: existingReaction.legacyFeedReactionId },
            })
            .catch(() => {
              // Ignore if already deleted
            });
        }

        await tx.progressUpdateReaction.delete({
          where: { id: existingReaction.id },
        });
      });

      // Delete the notification if it exists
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
      // Get user info for notification
      const reactor = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true, name: true },
      });

      // Add reaction
      await prisma.$transaction(async (tx) => {
        const reaction = await tx.progressUpdateReaction.create({
          data: {
            progressUpdateId,
            userId,
            type,
          },
        });

        // DOUBLE-WRITE: Create legacy FeedReaction (if linked)
        if (update.legacyFeedItemId) {
          const legacyReaction = await tx.feedReaction.create({
            data: {
              feedItemId: update.legacyFeedItemId,
              userId,
              type: "CONGRATS", // Map to legacy type
            },
          });

          await tx.progressUpdateReaction.update({
            where: { id: reaction.id },
            data: { legacyFeedReactionId: legacyReaction.id },
          });
        }
      });

      // Create notification for the progress update author (if not reacting to their own post)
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

  // ============================================
  // Query Methods
  // ============================================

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
   * Get all comments for a progress update
   */
  static async getComments(progressUpdateId: string): Promise<CommentWithAuthor[]> {
    return ProgressUpdateRepository.getComments(progressUpdateId);
  }

  // ============================================
  // Helpers
  // ============================================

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
