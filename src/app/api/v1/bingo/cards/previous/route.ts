import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { BingoService } from "@/lib/services/bingo.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/v1/bingo/cards/previous
 * Returns the authenticated user's previous-year bingo boards ordered newest-first.
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const result = await BingoService.getPreviousBoards(user.id);
    return NextResponse.json(result);
  } catch (error: unknown) {
    log.error("Error fetching previous bingo boards", {
      userId: user.id,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
