import { ProgressUpdateVisibility } from "@prisma/client";
import { BingoRepository } from "../repositories/bingo.repository";
import { FeedRepository, FeedItemRecord } from "../repositories/feed.repository";
import { FeedMutationRepository } from "../repositories/feed-mutation.repository";
import { ProgressUpdateRepository } from "../repositories/progress-update.repository";
import type { UpdateFeedEntryInput } from "../validations/feed";

export class FeedNotFoundError extends Error {
  readonly status = 404;
  constructor(message = "Feed update not found") {
    super(message);
    this.name = "FeedNotFoundError";
  }
}

export class FeedForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Not authorized to modify this feed update") {
    super(message);
    this.name = "FeedForbiddenError";
  }
}

export class FeedBadRequestError extends Error {
  readonly status = 400;
  constructor(message = "Invalid update action") {
    super(message);
    this.name = "FeedBadRequestError";
  }
}

export interface FeedMutationServiceDeps {
  feedRepo?: Pick<typeof FeedRepository, "findActiveFeedItemById">;
  progressUpdateRepo?: Pick<
    typeof ProgressUpdateRepository,
    "findById" | "findByIdIncludingDeleted" | "findByLegacyFeedItemId"
  >;
  bingoRepo?: Pick<typeof BingoRepository, "findCellByIdWithCard">;
  mutationRepo?: typeof FeedMutationRepository;
}

export type TargetTypeHint = "FEED_ITEM" | "PROGRESS_UPDATE";

function extractCellIdsFromMetadata(
  itemCellId: string | null,
  metadata: unknown,
): { cellIds: string[]; cellLabels: string[] } {
  const meta = (metadata ?? {}) as {
    cellId?: string;
    cellIds?: string[];
    cellLabel?: string;
    cellLabels?: string[];
  };

  const cellIds = Array.isArray(meta.cellIds)
    ? meta.cellIds.filter((id): id is string => typeof id === "string" && id.length > 0)
    : meta.cellId
      ? [meta.cellId]
      : itemCellId
        ? [itemCellId]
        : [];

  const cellLabels = Array.isArray(meta.cellLabels)
    ? meta.cellLabels.filter((l): l is string => typeof l === "string")
    : meta.cellLabel
      ? [meta.cellLabel]
      : [];

  return { cellIds, cellLabels };
}

export class FeedMutationService {
  /**
   * Resolve whether `entryId` refers to a ProgressUpdate or a FeedItem.
   */
  private static async resolveTarget(
    entryId: string,
    targetHint: TargetTypeHint | undefined,
    deps: FeedMutationServiceDeps,
  ) {
    const progressUpdateRepo = deps.progressUpdateRepo ?? ProgressUpdateRepository;
    const feedRepo = deps.feedRepo ?? FeedRepository;

    if (targetHint === "PROGRESS_UPDATE") {
      const update = await progressUpdateRepo.findByIdIncludingDeleted(entryId);
      if (!update || update.deletedAt !== null) {
        throw new FeedNotFoundError("Progress update not found");
      }
      return { kind: "PROGRESS_UPDATE" as const, update };
    }

    if (targetHint === "FEED_ITEM") {
      const feedItem = await feedRepo.findActiveFeedItemById(entryId);
      if (!feedItem) {
        throw new FeedNotFoundError("Feed item not found");
      }
      const linkedProgressUpdate = await progressUpdateRepo.findByLegacyFeedItemId(feedItem.id);
      return { kind: "FEED_ITEM" as const, feedItem, linkedProgressUpdate };
    }

    // Auto-detect when targetHint isn't passed
    const update = await progressUpdateRepo.findByIdIncludingDeleted(entryId);
    if (update) {
      if (update.deletedAt !== null) {
        throw new FeedNotFoundError("Progress update not found");
      }
      return { kind: "PROGRESS_UPDATE" as const, update };
    }

    const feedItem = await feedRepo.findActiveFeedItemById(entryId);
    if (feedItem) {
      const linkedProgressUpdate = await progressUpdateRepo.findByLegacyFeedItemId(feedItem.id);
      return { kind: "FEED_ITEM" as const, feedItem, linkedProgressUpdate };
    }

    throw new FeedNotFoundError("Feed update not found");
  }

  /**
   * Apply an owner-only edit (`mark_done`, `visibility_change`, or `edit`) with audit logging.
   */
  static async updateFeedEntry(params: {
    entryId: string;
    userId: string;
    targetType?: TargetTypeHint;
    input: UpdateFeedEntryInput;
    deps?: FeedMutationServiceDeps;
  }) {
    const deps = params.deps ?? {};
    const bingoRepo = deps.bingoRepo ?? BingoRepository;
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const mutationRepo = deps.mutationRepo ?? FeedMutationRepository;

    const target = await this.resolveTarget(params.entryId, params.targetType, deps);

    if (target.kind === "PROGRESS_UPDATE") {
      const { update } = target;
      if (update.actorId !== params.userId) {
        throw new FeedForbiddenError("Not authorized to edit this progress update");
      }

      const legacyFeedItem: FeedItemRecord | null = update.legacyFeedItemId
        ? await feedRepo.findActiveFeedItemById(update.legacyFeedItemId)
        : null;

      switch (params.input.action) {
        case "mark_done": {
          if (params.input.cellId && params.input.cellId !== update.cellId) {
            throw new FeedBadRequestError("Cell does not match this progress update");
          }
          const cell = await bingoRepo.findCellByIdWithCard(update.cellId);
          if (!cell) {
            throw new FeedNotFoundError("Goal cell not found");
          }
          if (cell.card.userId !== params.userId) {
            throw new FeedForbiddenError("Not authorized to complete this goal");
          }
          if (cell.index === 12) {
            throw new FeedBadRequestError("Cannot modify the free space");
          }

          const cellLabel = cell.label.trim() || update.cellLabel || "untitled goal";
          const completedAt = cell.completedAt ?? new Date();
          const newSummary = `marked '${cellLabel}' as done`;

          const updated = await mutationRepo.markProgressUpdateDone({
            actorId: params.userId,
            progressUpdateId: update.id,
            legacyFeedItemId: legacyFeedItem?.id ?? null,
            cellId: cell.id,
            shouldCompleteCell: !cell.completedAt,
            completedAt,
            completionNote: params.input.completionNote,
            newSummary,
            existingLegacyMetadata:
              (legacyFeedItem?.metadata as Record<string, unknown> | null) ?? null,
            audit: {
              before: {
                type: update.type,
                summary: update.summary,
                cellCompletedAt: cell.completedAt ? cell.completedAt.toISOString() : null,
                completionNote: cell.completionNote ?? null,
              },
              after: {
                type: "COMPLETED",
                summary: newSummary,
                cellCompletedAt: completedAt.toISOString(),
                completionNote:
                  params.input.completionNote !== undefined
                    ? params.input.completionNote
                    : (cell.completionNote ?? null),
              },
            },
          });

          return {
            targetType: "PROGRESS_UPDATE" as const,
            id: updated.id,
            type: updated.type,
            summary: updated.summary,
            cellCompletedAt: updated.cellCompletedAt.toISOString(),
          };
        }

        case "visibility_change": {
          const nextVisibility: ProgressUpdateVisibility =
            params.input.visibility ??
            (params.input.isPublic
              ? ProgressUpdateVisibility.EVERYONE
              : ProgressUpdateVisibility.PRIVATE);
          const nextIsPublic = nextVisibility === ProgressUpdateVisibility.EVERYONE;

          const updated = await mutationRepo.updateProgressUpdateVisibility({
            actorId: params.userId,
            progressUpdateId: update.id,
            legacyFeedItemId: legacyFeedItem?.id ?? null,
            cellId: update.cellId,
            visibility: nextVisibility,
            isPublic: nextIsPublic,
            audit: {
              before: {
                visibility: update.visibility,
                isPublic: update.visibility === ProgressUpdateVisibility.EVERYONE,
              },
              after: {
                visibility: nextVisibility,
                isPublic: nextIsPublic,
              },
            },
          });

          return {
            targetType: "PROGRESS_UPDATE" as const,
            id: update.id,
            visibility: updated.visibility,
            isPublic: updated.isPublic,
          };
        }

        case "edit": {
          const nextCaption =
            params.input.caption === undefined
              ? undefined
              : params.input.caption === null
                ? null
                : params.input.caption.trim() || null;
          const nextSummary = params.input.summary?.trim();

          const updated = await mutationRepo.editProgressUpdate({
            actorId: params.userId,
            progressUpdateId: update.id,
            legacyFeedItemId: legacyFeedItem?.id ?? null,
            cellId: update.cellId,
            caption: nextCaption,
            summary: nextSummary,
            audit: {
              before: {
                caption: update.caption ?? null,
                summary: update.summary,
              },
              after: {
                caption: nextCaption !== undefined ? nextCaption : (update.caption ?? null),
                summary: nextSummary !== undefined ? nextSummary : update.summary,
              },
            },
          });

          return {
            targetType: "PROGRESS_UPDATE" as const,
            id: update.id,
            caption: updated.caption,
            summary: updated.summary,
          };
        }
      }
    }

    // FEED_ITEM path
    const { feedItem, linkedProgressUpdate } = target;
    if (feedItem.actorId !== params.userId) {
      throw new FeedForbiddenError("Not authorized to edit this feed item");
    }

    switch (params.input.action) {
      case "mark_done": {
        const { cellIds } = extractCellIdsFromMetadata(feedItem.cellId, feedItem.metadata);
        const targetCellId = params.input.cellId ?? (cellIds.length === 1 ? cellIds[0] : null);

        if (!targetCellId) {
          throw new FeedBadRequestError("Select a specific goal to mark as done");
        }
        if (cellIds.length > 0 && !cellIds.includes(targetCellId)) {
          throw new FeedBadRequestError("Goal does not belong to this feed item");
        }

        const cell = await bingoRepo.findCellByIdWithCard(targetCellId);
        if (!cell) {
          throw new FeedNotFoundError("Goal cell not found");
        }
        if (cell.card.userId !== params.userId) {
          throw new FeedForbiddenError("Not authorized to complete this goal");
        }
        if (cell.index === 12) {
          throw new FeedBadRequestError("Cannot modify the free space");
        }
        if (!cell.label.trim()) {
          throw new FeedBadRequestError("Cannot mark an empty goal as done");
        }

        const completedAt = cell.completedAt ?? new Date();
        const isMultiGoalBundle = cellIds.length > 1;

        const updated = await mutationRepo.markFeedItemDone({
          actorId: params.userId,
          feedItemId: feedItem.id,
          cardId: feedItem.cardId,
          cellId: cell.id,
          cellLabel: cell.label,
          shouldCompleteCell: !cell.completedAt,
          completedAt,
          completionNote: params.input.completionNote,
          isMultiGoalBundle,
          isPublic: feedItem.isPublic,
          existingMetadata: (feedItem.metadata as Record<string, unknown> | null) ?? null,
          audit: {
            before: {
              type: feedItem.type,
              summary: feedItem.summary,
              cellCompletedAt: cell.completedAt ? cell.completedAt.toISOString() : null,
              completionNote: cell.completionNote ?? null,
            },
            after: {
              type: isMultiGoalBundle ? feedItem.type : "COMPLETED",
              summary: isMultiGoalBundle ? feedItem.summary : `marked '${cell.label}' as done`,
              cellCompletedAt: completedAt.toISOString(),
              completionNote:
                params.input.completionNote !== undefined
                  ? params.input.completionNote
                  : (cell.completionNote ?? null),
            },
          },
        });

        return {
          targetType: "FEED_ITEM" as const,
          id: updated.id,
          type: updated.type,
          summary: updated.summary,
          cellCompletedAt: updated.cellCompletedAt.toISOString(),
          createdCompletionFeedItemId: updated.createdCompletionFeedItemId,
        };
      }

      case "visibility_change": {
        const nextIsPublic =
          params.input.isPublic !== undefined
            ? params.input.isPublic
            : params.input.visibility !== "PRIVATE";

        const linkedProgressVisibility = linkedProgressUpdate
          ? (params.input.visibility ??
            (nextIsPublic ? ProgressUpdateVisibility.EVERYONE : ProgressUpdateVisibility.PRIVATE))
          : undefined;

        const updated = await mutationRepo.updateFeedItemVisibility({
          actorId: params.userId,
          feedItemId: feedItem.id,
          linkedProgressUpdateId: linkedProgressUpdate?.id ?? null,
          linkedProgressVisibility,
          cellId: feedItem.cellId,
          isPublic: nextIsPublic,
          audit: {
            before: {
              isPublic: feedItem.isPublic,
              ...(linkedProgressUpdate && { visibility: linkedProgressUpdate.visibility }),
            },
            after: {
              isPublic: nextIsPublic,
              ...(linkedProgressVisibility && { visibility: linkedProgressVisibility }),
            },
          },
        });

        return {
          targetType: "FEED_ITEM" as const,
          id: feedItem.id,
          isPublic: updated.isPublic,
          ...(updated.visibility && { visibility: updated.visibility }),
        };
      }

      case "edit": {
        const nextSummary = params.input.summary?.trim();
        const nextCaption =
          params.input.caption === undefined
            ? undefined
            : params.input.caption === null
              ? null
              : params.input.caption.trim() || null;

        const existingMetadata = (feedItem.metadata as Record<string, unknown> | null) ?? {};
        const nextMetadata =
          nextCaption !== undefined ? { ...existingMetadata, caption: nextCaption } : undefined;

        const updated = await mutationRepo.editFeedItem({
          actorId: params.userId,
          feedItemId: feedItem.id,
          linkedProgressUpdateId: linkedProgressUpdate?.id ?? null,
          cellId: feedItem.cellId,
          summary: nextSummary,
          metadata: nextMetadata,
          audit: {
            before: {
              summary: feedItem.summary,
              caption: (existingMetadata.caption as string | null | undefined) ?? null,
            },
            after: {
              summary: nextSummary ?? feedItem.summary,
              caption:
                nextCaption !== undefined
                  ? nextCaption
                  : ((existingMetadata.caption as string | null | undefined) ?? null),
            },
          },
        });

        return {
          targetType: "FEED_ITEM" as const,
          id: feedItem.id,
          summary: updated.summary,
          ...(nextCaption !== undefined && { caption: nextCaption }),
        };
      }
    }
  }

  /**
   * Toggle legacy `isPublic` on a FeedItem (or linked ProgressUpdate) with audit log.
   */
  static async toggleFeedItemPrivacy(params: {
    feedItemId: string;
    userId: string;
    deps?: FeedMutationServiceDeps;
  }) {
    const deps = params.deps ?? {};
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const feedItem = await feedRepo.findActiveFeedItemById(params.feedItemId);
    if (!feedItem) {
      throw new FeedNotFoundError("Feed item not found");
    }
    if (feedItem.actorId !== params.userId) {
      throw new FeedForbiddenError("Not authorized");
    }

    const result = await this.updateFeedEntry({
      entryId: params.feedItemId,
      userId: params.userId,
      targetType: "FEED_ITEM",
      input: {
        action: "visibility_change",
        isPublic: !feedItem.isPublic,
      },
      deps,
    });

    return { isPublic: Boolean(result.isPublic) };
  }

  /**
   * Soft-delete a feed item or progress update (owner only) and record audit log.
   */
  static async deleteFeedEntry(params: {
    entryId: string;
    userId: string;
    targetType?: TargetTypeHint;
    deps?: FeedMutationServiceDeps;
  }): Promise<{ deleted: true; targetType: TargetTypeHint; id: string }> {
    const deps = params.deps ?? {};
    const mutationRepo = deps.mutationRepo ?? FeedMutationRepository;
    const progressUpdateRepo = deps.progressUpdateRepo ?? ProgressUpdateRepository;

    const target = await this.resolveTarget(params.entryId, params.targetType, deps);
    const deletedAt = new Date();

    if (target.kind === "PROGRESS_UPDATE") {
      const { update } = target;
      if (update.actorId !== params.userId) {
        throw new FeedForbiddenError("Not authorized to delete this progress update");
      }

      const legacyImageIds = update.photos
        .map((p) => p.legacyCellImageId)
        .filter((id): id is string => typeof id === "string" && id.length > 0);

      await mutationRepo.softDeleteProgressUpdate({
        actorId: params.userId,
        progressUpdateId: update.id,
        legacyFeedItemId: update.legacyFeedItemId,
        cellId: update.cellId,
        legacyImageIds,
        deletedAt,
        audit: {
          before: {
            type: update.type,
            visibility: update.visibility,
            summary: update.summary,
            caption: update.caption ?? null,
            cellId: update.cellId,
            deletedAt: null,
          },
          after: {
            deletedAt: deletedAt.toISOString(),
          },
        },
      });

      return { deleted: true, targetType: "PROGRESS_UPDATE", id: update.id };
    }

    const { feedItem, linkedProgressUpdate } = target;
    if (feedItem.actorId !== params.userId) {
      throw new FeedForbiddenError("Not authorized to delete this feed item");
    }

    let linkedLegacyImageIds: string[] = [];
    if (linkedProgressUpdate) {
      const fullLinked = await progressUpdateRepo.findByIdIncludingDeleted(linkedProgressUpdate.id);
      if (fullLinked) {
        linkedLegacyImageIds = fullLinked.photos
          .map((p) => p.legacyCellImageId)
          .filter((id): id is string => typeof id === "string" && id.length > 0);
      }
    }

    await mutationRepo.softDeleteFeedItem({
      actorId: params.userId,
      feedItemId: feedItem.id,
      linkedProgressUpdateId: linkedProgressUpdate?.id ?? null,
      linkedLegacyImageIds,
      cellId: feedItem.cellId,
      deletedAt,
      audit: {
        before: {
          type: feedItem.type,
          isPublic: feedItem.isPublic,
          summary: feedItem.summary,
          cellId: feedItem.cellId,
          deletedAt: null,
        },
        after: {
          deletedAt: deletedAt.toISOString(),
        },
      },
    });

    return { deleted: true, targetType: "FEED_ITEM", id: feedItem.id };
  }
}
