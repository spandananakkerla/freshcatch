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
