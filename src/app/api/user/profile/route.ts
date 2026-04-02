import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "user/profile" });

export async function PUT(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const { name, color } = await request.json();

    // Validate input
    if (name !== undefined && (typeof name !== "string" || name.trim().length === 0)) {
      return NextResponse.json({ error: "Name must be a non-empty string" }, { status: 400 });
    }

    if (color !== undefined && (typeof color !== "string" || !color.match(/^#[0-9A-F]{6}$/i))) {
      return NextResponse.json({ error: "Color must be a valid hex color" }, { status: 400 });
    }

    // Update user profile
    const updatedUser = await prisma.user.update({
      where: { email: user.email },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(color !== undefined && { color }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        color: true,
      },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    log.error(
      "Error updating user profile",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const userProfile = await prisma.user.findUnique({
      where: { email: user.email },
      select: {
        id: true,
        name: true,
        email: true,
        color: true,
      },
    });

    if (!userProfile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: userProfile });
  } catch (error) {
    log.error(
      "Error fetching user profile",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}
