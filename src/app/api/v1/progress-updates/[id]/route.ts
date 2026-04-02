import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * DELETE /api/v1/progress-updates/:id
 * Delete a progress update (owner only)
 */
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { id } = params;

    await ProgressUpdateService.deleteProgressUpdate(id, user.id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    log.error(
      "Error deleting progress update",
      error instanceof Error ? error : { error: String(error) },
    );

    if (error instanceof Error) {
      if (error.message === "Not authorized to delete this progress update") {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      if (error.message === "Progress update not found") {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
