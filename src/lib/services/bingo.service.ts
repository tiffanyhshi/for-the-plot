import {
  BingoRepository,
  BingoCardWithCells,
  PreviousBingoCardRecord,
} from "../repositories/bingo.repository";
import { UserRepository } from "../repositories/user.repository";
import { FeedRepository } from "../repositories/feed.repository";
import { getActiveBingoYear, hasStartedBingoCard, isBoardYear } from "../bingo-config";

export interface FormattedBingoCard {
  id: string;
  year: number;
  title: string;
  theme: unknown;
  createdAt: Date;
  updatedAt: Date;
  hasStarted: boolean;
  cells: Array<{
    id: string;
    index: number;
    label: string;
    description: string | null;
    completedAt: Date | null;
    completionNote: string | null;
    image: {
      id: string;
      url: string;
      alt: string | null;
      width: number | null;
      height: number | null;
    } | null;
    progressImages: Array<{
      id: string;
      url: string;
      alt: string | null;
      createdAt: Date;
    }>;
  }>;
}

export interface PreviousBingoBoardSummary {
  id: string;
  year: number;
  title: string;
  createdAt: string;
  updatedAt: string;
  filledCells: number;
  completedCells: number;
  totalGoals: number;
}

export class BingoCardNotFoundError extends Error {
  constructor(message = "Card not found") {
    super(message);
    this.name = "BingoCardNotFoundError";
  }
}

export interface BingoServiceDeps {
  bingoRepo?: Pick<
    typeof BingoRepository,
    | "getOrCreateActiveCard"
    | "findPreviousCardsWithStats"
    | "findByUserIdAndYear"
    | "findPublicCardsForUser"
    | "findActiveSummariesForUserIds"
  >;
  userRepo?: Pick<typeof UserRepository, "findPublicProfileByUsername" | "findFriendsBasicInfo">;
  feedRepo?: Pick<typeof FeedRepository, "checkFriendship">;
}

export class BingoService {
  static formatCard(card: BingoCardWithCells): FormattedBingoCard {
    return {
      id: card.id,
      year: card.year,
      title: card.title,
      theme: card.theme,
      createdAt: card.createdAt,
      updatedAt: card.updatedAt,
      hasStarted: hasStartedBingoCard(card.cells),
      cells: card.cells.map((cell) => ({
        id: cell.id,
        index: cell.index,
        label: cell.label,
        description: cell.description,
        completedAt: cell.completedAt,
        completionNote: cell.completionNote,
        image: cell.image
          ? {
              id: cell.image.id,
              url: cell.image.url,
              alt: cell.image.alt,
              width: cell.image.width,
              height: cell.image.height,
            }
          : null,
        progressImages: cell.progressImages.map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt,
          createdAt: img.createdAt,
        })),
      })),
    };
  }

  static async getActiveCard(
    userId: string,
    now: Date = new Date(),
    deps: BingoServiceDeps = {},
  ): Promise<FormattedBingoCard> {
    const bingoRepo = deps.bingoRepo ?? BingoRepository;
    const activeYear = getActiveBingoYear(now);
    const card = await bingoRepo.getOrCreateActiveCard(userId, activeYear);
    return this.formatCard(card);
  }

  static async getPreviousBoards(
    userId: string,
    now: Date = new Date(),
    deps: BingoServiceDeps = {},
  ): Promise<{ activeYear: number; boards: PreviousBingoBoardSummary[] }> {
    const bingoRepo = deps.bingoRepo ?? BingoRepository;
    const activeYear = getActiveBingoYear(now);
    const records: PreviousBingoCardRecord[] = await bingoRepo.findPreviousCardsWithStats(
      userId,
      activeYear,
    );

    return {
      activeYear,
      boards: records.map((record) => ({
        id: record.id,
        year: record.year,
        title: record.title,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
        filledCells: record.filledCells,
        completedCells: record.completedCells,
        totalGoals: record.totalGoals,
      })),
    };
  }

  /**
   * A user's board for one year. Only the active year is created on demand.
   */
  static async getBoard(
    userId: string,
    year: number,
    now: Date = new Date(),
    deps: BingoServiceDeps = {},
  ): Promise<FormattedBingoCard> {
    const bingoRepo = deps.bingoRepo ?? BingoRepository;
    const activeYear = getActiveBingoYear(now);
    if (!isBoardYear(year, activeYear)) {
      throw new BingoCardNotFoundError("Board not found");
    }
    if (year === activeYear) {
      return this.getActiveCard(userId, now, deps);
    }

    const card = await bingoRepo.findByUserIdAndYear(userId, year);
    if (!card) {
      throw new BingoCardNotFoundError("Board not found");
    }
    return this.formatCard(card);
  }

  static async getFriendsWithActiveCards(
    userId: string,
    now: Date = new Date(),
    deps: BingoServiceDeps = {},
  ) {
    const userRepo = deps.userRepo ?? UserRepository;
    const bingoRepo = deps.bingoRepo ?? BingoRepository;

    const friends = await userRepo.findFriendsBasicInfo(userId);
    const activeYear = getActiveBingoYear(now);
    const cardSummaries = await bingoRepo.findActiveSummariesForUserIds(
      friends.map((f) => f.id),
      activeYear,
    );

    return friends.map((friend) => {
      const summary = cardSummaries.get(friend.id);
      return {
        ...friend,
        card: summary
          ? {
              id: summary.id,
              year: summary.year,
              filledCells: summary.filledCells,
              completedCells: summary.completedCells,
            }
          : null,
      };
    });
  }

  static async getPublicProfile(
    username: string,
    viewerId?: string,
    requestedYear?: number,
    deps: BingoServiceDeps = {},
  ) {
    const userRepo = deps.userRepo ?? UserRepository;
    const feedRepo = deps.feedRepo ?? FeedRepository;
    const bingoRepo = deps.bingoRepo ?? BingoRepository;

    const user = await userRepo.findPublicProfileByUsername(username);
    if (!user) {
      throw new BingoCardNotFoundError("User not found");
    }

    let canView = user.isProfilePublic || viewerId === user.id;
    if (!canView && viewerId) {
      canView = await feedRepo.checkFriendship(viewerId, user.id);
    }

    if (!canView) {
      return {
        id: user.id,
        username: user.username,
        name: user.name,
        image: user.image,
        isProfilePublic: user.isProfilePublic,
        canView: false,
        bingoCard: null,
        availableYears: [],
      };
    }

    const { bingoCard, availableYears } = await bingoRepo.findPublicCardsForUser(
      user.id,
      requestedYear,
    );

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      image: user.image,
      isProfilePublic: user.isProfilePublic,
      canView: true,
      bingoCard,
      availableYears,
    };
  }
}
