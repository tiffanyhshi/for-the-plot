import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { requireAuth } from "@/lib/auth-helpers";
import {
  r2Client,
  R2_BUCKET_NAME,
  generateObjectKey,
  getPublicUrl,
  getThumbnailKey,
} from "@/lib/r2";
import sharp from "sharp";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "uploads/image" });

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const SUPPORTED_FORMATS = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
];

/**
 * POST /api/v1/uploads/image
 * Server-side image upload with HEIC conversion, compression, and R2 upload
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    // Parse FormData
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const context = formData.get("context") as string | null;

    // Validation
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!context || !["profile", "progress"].includes(context)) {
      return NextResponse.json({ error: "Invalid context" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File size must be less than 10MB" }, { status: 400 });
    }

    if (!SUPPORTED_FORMATS.includes(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please use JPG, PNG, GIF, WEBP, or HEIC." },
        { status: 400 },
      );
    }

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Process image with Sharp (handles HEIC automatically)
    let sharpInstance = sharp(buffer);

    // Auto-rotate based on EXIF orientation
    sharpInstance = sharpInstance.rotate();

    // Convert to JPEG (handles HEIC conversion)
    const fullSizeBuffer = await sharpInstance.jpeg({ quality: 85, mozjpeg: true }).toBuffer();

    // Create thumbnail (200x200, cover fit)
    const thumbnailBuffer = await sharp(buffer)
      .rotate()
      .resize(200, 200, { fit: "cover", position: "center" })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();

    // Generate object keys
    const fullSizeKey = generateObjectKey(user.id, file.name, context as "profile" | "progress");
    const thumbnailKey = getThumbnailKey(fullSizeKey);

    // Upload to R2
    await Promise.all([
      r2Client.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: fullSizeKey,
          Body: fullSizeBuffer,
          ContentType: "image/jpeg",
        }),
      ),
      r2Client.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: thumbnailKey,
          Body: thumbnailBuffer,
          ContentType: "image/jpeg",
        }),
      ),
    ]);

    // Return public URLs
    return NextResponse.json({
      fullSizeUrl: getPublicUrl(fullSizeKey),
      fullSizeKey,
      thumbnailUrl: getPublicUrl(thumbnailKey),
      thumbnailKey,
    });
  } catch (error: unknown) {
    log.error("Error uploading image", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
