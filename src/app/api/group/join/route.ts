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

    const { code } = await request.json();

    if (!code || typeof code !== "string" || code.trim().length === 0) {
      return NextResponse.json({ error: "Group code is required" }, { status: 400 });
    }

    // Find group by code
    const group = await GroupRepository.findByCode(code.trim().toUpperCase());

    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    // Join user to group (this will leave their current group if any)
    await GroupRepository.joinUserToGroup(user.id, group.id);

    return NextResponse.json({
      group: {
        id: group.id,
        name: group.name,
        code: group.code,
      },
    });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/group/join", "POST");
    log.error("Error joining group", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
