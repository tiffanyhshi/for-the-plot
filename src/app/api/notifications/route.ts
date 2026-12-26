import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { NotificationService } from "@/lib/services/notification.service";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * GET /api/notifications
 * Get visible notifications for the current user (filters out deleted/made-private items)
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const notifications = await NotificationService.getNotificationsForUser(user.id, 50);

    return NextResponse.json(
      {
        notifications: notifications.map((n) => ({
          id: n.id,
          type: n.type,
          title: n.title,
          message: n.message,
          read: !!n.readAt,
          readAt: n.readAt?.toISOString() || null,
          metadata: n.metadata,
          createdAt: n.createdAt.toISOString(),
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error: unknown) {
    const log = createRequestLogger("/api/notifications", "GET");
    log.error("Error fetching notifications", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
