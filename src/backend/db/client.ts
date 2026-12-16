import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// One client per server process. In dev, hot reload would otherwise open many connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function createPrisma(): PrismaClient {
  // APP_DATABASE_URL (when set) wins over DATABASE_URL: Vercel locks the variables its Neon connection manages, so a
  // database in another region is switched on by adding this one of our own (D-121).
  const connectionString = process.env.APP_DATABASE_URL?.trim() || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and add your Neon connection string.");
  }
  // Optional cap on pooled connections (handy for small serverless pools or single-connection test databases).
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined;
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max }) });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
