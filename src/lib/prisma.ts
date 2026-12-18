import { PrismaClient } from "@/generated/db";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaGen?: number;
};

const GEN = 7;

export const prisma =
  globalForPrisma.prismaGen === GEN && globalForPrisma.prisma
    ? globalForPrisma.prisma
    : new PrismaClient({
        log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
      });

globalForPrisma.prisma = prisma;
globalForPrisma.prismaGen = GEN;
