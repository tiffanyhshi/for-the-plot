import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { ReactionType } from "@prisma/client";

/**
 * POST /api/feed/:feedItemId/reactions/toggle
 * Toggle a reaction (congrats) on a feed item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ feedItemId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { feedItemId } = await params;

    // Check if feed item exists and user has access (friends-only)
    const feedItem = await prisma.feedItem.findUnique({
      where: { id: feedItemId },
      select: { actorId: true },
    });

    if (!feedItem) {
      return NextResponse.json(
        { error: "Feed item not found" },
        { status: 404 },
      );
    }

    // Check if actor is self or a friend
    const actorId = feedItem.actorId;
    const isSelf = actorId === user.id;

    if (!isSelf) {
      // Check friendship
      const friendship = await prisma.friendship.findFirst({
        where: {
          OR: [
            { userAId: user.id, userBId: actorId },
            { userAId: actorId, userBId: user.id },
          ],
        },
      });

      if (!friendship) {
        return NextResponse.json(
          { error: "Not authorized to react to this feed item" },
          { status: 403 },
        );
      }
    }

    // Check if reaction exists
    const existingReaction = await prisma.feedReaction.findUnique({
      where: {
        feedItemId_userId_type: {
          feedItemId,
          userId: user.id,
          type: ReactionType.CONGRATS,
        },
      },
    });

    if (existingReaction) {
      // Remove reaction
      await prisma.feedReaction.delete({
        where: { id: existingReaction.id },
      });

      return NextResponse.json({
        reacted: false,
      });
    } else {
      // Add reaction
      await prisma.feedReaction.create({
        data: {
          feedItemId,
          userId: user.id,
          type: ReactionType.CONGRATS,
        },
      });

      return NextResponse.json({
        reacted: true,
      });
    }
  } catch (error: unknown) {
    console.error("Error toggling reaction:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

