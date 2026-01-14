import { prisma } from "../src/lib/db";

async function createTestNotifications() {
  // Replace with your actual user ID
  const YOUR_USER_ID = "your-user-id-here"; // Get this from the database or your profile

  console.log("Creating test notifications for user:", YOUR_USER_ID);

  // Test 1: Comment received
  await prisma.notification.create({
    data: {
      userId: YOUR_USER_ID,
      type: "COMMENT_RECEIVED",
      title: "new comment!",
      message: "testuser commented on your activity",
      metadata: {
        feedItemId: "test-feed-item-id",
        commentBody: "This is a test comment!",
        commentPreview: "This is a test comment!",
        authorName: "Test User",
      },
    },
  });
  console.log("✅ Created COMMENT_RECEIVED notification");

  // Test 2: Reaction received
  await prisma.notification.create({
    data: {
      userId: YOUR_USER_ID,
      type: "REACTION_RECEIVED",
      title: "someone liked your update!",
      message: "testuser reacted to your activity",
      metadata: {
        feedItemId: "test-feed-item-id",
        actorName: "Test User",
      },
    },
  });
  console.log("✅ Created REACTION_RECEIVED notification");

  // Test 3: Mention
  await prisma.notification.create({
    data: {
      userId: YOUR_USER_ID,
      type: "MENTION",
      title: "you were mentioned!",
      message: "testuser mentioned you in a comment",
      metadata: {
        feedItemId: "test-feed-item-id",
        commentBody: "Hey @yourusername, check this out!",
        commentPreview: "Hey @yourusername, check this out!",
        authorName: "Test User",
      },
    },
  });
  console.log("✅ Created MENTION notification");

  // Test 4: Friend accepted
  await prisma.notification.create({
    data: {
      userId: YOUR_USER_ID,
      type: "FRIEND_ACCEPTED",
      title: "friend request accepted!",
      message: "testuser accepted your friend request",
      metadata: {
        friendId: "test-friend-id",
        friendName: "Test User",
        friendUsername: "testuser",
      },
    },
  });
  console.log("✅ Created FRIEND_ACCEPTED notification");

  console.log("\n🎉 All test notifications created!");
  console.log("Refresh your app to see them in the notifications modal (bell icon)");
}

createTestNotifications()
  .catch((error) => {
    console.error("Error creating test notifications:", error);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect();
  });

