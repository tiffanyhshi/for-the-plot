import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { NotificationRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

/**
 * PATCH /api/notifications/mark-all-read
 * Mark all notifications as read for the current user
 */
export async function PATCH(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    await NotificationRepository.markAllAsRead(user.id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/notifications/mark-all-read", "PATCH");
    log.error("Error marking all notifications as read", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
