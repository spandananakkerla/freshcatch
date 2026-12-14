import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 reads the database URL from here, not from schema.prisma.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // The Prisma CLI (migrate, seed) uses DIRECT_DATABASE_URL when set (a non-pooled Neon connection),
    // otherwise DATABASE_URL. The running app always uses the pooled DATABASE_URL (src/backend/db/client.ts).
    url: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5432/freshcatch",
  },
});
