import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoCardNotFoundError, BingoService } from "@/lib/services/bingo.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/bingo/public/[username]
 * Get public bingo card for a user by username (supports optional ?year=YYYY)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;
    const yearParam = request.nextUrl.searchParams.get("year");
    const requestedYear =
      yearParam && /^\d{4}$/.test(yearParam) ? Number.parseInt(yearParam, 10) : undefined;

    const authResult = await requireAuth(request);
    const viewerId = authResult.user?.id;

    const profile = await BingoService.getPublicProfile(username, viewerId, requestedYear);
    return NextResponse.json(profile);
  } catch (error: unknown) {
    if (error instanceof BingoCardNotFoundError) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { username } = await params;
    log.error("OOPS_SCREEN: Error fetching public profile - user will see error screen", {
      page: `/bingo/${username}`,
      targetUsername: username,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
