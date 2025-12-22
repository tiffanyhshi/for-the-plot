import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

/**
 * POST /api/social/requests/[id]/approve
 * Approve a friend request
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { id } = await params;

    // Find the friend request
    const friendRequest = await prisma.friendRequest.findUnique({
      where: { id },
    });

    if (!friendRequest) {
      return NextResponse.json(
        { error: "Friend request not found" },
        { status: 404 },
      );
    }

    // Verify the request is for the current user
    if (friendRequest.toUserId !== user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 },
      );
    }

    // Create friendship with sorted IDs (smaller ID as userAId)
    const [userAId, userBId] = [friendRequest.fromUserId, friendRequest.toUserId].sort();

    await prisma.$transaction([
      // Create friendship
      prisma.friendship.create({
        data: {
          userAId,
          userBId,
        },
      }),
      // Delete the friend request
      prisma.friendRequest.delete({
        where: { id },
      }),
    ]);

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
    console.error("Error approving friend request:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

