#!/usr/bin/env tsx

/**
 * Migration script: Migrate Google OAuth profile images to R2
 *
 * This script:
 * 1. Finds all users with googleusercontent.com profile images
 * 2. Downloads each image from Google
 * 3. Uploads to R2 (full size + thumbnail)
 * 4. Updates the user record with objectKey and new R2 URL
 *
 * Usage: pnpm tsx scripts/migrate-google-profile-images.ts
 */

import { PrismaClient } from "@prisma/client";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import {
  getR2Client,
  getR2BucketName,
  getPublicUrl,
  generateObjectKey,
  getThumbnailKey,
} from "../src/lib/r2";
import sharp from "sharp";

const prisma = new PrismaClient();

async function downloadImage(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download image: ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function processImage(imageBuffer: Buffer, size: number): Promise<Buffer> {
  return sharp(imageBuffer)
    .resize(size, size, { fit: "cover", position: "center" })
    .jpeg({ quality: size === 400 ? 80 : 70 })
    .toBuffer();
}

async function migrateGoogleImages() {
  console.log("🚀 Starting Google profile image migration...\n");

  try {
    const r2Client = getR2Client();
    const bucketName = getR2BucketName();

    // Find all users with googleusercontent.com images (not yet migrated)
    const usersWithGoogleImages = await prisma.user.findMany({
      where: {
        AND: [
          {
            image: {
              contains: "googleusercontent.com",
            },
          },
          {
            imageObjectKey: null,
          },
        ],
      },
      select: {
        id: true,
        username: true,
        email: true,
        image: true,
      },
    });

    console.log(`📊 Found ${usersWithGoogleImages.length} users with Google profile images\n`);

    if (usersWithGoogleImages.length === 0) {
      console.log("✅ No users to migrate!");
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    for (const user of usersWithGoogleImages) {
      try {
        console.log(`📸 Migrating user: ${user.username || user.email} (${user.id})`);

        if (!user.image) {
          console.log("   ⚠️  No image found, skipping");
          continue;
        }

        // Download image from Google
        console.log("   ⬇️  Downloading from Google...");
        const imageBuffer = await downloadImage(user.image);

        // Generate object keys
        const objectKey = generateObjectKey(user.id, "profile.jpg", "profile");
        const thumbnailKey = getThumbnailKey(objectKey);

        // Process full-size image
        console.log("   🔄 Processing full-size image...");
        const fullSizeImage = await processImage(imageBuffer, 400);

        // Generate thumbnail
        console.log("   🔄 Generating thumbnail...");
        const thumbnail = await processImage(imageBuffer, 100);

        // Upload full-size to R2
        console.log("   ☁️  Uploading full-size to R2...");
        await r2Client.send(
          new PutObjectCommand({
            Bucket: bucketName,
            Key: objectKey,
            Body: fullSizeImage,
            ContentType: "image/jpeg",
          }),
        );

        // Upload thumbnail to R2
        console.log("   ☁️  Uploading thumbnail to R2...");
        await r2Client.send(
          new PutObjectCommand({
            Bucket: bucketName,
            Key: thumbnailKey,
            Body: thumbnail,
            ContentType: "image/jpeg",
          }),
        );

        // Get public URLs
        const publicUrl = getPublicUrl(objectKey);
        const thumbnailUrl = getPublicUrl(thumbnailKey);

        // Update user record
        console.log("   💾 Updating database...");
        await prisma.user.update({
          where: { id: user.id },
          data: {
            image: publicUrl, // Update to R2 public URL
            imageObjectKey: objectKey,
          },
        });

        console.log(`   ✅ Migrated successfully!`);
        console.log(`      Full size: ${publicUrl}`);
        console.log(`      Thumbnail: ${thumbnailUrl}\n`);
        successCount++;
      } catch (error) {
        console.error(`   ❌ Error migrating user ${user.id}:`, error);
        errorCount++;
      }
    }

    console.log("\n📊 Migration Summary:");
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ❌ Failed: ${errorCount}`);
    console.log(`   📦 Total: ${usersWithGoogleImages.length}`);
  } catch (error) {
    console.error("💥 Fatal error during migration:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
migrateGoogleImages()
  .then(() => {
    console.log("\n🎉 Migration complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Migration failed:", error);
    process.exit(1);
  });
