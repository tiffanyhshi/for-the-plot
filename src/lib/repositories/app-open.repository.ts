import { prisma } from "@/lib/db";
import { AppOpenStatus } from "@prisma/client";

export interface CreateAppOpenData {
  userId: string;
  platform: "web" | "ios" | "android";
  deviceInfo?: {
    model?: string;
    osVersion?: string;
    appVersion?: string;
    [key: string]: unknown;
  };
}

export interface UpdateAppOpenData {
  closedAt?: Date;
  status?: AppOpenStatus;
}

export interface AppOpenWithDuration {
  id: string;
  userId: string;
  openedAt: Date;
  closedAt: Date | null;
  durationSeconds: number | null;
  platform: string;
  deviceInfo: unknown;
  status: AppOpenStatus;
  createdAt: Date;
  updatedAt: Date;
}

export class AppOpenRepository {
  /**
   * Record a new app open event
   */
  static async create(data: CreateAppOpenData): Promise<AppOpenWithDuration> {
    return prisma.appOpen.create({
      data: {
        userId: data.userId,
        platform: data.platform,
        deviceInfo: data.deviceInfo ? JSON.parse(JSON.stringify(data.deviceInfo)) : undefined,
        status: AppOpenStatus.ACTIVE,
      },
    });
  }

  /**
   * Find an app open by ID
   */
  static async findById(id: string): Promise<AppOpenWithDuration | null> {
    return prisma.appOpen.findUnique({
      where: { id },
    });
  }

  /**
   * Find the most recent active app open for a user
   */
  static async findActiveSession(userId: string): Promise<AppOpenWithDuration | null> {
    return prisma.appOpen.findFirst({
      where: {
        userId,
        status: AppOpenStatus.ACTIVE,
      },
      orderBy: { openedAt: "desc" },
    });
  }

  /**
   * Update an app open (e.g., mark as closed or backgrounded)
   */
  static async update(id: string, data: UpdateAppOpenData): Promise<AppOpenWithDuration> {
    const updateData: {
      closedAt?: Date;
      status?: AppOpenStatus;
      durationSeconds?: number;
    } = { ...data };

    // If closing, calculate duration
    if (data.closedAt || data.status === AppOpenStatus.CLOSED) {
      const appOpen = await prisma.appOpen.findUnique({
        where: { id },
        select: { openedAt: true },
      });

      if (appOpen) {
        const closedAt = data.closedAt || new Date();
        const durationMs = closedAt.getTime() - appOpen.openedAt.getTime();
        updateData.durationSeconds = Math.round(durationMs / 1000);
        updateData.closedAt = closedAt;
      }
    }

    return prisma.appOpen.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Close all active sessions for a user (e.g., on logout)
   */
  static async closeAllActiveSessions(userId: string): Promise<number> {
    const now = new Date();

    // Get all active sessions first to calculate duration
    const activeSessions = await prisma.appOpen.findMany({
      where: {
        userId,
        status: AppOpenStatus.ACTIVE,
      },
    });

    // Update each with calculated duration
    const updates = activeSessions.map((session) => {
      const durationSeconds = Math.round((now.getTime() - session.openedAt.getTime()) / 1000);
      return prisma.appOpen.update({
        where: { id: session.id },
        data: {
          closedAt: now,
          status: AppOpenStatus.CLOSED,
          durationSeconds,
        },
      });
    });

    await Promise.all(updates);
    return activeSessions.length;
  }

  /**
   * Get app opens for a user with pagination
   */
  static async getUserAppOpens(
    userId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<AppOpenWithDuration[]> {
    const { cursor, limit = 50 } = options;

    return prisma.appOpen.findMany({
      where: {
        userId,
        ...(cursor && { createdAt: { lt: new Date(cursor) } }),
      },
      orderBy: { openedAt: "desc" },
      take: limit,
    });
  }

  /**
   * Get app open analytics for a user
   */
  static async getUserAnalytics(userId: string, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [totalOpens, totalDuration, platformBreakdown, dailyOpens] = await Promise.all([
      // Total opens
      prisma.appOpen.count({
        where: {
          userId,
          openedAt: { gte: since },
        },
      }),

      // Total duration
      prisma.appOpen.aggregate({
        where: {
          userId,
          openedAt: { gte: since },
          durationSeconds: { not: null },
        },
        _sum: { durationSeconds: true },
        _avg: { durationSeconds: true },
      }),

      // Platform breakdown
      prisma.appOpen.groupBy({
        by: ["platform"],
        where: {
          userId,
          openedAt: { gte: since },
        },
        _count: { platform: true },
      }),

      // Daily opens (last 7 days for a quick overview)
      prisma.$queryRaw<Array<{ date: Date; count: bigint }>>`
        SELECT DATE(opened_at) as date, COUNT(*) as count
        FROM "AppOpen"
        WHERE user_id = ${userId} AND opened_at >= ${since}
        GROUP BY DATE(opened_at)
        ORDER BY date DESC
        LIMIT 7
      `.catch(() => []),
    ]);

    return {
      totalOpens,
      totalDurationSeconds: totalDuration._sum.durationSeconds || 0,
      avgSessionDurationSeconds: Math.round(totalDuration._avg.durationSeconds || 0),
      platformBreakdown: platformBreakdown.reduce(
        (acc, item) => {
          acc[item.platform] = item._count.platform;
          return acc;
        },
        {} as Record<string, number>,
      ),
      dailyOpens: dailyOpens.map((d) => ({
        date: d.date,
        count: Number(d.count),
      })),
    };
  }
}
