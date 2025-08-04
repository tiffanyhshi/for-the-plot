import { NextRequest, NextResponse } from "next/server";
import { SessionRepository } from "@/lib/repositories";

export async function POST(request: NextRequest) {
  try {
    // Get the session token from cookie to invalidate it in the database
    const sessionToken = request.cookies.get("capacitor-session-token")?.value;

    if (sessionToken) {
      console.log("🔄 Invalidating session in database...");
      try {
        await SessionRepository.invalidateSession(sessionToken);
      } catch (dbError) {
        console.error("❌ Failed to invalidate session in database:", dbError);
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

    console.log("✅ Logout completed successfully");
    return response;
  } catch (error) {
    console.error("❌ Logout error:", error);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
