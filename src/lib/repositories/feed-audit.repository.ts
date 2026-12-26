import { prisma } from "../db";
import { FeedAuditAction, FeedAuditTargetType, FeedItemAuditLog, Prisma } from "@prisma/client";

export interface CreateFeedAuditLogData {
  actorId: string;
  targetType: FeedAuditTargetType;
  targetId: string;
  feedItemId?: string | null;
  progressUpdateId?: string | null;
  cellId?: string | null;
  action: FeedAuditAction;
  before?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
  after?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
}

export class FeedAuditRepository {
  static async create(
    data: CreateFeedAuditLogData,
    tx: Prisma.TransactionClient = prisma,
  ): Promise<FeedItemAuditLog> {
    return tx.feedItemAuditLog.create({
      data: {
        actorId: data.actorId,
        targetType: data.targetType,
        targetId: data.targetId,
        feedItemId: data.feedItemId ?? null,
        progressUpdateId: data.progressUpdateId ?? null,
        cellId: data.cellId ?? null,
        action: data.action,
        before: data.before ?? Prisma.JsonNull,
        after: data.after ?? Prisma.JsonNull,
      },
    });
  }

  static async findByTarget(
    targetType: FeedAuditTargetType,
    targetId: string,
  ): Promise<FeedItemAuditLog[]> {
    return prisma.feedItemAuditLog.findMany({
      where: { targetType, targetId },
      orderBy: { createdAt: "desc" },
    });
  }

  static async findByActor(actorId: string, limit = 50): Promise<FeedItemAuditLog[]> {
    return prisma.feedItemAuditLog.findMany({
      where: { actorId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }
}
