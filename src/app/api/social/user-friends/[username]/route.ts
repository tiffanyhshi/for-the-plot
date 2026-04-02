import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/user-friends" });

/**
 * GET /api/social/user-friends/[username]
 * Get a user's friends list (limited) with friend count and mutual friends count
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;

    // Find the target user
    const targetUser = await prisma.user.findUnique({
      where: { username },
      select: { id: true, isProfilePublic: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get current viewer (optional - works for both authenticated and unauthenticated)
    const authResult = await requireAuth(request);
    const viewerId = authResult.user?.id;

    // Get target user's friendships
    const targetFriendships = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: targetUser.id }, { userBId: targetUser.id }],
      },
      include: {
        userA: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
        userB: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
      },
    });

    // Extract friend IDs and friend objects
    const targetFriendIds = targetFriendships.map((f) =>
      f.userAId === targetUser.id ? f.userBId : f.userAId,
    );

    const friends = targetFriendships.map((f) =>
      f.userAId === targetUser.id ? f.userB : f.userA,
    );

    // Calculate mutual friends if viewer is authenticated
    let mutualFriendsCount = 0;
    let mutualFriendIds: string[] = [];

    if (viewerId && viewerId !== targetUser.id) {
      // Get viewer's friends
      const viewerFriendships = await prisma.friendship.findMany({
        where: {
          OR: [{ userAId: viewerId }, { userBId: viewerId }],
        },
        select: {
          userAId: true,
          userBId: true,
        },
      });

      const viewerFriendIds = viewerFriendships.map((f) =>
        f.userAId === viewerId ? f.userBId : f.userAId,
      );

      // Find mutual friends (intersection of both friend lists)
      mutualFriendIds = targetFriendIds.filter((id) => viewerFriendIds.includes(id));
      mutualFriendsCount = mutualFriendIds.length;
    }

    // Return ALL friends with isMutual flag
    const allFriends = friends.map((f) => ({
      id: f.id,
      username: f.username,
      name: f.name,
      image: f.image,
      isMutual: mutualFriendIds.includes(f.id),
    }));

    // Sort: mutual friends first, then others
    allFriends.sort((a, b) => {
      if (a.isMutual && !b.isMutual) return -1;
      if (!a.isMutual && b.isMutual) return 1;
      return 0;
    });

    return NextResponse.json({
      friendsCount: friends.length,
      friends: allFriends,
      mutualFriendsCount,
    });
  } catch (error: unknown) {
    log.error(
      "Error fetching user friends",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

