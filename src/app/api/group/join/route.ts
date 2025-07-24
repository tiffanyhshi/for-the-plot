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

    const { code } = await request.json();

    if (!code || typeof code !== "string" || code.trim().length === 0) {
      return NextResponse.json(
        { error: "Group code is required" },
        { status: 400 },
      );
    }

    // Find group by code
    const group = await GroupRepository.findByCode(code.trim().toUpperCase());

    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    // Join user to group (this will leave their current group if any)
    await GroupRepository.joinUserToGroup(session.user.id, group.id);

    return NextResponse.json({
      group: {
        id: group.id,
        name: group.name,
        code: group.code,
      },
    });
  } catch (error: unknown) {
    console.error("Error joining group:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
