#!/usr/bin/env tsx
/**
 * Backfill Progress Update Types
 *
 * This script updates ProgressUpdate records where:
 * - The associated cell was marked complete within 10 minutes of the progress update
 * - The type should be COMPLETED instead of PHOTOS_ADDED
 *
 * Strategy:
 * 1. Get all ProgressUpdate records with type PHOTOS_ADDED (or null/undefined)
 * 2. For each, check if the cell's completedAt is within 10 minutes of createdAt
 * 3. If so, update type to COMPLETED and regenerate summary
 *
 * Usage:
 *   pnpm tsx scripts/backfill-completion-type.ts           # Dry run (no writes)
 *   pnpm tsx scripts/backfill-completion-type.ts --execute # Actually run
 */

import { PrismaClient, ProgressUpdateType } from "@prisma/client";

const prisma = new PrismaClient();

const COMPLETION_WINDOW_MINUTES = 10;
const DRY_RUN = !process.argv.includes("--execute");

async function backfillCompletionType() {
  console.log("🚀 Starting Progress Update type backfill...\n");

  if (DRY_RUN) {
    console.log("⚠️  DRY RUN MODE - No data will be written");
    console.log("   Run with --execute to actually update records\n");
  } else {
    console.log("🔥 EXECUTE MODE - Will update records\n");
  }

  try {
    // Get all progress updates with their cell data
    const progressUpdates = await prisma.progressUpdate.findMany({
      include: {
        cell: {
          select: {
            id: true,
            label: true,
            completedAt: true,
          },
        },
        photos: {
          select: { id: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    console.log(`Found ${progressUpdates.length} total progress updates\n`);

    let updatedCount = 0;
    let skippedNoCompletion = 0;
    let skippedAlreadyCompleted = 0;
    let skippedOutsideWindow = 0;

    for (const update of progressUpdates) {
      // Skip if already marked as COMPLETED
      if (update.type === ProgressUpdateType.COMPLETED) {
        skippedAlreadyCompleted++;
        continue;
      }

      // Skip if cell was never completed
      if (!update.cell.completedAt) {
        skippedNoCompletion++;
        continue;
      }

      // Check if completion was within 10 minutes of the progress update
      const updateTime = update.createdAt.getTime();
      const completionTime = update.cell.completedAt.getTime();
      const diffMinutes = Math.abs(completionTime - updateTime) / (1000 * 60);

      if (diffMinutes > COMPLETION_WINDOW_MINUTES) {
        skippedOutsideWindow++;
        continue;
      }

      // This progress update should be type COMPLETED!
      const cellLabel = update.cellLabel || update.cell.label || "untitled goal";
      const newSummary = `marked '${cellLabel}' as done`;

      console.log(`✓ Updating: "${update.summary}" → "${newSummary}"`);
      console.log(`  Cell: ${cellLabel}`);
      console.log(`  Update time: ${update.createdAt.toISOString()}`);
      console.log(`  Completion time: ${update.cell.completedAt.toISOString()}`);
      console.log(`  Diff: ${diffMinutes.toFixed(1)} minutes`);
      console.log();

      if (!DRY_RUN) {
        await prisma.progressUpdate.update({
          where: { id: update.id },
          data: {
            type: ProgressUpdateType.COMPLETED,
            summary: newSummary,
          },
        });

        // Also update the legacy FeedItem if it exists
        if (update.legacyFeedItemId) {
          await prisma.feedItem
            .update({
              where: { id: update.legacyFeedItemId },
              data: {
                type: "COMPLETED",
                summary: newSummary,
              },
            })
            .catch((err) => {
              console.log(`  ⚠️  Could not update legacy FeedItem: ${err.message}`);
            });
        }
      }

      updatedCount++;
    }

    console.log("\n" + "=".repeat(60));
    console.log("\n✅ Backfill complete!\n");
    console.log(`   Total progress updates: ${progressUpdates.length}`);
    console.log(`   ${DRY_RUN ? "Would update" : "Updated"}: ${updatedCount}`);
    console.log(`   Skipped (already COMPLETED): ${skippedAlreadyCompleted}`);
    console.log(`   Skipped (cell never completed): ${skippedNoCompletion}`);
    console.log(`   Skipped (completion >10min from update): ${skippedOutsideWindow}`);

    if (DRY_RUN && updatedCount > 0) {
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
backfillCompletionType()
  .then(() => {
    console.log("\n👋 Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
