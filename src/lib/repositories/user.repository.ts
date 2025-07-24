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
}
