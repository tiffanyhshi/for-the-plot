import { ActivityEntityType, ActivityEventType } from "@prisma/client";
import { FeedRepository } from "../repositories/feed.repository";

const AGGREGATION_WINDOW_MINUTES = 10; // 10 minutes

interface EmitGoalEventParams {
  actorId: string;
  cardId: string;
  cellId: string;
  cellLabel: string;
}

interface EmitPhotosEventParams {
  actorId: string;
  cardId: string;
  cellId: string;
  cellLabel: string;
  photoCount: number;
  imageUrls: string[];
}

interface EmitCompletedEventParams {
  actorId: string;
  cardId: string;
  cellId: string;
  cellLabel: string;
}

export class ActivityService {
  /**
   * Emit a GOAL_ADDED event
   * Aggregates with other GOAL_ADDED events on the same card within 10 minutes
   */
  static async emitGoalAddedEvent(params: EmitGoalEventParams): Promise<void> {
    const { actorId, cardId, cellId, cellLabel } = params;

    await FeedRepository.createActivityEvent({
      actorId,
      entityType: ActivityEntityType.CARD,
      entityId: cardId,
      cardId,
      cellId,
      type: ActivityEventType.GOAL_ADDED,
      metadata: {
        count: 1,
        cellId,
        cellLabel,
      },
    });

    const windowStart = new Date(Date.now() - AGGREGATION_WINDOW_MINUTES * 60 * 1000);
    const existingItem = await FeedRepository.findAggregatableFeedItem({
      actorId,
      entityType: ActivityEntityType.CARD,
      entityId: cardId,
      type: ActivityEventType.GOAL_ADDED,
      windowStart,
    });

    if (existingItem) {
      const metadata = (existingItem.metadata as {
        count: number;
        cellLabel?: string;
        cellLabels?: string[];
        cellId?: string;
        cellIds?: string[];
      }) || { count: 0 };
      const newCount = (metadata.count || 0) + 1;

      let existingLabels: string[] = [];
      if (metadata.cellLabels && Array.isArray(metadata.cellLabels)) {
        existingLabels = metadata.cellLabels;
      } else if (metadata.cellLabel) {
        existingLabels = [metadata.cellLabel];
      }
      const cellLabels = [...existingLabels, cellLabel];

      let existingIds: string[] = [];
      if (metadata.cellIds && Array.isArray(metadata.cellIds)) {
        existingIds = metadata.cellIds;
      } else if (metadata.cellId) {
        existingIds = [metadata.cellId];
      }
      const cellIds = [...existingIds, cellId];

      await FeedRepository.updateFeedItemAggregation(existingItem.id, {
        summary: `added ${newCount} ${newCount === 1 ? "goal" : "goals"}`,
        metadata: { count: newCount, cellLabels, cellIds },
        windowEnd: new Date(),
      });
    } else {
      const now = new Date();
      await FeedRepository.createFeedItem({
        actorId,
        entityType: ActivityEntityType.CARD,
        entityId: cardId,
        cardId,
        cellId,
        type: ActivityEventType.GOAL_ADDED,
        summary: "added 1 goal",
        metadata: { count: 1, cellLabel, cellLabels: [cellLabel], cellIds: [cellId] },
        windowStart: now,
        windowEnd: now,
      });
    }
  }

  /**
   * Emit a GOAL_EDITED event
   * Aggregates with other GOAL_EDITED events on the same card within 10 minutes
   */
  static async emitGoalEditedEvent(params: EmitGoalEventParams): Promise<void> {
    const { actorId, cardId, cellId, cellLabel } = params;

    await FeedRepository.createActivityEvent({
      actorId,
      entityType: ActivityEntityType.CARD,
      entityId: cardId,
      cardId,
      cellId,
      type: ActivityEventType.GOAL_EDITED,
      metadata: {
        count: 1,
        cellId,
        cellLabel,
      },
    });

    const windowStart = new Date(Date.now() - AGGREGATION_WINDOW_MINUTES * 60 * 1000);
    const existingItem = await FeedRepository.findAggregatableFeedItem({
      actorId,
      entityType: ActivityEntityType.CARD,
      entityId: cardId,
      type: ActivityEventType.GOAL_EDITED,
      windowStart,
    });

    if (existingItem) {
      const metadata = (existingItem.metadata as {
        count: number;
        cellLabel?: string;
        cellLabels?: string[];
        cellId?: string;
        cellIds?: string[];
      }) || { count: 0 };
      const newCount = (metadata.count || 0) + 1;

      let existingLabels: string[] = [];
      if (metadata.cellLabels && Array.isArray(metadata.cellLabels)) {
        existingLabels = metadata.cellLabels;
      } else if (metadata.cellLabel) {
        existingLabels = [metadata.cellLabel];
      }
      const cellLabels = [...existingLabels, cellLabel];

      let existingIds: string[] = [];
      if (metadata.cellIds && Array.isArray(metadata.cellIds)) {
        existingIds = metadata.cellIds;
      } else if (metadata.cellId) {
        existingIds = [metadata.cellId];
      }
      const cellIds = [...existingIds, cellId];

      await FeedRepository.updateFeedItemAggregation(existingItem.id, {
        summary: `edited ${newCount} ${newCount === 1 ? "goal" : "goals"}`,
        metadata: { count: newCount, cellLabels, cellIds },
        windowEnd: new Date(),
      });
    } else {
      const now = new Date();
      await FeedRepository.createFeedItem({
        actorId,
        entityType: ActivityEntityType.CARD,
        entityId: cardId,
        cardId,
        cellId,
        type: ActivityEventType.GOAL_EDITED,
        summary: "edited 1 goal",
        metadata: { count: 1, cellLabel, cellLabels: [cellLabel], cellIds: [cellId] },
        windowStart: now,
        windowEnd: now,
      });
    }
  }

  /**
   * Emit a PHOTOS_ADDED event
   * Aggregates with other photo events on the same cell within 10 minutes
   */
  static async emitPhotosEvent(params: EmitPhotosEventParams): Promise<void> {
    const { actorId, cardId, cellId, cellLabel, photoCount, imageUrls } = params;

    await FeedRepository.createActivityEvent({
      actorId,
      entityType: ActivityEntityType.CELL,
      entityId: cellId,
      cardId,
      cellId,
      type: ActivityEventType.PHOTOS_ADDED,
      metadata: {
        count: photoCount,
        cellLabel,
        imageUrls,
      },
    });

    const windowStart = new Date(Date.now() - AGGREGATION_WINDOW_MINUTES * 60 * 1000);
    const existingItem = await FeedRepository.findAggregatableFeedItem({
      actorId,
      entityType: ActivityEntityType.CELL,
      entityId: cellId,
      type: ActivityEventType.PHOTOS_ADDED,
      windowStart,
    });

    if (existingItem) {
      const metadata = (existingItem.metadata as {
        count: number;
        cellLabel: string;
        imageUrls?: string[];
      }) || {
        count: 0,
        cellLabel,
        imageUrls: [],
      };
      const newCount = (metadata.count || 0) + photoCount;

      await FeedRepository.updateFeedItemAggregation(existingItem.id, {
        summary: `added ${newCount} ${newCount === 1 ? "photo" : "photos"} to goal '${cellLabel}'`,
        metadata: { count: newCount, cellLabel, imageUrls },
        windowEnd: new Date(),
      });
    } else {
      const now = new Date();
      await FeedRepository.createFeedItem({
        actorId,
        entityType: ActivityEntityType.CELL,
        entityId: cellId,
        cardId,
        cellId,
        type: ActivityEventType.PHOTOS_ADDED,
        summary: `added ${photoCount} ${photoCount === 1 ? "photo" : "photos"} to goal '${cellLabel}'`,
        metadata: { count: photoCount, cellLabel, imageUrls },
        windowStart: now,
        windowEnd: now,
      });
    }
  }

  /**
   * Emit a COMPLETED event
   * Does NOT aggregate - each completion is its own feed item
   */
  static async emitCompletedEvent(params: EmitCompletedEventParams): Promise<void> {
    const { actorId, cardId, cellId, cellLabel } = params;

    await FeedRepository.createActivityEvent({
      actorId,
      entityType: ActivityEntityType.CELL,
      entityId: cellId,
      cardId,
      cellId,
      type: ActivityEventType.COMPLETED,
      metadata: {
        cellLabel,
      },
    });

    const now = new Date();
    await FeedRepository.createFeedItem({
      actorId,
      entityType: ActivityEntityType.CELL,
      entityId: cellId,
      cardId,
      cellId,
      type: ActivityEventType.COMPLETED,
      summary: `marked '${cellLabel}' as done`,
      metadata: { cellLabel, completedAt: now.toISOString() },
      windowStart: now,
      windowEnd: now,
    });
  }
}
