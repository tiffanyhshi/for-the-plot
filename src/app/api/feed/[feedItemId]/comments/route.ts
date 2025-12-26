import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedRepository, NotificationRepository } from "@/lib/repositories";
import { FeedService } from "@/lib/services/feed.service";
import { createCommentSchema } from "@/lib/validations/feed";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";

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

    // Rate limit: 30 comments per 15 minutes
    const rateLimitResult = checkRateLimit(user.id, "COMMENT");
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt);
    }

    const { feedItemId } = await params;
    const body = await request.json();

    // Validate
    const validation = createCommentSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0];
      const errorMessage = firstError?.message || "invalid input";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    // Verify access using service
    const actorId = await FeedService.verifyFeedItemAccess(feedItemId, user.id);

    // Create comment
    const comment = await FeedRepository.createComment({
      feedItemId,
      authorId: user.id,
      body: validation.data.body,
    });

    // Create notification for the feed item author (if not commenting on their own post)
    if (actorId !== user.id) {
      await NotificationRepository.create({
        userId: actorId,
        type: "COMMENT_RECEIVED",
        title: "New comment",
        message: `@${user.username || user.name} commented on your activity`,
        metadata: {
          feedItemId,
          commentId: comment.id,
          actorId: user.id,
          actorUsername: user.username,
          commentPreview: validation.data.body.substring(0, 100),
        },
      });
    }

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
    const message = error instanceof Error ? error.message : "Internal server error";
    const status =
      message === "Feed item not found" ? 404 : message === "Not authorized" ? 403 : 500;

    console.error("Error creating comment:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
