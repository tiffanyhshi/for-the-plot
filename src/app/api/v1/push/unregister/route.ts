/**
 * POST /api/v1/push/unregister
 *
 * Unregister push notification token for the authenticated user (e.g., on logout)
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function POST(request: NextRequest) {
  const log = createRequestLogger("/api/v1/push/unregister", "POST", undefined, crypto.randomUUID());

  try {
    log.info("push unregister: received");

    const { user, error: authError } = await requireAuth(request);
    if (authError) {
      const hasCapacitor = !!request.headers.get("X-Capacitor-Session-Token");
      log.warn("push unregister: auth failed", { hasCapacitorSessionHeader: hasCapacitor });
      return authError;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: null },
    });

    log.info("push unregister: cleared for user", { userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("push unregister: unhandled error", error instanceof Error ? error : { error });
    return NextResponse.json({ error: "Failed to unregister push token" }, { status: 500 });
  }
}
