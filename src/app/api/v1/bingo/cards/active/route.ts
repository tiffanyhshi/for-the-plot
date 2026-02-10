import { NextRequest, NextResponse } from "next/server";
import { requireAuth, addTokenRefreshHeader, type AuthenticatedUser } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/v1/bingo/cards/active
 * Returns the user's most recent bingo card, or creates one if none exists
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error, newToken } = await requireAuth(request) as { user: AuthenticatedUser; newToken?: string; error?: Response };

    if (error) {
      return error;
    }

    // Get or create active card using repository
    const card = await BingoRepository.getOrCreateActiveCard(user.id);

    const response = NextResponse.json({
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
    
    return addTokenRefreshHeader(response, newToken);
  } catch (error: unknown) {
    log.error("OOPS_SCREEN: Error fetching active bingo card - user will see error screen", {
      page: "/your-bingo",
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
