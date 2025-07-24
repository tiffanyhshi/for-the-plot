import { prisma } from "../db";
import { AlignmentSubmission, User } from "@prisma/client";

export interface AlignmentSubmissionWithUser extends AlignmentSubmission {
  user: Pick<User, "id" | "name" | "email">;
}

export interface CreateAlignmentData {
  userId: string;
  groupId?: string;
  x: number;
  y: number;
}

export class AlignmentRepository {
  static async create(data: CreateAlignmentData): Promise<AlignmentSubmission> {
    return prisma.alignmentSubmission.create({
      data,
    });
  }

  static async findByGroupId(
    groupId: string,
  ): Promise<AlignmentSubmissionWithUser[]> {
    return prisma.alignmentSubmission.findMany({
      where: { groupId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { submittedAt: "desc" },
    });
  }

  static async findByUserId(userId: string): Promise<AlignmentSubmission[]> {
    return prisma.alignmentSubmission.findMany({
      where: { userId },
      orderBy: { submittedAt: "desc" },
    });
  }

  static async findByUserIdAndGroupId(
    userId: string,
    groupId: string,
  ): Promise<AlignmentSubmission[]> {
    return prisma.alignmentSubmission.findMany({
      where: {
        userId,
        groupId,
      },
      orderBy: { submittedAt: "desc" },
    });
  }

  static async findTodaysSubmission(
    userId: string,
  ): Promise<AlignmentSubmission | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return prisma.alignmentSubmission.findFirst({
      where: {
        userId,
        submittedAt: {
          gte: today,
          lt: tomorrow,
        },
      },
    });
  }
}
