import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { BingoService } from "@/lib/services/bingo.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/v1/bingo/cards/active
 * Returns the user's active-year bingo card (2027 by default), or creates it if none exists.
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const card = await BingoService.getActiveCard(user.id);
    return NextResponse.json({ card });
  } catch (error: unknown) {
    log.error("Error fetching active bingo card", {
      userId: user.id,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
