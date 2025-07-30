import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository, AlignmentRepository } from "@/lib/repositories";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId");

    if (!groupId) {
      return NextResponse.json(
        { error: "groupId parameter is required" },
        { status: 400 },
      );
    }

    // Check if user is a member of this group
    const isMember = await GroupRepository.findUserGroupMembership(
      session.user.id,
      groupId,
    );

    if (!isMember) {
      return NextResponse.json(
        { error: "User is not a member of this group" },
        { status: 403 },
      );
    }

    // Get today's submissions for the group
    const submissions = await AlignmentRepository.findByGroupIdAndDate(
      groupId,
      new Date(),
    );

    return NextResponse.json({
      submissions: submissions.map((submission) => ({
        id: submission.id,
        x: submission.x,
        y: submission.y,
        user: {
          id: submission.user.id,
          name: submission.user.name,
          email: submission.user.email,
          image: submission.user.image,
          color: submission.user.color,
        },
        submittedAt: submission.submittedAt,
      })),
    });
  } catch (error: unknown) {
    console.error("Error fetching group submissions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
