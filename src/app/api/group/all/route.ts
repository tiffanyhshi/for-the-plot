import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { GroupRepository } from "@/lib/repositories";

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const groups = await GroupRepository.findAllByUserIdWithMembers(user.id);

    return NextResponse.json({
      groups: groups.map((group) => ({
        id: group.id,
        name: group.name,
        code: group.code,
        members: group.members.map((member) => ({
          id: member.id,
          name: member.name,
          email: member.email,
          image: member.image,
          color: member.color,
        })),
      })),
    });
  } catch (error: unknown) {
    console.error("Error fetching user groups:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
