import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { NotificationRepository } from "@/lib/repositories";

/**
 * GET /api/notifications
 * Get all notifications for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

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
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
