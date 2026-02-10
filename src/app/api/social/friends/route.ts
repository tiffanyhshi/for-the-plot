import { NextRequest, NextResponse } from "next/server";
import { requireAuth, addTokenRefreshHeader, type AuthenticatedUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/friends" });

/**
 * GET /api/social/friends
 * Get all friends for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error, newToken } = await requireAuth(request) as { user: AuthenticatedUser; newToken?: string; error?: Response };

    if (error) {
      return error;
    }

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

    const response = NextResponse.json({ friends });
    return addTokenRefreshHeader(response, newToken);
  } catch (error: unknown) {
    log.error("Error fetching friends", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
