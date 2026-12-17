// Sets a new password for the admin account, without the password ever appearing in a file, a log or the shell history.
//   npx tsx prisma/set-admin-password.ts <start of the expected host name> [--database <name>]
//
// It connects with DATABASE_URL (from .env, or set in this terminal). `--database neondb` keeps the same server and
// login but points at the production database of the same Neon project (D-120: `neondb` = production,
// `freshcatch_dev` = local). It prints the host and database name, stops if the host does not start with what you
// typed, then asks for the new password twice (typing is hidden). Nothing else in the database is changed.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { passwordProblem } from "../src/shared/rules/password";

const args = process.argv.slice(2);
const expected = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--database");
const dbIndex = args.indexOf("--database");
const database = dbIndex >= 0 ? args[dbIndex + 1] : undefined;
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@freshcatch.test";

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (database) url.pathname = `/${database}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/set-admin-password.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    let value = "";
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (ch: string) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", onData); process.stdout.write("\n"); return resolve(value); }
        if (c === "\u0003") { process.stdout.write("\n"); process.exit(1); } // Ctrl+C
        if (c === "\u007f" || c === "\b") value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
  try {
    const admin = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL }, select: { id: true, name: true, role: true } });
    if (!admin || admin.role !== "ADMIN") { console.error("No admin account with that email on this database. Nothing was changed."); process.exit(1); }
    const first = await askHidden("New admin password: ");
    const problem = passwordProblem(first, { name: admin.name, email: ADMIN_EMAIL });
    if (problem) { console.error(problem); process.exit(1); }
    const second = await askHidden("Type it again: ");
    if (first !== second) { console.error("The two entries do not match. Nothing was changed."); process.exit(1); }
    await prisma.user.update({ where: { id: admin.id }, data: { passwordHash: await bcrypt.hash(first, 10) } });
    console.log(`Done: the admin password on ${host} / ${url.pathname.slice(1)} was changed.`);
  } finally {
    await prisma.$disconnect();
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
