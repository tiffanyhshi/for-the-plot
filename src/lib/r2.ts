import { S3Client } from "@aws-sdk/client-s3";

// R2 Configuration
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;

if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
  throw new Error("Missing R2 configuration. Please set R2_* environment variables.");
}

// Create S3-compatible client for R2
export const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

// R2 public URL base
export const R2_PUBLIC_URL = `https://pub-${R2_ACCOUNT_ID}.r2.dev`;
export { R2_BUCKET_NAME };

/**
 * Generate object key for uploaded file
 */
export function generateObjectKey(
  userId: string,
  fileName: string,
  context: "profile" | "progress",
): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const ext = fileName.split(".").pop() || "jpg";
  const sanitizedExt = ext.toLowerCase().replace(/[^a-z0-9]/g, "");

  return `images/${context}/${userId}/${timestamp}-${random}.${sanitizedExt}`;
}

/**
 * Get public URL for an object key
 */
export function getPublicUrl(objectKey: string): string {
  return `${R2_PUBLIC_URL}/${objectKey}`;
}

/**
 * Generate thumbnail object key from original key
 */
export function getThumbnailKey(objectKey: string): string {
  const lastDot = objectKey.lastIndexOf(".");
  if (lastDot === -1) return `${objectKey}_thumb`;
  return `${objectKey.substring(0, lastDot)}_thumb${objectKey.substring(lastDot)}`;
}
