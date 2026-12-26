import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { MigrationRequiredError } from "@/lib/db-resilience";
import {
  FeedBadRequestError,
  FeedForbiddenError,
  FeedNotFoundError,
} from "@/lib/services/feed-mutation.service";

export function feedErrorToResponse(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Invalid input",
        details: error.issues,
      },
      { status: 400 },
    );
  }

  if (
    error instanceof FeedNotFoundError ||
    error instanceof FeedForbiddenError ||
    error instanceof FeedBadRequestError ||
    error instanceof MigrationRequiredError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (error instanceof Error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
