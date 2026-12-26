import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import {
  BingoCardForbiddenError,
  BingoCardNotFoundError,
  BingoService,
} from "@/lib/services/bingo.service";
import { updateCardSchema } from "@/lib/validations/bingo";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/v1/bingo/cards/[cardId]
 * Fetch a specific bingo card owned by the user (used for viewing previous boards)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ cardId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) {
      return error;
    }

    const { cardId } = await params;
    const result = await BingoService.getCardByIdForUser(cardId, user.id);

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof BingoCardNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof BingoCardForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    log.error(
      "Error fetching bingo card",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * PATCH /api/v1/bingo/cards/[cardId]
 * Update a bingo card's title or theme
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ cardId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) {
      return error;
    }

    const { cardId } = await params;
    const body = await request.json();

    const validation = updateCardSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

    const isOwner = await BingoRepository.isCardOwner(cardId, user.id);
    if (!isOwner) {
      return NextResponse.json({ error: "Card not found or unauthorized" }, { status: 404 });
    }

    const updatedCard = await BingoRepository.update(cardId, validation.data);

    return NextResponse.json({
      card: {
        id: updatedCard.id,
        year: updatedCard.year,
        title: updatedCard.title,
        theme: updatedCard.theme,
        updatedAt: updatedCard.updatedAt,
      },
    });
  } catch (error: unknown) {
    log.error(
      "Error updating bingo card",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
