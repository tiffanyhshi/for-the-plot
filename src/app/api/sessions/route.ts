import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { SessionRepository } from "@/lib/repositories";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.session;

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    // Get user's active sessions
    const activeSessions = await SessionRepository.getUserActiveSessions(user.id);

    // Get session analytics
    const analytics = await SessionRepository.getUserSessionAnalytics(user.id);

    // Format sessions for display (hide sensitive info)
    const formattedSessions = activeSessions.map((session) => {
      const deviceInfo = (session.deviceInfo as Record<string, unknown>) || {};
      return {
        id: session.id,
        platform: session.platform,
        deviceInfo: {
          operatingSystem: deviceInfo.operatingSystem as string,
          authProvider: deviceInfo.authProvider as string,
          isCurrent: session.sessionToken === request.cookies.get("capacitor-session-token")?.value,
        },
        createdAt: session.createdAt,
        lastAccessedAt: session.lastAccessedAt,
        expiresAt: session.expiresAt,
      };
    });

    return NextResponse.json({
      activeSessions: formattedSessions,
      analytics: {
        totalSessions: analytics.totalSessions,
        activeSessions: analytics.activeSessions,
        platformBreakdown: analytics.platformBreakdown,
      },
    });
  } catch (error) {
    log.error(
      "Error fetching user sessions",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authResult = await requireAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");
    const sessionId = searchParams.get("sessionId");

    if (action === "invalidate-all") {
      // Invalidate all sessions for the user (useful for security)
      await SessionRepository.invalidateAllUserSessions(user.id);

      return NextResponse.json({
        message: "All sessions invalidated successfully",
      });
    } else if (action === "invalidate-session" && sessionId) {
      // Invalidate a specific session
      const session = await SessionRepository.findBySessionToken(sessionId);

      if (!session || session.userId !== user.id) {
        return NextResponse.json({ error: "Session not found or unauthorized" }, { status: 404 });
      }

      await SessionRepository.invalidateSession(sessionId);

      return NextResponse.json({
        message: "Session invalidated successfully",
      });
    } else {
      return NextResponse.json({ error: "Invalid action or missing parameters" }, { status: 400 });
    }
  } catch (error) {
    log.error(
      "Error managing user sessions",
      error instanceof Error ? error : { error: String(error) },
    );
    return NextResponse.json({ error: "Failed to manage sessions" }, { status: 500 });
  }
}
