// Chat privacy upkeep (D-185). Two jobs, both dry runs unless --apply:
//   1. Delete chat records older than the retention period (default 90 days): ChatTrace rows, ChatMessage rows, and chat sessions
//      left with no messages. Support tickets, orders and reviews are NOT touched.
//   2. With --scrub-existing: replace card-like numbers (13 to 19 digits) in chat and ticket text that was saved before the
//      scrubbing existed (chat messages, traces, ticket summaries, details and messages).
//
//   npx tsx prisma/purge-chat.ts <start of the expected host name> [--database <name>] [--days 90] [--scrub-existing] [--apply]
//
// It prints the host and database name and stops if the host does not start with what you typed.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { redactCardNumbers } from "../src/shared/rules/redact";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database" && args[i - 1] !== "--days");
const APPLY = args.includes("--apply");
const SCRUB = args.includes("--scrub-existing");
const days = Number(opt("--days") ?? 90);
if (!Number.isFinite(days) || days < 1) { console.error("--days must be a number of 1 or more."); process.exit(1); }

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/purge-chat.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
const CARDISH = "(^|[^0-9])[0-9]([ -]?[0-9]){12,18}([^0-9]|$)"; // the same shape the redaction looks for, for a quick filter in SQL

async function scrub(table: string, column: string): Promise<number> {
  const rows = await prisma.$queryRawUnsafe<{ id: number; v: string }[]>(`SELECT id, "${column}" AS v FROM "${table}" WHERE "${column}" ~ '${CARDISH}'`);
  let n = 0;
  for (const r of rows) {
    const clean = redactCardNumbers(r.v);
    if (clean === r.v) continue;
    n++;
    if (APPLY) await prisma.$executeRawUnsafe(`UPDATE "${table}" SET "${column}" = $1 WHERE id = $2`, clean, r.id);
  }
  return n;
}

async function run() {
  const cutoff = new Date(Date.now() - days * 24 * 3_600_000);
  console.log(`Retention: ${days} days (records before ${cutoff.toISOString()} are old).`);

  const [traces, messages] = await Promise.all([
    prisma.chatTrace.count({ where: { createdAt: { lt: cutoff } } }),
    prisma.chatMessage.count({ where: { createdAt: { lt: cutoff } } }),
  ]);
  console.log(`Older than the limit: ${traces} chat traces, ${messages} chat messages.`);
  if (APPLY) {
    await prisma.chatTrace.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await prisma.chatMessage.deleteMany({ where: { createdAt: { lt: cutoff } } });
    const emptied = await prisma.chatSession.deleteMany({ where: { createdAt: { lt: cutoff }, messages: { none: {} } } });
    console.log(`Deleted. Also removed ${emptied.count} chat sessions that had no messages left. Tickets were not touched.`);
  }

  if (SCRUB) {
    const counts = {
      chatMessages: await scrub("ChatMessage", "text"),
      traceQuestions: await scrub("ChatTrace", "question"),
      traceReplies: await scrub("ChatTrace", "reply"),
      ticketSummaries: await scrub("SupportTicket", "summary"),
      ticketDetails: await scrub("SupportTicket", "details"),
      ticketMessages: await scrub("TicketMessage", "body"),
    };
    console.log(`Card-like numbers ${APPLY ? "removed from" : "found in"}: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}.`);
  }
  if (!APPLY) console.log("Dry run: nothing was written. Add --apply to write.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
