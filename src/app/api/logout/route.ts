import { NextRequest, NextResponse } from "next/server";
import { SessionRepository } from "@/lib/repositories";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.auth;

export async function POST(request: NextRequest) {
  try {
    // Get the session token from cookie to invalidate it in the database
    const sessionToken = request.cookies.get("capacitor-session-token")?.value;

    if (sessionToken) {
      log.info("Invalidating session in database");
      try {
        await SessionRepository.invalidateSession(sessionToken);
      } catch (dbError) {
        log.error(
          "Failed to invalidate session in database",
          dbError instanceof Error ? dbError : { error: String(dbError) },
        );
        // Continue with logout even if DB update fails
      }
    }

    const response = NextResponse.json({ success: true });

    // Clear the capacitor session cookie
    response.cookies.set("capacitor-session-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 0, // Expire immediately
      path: "/",
    });

    log.info("Logout completed successfully");
    return response;
  } catch (error) {
    log.error("Logout error", error instanceof Error ? error : { error: String(error) });
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
