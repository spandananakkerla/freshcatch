import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { listProducts } from "@/backend/services/catalogue";
import { getOrderForUser } from "@/backend/services/orders";
import { formatRupees, formatWeight } from "@/shared/format";
import { cutLabel } from "@/shared/labels";
import { STATUS_LABEL } from "@/shared/order-labels";
import { ACCESSIBILITY, PRIVACY, policyText } from "@/shared/content/policies";
import { handWrittenRecipes } from "@/shared/rules/recipes";
import { getSlotDays } from "@/backend/services/slots";
import { STORE_TIME_ZONE } from "@/shared/rules/time";

// The three things Jinn can do (PLAN section 4). The customer is always the signed-in user from the server session; no
// tool takes a user id. Every fact comes back with a source id the reply must cite (D-021).

export interface SourceItem { id: string; title: string; url: string }
export interface ToolOutcome { text: string; sources: SourceItem[] }
export interface StoreCtx { id: number; name: string; dailyStockTemplate: unknown }

const STOP = new Set(["the", "and", "for", "are", "you", "your", "can", "does", "how", "what", "with", "this", "that", "from", "have", "has", "any", "there", "get", "got", "please", "tell", "about", "want", "need", "would", "like", "much", "many", "when", "where", "which", "who", "why", "was", "will", "not", "but", "its", "our", "out", "all", "do", "is", "it", "in", "on", "of", "to", "a", "i", "my", "me", "be", "or", "at", "an", "if", "so"]);
const tokens = (q: string) => [...new Set(q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t.length >= 3 && !STOP.has(t)))];
const CATEGORY_WORDS: Record<string, string> = { chicken: "CHICKEN", mutton: "MUTTON", goat: "MUTTON", lamb: "MUTTON", fish: "FISH", prawn: "PRAWNS", prawns: "PRAWNS", shrimp: "PRAWNS" };

// Words that carry no topic by themselves: they never decide whether an answer fits the question.
const NEUTRAL = new Set(["time", "stock", "available", "availability", "price", "prices", "cost", "much", "today", "tomorrow", "have", "sell", "options", "option", "list", "types", "kinds", "show", "items", "fresh", "please", "want", "need", "like", "know", "give", "buy", "freshcatch", "right", "now", "currently", "some", "more", "about", "also", "just", "still", "ever", "does", "work", "works", "happen", "happens", "possible", "allowed", "accept", "accepted", "come", "comes", "take", "takes", "support", "mean", "means"]);

/**
 * How much of what the customer asked an answer actually covers (0 to 1): the share of their topic words found in the
 * answer's text (matched on the first 5 letters, so "delivering" finds "delivery"). The basic mode answers only when this
 * is high; otherwise the question is inside FreshCatch's scope but outside what Jinn knows, and goes to a person.
 */
export function coverage(query: string, answerText: string): number {
  const toks = tokens(query).filter((t) => !NEUTRAL.has(t));
  if (toks.length === 0) return 1;
  const hay = answerText.toLowerCase();
  // "chicken" and "mutton" are meat, "prawns" are seafood: an answer about meat or fish covers the product word
  const meaty = /meat|fish|seafood|chicken|mutton|prawn/.test(hay);
  return toks.filter((t) => hay.includes(t.slice(0, 5)) || (CATEGORY_WORDS[t] !== undefined && meaty)).length / toks.length;
}

async function searchFaq(query: string, limit: number): Promise<{ text: string; src: SourceItem; score: number }[]> {
  const toks = tokens(/next day/i.test(query) ? `${query} tomorrow` : query); // "next day" means tomorrow
  if (toks.length === 0) return [];
  const rows = await prisma.faqItem.findMany({ where: { published: true } });
  return rows
    .map((r) => {
      const q = r.question.toLowerCase();
      const a = r.answer.toLowerCase();
      // A longer word also matches on its first five letters, so "cancellation" finds "cancel" and "delivering" finds "delivery".
      const has = (text: string, t: string) => text.includes(t) || (t.length >= 6 && text.includes(t.slice(0, 5)));
      const score = toks.reduce((s, t) => s + (has(q, t) ? 3 : 0) + (has(a, t) ? 1 : 0), 0);
      return { text: `${r.question} ${r.answer}`, answer: r.answer, src: { id: `FAQ-${r.id}`, title: r.question, url: `/faq#faq-q-${r.id}` }, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => ({ text: `${x.src.title}\n${x.answer}`, src: x.src, score: x.score }));
}

async function searchCatalogue(store: StoreCtx | null, query: string, limit: number): Promise<{ text: string; src: SourceItem; score: number }[]> {
  const toks = tokens(query);
  if (toks.length === 0) return [];
  const products = await listProducts(store, { sort: "name" });
  const cats = new Set(toks.map((t) => CATEGORY_WORDS[t]).filter(Boolean));
  return products
    .map((p) => {
      const name = p.name.toLowerCase();
      const desc = p.description.toLowerCase();
      const cutWords = p.cuts.map((c) => cutLabel(p.category, c.cut).toLowerCase()).join(" ");
      let score = toks.reduce((s, t) => s + (name.includes(t) ? 4 : 0) + (desc.includes(t) ? 1 : 0) + (cutWords.includes(t) ? 1 : 0), 0);
      if (cats.has(p.category)) score += 2;
      const stock = !store ? "stock unknown (the customer has not set a location)" : p.stockState === "SOLD_OUT" ? `sold out today at ${store.name}` : p.stockState === "LOW" ? `low stock today at ${store.name}` : `in stock today at ${store.name}`;
      const cuts = p.cuts.map((c) => `${cutLabel(p.category, c.cut)} ${formatRupees(c.pricePerKgPaise)}/kg`).join(", ");
      return { score, src: { id: `PRD-${p.id}`, title: p.name, url: `/products/${p.slug}` }, text: `${p.name}: ${stock}. Prices per kg: ${cuts}. ${p.description}` };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .concat(categoryListing(store, products, cats, toks));
}

/** "What are the mutton options?": one source for the product list page already filtered to that category. */
function categoryListing(store: StoreCtx | null, products: Awaited<ReturnType<typeof listProducts>>, cats: Set<string>, toks: string[]): Hit[] {
  if (cats.size !== 1) return [];
  // A question that names a product ("chicken breast") wants that product, not the whole list.
  const other = toks.filter((t) => !CATEGORY_WORDS[t]);
  if (products.some((p) => other.some((t) => p.name.toLowerCase().includes(t)))) return [];
  const cat = [...cats][0];
  const inCat = products.filter((p) => p.category === cat && p.stockState !== "SOLD_OUT");
  if (inCat.length === 0) return [];
  const label = cat.charAt(0) + cat.slice(1).toLowerCase();
  const list = inCat.map((p) => `${p.name} from ${formatRupees(Math.min(...p.cuts.map((c) => c.pricePerKgPaise)))}/kg`).join("; ");
  return [{ score: 50, src: { id: `CAT-${cat}`, title: `All ${label.toLowerCase()} products`, url: `/products?category=${cat}` }, text: `${inCat.length} ${label.toLowerCase()} products in stock${store ? ` at ${store.name}` : ""}: ${list}. The product list page filtered to ${label.toLowerCase()} shows them all.` }];
}

type Hit = { text: string; src: SourceItem; score: number };

/** The Privacy and Accessibility pages, one source each (POL-1, POL-2), with the sections that match the question. */
function searchPolicies(query: string, limit: number): Hit[] {
  const toks = tokens(query);
  if (toks.length === 0) return [];
  return [PRIVACY, ACCESSIBILITY].flatMap((doc) => {
    const scored = doc.sections.map((sec) => {
      const t = policyText(doc, sec).toLowerCase();
      return { sec, score: toks.reduce((n, w) => n + (t.includes(w.slice(0, 6)) ? 1 : 0) + (sec.heading.toLowerCase().includes(w.slice(0, 6)) ? 2 : 0), 0) };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 2);
    if (scored.length === 0) return [];
    return [{ score: scored[0].score, src: { id: doc.id, title: `${doc.title} page`, url: doc.path }, text: `${doc.title} page:\n${scored.map((x) => policyText(doc, x.sec)).join("\n")}` }];
  }).slice(0, limit);
}

const SLOT_WORDS = /\b(slot|slots|time|times|timing|timings|deliver\w*|when|window|schedule)\b/i;
const RECIPE_WORDS = /\b(recipe|recipes|cook\w*|make|dish|dishes|curry|fry|grill|biryani|tikka|ideas?|suggest\w*|prepare|dinner|lunch)\b/i;

/** The customer's store's delivery slots for today and tomorrow, with places left (one source: SLT-<store>). */
async function slotHit(store: StoreCtx | null): Promise<Hit | null> {
  if (!store) return { score: 6, src: { id: "SLT-0", title: "Delivery slots (FAQ)", url: "/faq" }, text: "Delivery slots depend on the store. The customer has not set a location yet. Each day has five two-hour slots (8-10 AM, 10 AM-12 PM, 12-2 PM, 2-4 PM, 4-6 PM); the exact ones open depend on the store, so ask them to set their location." };
  const d = await getSlotDays(store.id);
  const lines = d.days.map((day) => `${day.word}: ${day.slots.map((s) => `${s.label} ${s.status === "OPEN" ? `open (${s.placesLeft} places left)` : s.status === "FULL" ? "full" : "closed"}`).join("; ")}`);
  return { score: 6, src: { id: `SLT-${store.id}`, title: `Live slot availability at ${store.name}`, url: "/#slots" }, text: `Delivery slots at ${store.name}. Today's slots close shortly before they start; tomorrow's stay open until full.\n${lines.join("\n")}` };
}

/** Recipe ideas for matching products that are available now (the same ideas shown on the product page). */
async function recipeHits(store: StoreCtx | null, query: string, limit: number): Promise<Hit[]> {
  const toks = tokens(query).filter((t) => !RECIPE_WORDS.test(t));
  const cats = new Set(toks.map((t) => CATEGORY_WORDS[t]).filter(Boolean));
  const products = await listProducts(store, { sort: "name" });
  return products
    .map((p) => {
      const name = p.name.toLowerCase();
      const score = toks.reduce((n, t) => n + (name.includes(t) ? 4 : 0), 0) + (cats.has(p.category) ? 2 : 0);
      return { p, score };
    })
    .filter((x) => x.score > 0 && x.p.stockState !== "SOLD_OUT")
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .flatMap(({ p, score }) => {
      const cut = p.cuts.find((c) => c.available) ?? p.cuts[0];
      if (!cut) return [];
      const rs = handWrittenRecipes(p.slug, p.category, cut.cut, p.name);
      return [{ score: score + 1, src: { id: `RCP-${p.id}`, title: `${p.name} recipe ideas`, url: `/products/${p.slug}#recipes` }, text: `Recipe ideas for ${p.name} (${cutLabel(p.category, cut.cut)}), in stock today: ${rs.map((r) => `${r.title}, ${r.minutes} min. Ingredients: ${r.ingredients.join(", ")}. Steps: ${r.steps.join(" ")}`).join(" || ")}` }];
    });
}

/** Search FreshCatch's own content: FAQ, privacy and accessibility pages, the live catalogue with today's stock, delivery slots and recipe ideas. */
export async function searchKb(store: StoreCtx | null, args: { query: string; source?: "faq" | "catalogue" | "policy" | "slots" | "recipes" | "all"; limit?: number; /** Drop weak matches (a word only found in a description scores 1; a name scores 4, a category 2). */ minScore?: number }): Promise<ToolOutcome> {
  const limit = Math.min(8, Math.max(1, args.limit ?? 5));
  const source = args.source ?? "all";
  const query = String(args.query ?? "").slice(0, 200);
  const all = source === "all";
  const [faq, prd, slots, rcp] = await Promise.all([
    all || source === "faq" ? searchFaq(query, limit) : [],
    all || source === "catalogue" ? searchCatalogue(store, query, limit) : [],
    source === "slots" || (all && SLOT_WORDS.test(query)) ? slotHit(store).then((h) => (h ? [h] : [])) : [],
    source === "recipes" || (all && RECIPE_WORDS.test(query)) ? recipeHits(store, query, 2) : [],
  ]);
  const pol = all || source === "policy" ? searchPolicies(query, 2) : [];
  // Slot questions are answered from the FAQ (which slots exist) and the live slot data (places left), each cited on its own.
  const slotHits: Hit[] = [...slots];
  if (slots.length) {
    const row = await prisma.faqItem.findFirst({ where: { question: "Which delivery slots are available?", published: true } });
    if (row) slotHits.unshift({ score: 7, src: { id: `FAQ-${row.id}`, title: row.question, url: `/faq#faq-q-${row.id}` }, text: `${row.question}\n${row.answer}` });
  }
  const min = args.minScore ?? 1;
  const hits = [...slotHits, ...rcp, ...prd, ...pol, ...faq].filter((h) => h.score >= min).sort((a, b) => b.score - a.score).slice(0, limit + slotHits.length + rcp.length);
  if (hits.length === 0) return { text: "No matching FAQ, policy, product, slot or recipe was found.", sources: [] };
  return { text: hits.map((h) => `[${h.src.id}] ${h.text}`).join("\n\n"), sources: hits.map((h) => h.src) };
}

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

/** The signed-in customer's own orders only (the user id comes from the session, never from the model). */
export async function getUserOrders(userId: number, args: { order_id?: number; status?: string; limit?: number }): Promise<ToolOutcome> {
  const limit = Math.min(5, Math.max(1, args.limit ?? 3));
  const ids = args.order_id
    ? [Number(args.order_id)]
    : (await prisma.order.findMany({ where: { userId, ...(args.status ? { status: args.status as never } : {}) }, orderBy: { id: "desc" }, take: limit, select: { id: true } })).map((o) => o.id);
  const sources: SourceItem[] = [];
  const parts: string[] = [];
  for (const id of ids) {
    const o = await getOrderForUser(userId, id); // someone else's order id returns null, exactly like a missing one
    if (!o) continue;
    sources.push({ id: `ORD-${o.id}`, title: `Order #${o.id}`, url: `/orders/${o.id}` });
    const items = o.items.map((g) => `${g.packs} x ${formatWeight(g.netG)} ${g.name} (${g.cutName})`).join("; ");
    const timeline = o.events.map((e) => `${STATUS_LABEL[e.status]} ${when(e.at)}`).join(", ");
    parts.push(`[ORD-${o.id}] Status: ${STATUS_LABEL[o.status]}${o.scheduled ? " (scheduled for a later day)" : ""}. Placed ${when(o.createdAt)}. Slot: ${new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(o.slotDate)}, ${o.slotLabel}. Items: ${items}. Total ${formatRupees(o.totalPaise)}. Timeline: ${timeline}.`);
  }
  if (parts.length === 0) return { text: args.order_id ? `No order #${args.order_id} was found on this account.` : "This account has no orders yet.", sources: [] };
  return { text: parts.join("\n\n"), sources };
}

/** The customer has made as many tickets today as the daily limit allows. */
export class TicketLimitError extends Error {}

export interface TicketArgs { category: string; priority: string; summary: string; details: string; order_id?: number }
const CATEGORIES = ["ORDER_ISSUE", "QUALITY", "MISSING_OR_SHORT_ITEM", "DELIVERY", "PAYMENT", "WEBSITE_PROBLEM", "UNANSWERED_QUESTION", "OTHER"];
const PRIORITIES = ["LOW", "NORMAL", "HIGH"];

/** Creates a ticket for the human team. Gives no refund or promise. The same summary within 10 minutes is not made twice. */
export async function createTicket(userId: number, args: TicketArgs, source: "AGENT" | "AGENT_FALLBACK"): Promise<ToolOutcome & { ticketId: number }> {
  const summary = String(args.summary ?? "").trim().slice(0, 140) || "Customer needs help";
  const details = String(args.details ?? "").trim().slice(0, 1500) || summary;
  const category = (CATEGORIES.includes(args.category) ? args.category : "OTHER") as never;
  const priority = (PRIORITIES.includes(args.priority) ? args.priority : "NORMAL") as never;
  let orderId: number | null = null;
  if (args.order_id) orderId = (await prisma.order.findFirst({ where: { id: Number(args.order_id), userId }, select: { id: true } }))?.id ?? null; // only the customer's own order
  const recent = await prisma.supportTicket.findFirst({ where: { userId, summary, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
  // A daily limit (D-162): 20 in demo mode, 8 live. When it is reached no ticket is made and the customer is told so; a new problem is
  // never attached to an unrelated older ticket.
  if (!recent) {
    const today = await prisma.supportTicket.count({ where: { userId, createdAt: { gt: new Date(Date.now() - 24 * 3_600_000) } } });
    if (today >= (TRACKING_MODE === "demo" ? 20 : 8)) throw new TicketLimitError();
  }
  const t = recent ?? (await prisma.supportTicket.create({
    data: {
      userId, orderId, category, priority, summary, details, source,
      // The conversation starts with what the customer said and a note from Jinn, so the ticket page reads like a thread.
      messages: { create: [{ author: "USER", body: details }, { author: "AGENT_BOT", body: "I have passed this to our support team. They will review it and reply here. You can add more details below at any time." }] },
    },
  }));
  return { ticketId: t.id, text: `Ticket TKT-${t.id} was ${recent ? "already open" : "created"} (priority ${t.priority}). The support team will review it and contact the customer. No refund or compensation has been promised.`, sources: [{ id: `TKT-${t.id}`, title: `Ticket #${t.id}`, url: `/support/${t.id}` }] };
}

/** Like createTicket, but returns null when the customer has used today's ticket allowance (D-162). */
export async function tryCreateTicket(userId: number, args: TicketArgs, source: "AGENT" | "AGENT_FALLBACK"): Promise<(ToolOutcome & { ticketId: number }) | null> {
  try { return await createTicket(userId, args, source); } catch (e) { if (e instanceof TicketLimitError) return null; throw e; }
}
