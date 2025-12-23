import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";

const sendRequestSchema = z.object({
  username: z.string().min(1),
});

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

    const body = await request.json();
    const validation = sendRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

    const { username } = validation.data;

    console.log(`[Friend Request] User ID ${user.id} searching for username: "${username}"`);

    // Find target user by username
    const targetUser = await prisma.user.findUnique({
      where: { username },
    });

    if (!targetUser) {
      console.log(`[Friend Request] User not found for username: "${username}"`);
      
      // Check if user exists with different casing
      const userWithDifferentCasing = await prisma.user.findFirst({
        where: {
          username: {
            equals: username,
            mode: 'insensitive',
          },
        },
      });
      
      if (userWithDifferentCasing) {
        console.log(`[Friend Request] Found user with different casing: "${userWithDifferentCasing.username}" (expected: "${username}")`);
        return NextResponse.json(
          { error: `User not found. Did you mean "${userWithDifferentCasing.username}"?` },
          { status: 404 },
        );
      }
      
      // Log all usernames to help debug
      const allUsernames = await prisma.user.findMany({
        select: { username: true },
        take: 20,
      });
      console.log(`[Friend Request] Available usernames:`, allUsernames.map(u => u.username));
      
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 },
      );
    }

    console.log(`[Friend Request] Found target user: ${targetUser.username} (${targetUser.id})`);

    // Cannot friend yourself
    if (targetUser.id === user.id) {
      console.log(`[Friend Request] User ID ${user.id} attempted to friend themselves`);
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
      console.log(`[Friend Request] Users ${user.id} and ${targetUser.id} (${targetUser.username}) are already friends`);
      return NextResponse.json(
        { error: "Already friends" },
        { status: 400 },
      );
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
      console.log(`[Friend Request] Duplicate request from ${user.id} to ${targetUser.username}`);
      return NextResponse.json(
        { error: "Friend request already sent" },
        { status: 400 },
      );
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

    console.log(`[Friend Request] Successfully created request from ${user.id} to ${targetUser.username}`);

    return NextResponse.json({
      success: true,
      request: friendRequest,
    });
  } catch (error: unknown) {
    console.error("[Friend Request] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

