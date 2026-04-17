import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/friends" });

/**
 * GET /api/social/friends
 * Get all friends for the current user
 */
export const GET = withAuth(async (_request, user) => {
  try {
    // Fetch friendships where user is either userA or userB
    const friendshipsA = await prisma.friendship.findMany({
      where: { userAId: user.id },
      include: {
        userB: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
            bingoCards: {
              take: 1,
              orderBy: { createdAt: "desc" },
              select: {
                id: true,
                cells: {
                  select: {
                    id: true,
                    index: true,
                    label: true,
                    completedAt: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const friendshipsB = await prisma.friendship.findMany({
      where: { userBId: user.id },
      include: {
        userA: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
            bingoCards: {
              take: 1,
              orderBy: { createdAt: "desc" },
              select: {
                id: true,
                cells: {
                  select: {
                    id: true,
                    index: true,
                    label: true,
                    completedAt: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Combine and format friends list with card data
    const friends = [
      ...friendshipsA.map((f) => {
        const card = f.userB.bingoCards[0];
        if (!card) {
          return {
            ...f.userB,
            card: null,
            bingoCards: undefined,
          };
        }

        // Exclude FREE space (index 12) from counts
        const cellsWithoutFree = card.cells.filter((c) => c.index !== 12);
        const filledCells = cellsWithoutFree.filter((c) => c.label && c.label.trim()).length;
        const completedCells = cellsWithoutFree.filter((c) => c.completedAt).length;

        return {
          ...f.userB,
          card: {
            id: card.id,
            filledCells,
            completedCells,
          },
          bingoCards: undefined,
        };
      }),
      ...friendshipsB.map((f) => {
        const card = f.userA.bingoCards[0];
        if (!card) {
          return {
            ...f.userA,
            card: null,
            bingoCards: undefined,
          };
        }

        // Exclude FREE space (index 12) from counts
        const cellsWithoutFree = card.cells.filter((c) => c.index !== 12);
        const filledCells = cellsWithoutFree.filter((c) => c.label && c.label.trim()).length;
        const completedCells = cellsWithoutFree.filter((c) => c.completedAt).length;

        return {
          ...f.userA,
          card: {
            id: card.id,
            filledCells,
            completedCells,
          },
          bingoCards: undefined,
        };
      }),
    ];

    // Same friend can appear twice if both friendship directions exist in legacy/bad data;
    // dedupe by user id so clients never render duplicate keys.
    const seenFriendIds = new Set<string>();
    const uniqueFriends = friends.filter((friend) => {
      if (seenFriendIds.has(friend.id)) return false;
      seenFriendIds.add(friend.id);
      return true;
    });

    return NextResponse.json({ friends: uniqueFriends });
  } catch (error: unknown) {
    log.error("Error fetching friends", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
