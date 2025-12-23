import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function backfillActivity() {
  console.log("🚀 Starting activity backfill...\n");

  try {
    // Get all bingo cards with their cells and images
    const cards = await prisma.bingoCard.findMany({
      include: {
        cells: {
          include: {
            progressImages: true,
          },
        },
        user: true,
      },
    });

    console.log(`Found ${cards.length} bingo cards to process\n`);

    let totalEvents = 0;
    let totalFeedItems = 0;

    for (const card of cards) {
      console.log(`Processing card for user: ${card.user.username || card.user.email}`);
      
      const events: Array<{
        actorId: string;
        entityType: "CARD" | "CELL";
        entityId: string;
        cardId: string;
        cellId: string | null;
        type: "GOAL_ADDED" | "GOAL_EDITED" | "PHOTOS_ADDED" | "COMPLETED";
        metadata: any;
        createdAt: Date;
      }> = [];

      // Group cells by creation time to aggregate goals added together
      const cellsByTime = new Map<string, typeof card.cells>();
      
      for (const cell of card.cells) {
        // Skip free space (index 12)
        if (cell.index === 12) continue;

        // Skip empty cells
        if (!cell.label || cell.label.trim().length === 0) continue;

        // GOAL_ADDED event
        // Group by 6-hour window
        const goalTimeWindow = new Date(cell.createdAt);
        goalTimeWindow.setHours(Math.floor(goalTimeWindow.getHours() / 6) * 6, 0, 0, 0);
        const goalTime = goalTimeWindow.toISOString();
        if (!cellsByTime.has(goalTime)) {
          cellsByTime.set(goalTime, []);
        }
        cellsByTime.get(goalTime)!.push(cell);

        // PHOTOS_ADDED events
        if (cell.progressImages && cell.progressImages.length > 0) {
          // Group images by their creation time (6-hour window)
          const imagesByTime = new Map<string, typeof cell.progressImages>();
          
          for (const image of cell.progressImages) {
            const imageTimeWindow = new Date(image.createdAt);
            imageTimeWindow.setHours(Math.floor(imageTimeWindow.getHours() / 6) * 6, 0, 0, 0);
            const imageTime = imageTimeWindow.toISOString();
            if (!imagesByTime.has(imageTime)) {
              imagesByTime.set(imageTime, []);
            }
            imagesByTime.get(imageTime)!.push(image);
          }

          // Create events for each time group
          for (const [time, images] of imagesByTime.entries()) {
            events.push({
              actorId: card.userId,
              entityType: "CELL",
              entityId: cell.id,
              cardId: card.id,
              cellId: cell.id,
              type: "PHOTOS_ADDED",
              metadata: {
                count: images.length,
                cellLabel: cell.label,
                cellId: cell.id,
                imageIds: images.map(img => img.id),
              },
              createdAt: images[0].createdAt,
            });
          }
        }

        // COMPLETED event
        if (cell.completedAt) {
          events.push({
            actorId: card.userId,
            entityType: "CELL",
            entityId: cell.id,
            cardId: card.id,
            cellId: cell.id,
            type: "COMPLETED",
            metadata: {
              cellLabel: cell.label,
              cellId: cell.id,
              completionNote: cell.completionNote,
            },
            createdAt: cell.completedAt,
          });
        }
      }

      // Create aggregated GOAL_ADDED events
      for (const [time, cells] of cellsByTime.entries()) {
        const firstCell = cells[0];
        events.push({
          actorId: card.userId,
          entityType: cells.length === 1 ? "CELL" : "CARD",
          entityId: cells.length === 1 ? cells[0].id : card.id,
          cardId: card.id,
          cellId: cells.length === 1 ? cells[0].id : null,
          type: "GOAL_ADDED",
          metadata: {
            count: cells.length,
            cellLabels: cells.map(c => c.label),
            cellIds: cells.map(c => c.id),
          },
          createdAt: firstCell.createdAt,
        });
      }

      // Sort events by time
      events.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

      // Create ActivityEvent records
      for (const event of events) {
        await prisma.activityEvent.create({
          data: event,
        });
        totalEvents++;
      }

      // Now aggregate events into FeedItems
      // Group events by type and time window (10 minutes)
      const feedItemGroups = new Map<string, typeof events>();
      
      for (const event of events) {
        // Create a key for grouping: actorId_type_10minWindow
        const windowStart = new Date(event.createdAt);
        windowStart.setMinutes(Math.floor(windowStart.getMinutes() / 10) * 10, 0, 0);
        const key = `${event.actorId}_${event.type}_${windowStart.toISOString()}`;
        
        if (!feedItemGroups.has(key)) {
          feedItemGroups.set(key, []);
        }
        feedItemGroups.get(key)!.push(event);
      }

      // Create FeedItems from groups
      for (const [key, groupEvents] of feedItemGroups.entries()) {
        const firstEvent = groupEvents[0];
        const lastEvent = groupEvents[groupEvents.length - 1];
        
        let summary = "";
        let metadata: any = {};
        let totalCount = 1;

        if (firstEvent.type === "GOAL_ADDED" || firstEvent.type === "GOAL_EDITED") {
          totalCount = groupEvents.reduce((sum, e) => sum + (e.metadata.count || 1), 0);
          const allCellLabels = groupEvents.flatMap(e => e.metadata.cellLabels || [e.metadata.cellLabel]);
          const actionVerb = firstEvent.type === "GOAL_ADDED" ? "added" : "edited";
          
          if (totalCount === 1) {
            summary = `${actionVerb} 1 goal`;
            metadata = {
              count: 1,
              cellLabel: allCellLabels[0],
              cellId: groupEvents[0].metadata.cellId,
            };
          } else {
            summary = `${actionVerb} ${totalCount} goals`;
            metadata = {
              count: totalCount,
              cellLabels: allCellLabels,
              cellIds: groupEvents.flatMap(e => e.metadata.cellIds || [e.metadata.cellId]),
            };
          }
        } else if (firstEvent.type === "PHOTOS_ADDED") {
          const totalCount = groupEvents.reduce((sum, e) => sum + (e.metadata.count || 1), 0);
          const cellLabel = firstEvent.metadata.cellLabel;
          summary = totalCount === 1
            ? `added 1 photo to goal '${cellLabel}'`
            : `added ${totalCount} photos to goal '${cellLabel}'`;
          metadata = {
            count: totalCount,
            cellLabel,
            cellId: firstEvent.metadata.cellId,
            imageIds: groupEvents.flatMap(e => e.metadata.imageIds || []),
          };
        } else if (firstEvent.type === "COMPLETED") {
          const totalCount = groupEvents.length;
          if (totalCount === 1) {
            summary = `marked '${firstEvent.metadata.cellLabel}' as done`;
            metadata = {
              cellLabel: firstEvent.metadata.cellLabel,
              cellId: firstEvent.metadata.cellId,
              completionNote: firstEvent.metadata.completionNote,
            };
          } else {
            summary = `marked ${totalCount} goals as done`;
            metadata = {
              count: totalCount,
              cellLabels: groupEvents.map(e => e.metadata.cellLabel),
              cellIds: groupEvents.map(e => e.metadata.cellId),
            };
          }
        }

        const windowStart = new Date(firstEvent.createdAt);
        windowStart.setMinutes(Math.floor(windowStart.getMinutes() / 10) * 10, 0, 0);
        
        const windowEnd = new Date(lastEvent.createdAt);
        windowEnd.setMinutes(Math.floor(windowEnd.getMinutes() / 10) * 10 + 10, 0, 0);

        // Determine entity type based on event type
        let entityType = firstEvent.entityType;
        let entityId = firstEvent.entityId;
        let cellId = firstEvent.cellId;
        
        if (firstEvent.type === "GOAL_ADDED" || firstEvent.type === "GOAL_EDITED") {
          // All goal events use CARD as entityType for proper aggregation
          entityType = "CARD";
          entityId = firstEvent.cardId;
          cellId = totalCount === 1 ? (groupEvents[0].metadata.cellId as string) : null;
        }

        await prisma.feedItem.create({
          data: {
            actorId: firstEvent.actorId,
            entityType,
            entityId,
            cardId: firstEvent.cardId,
            cellId,
            type: firstEvent.type,
            summary,
            metadata,
            windowStart,
            windowEnd,
            createdAt: firstEvent.createdAt,
          },
        });
        totalFeedItems++;
      }

      console.log(`  ✓ Created ${events.length} events and ${feedItemGroups.size} feed items`);
    }

    console.log(`\n✅ Backfill complete!`);
    console.log(`   Total ActivityEvents created: ${totalEvents}`);
    console.log(`   Total FeedItems created: ${totalFeedItems}`);

  } catch (error) {
    console.error("❌ Error during backfill:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

backfillActivity()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

