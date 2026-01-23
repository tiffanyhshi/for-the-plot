import { prisma } from "@/lib/db";
import { JsonValue } from "@prisma/client/runtime/library";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.session;

export interface SessionData {
  userId: string;
  sessionToken: string;
  platform: "web" | "capacitor";
  deviceInfo?: {
    userAgent?: string;
    deviceModel?: string;
    operatingSystem?: string;
    appVersion?: string;
    [key: string]: unknown;
  };
  ipAddress?: string;
  expiresAt?: Date;
}

export interface SessionInfo {
  id: string;
  userId: string;
  sessionToken: string;
  platform: string;
  deviceInfo: JsonValue;
  ipAddress: string | null;
  createdAt: Date;
  lastAccessedAt: Date;
  expiresAt: Date | null;
  isActive: boolean;
}

export class SessionRepository {
  /**
   * Create a new session
   */
  static async createSession(data: SessionData): Promise<SessionInfo> {
    const session = await prisma.userSession.create({
      data: {
        userId: data.userId,
        sessionToken: data.sessionToken,
        platform: data.platform,
        deviceInfo: data.deviceInfo ? JSON.parse(JSON.stringify(data.deviceInfo)) : {},
        ipAddress: data.ipAddress,
        expiresAt: data.expiresAt,
        isActive: true,
      },
    });

    // Verify the session was persisted correctly by reading it back
    const verifySession = await prisma.userSession.findUnique({
      where: { id: session.id },
    });

    if (!verifySession) {
      log.error("Session verification failed - session not found after creation", {
        sessionId: session.id,
        userId: data.userId,
      });
    } else {
      log.debug("Session verified in database", {
        id: verifySession.id,
        isActive: verifySession.isActive,
        tokenMatch: verifySession.sessionToken === data.sessionToken,
      });
    }

    return session;
  }

  /**
   * Find session by token with retry logic for cold starts
   */
  static async findBySessionToken(sessionToken: string): Promise<SessionInfo | null> {
    const maxRetries = 2;
    let lastError: Error | null = null;
    const tokenPreview = sessionToken.substring(0, 30) + "...";

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const session = await prisma.userSession.findUnique({
          where: { sessionToken },
        });

        if (!session) {
          // Log more details to help debug - find sessions that START with the same prefix
          // This helps identify if there's a token mismatch/truncation issue
          const similarSessions = await prisma.userSession.findMany({
            where: {
              sessionToken: {
                startsWith: sessionToken.substring(0, 50),
              },
            },
            select: {
              id: true,
              userId: true,
              sessionToken: true,
              isActive: true,
              user: { select: { email: true, username: true } },
            },
          });

          if (similarSessions.length > 0) {
            log.debug("Session lookup: NOT FOUND but found similar sessions", {
              tokenPreview,
              similarCount: similarSessions.length,
              similar: similarSessions.map((s) => ({
                email: s.user.email,
                username: s.user.username,
                isActive: s.isActive,
                exactMatch: s.sessionToken === sessionToken,
                cookieTokenLength: sessionToken.length,
                dbTokenLength: s.sessionToken.length,
              })),
            });
          } else {
            // No similar sessions - check total count
            const sessionCount = await prisma.userSession.count();
            log.debug("Session lookup: NOT FOUND, no similar tokens", {
              tokenPreview,
              totalSessions: sessionCount,
            });
          }
        } else {
          log.debug("Session lookup: found", {
            sessionId: session.id,
            isActive: session.isActive,
            userId: session.userId,
          });
        }

        if (session && session.isActive) {
          // Update last accessed time (don't await to avoid blocking auth)
          this.updateLastAccessed(session.id).catch((err) => {
            log.error(
              "Failed to update lastAccessedAt",
              err instanceof Error ? err : { error: String(err) },
            );
          });
        }

        return session;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        log.error("Session lookup attempt failed", {
          attempt: attempt + 1,
          tokenPreview,
          error: lastError.message,
        });

        // Only retry on connection-related errors
        if (attempt < maxRetries && this.isRetryableError(lastError)) {
          // Brief delay before retry
          await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
          continue;
        }
        break;
      }
    }

    // If all retries failed, throw the error
    if (lastError) {
      throw lastError;
    }
    return null;
  }

  /**
   * Check if an error is retryable (connection issues)
   */
  private static isRetryableError(error: Error): boolean {
    const message = error.message.toLowerCase();
    return (
      message.includes("connection") ||
      message.includes("timeout") ||
      message.includes("econnreset") ||
      message.includes("socket") ||
      message.includes("pool")
    );
  }

  /**
   * Get all active sessions for a user
   */
  static async getUserActiveSessions(userId: string): Promise<SessionInfo[]> {
    return await prisma.userSession.findMany({
      where: {
        userId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { lastAccessedAt: "desc" },
    });
  }

  /**
   * Update last accessed time and extend session expiration (sliding window)
   */
  static async updateLastAccessed(sessionId: string): Promise<void> {
    // Extend session by 30 days from now (sliding expiration)
    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + 30);

    await prisma.userSession.update({
      where: { id: sessionId },
      data: {
        lastAccessedAt: new Date(),
        expiresAt: newExpiresAt,
      },
    });
  }

  /**
   * Invalidate a specific session
   */
  static async invalidateSession(sessionToken: string): Promise<void> {
    await prisma.userSession.update({
      where: { sessionToken },
      data: { isActive: false },
    });
  }

  /**
   * Invalidate all sessions for a user
   */
  static async invalidateAllUserSessions(userId: string): Promise<void> {
    await prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
  }

  /**
   * Clean up expired sessions
   */
  static async cleanupExpiredSessions(): Promise<number> {
    const result = await prisma.userSession.updateMany({
      where: {
        isActive: true,
        expiresAt: { lt: new Date() },
      },
      data: { isActive: false },
    });

    return result.count;
  }

  /**
   * Clean up old inactive sessions (older than 30 days)
   */
  static async cleanupOldSessions(): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await prisma.userSession.deleteMany({
      where: {
        isActive: false,
        lastAccessedAt: { lt: thirtyDaysAgo },
      },
    });

    return result.count;
  }

  /**
   * Get session analytics for a user
   */
  static async getUserSessionAnalytics(userId: string) {
    const [totalSessions, activeSessions, platformBreakdown] = await Promise.all([
      // Total sessions count
      prisma.userSession.count({
        where: { userId },
      }),

      // Active sessions count
      prisma.userSession.count({
        where: {
          userId,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      }),

      // Platform breakdown
      prisma.userSession.groupBy({
        by: ["platform"],
        where: { userId },
        _count: { platform: true },
      }),
    ]);

    return {
      totalSessions,
      activeSessions,
      platformBreakdown: platformBreakdown.reduce(
        (acc, item) => {
          acc[item.platform] = item._count.platform;
          return acc;
        },
        {} as Record<string, number>,
      ),
    };
  }
}
