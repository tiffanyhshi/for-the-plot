import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { FeedMutationService } from "@/lib/services/feed-mutation.service";
import { updateFeedEntrySchema } from "@/lib/validations/feed";
import { feedErrorToResponse } from "@/lib/http/feed-error-response";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * PATCH /api/v1/progress-updates/:id
 * Owner-only update of a progress update (`mark_done`, `visibility_change`, `edit`)
 * with FeedItemAuditLog persistence.
 */
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { id } = await context.params;
    const body = await request.json();
    const input = updateFeedEntrySchema.parse(body);

    const result = await FeedMutationService.updateFeedEntry({
      entryId: id,
      userId: user.id,
      targetType: "PROGRESS_UPDATE",
      input,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    log.error(
      "Error updating progress update",
      error instanceof Error ? error : { error: String(error) },
    );
    return feedErrorToResponse(error);
  }
}

/**
 * DELETE /api/v1/progress-updates/:id
 * Soft-delete a progress update (owner only) with FeedItemAuditLog persistence.
 */
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { id } = await context.params;

    await ProgressUpdateService.deleteProgressUpdate(id, user.id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    log.error(
      "Error deleting progress update",
      error instanceof Error ? error : { error: String(error) },
    );
    return feedErrorToResponse(error);
  }
}
