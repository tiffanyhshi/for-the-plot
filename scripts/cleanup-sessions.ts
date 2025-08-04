import { SessionRepository } from "../src/lib/repositories";

async function cleanupSessions() {
  console.log("🧹 Starting session cleanup...");

  try {
    // Clean up expired sessions
    const expiredCount = await SessionRepository.cleanupExpiredSessions();
    console.log(`✅ Cleaned up ${expiredCount} expired sessions`);

    // Clean up old inactive sessions (older than 30 days)
    const oldCount = await SessionRepository.cleanupOldSessions();
    console.log(`✅ Deleted ${oldCount} old inactive sessions`);

    console.log("🎉 Session cleanup completed successfully");
  } catch (error) {
    console.error("❌ Session cleanup failed:", error);
    process.exit(1);
  }
}

// Run the cleanup
if (require.main === module) {
  cleanupSessions()
    .then(() => {
      console.log("Session cleanup finished");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Fatal error during session cleanup:", error);
      process.exit(1);
    });
}

export { cleanupSessions };
