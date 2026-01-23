import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { GroupRepository, AlignmentRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId");

    if (!groupId) {
      return NextResponse.json({ error: "groupId parameter is required" }, { status: 400 });
    }

    // Check if user is a member of this group
    const isMember = await GroupRepository.findUserGroupMembership(user.id, groupId);

    if (!isMember) {
      return NextResponse.json({ error: "User is not a member of this group" }, { status: 403 });
    }

    // Get today's submissions for the group
    const submissions = await AlignmentRepository.findByGroupIdAndDate(groupId, new Date());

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
    const log = createRequestLogger("/api/group/submissions", "GET");
    log.error("Error fetching group submissions", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
