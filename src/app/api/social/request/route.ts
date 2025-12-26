import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { sendFriendRequestSchema } from "@/lib/validations/social";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limiter";

/**
 * POST /api/social/request
 * Send a friend request to another user by username
 */
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    // Rate limit: 10 friend requests per hour
    const rateLimitResult = checkRateLimit(user.id, "FRIEND_REQUEST");
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt);
    }

    const body = await request.json();
    const validation = sendFriendRequestSchema.safeParse(body);

    if (!validation.success) {
      const firstError = validation.error.issues[0];
      const errorMessage = firstError?.message || "invalid input";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { username } = validation.data;

    // Find target user by username
    const targetUser = await prisma.user.findUnique({
      where: { username },
    });

    if (!targetUser) {
      // Check if user exists with different casing
      const userWithDifferentCasing = await prisma.user.findFirst({
        where: {
          username: {
            equals: username,
            mode: "insensitive",
          },
        },
      });

      if (userWithDifferentCasing) {
        return NextResponse.json(
          { error: `User not found. Did you mean "${userWithDifferentCasing.username}"?` },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Cannot friend yourself
    if (targetUser.id === user.id) {
      return NextResponse.json(
        { error: "Cannot send friend request to yourself" },
        { status: 400 },
      );
    }

    // Check if already friends
    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userAId: user.id, userBId: targetUser.id },
          { userAId: targetUser.id, userBId: user.id },
        ],
      },
    });

    if (existingFriendship) {
      return NextResponse.json({ error: "Already friends" }, { status: 400 });
    }

    // Check for existing pending request
    const existingRequest = await prisma.friendRequest.findFirst({
      where: {
        fromUserId: user.id,
        toUserId: targetUser.id,
        status: "PENDING",
      },
    });

    if (existingRequest) {
      return NextResponse.json({ error: "Friend request already sent" }, { status: 400 });
    }

    // Create friend request
    const friendRequest = await prisma.friendRequest.create({
      data: {
        fromUserId: user.id,
        toUserId: targetUser.id,
        status: "PENDING",
      },
      include: {
        fromUser: {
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
      success: true,
      request: friendRequest,
    });
  } catch (error: unknown) {
    console.error("[Friend Request] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
