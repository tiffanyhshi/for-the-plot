import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { NotificationService } from "@/lib/services/notification.service";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * GET /api/notifications/unread-count
 * Get count of visible unread notifications
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const count = await NotificationService.getUnreadCountForUser(user.id);
    return NextResponse.json({ count }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/notifications/unread-count", "GET");
    log.error("Error fetching unread count", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
