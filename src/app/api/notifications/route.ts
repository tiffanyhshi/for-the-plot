import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { NotificationRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * GET /api/notifications
 * Get all notifications for the current user
 */
export const GET = withAuth(async (_request, user) => {
  try {
    const notifications = await NotificationRepository.findByUserId(user.id, 50);

    return NextResponse.json({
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
    });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/notifications", "GET");
    log.error("Error fetching notifications", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
