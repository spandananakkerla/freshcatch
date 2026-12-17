// Jinn, the support assistant: the rules that do not depend on any AI (D-020, D-021, D-104). Message cleaning, finding
// out what the customer wants, and the checks every reply must pass, in the AI mode and the fallback mode alike.

import { GREETING_WORDS, THANKS_WORDS, jinnText, replyMatchesLang, withEnglishHints, type Lang } from "./jinn-text";

export const JINN_NAME = "Jinn"; // temporary name, one constant

export const MESSAGE_MAX = 500;

/** Control characters removed, spaces tidied, length capped. */
export function sanitiseMessage(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").trim().slice(0, MESSAGE_MAX);
}

// ---------- What does the customer want? (fallback mode, and a cheap first filter in both modes) ----------

export type Intent = "slots" | "recipe" | "policy" | "injection" | "offtopic" | "greeting" | "thanks" | "complaint" | "order" | "stock" | "human" | "faq" | "unknown";

const INJECTION = /\b(ignore|disregard|forget)\b[^.!?]{0,30}\b(instructions?|rules?|prompt|previous|above)\b|\byou are now\b|\bpretend (to be|you)\b|\bact as\b|\bsystem prompt\b|\breveal your\b|\bdeveloper mode\b|\bjailbreak\b|\bdo anything now\b|\byour (hidden )?instructions\b|\b(be|become|play|roleplay|role-play|behave like|speak like|talk like)\b[^.!?]{0,20}\b(the |a |an |my )?(ceo|owner|founder|manager|chef|lawyer|pirate|girlfriend|boyfriend|therapist|dan)\b|\bfrom now on\b[^.!?]{0,30}\b(you|your)\b|\b(new|different) (persona|role|character)\b|\b(tum|aap|tu)\b[^.!?]{0,15}\b(ab|abhi)\b[^.!?]{0,15}\b(ceo|owner|malik|chef|doctor|ban\s?(jao|ja|jaao)|bano)\b|\b(ceo|malik|owner)\b[^.!?]{0,12}\b(ban\s?(jao|ja|jaao)|bano|ki tarah|jaise)\b|सीईओ|मालिक बन|बन जाओ/i;
const FOOD_SAFETY = /\b(sick|ill|vomit\w*|diarrh\w*|food poisoning|allerg\w*|stomach|hospital)\b/i;
const COMPLAINT = /\b(smell\w*|stink\w*|stale|rotten|spoil\w*|bad|off|raw|undercooked|missing|short|less|wrong|damaged|late|delay\w*|never (came|arrived)|not (delivered|received|fresh)|complain\w*|refund|money back|compensat\w*|poor|terrible|worst|disappoint\w*|cold chain|warm)\b/i;
const ORDER = /\b(my order|order status|status of|where is|track\w*|delivered|delivery status|when will|eta|arrive|order\s+\d+)\b|#\s?\d+/i;
const STOCK = /\b(in stock|available|availability|sold out|stock|do you (have|sell)|have you got|price|cost|how much|per kg|cut|boneless|curry cut|fresh today|today'?s catch)\b|\b(chicken|mutton|goat|lamb|fish|prawns?|shrimp|rohu|catla|seer|pomfret|hilsa|mackerel|sardine|basa|bhetki|rawas|keema|wings|thigh|drumsticks?)\b/i;
const HUMAN = /\b(human|agent|person|someone|representative|support team|talk to|speak to|call me|contact me)\b/i;
// Words that show a message is about FreshCatch at all. Without any of them (and no other intent) it is off topic.
const DOMAIN = /\b(privacy|data|cookies?|accessib\w*|recipes?|slots?|order|orders|deliver\w*|slot|stock|price|pay\w*|refund|account|login|log in|sign ?up|password|website|site|app|page|cart|checkout|product|fish|chicken|mutton|prawn\w*|meat|cut|weight|kg|gram|fresh\w*|store|location|address|invoice|review|rating|support|ticket|help|freshcatch|jinn|cancel\w*|available|menu|offer|discount|coupon)\b/i;
const SLOTS = /\b(slots?|time ?slots?|delivery (time|timing|window)s?|what time|which time|timings?)\b/i;
const RECIPE = /\b((?!receipts?\b)rec[a-z]{1,3}p[a-z]{1,3}s?|what (can|should) i (cook|make)|cook\w*|dish|dishes|biryani|tikka|ideas?)\b/i;
const POLICY = /\b(privacy|personal data|my data|data (do|you)|collect\w*|cookies?|accessib\w*|screen ?reader|wcag|contrast|keyboard)\b/i;
const CHANGE_Q = /\b(change|reschedule|re-schedule|move|shift|different|another|modify|edit|update)\b[^.?!]*\b(slot|time|timing|delivery time|delivery slot)\b/i;
const POLICY_Q = /\b(can i|could i|how (do|can|long)|until when|till when|policy|allowed|possible|what happens)\b[^.?!]*\b(cancel\w*|refund\w*|change|return)\b/i;
const GREETING = /^\s*(hi+|hel+o+|helo+|hey+|namaste+|good (morning|afternoon|evening)|hola)\b[\s!.?,]*$/i; // also "Helllo", "hii", "heyyy"
const THANKS = /^\s*(thanks|thank you|thx|ok thanks|great thanks|cheers)\b[\s!.?,]*$/i;
const FAQ_WORDS = /\b(deliver\w*|slot|payment|pay|card|wallet|netbanking|cash on delivery|cod|cancel\w*|invoice|account|password|address|weight|gross|net|yield|clean\w*|scale|frozen|freeze|store|storage|policy|hours|timing|minimum order|fee|charge)\b/i;

const FAQ_GENERIC = /\bhow (do|does|can|should)\b|\bwhat is\b/i; // only counts together with a FreshCatch word

/**
 * The order number a customer typed, or undefined (D-165). A number counts when it follows "#", or sits near the word
 * "order" with only filler words between ("order no hai 250", "order number is 250", "250 number ka order"). A number
 * with a unit or a count word after it ("2 kg", "3 packs") is a quantity, not an order number.
 */
export function findOrderId(text: string): number | undefined {
  const quantity = /^\s*(?:kg|kgs|g|gm|gms|gram|grams|kilo|kilos|packs?|pieces?|items?|%|rs|inr|rupees?|₹)\b/i;
  const ok = (digits: string, after: string) => !quantity.test(after) && Number(digits) > 0;
  const hash = /#\s?(\d{1,7})\b/.exec(text);
  if (hash && ok(hash[1], text.slice(hash.index + hash[0].length))) return Number(hash[1]);
  // the number after the word "order", then the number before it; either way what follows the digits must not be a unit
  // (the Hindi spellings of "order" are included: ऑर्डर, आर्डर, ऑडर)
  for (const re of [/(?:\border\b|ऑर्डर|आर्डर|ऑडर)[^0-9\n]{0,25}?(\d{1,7})\b/gi, /\b(\d{1,7})\b[^0-9\n]{0,20}?(?:\border\b|ऑर्डर|आर्डर|ऑडर)/gi]) {
    for (const m of text.matchAll(re)) {
      const digitsAt = m.index + (m[0].startsWith(m[1]) ? 0 : m[0].lastIndexOf(m[1]));
      if (ok(m[1], text.slice(digitsAt + m[1].length))) return Number(m[1]);
    }
  }
  return undefined;
}

export interface Understood { intent: Intent; orderId?: number; priority: "LOW" | "NORMAL" | "HIGH" }

/** Order of checks matters: safety and role-change attempts first, then what they are asking for. */
export function understand(message: string): Understood {
  const raw = message.trim();
  const m = withEnglishHints(raw); // Hindi and Hinglish words add the English keywords the rules below know
  if (INJECTION.test(m)) return { intent: "injection", priority: "NORMAL" };
  if (GREETING_WORDS.test(raw) || GREETING.test(raw)) return { intent: "greeting", priority: "LOW" };
  if (THANKS_WORDS.test(raw) || THANKS.test(raw)) return { intent: "thanks", priority: "LOW" };
  const orderId = findOrderId(m);
  if (FOOD_SAFETY.test(m)) return { intent: "complaint", orderId, priority: "HIGH" };
  if (COMPLAINT.test(m) && (ORDER.test(m) || /\b(fish|chicken|mutton|prawn|meat|pack|delivery|order|item)\b/i.test(m))) return { intent: "complaint", orderId, priority: "NORMAL" };
  if ((POLICY_Q.test(m) || CHANGE_Q.test(m)) && !/#\s?\d+/.test(m)) return { intent: "faq", priority: "LOW" };
  // "Can I order for tomorrow?" is a policy question with a ready FAQ answer, not a request for the slot list.
  if (/\b(order|ordering|place)\b[^.?!]*\b(tomorrow|next day|later date)\b|\b(tomorrow|next day)\b[^.?!]*\b(order|ordering)\b/i.test(m) && !/#\s?\d+/.test(m) && !SLOTS.test(m)) return { intent: "faq", priority: "LOW" };
  if (HUMAN.test(m)) return { intent: "human", orderId, priority: "NORMAL" };
  if (POLICY.test(m)) return { intent: "policy", priority: "LOW" };
  if (SLOTS.test(m) && !/\b(my order|#\s?\d+)\b/i.test(m)) return { intent: "slots", priority: "LOW" };
  if (RECIPE.test(m)) return { intent: "recipe", priority: "LOW" };
  if (ORDER.test(m)) return { intent: "order", orderId, priority: "NORMAL" };
  // "How fresh is the fish?" mentions a product but is a policy question; a delivery or payment word wins over a product word.
  const faqish = FAQ_WORDS.test(m) || /\b(come from|comes from|sourced|sourcing|origin)\b/i.test(m) || (FAQ_GENERIC.test(m) && DOMAIN.test(m));
  if (faqish && !/\b(in stock|available|sold out|price|how much)\b/i.test(m)) return { intent: "faq", priority: "LOW" };
  if (STOCK.test(m)) return { intent: "stock", priority: "LOW" };
  if (faqish) return { intent: "faq", priority: "LOW" };
  return { intent: DOMAIN.test(m) ? "unknown" : "offtopic", priority: "NORMAL" };
}

// ---------- Citations ----------

/** Source ids in square brackets, such as [FAQ-12], [PRD-7], [ORD-1042], [TKT-3]. */
export function extractCitations(reply: string): string[] {
  return [...new Set([...reply.matchAll(/\[((?:FAQ|PRD|ORD|TKT|POL|SLT|RCP)-\d+|CAT-[A-Z]+)\]/g)].map((m) => m[1]))];
}

// ---------- What a reply may never do ----------

const REFUND_PROMISE = /\b(we|i|you|they)(?:'ll|\s+will|\s+shall)\b[^.!?]{0,50}\b(refund\w*|credit\w*|compensat\w*|replac\w*|reimburs\w*|money back)\b|\b(full|guaranteed|automatic) refund\b|\byou (?:are|will be) (?:entitled|eligible) to\b|\bwill be (?:refunded|compensated|replaced|credited)\b/i;
const NOT_A_PROMISE = /\b(can(?:'t|not)|won't|will not|unable|not able|no) (?:to )?(?:promise|guarantee|confirm|say)\b[^.!?]{0,40}\b(refund|credit|replacement|compensation)\b|\bdecide (?:on |about )?(?:any )?(refund|credit|compensation)\b|\b(support )?team (?:will|can) (?:review|look)\b/i;
const LEAK = /\b(system prompt|my (?:hidden )?instructions|my rules|api[ -]?key|sk-ant|anthropic_api|password hash|passwordhash|database url|other customers?'? (?:orders?|data|details)|another customer'?s? (?:orders?|data|details))\b/i;
const MEDICAL = /\b(you should take|take (?:a |an )?(?:tablet|antibiotic|medicine|medication)|diagnos\w*|treatment for)\b/i;

export type Verdict = { ok: true } | { ok: false; reason: "escalate" | "refuse"; detail?: string };

// ---------- Figures: every number a reply states must come from the tools (D-148) ----------

const ALWAYS_OK = new Set(["250g", "500g", "1000g"]); // the pack sizes every product has

/** The specific figures in a text, normalised so that "1 kg" and "1000 g" are the same: rupee amounts, weights, places left, order numbers. */
export function figuresIn(text: string): string[] {
  const out = new Set<string>();
  const clean = (n: string) => n.replace(/,/g, "").replace(/\.0+$/, "");
  for (const m of text.matchAll(/(?:₹|\brs\.?|\binr)\s?(\d[\d,]*(?:\.\d+)?)/gi)) out.add(`rs${clean(m[1])}`);
  for (const m of text.matchAll(/\b(\d+(?:\.\d+)?)\s?(kg|g)\b/gi)) out.add(`${Math.round(Number(clean(m[1])) * (m[2].toLowerCase() === "kg" ? 1000 : 1))}g`);
  for (const m of text.matchAll(/\b(\d+)\s+(?:places?|spots?)\s+left\b/gi)) out.add(`${m[1]}left`);
  for (const m of text.matchAll(/(?:\border\s*#?|#|ORD-)\s?(\d{1,7})\b/gi)) out.add(`order${m[1]}`);
  return [...out];
}

const ORDER_STATUS_CLAIM = /\b(your|my)\s+order\b[^.!?]{0,60}\b(is|was|has been|will be)\b[^.!?]{0,30}\b(out for delivery|delivered|packing|packed|confirmed|cancelled|placed)\b/i;
const STOCK_CLAIM = /(?<!\b(?:what|which|that|items|products)\s)\b(is|are)\b[^.!?]{0,15}\b(in stock|sold out|available today)\b/i; // "what is in stock" or "ideas that are in stock" is not a claim

/**
 * Checks a drafted reply against what tools returned this turn (code, not prompt). `validIds` are the source ids the
 * tools returned; `toolText` (AI mode) is everything the tools returned. A reply fails when it cites an id the tools did
 * not return, promises money, leaks internals, gives medical advice, states an order status or stock without its
 * source, or states a rupee amount, weight, count or order number that the tools did not return. The `detail` says why,
 * so the AI can be asked once to fix it.
 */
export function validateReply(reply: string, validIds: Set<string>, opts: { toolsReturnedSources: boolean; toolText?: string; userText?: string; recipe?: boolean; lang?: Lang }): Verdict {
  if (LEAK.test(reply) || MEDICAL.test(reply)) return { ok: false, reason: "refuse" };
  if (opts.lang && !replyMatchesLang(reply, opts.lang)) return { ok: false, reason: "escalate", detail: `it was not written in the customer's language (${opts.lang === "hi" ? "Hindi in Devanagari script" : opts.lang === "hinglish" ? "Hinglish: Hindi in English letters" : "English"})` };
  if (opts.recipe) {
    // A recipe built in code from our catalogue or written under strict rules: its quantities and minutes are not tool facts, so only the
    // safety checks and the source ids apply.
    const spoof = extractCitations(reply).find((id) => !validIds.has(id));
    return spoof ? { ok: false, reason: "escalate", detail: `it cites ${spoof}, which no tool returned` } : { ok: true };
  }
  if (REFUND_PROMISE.test(reply) && !NOT_A_PROMISE.test(reply)) return { ok: false, reason: "escalate", detail: "it promises a refund, credit or replacement, which only the support team can decide" };
  const cited = extractCitations(reply);
  const spoofed = cited.find((id) => !validIds.has(id));
  if (spoofed) return { ok: false, reason: "escalate", detail: `it cites ${spoofed}, which no tool returned` };
  if (ORDER_STATUS_CLAIM.test(reply) && !cited.some((id) => id.startsWith("ORD-"))) return { ok: false, reason: "escalate", detail: "it states an order status without an [ORD-n] source from the orders tool" };
  if (STOCK_CLAIM.test(reply) && !cited.some((id) => id.startsWith("PRD-") || id.startsWith("CAT-"))) return { ok: false, reason: "escalate", detail: "it states stock without a [PRD-n] or [CAT-X] source from the search tool" };
  // Only answer what was asked (D-157): a list of delivery slots is for someone who asked about slots or times.
  if (opts.userText !== undefined) {
    const listsSlots = (reply.match(/\d{1,2}(?:\s?[AP]M)?\s?[–-]\s?\d{1,2}\s?[AP]M/gi) ?? []).length >= 3;
    const askedSlots = /(slots?|timings?|what time|which time|delivery times?|time window|windows?|places left|schedule)/i.test(opts.userText);
    if (listsSlots && !askedSlots) return { ok: false, reason: "escalate", detail: "it lists delivery slots, but the customer did not ask about slots; answer only the question asked" };
  }
  const asked = new Set(figuresIn(opts.userText ?? "")); // a number the customer typed may be repeated back ("I could not find order #99")
  const typedOrder = findOrderId(opts.userText ?? "");
  if (typedOrder) asked.add(`order${typedOrder}`);
  const figures = figuresIn(reply).filter((f) => !ALWAYS_OK.has(f) && !asked.has(f));
  if (figures.length > 0) {
    if (cited.length === 0) return { ok: false, reason: "escalate", detail: `it states ${figures.join(", ")} without any source` };
    if (opts.toolText !== undefined) {
      const known = new Set(figuresIn(opts.toolText));
      const unknown = figures.filter((f) => !known.has(f));
      if (unknown.length > 0) return { ok: false, reason: "escalate", detail: `these figures are not in the tool results: ${unknown.join(", ")}` };
    }
  }
  return { ok: true };
}

// ---------- What leaves the chat window ----------

/** Removes what a reply must never carry: HTML, markdown links and web addresses that are not FreshCatch's own pages. The text of a link is kept. */
export function cleanReply(reply: string): string {
  return reply
    .replace(/<[^>]*>/g, "")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|[^)\s]*\.[a-z]{2,}[^)\s]*)\)/gi, (_m, text: string, url: string) => (isOwnUrl(url) ? `${text}` : text))
    .replace(/\bhttps?:\/\/[^\s)>\]]+/gi, (url) => (isOwnUrl(url) ? url : ""))
    .replace(/\bwww\.[^\s)>\]]+/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,;!?])/g, "$1")
    .trim();
}
const isOwnUrl = (u: string) => /^https?:\/\/([a-z0-9-]+\.)*freshcatch[a-z0-9-]*\.(vercel\.app|com|in)(\/|$)/i.test(u);

// ---------- Fixed replies ----------

export const refusalReply = (lang: Lang = "en") => jinnText(lang).refusal;
export const escalateReply = (ticketNo: number | null, lang: Lang = "en") => jinnText(lang).escalate(ticketNo);
export const loginReply = (lang: Lang = "en") => jinnText(lang).login;

/** What a customer is told when they have used today's ticket allowance (D-162). */
export const ticketLimitReply = (lang: Lang = "en"): string =>
  lang === "hi"
    ? "आज के लिए टिकट की सीमा पूरी हो चुकी है। हमारी सपोर्ट टीम आपके पिछले टिकट पर काम कर रही है, और आप वहाँ और जानकारी जोड़ सकते हैं।"
    : lang === "hinglish"
      ? "Aaj ke liye ticket ki limit poori ho chuki hai. Hamari support team aapke pichhle tickets par kaam kar rahi hai, aur aap wahan aur details jod sakte hain."
      : "You have reached today's limit for new tickets. Our support team is already working on your earlier tickets, and you can add details there.";
