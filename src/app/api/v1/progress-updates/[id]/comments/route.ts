import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { addCommentSchema } from "@/lib/validations/progress-update";
import { ZodError } from "zod";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * POST /api/v1/progress-updates/:id/comments
 * Add a comment to a progress update
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { id: progressUpdateId } = params;

    // Parse and validate body
    const body = await request.json();
    const validatedData = addCommentSchema.parse(body);

    // Add comment
    const comment = await ProgressUpdateService.addComment(
      progressUpdateId,
      user.id,
      validatedData.body,
    );

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error: unknown) {
    log.error("Error adding comment", error instanceof Error ? error : { error: String(error) });

    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Invalid input", details: error.issues }, { status: 400 });
    }

    if (error instanceof Error) {
      if (error.message === "Progress update not found") {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * GET /api/v1/progress-updates/:id/comments
 * Get all comments for a progress update
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { id: progressUpdateId } = params;

    const comments = await ProgressUpdateService.getComments(progressUpdateId);

    return NextResponse.json({ comments });
  } catch (error: unknown) {
    log.error("Error fetching comments", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
