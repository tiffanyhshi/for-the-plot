import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { AppOpenRepository } from "@/lib/repositories/app-open.repository";
import { z } from "zod";
import { serviceLoggers } from "@/lib/services/logger.service";

const logger = serviceLoggers.session;

// Validation schemas
const createAppOpenSchema = z.object({
  platform: z.enum(["web", "ios", "android"]),
  deviceInfo: z
    .object({
      model: z.string().optional(),
      osVersion: z.string().optional(),
      appVersion: z.string().optional(),
    })
    .passthrough()
    .optional(),
});

/**
 * POST /api/v1/app-opens
 * Record a new app open event
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const body = await request.json();
    const validation = createAppOpenSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.issues },
        { status: 400 },
      );
    }

    const { platform, deviceInfo } = validation.data;

    // Close any existing active sessions first
    await AppOpenRepository.closeAllActiveSessions(user.id);

    // Create new app open
    const appOpen = await AppOpenRepository.create({
      userId: user.id,
      platform,
      deviceInfo,
    });

    logger.info("App opened", {
      userId: user.id,
      appOpenId: appOpen.id,
      platform,
    });

    return NextResponse.json({ appOpen }, { status: 201 });
  } catch (error) {
    logger.error("Error recording app open", error as Error);
    return NextResponse.json({ error: "Failed to record app open" }, { status: 500 });
  }
}

/**
 * GET /api/v1/app-opens
 * Get app open history and analytics for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const includeAnalytics = searchParams.get("analytics") === "true";
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 100);
    const cursor = searchParams.get("cursor") || undefined;

    const appOpens = await AppOpenRepository.getUserAppOpens(user.id, { cursor, limit: limit + 1 });

    // Check if there are more results
    const hasMore = appOpens.length > limit;
    const items = hasMore ? appOpens.slice(0, -1) : appOpens;
    const nextCursor =
      hasMore && items.length > 0 ? items[items.length - 1].createdAt.toISOString() : null;

    const response: {
      appOpens: typeof items;
      nextCursor: string | null;
      hasMore: boolean;
      analytics?: Awaited<ReturnType<typeof AppOpenRepository.getUserAnalytics>>;
    } = {
      appOpens: items,
      nextCursor,
      hasMore,
    };

    if (includeAnalytics) {
      response.analytics = await AppOpenRepository.getUserAnalytics(user.id);
    }

    return NextResponse.json(response);
  } catch (error) {
    logger.error("Error fetching app opens", error as Error);
    return NextResponse.json({ error: "Failed to fetch app opens" }, { status: 500 });
  }
}
