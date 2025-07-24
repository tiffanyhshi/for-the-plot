import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AlignmentRepository } from "@/lib/repositories";

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const submission = await AlignmentRepository.getTodaysSubmission(
      session.user.id,
    );

    return NextResponse.json({
      hasSubmitted: !!submission,
      submission: submission
        ? {
            id: submission.id,
            x: submission.x,
            y: submission.y,
            date: submission.date,
            submittedAt: submission.submittedAt,
          }
        : null,
    });
  } catch (error: unknown) {
    console.error("Error checking today's alignment:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
