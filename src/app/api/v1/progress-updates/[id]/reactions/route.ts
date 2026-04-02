import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * POST /api/v1/progress-updates/:id/reactions
 * Toggle reaction on a progress update (congrats)
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { id: progressUpdateId } = params;

    const result = await ProgressUpdateService.toggleReaction(progressUpdateId, user.id);

    return NextResponse.json(result);
  } catch (error: unknown) {
    log.error("Error toggling reaction", error instanceof Error ? error : { error: String(error) });

    if (error instanceof Error) {
      if (error.message === "Progress update not found") {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
