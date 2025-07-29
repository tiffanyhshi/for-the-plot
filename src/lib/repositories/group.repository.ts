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
}
