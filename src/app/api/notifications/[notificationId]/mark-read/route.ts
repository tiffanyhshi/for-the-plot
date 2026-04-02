import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { NotificationRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * PATCH /api/notifications/:notificationId/mark-read
 * Mark a notification as read
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ notificationId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { notificationId } = await params;

    // Verify the notification belongs to the user
    const notification = await NotificationRepository.findById(notificationId);

    if (!notification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    if (notification.userId !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Mark as read
    await NotificationRepository.markAsRead(notificationId, user.id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/notifications/[notificationId]/mark-read", "PATCH");
    log.error("Error marking notification as read", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
