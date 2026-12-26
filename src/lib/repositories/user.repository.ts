import { prisma } from "../db";
import { User, UserStreak } from "@prisma/client";

export interface UserWithStreak extends User {
  streak?: UserStreak | null;
}

export class UserRepository {
  static async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  static async findByIdWithStreak(id: string): Promise<UserWithStreak | null> {
    return prisma.user.findUnique({
      where: { id },
      include: { streak: true },
    });
  }

  static async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  static async create(data: { email: string; name?: string }): Promise<User> {
    return prisma.user.create({
      data,
    });
  }

  static async update(id: string, data: Partial<User>): Promise<User> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }

  static async findPublicProfileByUsername(username: string): Promise<{
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
    isProfilePublic: boolean;
  } | null> {
    return prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        image: true,
        isProfilePublic: true,
      },
    });
  }

  static async findFriendsBasicInfo(userId: string): Promise<
    Array<{
      id: string;
      username: string | null;
      name: string | null;
      image: string | null;
    }>
  > {
    const [friendshipsA, friendshipsB] = await Promise.all([
      prisma.friendship.findMany({
        where: { userAId: userId },
        include: {
          userB: {
            select: {
              id: true,
              username: true,
              name: true,
              image: true,
            },
          },
        },
      }),
      prisma.friendship.findMany({
        where: { userBId: userId },
        include: {
          userA: {
            select: {
              id: true,
              username: true,
              name: true,
              image: true,
            },
          },
        },
      }),
    ]);

    const seen = new Set<string>();
    const result: Array<{
      id: string;
      username: string | null;
      name: string | null;
      image: string | null;
    }> = [];

    for (const f of friendshipsA) {
      if (!seen.has(f.userB.id)) {
        seen.add(f.userB.id);
        result.push(f.userB);
      }
    }
    for (const f of friendshipsB) {
      if (!seen.has(f.userA.id)) {
        seen.add(f.userA.id);
        result.push(f.userA);
      }
    }

    return result;
  }
}
