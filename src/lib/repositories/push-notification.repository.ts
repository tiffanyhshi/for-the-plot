import { prisma } from "@/lib/db";
import {
  PushNotificationStatus,
  PushNotificationType,
  PushNotification,
  Prisma,
} from "@prisma/client";

export interface CreatePushNotificationInput {
  userId: string;
  type: PushNotificationType;
  title: string;
  body: string;
  deviceToken: string;
  payload?: Prisma.InputJsonValue;
  sourceType?: string;
  sourceId?: string;
}

export interface UpdatePushNotificationInput {
  status?: PushNotificationStatus;
  apnsId?: string;
  errorMessage?: string;
  errorCode?: string;
  sentAt?: Date;
  deliveredAt?: Date;
  openedAt?: Date;
  dismissedAt?: Date;
}

export class PushNotificationRepository {
  /**
   * Create a new push notification record
   */
  static async create(input: CreatePushNotificationInput): Promise<PushNotification> {
    return prisma.pushNotification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        deviceToken: input.deviceToken,
        payload: input.payload ?? Prisma.JsonNull,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        status: "PENDING",
      },
    });
  }

  /**
   * Update a push notification record
   */
  static async update(id: string, input: UpdatePushNotificationInput): Promise<PushNotification> {
    return prisma.pushNotification.update({
      where: { id },
      data: input,
    });
  }

  /**
   * Mark notification as sent
   */
  static async markSent(id: string, apnsId?: string): Promise<PushNotification> {
    return prisma.pushNotification.update({
      where: { id },
      data: {
        status: "SENT",
        sentAt: new Date(),
        apnsId,
      },
    });
  }

  /**
   * Mark notification as failed
   */
  static async markFailed(
    id: string,
    errorMessage: string,
    errorCode?: string,
  ): Promise<PushNotification> {
    const status: PushNotificationStatus =
      errorCode === "BadDeviceToken" || errorCode === "Unregistered" ? "INVALID_TOKEN" : "FAILED";

    return prisma.pushNotification.update({
      where: { id },
      data: {
        status,
        errorMessage,
        errorCode,
        sentAt: new Date(),
      },
    });
  }

  /**
   * Mark notification as opened (user tapped it)
   */
  static async markOpened(id: string): Promise<PushNotification> {
    return prisma.pushNotification.update({
      where: { id },
      data: {
        openedAt: new Date(),
      },
    });
  }

  /**
   * Mark notification as dismissed (user swiped away)
   */
  static async markDismissed(id: string): Promise<PushNotification> {
    return prisma.pushNotification.update({
      where: { id },
      data: {
        dismissedAt: new Date(),
      },
    });
  }

  /**
   * Find notification by ID
   */
  static async findById(id: string): Promise<PushNotification | null> {
    return prisma.pushNotification.findUnique({
      where: { id },
    });
  }

  /**
   * Get notifications for a user with pagination
   */
  static async findByUser(
    userId: string,
    options: { limit?: number; cursor?: string } = {},
  ): Promise<PushNotification[]> {
    const { limit = 50, cursor } = options;

    return prisma.pushNotification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      ...(cursor && {
        skip: 1,
        cursor: { id: cursor },
      }),
    });
  }

  /**
   * Get notification stats for a user
   */
  static async getStats(userId: string): Promise<{
    total: number;
    sent: number;
    failed: number;
    opened: number;
    openRate: number;
  }> {
    const [total, sent, failed, opened] = await Promise.all([
      prisma.pushNotification.count({ where: { userId } }),
      prisma.pushNotification.count({ where: { userId, status: "SENT" } }),
      prisma.pushNotification.count({
        where: { userId, status: { in: ["FAILED", "INVALID_TOKEN"] } },
      }),
      prisma.pushNotification.count({ where: { userId, openedAt: { not: null } } }),
    ]);

    const openRate = sent > 0 ? (opened / sent) * 100 : 0;

    return { total, sent, failed, opened, openRate };
  }

  /**
   * Get aggregated stats for all notifications
   */
  static async getGlobalStats(options: { since?: Date } = {}): Promise<{
    total: number;
    sent: number;
    failed: number;
    invalidTokens: number;
    opened: number;
    openRate: number;
    byType: Record<string, number>;
  }> {
    const { since } = options;
    const where = since ? { createdAt: { gte: since } } : {};

    const [total, sent, failed, invalidTokens, opened, byTypeRaw] = await Promise.all([
      prisma.pushNotification.count({ where }),
      prisma.pushNotification.count({ where: { ...where, status: "SENT" } }),
      prisma.pushNotification.count({ where: { ...where, status: "FAILED" } }),
      prisma.pushNotification.count({ where: { ...where, status: "INVALID_TOKEN" } }),
      prisma.pushNotification.count({ where: { ...where, openedAt: { not: null } } }),
      prisma.pushNotification.groupBy({
        by: ["type"],
        where,
        _count: true,
      }),
    ]);

    const byType = byTypeRaw.reduce(
      (acc, item) => {
        acc[item.type] = item._count;
        return acc;
      },
      {} as Record<string, number>,
    );

    const openRate = sent > 0 ? (opened / sent) * 100 : 0;

    return { total, sent, failed, invalidTokens, opened, openRate, byType };
  }
}
