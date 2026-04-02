import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { createProgressUpdateSchema } from "@/lib/validations/progress-update";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";
import { ZodError } from "zod";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.progressUpdate;

/**
 * POST /api/v1/bingo/cells/:cellId/progress-updates
 * Create a new progress update with multiple photos
 */
export async function POST(request: NextRequest, context: { params: Promise<{ cellId: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    // Rate limit: 20 uploads per hour
    const rateLimitResult = checkRateLimit(user.id, "IMAGE_UPLOAD");
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt);
    }

    const params = await context.params;
    const { cellId } = params;

    // Check ownership
    const cellWithCard = await BingoRepository.findCellByIdWithCard(cellId);
    if (!cellWithCard || cellWithCard.card.userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Parse and validate body
    const body = await request.json();
    const validatedData = createProgressUpdateSchema.parse(body);

    // If marking as complete, update the cell first
    if (validatedData.markAsComplete && !cellWithCard.completedAt) {
      await BingoRepository.updateCell(cellId, { completedAt: new Date() });
    }

    // Create progress update
    const progressUpdate = await ProgressUpdateService.createProgressUpdate({
      cellId,
      actorId: user.id,
      caption: validatedData.caption,
      visibility: validatedData.visibility as "PRIVATE" | "FRIENDS" | "EVERYONE",
      markAsComplete: validatedData.markAsComplete,
      photos: validatedData.photos,
    });

    return NextResponse.json({ progressUpdate }, { status: 201 });
  } catch (error: unknown) {
    log.error(
      "Error creating progress update",
      error instanceof Error ? error : { error: String(error) },
    );

    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Invalid input", details: error.issues }, { status: 400 });
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Failed to create progress update" }, { status: 500 });
  }
}

/**
 * GET /api/v1/bingo/cells/:cellId/progress-updates
 * Get progress updates for a cell (paginated)
 */
export async function GET(request: NextRequest, context: { params: Promise<{ cellId: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { cellId } = params;

    // Get query params
    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor") || undefined;
    const limit = Math.min(parseInt(searchParams.get("limit") || "10", 10), 50);

    // Get progress updates (respects visibility)
    const progressUpdates = await ProgressUpdateService.getProgressUpdatesForCell(
      cellId,
      user.id,
      { cursor, limit: limit + 1 }, // Fetch one extra to check if there's more
    );

    // Check if there are more results
    const hasMore = progressUpdates.length > limit;
    const items = hasMore ? progressUpdates.slice(0, -1) : progressUpdates;
    const nextCursor = hasMore ? items[items.length - 1].createdAt : null;

    return NextResponse.json({
      progressUpdates: items,
      nextCursor,
      hasMore,
    });
  } catch (error: unknown) {
    log.error(
      "Error fetching progress updates",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
