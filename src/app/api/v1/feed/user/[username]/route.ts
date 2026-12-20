import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedService } from "@/lib/services/feed.service";
import { FeedNotFoundError } from "@/lib/services/feed-mutation.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.feed;

/**
 * GET /api/v1/feed/user/[username]
 * Fetch a specific user's feed items, strictly hiding private (`PRIVATE` / `!isPublic`)
 * items from non-owners (including friends).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;
    const url = new URL(request.url);
    const cursor = url.searchParams.get("cursor") || undefined;
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "25", 10), 1), 50);

    const { user: currentUser } = await requireAuth(request);

    const result = await FeedService.getProfileFeed(username, currentUser?.id, {
      cursor,
      limit,
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof FeedNotFoundError) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    log.error(
      "Error fetching user feed",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to fetch user feed" }, { status: 500 });
  }
}
