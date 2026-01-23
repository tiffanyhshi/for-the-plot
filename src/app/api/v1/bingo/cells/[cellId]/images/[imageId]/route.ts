import { NextRequest, NextResponse } from "next/server";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { r2Client, R2_BUCKET_NAME } from "@/lib/r2";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * DELETE /api/v1/bingo/cells/:cellId/images/:imageId
 * Delete a progress image from a cell
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ cellId: string; imageId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { cellId, imageId } = params;

    // Check ownership
    const cellWithCard = await BingoRepository.findCellByIdWithCard(cellId);
    if (!cellWithCard || cellWithCard.card.userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Verify the image belongs to this cell and get objectKey
    const image = await BingoRepository.findCellImageById(imageId);
    if (!image || image.cellId !== cellId) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // Delete from R2 if objectKey exists (new R2 images)
    if (image.objectKey) {
      try {
        await r2Client.send(
          new DeleteObjectCommand({
            Bucket: R2_BUCKET_NAME,
            Key: image.objectKey,
          }),
        );
        log.info("Deleted R2 object", { objectKey: image.objectKey });
      } catch (r2Error) {
        log.error(
          "Failed to delete from R2",
          r2Error instanceof Error ? r2Error : { error: String(r2Error) },
        );
        // Continue with database deletion even if R2 delete fails
      }
    }

    // Delete the database record
    await BingoRepository.deleteCellImage(imageId);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    log.error(
      "Error deleting cell image",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
