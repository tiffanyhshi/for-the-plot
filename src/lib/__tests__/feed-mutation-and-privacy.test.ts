import test from "node:test";
import assert from "node:assert/strict";
import {
  ActivityEntityType,
  ActivityEventType,
  NotificationType,
  ProgressUpdateType,
  ProgressUpdateVisibility,
} from "@prisma/client";
import { updateFeedEntrySchema } from "../validations/feed";
import {
  FeedBadRequestError,
  FeedForbiddenError,
  FeedMutationService,
  FeedNotFoundError,
} from "../services/feed-mutation.service";
import { FeedService } from "../services/feed.service";
import { ProgressUpdateService } from "../services/progress-update.service";
import { NotificationService } from "../services/notification.service";
import type { FeedItemRecord } from "../repositories/feed.repository";

function makeProgressUpdate(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-20T00:00:00.000Z");
  return {
    id: "pu-1",
    cellId: "cell-1",
    actorId: "owner-1",
    caption: "first photo",
    type: ProgressUpdateType.PHOTOS_ADDED,
    visibility: ProgressUpdateVisibility.FRIENDS,
    summary: "added 1 photo to goal 'run 5k'",
    cellLabel: "run 5k",
    cardId: "card-1",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    legacyFeedItemId: "fi-legacy-1",
    photos: [{ legacyCellImageId: "img-legacy-1" }],
    ...overrides,
  };
}

function makeFeedItem(overrides: Partial<FeedItemRecord> = {}): FeedItemRecord {
  const now = new Date("2026-12-20T00:00:00.000Z");
  return {
    id: "fi-1",
    actorId: "owner-1",
    entityType: ActivityEntityType.CARD,
    entityId: "card-1",
    cardId: "card-1",
    cellId: "cell-1",
    type: ActivityEventType.GOAL_ADDED,
    summary: "added 1 goal",
    metadata: { count: 1, cellId: "cell-1", cellLabel: "run 5k", cellLabels: ["run 5k"], cellIds: ["cell-1"] },
    windowStart: now,
    windowEnd: now,
    isPublic: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

function makeCell(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-20T00:00:00.000Z");
  return {
    id: "cell-1",
    cardId: "card-1",
    index: 0,
    label: "run 5k",
    description: null,
    imageId: null,
    completedAt: null,
    completionNote: null,
    createdAt: now,
    updatedAt: now,
    image: null,
    progressImages: [],
    card: {
      id: "card-1",
      userId: "owner-1",
      year: 2027,
      title: "2027 Bingo",
      slug: null,
      theme: null,
      createdAt: now,
      updatedAt: now,
    },
    ...overrides,
  };
}

test("updateFeedEntrySchema validates supported actions and rejects malformed payloads", () => {
  assert.equal(updateFeedEntrySchema.safeParse({ action: "mark_done" }).success, true);
  assert.equal(
    updateFeedEntrySchema.safeParse({ action: "visibility_change", visibility: "PRIVATE" }).success,
    true,
  );
  assert.equal(
    updateFeedEntrySchema.safeParse({ action: "edit", caption: "updated caption" }).success,
    true,
  );
  assert.equal(updateFeedEntrySchema.safeParse({ action: "visibility_change" }).success, false);
  assert.equal(updateFeedEntrySchema.safeParse({ action: "edit" }).success, false);
  assert.equal(updateFeedEntrySchema.safeParse({ action: "edit", summary: "   " }).success, false);
});

test("FeedMutationService enforces owner-only authorization and 404 on missing/deleted items", async () => {
  const pu = makeProgressUpdate({ actorId: "owner-1" });
  const fi = makeFeedItem({ actorId: "owner-1" });

  await assert.rejects(
    () =>
      FeedMutationService.updateFeedEntry({
        entryId: "pu-1",
        userId: "intruder-2",
        targetType: "PROGRESS_UPDATE",
        input: { action: "visibility_change", visibility: "PRIVATE" },
        deps: {
          progressUpdateRepo: {
            findById: async () => pu,
            findByIdIncludingDeleted: async () => pu,
            findByLegacyFeedItemId: async () => null,
          },
          feedRepo: { findActiveFeedItemById: async () => null },
        },
      }),
    FeedForbiddenError,
  );

  await assert.rejects(
    () =>
      FeedMutationService.deleteFeedEntry({
        entryId: "fi-1",
        userId: "intruder-2",
        targetType: "FEED_ITEM",
        deps: {
          feedRepo: { findActiveFeedItemById: async () => fi },
          progressUpdateRepo: {
            findById: async () => null,
            findByIdIncludingDeleted: async () => null,
            findByLegacyFeedItemId: async () => null,
          },
        },
      }),
    FeedForbiddenError,
  );

  await assert.rejects(
    () =>
      FeedMutationService.updateFeedEntry({
        entryId: "pu-deleted",
        userId: "owner-1",
        targetType: "PROGRESS_UPDATE",
        input: { action: "edit", caption: "hello" },
        deps: {
          progressUpdateRepo: {
            findById: async () => null,
            findByIdIncludingDeleted: async () => makeProgressUpdate({ deletedAt: new Date() }),
            findByLegacyFeedItemId: async () => null,
          },
          feedRepo: { findActiveFeedItemById: async () => null },
        },
      }),
    FeedNotFoundError,
  );
});

test("FeedMutationService mark_done completes underlying cell, updates entry, and writes audit snapshot", async () => {
  let capturedParams: Record<string, unknown> | null = null;
  const pu = makeProgressUpdate();
  const legacyFi = makeFeedItem({ id: "fi-legacy-1", type: ActivityEventType.PHOTOS_ADDED });
  const cell = makeCell();

  const res = await FeedMutationService.updateFeedEntry({
    entryId: "pu-1",
    userId: "owner-1",
    targetType: "PROGRESS_UPDATE",
    input: { action: "mark_done", completionNote: "finished!" },
    deps: {
      progressUpdateRepo: {
        findById: async () => pu,
        findByIdIncludingDeleted: async () => pu,
        findByLegacyFeedItemId: async () => null,
      },
      feedRepo: {
        findActiveFeedItemById: async () => legacyFi,
      },
      bingoRepo: {
        findCellByIdWithCard: async () => cell,
      },
      mutationRepo: {
        markProgressUpdateDone: async (params) => {
          capturedParams = params as unknown as Record<string, unknown>;
          return {
            id: params.progressUpdateId,
            type: ProgressUpdateType.COMPLETED,
            summary: params.newSummary,
            cellCompletedAt: params.completedAt,
          };
        },
      } as never,
    },
  });

  assert.equal(res.type, "COMPLETED");
  assert.equal(res.summary, "marked 'run 5k' as done");
  assert.ok(capturedParams);
  assert.equal(capturedParams.shouldCompleteCell, true);
  assert.equal(capturedParams.legacyFeedItemId, "fi-legacy-1");

  const audit = capturedParams.audit as {
    before: Record<string, unknown>;
    after: Record<string, unknown>;
  };
  assert.equal(audit.before.type, "PHOTOS_ADDED");
  assert.equal(audit.before.cellCompletedAt, null);
  assert.equal(audit.after.type, "COMPLETED");
  assert.equal(audit.after.completionNote, "finished!");
});

test("FeedMutationService mark_done blocks free space and handles multi-goal feed items", async () => {
  const freeCell = makeCell({ id: "cell-free", index: 12, label: "FREE" });
  const fiFree = makeFeedItem({ cellId: "cell-free" });

  await assert.rejects(
    () =>
      FeedMutationService.updateFeedEntry({
        entryId: "fi-1",
        userId: "owner-1",
        targetType: "FEED_ITEM",
        input: { action: "mark_done" },
        deps: {
          feedRepo: { findActiveFeedItemById: async () => fiFree },
          progressUpdateRepo: {
            findById: async () => null,
            findByIdIncludingDeleted: async () => null,
            findByLegacyFeedItemId: async () => null,
          },
          bingoRepo: { findCellByIdWithCard: async () => freeCell },
        },
      }),
    FeedBadRequestError,
  );

  const multiFi = makeFeedItem({
    cellId: null,
    summary: "added 2 goals",
    metadata: { count: 2, cellIds: ["cell-1", "cell-2"], cellLabels: ["run 5k", "read 12 books"] },
  });

  let multiCaptured: Record<string, unknown> | null = null;
  const multiRes = await FeedMutationService.updateFeedEntry({
    entryId: "fi-1",
    userId: "owner-1",
    targetType: "FEED_ITEM",
    input: { action: "mark_done", cellId: "cell-1" },
    deps: {
      feedRepo: { findActiveFeedItemById: async () => multiFi },
      progressUpdateRepo: {
        findById: async () => null,
        findByIdIncludingDeleted: async () => null,
        findByLegacyFeedItemId: async () => null,
      },
      bingoRepo: { findCellByIdWithCard: async () => makeCell() },
      mutationRepo: {
        markFeedItemDone: async (params) => {
          multiCaptured = params as unknown as Record<string, unknown>;
          return {
            id: params.feedItemId,
            type: ActivityEventType.GOAL_ADDED,
            summary: multiFi.summary,
            cellCompletedAt: params.completedAt,
            createdCompletionFeedItemId: "fi-completed-new",
          };
        },
      } as never,
    },
  });

  assert.equal(multiRes.createdCompletionFeedItemId, "fi-completed-new");
  assert.equal(multiCaptured?.isMultiGoalBundle, true);
});

test("FeedMutationService visibility_change and soft-delete propagate sync and audit records", async () => {
  const pu = makeProgressUpdate({ visibility: ProgressUpdateVisibility.FRIENDS });
  let visAudit: Record<string, unknown> | null = null;
  let deletedParams: Record<string, unknown> | null = null;

  const visResult = await FeedMutationService.updateFeedEntry({
    entryId: "pu-1",
    userId: "owner-1",
    targetType: "PROGRESS_UPDATE",
    input: { action: "visibility_change", visibility: "PRIVATE" },
    deps: {
      progressUpdateRepo: {
        findById: async () => pu,
        findByIdIncludingDeleted: async () => pu,
        findByLegacyFeedItemId: async () => null,
      },
      feedRepo: { findActiveFeedItemById: async () => makeFeedItem({ id: "fi-legacy-1" }) },
      mutationRepo: {
        updateProgressUpdateVisibility: async (params) => {
          visAudit = params.audit as unknown as Record<string, unknown>;
          return { visibility: params.visibility, isPublic: params.isPublic };
        },
      } as never,
    },
  });

  assert.equal(visResult.visibility, "PRIVATE");
  assert.equal(visResult.isPublic, false);
  assert.deepEqual(visAudit?.before, { visibility: "FRIENDS", isPublic: false });
  assert.deepEqual(visAudit?.after, { visibility: "PRIVATE", isPublic: false });

  const delResult = await FeedMutationService.deleteFeedEntry({
    entryId: "pu-1",
    userId: "owner-1",
    targetType: "PROGRESS_UPDATE",
    deps: {
      progressUpdateRepo: {
        findById: async () => pu,
        findByIdIncludingDeleted: async () => pu,
        findByLegacyFeedItemId: async () => null,
      },
      feedRepo: { findActiveFeedItemById: async () => null },
      mutationRepo: {
        softDeleteProgressUpdate: async (params) => {
          deletedParams = params as unknown as Record<string, unknown>;
        },
      } as never,
    },
  });

  assert.equal(delResult.deleted, true);
  assert.deepEqual(deletedParams?.legacyImageIds, ["img-legacy-1"]);
  assert.ok((deletedParams?.audit as { after: { deletedAt: string } }).after.deletedAt);
});

test("Privacy propagation blocks private/deleted items across feed access, comments, profile feeds, and notifications", async () => {
  const privateFeedItem = makeFeedItem({ isPublic: false, actorId: "owner-1" });

  // Owner can access private feed item; friend cannot
  assert.equal(
    await FeedService.verifyFeedItemAccess("fi-1", "owner-1", {
      feedRepo: {
        getFriendIds: async () => [],
        getGoalFeedItems: async () => [],
        getProfileFeedItems: async () => [],
        findActiveFeedItemById: async () => privateFeedItem,
        checkFriendship: async () => true,
        getCommentsByFeedItem: async () => [],
      },
    }),
    "owner-1",
  );

  await assert.rejects(
    () =>
      FeedService.verifyFeedItemAccess("fi-1", "friend-2", {
        feedRepo: {
          getFriendIds: async () => [],
          getGoalFeedItems: async () => [],
          getProfileFeedItems: async () => [],
          findActiveFeedItemById: async () => privateFeedItem,
          checkFriendship: async () => true,
          getCommentsByFeedItem: async () => [],
        },
      }),
    FeedForbiddenError,
  );

  await assert.rejects(
    () =>
      FeedService.getComments("fi-1", "friend-2", {
        feedRepo: {
          getFriendIds: async () => [],
          getGoalFeedItems: async () => [],
          getProfileFeedItems: async () => [],
          findActiveFeedItemById: async () => privateFeedItem,
          checkFriendship: async () => true,
          getCommentsByFeedItem: async () => [],
        },
      }),
    FeedForbiddenError,
  );

  // Progress update access: PRIVATE only for owner, FRIENDS only for owner/friend
  await assert.rejects(
    () =>
      ProgressUpdateService.verifyProgressUpdateAccess("pu-1", "friend-2", {
        progressUpdateRepo: {
          findById: async () => makeProgressUpdate({ visibility: ProgressUpdateVisibility.PRIVATE }),
        },
        feedRepo: { checkFriendship: async () => true },
      }),
    FeedForbiddenError,
  );

  // Notifications referencing deleted or private items are hidden from other users
  const now = new Date("2026-12-20T00:00:00.000Z");
  const notifications = [
    {
      id: "notif-private-pu",
      userId: "viewer-2",
      type: NotificationType.COMMENT_RECEIVED,
      title: "New comment",
      message: "test",
      readAt: null,
      createdAt: now,
      updatedAt: now,
      metadata: { progressUpdateId: "pu-private" },
    },
    {
      id: "notif-deleted-fi",
      userId: "viewer-2",
      type: NotificationType.REACTION_RECEIVED,
      title: "Congrats",
      message: "test",
      readAt: null,
      createdAt: now,
      updatedAt: now,
      metadata: { feedItemId: "fi-deleted" },
    },
    {
      id: "notif-visible-pu",
      userId: "viewer-2",
      type: NotificationType.COMMENT_RECEIVED,
      title: "New comment",
      message: "test",
      readAt: null,
      createdAt: now,
      updatedAt: now,
      metadata: { progressUpdateId: "pu-friends" },
    },
    {
      id: "notif-friend-accepted",
      userId: "viewer-2",
      type: NotificationType.FRIEND_ACCEPTED,
      title: "Friend accepted",
      message: "test",
      readAt: null,
      createdAt: now,
      updatedAt: now,
      metadata: { friendId: "owner-1" },
    },
  ];

  const visible = await NotificationService.filterVisibleNotifications("viewer-2", notifications, {
    feedRepo: {
      getFriendIds: async () => ["owner-1"],
      findVisibilitySnapshotsByIds: async () =>
        new Map([
          ["fi-deleted", { id: "fi-deleted", actorId: "owner-1", isPublic: true, deletedAt: now }],
        ]),
    },
    progressUpdateRepo: {
      findVisibilitySnapshotsByIds: async () =>
        new Map([
          [
            "pu-private",
            {
              id: "pu-private",
              actorId: "owner-1",
              visibility: ProgressUpdateVisibility.PRIVATE,
              deletedAt: null,
            },
          ],
          [
            "pu-friends",
            {
              id: "pu-friends",
              actorId: "owner-1",
              visibility: ProgressUpdateVisibility.FRIENDS,
              deletedAt: null,
            },
          ],
        ]),
    },
  });

  assert.deepEqual(
    visible.map((n) => n.id),
    ["notif-visible-pu", "notif-friend-accepted"],
  );
});

test("FeedService.getUserFeed hydrates cell completion status and deduplicates linked feed items", async () => {
  const now = new Date("2026-12-20T01:00:00.000Z");
  const actor = { id: "owner-1", username: "owner", name: "Owner", image: null };

  const feed = await FeedService.getUserFeed("owner-1", undefined, 25, {
    feedRepo: {
      getFriendIds: async () => ["friend-2"],
      getGoalFeedItems: async (_actors, _cursor, _limit, _viewer, excludeIds) => {
        assert.deepEqual(excludeIds, ["fi-linked-1"]);
        return [
          {
            id: "fi-goal-1",
            actorId: "owner-1",
            type: ActivityEventType.GOAL_ADDED,
            entityType: ActivityEntityType.CARD,
            entityId: "card-1",
            cardId: "card-1",
            cellId: "cell-open",
            summary: "added 1 goal",
            metadata: { count: 1, cellId: "cell-open", cellLabel: "learn piano" },
            createdAt: now,
            updatedAt: now,
            isPublic: true,
            deletedAt: null,
            actor,
            comments: [],
            reactions: [],
            _count: { comments: 0, reactions: 0 },
          },
        ];
      },
      getProfileFeedItems: async () => [],
      findActiveFeedItemById: async () => null,
      checkFriendship: async () => true,
      getCommentsByFeedItem: async () => [],
    },
    progressUpdateRepo: {
      findLinkedFeedItemIds: async () => ["fi-linked-1"],
      findForProfile: async () => [],
    },
    progressUpdateService: {
      getProgressUpdatesForFeed: async () => [
        {
          id: "pu-1",
          cellId: "cell-done",
          actorId: "owner-1",
          caption: null,
          type: ProgressUpdateType.PHOTOS_ADDED,
          visibility: ProgressUpdateVisibility.FRIENDS,
          summary: "added 1 photo to goal 'run 5k'",
          cellLabel: "run 5k",
          cardId: "card-1",
          createdAt: "2026-12-20T02:00:00.000Z",
          updatedAt: "2026-12-20T02:00:00.000Z",
          actor,
          photos: [],
          comments: [],
          viewerHasCongratulated: false,
          commentCount: 0,
          congratsCount: 0,
        },
      ],
    },
    bingoRepo: {
      findCellsCompletionMap: async () => ({
        "cell-open": { id: "cell-open", index: 0, label: "learn piano", completedAt: null },
        "cell-done": { id: "cell-done", index: 1, label: "run 5k", completedAt: now },
      }),
    },
  });

  assert.equal(feed.items.length, 2);
  assert.equal(feed.items[0].id, "pu-1");
  assert.equal(feed.items[0].progressUpdateType, "PHOTOS_ADDED");
  assert.equal(feed.items[0].cellCompletedAt, now.toISOString());
  assert.equal(feed.items[1].id, "fi-goal-1");
  assert.equal(feed.items[1].cellCompletedAt, null);
  assert.equal(feed.items[1].isFreeSpace, false);
});

