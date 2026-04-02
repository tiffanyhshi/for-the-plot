import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import { Prisma } from "@prisma/client";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.feed;

/**
 * GET /api/v1/feed/user/[username]
 * Fetch a specific user's feed items (public only, unless it's the user's own or a friend)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;
    const url = new URL(request.url);
    const cursor = url.searchParams.get("cursor");
    const limit = parseInt(url.searchParams.get("limit") || "25", 10);

    // Get current user (optional for public view)
    const { user: currentUser } = await requireAuth(request);

    // Find the target user
    const targetUser = await prisma.user.findUnique({
      where: { username },
      select: { id: true, isProfilePublic: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if current user can view private items
    let canViewPrivate = false;

    if (currentUser) {
      if (currentUser.id === targetUser.id) {
        // Own profile
        canViewPrivate = true;
      } else {
        // Check if friends
        const friendship = await prisma.friendship.findFirst({
          where: {
            OR: [
              { userAId: currentUser.id, userBId: targetUser.id },
              { userAId: targetUser.id, userBId: currentUser.id },
            ],
          },
        });
        canViewPrivate = !!friendship;
      }
    }

    // Build query
    const where: Prisma.FeedItemWhereInput = {
      actorId: targetUser.id,
      ...(cursor && { id: { lt: cursor } }),
      ...(!canViewPrivate && { isPublic: true }),
    };

    const feedItems = await prisma.feedItem.findMany({
      where,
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
        _count: {
          select: {
            comments: true,
            reactions: true,
          },
        },
      },
    });

    // Fetch reactions and comments for each item
    const itemsWithDetails = await Promise.all(
      feedItems.map(async (item) => {
        const [reactions, comments] = await Promise.all([
          prisma.feedReaction.findMany({
            where: { feedItemId: item.id },
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  name: true,
                  image: true,
                },
              },
            },
          }),
          prisma.feedComment.findMany({
            where: { feedItemId: item.id },
            orderBy: { createdAt: "asc" },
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
          }),
        ]);

        return {
          ...item,
          reactions,
          comments,
        };
      }),
    );

    const nextCursor = feedItems.length === limit ? feedItems[feedItems.length - 1].id : null;

    return NextResponse.json({
      items: itemsWithDetails,
      nextCursor,
      hasMore: !!nextCursor,
    });
  } catch (error) {
    log.error(
      "Error fetching user feed",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to fetch user feed" }, { status: 500 });
  }
}
