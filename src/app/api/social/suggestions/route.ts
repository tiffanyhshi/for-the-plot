import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/suggestions" });

/**
 * GET /api/social/suggestions
 * Get friend suggestions based on mutual friends
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Get user's current friends
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: user.id }, { userBId: user.id }],
      },
      select: {
        userAId: true,
        userBId: true,
      },
    });

    const friendIds = friendships.map((f) => (f.userAId === user.id ? f.userBId : f.userAId));

    // Get pending requests (both sent and received)
    const pendingRequests = await prisma.friendRequest.findMany({
      where: {
        OR: [{ fromUserId: user.id }, { toUserId: user.id }],
        status: "PENDING",
      },
      select: {
        fromUserId: true,
        toUserId: true,
      },
    });

    const requestUserIds = [
      ...pendingRequests.map((r) => r.fromUserId),
      ...pendingRequests.map((r) => r.toUserId),
    ];

    // Get friends of friends
    const friendsOfFriends = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: { in: friendIds } }, { userBId: { in: friendIds } }],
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

    // Count mutual friends for each potential friend
    const suggestionMap = new Map<
      string,
      {
        user: {
          id: string;
          username: string | null;
          name: string | null;
          image: string | null;
        };
        mutualFriendsCount: number;
        mutualFriendIds: string[];
      }
    >();

    for (const friendship of friendsOfFriends) {
      const potentialFriend = friendIds.includes(friendship.userAId)
        ? friendship.userB
        : friendship.userA;

      // Skip if it's the current user
      if (potentialFriend.id === user.id) continue;

      // Skip if already friends
      if (friendIds.includes(potentialFriend.id)) continue;

      // Skip if there's a pending request
      if (requestUserIds.includes(potentialFriend.id)) continue;

      // Skip if no username set
      if (!potentialFriend.username) continue;

      const mutualFriendId = friendIds.includes(friendship.userAId)
        ? friendship.userAId
        : friendship.userBId;

      if (!suggestionMap.has(potentialFriend.id)) {
        suggestionMap.set(potentialFriend.id, {
          user: potentialFriend,
          mutualFriendsCount: 0,
          mutualFriendIds: [],
        });
      }

      const suggestion = suggestionMap.get(potentialFriend.id)!;
      suggestion.mutualFriendsCount++;
      suggestion.mutualFriendIds.push(mutualFriendId);
    }

    // Convert to array and sort by mutual friends count
    const suggestions = Array.from(suggestionMap.values())
      .sort((a, b) => b.mutualFriendsCount - a.mutualFriendsCount)
      .slice(0, 20) // Limit to top 20
      .map((suggestion) => ({
        id: suggestion.user.id,
        username: suggestion.user.username,
        name: suggestion.user.name,
        image: suggestion.user.image,
        mutualFriendsCount: suggestion.mutualFriendsCount,
      }));

    return NextResponse.json({ suggestions });
  } catch (error: unknown) {
    log.error(
      "Error fetching friend suggestions",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
