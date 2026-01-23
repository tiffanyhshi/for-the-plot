import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { updateCellSchema } from "@/lib/validations/bingo";
import { ActivityService } from "@/lib/services/activity.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * PATCH /api/v1/bingo/cells/[cellId]
 * Update a bingo cell's label, description, or image
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ cellId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { cellId } = await params;
    const body = await request.json();

    // Validate request body
    const validation = updateCellSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0];
      const errorMessage = firstError?.message || "invalid input";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    // Verify cell ownership through card
    const isOwner = await BingoRepository.isCellOwner(cellId, user.id);
    if (!isOwner) {
      return NextResponse.json({ error: "Cell not found or unauthorized" }, { status: 404 });
    }

    // Get the cell to check if it's the free space AND to track changes
    const cellWithCard = await BingoRepository.findCellByIdWithCard(cellId);
    if (!cellWithCard) {
      return NextResponse.json({ error: "Cell not found" }, { status: 404 });
    }

    if (cellWithCard.index === 12) {
      return NextResponse.json({ error: "Cannot edit the free space" }, { status: 403 });
    }

    // Track original state for activity detection
    const originalLabel = cellWithCard.label;
    const originalCompletedAt = cellWithCard.completedAt;

    // Transform data for repository (convert ISO string to Date if present)
    const updates: {
      label?: string;
      description?: string | null;
      imageId?: string | null;
      completedAt?: Date | null;
      completionNote?: string | null;
    } = {
      ...validation.data,
      completedAt: validation.data.completedAt
        ? new Date(validation.data.completedAt)
        : validation.data.completedAt === null
          ? null
          : undefined,
    };

    // Update the cell using repository
    const updatedCell = await BingoRepository.updateCell(cellId, updates);

    // Emit activity events based on what changed
    const labelChanged = updates.label !== undefined && updates.label !== originalLabel;
    const completedNow = !originalCompletedAt && updatedCell.completedAt;

    // Only emit events if label is not empty (meaningful goal)
    if (updatedCell.label && updatedCell.label.trim()) {
      // Emit goal added/edited event
      if (labelChanged) {
        const isNewGoal = !originalLabel || originalLabel.trim() === "";

        if (isNewGoal) {
          await ActivityService.emitGoalAddedEvent({
            actorId: user.id,
            cardId: cellWithCard.card.id,
            cellId: updatedCell.id,
            cellLabel: updatedCell.label,
          });
        } else {
          await ActivityService.emitGoalEditedEvent({
            actorId: user.id,
            cardId: cellWithCard.card.id,
            cellId: updatedCell.id,
            cellLabel: updatedCell.label,
          });
        }
      }

      // Emit completion event (separate from label changes)
      if (completedNow) {
        await ActivityService.emitCompletedEvent({
          actorId: user.id,
          cardId: cellWithCard.card.id,
          cellId: updatedCell.id,
          cellLabel: updatedCell.label,
        });
      }
    }

    return NextResponse.json({
      cell: {
        id: updatedCell.id,
        index: updatedCell.index,
        label: updatedCell.label,
        description: updatedCell.description,
        image: updatedCell.image
          ? {
              id: updatedCell.image.id,
              url: updatedCell.image.url,
              alt: updatedCell.image.alt,
              width: updatedCell.image.width,
              height: updatedCell.image.height,
            }
          : null,
        updatedAt: updatedCell.updatedAt,
      },
    });
  } catch (error: unknown) {
    log.error(
      "Error updating bingo cell",
      error instanceof Error ? error : { error: String(error) },
    );

    // Handle Prisma errors specifically
    if (error && typeof error === "object" && "code" in error) {
      const prismaError = error as { code: string; meta?: Record<string, unknown> };

      if (prismaError.code === "P2000") {
        return NextResponse.json(
          { error: "Text is too long. Try shortening your goal or description." },
          { status: 400 },
        );
      }

      if (prismaError.code === "P2002") {
        return NextResponse.json({ error: "This value already exists." }, { status: 400 });
      }
    }

    return NextResponse.json({ error: "Failed to update. Please try again." }, { status: 500 });
  }
}
