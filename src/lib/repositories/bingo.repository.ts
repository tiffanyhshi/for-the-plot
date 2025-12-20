import { prisma } from "../db";
import { BingoCard, BingoCell, BingoImage } from "@prisma/client";

// Types
export interface BingoCellWithImage extends BingoCell {
  image: BingoImage | null;
}

export interface BingoCardWithCells extends BingoCard {
  cells: BingoCellWithImage[];
}

export interface CreateBingoCardData {
  userId: string;
  title: string;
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
}

export interface CreateBingoImageData {
  url: string;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
}

export class BingoRepository {
  /**
   * Find a bingo card by ID
   */
  static async findById(cardId: string): Promise<BingoCard | null> {
    return prisma.bingoCard.findUnique({
      where: { id: cardId },
    });
  }

  /**
   * Find a bingo card by ID with all cells and images
   */
  static async findByIdWithCells(
    cardId: string,
  ): Promise<BingoCardWithCells | null> {
    return prisma.bingoCard.findUnique({
      where: { id: cardId },
      include: {
        cells: {
          orderBy: { index: "asc" },
          include: {
            image: true,
          },
        },
      },
    });
  }

  /**
   * Find the most recent bingo card for a user
   */
  static async findMostRecentByUserId(
    userId: string,
  ): Promise<BingoCardWithCells | null> {
    return prisma.bingoCard.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        cells: {
          orderBy: { index: "asc" },
          include: {
            image: true,
          },
        },
      },
    });
  }

  /**
   * Find all bingo cards for a user
   */
  static async findAllByUserId(userId: string): Promise<BingoCard[]> {
    return prisma.bingoCard.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Find a bingo card by slug (for public sharing)
   */
  static async findBySlug(
    slug: string,
  ): Promise<BingoCardWithCells | null> {
    return prisma.bingoCard.findUnique({
      where: { slug },
      include: {
        cells: {
          orderBy: { index: "asc" },
          include: {
            image: true,
          },
        },
      },
    });
  }

  /**
   * Create a new bingo card with 25 empty cells
   */
  static async createWithCells(
    data: CreateBingoCardData,
  ): Promise<BingoCardWithCells> {
    return prisma.bingoCard.create({
      data: {
        userId: data.userId,
        title: data.title,
        theme: data.theme,
        slug: data.slug,
        cells: {
          create: Array.from({ length: 25 }, (_, index) => ({
            index,
            label: "",
          })),
        },
      },
      include: {
        cells: {
          orderBy: { index: "asc" },
          include: {
            image: true,
          },
        },
      },
    });
  }

  /**
   * Create a new bingo card without cells
   */
  static async create(data: CreateBingoCardData): Promise<BingoCard> {
    return prisma.bingoCard.create({
      data: {
        userId: data.userId,
        title: data.title,
        theme: data.theme,
        slug: data.slug,
      },
    });
  }

  /**
   * Update a bingo card
   */
  static async update(
    cardId: string,
    data: UpdateBingoCardData,
  ): Promise<BingoCard> {
    return prisma.bingoCard.update({
      where: { id: cardId },
      data,
    });
  }

  /**
   * Delete a bingo card (cascades to cells)
   */
  static async delete(cardId: string): Promise<BingoCard> {
    return prisma.bingoCard.delete({
      where: { id: cardId },
    });
  }

  /**
   * Get or create active card for a user
   * If no card exists, creates one with the current year as title
   */
  static async getOrCreateActiveCard(
    userId: string,
  ): Promise<BingoCardWithCells> {
    // Try to find existing card
    let card = await this.findMostRecentByUserId(userId);

    // If no card exists, create one
    if (!card) {
      const currentYear = new Date().getFullYear();
      card = await this.createWithCells({
        userId,
        title: `${currentYear} Bingo`,
      });
    }

    return card;
  }

  // ============================================
  // CELL OPERATIONS
  // ============================================

  /**
   * Find a bingo cell by ID
   */
  static async findCellById(
    cellId: string,
  ): Promise<BingoCellWithImage | null> {
    return prisma.bingoCell.findUnique({
      where: { id: cellId },
      include: {
        image: true,
      },
    });
  }

  /**
   * Find a bingo cell by ID with card info
   */
  static async findCellByIdWithCard(cellId: string): Promise<
    | (BingoCellWithImage & {
        card: BingoCard;
      })
    | null
  > {
    return prisma.bingoCell.findUnique({
      where: { id: cellId },
      include: {
        card: true,
        image: true,
      },
    });
  }

  /**
   * Update a bingo cell
   */
  static async updateCell(
    cellId: string,
    data: UpdateBingoCellData,
  ): Promise<BingoCellWithImage> {
    return prisma.bingoCell.update({
      where: { id: cellId },
      data,
      include: {
        image: true,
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
    cellsWithImages: number;
    cellsWithDescriptions: number;
  }> {
    const cells = await prisma.bingoCell.findMany({
      where: { cardId },
    });

    return {
      totalCells: cells.length,
      filledCells: cells.filter((cell) => cell.label.trim().length > 0).length,
      cellsWithImages: cells.filter((cell) => cell.imageId !== null).length,
      cellsWithDescriptions: cells.filter(
        (cell) => cell.description && cell.description.trim().length > 0,
      ).length,
    };
  }
}

