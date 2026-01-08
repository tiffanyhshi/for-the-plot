/**
 * POST /api/v1/push/register
 *
 * Register a push notification token for the authenticated user
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";

const registerTokenSchema = z.object({
  token: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const { user, error } = await requireAuth(request);
    if (error) return error;

    // Parse and validate body
    const body = await request.json();
    const validation = registerTokenSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }

    const { token } = validation.data;

    // Update user's push token in database
    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: token },
    });

    console.log(`[Push] Registered token for user ${user.id}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Push] Error registering token:", error);
    return NextResponse.json({ error: "Failed to register push token" }, { status: 500 });
  }
}
