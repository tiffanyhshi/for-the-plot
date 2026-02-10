import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * GET /api/bingo/public/[username]
 * Get public bingo card for a user by username
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;

    // Find user by username
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        image: true,
        isProfilePublic: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get current viewer's ID (works for both web and Capacitor sessions)
    const authResult = await requireAuth(request);
    const viewerId = authResult.user?.id; // Don't return error if not authenticated

    // Users can always view their own profile
    let canView = user.isProfilePublic || viewerId === user.id;

    // If profile is private and viewer is not the owner, check if viewer is a friend
    if (!canView && viewerId) {
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            { userAId: viewerId, userBId: user.id },
            { userAId: user.id, userBId: viewerId },
          ],
        },
      });

      canView = !!friendship;
    }

    // If viewer cannot see the card, return limited info
    if (!canView) {
      return NextResponse.json({
        id: user.id,
        username: user.username,
        name: user.name,
        image: user.image,
        isProfilePublic: user.isProfilePublic,
        canView: false,
        bingoCard: null,
      });
    }

    // Fetch the user's active bingo card
    const bingoCard = await prisma.bingoCard.findFirst({
      where: { userId: user.id },
      include: {
        cells: {
          orderBy: { index: "asc" },
          select: {
            id: true,
            index: true,
            label: true,
            completedAt: true,
            image: {
              select: {
                id: true,
                url: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      id: user.id,
      username: user.username,
      name: user.name,
      image: user.image,
      isProfilePublic: user.isProfilePublic,
      canView: true,
      bingoCard: bingoCard || null,
    });
  } catch (error: unknown) {
    const { username } = await params;
    log.error("OOPS_SCREEN: Error fetching public profile - user will see error screen", {
      page: `/bingo/${username}`,
      targetUsername: username,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
