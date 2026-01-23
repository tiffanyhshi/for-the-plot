#!/usr/bin/env tsx
/**
 * Backfill Progress Updates from existing BingoCellImage and FeedItem data
 *
 * This script is 100% ADDITIVE - it does NOT delete or modify any existing data.
 * It only CREATES new ProgressUpdate records from existing data.
 *
 * Strategy:
 * 1. Get all BingoCellImage records grouped by cellId
 * 2. Within each cell, group images by 10-minute time windows
 * 3. For each group, create a ProgressUpdate
 * 4. Create ProgressUpdatePhoto records linked to original BingoCellImage
 * 5. Find corresponding FeedItem (PHOTOS_ADDED, same cell, overlapping time)
 * 6. Copy comments and reactions from FeedItem to ProgressUpdate
 *
 * Usage:
 *   pnpm tsx scripts/backfill-progress-updates.ts           # Dry run (no writes)
 *   pnpm tsx scripts/backfill-progress-updates.ts --execute # Actually run
 */

import { PrismaClient, ProgressUpdateVisibility } from "@prisma/client";

const prisma = new PrismaClient();

const GROUPING_WINDOW_MINUTES = 10;
const DRY_RUN = !process.argv.includes("--execute");

interface ImageGroup {
  images: Array<{
    id: string;
    url: string;
    objectKey: string | null;
    thumbnailUrl: string | null;
    alt: string | null;
    createdAt: Date;
  }>;
  windowStart: Date;
  windowEnd: Date;
}

async function backfillProgressUpdates() {
  console.log("🚀 Starting Progress Updates backfill...\n");

  if (DRY_RUN) {
    console.log("⚠️  DRY RUN MODE - No data will be written");
    console.log("   Run with --execute to actually create records\n");
  } else {
    console.log("🔥 EXECUTE MODE - Will create records\n");
  }

  try {
    // Get all cells with their images and card info
    const cellsWithImages = await prisma.bingoCell.findMany({
      where: {
        progressImages: {
          some: {}, // Has at least one image
        },
      },
      include: {
        progressImages: {
          orderBy: { createdAt: "asc" },
        },
        card: {
          include: {
            user: {
              select: { id: true, username: true },
            },
          },
        },
        // Check if already has progress updates
        progressUpdates: {
          select: { id: true },
        },
      },
    });

    console.log(`Found ${cellsWithImages.length} cells with progress images\n`);

    let totalProgressUpdates = 0;
    let totalPhotos = 0;
    let totalCommentsCopied = 0;
    let totalReactionsCopied = 0;
    let skippedCells = 0;

    for (const cell of cellsWithImages) {
      // Skip cells that already have progress updates (already backfilled)
      if (cell.progressUpdates.length > 0) {
        console.log(
          `  ⏭️  Skipping cell "${cell.label}" - already has ${cell.progressUpdates.length} progress updates`,
        );
        skippedCells++;
        continue;
      }

      console.log(
        `\n📦 Processing cell: "${cell.label || "(unlabeled)"}" (${cell.progressImages.length} images)`,
      );
      console.log(`   User: @${cell.card.user.username || cell.card.user.id}`);

      // Group images by 10-minute windows
      const imageGroups = groupImagesByTimeWindow(cell.progressImages);
      console.log(`   Grouped into ${imageGroups.length} progress update(s)`);

      for (const group of imageGroups) {
        // Find corresponding FeedItem
        const feedItem = await findMatchingFeedItem(
          cell.card.user.id,
          cell.id,
          group.windowStart,
          group.windowEnd,
        );

        if (!DRY_RUN) {
          // Create ProgressUpdate
          const progressUpdate = await prisma.progressUpdate.create({
            data: {
              cellId: cell.id,
              actorId: cell.card.user.id,
              caption: null, // No caption in legacy data
              visibility: ProgressUpdateVisibility.FRIENDS, // Default
              summary: `added ${group.images.length} ${group.images.length === 1 ? "photo" : "photos"} to goal '${cell.label || "untitled"}'`,
              cellLabel: cell.label || "untitled",
              cardId: cell.card.id,
              legacyFeedItemId: feedItem?.id || null,
              createdAt: group.images[0].createdAt, // Use first image's timestamp
            },
          });

          // Create ProgressUpdatePhotos linked to original BingoCellImages
          for (let i = 0; i < group.images.length; i++) {
            const img = group.images[i];
            await prisma.progressUpdatePhoto.create({
              data: {
                progressUpdateId: progressUpdate.id,
                url: img.url,
                objectKey: img.objectKey,
                thumbnailUrl: img.thumbnailUrl,
                alt: img.alt,
                displayOrder: i,
                legacyCellImageId: img.id, // Link to original!
                createdAt: img.createdAt,
              },
            });
            totalPhotos++;
          }

          // Copy comments from FeedItem (if found)
          if (feedItem) {
            const comments = await prisma.feedComment.findMany({
              where: { feedItemId: feedItem.id },
            });

            for (const comment of comments) {
              await prisma.progressUpdateComment.create({
                data: {
                  progressUpdateId: progressUpdate.id,
                  authorId: comment.authorId,
                  body: comment.body,
                  legacyFeedCommentId: comment.id,
                  createdAt: comment.createdAt,
                },
              });
              totalCommentsCopied++;
            }

            // Copy reactions from FeedItem
            const reactions = await prisma.feedReaction.findMany({
              where: { feedItemId: feedItem.id },
            });

            for (const reaction of reactions) {
              await prisma.progressUpdateReaction.create({
                data: {
                  progressUpdateId: progressUpdate.id,
                  userId: reaction.userId,
                  type: "CONGRATS",
                  legacyFeedReactionId: reaction.id,
                  createdAt: reaction.createdAt,
                },
              });
              totalReactionsCopied++;
            }
          }

          totalProgressUpdates++;
        } else {
          // Dry run - just count
          totalProgressUpdates++;
          totalPhotos += group.images.length;

          if (feedItem) {
            const commentCount = await prisma.feedComment.count({
              where: { feedItemId: feedItem.id },
            });
            const reactionCount = await prisma.feedReaction.count({
              where: { feedItemId: feedItem.id },
            });
            totalCommentsCopied += commentCount;
            totalReactionsCopied += reactionCount;
          }
        }

        console.log(
          `     ✓ Group: ${group.images.length} photos, FeedItem: ${feedItem ? "linked" : "not found"}`,
        );
      }
    }

    console.log("\n" + "=".repeat(60));
    console.log("\n✅ Backfill complete!\n");
    console.log(`   Cells processed: ${cellsWithImages.length - skippedCells}`);
    console.log(`   Cells skipped (already backfilled): ${skippedCells}`);
    console.log(
      `   Progress Updates ${DRY_RUN ? "would be" : ""} created: ${totalProgressUpdates}`,
    );
    console.log(`   Photos ${DRY_RUN ? "would be" : ""} linked: ${totalPhotos}`);
    console.log(`   Comments ${DRY_RUN ? "would be" : ""} copied: ${totalCommentsCopied}`);
    console.log(`   Reactions ${DRY_RUN ? "would be" : ""} copied: ${totalReactionsCopied}`);

    if (DRY_RUN) {
      console.log("\n⚠️  This was a DRY RUN. Run with --execute to create records.");
    }
  } catch (error) {
    console.error("\n❌ Error during backfill:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Group images into time windows (10 minutes)
 */
function groupImagesByTimeWindow(
  images: Array<{
    id: string;
    url: string;
    objectKey: string | null;
    thumbnailUrl: string | null;
    alt: string | null;
    createdAt: Date;
  }>,
): ImageGroup[] {
  if (images.length === 0) return [];

  const groups: ImageGroup[] = [];
  let currentGroup: ImageGroup | null = null;

  for (const image of images) {
    if (!currentGroup) {
      // Start first group
      currentGroup = {
        images: [image],
        windowStart: image.createdAt,
        windowEnd: new Date(image.createdAt.getTime() + GROUPING_WINDOW_MINUTES * 60 * 1000),
      };
    } else if (image.createdAt <= currentGroup.windowEnd) {
      // Add to current group
      currentGroup.images.push(image);
      // Extend window end if needed
      const newEnd = new Date(image.createdAt.getTime() + GROUPING_WINDOW_MINUTES * 60 * 1000);
      if (newEnd > currentGroup.windowEnd) {
        currentGroup.windowEnd = newEnd;
      }
    } else {
      // Start new group
      groups.push(currentGroup);
      currentGroup = {
        images: [image],
        windowStart: image.createdAt,
        windowEnd: new Date(image.createdAt.getTime() + GROUPING_WINDOW_MINUTES * 60 * 1000),
      };
    }
  }

  // Don't forget the last group
  if (currentGroup) {
    groups.push(currentGroup);
  }

  return groups;
}

/**
 * Find a FeedItem that matches this image group
 */
async function findMatchingFeedItem(
  actorId: string,
  cellId: string,
  windowStart: Date,
  windowEnd: Date,
) {
  // Look for PHOTOS_ADDED feed items on this cell within the time window
  // Expand window slightly to account for timing differences
  const expandedStart = new Date(windowStart.getTime() - 60 * 1000); // 1 min before
  const expandedEnd = new Date(windowEnd.getTime() + 60 * 1000); // 1 min after

  return prisma.feedItem.findFirst({
    where: {
      actorId,
      cellId,
      type: "PHOTOS_ADDED",
      createdAt: {
        gte: expandedStart,
        lte: expandedEnd,
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}

// Run the backfill
backfillProgressUpdates()
  .then(() => {
    console.log("\n👋 Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
