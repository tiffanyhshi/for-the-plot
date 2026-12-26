import { prisma } from "../db";
import {
  ActivityEntityType,
  ActivityEventType,
  FeedAuditAction,
  FeedAuditTargetType,
  Prisma,
  ProgressUpdateType,
  ProgressUpdateVisibility,
} from "@prisma/client";
import { isMissingSchemaError, MigrationRequiredError } from "../db-resilience";
import { FeedAuditRepository } from "./feed-audit.repository";
import { NotificationRepository } from "./notification.repository";

export interface AuditSnapshot {
  before: Prisma.InputJsonValue;
  after: Prisma.InputJsonValue;
}

export class FeedMutationRepository {
  /**
   * Mark a progress update (and optionally its underlying BingoCell) as done,
   * syncing linked legacy FeedItem and writing FeedItemAuditLog atomically.
   */
  static async markProgressUpdateDone(params: {
    actorId: string;
    progressUpdateId: string;
    legacyFeedItemId: string | null;
    cellId: string;
    shouldCompleteCell: boolean;
    completedAt: Date;
    completionNote?: string | null;
    newSummary: string;
    existingLegacyMetadata: Record<string, unknown> | null;
    audit: AuditSnapshot;
  }): Promise<{
    id: string;
    type: ProgressUpdateType;
    summary: string;
    cellCompletedAt: Date;
  }> {
    try {
      return await prisma.$transaction(async (tx) => {
        if (params.shouldCompleteCell || params.completionNote !== undefined) {
          await tx.bingoCell.update({
            where: { id: params.cellId },
            data: {
              ...(params.shouldCompleteCell && { completedAt: params.completedAt }),
              ...(params.completionNote !== undefined && {
                completionNote: params.completionNote,
              }),
            },
          });
        }

        const updated = await tx.progressUpdate.update({
          where: { id: params.progressUpdateId },
          data: {
            type: ProgressUpdateType.COMPLETED,
            summary: params.newSummary,
          },
          select: {
            id: true,
            type: true,
            summary: true,
          },
        });

        if (params.legacyFeedItemId) {
          await tx.feedItem
            .update({
              where: { id: params.legacyFeedItemId },
              data: {
                type: ActivityEventType.COMPLETED,
                summary: params.newSummary,
                metadata: {
                  ...(params.existingLegacyMetadata ?? {}),
                  completedAt: params.completedAt.toISOString(),
                },
              },
              select: { id: true },
            })
            .catch(() => {});
        }

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.PROGRESS_UPDATE,
            targetId: params.progressUpdateId,
            progressUpdateId: params.progressUpdateId,
            feedItemId: params.legacyFeedItemId,
            cellId: params.cellId,
            action: FeedAuditAction.MARK_DONE,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );

        return {
          ...updated,
          cellCompletedAt: params.completedAt,
        };
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Mark a standalone FeedItem's underlying BingoCell as done,
   * updating the feed entry (or creating a completion entry for multi-goal bundles),
   * and writing FeedItemAuditLog atomically.
   */
  static async markFeedItemDone(params: {
    actorId: string;
    feedItemId: string;
    cardId: string | null;
    cellId: string;
    cellLabel: string;
    shouldCompleteCell: boolean;
    completedAt: Date;
    completionNote?: string | null;
    isMultiGoalBundle: boolean;
    isPublic: boolean;
    existingMetadata: Record<string, unknown> | null;
    audit: AuditSnapshot;
  }): Promise<{
    id: string;
    type: ActivityEventType;
    summary: string;
    cellCompletedAt: Date;
    createdCompletionFeedItemId: string | null;
  }> {
    try {
      return await prisma.$transaction(async (tx) => {
        if (params.shouldCompleteCell || params.completionNote !== undefined) {
          await tx.bingoCell.update({
            where: { id: params.cellId },
            data: {
              ...(params.shouldCompleteCell && { completedAt: params.completedAt }),
              ...(params.completionNote !== undefined && {
                completionNote: params.completionNote,
              }),
            },
          });
        }

        const completionSummary = `marked '${params.cellLabel}' as done`;
        let createdCompletionFeedItemId: string | null = null;
        let resultingType: ActivityEventType = ActivityEventType.COMPLETED;
        let resultingSummary = completionSummary;

        if (params.isMultiGoalBundle) {
          const existingCompleted = Array.isArray(params.existingMetadata?.completedCellIds)
            ? (params.existingMetadata?.completedCellIds as string[])
            : [];
          const nextCompleted = Array.from(new Set([...existingCompleted, params.cellId]));

          const updatedBundle = await tx.feedItem.update({
            where: { id: params.feedItemId },
            data: {
              metadata: {
                ...(params.existingMetadata ?? {}),
                completedCellIds: nextCompleted,
              },
            },
            select: {
              id: true,
              type: true,
              summary: true,
            },
          });
          resultingType = updatedBundle.type;
          resultingSummary = updatedBundle.summary;

          const created = await tx.feedItem.create({
            data: {
              actorId: params.actorId,
              entityType: ActivityEntityType.CELL,
              entityId: params.cellId,
              cardId: params.cardId,
              cellId: params.cellId,
              type: ActivityEventType.COMPLETED,
              summary: completionSummary,
              metadata: {
                cellId: params.cellId,
                cellLabel: params.cellLabel,
                completedAt: params.completedAt.toISOString(),
                fromFeedItemId: params.feedItemId,
              },
              isPublic: params.isPublic,
              windowStart: params.completedAt,
              windowEnd: params.completedAt,
            },
            select: { id: true },
          });
          createdCompletionFeedItemId = created.id;
        } else {
          const updated = await tx.feedItem.update({
            where: { id: params.feedItemId },
            data: {
              type: ActivityEventType.COMPLETED,
              summary: completionSummary,
              cellId: params.cellId,
              metadata: {
                ...(params.existingMetadata ?? {}),
                cellId: params.cellId,
                cellLabel: params.cellLabel,
                completedAt: params.completedAt.toISOString(),
              },
            },
            select: {
              id: true,
              type: true,
              summary: true,
            },
          });
          resultingType = updated.type;
          resultingSummary = updated.summary;
        }

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.FEED_ITEM,
            targetId: params.feedItemId,
            feedItemId: params.feedItemId,
            cellId: params.cellId,
            action: FeedAuditAction.MARK_DONE,
            before: params.audit.before,
            after: {
              ...(params.audit.after as Record<string, unknown>),
              ...(createdCompletionFeedItemId && { createdCompletionFeedItemId }),
            },
          },
          tx,
        );

        return {
          id: params.feedItemId,
          type: resultingType,
          summary: resultingSummary,
          cellCompletedAt: params.completedAt,
          createdCompletionFeedItemId,
        };
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Change visibility of a ProgressUpdate (and linked FeedItem) with audit log.
   */
  static async updateProgressUpdateVisibility(params: {
    actorId: string;
    progressUpdateId: string;
    legacyFeedItemId: string | null;
    cellId: string;
    visibility: ProgressUpdateVisibility;
    isPublic: boolean;
    audit: AuditSnapshot;
  }): Promise<{ visibility: ProgressUpdateVisibility; isPublic: boolean }> {
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.progressUpdate.update({
          where: { id: params.progressUpdateId },
          data: { visibility: params.visibility },
          select: { id: true },
        });

        if (params.legacyFeedItemId) {
          await tx.feedItem
            .update({
              where: { id: params.legacyFeedItemId },
              data: { isPublic: params.isPublic },
              select: { id: true },
            })
            .catch(() => {});
        }

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.PROGRESS_UPDATE,
            targetId: params.progressUpdateId,
            progressUpdateId: params.progressUpdateId,
            feedItemId: params.legacyFeedItemId,
            cellId: params.cellId,
            action: FeedAuditAction.VISIBILITY_CHANGE,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );

        return {
          visibility: params.visibility,
          isPublic: params.isPublic,
        };
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Change visibility of a FeedItem (and linked ProgressUpdate if any) with audit log.
   */
  static async updateFeedItemVisibility(params: {
    actorId: string;
    feedItemId: string;
    linkedProgressUpdateId: string | null;
    linkedProgressVisibility?: ProgressUpdateVisibility;
    cellId: string | null;
    isPublic: boolean;
    audit: AuditSnapshot;
  }): Promise<{ isPublic: boolean; visibility?: ProgressUpdateVisibility }> {
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.feedItem.update({
          where: { id: params.feedItemId },
          data: { isPublic: params.isPublic },
          select: { id: true },
        });

        if (params.linkedProgressUpdateId && params.linkedProgressVisibility) {
          await tx.progressUpdate
            .update({
              where: { id: params.linkedProgressUpdateId },
              data: { visibility: params.linkedProgressVisibility },
              select: { id: true },
            })
            .catch(() => {});
        }

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.FEED_ITEM,
            targetId: params.feedItemId,
            feedItemId: params.feedItemId,
            progressUpdateId: params.linkedProgressUpdateId,
            cellId: params.cellId,
            action: FeedAuditAction.VISIBILITY_CHANGE,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );

        return {
          isPublic: params.isPublic,
          ...(params.linkedProgressVisibility && {
            visibility: params.linkedProgressVisibility,
          }),
        };
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Edit caption / summary on a ProgressUpdate with audit log.
   */
  static async editProgressUpdate(params: {
    actorId: string;
    progressUpdateId: string;
    legacyFeedItemId: string | null;
    cellId: string;
    caption?: string | null;
    summary?: string;
    audit: AuditSnapshot;
  }): Promise<{ caption: string | null; summary: string }> {
    try {
      return await prisma.$transaction(async (tx) => {
        const updated = await tx.progressUpdate.update({
          where: { id: params.progressUpdateId },
          data: {
            ...(params.caption !== undefined && { caption: params.caption }),
            ...(params.summary !== undefined && { summary: params.summary }),
          },
          select: {
            caption: true,
            summary: true,
          },
        });

        if (params.legacyFeedItemId && params.summary !== undefined) {
          await tx.feedItem
            .update({
              where: { id: params.legacyFeedItemId },
              data: { summary: params.summary },
              select: { id: true },
            })
            .catch(() => {});
        }

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.PROGRESS_UPDATE,
            targetId: params.progressUpdateId,
            progressUpdateId: params.progressUpdateId,
            feedItemId: params.legacyFeedItemId,
            cellId: params.cellId,
            action: FeedAuditAction.EDIT,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );

        return updated;
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Edit summary on a FeedItem with audit log.
   */
  static async editFeedItem(params: {
    actorId: string;
    feedItemId: string;
    linkedProgressUpdateId: string | null;
    cellId: string | null;
    summary?: string;
    metadata?: Prisma.InputJsonValue;
    audit: AuditSnapshot;
  }): Promise<{ summary: string }> {
    try {
      return await prisma.$transaction(async (tx) => {
        const updated = await tx.feedItem.update({
          where: { id: params.feedItemId },
          data: {
            ...(params.summary !== undefined && { summary: params.summary }),
            ...(params.metadata !== undefined && { metadata: params.metadata }),
          },
          select: {
            summary: true,
          },
        });

        if (params.linkedProgressUpdateId && params.summary !== undefined) {
          await tx.progressUpdate
            .update({
              where: { id: params.linkedProgressUpdateId },
              data: { summary: params.summary },
              select: { id: true },
            })
            .catch(() => {});
        }

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.FEED_ITEM,
            targetId: params.feedItemId,
            feedItemId: params.feedItemId,
            progressUpdateId: params.linkedProgressUpdateId,
            cellId: params.cellId,
            action: FeedAuditAction.EDIT,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );

        return updated;
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Soft-delete a ProgressUpdate (+ linked FeedItem & legacy cell images) and retain audit record.
   */
  static async softDeleteProgressUpdate(params: {
    actorId: string;
    progressUpdateId: string;
    legacyFeedItemId: string | null;
    cellId: string;
    legacyImageIds: string[];
    deletedAt: Date;
    audit: AuditSnapshot;
  }): Promise<void> {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.progressUpdate.update({
          where: { id: params.progressUpdateId },
          data: { deletedAt: params.deletedAt },
          select: { id: true },
        });

        if (params.legacyFeedItemId) {
          await tx.feedItem
            .update({
              where: { id: params.legacyFeedItemId },
              data: { deletedAt: params.deletedAt },
              select: { id: true },
            })
            .catch(() => {});
        }

        if (params.legacyImageIds.length > 0) {
          await tx.bingoCellImage.deleteMany({
            where: { id: { in: params.legacyImageIds } },
          });
        }

        await NotificationRepository.deleteByFeedTargetIds(
          {
            progressUpdateId: params.progressUpdateId,
            feedItemId: params.legacyFeedItemId,
          },
          tx,
        );

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.PROGRESS_UPDATE,
            targetId: params.progressUpdateId,
            progressUpdateId: params.progressUpdateId,
            feedItemId: params.legacyFeedItemId,
            cellId: params.cellId,
            action: FeedAuditAction.DELETE,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }

  /**
   * Soft-delete a FeedItem (+ linked ProgressUpdate if any) and retain audit record.
   */
  static async softDeleteFeedItem(params: {
    actorId: string;
    feedItemId: string;
    linkedProgressUpdateId: string | null;
    linkedLegacyImageIds: string[];
    cellId: string | null;
    deletedAt: Date;
    audit: AuditSnapshot;
  }): Promise<void> {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.feedItem.update({
          where: { id: params.feedItemId },
          data: { deletedAt: params.deletedAt },
          select: { id: true },
        });

        if (params.linkedProgressUpdateId) {
          await tx.progressUpdate
            .update({
              where: { id: params.linkedProgressUpdateId },
              data: { deletedAt: params.deletedAt },
              select: { id: true },
            })
            .catch(() => {});
        }

        if (params.linkedLegacyImageIds.length > 0) {
          await tx.bingoCellImage.deleteMany({
            where: { id: { in: params.linkedLegacyImageIds } },
          });
        }

        await NotificationRepository.deleteByFeedTargetIds(
          {
            feedItemId: params.feedItemId,
            progressUpdateId: params.linkedProgressUpdateId,
          },
          tx,
        );

        await FeedAuditRepository.create(
          {
            actorId: params.actorId,
            targetType: FeedAuditTargetType.FEED_ITEM,
            targetId: params.feedItemId,
            feedItemId: params.feedItemId,
            progressUpdateId: params.linkedProgressUpdateId,
            cellId: params.cellId,
            action: FeedAuditAction.DELETE,
            before: params.audit.before,
            after: params.audit.after,
          },
          tx,
        );
      });
    } catch (error) {
      if (isMissingSchemaError(error)) {
        throw new MigrationRequiredError();
      }
      throw error;
    }
  }
}
