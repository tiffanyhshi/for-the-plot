import { prisma } from "../src/lib/db";

async function getMyUserId() {
  // Change this to your username
  const MY_USERNAME = "your-username-here";

  const user = await prisma.user.findUnique({
    where: { username: MY_USERNAME },
    select: { id: true, username: true, email: true },
  });

  if (!user) {
    console.log("❌ User not found. Make sure you set the correct username!");
    console.log("\nAll users:");
    const allUsers = await prisma.user.findMany({
      select: { id: true, username: true, email: true },
      take: 10,
    });
    console.table(allUsers);
  } else {
    console.log("✅ Found user:");
    console.log(`ID: ${user.id}`);
    console.log(`Username: ${user.username}`);
    console.log(`Email: ${user.email}`);
    console.log("\nCopy this ID to test-in-app-notifications.ts");
  }
}

getMyUserId()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

