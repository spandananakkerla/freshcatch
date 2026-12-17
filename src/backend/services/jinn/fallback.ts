import { coverage, getUserOrders, searchKb, tryCreateTicket, type SourceItem, type StoreCtx } from "@/backend/services/jinn/tools";
import { escalateReply, loginReply, refusalReply, ticketLimitReply, understand } from "@/shared/rules/jinn";
import { detectLang, jinnText, type Lang } from "@/shared/rules/jinn-text";

// Jinn without an AI key (D-020, D-104, D-115): the customer's words (English, Hindi or Hinglish) are matched to what they
// want, the same tools are used, and the answer is written from a template in the same language. Everything it states
// carries a source. What it does not know or may not do is declined politely, and what needs a person becomes a ticket.

export interface Answer { reply: string; sources: SourceItem[]; ticketId?: number; /** Only with `noTicket`: the basic mode does not know, so the AI may try instead of a ticket being made. */ unsure?: boolean }
export interface Who { id: number; name: string }

/** How much of the question an answer must cover before the basic mode gives it (see `coverage`). */
const MIN_COVERAGE = 0.85;
const NOT_PRODUCT_TOPIC = /\b(app|apps|application|website|offers?|discounts?|coupons?|promo\w*|membership|subscriptions?|loyalty|careers?|jobs?|franchise|wholesale|bulk|gifts?|corporate|catering|restaurants?|hotels?|partner\w*|vendors?|suppliers?)\b/i;

const firstName = (n: string) => n.trim().split(/\s+/)[0] || "there";

/**
 * With `noTicket` (the fast path in front of the AI) a question the basic mode cannot answer confidently comes back as
 * `unsure` instead of becoming a ticket, so the AI gets the chance to answer it (D-153).
 */
export async function answerWithoutAI(user: Who | null, store: StoreCtx | null, message: string, opts: { noTicket?: boolean } = {}): Promise<Answer> {
  const noTicket = opts.noTicket === true;
  const u = understand(message);
  const lang = detectLang(message);
  const t = jinnText(lang);

  switch (u.intent) {
    case "injection":
    case "offtopic":
      return { reply: refusalReply(lang), sources: [] };
    case "greeting":
      return { reply: t.greeting(user ? firstName(user.name) : null), sources: [] };
    case "thanks":
      return { reply: t.thanks, sources: [] };

    case "order": {
      if (!user) return { reply: loginReply(lang), sources: [] };
      const r = await getUserOrders(user.id, { order_id: u.orderId, limit: 1 });
      if (r.sources.length === 0) return { reply: t.orderNone(u.orderId), sources: [] };
      const id = r.sources[0].id;
      const status = /Status: ([^.(]+)/.exec(r.text)?.[1]?.trim() ?? "in progress";
      const slot = /Slot: ([^.]+)\./.exec(r.text)?.[1] ?? "";
      return { reply: t.order(r.sources[0].title, status, slot, id), sources: r.sources.slice(0, 1) };
    }

    case "stock": {
      const r = await searchKb(store, { query: message, source: "catalogue", limit: 3, minScore: 2 });
      // Nothing matched. A food we do not sell gets a kind "we don't sell that"; a question about something else of FreshCatch's
      // (the app, offers, bulk or corporate orders...) is not a product question, so a person answers it.
      if (r.sources.length === 0) return NOT_PRODUCT_TOPIC.test(message) ? notSure(user, message, lang, noTicket) : { reply: t.noProduct, sources: [] };
      if (lang === "en" && coverage(message, r.text) < MIN_COVERAGE) return notSure(user, message, lang, noTicket); // a product word alone is not an answer to the question
      const cat = r.sources.find((x) => x.id.startsWith("CAT-"));
      if (cat) {
        const body = r.text.split("\n\n").find((b) => b.startsWith(`[${cat.id}]`))!.replace(/^\[[A-Z-]+\] /, "").replace(/ The product list page.*$/, "").replace(/\.$/, "");
        const colon = body.indexOf(": ");
        const items = body.slice(colon + 2).split("; "); // "Goat Mutton from ₹780/kg", one per product
        return { reply: `${t.catIntro(body.slice(0, colon))} [${cat.id}]\n${items.map((i) => `• ${i}`).join("\n")}\n${t.catOpen}`, sources: [cat] };
      }
      const lines = r.text.split("\n\n").slice(0, 3).map((x) => x.replace(/^\[(PRD-\d+)\] ([^:]+): ([^.]+)\. Prices per kg: ([^.]*)\..*$/s, (_m, id, name, stock, prices) => `${name}: ${stock}, ${prices} [${id}]`));
      return { reply: `${lines.join("\n")}
${t.stockTail}${store ? "" : t.stockNoLocation}`, sources: r.sources };
    }

    case "slots":
    case "policy":
    case "recipe": {
      const source = u.intent === "slots" ? "slots" : u.intent === "policy" ? "policy" : "recipes";
      const r = await searchKb(store, { query: message, source, limit: 2 });
      if (r.sources.length === 0) return u.intent === "recipe" ? { reply: t.noRecipe, sources: [] } : notSure(user, message, lang, noTicket); // a recipe for something we do not sell needs no person
      const id = r.sources[0].id;
      const blocks = r.text.split("\n\n").map((b) => b.replace(/^\[[A-Z]+-\d+\] /, ""));
      if (u.intent === "slots") {
        const faq = r.sources.find((x) => x.id.startsWith("FAQ-"));
        const live = r.sources.find((x) => x.id.startsWith("SLT-"));
        const faqText = faq ? blocks[r.sources.indexOf(faq)].replace(/^[^\n]*\n/, "") : "";
        const liveText = live ? blocks[r.sources.indexOf(live)].replace(/^[^\n]*\n/, "") : "";
        // With a store the answer is only the live slots, for the day asked: short and to the point (D-156). Without a store (no live
        // slots to show) the FAQ text answers.
        if (live) {
          const lines = liveText.split("\n").map((l) => l.trim()).filter(Boolean);
          const wantsTomorrow = /(tomorrow|tmrw|\bkal\b|कल)/i.test(message);
          const wantsToday = !wantsTomorrow && /(today|\baaj\b|आज)/i.test(message);
          const wanted = lines.filter((l) => (wantsTomorrow ? /^tomorrow/i.test(l) : wantsToday ? /^today/i.test(l) : true));
          return { reply: `${t.liveSlots(store?.name ?? "")}\n${(wanted.length ? wanted : lines).join("\n")} [${live.id}]`, sources: [live] };
        }
        return { reply: `${faqText} [${faq?.id ?? ""}]`.trim(), sources: faq ? [faq] : [] };
      }
      if (u.intent === "recipe") {
        const picks = r.sources.slice(0, 2).map((s, i) => {
          const titles = [...blocks[i].matchAll(/(?:^Recipe ideas for [^:]*: |\|\| )([^,|]+), (\d+) min\./g)].map((m) => `${m[1]} (${m[2]} min)`);
          return { s, titles };
        });
        const lines = picks.map((p) => `• ${p.s.title.replace(/ recipe ideas$/, "")}: ${p.titles.join(" or ")} [${p.s.id}]`);
        return { reply: `${t.recipeIntro}\n${lines.join("\n")}\n${t.recipeOpen}`, sources: picks.map((p) => p.s) };
      }
      const body = blocks[0];
      return { reply: `${body} [${id}]`, sources: r.sources.slice(0, 1) };
    }

    case "faq": {
      // Slots, the FAQ, and the privacy and accessibility pages are all searched.
      const r = await searchKb(store, { query: message, source: "faq", limit: 5 });
      const found = r.sources.filter((x) => !x.id.startsWith("PRD-")).map((h) => ({ h, block: r.text.split("\n\n").find((b) => b.startsWith(`[${h.id}]`)) ?? "" }));
      if (found.length === 0) return notSure(user, message, lang, noTicket);
      // The best-fitting FAQ, not just the first keyword match: the one that covers most of what was asked.
      const ranked = found.map((f, i) => ({ ...f, c: coverage(message, f.block), i })).sort((a, b) => b.c - a.c || a.i - b.i);
      if (lang === "en" && ranked[0].c < MIN_COVERAGE) return notSure(user, message, lang, noTicket); // in scope, but not something Jinn knows: a person decides
      const hits = ranked.map((f) => f.h);
      const body = ranked[0].block.replace(/^\[[A-Z]+-\d+\] /, "");
      const top = hits[0].id.startsWith("FAQ-") ? body.slice(body.indexOf("\n") + 1) : body; // an FAQ answer without its question line
      const id = hits[0].id;
      return { reply: `${top} [${id}]`, sources: hits.slice(0, 1) }; // only what was asked: no "you may also like" (D-157)
    }

    case "complaint": {
      if (!user) return { reply: `${t.complaintSorry} ${loginReply(lang)}`, sources: [] };
      const tk = await tryCreateTicket(user.id, { category: u.priority === "HIGH" ? "QUALITY" : "ORDER_ISSUE", priority: u.priority, summary: message.slice(0, 140), details: message, order_id: u.orderId }, "AGENT_FALLBACK");
      if (!tk) return { reply: ticketLimitReply(lang), sources: [] };
      return { reply: t.complaint(u.orderId, tk.ticketId, u.priority === "HIGH"), sources: tk.sources, ticketId: tk.ticketId };
    }

    case "human":
    case "unknown":
    default:
      return notSure(user, message, lang, noTicket);
  }
}

async function notSure(user: Who | null, message: string, lang: Lang, noTicket = false): Promise<Answer> {
  if (noTicket) return { reply: "", sources: [], unsure: true };
  if (!user) return { reply: escalateReply(null, lang), sources: [] };
  const t = await tryCreateTicket(user.id, { category: "UNANSWERED_QUESTION", priority: "NORMAL", summary: message.slice(0, 140), details: message }, "AGENT_FALLBACK");
  if (!t) return { reply: ticketLimitReply(lang), sources: [] };
  return { reply: escalateReply(t.ticketId, lang), sources: t.sources, ticketId: t.ticketId };
}
