import { prisma } from "../db";
import { FriendGroup, User } from "@prisma/client";

export interface GroupWithMembers extends FriendGroup {
  members: User[];
}

export class GroupRepository {
  static async findByCode(code: string): Promise<FriendGroup | null> {
    return prisma.friendGroup.findUnique({
      where: { code },
    });
  }

  static async findByIdWithMembers(
    id: string,
  ): Promise<GroupWithMembers | null> {
    return prisma.friendGroup.findUnique({
      where: { id },
      include: {
        members: true,
      },
    });
  }

  static async findByUserIdWithMembers(
    userId: string,
  ): Promise<GroupWithMembers | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        group: {
          include: {
            members: true,
          },
        },
      },
    });

    return user?.group || null;
  }

  static async create(
    name: string,
    code: string,
    ownerId: string,
  ): Promise<FriendGroup> {
    return prisma.friendGroup.create({
      data: {
        name,
        code,
        ownerId,
      },
    });
  }

  static async generateUniqueCode(): Promise<string> {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code: string;
    let exists = true;

    while (exists) {
      code = "";
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      const existing = await this.findByCode(code);
      exists = !!existing;
    }

    return code!;
  }

  static async findUserGroupMembership(
    userId: string,
    groupId: string,
  ): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        id: userId,
        groupId: groupId,
      },
    });
  }

  static async joinUserToGroup(userId: string, groupId: string): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: { groupId },
    });
  }

  static async leaveGroup(userId: string): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: { groupId: null },
    });
  }

  static async calculateGroupStreakForDate(
    groupId: string,
    date: Date,
  ): Promise<boolean> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    // Get group with members
    const group = await prisma.friendGroup.findUnique({
      where: { id: groupId },
      include: { members: true },
    });

    if (!group || group.members.length === 0) {
      return false;
    }

    // Count submissions for this date
    const submissionCount = await prisma.alignmentSubmission.count({
      where: {
        date: startOfDay,
        userId: { in: group.members.map((m) => m.id) },
      },
    });

    const totalMembers = group.members.length;
    const submittedMembers = submissionCount;
    const achievedStreak = submittedMembers / totalMembers > 0.5;

    // Upsert the streak day record
    await prisma.groupStreakDay.upsert({
      where: {
        groupId_date: {
          groupId,
          date: startOfDay,
        },
      },
      update: {
        totalMembers,
        submittedMembers,
        achievedStreak,
      },
      create: {
        groupId,
        date: startOfDay,
        totalMembers,
        submittedMembers,
        achievedStreak,
      },
    });

    return achievedStreak;
  }

  static async updateGroupStreak(groupId: string, date: Date): Promise<void> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const achievedStreak = await this.calculateGroupStreakForDate(
      groupId,
      date,
    );

    if (!achievedStreak) {
      // Reset streak if not achieved
      await prisma.friendGroup.update({
        where: { id: groupId },
        data: {
          currentStreak: 0,
          lastStreakDate: null,
        },
      });
      return;
    }

    // Get current group data
    const group = await prisma.friendGroup.findUnique({
      where: { id: groupId },
    });

    if (!group) return;

    const yesterday = new Date(startOfDay);
    yesterday.setDate(yesterday.getDate() - 1);

    let newStreak = 1;

    // Check if this continues a streak
    if (group.lastStreakDate) {
      const lastStreakDate = new Date(group.lastStreakDate);
      lastStreakDate.setHours(0, 0, 0, 0);

      if (lastStreakDate.getTime() === yesterday.getTime()) {
        newStreak = group.currentStreak + 1;
      }
    }

    const newLongestStreak = Math.max(group.longestStreak, newStreak);

    await prisma.friendGroup.update({
      where: { id: groupId },
      data: {
        currentStreak: newStreak,
        longestStreak: newLongestStreak,
        lastStreakDate: startOfDay,
      },
    });
  }

  static async getGroupWithStreaks(groupId: string) {
    return prisma.friendGroup.findUnique({
      where: { id: groupId },
      include: {
        members: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            color: true,
          },
        },
        streakDays: {
          orderBy: { date: "desc" },
          take: 30, // Last 30 days
        },
      },
    });
  }
}
