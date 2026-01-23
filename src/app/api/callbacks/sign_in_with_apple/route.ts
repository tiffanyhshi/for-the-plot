import { NextRequest, NextResponse } from "next/server";
import { createRequestLogger } from "@/lib/services/logger.service";

const log = createRequestLogger("/api/callbacks/sign_in_with_apple", "CALLBACK");

export async function GET(request: NextRequest) {
  try {
    log.info("Apple Sign-In callback received (GET)", {
      url: request.url,
      searchParams: Object.fromEntries(request.nextUrl.searchParams),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Apple Sign-In callback received",
      },
      { status: 200 },
    );
  } catch (error) {
    log.error("Apple Sign-In callback error (GET)", { error });
    return NextResponse.json(
      {
        success: false,
        error: "Callback processing failed",
      },
      { status: 200 },
    ); // Still return 200 for Apple
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    log.info("Apple Sign-In callback received (POST)", {
      url: request.url,
      bodyLength: body.length,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Apple Sign-In callback received",
      },
      { status: 200 },
    );
  } catch (error) {
    log.error("Apple Sign-In callback error (POST)", { error });
    return NextResponse.json(
      {
        success: false,
        error: "Callback processing failed",
      },
      { status: 200 },
    ); // Still return 200 for Apple
  }
}
