import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/requests" });

/**
 * GET /api/social/requests
 * Get all pending friend requests for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Fetch pending requests sent TO the current user
    const requests = await prisma.friendRequest.findMany({
      where: {
        toUserId: user.id,
        status: "PENDING",
      },
      include: {
        fromUser: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      requests,
      pendingCount: requests.length,
    });
  } catch (error: unknown) {
    log.error(
      "Error fetching friend requests",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
