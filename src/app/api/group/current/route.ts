import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository } from "@/lib/repositories";

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const group = await GroupRepository.findByUserIdWithMembers(
      session.user.id,
    );

    if (!group) {
      return NextResponse.json({ group: null });
    }

    return NextResponse.json({
      group: {
        id: group.id,
        name: group.name,
        code: group.code,
        members: group.members.map((member) => ({
          id: member.id,
          name: member.name,
          email: member.email,
          image: member.image,
        })),
      },
    });
  } catch (error: unknown) {
    console.error("Error fetching current group:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
