import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { FeedService } from "@/lib/services/feed.service";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * GET /api/feed
 * Get feed items from friends + self
 */
export const GET = withAuth(async (request, user) => {
  try {
    // Get URL params
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "25");
    const cursor = searchParams.get("cursor"); // ISO string of createdAt

    // Get feed using service
    const feed = await FeedService.getUserFeed(user.id, cursor || undefined, limit);

    return NextResponse.json(feed);
  } catch (error: unknown) {
    const log = createRequestLogger("/api/feed", "GET");
    log.error("Error fetching feed", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
