#!/usr/bin/env tsx

/**
 * Migration script: Convert base64 user profile images to R2 object keys
 *
 * This script:
 * 1. Finds all users with base64 profile images (image starts with "data:")
 * 2. Uploads each image to R2
 * 3. Updates the user record with objectKey and keeps the URL for backwards compatibility
 *
 * Usage: pnpm tsx scripts/migrate-user-profile-images.ts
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

async function compressImage(base64Data: string): Promise<Buffer> {
  const base64Image = base64Data.split(",")[1];
  const imageBuffer = Buffer.from(base64Image, "base64");

  return sharp(imageBuffer)
    .resize(400, 400, { fit: "cover", position: "center" })
    .jpeg({ quality: 80 })
    .toBuffer();
}

async function generateThumbnail(base64Data: string): Promise<Buffer> {
  const base64Image = base64Data.split(",")[1];
  const imageBuffer = Buffer.from(base64Image, "base64");

  return sharp(imageBuffer)
    .resize(100, 100, { fit: "cover", position: "center" })
    .jpeg({ quality: 70 })
    .toBuffer();
}

async function migrateUserImages() {
  console.log("🚀 Starting user profile image migration...\n");

  try {
    // Get R2 client and bucket name
    const r2Client = getR2Client();
    const bucketName = getR2BucketName();

    // Find all users with base64 images (not yet migrated)
    const usersWithBase64Images = await prisma.user.findMany({
      where: {
        image: {
          startsWith: "data:",
        },
        imageObjectKey: null, // Not yet migrated
      },
      select: {
        id: true,
        username: true,
        email: true,
        image: true,
      },
    });

    console.log(`📊 Found ${usersWithBase64Images.length} users with base64 profile images\n`);

    if (usersWithBase64Images.length === 0) {
      console.log("✅ No users to migrate!");
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    for (const user of usersWithBase64Images) {
      try {
        console.log(`📸 Migrating user: ${user.username || user.email} (${user.id})`);

        if (!user.image) {
          console.log("   ⚠️  No image found, skipping");
          continue;
        }

        // Generate object keys
        const objectKey = generateObjectKey(user.id, "profile.jpg", "profile");
        const thumbnailKey = getThumbnailKey(objectKey);

        // Compress full-size image
        console.log("   🔄 Compressing full-size image...");
        const compressedImage = await compressImage(user.image);

        // Generate thumbnail
        console.log("   🔄 Generating thumbnail...");
        const thumbnail = await generateThumbnail(user.image);

        // Upload full-size to R2
        console.log("   ☁️  Uploading full-size to R2...");
        await r2Client.send(
          new PutObjectCommand({
            Bucket: bucketName,
            Key: objectKey,
            Body: compressedImage,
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
    console.log(`   📦 Total: ${usersWithBase64Images.length}`);
  } catch (error) {
    console.error("💥 Fatal error during migration:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
migrateUserImages()
  .then(() => {
    console.log("\n🎉 Migration complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Migration failed:", error);
    process.exit(1);
  });
