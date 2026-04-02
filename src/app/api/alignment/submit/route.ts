import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { AlignmentRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { x, y } = await request.json();

    // Validate coordinates
    if (typeof x !== "number" || typeof y !== "number") {
      return NextResponse.json({ error: "x and y coordinates must be numbers" }, { status: 400 });
    }

    if (x < -10 || x > 10 || y < -10 || y > 10) {
      return NextResponse.json(
        { error: "Coordinates must be between -10 and 10" },
        { status: 400 },
      );
    }

    // Check if user has already submitted today
    const hasSubmitted = await AlignmentRepository.hasSubmittedToday(user.id);

    if (hasSubmitted) {
      return NextResponse.json(
        { error: "You have already submitted your alignment for today" },
        { status: 400 },
      );
    }

    // Create submission
    const submission = await AlignmentRepository.create(user.id, x, y, new Date());

    return NextResponse.json({
      submission: {
        id: submission.id,
        x: submission.x,
        y: submission.y,
        date: submission.date,
        submittedAt: submission.submittedAt,
      },
    });
  } catch (error: unknown) {
    const log = createRequestLogger("/api/alignment/submit", "POST");
    log.error("Error submitting alignment", { error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
