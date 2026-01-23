import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.feed;

/**
 * POST /api/v1/feed/[feedItemId]/toggle-privacy
 * Toggle the public/private status of a feed item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ feedItemId: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const { feedItemId } = await params;

    // Verify the feed item exists and belongs to the user
    const feedItem = await prisma.feedItem.findUnique({
      where: { id: feedItemId },
      select: { actorId: true, isPublic: true },
    });

    if (!feedItem) {
      return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
    }

    if (feedItem.actorId !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Toggle isPublic
    const updated = await prisma.feedItem.update({
      where: { id: feedItemId },
      data: { isPublic: !feedItem.isPublic },
      select: { isPublic: true },
    });

    return NextResponse.json({ isPublic: updated.isPublic });
  } catch (error) {
    log.error("Error toggling privacy", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
