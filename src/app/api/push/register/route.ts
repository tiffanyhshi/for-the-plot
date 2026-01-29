import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { createRequestLogger } from "@/lib/services/logger.service";
import { z } from "zod";

const log = createRequestLogger("/api/push/register", "POST");

const registerSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

/**
 * POST /api/push/register
 * Register a device token for push notifications
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const body = await request.json();

    // Validate
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0];
      return NextResponse.json({ error: firstError?.message || "Invalid input" }, { status: 400 });
    }

    const { token } = validation.data;

    // Update user's push token
    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: token },
    });

    log.info("Push token registered", {
      userId: user.id,
      tokenPrefix: token.substring(0, 8) + "...",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("Error registering push token", { error });
    return NextResponse.json({ error: "Failed to register push token" }, { status: 500 });
  }
}

/**
 * DELETE /api/push/register
 * Remove a device token (for logout/unregister)
 */
export async function DELETE(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Remove user's push token
    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: null },
    });

    log.info("Push token removed", { userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("Error removing push token", { error });
    return NextResponse.json({ error: "Failed to remove push token" }, { status: 500 });
  }
}
