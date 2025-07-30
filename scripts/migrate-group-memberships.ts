import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function migrateGroupMemberships() {
  console.log("Starting group membership migration...");

  try {
    // This migration was already completed when we had the groupId field
    // Since the field has been removed, we'll just check existing memberships
    const existingMemberships = await prisma.groupMembership.findMany({
      select: {
        userId: true,
        groupId: true,
      },
    });

    console.log(
      `Found ${existingMemberships.length} existing group memberships`,
    );
    console.log("Group membership migration completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
if (require.main === module) {
  migrateGroupMemberships()
    .then(() => {
      console.log("Migration script completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration script failed:", error);
      process.exit(1);
    });
}

export { migrateGroupMemberships };
