import { S3Client } from "@aws-sdk/client-s3";

// R2 Configuration - lazy loaded to avoid build-time errors
let _r2Client: S3Client | null = null;

function ensureR2Config() {
  const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
  const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
  const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
  const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;

  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
    throw new Error(
      "Missing R2 configuration. Please set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME environment variables.",
    );
  }

  return { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME };
}

// Lazy-load R2 client (only created when actually used at runtime)
export function getR2Client(): S3Client {
  if (!_r2Client) {
    const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = ensureR2Config();

    _r2Client = new S3Client({
      region: "auto",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return _r2Client;
}

// Export for backwards compatibility (but these will be checked at runtime now)
export const r2Client = new Proxy({} as S3Client, {
  get(_target, prop) {
    return getR2Client()[prop as keyof S3Client];
  },
});

export function getR2BucketName(): string {
  const { R2_BUCKET_NAME } = ensureR2Config();
  return R2_BUCKET_NAME;
}

export function getR2PublicUrl(): string {
  const url = process.env.R2_PUBLIC_URL;
  if (!url) {
    throw new Error(
      "R2_PUBLIC_URL is not configured. Please set it in your environment variables.",
    );
  }
  return url;
}

// Legacy exports - will throw at runtime if not configured
export const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || "";
export const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL || "";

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
  const publicUrl = getR2PublicUrl();
  return `${publicUrl}/${objectKey}`;
}

/**
 * Generate thumbnail object key from original key
 */
export function getThumbnailKey(objectKey: string): string {
  const lastDot = objectKey.lastIndexOf(".");
  if (lastDot === -1) return `${objectKey}_thumb`;
  return `${objectKey.substring(0, lastDot)}_thumb${objectKey.substring(lastDot)}`;
}
