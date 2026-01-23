import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { createCellImageSchema } from "@/lib/validations/bingo";
import { ActivityService } from "@/lib/services/activity.service";
import { ProgressUpdateService } from "@/lib/services/progress-update.service";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * POST /api/v1/bingo/cells/:cellId/images
 * Create a new progress image for a cell
 *
 * NOTE: This endpoint now double-writes to ProgressUpdate for migration.
 * New code should use POST /api/v1/bingo/cells/:cellId/progress-updates instead.
 */
export async function POST(request: NextRequest, context: { params: Promise<{ cellId: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    // Rate limit: 20 image uploads per hour
    const rateLimitResult = checkRateLimit(user.id, "IMAGE_UPLOAD");
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt);
    }

    const params = await context.params;
    const { cellId } = params;

    // Check ownership and get cell data
    const cellWithCard = await BingoRepository.findCellByIdWithCard(cellId);
    if (!cellWithCard || cellWithCard.card.userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Parse and validate body
    const body = await request.json();
    const validatedData = createCellImageSchema.parse(body);

    // DOUBLE-WRITE: Create ProgressUpdate with single photo
    // This replaces the old BingoCellImage + FeedItem creation
    const progressUpdate = await ProgressUpdateService.createProgressUpdate({
      cellId,
      actorId: user.id,
      photos: [
        {
          url: validatedData.url,
          objectKey: validatedData.objectKey,
          thumbnailUrl: validatedData.thumbnailUrl,
          alt: validatedData.alt,
        },
      ],
    });

    // Return the first photo from the progress update as the "image" for backwards compat
    const cellImage = progressUpdate.photos[0];

    // Legacy: Also emit activity event (ProgressUpdateService already does this, but keeping for safety)
    if (cellWithCard.label && cellWithCard.label.trim()) {
      const allImages = await BingoRepository.findCellImages(cellId);
      const imageUrls = allImages.map((img) => img.thumbnailUrl || img.url);

      await ActivityService.emitPhotosEvent({
        actorId: user.id,
        cardId: cellWithCard.card.id,
        cellId,
        cellLabel: cellWithCard.label,
        photoCount: 1,
        imageUrls,
      });
    }

    return NextResponse.json({ image: cellImage, progressUpdate }, { status: 201 });
  } catch (error: unknown) {
    log.error(
      "Error creating cell image",
      error instanceof Error ? error : { error: String(error) },
    );

    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Invalid input", details: error }, { status: 400 });
    }

    // Handle Prisma errors specifically
    if (error && typeof error === "object" && "code" in error) {
      const prismaError = error as { code: string; meta?: Record<string, unknown> };

      if (prismaError.code === "P2000") {
        return NextResponse.json(
          { error: "Image is too large. Please upload a smaller image (under 2MB recommended)." },
          { status: 400 },
        );
      }
    }

    return NextResponse.json(
      { error: "Failed to upload image. Please try again." },
      { status: 500 },
    );
  }
}

/**
 * GET /api/v1/bingo/cells/:cellId/images
 * Get all progress images for a cell
 */
export async function GET(request: NextRequest, context: { params: Promise<{ cellId: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { cellId } = params;

    // Check ownership
    const isOwner = await BingoRepository.isCellOwner(cellId, user.id);
    if (!isOwner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Get images
    const images = await BingoRepository.findCellImages(cellId);

    return NextResponse.json({ images });
  } catch (error: unknown) {
    log.error(
      "Error fetching cell images",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
