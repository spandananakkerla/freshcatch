// Vercel build entry (package.json "vercel-build").
// Production deploys apply pending Prisma migrations first, then build the app.
// Preview and Development builds never migrate, except the staging site (branch develop) and only on its own staging database (D-205).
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
} else if (target === "preview" && env.VERCEL_GIT_COMMIT_REF === "develop") {
  // The staging site (branch develop, D-205). It has its own database and may be migrated, but never one that could be production:
  // the database name must be the one named in STAGING_DB_NAME (default freshcatch_staging), and `neondb` is always refused.
  // Like production, our own APP_ variables win over the ones the Neon connection manages and Vercel locks (D-121). Both or neither.
  if (env.APP_DATABASE_URL || env.APP_DIRECT_DATABASE_URL) {
    if (!env.APP_DATABASE_URL || !env.APP_DIRECT_DATABASE_URL) {
      console.error("vercel-build: set both APP_DATABASE_URL (pooled) and APP_DIRECT_DATABASE_URL (direct) for the develop branch, or neither. Stopping.");
      process.exit(1);
    }
    env.DATABASE_URL = env.APP_DATABASE_URL;
    env.DIRECT_DATABASE_URL = env.APP_DIRECT_DATABASE_URL;
    delete env.DATABASE_URL_UNPOOLED;
  }
  const url = env.DIRECT_DATABASE_URL ?? env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  const want = env.STAGING_DB_NAME ?? "freshcatch_staging";
  let name = "";
  try { name = new URL(url ?? "").pathname.replace(/^\//, ""); } catch { /* unreadable, handled below */ }
  if (!url || !name || name === "neondb" || name !== want) {
    console.error(`vercel-build: staging build refuses to migrate. Database "${name || "(unreadable)"}" is not the staging database "${want}". Set APP_DATABASE_URL and APP_DIRECT_DATABASE_URL for the develop branch in Vercel (Preview) to the staging database. Stopping.`);
    process.exit(1);
  }
  console.log(`vercel-build: staging deploy, applying migrations to ${hostOf(url)} / ${name}`);
  if (env.VERCEL_BUILD_DRY === "1") process.exit(0);
  env.DIRECT_DATABASE_URL = url;
  run("npx", ["prisma", "migrate", "deploy"]);
} else {
  console.log(`vercel-build: ${target} build, skipping migrations`);
}

run("npx", ["next", "build"]);
