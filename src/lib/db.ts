import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Configure Prisma client with connection pool settings for serverless
const prismaClientSingleton = () => {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
    // Connection pool configuration for serverless environments
    datasourceUrl: process.env.DATABASE_URL,
  });
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

// Always store in global in production to reuse connections across requests
globalForPrisma.prisma = prisma;
