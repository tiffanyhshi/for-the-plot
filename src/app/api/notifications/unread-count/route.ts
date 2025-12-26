import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { NotificationRepository } from "@/lib/repositories";

/**
 * GET /api/notifications/unread-count
 * Get count of unread notifications
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const count = await NotificationRepository.countUnread(user.id);

    return NextResponse.json({ count });
  } catch (error: unknown) {
    console.error("Error fetching unread count:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
