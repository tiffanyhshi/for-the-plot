import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { NotificationRepository } from "@/lib/repositories/notification.repository";
import { logger } from "@/lib/services/logger.service";

const log = logger.child({ route: "social/requests/approve" });

/**
 * POST /api/social/requests/[id]/approve
 * Approve a friend request
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { id } = await params;

    // Find the friend request
    const friendRequest = await prisma.friendRequest.findUnique({
      where: { id },
      include: {
        fromUser: {
          select: {
            id: true,
            username: true,
            name: true,
          },
        },
        toUser: {
          select: {
            id: true,
            username: true,
            name: true,
          },
        },
      },
    });

    if (!friendRequest) {
      return NextResponse.json({ error: "Friend request not found" }, { status: 404 });
    }

    // Verify the request is for the current user
    if (friendRequest.toUserId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Check if they're already friends (in case of race condition/double-click)
    const [userAId, userBId] = [friendRequest.fromUserId, friendRequest.toUserId].sort();

    const existingFriendship = await prisma.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
    });

    if (existingFriendship) {
      // Just delete the request and return success
      await prisma.friendRequest.delete({
        where: { id },
      });

      const remainingRequests = await prisma.friendRequest.count({
        where: {
          toUserId: user.id,
          status: "PENDING",
        },
      });

      return NextResponse.json({
        success: true,
        pendingCount: remainingRequests,
      });
    }

    // Create friendship
    await prisma.$transaction([
      prisma.friendship.create({
        data: {
          userAId,
          userBId,
        },
      }),
      prisma.friendRequest.delete({
        where: { id },
      }),
    ]);

    // Send notification to the person who sent the request
    const acceptorName = friendRequest.toUser.name || friendRequest.toUser.username || "Someone";
    await NotificationRepository.create({
      userId: friendRequest.fromUserId,
      type: "FRIEND_ACCEPTED",
      title: "friend request accepted!",
      message: `${acceptorName} accepted your friend request`,
      metadata: {
        friendId: friendRequest.toUserId,
        friendName: acceptorName,
        friendUsername: friendRequest.toUser.username,
      },
    });

    // Get updated pending count
    const remainingRequests = await prisma.friendRequest.count({
      where: {
        toUserId: user.id,
        status: "PENDING",
      },
    });

    return NextResponse.json({
      success: true,
      pendingCount: remainingRequests,
    });
  } catch (error: unknown) {
    log.error(
      "Error approving friend request",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
