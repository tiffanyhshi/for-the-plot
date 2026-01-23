import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { updateProfileSchema } from "@/lib/validations/social";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.auth;

/**
 * PATCH /api/v1/auth/profile
 * Update user profile (name, image)
 */
export async function PATCH(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Rate limit: 5 profile updates per 15 minutes
    const rateLimitResult = checkRateLimit(user.id, "PROFILE_UPDATE");
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt);
    }

    const body = await request.json();

    // Validate request body
    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0];
      const errorMessage = firstError?.message || "invalid input";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    // Check username uniqueness if username is being updated
    if (validation.data.username) {
      const existingUser = await prisma.user.findUnique({
        where: { username: validation.data.username },
      });

      if (existingUser && existingUser.id !== user.id) {
        return NextResponse.json({ error: "Username already taken" }, { status: 400 });
      }
    }

    // Update user in database
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: validation.data.name,
        image: validation.data.image,
        username: validation.data.username,
        isProfilePublic: validation.data.isProfilePublic,
      },
    });

    return NextResponse.json({
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        image: updatedUser.image,
        username: updatedUser.username,
        isProfilePublic: updatedUser.isProfilePublic,
      },
    });
  } catch (error: unknown) {
    log.error("Error updating profile", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
