import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    console.log("Apple Sign-In callback received (GET):", {
      url: request.url,
      searchParams: Object.fromEntries(request.nextUrl.searchParams),
      headers: Object.fromEntries(request.headers),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Apple Sign-In callback received",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Apple Sign-In callback error (GET):", error);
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
    console.log("Apple Sign-In callback received (POST):", {
      url: request.url,
      body: body,
      headers: Object.fromEntries(request.headers),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Apple Sign-In callback received",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Apple Sign-In callback error (POST):", error);
    return NextResponse.json(
      {
        success: false,
        error: "Callback processing failed",
      },
      { status: 200 },
    ); // Still return 200 for Apple
  }
}
