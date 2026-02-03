import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { PushNotificationRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";
import { z } from "zod";

const log = createRequestLogger("/api/v1/push/track", "POST");

const trackSchema = z.object({
  notificationId: z.string(),
  action: z.enum(["opened", "dismissed"]),
});

/**
 * POST /api/v1/push/track
 * Track when a push notification is opened or dismissed
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const body = await request.json();
    const validation = trackSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || "Invalid input" },
        { status: 400 },
      );
    }

    const { notificationId, action } = validation.data;

    // Verify notification belongs to user
    const notification = await PushNotificationRepository.findById(notificationId);

    if (!notification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    if (notification.userId !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Update based on action
    if (action === "opened") {
      await PushNotificationRepository.markOpened(notificationId);
      log.info("Notification opened", { notificationId, userId: user.id });
    } else {
      await PushNotificationRepository.markDismissed(notificationId);
      log.info("Notification dismissed", { notificationId, userId: user.id });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("Error tracking notification", error instanceof Error ? error : { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
