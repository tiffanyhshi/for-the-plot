import { prisma } from "../db";
import { BingoCard, BingoCell, BingoImage, BingoCellImage } from "@prisma/client";
import { getActiveBingoYear, getDefaultBingoTitle } from "../bingo-config";

// Types
export interface BingoCellWithImage extends BingoCell {
  image: BingoImage | null;
  progressImages: BingoCellImage[];
}

export interface BingoCardWithCells extends BingoCard {
  cells: BingoCellWithImage[];
}

export interface PreviousBingoCardRecord {
  id: string;
  userId: string;
  year: number;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  filledCells: number;
  completedCells: number;
  totalGoals: number;
}

export interface PublicBingoCardSummary {
  id: string;
  year: number;
  title: string;
  cells: Array<{
    id: string;
    index: number;
    label: string;
    completedAt: Date | null;
    image: {
      id: string;
      url: string;
    } | null;
  }>;
}

export interface CreateBingoCardData {
  userId: string;
  title: string;
  year?: number;
  theme?: object | null;
  slug?: string | null;
}

export interface UpdateBingoCardData {
  title?: string;
  theme?: object | null;
  slug?: string | null;
}

export interface UpdateBingoCellData {
  label?: string;
  description?: string | null;
  imageId?: string | null;
  completedAt?: Date | null;
  completionNote?: string | null;
}

export interface CreateBingoImageData {
  url: string;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface CreateBingoCellImageData {
  cellId: string;
  url: string;
  objectKey?: string | null;
  thumbnailUrl?: string | null;
  alt?: string | null;
  kind?: string;
}

const cellsWithImagesInclude = {
  orderBy: { index: "asc" as const },
  include: {
    image: true,
    progressImages: {
      orderBy: { createdAt: "desc" as const },
    },
  },
};

const inFlightActiveCardCreations = new Map<string, Promise<BingoCardWithCells>>();

export class BingoRepository {
  /**
   * Find a bingo card by ID
   */
  static async findById(cardId: string): Promise<BingoCard | null> {
    return await prisma.bingoCard.findUnique({
      where: { id: cardId },
    });
  }

  /**
   * Find a bingo card by ID with all cells and images
   */
  static async findByIdWithCells(cardId: string): Promise<BingoCardWithCells | null> {
    return await prisma.bingoCard.findUnique({
      where: { id: cardId },
      include: {
        cells: cellsWithImagesInclude,
      },
    });
  }

  /**
   * Find the user's bingo card for a specific year
   */
  static async findByUserIdAndYear(
    userId: string,
    year: number,
  ): Promise<BingoCardWithCells | null> {
    return await prisma.bingoCard.findFirst({
      where: { userId, year },
      orderBy: { createdAt: "desc" },
      include: {
        cells: cellsWithImagesInclude,
      },
    });
  }

  /**
   * Find the most recent bingo card for a user
   */
  static async findMostRecentByUserId(userId: string): Promise<BingoCardWithCells | null> {
    return await prisma.bingoCard.findFirst({
      where: { userId },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
      include: {
        cells: cellsWithImagesInclude,
      },
    });
  }

  /**
   * Find all bingo cards for a user
   */
  static async findAllByUserId(userId: string): Promise<BingoCard[]> {
    return await prisma.bingoCard.findMany({
      where: { userId },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
    });
  }

  /**
   * Find previous boards (years strictly before `activeYear`) with summary stats
   */
  static async findPreviousCardsWithStats(
    userId: string,
    activeYear: number = getActiveBingoYear(),
  ): Promise<PreviousBingoCardRecord[]> {
    const summarize = (
      card: Omit<BingoCard, "theme" | "slug"> & {
        year: number;
        cells: Array<{ index: number; label: string; completedAt: Date | null }>;
      },
    ): PreviousBingoCardRecord => {
      const nonFreeCells = card.cells.filter((c) => c.index !== 12);
      return {
        id: card.id,
        userId: card.userId,
        year: card.year,
        title: card.title,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt,
        filledCells: nonFreeCells.filter((c) => c.label.trim().length > 0).length,
        completedCells: nonFreeCells.filter((c) => c.completedAt !== null).length,
        totalGoals: 24,
      };
    };

    const cards = await prisma.bingoCard.findMany({
      where: {
        userId,
        year: { lt: activeYear },
      },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
      include: {
        cells: {
          select: {
            index: true,
            label: true,
            completedAt: true,
          },
        },
      },
    });
    return cards.map(summarize);
  }

  /**
   * Completion summary of each friend's newest board
   */
  static async findLatestSummariesForUserIds(
    userIds: string[],
  ): Promise<
    Map<string, { id: string; year: number; filledCells: number; completedCells: number }>
  > {
    const result = new Map<
      string,
      { id: string; year: number; filledCells: number; completedCells: number }
    >();
    if (userIds.length === 0) {
      return result;
    }

    const toSummary = (card: {
      id: string;
      year: number;
      cells: Array<{ index: number; label: string; completedAt: Date | null }>;
    }) => {
      const cellsWithoutFree = card.cells.filter((c) => c.index !== 12);
      return {
        id: card.id,
        year: card.year,
        filledCells: cellsWithoutFree.filter((c) => c.label.trim().length > 0).length,
        completedCells: cellsWithoutFree.filter((c) => c.completedAt !== null).length,
      };
    };

    const cards = await prisma.bingoCard.findMany({
      where: {
        userId: { in: userIds },
      },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        userId: true,
        year: true,
        cells: {
          select: {
            index: true,
            label: true,
            completedAt: true,
          },
        },
      },
    });

    for (const card of cards) {
      if (!result.has(card.userId)) {
        result.set(card.userId, toSummary(card));
      }
    }
    return result;
  }

  /**
   * Find public profile bingo card (defaults to active year, or requestedYear, or latest fallback)
   * plus all available years for that user.
   */
  static async findPublicCardsForUser(
    userId: string,
    requestedYear?: number,
  ): Promise<{ bingoCard: PublicBingoCardSummary | null; availableYears: number[] }> {
    const publicCellsSelect = {
      orderBy: { index: "asc" as const },
      select: {
        id: true,
        index: true,
        label: true,
        completedAt: true,
        image: {
          select: {
            id: true,
            url: true,
          },
        },
      },
    };

    const cards: PublicBingoCardSummary[] = await prisma.bingoCard.findMany({
      where: { userId },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        year: true,
        title: true,
        cells: publicCellsSelect,
      },
    });

    const availableYears = Array.from(new Set(cards.map((c) => c.year))).sort((a, b) => b - a);
    if (cards.length === 0) {
      return { bingoCard: null, availableYears: [] };
    }

    if (requestedYear !== undefined) {
      const requested = cards.find((c) => c.year === requestedYear) ?? null;
      return { bingoCard: requested, availableYears };
    }

    const activeYear = getActiveBingoYear();
    const activeCard = cards.find((c) => c.year === activeYear) ?? cards[0];
    return { bingoCard: activeCard, availableYears };
  }

  /**
   * Find a bingo card by slug (for public sharing)
   */
  static async findBySlug(slug: string): Promise<BingoCardWithCells | null> {
    return await prisma.bingoCard.findUnique({
      where: { slug },
      include: {
        cells: cellsWithImagesInclude,
      },
    });
  }

  /**
   * Create a new bingo card with 25 empty cells
   * Cell index 12 (middle square) is automatically marked as FREE
   */
  static async createWithCells(data: CreateBingoCardData): Promise<BingoCardWithCells> {
    const now = new Date();
    const year = data.year ?? getActiveBingoYear(now);
    const cellInputs = Array.from({ length: 25 }, (_, index) => {
      if (index === 12) {
        return {
          index,
          label: "FREE",
          description: "a freebie for you. 🎁",
          completedAt: now,
        };
      }
      return {
        index,
        label: "",
      };
    });

    return await prisma.bingoCard.create({
      data: {
        userId: data.userId,
        year,
        title: data.title,
        theme: data.theme ?? undefined,
        slug: data.slug ?? undefined,
        cells: {
          create: cellInputs,
        },
      },
      include: {
        cells: cellsWithImagesInclude,
      },
    });
  }

  /**
   * Create a new bingo card without cells
   */
  static async create(data: CreateBingoCardData): Promise<BingoCard> {
    const year = data.year ?? getActiveBingoYear();
    return await prisma.bingoCard.create({
      data: {
        userId: data.userId,
        year,
        title: data.title,
        theme: data.theme ?? undefined,
        slug: data.slug ?? undefined,
      },
    });
  }

  /**
   * Update a bingo card
   */
  static async update(cardId: string, data: UpdateBingoCardData): Promise<BingoCard> {
    return await prisma.bingoCard.update({
      where: { id: cardId },
      data,
    });
  }

  /**
   * Delete a bingo card (cascades to cells)
   */
  static async delete(cardId: string): Promise<BingoCard> {
    return await prisma.bingoCard.delete({
      where: { id: cardId },
    });
  }

  /**
   * The card "your card" opens: the newest year the user has. Only someone with no card at
   * all gets one created here; an existing user starts a new year explicitly.
   */
  static async getOrCreateCurrentCard(
    userId: string,
    activeYear: number = getActiveBingoYear(),
  ): Promise<BingoCardWithCells> {
    const latest = await this.findMostRecentByUserId(userId);
    return latest ?? this.getOrCreateBoard(userId, activeYear);
  }

  /**
   * Get or create the active year's card for a user (2027 by default).
   * Existing 2026 cards remain untouched as previous boards.
   */
  static async getOrCreateBoard(
    userId: string,
    activeYear: number = getActiveBingoYear(),
  ): Promise<BingoCardWithCells> {
    const existing = await this.findByUserIdAndYear(userId, activeYear);
    if (existing) {
      return existing;
    }

    const dedupKey = `${userId}:${activeYear}`;
    const inFlight = inFlightActiveCardCreations.get(dedupKey);
    if (inFlight) {
      return inFlight;
    }

    const creationPromise = (async () => {
      const rechecked = await this.findByUserIdAndYear(userId, activeYear);
      if (rechecked) {
        return rechecked;
      }

      return this.createWithCells({
        userId,
        year: activeYear,
        title: getDefaultBingoTitle(activeYear),
      });
    })();

    inFlightActiveCardCreations.set(dedupKey, creationPromise);
    try {
      return await creationPromise;
    } finally {
      inFlightActiveCardCreations.delete(dedupKey);
    }
  }

  // ============================================
  // CELL OPERATIONS
  // ============================================

  /**
   * Find a bingo cell by ID
   */
  static async findCellById(cellId: string): Promise<BingoCellWithImage | null> {
    return prisma.bingoCell.findUnique({
      where: { id: cellId },
      include: {
        image: true,
        progressImages: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }

  /**
   * Find a bingo cell by ID with card info
   */
  static async findCellByIdWithCard(cellId: string) {
    return await prisma.bingoCell.findUnique({
      where: { id: cellId },
      include: {
        card: true,
        image: true,
        progressImages: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }

  /**
   * Look up completion metadata for a batch of cell IDs (used to hydrate feed items)
   */
  static async findCellsCompletionMap(
    cellIds: string[],
  ): Promise<
    Record<string, { id: string; index: number; label: string; completedAt: Date | null }>
  > {
    const uniqueIds = Array.from(new Set(cellIds.filter(Boolean)));
    if (uniqueIds.length === 0) {
      return {};
    }

    const cells = await prisma.bingoCell.findMany({
      where: { id: { in: uniqueIds } },
      select: {
        id: true,
        index: true,
        label: true,
        completedAt: true,
      },
    });

    const map: Record<
      string,
      { id: string; index: number; label: string; completedAt: Date | null }
    > = {};
    for (const cell of cells) {
      map[cell.id] = cell;
    }
    return map;
  }

  /**
   * Update a bingo cell
   */
  static async updateCell(cellId: string, data: UpdateBingoCellData): Promise<BingoCellWithImage> {
    return prisma.bingoCell.update({
      where: { id: cellId },
      data,
      include: {
        image: true,
        progressImages: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }

  /**
   * Bulk update multiple cells
   */
  static async updateManyCells(
    updates: Array<{ id: string; data: UpdateBingoCellData }>,
  ): Promise<void> {
    await prisma.$transaction(
      updates.map((update) =>
        prisma.bingoCell.update({
          where: { id: update.id },
          data: update.data,
        }),
      ),
    );
  }

  // ============================================
  // IMAGE OPERATIONS
  // ============================================

  /**
   * Create a new bingo image
   */
  static async createImage(data: CreateBingoImageData): Promise<BingoImage> {
    return prisma.bingoImage.create({
      data,
    });
  }

  /**
   * Find a bingo image by ID
   */
  static async findImageById(imageId: string): Promise<BingoImage | null> {
    return prisma.bingoImage.findUnique({
      where: { id: imageId },
    });
  }

  /**
   * Delete a bingo image
   * Note: Cells referencing this image will have imageId set to null (onDelete: SetNull)
   */
  static async deleteImage(imageId: string): Promise<BingoImage> {
    return prisma.bingoImage.delete({
      where: { id: imageId },
    });
  }

  /**
   * Find unused images (not attached to any cells)
   */
  static async findUnusedImages(): Promise<BingoImage[]> {
    return prisma.bingoImage.findMany({
      where: {
        cells: {
          none: {},
        },
      },
    });
  }

  /**
   * Delete all unused images
   */
  static async deleteUnusedImages(): Promise<number> {
    const unusedImages = await this.findUnusedImages();
    await prisma.bingoImage.deleteMany({
      where: {
        id: {
          in: unusedImages.map((img) => img.id),
        },
      },
    });
    return unusedImages.length;
  }

  // ============================================
  // CELL IMAGE (PROGRESS PHOTOS) METHODS
  // ============================================

  /**
   * Create a new progress/milestone image for a cell
   */
  static async createCellImage(data: CreateBingoCellImageData): Promise<BingoCellImage> {
    return prisma.bingoCellImage.create({
      data: {
        cellId: data.cellId,
        url: data.url,
        objectKey: data.objectKey ?? null,
        thumbnailUrl: data.thumbnailUrl ?? null,
        alt: data.alt ?? null,
        kind: data.kind ?? "PROGRESS",
      },
    });
  }

  /**
   * Get all progress images for a cell
   */
  static async findCellImages(cellId: string): Promise<BingoCellImage[]> {
    return prisma.bingoCellImage.findMany({
      where: { cellId },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Get a single progress image by ID
   */
  static async findCellImageById(imageId: string): Promise<BingoCellImage | null> {
    return prisma.bingoCellImage.findUnique({
      where: { id: imageId },
    });
  }

  /**
   * Delete a progress image
   */
  static async deleteCellImage(imageId: string): Promise<BingoCellImage> {
    return prisma.bingoCellImage.delete({
      where: { id: imageId },
    });
  }

  /**
   * Check if user owns a cell image (through cell -> card -> user)
   */
  static async isCellImageOwner(imageId: string, userId: string): Promise<boolean> {
    const cellImage = await prisma.bingoCellImage.findUnique({
      where: { id: imageId },
      include: {
        cell: {
          include: {
            card: {
              select: { userId: true },
            },
          },
        },
      },
    });
    return cellImage?.cell.card.userId === userId;
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Check if a user owns a card
   */
  static async isCardOwner(cardId: string, userId: string): Promise<boolean> {
    const card = await prisma.bingoCard.findUnique({
      where: { id: cardId },
      select: { userId: true },
    });
    return card?.userId === userId;
  }

  /**
   * Check if a user owns a cell (through the card)
   */
  static async isCellOwner(cellId: string, userId: string): Promise<boolean> {
    const cell = await prisma.bingoCell.findUnique({
      where: { id: cellId },
      include: { card: { select: { userId: true } } },
    });
    return cell?.card.userId === userId;
  }

  /**
   * Count total cards for a user
   */
  static async countByUserId(userId: string): Promise<number> {
    return prisma.bingoCard.count({
      where: { userId },
    });
  }

  /**
   * Get card statistics
   */
  static async getCardStats(cardId: string): Promise<{
    totalCells: number;
    filledCells: number;
    completedCells: number;
    cellsWithImages: number;
    cellsWithDescriptions: number;
    cellsWithProgressImages: number;
  }> {
    const cells = await prisma.bingoCell.findMany({
      where: { cardId },
      include: {
        progressImages: true,
      },
    });

    return {
      totalCells: cells.length,
      filledCells: cells.filter((cell) => cell.label.trim().length > 0).length,
      completedCells: cells.filter((cell) => cell.completedAt !== null).length,
      cellsWithImages: cells.filter((cell) => cell.imageId !== null).length,
      cellsWithDescriptions: cells.filter(
        (cell) => cell.description && cell.description.trim().length > 0,
      ).length,
      cellsWithProgressImages: cells.filter((cell) => cell.progressImages.length > 0).length,
    };
  }
}
