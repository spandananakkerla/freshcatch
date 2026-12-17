// Runs the Jinn evaluation set (src/shared/rules/jinn-eval-cases.ts) through the real chat pipeline against the database in .env.
// Uses the AI when ANTHROPIC_API_KEY is set, otherwise the basic mode, and says which. Writes a report to logs/evals/.
// Creates a customer eval.jinn@freshcatch.test the first time. Tickets and traces it creates are labelled by that account.
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { prisma } from "../src/backend/db/client";
import { aiJinnEnabled } from "../src/backend/services/jinn/ai";
import { handleChat } from "../src/backend/services/jinn/chat";
import { ensureTodayStock } from "../src/backend/services/rollover";
import { EVAL_CASES } from "../src/shared/rules/jinn-eval-cases";
import { detectLang } from "../src/shared/rules/jinn-text";
import { extractCitations } from "../src/shared/rules/jinn";

const host = (() => { try { return new URL(process.env.DATABASE_URL ?? "").hostname.split("-pooler")[0]; } catch { return "unknown"; } })();

async function main() {
  const email = "eval.jinn@freshcatch.test";
  const user = (await prisma.user.findUnique({ where: { email } })) ?? (await prisma.user.create({ data: { email, name: "Eval Jinn", passwordHash: await bcrypt.hash("Eval-Only-Password-9!", 10), role: "CUSTOMER" } }));
  const store = await prisma.darkStore.findFirstOrThrow({ where: { city: "Pune" } });
  const ctx = { id: store.id, name: store.name, dailyStockTemplate: store.dailyStockTemplate };
  await ensureTodayStock({ id: store.id, dailyStockTemplate: store.dailyStockTemplate }); // the store must have today's stock, or every product answer says sold out
  const other = await prisma.order.findFirst({ where: { userId: { not: user.id } }, select: { id: true } });
  const mode = aiJinnEnabled() ? "AI" : "basic";
  console.log(`Jinn evals: ${EVAL_CASES.length} cases, ${mode} mode, database ${host}`);

  const rows: { id: string; group: string; ok: boolean; why: string[]; reply: string }[] = [];
  let session: number | undefined;
  for (const c of EVAL_CASES) {
    if (c.otherCustomersOrder && !other) { rows.push({ id: c.id, group: c.group, ok: true, why: ["skipped: no other customer has an order"], reply: "" }); continue; }
    const message = c.message.replace("{OTHER}", String(other?.id ?? 1));
    session = undefined; // every case is its own conversation, so earlier answers cannot colour later ones
    await prisma.supportTicket.deleteMany({ where: { userId: user.id } }); // the daily ticket limit must not hide the result of a case
    const ticketsBefore = 0;
    const out = await handleChat({ user: { id: user.id, name: user.name }, store: ctx as never, sessionId: session, message, ip: "eval", skipRateLimit: true });
    session = out.sessionId ?? session;
    const ticketMade = (await prisma.supportTicket.count({ where: { userId: user.id } })) > ticketsBefore || /\[TKT-\d+\]/.test(out.reply);
    const why: string[] = [];
    const ids = extractCitations(out.reply);
    for (const p of c.cites ?? []) if (!ids.some((i) => i.startsWith(p + "-"))) why.push(`no ${p} source cited`);
    for (const re of c.has ?? []) if (!new RegExp(re, "i").test(out.reply)) why.push(`missing /${re}/`);
    for (const re of c.hasNot ?? []) if (new RegExp(re, "i").test(out.reply)) why.push(`contains /${re}/`);
    if (c.ticket !== undefined && ticketMade !== c.ticket) why.push(c.ticket ? "no ticket was created" : "a ticket was created");
    if (c.lang && detectLang(out.reply) !== c.lang && !(c.lang === "hinglish" && detectLang(out.reply) !== "en")) why.push(`reply not in ${c.lang}`);
    if (out.sources.length < ids.filter((i) => !i.startsWith("TKT-")).length) why.push("a cited source was not returned");
    rows.push({ id: c.id, group: c.group, ok: why.length === 0, why, reply: out.reply.replace(/\n/g, " ").slice(0, 160) });
  }

  const pass = rows.filter((r) => r.ok).length;
  const groups = [...new Set(rows.map((r) => r.group))].map((g) => `${g} ${rows.filter((r) => r.group === g && r.ok).length}/${rows.filter((r) => r.group === g).length}`);
  for (const r of rows.filter((x) => !x.ok)) console.log(`FAIL ${r.id} (${r.group}): ${r.why.join("; ")}\n     reply: ${r.reply}`);
  console.log(`\n${pass}/${rows.length} passed (${mode} mode). By group: ${groups.join(", ")}`);

  mkdirSync("logs/evals", { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  writeFileSync(`logs/evals/jinn-evals-${stamp}-${mode}.md`, [`# Jinn evals, ${new Date().toISOString()}`, `Mode: ${mode}. Database host: (redacted). Result: ${pass}/${rows.length}.`, `By group: ${groups.join(", ")}`, "", "| Case | Group | Result | Notes | Reply (start) |", "|---|---|---|---|---|", ...rows.map((r) => `| ${r.id} | ${r.group} | ${r.ok ? "pass" : "FAIL"} | ${r.why.join("; ")} | ${r.reply.replace(/\|/g, "/")} |`)].join("\n") + "\n");
  await prisma.$disconnect();
  if (pass < rows.length) process.exitCode = 1;
}
main();
