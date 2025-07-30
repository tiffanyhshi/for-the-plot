import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository } from "@/lib/repositories";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const groups = await GroupRepository.findAllByUserIdWithMembers(
      session.user.id,
    );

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
