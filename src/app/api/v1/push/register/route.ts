/**
 * POST /api/v1/push/register
 *
 * Register a push notification token for the authenticated user
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { createRequestLogger } from "@/lib/services/logger.service";
import { normalizePushDeviceToken } from "@/lib/push-token";

const log = createRequestLogger("/api/v1/push/register", "POST");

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

    const normalized = normalizePushDeviceToken(validation.data.token);
    if (!normalized) {
      return NextResponse.json({ error: "Invalid device token" }, { status: 400 });
    }

    // Update user's push token in database
    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: normalized },
    });

    log.info("Registered push token", { userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("Error registering token", error instanceof Error ? error : { error });
    return NextResponse.json({ error: "Failed to register push token" }, { status: 500 });
  }
}
