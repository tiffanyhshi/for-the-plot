import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";

const createCommentSchema = z.object({
  body: z.string().min(1).max(500),
});

/**
 * POST /api/feed/:feedItemId/comments
 * Create a comment on a feed item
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
    const body = await request.json();

    // Validate
    const validation = createCommentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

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
          { error: "Not authorized to comment on this feed item" },
          { status: 403 },
        );
      }
    }

    // Create comment
    const comment = await prisma.feedComment.create({
      data: {
        feedItemId,
        authorId: user.id,
        body: validation.data.body,
      },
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
    });

    return NextResponse.json({
      comment: {
        id: comment.id,
        feedItemId: comment.feedItemId,
        authorId: comment.authorId,
        author: comment.author,
        body: comment.body,
        createdAt: comment.createdAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error("Error creating comment:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

