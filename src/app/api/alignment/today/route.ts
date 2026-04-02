import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { AlignmentRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const submission = await AlignmentRepository.getTodaysSubmission(user.id);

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
    const log = createRequestLogger("/api/alignment/today", "GET");
    log.error("Error checking today's alignment", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
