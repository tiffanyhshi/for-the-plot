import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { addCommentSchema } from "@/lib/validations/progress-update";
import { feedErrorToResponse } from "@/lib/http/feed-error-response";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * POST /api/v1/progress-updates/:id/comments
 * Add a comment to a progress update (enforces visibility & non-deleted checks)
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { id: progressUpdateId } = await context.params;

    const body = await request.json();
    const validatedData = addCommentSchema.parse(body);

    const comment = await ProgressUpdateService.addComment(
      progressUpdateId,
      user.id,
      validatedData.body,
    );

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error: unknown) {
    log.error("Error adding comment", error instanceof Error ? error : { error: String(error) });
    return feedErrorToResponse(error);
  }
}

/**
 * GET /api/v1/progress-updates/:id/comments
 * Get all comments for a progress update (enforces visibility & non-deleted checks)
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { id: progressUpdateId } = await context.params;

    const comments = await ProgressUpdateService.getComments(progressUpdateId, user.id);

    return NextResponse.json({ comments });
  } catch (error: unknown) {
    log.error("Error fetching comments", error instanceof Error ? error : { error: String(error) });
    return feedErrorToResponse(error);
  }
}
