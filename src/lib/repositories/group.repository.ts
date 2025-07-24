import { prisma } from "../db";
import { FriendGroup, GroupMembership, User } from "@prisma/client";

export interface GroupWithMembers extends FriendGroup {
  members: (GroupMembership & {
    user: Pick<User, "id" | "name" | "email">;
  })[];
}

export interface MembershipWithUser extends GroupMembership {
  user: Pick<User, "id" | "name" | "email">;
}

export interface CreateGroupData {
  name: string;
  ownerId: string;
}

export interface CreateMembershipData {
  groupId: string;
  userId: string;
}

export class GroupRepository {
  static async findById(id: string): Promise<FriendGroup | null> {
    return prisma.friendGroup.findUnique({
      where: { id },
    });
  }

  static async findByIdWithMembers(
    id: string,
  ): Promise<GroupWithMembers | null> {
    return prisma.friendGroup.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  static async findByOwnerId(ownerId: string): Promise<FriendGroup[]> {
    return prisma.friendGroup.findMany({
      where: { ownerId },
      orderBy: { name: "asc" },
    });
  }

  static async create(data: CreateGroupData): Promise<FriendGroup> {
    return prisma.friendGroup.create({
      data,
    });
  }

  static async update(
    id: string,
    data: Partial<FriendGroup>,
  ): Promise<FriendGroup> {
    return prisma.friendGroup.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string): Promise<void> {
    await prisma.friendGroup.delete({
      where: { id },
    });
  }

  // Membership methods
  static async findMembership(
    groupId: string,
    userId: string,
  ): Promise<GroupMembership | null> {
    return prisma.groupMembership.findUnique({
      where: {
        groupId_userId: {
          groupId,
          userId,
        },
      },
    });
  }

  static async findMembersByGroupId(
    groupId: string,
  ): Promise<MembershipWithUser[]> {
    return prisma.groupMembership.findMany({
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
    });
  }

  static async findMembersExcludingUser(
    groupId: string,
    excludeUserId: string,
  ): Promise<MembershipWithUser[]> {
    return prisma.groupMembership.findMany({
      where: {
        groupId,
        userId: { not: excludeUserId },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  static async findUserGroups(
    userId: string,
  ): Promise<(GroupMembership & { group: FriendGroup })[]> {
    return prisma.groupMembership.findMany({
      where: { userId },
      include: {
        group: true,
      },
    });
  }

  static async createMembership(
    data: CreateMembershipData,
  ): Promise<GroupMembership> {
    return prisma.groupMembership.create({
      data,
    });
  }

  static async deleteMembership(
    groupId: string,
    userId: string,
  ): Promise<void> {
    await prisma.groupMembership.delete({
      where: {
        groupId_userId: {
          groupId,
          userId,
        },
      },
    });
  }

  static async isMember(groupId: string, userId: string): Promise<boolean> {
    const membership = await this.findMembership(groupId, userId);
    return membership !== null;
  }
}
