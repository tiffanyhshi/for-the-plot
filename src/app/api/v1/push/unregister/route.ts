/**
 * POST /api/v1/push/unregister
 *
 * Unregister push notification token for the authenticated user (e.g., on logout)
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const { user, error } = await requireAuth(request);
    if (error) return error;

    // Remove user's push token from database
    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: null },
    });

    console.log(`[Push] Unregistered token for user ${user.id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Push] Error unregistering token:", error);
    return NextResponse.json({ error: "Failed to unregister push token" }, { status: 500 });
  }
}
