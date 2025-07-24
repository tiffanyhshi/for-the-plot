import { prisma } from "../db";
import { UserStreak, User } from "@prisma/client";

export interface StreakWithUser extends UserStreak {
  user: Pick<User, "id" | "name" | "email">;
}

export interface CreateStreakData {
  userId: string;
  count: number;
  lastSubmitted: Date;
}

export interface UpdateStreakData {
  count?: number;
  lastSubmitted?: Date;
}

export class StreakRepository {
  static async findByUserId(userId: string): Promise<UserStreak | null> {
    return prisma.userStreak.findUnique({
      where: { userId },
    });
  }

  static async create(data: CreateStreakData): Promise<UserStreak> {
    return prisma.userStreak.create({
      data,
    });
  }

  static async update(
    userId: string,
    data: UpdateStreakData,
  ): Promise<UserStreak> {
    return prisma.userStreak.update({
      where: { userId },
      data,
    });
  }

  static async delete(userId: string): Promise<void> {
    try {
      await prisma.userStreak.delete({
        where: { userId },
      });
    } catch (error: unknown) {
      if (error instanceof Error && "code" in error && error.code !== "P2025") {
        throw error;
      }
      // Record not found, already deleted - ignore
    }
  }

  static async findTopStreaks(limit: number = 10): Promise<StreakWithUser[]> {
    return prisma.userStreak.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        count: "desc",
      },
      take: limit,
    });
  }

  static async count(): Promise<number> {
    return prisma.userStreak.count();
  }
}
