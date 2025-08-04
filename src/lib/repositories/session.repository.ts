import { prisma } from "@/lib/db";
import { JsonValue } from "@prisma/client/runtime/library";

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
    console.log("📝 Creating new session:", {
      userId: data.userId,
      platform: data.platform,
      hasDeviceInfo: !!data.deviceInfo,
    });

    const session = await prisma.userSession.create({
      data: {
        userId: data.userId,
        sessionToken: data.sessionToken,
        platform: data.platform,
        deviceInfo: data.deviceInfo
          ? JSON.parse(JSON.stringify(data.deviceInfo))
          : {},
        ipAddress: data.ipAddress,
        expiresAt: data.expiresAt,
        isActive: true,
      },
    });

    console.log("✅ Session created successfully:", session.id);
    return session;
  }

  /**
   * Find session by token
   */
  static async findBySessionToken(
    sessionToken: string,
  ): Promise<SessionInfo | null> {
    const session = await prisma.userSession.findUnique({
      where: { sessionToken },
    });

    if (session && session.isActive) {
      // Update last accessed time
      await this.updateLastAccessed(session.id);
    }

    return session;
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
   * Update last accessed time
   */
  static async updateLastAccessed(sessionId: string): Promise<void> {
    await prisma.userSession.update({
      where: { id: sessionId },
      data: { lastAccessedAt: new Date() },
    });
  }

  /**
   * Invalidate a specific session
   */
  static async invalidateSession(sessionToken: string): Promise<void> {
    console.log("❌ Invalidating session:", sessionToken);

    await prisma.userSession.update({
      where: { sessionToken },
      data: { isActive: false },
    });

    console.log("✅ Session invalidated successfully");
  }

  /**
   * Invalidate all sessions for a user
   */
  static async invalidateAllUserSessions(userId: string): Promise<void> {
    console.log("❌ Invalidating all sessions for user:", userId);

    const result = await prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });

    console.log(`✅ Invalidated ${result.count} sessions`);
  }

  /**
   * Clean up expired sessions
   */
  static async cleanupExpiredSessions(): Promise<number> {
    console.log("🧹 Cleaning up expired sessions...");

    const result = await prisma.userSession.updateMany({
      where: {
        isActive: true,
        expiresAt: { lt: new Date() },
      },
      data: { isActive: false },
    });

    console.log(`✅ Cleaned up ${result.count} expired sessions`);
    return result.count;
  }

  /**
   * Clean up old inactive sessions (older than 30 days)
   */
  static async cleanupOldSessions(): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    console.log("🗑️ Deleting old inactive sessions...");

    const result = await prisma.userSession.deleteMany({
      where: {
        isActive: false,
        lastAccessedAt: { lt: thirtyDaysAgo },
      },
    });

    console.log(`✅ Deleted ${result.count} old sessions`);
    return result.count;
  }

  /**
   * Get session analytics for a user
   */
  static async getUserSessionAnalytics(userId: string) {
    const [totalSessions, activeSessions, platformBreakdown] =
      await Promise.all([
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
