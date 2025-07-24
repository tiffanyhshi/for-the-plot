import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository } from "@/lib/repositories";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name } = await request.json();

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Group name is required" },
        { status: 400 },
      );
    }

    // Generate unique group code
    const code = await GroupRepository.generateUniqueCode();

    // Create group
    const group = await GroupRepository.create(
      name.trim(),
      code,
      session.user.id,
    );

    // Auto-join the creator to the group
    await GroupRepository.joinUserToGroup(session.user.id, group.id);

    return NextResponse.json({
      group: {
        id: group.id,
        name: group.name,
        code: group.code,
      },
    });
  } catch (error: unknown) {
    console.error("Error creating group:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
