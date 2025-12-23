import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";

const RESERVED_USERNAMES = [
  "bingo",
  "your-bingo",
  "install",
  "api",
  "auth",
  "admin",
  "settings",
  "me",
];

const updateProfileSchema = z.object({
  image: z.string().nullable().optional(),
  username: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-z][a-z0-9_]*$/, "Username must start with a letter and contain only lowercase letters, numbers, and underscores")
    .refine((val) => !RESERVED_USERNAMES.includes(val), {
      message: "This username is reserved",
    })
    .optional(),
  isProfilePublic: z.boolean().optional(),
});

/**
 * PATCH /api/v1/auth/profile
 * Update user profile (name, image)
 */
export async function PATCH(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const body = await request.json();
    
    console.log(`[Profile Update] User ${user.id} (${user.email}) attempting update:`, {
      requestedUsername: body.username,
      hasImage: !!body.image,
      isProfilePublic: body.isProfilePublic,
    });

    // Validate request body
    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      console.log(`[Profile Update] Validation failed for user ${user.id}:`, validation.error.issues);
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

    // Check username uniqueness if username is being updated
    if (validation.data.username) {
      console.log(`[Profile Update] Checking uniqueness for username: "${validation.data.username}"`);
      
      const existingUser = await prisma.user.findUnique({
        where: { username: validation.data.username },
      });

      if (existingUser && existingUser.id !== user.id) {
        console.log(`[Profile Update] Username "${validation.data.username}" already taken by user ${existingUser.id}`);
        return NextResponse.json(
          { error: "Username already taken" },
          { status: 400 },
        );
      }
      
      console.log(`[Profile Update] Username "${validation.data.username}" is available`);
    }

    // Update user in database
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        image: validation.data.image,
        username: validation.data.username,
        isProfilePublic: validation.data.isProfilePublic,
      },
    });
    
    console.log(`[Profile Update] Successfully updated user ${user.id}. New username: "${updatedUser.username}"`);

    return NextResponse.json({
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        image: updatedUser.image,
        username: updatedUser.username,
        isProfilePublic: updatedUser.isProfilePublic,
      },
    });
  } catch (error: unknown) {
    console.error("Error updating profile:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

