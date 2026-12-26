import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedMutationService } from "@/lib/services/feed-mutation.service";
import { updateFeedEntrySchema } from "@/lib/validations/feed";
import { feedErrorToResponse } from "@/lib/http/feed-error-response";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.feed;

/**
 * PATCH /api/v1/feed/[feedItemId]
 * Owner-only update of a feed entry (`mark_done`, `visibility_change`, or `edit`),
 * persisted with a FeedItemAuditLog record.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ feedItemId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { feedItemId } = await params;
    const body = await request.json();
    const input = updateFeedEntrySchema.parse(body);

    const result = await FeedMutationService.updateFeedEntry({
      entryId: feedItemId,
      userId: user.id,
      targetType: "FEED_ITEM",
      input,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    log.error(
      "Error updating feed item",
      error instanceof Error ? error : { error: String(error) },
    );
    return feedErrorToResponse(error);
  }
}

/**
 * DELETE /api/v1/feed/[feedItemId]
 * Owner-only soft-delete of a feed item, preserving FeedItemAuditLog.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ feedItemId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { feedItemId } = await params;

    const result = await FeedMutationService.deleteFeedEntry({
      entryId: feedItemId,
      userId: user.id,
      targetType: "FEED_ITEM",
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    log.error(
      "Error deleting feed item",
      error instanceof Error ? error : { error: String(error) },
    );
    return feedErrorToResponse(error);
  }
}
