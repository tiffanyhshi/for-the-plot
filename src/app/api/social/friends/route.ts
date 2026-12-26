import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { BingoService } from "@/lib/services/bingo.service";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/friends" });

/**
 * GET /api/social/friends
 * Get all friends for the current user along with their active-year bingo summary
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const friends = await BingoService.getFriendsWithActiveCards(user.id);
    return NextResponse.json({ friends });
  } catch (error: unknown) {
    log.error("Error fetching friends", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
