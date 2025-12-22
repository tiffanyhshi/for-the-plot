import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

/**
 * GET /api/feed
 * Get feed items from friends + self
 */
export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Get URL params
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "25");
    const cursor = searchParams.get("cursor"); // ISO string of createdAt

    // Get friend IDs
    const friendshipsA = await prisma.friendship.findMany({
      where: { userAId: user.id },
      select: { userBId: true },
    });

    const friendshipsB = await prisma.friendship.findMany({
      where: { userBId: user.id },
      select: { userAId: true },
    });

    const friendIds = [
      ...friendshipsA.map((f) => f.userBId),
      ...friendshipsB.map((f) => f.userAId),
    ];

    const actorIds = [user.id, ...friendIds];

    // Build query
    const whereClause: Record<string, unknown> = {
      actorId: { in: actorIds },
    };

    if (cursor) {
      whereClause.createdAt = {
        lt: new Date(cursor),
      };
    }

    // Fetch feed items
    const feedItems = await prisma.feedItem.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        actor: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          take: 2,
          include: {
            author: {
              select: {
                id: true,
                username: true,
                name: true,
                image: true,
              },
            },
          },
        },
        reactions: {
          select: {
            id: true,
            userId: true,
            type: true,
          },
        },
        _count: {
          select: {
            comments: true,
            reactions: true,
          },
        },
      },
    });

    // Format response
    const formattedItems = feedItems.map((item) => ({
      id: item.id,
      actorId: item.actorId,
      actor: item.actor,
      type: item.type,
      entityType: item.entityType,
      summary: item.summary,
      metadata: item.metadata,
      createdAt: item.createdAt.toISOString(),
      commentCount: item._count.comments,
      congratsCount: item._count.reactions,
      viewerHasCongratulated: item.reactions.some((r) => r.userId === user.id),
      comments: item.comments.map((c) => ({
        id: c.id,
        authorId: c.authorId,
        author: c.author,
        body: c.body,
        createdAt: c.createdAt.toISOString(),
      })),
    }));

    return NextResponse.json({
      items: formattedItems,
      nextCursor:
        feedItems.length === limit
          ? feedItems[feedItems.length - 1].createdAt.toISOString()
          : null,
    });
  } catch (error: unknown) {
    console.error("Error fetching feed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

