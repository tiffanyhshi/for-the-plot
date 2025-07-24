import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../../lib/auth";
import { AlignmentService } from "../../../../../lib/services/alignment";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { groupId } = await params;

    if (!groupId) {
      return NextResponse.json(
        { error: "Group ID is required" },
        { status: 400 },
      );
    }

    const submissions = await AlignmentService.getGroupSubmissions(
      groupId,
      session.user.id,
    );

    return NextResponse.json({
      submissions,
    });
  } catch (error: unknown) {
    console.error("Error fetching group submissions:", error);

    if (
      error instanceof Error &&
      error.message === "User is not a member of this group"
    ) {
      return NextResponse.json(
        { error: "Forbidden: Not a member of this group" },
        { status: 403 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
