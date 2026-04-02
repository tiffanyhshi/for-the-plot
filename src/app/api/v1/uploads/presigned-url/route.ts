import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireAuth } from "@/lib/auth-helpers";
import {
  r2Client,
  R2_BUCKET_NAME,
  generateObjectKey,
  getPublicUrl,
  getThumbnailKey,
} from "@/lib/r2";
import { z } from "zod";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "uploads/presigned-url" });

const presignedUrlSchema = z.object({
  fileName: z.string().min(1).max(255),
  fileType: z.string().regex(/^image\/(jpeg|jpg|png|gif|webp|heic|heif)$/i),
  context: z.enum(["profile", "progress"]),
});

/**
 * POST /api/v1/uploads/presigned-url
 * Generate presigned upload URLs for direct browser → R2 upload
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    // Parse and validate request
    const body = await request.json();
    const validation = presignedUrlSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues },
        { status: 400 },
      );
    }

    const { fileName, fileType, context } = validation.data;

    // Generate object keys
    const fullSizeKey = generateObjectKey(user.id, fileName, context);
    const thumbnailKey = getThumbnailKey(fullSizeKey);

    // Generate presigned URLs (valid for 5 minutes)
    const fullSizeUploadUrl = await getSignedUrl(
      r2Client,
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: fullSizeKey,
        ContentType: fileType,
      }),
      { expiresIn: 300 }, // 5 minutes
    );

    const thumbnailUploadUrl = await getSignedUrl(
      r2Client,
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: thumbnailKey,
        ContentType: fileType,
      }),
      { expiresIn: 300 }, // 5 minutes
    );

    return NextResponse.json({
      fullSize: {
        uploadUrl: fullSizeUploadUrl,
        objectKey: fullSizeKey,
        publicUrl: getPublicUrl(fullSizeKey),
      },
      thumbnail: {
        uploadUrl: thumbnailUploadUrl,
        objectKey: thumbnailKey,
        publicUrl: getPublicUrl(thumbnailKey),
      },
    });
  } catch (error: unknown) {
    log.error(
      "Error generating presigned URL",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to generate upload URL" }, { status: 500 });
  }
}
