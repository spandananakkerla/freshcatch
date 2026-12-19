// Gives an existing account a built-in admin role and stores (D-188, D-190). Dry run unless --apply. The Team and roles page in the
// portal does the same and more; this script is for the first owner, or when the portal cannot be opened.
//
//   npx tsx prisma/set-admin-role.ts <start of the expected host name> <email> <role> [--stores 2,3] [--database <name>] [--apply]
//
// <role> is owner, manager, operator, catalogue, support or viewer (see src/shared/rules/permissions.ts). Everyone except an owner
// needs at least one store. The account must already exist (a person signs up first). It never removes a store the account has and
// never reads or changes a password. It prints the host and database name and stops if the host does not start with what you typed.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { SYSTEM_ROLES, systemRole } from "../src/shared/rules/permissions";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith("--") && !["--database", "--stores"].includes(args[i - 1] ?? ""));
const [expected, email, roleRaw] = positional;
const APPLY = args.includes("--apply");

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
const roleKeys = SYSTEM_ROLES.map((r) => r.key).join("|");
if (!expected || !email || !roleRaw) { console.error(`Usage: npx tsx prisma/set-admin-role.ts ep-fragrant <email> ${roleKeys} [--stores 2,3] [--database neondb] [--apply]`); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }
const role = systemRole(roleRaw.toLowerCase());
if (!role) { console.error(`The role must be one of: ${roleKeys}.`); process.exit(1); }
const storeIds = (opt("--stores") ?? "").split(",").map((s) => s.trim()).filter(Boolean).map(Number);
if (storeIds.some((n) => !Number.isInteger(n) || n < 1)) { console.error("--stores must be a comma-separated list of store numbers, for example 2,3."); process.exit(1); }
if (role.key !== "owner" && storeIds.length === 0) { console.error("Everyone except an owner needs at least one store: add --stores 2 (or 2,3)."); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });

async function run() {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true, name: true, role: true, adminRoleKey: true, customRoleId: true, storeAccess: { select: { darkStoreId: true } } } });
  if (!user) throw new Error(`No account with the email ${email}. The person must sign up first.`);
  const stores = await prisma.darkStore.findMany({ where: { id: { in: storeIds } }, select: { id: true, name: true } });
  const missing = storeIds.filter((id) => !stores.some((s) => s.id === id));
  if (missing.length) throw new Error(`No store with the number ${missing.join(", ")}.`);
  console.log(`Account: ${user.name} (now ${user.role}, role ${user.customRoleId ? `custom ${user.customRoleId}` : user.adminRoleKey ?? "none"}, stores ${user.storeAccess.map((s) => s.darkStoreId).join(", ") || "none"})`);
  console.log(`Will become: ADMIN with the ${role!.name} role${stores.length ? `, adding stores ${stores.map((s) => `${s.id} ${s.name}`).join("; ")}` : ""}`);
  if (!APPLY) { console.log("Dry run: nothing was written. Add --apply to write."); return; }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { role: "ADMIN", adminRoleKey: role!.key, customRoleId: null, adminLevel: role!.key === "owner" ? "HEAD" : "STORE" } });
    for (const s of stores) await tx.storeAssignment.upsert({ where: { userId_darkStoreId: { userId: user.id, darkStoreId: s.id } }, update: {}, create: { userId: user.id, darkStoreId: s.id } });
    await tx.auditLog.create({ data: { actor: "script:set-admin-role", action: "ADMIN_LEVEL", entity: "User", entityId: String(user.id), before: { role: user.customRoleId ? `custom:${user.customRoleId}` : user.adminRoleKey ?? user.role }, after: { role: role!.name, stores: storeIds } } });
  });
  console.log("Done.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
