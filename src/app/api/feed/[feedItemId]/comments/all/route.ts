import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedService } from "@/lib/services/feed.service";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * GET /api/feed/:feedItemId/comments/all
 * Get all comments for a feed item
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ feedItemId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { feedItemId } = await params;

    const comments = await FeedService.getComments(feedItemId, user.id);

    return NextResponse.json({ comments });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status =
      message === "Feed item not found"
        ? 404
        : message === "Not authorized to view comments"
          ? 403
          : 500;

    const log = createRequestLogger("/api/feed/[feedItemId]/comments/all", "GET");
    log.error("Error fetching comments", { error });
    return NextResponse.json({ error: message }, { status });
  }
}
