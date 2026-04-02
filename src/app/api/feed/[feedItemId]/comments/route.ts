import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedRepository, NotificationRepository } from "@/lib/repositories";
import { FeedService } from "@/lib/services/feed.service";
import { createCommentSchema } from "@/lib/validations/feed";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";
import { extractMentions } from "@/lib/mentions";
import { prisma } from "@/lib/db";
import { createRequestLogger } from "@/lib/services/logger.service";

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

    // Extract @mentions from comment
    const mentionedUsernames = extractMentions(validation.data.body);

    // Get friends list to validate mentions
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: user.id }, { userBId: user.id }],
      },
      include: {
        userA: { select: { id: true, username: true } },
        userB: { select: { id: true, username: true } },
      },
    });

    const friendUsernames = new Set(
      friendships
        .map((f) => {
          const friend = f.userAId === user.id ? f.userB : f.userA;
          return friend.username?.toLowerCase();
        })
        .filter(Boolean),
    );

    // Notify mentioned users (only if they're friends)
    const validMentionedUsers = await prisma.user.findMany({
      where: {
        username: {
          in: mentionedUsernames.filter((username) => friendUsernames.has(username)),
          mode: "insensitive",
        },
      },
      select: { id: true, username: true },
    });

    // Create mention notifications
    await Promise.all(
      validMentionedUsers
        .filter((mentionedUser) => mentionedUser.id !== user.id) // Don't notify self
        .map((mentionedUser) =>
          NotificationRepository.create({
            userId: mentionedUser.id,
            type: "MENTION",
            title: "You were mentioned",
            message: `@${user.username || user.name} mentioned you in a comment`,
            metadata: {
              feedItemId,
              commentId: comment.id,
              actorId: user.id,
              actorUsername: user.username,
              commentPreview: validation.data.body.substring(0, 100),
            },
          }),
        ),
    );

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

    const log = createRequestLogger("/api/feed/[feedItemId]/comments", "POST");
    log.error("Error creating comment", { error });
    return NextResponse.json({ error: message }, { status });
  }
}
