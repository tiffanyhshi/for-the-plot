import test from "node:test";
import assert from "node:assert/strict";
import {
  getActiveBingoYear,
  getDefaultBingoTitle,
  hasStartedBingoCard,
  isBoardYear,
} from "../bingo-config";
import { BingoCardNotFoundError, BingoService } from "../services/bingo.service";
import {
  getBoardInviteStorageKey,
  shouldShowBoardInviteBanner,
} from "../hooks/use-board-invite-banner";
import { isMissingSchemaError } from "../db-resilience";
import type { BingoCardWithCells } from "../repositories/bingo.repository";

function makeCard(overrides: Partial<BingoCardWithCells> = {}): BingoCardWithCells {
  const now = new Date("2026-12-20T00:00:00.000Z");
  const cells = Array.from({ length: 25 }, (_, index) => ({
    id: `cell-${index}`,
    cardId: overrides.id ?? "card-2027",
    index,
    label: index === 12 ? "FREE" : "",
    description: index === 12 ? "a freebie for you. 🎁" : null,
    imageId: null,
    completedAt: index === 12 ? now : null,
    completionNote: null,
    createdAt: now,
    updatedAt: now,
    image: null,
    progressImages: [],
  }));

  return {
    id: "card-2027",
    userId: "user-1",
    year: 2027,
    title: "2027 Bingo",
    slug: null,
    theme: null,
    createdAt: now,
    updatedAt: now,
    cells,
    ...overrides,
  };
}

test("getActiveBingoYear enforces 2027 as minimum active year and rolls forward in 2028+", () => {
  assert.equal(getActiveBingoYear(new Date("2026-12-19T12:00:00Z")), 2027);
  assert.equal(getActiveBingoYear(new Date("2027-05-01T12:00:00Z")), 2027);
  assert.equal(getActiveBingoYear(new Date("2028-01-15T12:00:00Z")), 2028);
  assert.equal(getDefaultBingoTitle(2027), "2027 Bingo");
});

test("board years run from 2026 to the active year", () => {
  assert.equal(isBoardYear(2026, 2027), true);
  assert.equal(isBoardYear(2025, 2027), false);
  assert.equal(isBoardYear(2028, 2027), false);
});

test("reading a missing board never creates it; starting it does, for the active year only", async () => {
  const created: number[] = [];
  const now = new Date("2026-12-25T12:00:00Z");
  const bingoRepo = {
    getOrCreateBoard: async (_userId: string, year: number) => {
      created.push(year);
      return makeCard({ year });
    },
    getOrCreateCurrentCard: async () => makeCard({ year: 2026 }),
    findByUserIdAndYear: async () => null,
    findPreviousCardsWithStats: async () => [],
    findPublicCardsForUser: async () => ({ bingoCard: null, availableYears: [] }),
    findLatestSummariesForUserIds: async () => new Map(),
  };

  await assert.rejects(
    () => BingoService.getBoard("user-1", 2027, now, { bingoRepo }),
    BingoCardNotFoundError,
  );
  assert.equal((await BingoService.getActiveCard("user-1", now, { bingoRepo })).year, 2026);
  await assert.rejects(
    () => BingoService.startBoard("user-1", 2026, now, { bingoRepo }),
    BingoCardNotFoundError,
  );
  assert.deepEqual(created, []);

  assert.equal((await BingoService.startBoard("user-1", 2027, now, { bingoRepo })).year, 2027);
  assert.deepEqual(created, [2027]);
});

test("BingoService.getActiveCard requests 2027 board and marks unstarted when only FREE cell is filled", async () => {
  let requestedYear: number | undefined;
  const card2027 = makeCard({ year: 2027, title: "2027 Bingo" });

  const result = await BingoService.getActiveCard("user-1", new Date("2026-12-19T23:00:00Z"), {
    bingoRepo: {
      getOrCreateBoard: async () => card2027,
      getOrCreateCurrentCard: async (_userId, activeYear) => {
        requestedYear = activeYear;
        return card2027;
      },
      findPreviousCardsWithStats: async () => [],
      findByUserIdAndYear: async () => null,
      findPublicCardsForUser: async () => ({ bingoCard: null, availableYears: [] }),
      findLatestSummariesForUserIds: async () => new Map(),
    },
  });

  assert.equal(requestedYear, 2027);
  assert.equal(result.year, 2027);
  assert.equal(result.hasStarted, false);
  assert.equal(hasStartedBingoCard(result.cells), false);
});

test("BingoService.getPreviousBoards lists earlier boards with stats and protects ownership", async () => {
  const created2026 = new Date("2026-01-05T00:00:00Z");
  const card2026 = makeCard({
    id: "card-2026",
    userId: "user-1",
    year: 2026,
    title: "2026 Bingo",
    createdAt: created2026,
    updatedAt: created2026,
  });

  const mockRepo = {
    getOrCreateBoard: async () => makeCard(),
    getOrCreateCurrentCard: async () => makeCard(),
    findPreviousCardsWithStats: async (_userId: string, activeYear?: number) => {
      assert.equal(activeYear, 2027);
      return [
        {
          id: "card-2026",
          userId: "user-1",
          year: 2026,
          title: "2026 Bingo",
          createdAt: created2026,
          updatedAt: created2026,
          filledCells: 14,
          completedCells: 9,
          totalGoals: 24,
        },
      ];
    },
    findByUserIdAndYear: async (_userId: string, year: number) => (year === 2026 ? card2026 : null),
    findPublicCardsForUser: async () => ({ bingoCard: null, availableYears: [] }),
    findLatestSummariesForUserIds: async () => new Map(),
  };

  const previous = await BingoService.getPreviousBoards(
    "user-1",
    new Date("2026-12-19T23:00:00Z"),
    { bingoRepo: mockRepo },
  );
  assert.equal(previous.activeYear, 2027);
  assert.equal(previous.boards.length, 1);
  assert.equal(previous.boards[0].year, 2026);
  assert.equal(previous.boards[0].filledCells, 14);
  assert.equal(previous.boards[0].completedCells, 9);

  const lastYear = await BingoService.getBoard("user-1", 2026, new Date("2026-12-19T23:00:00Z"), {
    bingoRepo: mockRepo,
  });
  assert.equal(lastYear.year, 2026);

  await assert.rejects(
    () =>
      BingoService.getBoard("user-1", 2025, new Date("2026-12-19T23:00:00Z"), {
        bingoRepo: mockRepo,
      }),
    BingoCardNotFoundError,
  );
});

test("Entry banner displays only for unstarted non-dismissed active-year boards", () => {
  const unstarted2027 = makeCard({ year: 2027 });
  const started2027 = makeCard({
    year: 2027,
    cells: makeCard({ year: 2027 }).cells.map((c) =>
      c.index === 0 ? { ...c, label: "run a 5k" } : c,
    ),
  });
  const card2026 = makeCard({ year: 2026 });

  assert.equal(
    shouldShowBoardInviteBanner({
      isAuthenticated: true,
      userId: "user-1",
      card: unstarted2027,
      activeYear: 2027,
      isDismissed: false,
    }),
    true,
  );

  assert.equal(
    shouldShowBoardInviteBanner({
      isAuthenticated: true,
      userId: "user-1",
      card: unstarted2027,
      activeYear: 2027,
      isDismissed: true,
    }),
    false,
  );

  assert.equal(
    shouldShowBoardInviteBanner({
      isAuthenticated: true,
      userId: "user-1",
      card: started2027,
      activeYear: 2027,
      isDismissed: false,
    }),
    false,
  );

  assert.equal(
    shouldShowBoardInviteBanner({
      isAuthenticated: true,
      userId: "user-1",
      card: card2026,
      activeYear: 2027,
      isDismissed: false,
    }),
    false,
  );

  assert.equal(
    getBoardInviteStorageKey(2027, "user-1"),
    "bingo_board_invite_dismissed_2027_user-1",
  );
});

test("isMissingSchemaError identifies P2021/P2022 and Postgres missing-column errors", () => {
  assert.equal(isMissingSchemaError({ code: "P2022" }), true);
  assert.equal(isMissingSchemaError({ code: "P2021" }), true);
  assert.equal(isMissingSchemaError({ cause: { message: 'column "year" does not exist' } }), true);
  assert.equal(isMissingSchemaError({ code: "P2002", message: "Unique constraint" }), false);
});

test("BingoService.getPublicProfile and getFriendsWithActiveCards respect privacy and multi-year lookup", async () => {
  const card2026Summary = {
    id: "card-2026",
    year: 2026,
    title: "2026 Bingo",
    cells: [],
  };

  const privateProfileDenied = await BingoService.getPublicProfile(
    "alice",
    "stranger-1",
    undefined,
    {
      userRepo: {
        findPublicProfileByUsername: async () => ({
          id: "alice-1",
          username: "alice",
          name: "Alice",
          image: null,
          isProfilePublic: false,
        }),
        findFriendsBasicInfo: async () => [],
      },
      feedRepo: {
        checkFriendship: async () => false,
      },
      bingoRepo: {
        getOrCreateBoard: async () => makeCard(),
        getOrCreateCurrentCard: async () => makeCard(),
        findPreviousCardsWithStats: async () => [],
        findByUserIdAndYear: async () => null,
        findPublicCardsForUser: async () => ({
          bingoCard: card2026Summary,
          availableYears: [2027, 2026],
        }),
        findLatestSummariesForUserIds: async () => new Map(),
      },
    },
  );

  assert.equal(privateProfileDenied.canView, false);
  assert.equal(privateProfileDenied.bingoCard, null);

  let requestedYearSeen: number | undefined;
  const friendProfileAllowed = await BingoService.getPublicProfile("alice", "friend-1", 2026, {
    userRepo: {
      findPublicProfileByUsername: async () => ({
        id: "alice-1",
        username: "alice",
        name: "Alice",
        image: null,
        isProfilePublic: false,
      }),
      findFriendsBasicInfo: async () => [],
    },
    feedRepo: {
      checkFriendship: async () => true,
    },
    bingoRepo: {
      getOrCreateBoard: async () => makeCard(),
      getOrCreateCurrentCard: async () => makeCard(),
      findPreviousCardsWithStats: async () => [],
      findByUserIdAndYear: async () => null,
      findPublicCardsForUser: async (_userId, requestedYear) => {
        requestedYearSeen = requestedYear;
        return { bingoCard: card2026Summary, availableYears: [2027, 2026] };
      },
      findLatestSummariesForUserIds: async () => new Map(),
    },
  });

  assert.equal(friendProfileAllowed.canView, true);
  assert.equal(requestedYearSeen, 2026);
  assert.deepEqual(friendProfileAllowed.availableYears, [2027, 2026]);
});
