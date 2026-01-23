#!/usr/bin/env tsx
/**
 * Backfill: Convert First Comments to Captions
 *
 * This script finds progress updates where:
 * 1. The actor (owner) was the first commenter
 * 2. The comment was posted within 60 minutes of the progress update
 * 3. The progress update doesn't already have a caption
 *
 * For matching updates, it:
 * - Sets the comment body as the caption
 * - Deletes the comment
 *
 * Usage:
 *   pnpm tsx scripts/backfill-comments-to-captions.ts           # Dry run (no writes)
 *   pnpm tsx scripts/backfill-comments-to-captions.ts --execute # Actually run
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const COMMENT_WINDOW_MINUTES = 60;
const DRY_RUN = !process.argv.includes("--execute");

async function backfillCommentsToCaption() {
  console.log("🚀 Starting comments-to-captions backfill...\n");

  if (DRY_RUN) {
    console.log("⚠️  DRY RUN MODE - No data will be written");
    console.log("   Run with --execute to actually update records\n");
  } else {
    console.log("🔥 EXECUTE MODE - Will update records\n");
  }

  try {
    // Get all progress updates with their comments
    const progressUpdates = await prisma.progressUpdate.findMany({
      include: {
        comments: {
          orderBy: { createdAt: "asc" },
          include: {
            author: {
              select: { id: true, username: true },
            },
          },
        },
        actor: {
          select: { id: true, username: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    console.log(`Found ${progressUpdates.length} total progress updates\n`);

    let convertedCount = 0;
    let skippedHasCaption = 0;
    let skippedNoComments = 0;
    let skippedNotFirstCommenter = 0;
    let skippedOutsideWindow = 0;

    for (const update of progressUpdates) {
      // Skip if already has a caption
      if (update.caption && update.caption.trim().length > 0) {
        skippedHasCaption++;
        continue;
      }

      // Skip if no comments
      if (update.comments.length === 0) {
        skippedNoComments++;
        continue;
      }

      const firstComment = update.comments[0];

      // Skip if first commenter is not the actor (owner)
      if (firstComment.author.id !== update.actorId) {
        skippedNotFirstCommenter++;
        continue;
      }

      // Check if comment was within 60 minutes of the progress update
      const updateTime = update.createdAt.getTime();
      const commentTime = firstComment.createdAt.getTime();
      const diffMinutes = (commentTime - updateTime) / (1000 * 60);

      if (diffMinutes > COMMENT_WINDOW_MINUTES || diffMinutes < 0) {
        skippedOutsideWindow++;
        continue;
      }

      // This comment should become the caption!
      console.log(`✓ Converting comment to caption:`);
      console.log(`  Update by: @${update.actor.username}`);
      console.log(`  Cell: ${update.cellLabel}`);
      console.log(
        `  Comment: "${firstComment.body.slice(0, 50)}${firstComment.body.length > 50 ? "..." : ""}"`,
      );
      console.log(`  Time diff: ${diffMinutes.toFixed(1)} minutes after posting`);
      console.log();

      if (!DRY_RUN) {
        // Update the progress update with the caption
        await prisma.progressUpdate.update({
          where: { id: update.id },
          data: {
            caption: firstComment.body,
          },
        });

        // Delete the comment
        await prisma.progressUpdateComment.delete({
          where: { id: firstComment.id },
        });

        // Also delete the legacy FeedComment if it exists
        if (firstComment.legacyFeedCommentId) {
          await prisma.feedComment
            .delete({
              where: { id: firstComment.legacyFeedCommentId },
            })
            .catch(() => {
              // Ignore if already deleted
            });
        }
      }

      convertedCount++;
    }

    console.log("\n" + "=".repeat(60));
    console.log("\n✅ Backfill complete!\n");
    console.log(`   Total progress updates: ${progressUpdates.length}`);
    console.log(`   ${DRY_RUN ? "Would convert" : "Converted"}: ${convertedCount}`);
    console.log(`   Skipped (already has caption): ${skippedHasCaption}`);
    console.log(`   Skipped (no comments): ${skippedNoComments}`);
    console.log(`   Skipped (first commenter not owner): ${skippedNotFirstCommenter}`);
    console.log(`   Skipped (comment >60min after update): ${skippedOutsideWindow}`);

    if (DRY_RUN && convertedCount > 0) {
      console.log("\n⚠️  This was a DRY RUN. Run with --execute to update records.");
    }
  } catch (error) {
    console.error("\n❌ Error during backfill:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the backfill
backfillCommentsToCaption()
  .then(() => {
    console.log("\n👋 Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
