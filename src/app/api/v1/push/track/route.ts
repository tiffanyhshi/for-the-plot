import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { PushNotificationRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";
import { z } from "zod";

const trackSchema = z.object({
  notificationId: z.string(),
  action: z.enum(["opened", "dismissed"]),
});

/**
 * POST /api/v1/push/track
 * Track when a push notification is opened or dismissed
 */
export async function POST(request: NextRequest) {
  const log = createRequestLogger("/api/v1/push/track", "POST", undefined, crypto.randomUUID());

  try {
    log.info("push track: received");

    const { user, error: authError } = await requireAuth(request);
    if (authError) {
      log.warn("push track: auth failed");
      return authError;
    }

    const body = await request.json();
    const validation = trackSchema.safeParse(body);

    if (!validation.success) {
      const paths = validation.error.issues.map((i) => i.path.join("."));
      log.warn("push track: body validation failed", { issueCount: validation.error.issues.length, issuePaths: paths });
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || "Invalid input" },
        { status: 400 },
      );
    }

    const { notificationId, action } = validation.data;

    const notification = await PushNotificationRepository.findById(notificationId);

    if (!notification) {
      log.warn("push track: notification not found", { notificationId, userId: user.id, action });
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    if (notification.userId !== user.id) {
      log.warn("push track: notification belongs to different user", {
        notificationId,
        requesterUserId: user.id,
        ownerUserId: notification.userId,
        action,
      });
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    if (action === "opened") {
      await PushNotificationRepository.markOpened(notificationId);
      log.info("push track: opened", { notificationId, userId: user.id });
    } else {
      await PushNotificationRepository.markDismissed(notificationId);
      log.info("push track: dismissed", { notificationId, userId: user.id });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("push track: unhandled error", error instanceof Error ? error : { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
