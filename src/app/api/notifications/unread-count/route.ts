import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { NotificationRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * GET /api/notifications/unread-count
 * Get count of unread notifications
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const count = await NotificationRepository.countUnread(user.id);
    return NextResponse.json({ count });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/notifications/unread-count", "GET");
    log.error("Error fetching unread count", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
