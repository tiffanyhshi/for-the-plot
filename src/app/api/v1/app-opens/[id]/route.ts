import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { AppOpenRepository } from "@/lib/repositories/app-open.repository";
import { z } from "zod";
import { serviceLoggers } from "@/lib/services/logger.service";

const logger = serviceLoggers.session;

// Validation schema for updating app open
const updateAppOpenSchema = z.object({
  status: z.enum(["BACKGROUNDED", "CLOSED"]),
});

/**
 * PATCH /api/v1/app-opens/:id
 * Update an app open event (e.g., mark as backgrounded or closed)
 */
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { id } = params;

    // Verify ownership
    const appOpen = await AppOpenRepository.findById(id);
    if (!appOpen) {
      return NextResponse.json({ error: "App open not found" }, { status: 404 });
    }

    if (appOpen.userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const validation = updateAppOpenSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.issues },
        { status: 400 },
      );
    }

    const { status } = validation.data;

    // Update the app open
    const updatedAppOpen = await AppOpenRepository.update(id, {
      status,
      closedAt: status === "CLOSED" ? new Date() : undefined,
    });

    logger.info("App open updated", {
      userId: user.id,
      appOpenId: id,
      status,
      durationSeconds: updatedAppOpen.durationSeconds,
    });

    return NextResponse.json({ appOpen: updatedAppOpen });
  } catch (error) {
    logger.error("Error updating app open", error as Error);
    return NextResponse.json({ error: "Failed to update app open" }, { status: 500 });
  }
}

/**
 * GET /api/v1/app-opens/:id
 * Get a specific app open event
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const params = await context.params;
    const { id } = params;

    const appOpen = await AppOpenRepository.findById(id);
    if (!appOpen) {
      return NextResponse.json({ error: "App open not found" }, { status: 404 });
    }

    if (appOpen.userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({ appOpen });
  } catch (error) {
    logger.error("Error fetching app open", error as Error);
    return NextResponse.json({ error: "Failed to fetch app open" }, { status: 500 });
  }
}
