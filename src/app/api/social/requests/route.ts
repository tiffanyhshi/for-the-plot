import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/requests" });

/**
 * GET /api/social/requests
 * Get all pending friend requests for the current user
 */
export const GET = withAuth(async (_request, user) => {
  try {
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
});
