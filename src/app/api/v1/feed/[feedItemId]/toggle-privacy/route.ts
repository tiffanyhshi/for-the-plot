import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedMutationService } from "@/lib/services/feed-mutation.service";
import { feedErrorToResponse } from "@/lib/http/feed-error-response";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.feed;

/**
 * POST /api/v1/feed/[feedItemId]/toggle-privacy
 * Toggle the public/private status of a feed item (with audit log + ProgressUpdate sync)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ feedItemId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { feedItemId } = await params;

    const result = await FeedMutationService.toggleFeedItemPrivacy({
      feedItemId,
      userId: user.id,
    });

    return NextResponse.json(result);
  } catch (error) {
    log.error("Error toggling privacy", error instanceof Error ? error : { error: String(error) });
    return feedErrorToResponse(error);
  }
}
