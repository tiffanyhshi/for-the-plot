import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/v1/bingo/cards/active
 * Returns the user's most recent bingo card, or creates one if none exists
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Get or create active card using repository
    const card = await BingoRepository.getOrCreateActiveCard(user.id);

    return NextResponse.json({
      card: {
        id: card.id,
        title: card.title,
        theme: card.theme,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt,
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
      },
    });
  } catch (error: unknown) {
    log.error(
      "Error fetching/creating active bingo card",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
