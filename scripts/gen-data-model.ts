// Generates the data-model documents from the real source of truth, so they cannot drift:
//   design/data-model.md, design/data-model.html, design/erd/*.mmd (diagram sources),
//   and embeds design/erd/*.svg when they have been rendered.
// Run: npm run docs:model
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const schema = fs.readFileSync(path.join(root, "prisma/schema.prisma"), "utf8");

interface Field { name: string; type: string; optional: boolean; list: boolean; attrs: string; comment: string }
interface Model { name: string; doc: string; fields: Field[]; uniques: string[][] }

// ---------- parse the Prisma schema ----------
const enums = new Map<string, string[]>();
const models = new Map<string, Model>();
{
  const lines = schema.split("\n");
  let cur: { kind: "enum" | "model"; name: string; doc: string } | null = null;
  let pendingDoc = "";
  let m: Model | null = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!cur) {
      if (line.startsWith("///")) { pendingDoc += (pendingDoc ? " " : "") + line.slice(3).trim(); continue; }
      const h = /^(enum|model)\s+(\w+)\s*\{/.exec(line);
      if (h) {
        cur = { kind: h[1] as "enum" | "model", name: h[2], doc: pendingDoc };
        pendingDoc = "";
        if (cur.kind === "enum") enums.set(cur.name, []);
        else { m = { name: cur.name, doc: cur.doc, fields: [], uniques: [] }; models.set(cur.name, m); }
      } else if (!line.startsWith("//")) pendingDoc = "";
      continue;
    }
    if (line === "}") { cur = null; m = null; continue; }
    if (!line || line.startsWith("//")) continue;
    if (cur.kind === "enum") { enums.get(cur.name)!.push(line.split(/\s+/)[0]); continue; }
    if (line.startsWith("@@unique")) {
      const cols = /\[([^\]]+)\]/.exec(line)?.[1].split(",").map((s) => s.trim()) ?? [];
      m!.uniques.push(cols);
      continue;
    }
    if (line.startsWith("@@")) continue;
    const comment = line.includes("//") ? line.slice(line.indexOf("//") + 2).trim() : "";
    const code = line.includes("//") ? line.slice(0, line.indexOf("//")).trim() : line;
    const f = /^(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)$/.exec(code);
    if (f) m!.fields.push({ name: f[1], type: f[2], list: !!f[3], optional: !!f[4], attrs: f[5] ?? "", comment });
  }
}
const isModel = (t: string) => models.has(t);

// ---------- groups ----------
const GROUPS: { id: string; title: string; blurb: string; members: string[] }[] = [
  { id: "access", title: "People, addresses and store access", blurb: "Who can sign in, where they live, and which stores an admin may manage.", members: ["User", "Address", "StoreAssignment", "DarkStore"] },
  { id: "stores", title: "Stores, slots and days", blurb: "Each dark store, its delivery slots, the per-day slot instances that count bookings, and the daily stock roll-over markers.", members: ["DarkStore", "SlotTemplate", "SlotInstance", "StoreDay", "TopUpMarker"] },
  { id: "catalogue", title: "Catalogue and stock", blurb: "Products with cuts and prices (shared by all stores), and stock as batches with a movement ledger (per store).", members: ["Product", "ProductTag", "ProductCut", "Batch", "StockMovement", "DarkStore"] },
  { id: "orders", title: "Cart, orders and payment", blurb: "The cart per user, then orders with one item per pack, status history, one payment, and credits for under-packed lines.", members: ["Cart", "CartItem", "Order", "OrderItem", "OrderEvent", "Payment", "Credit"] },
  { id: "support", title: "Support, FAQ and the Jinn agent", blurb: "Tickets raised by customers, Jinn or the butcher station, FAQ entries and chat history.", members: ["FaqItem", "SupportTicket", "TicketMessage", "ChatSession", "ChatMessage"] },
  { id: "system", title: "System", blurb: "Settings and the audit trail. No relations: they stand alone on purpose.", members: ["AppSetting", "AuditLog"] },
];

// ---------- relations ----------
interface Rel { parent: string; child: string; label: string; optional: boolean; oneToOne: boolean }
const rels: Rel[] = [];
for (const m of models.values()) {
  for (const f of m.fields) {
    const r = /@relation\(fields:\s*\[(\w+)\]/.exec(f.attrs);
    if (!r || !isModel(f.type)) continue;
    const fk = m.fields.find((x) => x.name === r[1]);
    const oneToOne = !!fk && (/@unique/.test(fk.attrs) || m.uniques.some((u) => u.length === 1 && u[0] === fk.name));
    rels.push({ parent: f.type, child: m.name, label: r[1], optional: !!fk?.optional, oneToOne });
  }
}
const fkNames = (m: Model) => new Set(rels.filter((r) => r.child === m.name).map((r) => r.label));

// ---------- mermaid ----------
function mermaid(members: string[], withAttrs: boolean): string {
  const set = new Set(members);
  const touched = new Set<string>();
  const relLines: string[] = [];
  for (const r of rels) {
    if (!set.has(r.parent) && !set.has(r.child)) continue;
    if (!withAttrs && (!set.has(r.parent) || !set.has(r.child))) continue;
    touched.add(r.parent); touched.add(r.child);
    const card = r.oneToOne ? "||--o|" : r.optional ? "|o--o{" : "||--o{";
    relLines.push(`  ${r.parent} ${card} ${r.child} : "${r.label}"`);
  }
  const lines = ["erDiagram"];
  for (const name of new Set([...members, ...touched])) {
    const m = models.get(name)!;
    if (!withAttrs || !set.has(name)) { lines.push(`  ${name} {\n  }`); continue; }
    const fks = fkNames(m);
    const attrs = m.fields.filter((f) => !isModel(f.type)).map((f) => {
      const keys = [/@id\b/.test(f.attrs) ? "PK" : "", fks.has(f.name) ? "FK" : "", /@unique/.test(f.attrs) ? "UK" : ""].filter(Boolean).join(",");
      return `    ${f.type} ${f.name}${keys ? " " + keys : ""}${f.optional ? ' "optional"' : ""}`;
    });
    lines.push(`  ${name} {\n${attrs.join("\n")}\n  }`);
  }
  return [...lines, ...relLines].join("\n") + "\n";
}

// ---------- tables ----------
function fieldRows(m: Model): { name: string; type: string; notes: string }[] {
  const fks = fkNames(m);
  return m.fields.filter((f) => !isModel(f.type)).map((f) => {
    const notes: string[] = [];
    if (/@id\b/.test(f.attrs)) notes.push("primary key");
    const rel = rels.find((r) => r.child === m.name && r.label === f.name);
    if (fks.has(f.name) && rel) notes.push(`links to ${rel.parent}`);
    if (/@unique/.test(f.attrs)) notes.push("unique");
    const d = /@default\(([^)]*\)?)\)/.exec(f.attrs)?.[1];
    if (d && !/autoincrement/.test(d)) notes.push(`default ${d.replace(/^"|"$/g, "")}`);
    if (f.optional) notes.push("optional");
    if (f.comment) notes.push(f.comment);
    return { name: f.name, type: f.type + (enums.has(f.type) ? " (enum)" : ""), notes: notes.join("; ") };
  });
}

// ---------- hand-written parts ----------
const CONVENTIONS = [
  "Money is stored as whole paise (integers), never decimals. Rs 120.50 is 12050.",
  "Weights are stored as whole grams. Prices are per kg of net weight (what the customer receives); stock is counted in gross grams (what is bought).",
  "Gross grams to pull = ceil(net x 100 / yield percent). The price is fixed when the order is placed, so later price edits never change old orders (OrderItem keeps its own copy of name, cut, price and yield).",
  "Times are stored in UTC. Business days, slot cut-offs and display use Asia/Kolkata. Calendar-day columns (receivedOn, expiresOn, SlotInstance.date, StoreDay.date) hold the Kolkata date as a date.",
  "Stock never goes negative or above what was received: a database CHECK keeps 0 <= reservedG <= onHandG, and every reservation is a conditional UPDATE so two buyers cannot take the same grams.",
  "Every stock change leaves a StockMovement row (RECEIVE, RESERVE, RELEASE, CONSUME, WASTE, ADJUST), so on-hand and reserved can always be rebuilt from the ledger: reserved = RESERVE - RELEASE - CONSUME.",
  "Slot places: SlotInstance.bookedCount is raised only while bookedCount < capacity (conditional UPDATE), so a slot never takes more than its capacity.",
  "Catalogue rows are hidden (active = false), never deleted, because orders point to them. Admin changes are written to AuditLog with before and after.",
  "Card numbers are never stored: only the last 4 digits and a fake transaction id.",
];

const WRITES: [string, string, string][] = [
  ["Sign up / log in", "User", "Cart is created on first add"],
  ["Choose location", "(cookie only)", "DarkStore read for the nearest store"],
  ["Browse, search, filter", "none", "Product, ProductCut, ProductTag, Batch"],
  ["Add to cart", "Cart, CartItem", "ProductCut, Batch (availability)"],
  ["Checkout", "Address, Order, OrderItem, Payment, OrderEvent, SlotInstance.bookedCount, Batch.reservedG, StockMovement(RESERVE), CartItem (emptied)", "DarkStore, SlotTemplate"],
  ["Order for tomorrow", "Order.stockPending = true; no stock reserved yet", "Reserved when that day's stock is created"],
  ["Daily stock (demo auto, or admin)", "Batch, StockMovement(RECEIVE / WASTE / ADJUST), StoreDay; scheduled orders take stock", "DarkStore.dailyStockTemplate, scheduled Orders"],
  ["Order moves forward (demo auto, or admin)", "Order.status, OrderEvent; on delivery Batch and StockMovement(CONSUME), Payment (COD collected)", ""],
  ["Order cancelled (admin)", "Order.status, OrderEvent, StockMovement(RELEASE), Batch.reservedG, SlotInstance.bookedCount, Payment (refunded)", ""],
  ["Admin edits products", "Product, ProductCut, ProductTag, AuditLog", ""],
  ["Support and Jinn (planned)", "SupportTicket, TicketMessage, ChatSession, ChatMessage, Credit", "FaqItem, the user's own Orders, live stock"],
];

const TYPE_FILES: [string, string][] = [
  ["catalogue.ts", "Product list and product page"],
  ["cart.ts", "Cart page and totals"],
  ["slots.ts", "Delivery days and slots"],
  ["orders.ts", "Order history, order detail, saved addresses"],
  ["support.ts", "Account and support tickets"],
  ["admin.ts", "Everything the admin portal shows"],
];

// ---------- CHECK constraints written by hand in the migrations ----------
const checks: { table: string; name: string; rule: string }[] = [];
for (const dir of fs.readdirSync(path.join(root, "prisma/migrations"))) {
  const f = path.join(root, "prisma/migrations", dir, "migration.sql");
  if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    const c = /ALTER TABLE "(\w+)" ADD CONSTRAINT "(\w+)" CHECK \((.*)\);/.exec(l);
    if (c) checks.push({ table: c[1], name: c[2], rule: c[3].replace(/"/g, "") });
  }
}

// ---------- outputs ----------
const erdDir = path.join(root, "design/erd");
fs.mkdirSync(erdDir, { recursive: true });
const overview = mermaid([...models.keys()], false);
fs.writeFileSync(path.join(erdDir, "overview.mmd"), overview);
for (const g of GROUPS) fs.writeFileSync(path.join(erdDir, `${g.id}.mmd`), mermaid(g.members, true));

const svg = (id: string) => { const p = path.join(erdDir, `${id}.svg`); return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; };
const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const typeBlocks = TYPE_FILES.map(([f, what]) => ({ f, what, code: fs.readFileSync(path.join(root, "src/shared/types", f), "utf8").trim() }));
const enumList = [...enums.entries()];
const modelNames = [...models.keys()];

// Markdown
let md = `# Data model and schema\n\n> Generated by \`npm run docs:model\` from \`prisma/schema.prisma\` and \`src/shared/types\`. Do not edit by hand; change the schema and run it again.\n\n`;
md += `${modelNames.length} tables, ${enumList.length} enums. Database: PostgreSQL (Neon) through Prisma. Pictures of the diagrams are in \`design/data-model.html\`; the diagram sources are in \`design/erd/*.mmd\` (Mermaid, which GitHub renders).\n\n## 1. Conventions\n\n${CONVENTIONS.map((c) => `- ${c}`).join("\n")}\n\n## 2. Overview\n\n\`\`\`mermaid\n${overview}\`\`\`\n\n`;
let n = 3;
for (const g of GROUPS) {
  md += `## ${n++}. ${g.title}\n\n${g.blurb}\n\n\`\`\`mermaid\n${mermaid(g.members, true)}\`\`\`\n\n`;
  for (const name of g.members) {
    if (g.id === "catalogue" && name === "DarkStore") continue;
    const m = models.get(name)!;
    if (g.id === "stores" && name === "DarkStore") continue;
    md += `### ${m.name}\n\n${m.doc ? m.doc + "\n\n" : ""}| Column | Type | Notes |\n|---|---|---|\n${fieldRows(m).map((r) => `| ${r.name} | ${r.type} | ${r.notes} |`).join("\n")}\n\n`;
    if (m.uniques.length) md += `Unique together: ${m.uniques.map((u) => `(${u.join(", ")})`).join(", ")}.\n\n`;
  }
}
md += `## ${n++}. Enums\n\n| Enum | Values |\n|---|---|\n${enumList.map(([k, v]) => `| ${k} | ${v.join(", ")} |`).join("\n")}\n\n`;
md += `## ${n++}. Database rules (CHECK constraints)

Enforced by PostgreSQL itself, whatever the application does.

| Table | Rule | Name |
|---|---|---|
${checks.map((c) => `| ${c.table} | ${c.rule} | ${c.name} |`).join("\n")}

`;
md += `## ${n++}. Who writes what\n\n| Action | Writes | Reads |\n|---|---|---|\n${WRITES.map((w) => `| ${w[0]} | ${w[1]} | ${w[2]} |`).join("\n")}\n\n`;
md += `## ${n++}. Data models used by the screens (view models)\n\nThe database rows are shaped into these types by the backend and handed to the frontend. They live in \`src/shared/types\` and contain no database types.\n\n${typeBlocks.map((t) => `### ${t.f}: ${t.what}\n\n\`\`\`ts\n${t.code}\n\`\`\`\n`).join("\n")}`;
fs.writeFileSync(path.join(root, "design/data-model.md"), md);

// HTML
const css = `*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,Segoe UI,Arial,sans-serif;color:#1b1b1b;background:#f6f5f1}header{background:#14402F;color:#fff;padding:22px 28px}header h1{margin:0 0 4px}header p{margin:0;opacity:.85;max-width:900px}
nav{position:sticky;top:0;background:#fff;border-bottom:1px solid #ccc;padding:9px 28px;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 14px;z-index:2}nav a{color:#14402F}
main{max-width:1180px;margin:0 auto;padding:6px 28px 60px}h2{margin:36px 0 6px;border-bottom:3px solid #14402F;padding-bottom:4px}h3{margin:22px 0 4px}
table{border-collapse:collapse;width:100%;background:#fff;font-size:14px;margin:6px 0 14px}th,td{border:1px solid #d6d2c4;padding:5px 9px;text-align:left;vertical-align:top}th{background:#ebe6d6}
.erd{background:#fff;border:1px solid #ccc;border-radius:8px;padding:10px;overflow:auto;margin:10px 0}.erd svg{max-width:none;height:auto}
pre{background:#fff;border:1px solid #ccc;border-radius:6px;padding:10px;overflow:auto;font-size:13px}code{font-family:Consolas,monospace}details{margin:6px 0}summary{cursor:pointer;color:#14402F}
ul{padding-left:20px}li{margin:4px 0}.note{background:#fff3cd;border:1px solid #b58900;padding:6px 10px;border-radius:6px}`;
const diagram = (id: string, src: string) => {
  const s = svg(id);
  return `<div class="erd">${s ?? `<p class="note">Diagram image not rendered yet. Open <code>design/erd/${id}.mmd</code> in a Mermaid viewer (GitHub shows it in data-model.md).</p>`}</div><details><summary>Diagram source (Mermaid)</summary><pre>${escHtml(src)}</pre></details>`;
};
let h = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FreshCatch data model</title><style>${css}</style></head><body><header><h1>FreshCatch data model and schema</h1><p>Generated from <code>prisma/schema.prisma</code> and <code>src/shared/types</code>. ${modelNames.length} tables, ${enumList.length} enums. Screens are in <a href="wireframes/index.html" style="color:#fff">wireframes/index.html</a>.</p></header>`;
h += `<nav aria-label="Sections"><a href="#conv">Conventions</a><a href="#overview">Overview</a>${GROUPS.map((g) => `<a href="#${g.id}">${escHtml(g.title)}</a>`).join("")}<a href="#enums">Enums</a><a href="#checks">Database rules</a><a href="#writes">Who writes what</a><a href="#views">View models</a></nav><main>`;
h += `<h2 id="conv">Conventions</h2><ul>${CONVENTIONS.map((c) => `<li>${escHtml(c)}</li>`).join("")}</ul>`;
h += `<h2 id="overview">Overview (all tables and how they link)</h2>${diagram("overview", overview)}`;
for (const g of GROUPS) {
  h += `<h2 id="${g.id}">${escHtml(g.title)}</h2><p>${escHtml(g.blurb)}</p>${diagram(g.id, mermaid(g.members, true))}`;
  for (const name of g.members) {
    if (name === "DarkStore" && g.id !== "access" && g.id !== "stores") continue;
    if (name === "DarkStore" && g.id === "stores") continue;
    const m = models.get(name)!;
    h += `<h3>${m.name}</h3>${m.doc ? `<p>${escHtml(m.doc)}</p>` : ""}<table><thead><tr><th>Column</th><th>Type</th><th>Notes</th></tr></thead><tbody>${fieldRows(m).map((r) => `<tr><td><code>${r.name}</code></td><td>${escHtml(r.type)}</td><td>${escHtml(r.notes)}</td></tr>`).join("")}</tbody></table>${m.uniques.length ? `<p>Unique together: ${m.uniques.map((u) => `(${u.join(", ")})`).join(", ")}.</p>` : ""}`;
  }
}
h += `<h2 id="enums">Enums</h2><table><thead><tr><th>Enum</th><th>Values</th></tr></thead><tbody>${enumList.map(([k, v]) => `<tr><td><code>${k}</code></td><td>${v.join(", ")}</td></tr>`).join("")}</tbody></table>`;
h += `<h2 id="checks">Database rules (CHECK constraints)</h2><p>Enforced by PostgreSQL itself, whatever the application does.</p><table><thead><tr><th>Table</th><th>Rule</th><th>Name</th></tr></thead><tbody>${checks.map((c) => `<tr><td>${c.table}</td><td><code>${escHtml(c.rule)}</code></td><td>${c.name}</td></tr>`).join("")}</tbody></table>`;
h += `<h2 id="writes">Who writes what</h2><table><thead><tr><th>Action</th><th>Writes</th><th>Reads</th></tr></thead><tbody>${WRITES.map((w) => `<tr><td>${escHtml(w[0])}</td><td>${escHtml(w[1])}</td><td>${escHtml(w[2])}</td></tr>`).join("")}</tbody></table>`;
h += `<h2 id="views">Data models used by the screens (view models)</h2><p>The backend shapes database rows into these types and hands them to the frontend. They live in <code>src/shared/types</code> and hold no database types.</p>${typeBlocks.map((t) => `<h3>${t.f}: ${escHtml(t.what)}</h3><pre>${escHtml(t.code)}</pre>`).join("")}`;
h += `</main></body></html>`;
fs.writeFileSync(path.join(root, "design/data-model.html"), h);
console.log(`data model: ${modelNames.length} tables, ${enumList.length} enums, ${GROUPS.length + 1} diagrams written`);
