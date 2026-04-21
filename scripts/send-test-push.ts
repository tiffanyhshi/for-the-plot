/**
 * Send a test APNs push to one user (by User.id or username).
 *
 * Usage:
 *   npx tsx scripts/send-test-push.ts tiffany2
 *   npx tsx scripts/send-test-push.ts --username tiffany
 *
 * Requires DATABASE_URL + APNS_* in env (e.g. via .env — loads dotenv).
 * Writes a PushNotification row and sends through apns.service.
 */

import "dotenv/config";
import { prisma } from "../src/lib/db";
import { apnsService } from "../src/lib/services/apns.service";

async function resolveUser(lookup: string) {
  const byId = await prisma.user.findUnique({
    where: { id: lookup },
    select: { id: true, username: true, pushToken: true },
  });
  if (byId) return byId;

  return prisma.user.findFirst({
    where: { username: { equals: lookup, mode: "insensitive" } },
    select: { id: true, username: true, pushToken: true },
  });
}

async function main() {
  const args = process.argv.slice(2);
  let lookup: string | undefined;

  const uIdx = args.indexOf("--username");
  if (uIdx !== -1 && args[uIdx + 1]) {
    lookup = args[uIdx + 1];
  } else if (args[0] && !args[0].startsWith("-")) {
    lookup = args[0];
  }

  if (!lookup) {
    console.error(
      "Usage: npx tsx scripts/send-test-push.ts <userId>\n" +
        "       npx tsx scripts/send-test-push.ts --username <username>",
    );
    process.exit(1);
  }

  const user = await resolveUser(lookup);
  if (!user) {
    console.error(`No user found for: ${lookup}`);
    process.exit(1);
  }

  if (!user.pushToken) {
    console.error(`User ${user.id} (${user.username ?? "no username"}) has no pushToken. Open the app and allow push first.`);
    process.exit(1);
  }

  console.log(`Sending test push to ${user.id} (@${user.username ?? "?"})…`);

  const result = await apnsService.sendToUser(
    user.id,
    "test push",
    "if you see this, apns + bundle id are working.",
    { test: true },
    { type: "SYSTEM", sourceType: "Script", sourceId: "send-test-push" },
  );

  if (result.success) {
    console.log("OK", result.notificationId ? `pushNotificationId=${result.notificationId}` : "");
  } else {
    console.error("Failed:", result.error);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
