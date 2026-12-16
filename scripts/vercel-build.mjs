// Vercel build entry (package.json "vercel-build").
// Production deploys apply pending Prisma migrations first, then build the app.
// Preview and Development builds never migrate: Preview builds share the live database today (D-085/D-086).
import { spawnSync } from "node:child_process";

const env = { ...process.env };
const target = env.VERCEL_ENV ?? "local";

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: "inherit", env, shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function hostOf(url) {
  try { return new URL(url).host; } catch { return "(unreadable)"; }
}

if (target === "production") {
  // Our own APP_* variables win over the ones the Neon connection manages and Vercel locks (D-121). Both must be set together,
  // so migrations can never run against one database while the app uses another.
  if (env.APP_DATABASE_URL || env.APP_DIRECT_DATABASE_URL) {
    if (!env.APP_DATABASE_URL || !env.APP_DIRECT_DATABASE_URL) {
      console.error("vercel-build: set both APP_DATABASE_URL (pooled) and APP_DIRECT_DATABASE_URL (direct), or neither. Stopping.");
      process.exit(1);
    }
    env.DATABASE_URL = env.APP_DATABASE_URL;
    env.DIRECT_DATABASE_URL = env.APP_DIRECT_DATABASE_URL;
    delete env.DATABASE_URL_UNPOOLED;
  }
  // Prefer Neon's non-pooled URL for migrations when the integration provides one (scoped to this environment by Vercel).
  if (!env.DIRECT_DATABASE_URL && env.DATABASE_URL_UNPOOLED) env.DIRECT_DATABASE_URL = env.DATABASE_URL_UNPOOLED;
  const url = env.DIRECT_DATABASE_URL ?? env.DATABASE_URL;
  if (!url) {
    console.error("vercel-build: no DATABASE_URL in the Production environment, so migrations cannot run. Stopping.");
    process.exit(1);
  }
  console.log(`vercel-build: production deploy, applying migrations to ${hostOf(url)}`);
  run("npx", ["prisma", "migrate", "deploy"]);
} else {
  console.log(`vercel-build: ${target} build, skipping migrations`);
}

run("npx", ["next", "build"]);
