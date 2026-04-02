import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { createRequestLogger } from "@/lib/services/logger.service";

const log = createRequestLogger("/api/v1/notifications/preferences", "API");

const notificationPreferencesSchema = z.object({
  preferences: z.object({
    goalCompleted: z.boolean(),
    friendRequest: z.boolean(),
    friendAccepted: z.boolean(),
    boardEdited: z.boolean(),
    likesAndComments: z.boolean(),
    mentions: z.boolean(),
  }),
});

/**
 * GET /api/v1/notifications/preferences
 * Get user's notification preferences
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) {
      return error;
    }

    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { notificationPreferences: true },
    });

    return NextResponse.json({
      preferences: userData?.notificationPreferences || null,
    });
  } catch (error) {
    log.error(
      "Error fetching notification preferences",
      error instanceof Error ? error : { error },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * POST /api/v1/notifications/preferences
 * Update user's notification preferences
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) {
      return error;
    }

    const body = await request.json();
    const validation = notificationPreferencesSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid preferences data" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        notificationPreferences: validation.data.preferences,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error(
      "Error updating notification preferences",
      error instanceof Error ? error : { error },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
