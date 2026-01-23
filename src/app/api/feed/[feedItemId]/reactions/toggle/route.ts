import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { FeedRepository, NotificationRepository } from "@/lib/repositories";
import { FeedService } from "@/lib/services/feed.service";
import { ReactionType } from "@prisma/client";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";
import { createRequestLogger } from "@/lib/services/logger.service";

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

    // Rate limit: 60 reactions per 15 minutes
    const rateLimitResult = checkRateLimit(user.id, "REACTION");
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt);
    }

    const { feedItemId } = await params;

    // Verify access using service
    const actorId = await FeedService.verifyFeedItemAccess(feedItemId, user.id);

    // Check if reaction exists
    const existingReaction = await FeedRepository.findReaction(
      feedItemId,
      user.id,
      ReactionType.CONGRATS,
    );

    if (existingReaction) {
      // Remove reaction
      await FeedRepository.deleteReaction(existingReaction.id);

      // Also delete the notification if it exists
      if (actorId !== user.id) {
        await NotificationRepository.deleteByMetadata(actorId, "REACTION_RECEIVED", { feedItemId });
      }

      return NextResponse.json({
        reacted: false,
      });
    } else {
      // Add reaction
      await FeedRepository.createReaction({
        feedItemId,
        userId: user.id,
        type: ReactionType.CONGRATS,
      });

      // Create notification for the feed item author (if not reacting to their own post)
      if (actorId !== user.id) {
        await NotificationRepository.create({
          userId: actorId,
          type: "REACTION_RECEIVED",
          title: "Someone cheered you on!",
          message: `@${user.username || user.name} sent congrats on your activity`,
          metadata: {
            feedItemId,
            actorId: user.id,
            actorUsername: user.username,
          },
        });
      }

      return NextResponse.json({
        reacted: true,
      });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status =
      message === "Feed item not found" ? 404 : message === "Not authorized" ? 403 : 500;

    const log = createRequestLogger("/api/feed/[feedItemId]/reactions/toggle", "POST");
    log.error("Error toggling reaction", { error });
    return NextResponse.json({ error: message }, { status });
  }
}
