// Makes an existing account a head admin or a store admin, and assigns stores (D-188). Dry run unless --apply.
//
//   npx tsx prisma/set-admin-level.ts <start of the expected host name> <email> HEAD|STORE [--stores 2,3] [--database <name>] [--apply]
//
// * HEAD does everything. STORE works only on the stores given with --stores: stock, slots, orders, and the customers and
//   tickets of those stores. A store admin cannot open products, prices, categories, settings, Jinn traces or the Activity log.
// * The account must already exist (a person signs up first). The script sets its role to ADMIN, its level, and adds the stores
//   (it never removes a store the account already has). No password is read or changed.
// * It prints the host and database name and stops if the host does not start with what you typed.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith("--") && !["--database", "--stores"].includes(args[i - 1] ?? ""));
const [expected, email, levelRaw] = positional;
const APPLY = args.includes("--apply");

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected || !email || !levelRaw) { console.error("Usage: npx tsx prisma/set-admin-level.ts ep-fragrant <email> HEAD|STORE [--stores 2,3] [--database neondb] [--apply]"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }
const upper = levelRaw.toUpperCase();
if (upper !== "HEAD" && upper !== "STORE") { console.error("The level must be HEAD or STORE."); process.exit(1); }
const level: "HEAD" | "STORE" = upper;
const storeIds = (opt("--stores") ?? "").split(",").map((s) => s.trim()).filter(Boolean).map(Number);
if (storeIds.some((n) => !Number.isInteger(n) || n < 1)) { console.error("--stores must be a comma-separated list of store numbers, for example 2,3."); process.exit(1); }
if (level === "STORE" && storeIds.length === 0) { console.error("A store admin needs at least one store: add --stores 2 (or 2,3)."); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });

async function run() {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true, name: true, role: true, adminLevel: true, storeAccess: { select: { darkStoreId: true } } } });
  if (!user) throw new Error(`No account with the email ${email}. The person must sign up first.`);
  const stores = await prisma.darkStore.findMany({ where: { id: { in: storeIds } }, select: { id: true, name: true } });
  const missing = storeIds.filter((id) => !stores.some((s) => s.id === id));
  if (missing.length) throw new Error(`No store with the number ${missing.join(", ")}.`);
  console.log(`Account: ${user.name} (now role ${user.role}, level ${user.adminLevel}, stores ${user.storeAccess.map((s) => s.darkStoreId).join(", ") || "none"})`);
  console.log(`Will become: role ADMIN, level ${level}${stores.length ? `, adding stores ${stores.map((s) => `${s.id} ${s.name}`).join("; ")}` : ""}`);
  if (!APPLY) { console.log("Dry run: nothing was written. Add --apply to write."); return; }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { role: "ADMIN", adminLevel: level } });
    for (const s of stores) await tx.storeAssignment.upsert({ where: { userId_darkStoreId: { userId: user.id, darkStoreId: s.id } }, update: {}, create: { userId: user.id, darkStoreId: s.id } });
    await tx.auditLog.create({ data: { actor: "script:set-admin-level", action: "ADMIN_LEVEL", entity: "User", entityId: String(user.id), before: { role: user.role, adminLevel: user.adminLevel }, after: { role: "ADMIN", adminLevel: level, stores: storeIds } } });
  });
  console.log("Done.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
