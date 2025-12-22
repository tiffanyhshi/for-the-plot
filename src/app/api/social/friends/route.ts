import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

/**
 * GET /api/social/friends
 * Get all friends for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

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
                  where: { completedAt: { not: null } },
                  select: { id: true },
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
                  where: { completedAt: { not: null } },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    // Combine and format friends list with card data
    const friends = [
      ...friendshipsA.map((f) => ({
        ...f.userB,
        card: f.userB.bingoCards[0] ? {
          id: f.userB.bingoCards[0].id,
          completedCells: f.userB.bingoCards[0].cells.length,
        } : null,
        bingoCards: undefined,
      })),
      ...friendshipsB.map((f) => ({
        ...f.userA,
        card: f.userA.bingoCards[0] ? {
          id: f.userA.bingoCards[0].id,
          completedCells: f.userA.bingoCards[0].cells.length,
        } : null,
        bingoCards: undefined,
      })),
    ];

    return NextResponse.json({ friends });
  } catch (error: unknown) {
    console.error("Error fetching friends:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

