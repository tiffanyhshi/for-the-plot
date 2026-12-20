import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { feedErrorToResponse } from "@/lib/http/feed-error-response";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * POST /api/v1/progress-updates/:id/reactions
 * Toggle reaction on a progress update (congrats) with visibility/deleted checks
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { id: progressUpdateId } = await context.params;

    const result = await ProgressUpdateService.toggleReaction(progressUpdateId, user.id);

    return NextResponse.json(result);
  } catch (error: unknown) {
    log.error("Error toggling reaction", error instanceof Error ? error : { error: String(error) });
    return feedErrorToResponse(error);
  }
}
