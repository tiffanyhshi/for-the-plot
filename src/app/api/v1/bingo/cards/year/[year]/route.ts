import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { BingoCardNotFoundError, BingoService } from "@/lib/services/bingo.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/v1/bingo/cards/year/[year]
 * The signed-in user's board for one year.
 */
export const GET = withAuth(async (_request, user, context) => {
  try {
    const year = Number((await context?.params)?.year);
    const card = await BingoService.getBoard(user.id, year);
    return NextResponse.json({ card });
  } catch (error: unknown) {
    if (error instanceof BingoCardNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    log.error("Error fetching bingo board", {
      userId: user.id,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
