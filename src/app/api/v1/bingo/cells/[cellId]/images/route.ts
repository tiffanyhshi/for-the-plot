import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { createCellImageSchema } from "@/lib/validations/bingo";
import { ActivityService } from "@/lib/services/activity.service";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";

/**
 * POST /api/v1/bingo/cells/:cellId/images
 * Create a new progress image for a cell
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

    // Create image
    const cellImage = await BingoRepository.createCellImage({
      cellId,
      ...validatedData,
    });

    // Emit activity event if cell has a label
    if (cellWithCard.label && cellWithCard.label.trim()) {
      // Get all images for this cell including the new one
      const allImages = await BingoRepository.findCellImages(cellId);
      // Use thumbnail URLs for feed (or full size if thumbnail not available)
      const imageUrls = allImages.map((img) => img.thumbnailUrl || img.url);

      await ActivityService.emitPhotosEvent({
        actorId: user.id,
        cardId: cellWithCard.card.id,
        cellId,
        cellLabel: cellWithCard.label,
        photoCount: 1,
        imageUrls, // Include all image URLs
      });
    }

    return NextResponse.json({ image: cellImage }, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating cell image:", error);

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
    console.error("Error fetching cell images:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
