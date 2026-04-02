import { PutObjectCommand } from "@aws-sdk/client-s3";
import {
  getR2Client,
  getR2BucketName,
  getPublicUrl,
  generateObjectKey,
  getThumbnailKey,
} from "./r2";
import sharp from "sharp";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.auth;

/**
 * Download and upload profile image to R2
 * Used during OAuth sign-in to migrate external profile images to R2
 */
export async function uploadProfileImageToR2(
  imageUrl: string,
  userId: string,
): Promise<{ r2Url: string; objectKey: string } | null> {
  try {
    // Download image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      log.error("Failed to download profile image", {
        status: response.status,
        statusText: response.statusText,
      });
      return null;
    }
    const arrayBuffer = await response.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Process full-size image (400x400)
    const fullSizeImage = await sharp(imageBuffer)
      .resize(400, 400, { fit: "cover", position: "center" })
      .jpeg({ quality: 80 })
      .toBuffer();

    // Process thumbnail (100x100)
    const thumbnail = await sharp(imageBuffer)
      .resize(100, 100, { fit: "cover", position: "center" })
      .jpeg({ quality: 70 })
      .toBuffer();

    // Generate object keys
    const objectKey = generateObjectKey(userId, "profile.jpg", "profile");
    const thumbnailKey = getThumbnailKey(objectKey);

    // Upload to R2
    const r2Client = getR2Client();
    const bucketName = getR2BucketName();

    await r2Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
        Body: fullSizeImage,
        ContentType: "image/jpeg",
      }),
    );

    await r2Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: thumbnailKey,
        Body: thumbnail,
        ContentType: "image/jpeg",
      }),
    );

    const publicUrl = getPublicUrl(objectKey);

    return { r2Url: publicUrl, objectKey };
  } catch (error) {
    log.error(
      "Error uploading profile image to R2",
      error instanceof Error ? error : { error: String(error) },
    );
    return null;
  }
}
