/**
 * Test script to generate fake notifications for testing
 *
 * Usage:
 * pnpm tsx scripts/test-notifications.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🧪 Testing notifications system...\n");

  // Find the users
  const tiffany = await prisma.user.findFirst({
    where: { id: "tiffany2" },
    select: { id: true, username: true, email: true },
  });

  const jia = await prisma.user.findFirst({
    where: { username: "jia" },
    select: { id: true, username: true, email: true },
  });

  if (!tiffany) {
    console.error("❌ User 'tiffany2' not found");
    return;
  }

  if (!jia) {
    console.error("❌ User with username 'jia' not found");
    return;
  }

  console.log("✅ Found users:");
  console.log(`  - ${tiffany.username || tiffany.email} (${tiffany.id})`);
  console.log(`  - ${jia.username || jia.email} (${jia.id})\n`);

  // 1. Create friendship if it doesn't exist
  const existingFriendship = await prisma.friendship.findFirst({
    where: {
      OR: [
        { userAId: tiffany.id, userBId: jia.id },
        { userAId: jia.id, userBId: tiffany.id },
      ],
    },
  });

  if (existingFriendship) {
    console.log("✅ Friendship already exists\n");
  } else {
    await prisma.friendship.create({
      data: {
        userAId: jia.id,
        userBId: tiffany.id,
      },
    });
    console.log("✅ Created friendship between users\n");
  }

  // 2. Find tiffany's oldest feed item
  const oldestFeedItem = await prisma.feedItem.findFirst({
    where: { actorId: tiffany.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, summary: true, createdAt: true },
  });

  if (!oldestFeedItem) {
    console.log("⚠️  No feed items found for tiffany2");
    console.log("Creating a test feed item...\n");

    // Create a test bingo card and feed item
    const testCard = await prisma.bingoCard.findFirst({
      where: { userId: tiffany.id },
    });

    if (testCard) {
      const newFeedItem = await prisma.feedItem.create({
        data: {
          actorId: tiffany.id,
          entityType: "CARD",
          entityId: testCard.id,
          cardId: testCard.id,
          type: "GOAL_ADDED",
          summary: "added a goal",
          metadata: { cellLabel: "test goal" },
          windowStart: new Date(),
          windowEnd: new Date(),
        },
      });

      console.log(`✅ Created test feed item: ${newFeedItem.id}\n`);

      // 3. Add a comment from jia
      const comment = await prisma.feedComment.create({
        data: {
          feedItemId: newFeedItem.id,
          authorId: jia.id,
          body: "this is a test comment for notifications! 🎉",
        },
      });

      console.log(`✅ Added comment from ${jia.username}: "${comment.body}"\n`);

      // 4. Create notification for tiffany
      const notification = await prisma.notification.create({
        data: {
          userId: tiffany.id,
          type: "COMMENT_RECEIVED",
          title: "New comment",
          message: `@${jia.username} commented on your activity`,
          metadata: {
            feedItemId: newFeedItem.id,
            commentId: comment.id,
            actorId: jia.id,
            actorUsername: jia.username,
            commentPreview: comment.body.substring(0, 100),
          },
        },
      });

      console.log(`✅ Created notification for ${tiffany.username || tiffany.email}\n`);
      console.log(`Notification ID: ${notification.id}`);
      console.log(`Type: ${notification.type}`);
      console.log(`Message: ${notification.message}\n`);
    } else {
      console.log("⚠️  No bingo card found for tiffany2 to create test data");
    }
  } else {
    console.log(`✅ Found oldest feed item: ${oldestFeedItem.id}`);
    console.log(`   Summary: ${oldestFeedItem.summary}`);
    console.log(`   Created: ${oldestFeedItem.createdAt}\n`);

    // 3. Add a comment from jia
    const existingComment = await prisma.feedComment.findFirst({
      where: {
        feedItemId: oldestFeedItem.id,
        authorId: jia.id,
      },
    });

    if (existingComment) {
      console.log("✅ Comment already exists from jia\n");
    } else {
      const comment = await prisma.feedComment.create({
        data: {
          feedItemId: oldestFeedItem.id,
          authorId: jia.id,
          body: "hey! loving these goals 🎯 keep it up!",
        },
      });

      console.log(`✅ Added comment from ${jia.username}: "${comment.body}"\n`);

      // 4. Create notification for tiffany
      const notification = await prisma.notification.create({
        data: {
          userId: tiffany.id,
          type: "COMMENT_RECEIVED",
          title: "New comment",
          message: `@${jia.username} commented on your activity`,
          metadata: {
            feedItemId: oldestFeedItem.id,
            commentId: comment.id,
            actorId: jia.id,
            actorUsername: jia.username,
            commentPreview: comment.body.substring(0, 100),
          },
        },
      });

      console.log(`✅ Created notification for ${tiffany.username || tiffany.email}\n`);
      console.log(`Notification ID: ${notification.id}`);
      console.log(`Type: ${notification.type}`);
      console.log(`Message: ${notification.message}\n`);
    }

    // 5. Add a reaction from jia
    const existingReaction = await prisma.feedReaction.findFirst({
      where: {
        feedItemId: oldestFeedItem.id,
        userId: jia.id,
      },
    });

    if (existingReaction) {
      console.log("✅ Reaction already exists from jia\n");
    } else {
      await prisma.feedReaction.create({
        data: {
          feedItemId: oldestFeedItem.id,
          userId: jia.id,
          type: "CONGRATS",
        },
      });

      console.log(`✅ Added congrats reaction from ${jia.username}\n`);

      // Create reaction notification
      const reactionNotification = await prisma.notification.create({
        data: {
          userId: tiffany.id,
          type: "REACTION_RECEIVED",
          title: "Someone cheered you on!",
          message: `@${jia.username} sent congrats on your activity`,
          metadata: {
            feedItemId: oldestFeedItem.id,
            actorId: jia.id,
            actorUsername: jia.username,
          },
        },
      });

      console.log(`✅ Created reaction notification for ${tiffany.username || tiffany.email}`);
      console.log(`Notification ID: ${reactionNotification.id}\n`);
    }
  }

  console.log("✨ Test complete! Check the notifications in the app.");
}

main()
  .catch((e) => {
    console.error("Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
