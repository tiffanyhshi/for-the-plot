import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { updateCellSchema } from "@/lib/validations/bingo";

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
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

    // Verify cell ownership through card
    const isOwner = await BingoRepository.isCellOwner(cellId, user.id);
    if (!isOwner) {
      return NextResponse.json(
        { error: "Cell not found or unauthorized" },
        { status: 404 },
      );
    }

    // Get the cell to check if it's the free space
    const cell = await BingoRepository.findCellById(cellId);
    if (cell?.index === 12) {
      return NextResponse.json(
        { error: "Cannot edit the free space" },
        { status: 403 },
      );
    }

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
    const updatedCell = await BingoRepository.updateCell(
      cellId,
      updates,
    );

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
    console.error("Error updating bingo cell:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

