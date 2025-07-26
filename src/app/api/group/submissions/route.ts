import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository, AlignmentRepository } from "@/lib/repositories";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's current group
    const group = await GroupRepository.findByUserIdWithMembers(
      session.user.id,
    );

    if (!group) {
      return NextResponse.json(
        { error: "User is not in a group" },
        { status: 400 },
      );
    }

    // Get today's submissions for the group
    const submissions = await AlignmentRepository.findByGroupIdAndDate(
      group.id,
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
