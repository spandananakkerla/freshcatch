// Loads a fresh database in one go: migrations, seed data, FAQs and photos (D-120).
//   node scripts/setup-database.mjs <start of the expected host name>
// The expected host must match the start of the host in DATABASE_URL, so a wrong connection string is caught before
// anything is written. Run it with the DATABASE_URL you want to fill (in .env, or set in this terminal).
// Photos are read from photos-inbox/ (skipped if the folder is empty). Safe to repeat: the seed adds what is missing.
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";

const expected = process.argv[2];
const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const host = new URL(raw).hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
if (!expected) { console.error("Say which host you expect, for example: node scripts/setup-database.mjs ep-quiet-moon"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

// Migrations use DIRECT_DATABASE_URL when it is set, so it must point at the same place.
if (process.env.DIRECT_DATABASE_URL) {
  const d = new URL(process.env.DIRECT_DATABASE_URL);
  const dHost = d.hostname.split("-pooler")[0];
  console.log(`Direct host:   ${dHost}`);
  if (!dHost.startsWith(expected) || d.pathname !== new URL(raw).pathname) { console.error("STOP: DIRECT_DATABASE_URL points somewhere else than DATABASE_URL. Nothing was changed."); process.exit(1); }
}

const run = (label, args) => {
  console.log(`\n== ${label}`);
  const r = spawnSync(process.execPath, args, { stdio: "inherit", env: process.env });
  if (r.status !== 0) { console.error(`\nFAILED at: ${label}`); process.exit(r.status ?? 1); }
};
const tsx = "node_modules/tsx/dist/cli.mjs";
run("migrations", ["node_modules/prisma/build/index.js", "migrate", "deploy"]);
run("seed data (stores, products, reviews, settings)", [tsx, "prisma/seed.ts", "--force"]);
run("FAQs", [tsx, "prisma/sync-faqs.ts", "--prune"]);
if (existsSync("photos-inbox") && readdirSync("photos-inbox").some((f) => /\.(jpe?g|png|webp)$/i.test(f))) run("photos", [tsx, "prisma/import-photos.ts"]);
else console.log("\n== photos: skipped (no pictures in photos-inbox)");
console.log(`\nDone. ${host} is loaded.`);
