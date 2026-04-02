import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { BingoRepository } from "@/lib/repositories";
import { createImageSchema } from "@/lib/validations/bingo";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

/**
 * POST /api/v1/bingo/images
 * Create a new bingo image record
 */
export async function POST(request: NextRequest) {
  try {
    const { error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const body = await request.json();

    // Validate request body
    const validation = createImageSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.issues },
        { status: 400 },
      );
    }

    // Create the image record using repository
    const image = await BingoRepository.createImage(validation.data);

    return NextResponse.json(
      {
        image: {
          id: image.id,
          url: image.url,
          alt: image.alt,
          width: image.width,
          height: image.height,
          createdAt: image.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    log.error(
      "Error creating bingo image",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
