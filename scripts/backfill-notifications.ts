import { prisma } from "../src/lib/db";

/**
 * Backfill notifications for existing comments and reactions
 *
 * This script creates notifications for:
 * - Comments on feed items
 * - Reactions (congrats) on feed items
 */

async function main() {
  console.log("🔔 Starting notification backfill...\n");

  // Get all comments with their feed items and authors
  const comments = await prisma.feedComment.findMany({
    include: {
      feedItem: {
        include: {
          actor: true,
        },
      },
      author: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  console.log(`📝 Found ${comments.length} comments to process`);

  // Create notifications for comments
  let commentNotificationsCreated = 0;
  let commentNotificationsSkipped = 0;

  for (const comment of comments) {
    // Skip if commenter is the feed item owner
    if (comment.authorId === comment.feedItem.actorId) {
      commentNotificationsSkipped++;
      continue;
    }

    // Check if notification already exists
    const existingNotification = await prisma.notification.findFirst({
      where: {
        userId: comment.feedItem.actorId,
        type: "COMMENT_RECEIVED",
        metadata: {
          path: ["commentId"],
          equals: comment.id,
        },
      },
    });

    if (existingNotification) {
      commentNotificationsSkipped++;
      continue;
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: comment.feedItem.actorId,
        type: "COMMENT_RECEIVED",
        title: "New comment",
        message: `@${comment.author.username || comment.author.name} commented on your activity`,
        metadata: {
          feedItemId: comment.feedItemId,
          commentId: comment.id,
          actorId: comment.authorId,
          actorUsername: comment.author.username,
        },
        createdAt: comment.createdAt,
      },
    });

    commentNotificationsCreated++;
  }

  console.log(`✅ Created ${commentNotificationsCreated} comment notifications`);
  console.log(`⏭️  Skipped ${commentNotificationsSkipped} comment notifications\n`);

  // Get all reactions with their feed items
  const reactions = await prisma.feedReaction.findMany({
    include: {
      feedItem: {
        include: {
          actor: true,
        },
      },
      user: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  console.log(`❤️  Found ${reactions.length} reactions to process`);

  // Create notifications for reactions
  let reactionNotificationsCreated = 0;
  let reactionNotificationsSkipped = 0;

  for (const reaction of reactions) {
    // Skip if reactor is the feed item owner
    if (reaction.userId === reaction.feedItem.actorId) {
      reactionNotificationsSkipped++;
      continue;
    }

    // Check if notification already exists for this specific reaction
    // Note: We check by feedItemId and actorId since reactions are toggleable
    // and we only want one notification per person per feed item
    const existingNotification = await prisma.notification.findFirst({
      where: {
        userId: reaction.feedItem.actorId,
        type: "REACTION_RECEIVED",
        AND: [
          {
            metadata: {
              path: ["feedItemId"],
              equals: reaction.feedItemId,
            },
          },
          {
            metadata: {
              path: ["actorId"],
              equals: reaction.userId,
            },
          },
        ],
      },
    });

    if (existingNotification) {
      reactionNotificationsSkipped++;
      continue;
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: reaction.feedItem.actorId,
        type: "REACTION_RECEIVED",
        title: "Someone cheered you on!",
        message: `@${reaction.user.username || reaction.user.name} sent congrats on your activity`,
        metadata: {
          feedItemId: reaction.feedItemId,
          actorId: reaction.userId,
          actorUsername: reaction.user.username,
        },
        createdAt: reaction.createdAt,
      },
    });

    reactionNotificationsCreated++;
  }

  console.log(`✅ Created ${reactionNotificationsCreated} reaction notifications`);
  console.log(`⏭️  Skipped ${reactionNotificationsSkipped} reaction notifications\n`);

  // Summary
  const totalCreated = commentNotificationsCreated + reactionNotificationsCreated;
  const totalSkipped = commentNotificationsSkipped + reactionNotificationsSkipped;

  console.log("🎉 Notification backfill complete!");
  console.log(`📊 Total notifications created: ${totalCreated}`);
  console.log(`⏭️  Total notifications skipped: ${totalSkipped}`);
}

main()
  .catch((error) => {
    console.error("❌ Error during backfill:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
