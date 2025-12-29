/**
 * Client-side image upload utilities for R2
 */

interface PresignedUrlResponse {
  fullSize: {
    uploadUrl: string;
    objectKey: string;
    publicUrl: string;
  };
  thumbnail: {
    uploadUrl: string;
    objectKey: string;
    publicUrl: string;
  };
}

interface ServerUploadResponse {
  fullSizeUrl: string;
  fullSizeKey: string;
  thumbnailUrl: string;
  thumbnailKey: string;
}

/**
 * Check if file is HEIC/HEIF
 */
function isHeicFile(file: File): boolean {
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    file.name.toLowerCase().endsWith(".heic") ||
    file.name.toLowerCase().endsWith(".heif")
  );
}

/**
 * Upload image via server (for HEIC or any image)
 * Server handles conversion, compression, and R2 upload
 */
async function uploadViaServer(
  file: File,
  context: "profile" | "progress",
): Promise<ServerUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("context", context);

  const response = await fetch("/api/v1/uploads/image", {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Upload failed" }));
    throw new Error(error.error || "Failed to upload image");
  }

  return response.json();
}

/**
 * Compress image to a reasonable size for full upload
 */
export async function compressImage(
  file: File,
  maxWidth = 1920,
  maxHeight = 1920,
  quality = 0.85,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Validate file type
    if (!file.type.startsWith("image/")) {
      reject(new Error("File is not an image"));
      return;
    }

    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      reject(new Error("Failed to get canvas context"));
      return;
    }

    img.onload = () => {
      let { width, height } = img;

      // Calculate new dimensions while maintaining aspect ratio
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Failed to compress image"));
            return;
          }
          // Clean up object URL
          URL.revokeObjectURL(img.src);
          resolve(blob);
        },
        "image/jpeg",
        quality,
      );
    };

    img.onerror = (error) => {
      console.error("Image load error:", error);
      URL.revokeObjectURL(img.src);
      reject(new Error("Failed to load image"));
    };

    img.src = URL.createObjectURL(file);
  });
}

/**
 * Generate thumbnail (smaller, lower quality)
 */
export async function generateThumbnail(
  file: File,
  maxWidth = 400,
  maxHeight = 400,
  quality = 0.75,
): Promise<Blob> {
  return compressImage(file, maxWidth, maxHeight, quality);
}

/**
 * Get presigned upload URLs from API
 */
export async function getPresignedUrls(
  fileName: string,
  fileType: string,
  context: "profile" | "progress",
): Promise<PresignedUrlResponse> {
  const response = await fetch("/api/v1/uploads/presigned-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ fileName, fileType, context }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to get upload URL" }));
    throw new Error(error.error || "Failed to get upload URL");
  }

  return response.json();
}

/**
 * Upload blob directly to R2 using presigned URL
 */
export async function uploadToR2(
  presignedUrl: string,
  blob: Blob,
  fileType: string,
): Promise<void> {
  const response = await fetch(presignedUrl, {
    method: "PUT",
    body: blob,
    headers: {
      "Content-Type": fileType,
    },
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`);
  }
}

/**
 * Complete upload flow
 * - HEIC/HEIF: Upload to server for conversion
 * - Other formats: Client-side compression + direct R2 upload
 */
export async function uploadImageToR2(
  file: File,
  context: "profile" | "progress",
): Promise<{
  fullSizeUrl: string;
  fullSizeKey: string;
  thumbnailUrl: string;
  thumbnailKey: string;
}> {
  try {
    // Check if HEIC - route to server
    if (isHeicFile(file)) {
      console.log("HEIC detected - using server-side conversion");
      const result = await uploadViaServer(file, context);
      return {
        fullSizeUrl: result.fullSizeUrl,
        fullSizeKey: result.fullSizeKey,
        thumbnailUrl: result.thumbnailUrl,
        thumbnailKey: result.thumbnailKey,
      };
    }

    // Non-HEIC: Use client-side compression + presigned URL
    console.log("Standard image - using client-side compression");

    // 1. Compress images
    const [fullSizeBlob, thumbnailBlob] = await Promise.all([
      compressImage(file),
      generateThumbnail(file),
    ]);

    // 2. Get presigned URLs
    const urls = await getPresignedUrls(file.name, file.type, context);

    // 3. Upload both to R2
    await Promise.all([
      uploadToR2(urls.fullSize.uploadUrl, fullSizeBlob, file.type),
      uploadToR2(urls.thumbnail.uploadUrl, thumbnailBlob, file.type),
    ]);

    // 4. Return public URLs and keys
    return {
      fullSizeUrl: urls.fullSize.publicUrl,
      fullSizeKey: urls.fullSize.objectKey,
      thumbnailUrl: urls.thumbnail.publicUrl,
      thumbnailKey: urls.thumbnail.objectKey,
    };
  } catch (error) {
    console.error("Image upload error:", error);
    if (error instanceof Error) {
      throw new Error(`Upload failed: ${error.message}`);
    }
    throw new Error("Upload failed: Unknown error");
  }
}
