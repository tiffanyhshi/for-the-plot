import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { updateCardSchema } from "@/lib/validations/bingo";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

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

    // Validate request body
    const validation = updateCardSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

    // Verify card ownership
    const isOwner = await BingoRepository.isCardOwner(cardId, user.id);
    if (!isOwner) {
      return NextResponse.json({ error: "Card not found or unauthorized" }, { status: 404 });
    }

    // Update the card using repository
    const updatedCard = await BingoRepository.update(cardId, validation.data);

    return NextResponse.json({
      card: {
        id: updatedCard.id,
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
