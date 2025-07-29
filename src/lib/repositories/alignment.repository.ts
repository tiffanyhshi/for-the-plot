import { prisma } from "../db";
import { AlignmentSubmission, User } from "@prisma/client";
import { GroupRepository } from "./group.repository";

export interface AlignmentSubmissionWithUser extends AlignmentSubmission {
  user: User;
}

export class AlignmentRepository {
  static async findByUserId(userId: string): Promise<AlignmentSubmission[]> {
    return prisma.alignmentSubmission.findMany({
      where: { userId },
      orderBy: { submittedAt: "desc" },
    });
  }

  static async findByUserIdAndDate(
    userId: string,
    date: Date,
  ): Promise<AlignmentSubmission | null> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    return prisma.alignmentSubmission.findUnique({
      where: {
        userId_date: {
          userId,
          date: startOfDay,
        },
      },
    });
  }

  static async findByGroupIdAndDate(
    groupId: string,
    date: Date,
  ): Promise<AlignmentSubmissionWithUser[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    return prisma.alignmentSubmission.findMany({
      where: {
        date: startOfDay,
        user: {
          groupId,
        },
      },
      include: {
        user: true,
      },
      orderBy: { submittedAt: "asc" },
    });
  }

  static async create(
    userId: string,
    x: number,
    y: number,
    date: Date,
  ): Promise<AlignmentSubmission> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    // Ensure DailyAlignmentAxes exists for this date
    await prisma.dailyAlignmentAxes.upsert({
      where: { date: startOfDay },
      update: {}, // Don't update if it exists
      create: {
        date: startOfDay,
        xNegativeLabel: "Structured",
        xPositiveLabel: "Creative",
        yNegativeLabel: "Introverted",
        yPositiveLabel: "Extroverted",
      },
    });

    const submission = await prisma.alignmentSubmission.create({
      data: {
        userId,
        x,
        y,
        date: startOfDay,
      },
    });

    // Update group streak if user is in a group
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { groupId: true },
    });

    if (user?.groupId) {
      try {
        await GroupRepository.updateGroupStreak(user.groupId, startOfDay);
      } catch (error) {
        // Log but don't fail the submission if streak calculation fails
        console.error("Failed to update group streak:", error);
      }
    }

    return submission;
  }

  static async getTodaysSubmission(
    userId: string,
  ): Promise<AlignmentSubmission | null> {
    const today = new Date();
    return this.findByUserIdAndDate(userId, today);
  }

  static async hasSubmittedToday(userId: string): Promise<boolean> {
    const submission = await this.getTodaysSubmission(userId);
    return !!submission;
  }
}
