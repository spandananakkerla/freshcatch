import { prisma } from "@/backend/db/client";
import { answerWithoutAI, type Answer, type Who } from "@/backend/services/jinn/fallback";
import type { Turn } from "@/backend/services/jinn/ai";
import { ORDER_ASK, readFollowUp } from "@/shared/rules/complaint";
import { understand } from "@/shared/rules/jinn";
import type { Lang } from "@/shared/rules/jinn-text";

// "Where is my order?" without an order number (D-171): Jinn never guesses which order. With one order on the account it asks the customer to
// confirm it; with several it asks for the order number. Only then does it answer with the status.

const SAY_DAY = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });

const TEXT: Record<Lang, { one: (id: number, day: string, items: string) => string; many: (n: number) => string; askNumber: string; status: (id: number) => string }> = {
  en: {
    one: (id, day, items) => `I can see one order on your account: #${id}, placed on ${day}${items ? ` (${items})` : ""}. Is this the order you are asking about? Please reply yes, or tell me the order number.`,
    many: (n) => `You have ${n} orders on your account. Which order number do you mean? You can find it on your orders page.`,
    askNumber: "No problem. Which order number do you mean? You can find it on your orders page.",
    status: (id) => `where is my order #${id}`,
  },
  hinglish: {
    one: (id, day, items) => `Aapke account par mujhe ek order dikh raha hai: #${id}, ${day} ko place hua${items ? ` (${items})` : ""}. Kya aap isi order ke baare mein puch rahe hain? Kripya yes bolein, ya order number bataiye.`,
    many: (n) => `Aapke account par ${n} orders hain. Aap kaun sa order number puch rahe hain? Woh aapke orders page par milega.`,
    askNumber: "Theek hai. Aap kaun sa order number puch rahe hain? Woh aapke orders page par milega.",
    status: (id) => `mera order #${id} kahan hai`,
  },
  hi: {
    one: (id, day, items) => `आपके खाते में मुझे एक ऑर्डर दिख रहा है: #${id}, ${day} को किया गया${items ? ` (${items})` : ""}। क्या आप इसी ऑर्डर के बारे में पूछ रहे हैं? कृपया हाँ कहें, या ऑर्डर नंबर बताइए।`,
    many: (n) => `आपके खाते में ${n} ऑर्डर हैं। आप कौन सा ऑर्डर नंबर पूछ रहे हैं? वह आपके ऑर्डर पेज पर मिलेगा।`,
    askNumber: "ठीक है। आप कौन सा ऑर्डर नंबर पूछ रहे हैं? वह आपके ऑर्डर पेज पर मिलेगा।",
    status: (id) => `मेरा ऑर्डर #${id} कहाँ है`,
  },
};

/** Handles an order question with no number, and the customer's answer to Jinn's question. Returns null when the message is neither. */
export async function handleOrderAsk(user: Who, store: Parameters<typeof answerWithoutAI>[1], message: string, lang: Lang, history: Turn[]): Promise<Answer | null> {
  const t = TEXT[lang];
  const lastAssistant = [...history].reverse().find((h) => h.role === "assistant")?.text;
  const follow = readFollowUp(message, lastAssistant, ORDER_ASK);
  if (follow.kind === "order") return answerWithoutAI(user, store, t.status(follow.orderId), { noTicket: true });
  if (follow.kind === "no" || follow.kind === "ambiguous") return { reply: t.askNumber, sources: [] };
  if (follow.kind !== "not-a-follow-up") return null;

  const u = understand(message);
  if (u.intent !== "order" || u.orderId) return null; // a named order goes the normal way
  const n = await prisma.order.count({ where: { userId: user.id } });
  if (n === 0) return null; // the normal answer says there are no orders yet
  if (n > 1) return { reply: t.many(n), sources: [] };
  const o = await prisma.order.findFirst({ where: { userId: user.id }, include: { items: { select: { productName: true } } } });
  if (!o) return null;
  const items = [...new Set(o.items.map((i) => i.productName))].slice(0, 2).join(", ");
  return { reply: t.one(o.id, SAY_DAY.format(o.createdAt), items), sources: [{ id: `ORD-${o.id}`, title: `Order #${o.id}`, url: `/orders/${o.id}` }] };
}
