import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { GroupRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { name } = await request.json();

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 });
    }

    // Generate unique group code
    const code = await GroupRepository.generateUniqueCode();

    // Create group
    const group = await GroupRepository.create(name.trim(), code, user.id);

    // Auto-join the creator to the group
    await GroupRepository.joinUserToGroup(user.id, group.id);

    return NextResponse.json({
      group: {
        id: group.id,
        name: group.name,
        code: group.code,
      },
    });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/group/create", "POST");
    log.error("Error creating group", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
