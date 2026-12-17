import { prisma } from "@/backend/db/client";
import { tryCreateTicket } from "@/backend/services/jinn/tools";
import type { Answer, Who } from "@/backend/services/jinn/fallback";
import { checkComplaint, complaintProduct, readFollowUp, type ProductKind } from "@/shared/rules/complaint";
import { understand } from "@/shared/rules/jinn";
import { ticketLimitReply } from "@/shared/rules/jinn";
import { jinnText, type Lang } from "@/shared/rules/jinn-text";
import { addDays, istToday } from "@/shared/rules/time";
import type { Turn } from "@/backend/services/jinn/ai";

// Complaint check (D-167): before a complaint becomes a ticket, Jinn finds out which FreshCatch order it is about. See shared/rules/complaint.ts.

const LOOKBACK_DAYS = 14;
const SAY_DAY = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });

const TEXT: Record<Lang, {
  sorry: string; doctor: string;
  ask: (list: string, product: boolean) => string;
  none: (product: boolean) => string;
  generic: string; askNumber: string; which: string;
}> = {
  en: {
    sorry: "I'm really sorry to hear that.",
    doctor: "I can't give medical advice, so if you are unwell please speak to a doctor.",
    ask: (list) => `Which order is this about?\n${list}\nPlease tell me the order number, when you noticed it, and how it was stored (fridge, freezer or room temperature), so the support team has the full picture. Then I'll pass it to them.`,
    none: (p) => `I couldn't find a delivered FreshCatch order${p ? " with that item" : ""} in the last ${LOOKBACK_DAYS} days. If it is from an older order, please tell me the order number. If it is not from a FreshCatch order, I'm not able to raise a ticket for it.`,
    generic: "I can't give medical advice, so please speak to a doctor. If you think it is linked to a FreshCatch order, tell me the order number, when you had it and how it was stored, and I'll pass it to the support team.",
    askNumber: "No problem. Please tell me the order number it is about (you can find it on your orders page), and how it was stored.",
    which: "Which of these orders is it? Please tell me the order number.",
  },
  hinglish: {
    sorry: "Yeh sunkar mujhe sach mein bahut afsos hai.",
    doctor: "Main medical salah nahi de sakta, isliye tabiyat theek na ho to kripya doctor se milein.",
    ask: (list) => `Yeh kaun se order ke baare mein hai?\n${list}\nKripya order number, aapne kab dekha, aur use kaise rakha tha (fridge, freezer ya room temperature) bataiye, taaki support team ko poori jaankari mile. Phir main use unhe bhej dunga.`,
    none: (p) => `Pichhle ${LOOKBACK_DAYS} din mein mujhe aapka koi delivered FreshCatch order${p ? " is item ke saath" : ""} nahi mila. Agar yeh purane order ka hai, to order number bataiye. Agar yeh FreshCatch order ka nahi hai, to main uske liye ticket nahi bana sakta.`,
    generic: "Main medical salah nahi de sakta, isliye kripya doctor se milein. Agar aapko lagta hai ki yeh FreshCatch ke kisi order se juda hai, to order number, kab khaya aur kaise rakha tha bataiye, main support team ko bhej dunga.",
    askNumber: "Theek hai. Kripya order number bataiye (orders page par milega), aur use kaise rakha tha.",
    which: "Inmein se kaun sa order hai? Kripya order number bataiye.",
  },
  hi: {
    sorry: "यह सुनकर मुझे सचमुच बहुत खेद है।",
    doctor: "मैं चिकित्सा सलाह नहीं दे सकता, इसलिए तबीयत ठीक न हो तो कृपया डॉक्टर से मिलें।",
    ask: (list) => `यह किस ऑर्डर के बारे में है?\n${list}\nकृपया ऑर्डर नंबर, आपने कब देखा, और उसे कैसे रखा था (फ्रिज, फ्रीज़र या कमरे के तापमान पर) बताइए, ताकि सपोर्ट टीम को पूरी जानकारी मिले। फिर मैं उसे उन्हें भेज दूँगा।`,
    none: (p) => `पिछले ${LOOKBACK_DAYS} दिनों में मुझे आपका कोई डिलीवर हुआ FreshCatch ऑर्डर${p ? " इस आइटम के साथ" : ""} नहीं मिला। अगर यह पुराने ऑर्डर का है, तो ऑर्डर नंबर बताइए। अगर यह FreshCatch ऑर्डर का नहीं है, तो मैं उसके लिए टिकट नहीं बना सकता।`,
    generic: "मैं चिकित्सा सलाह नहीं दे सकता, इसलिए कृपया डॉक्टर से मिलें। अगर आपको लगता है कि यह FreshCatch के किसी ऑर्डर से जुड़ा है, तो ऑर्डर नंबर, कब खाया और कैसे रखा था बताइए, मैं सपोर्ट टीम को भेज दूँगा।",
    askNumber: "ठीक है। कृपया ऑर्डर नंबर बताइए (ऑर्डर पेज पर मिलेगा), और उसे कैसे रखा था।",
    which: "इनमें से कौन सा ऑर्डर है? कृपया ऑर्डर नंबर बताइए।",
  },
};

/** The customer's recent delivered orders, newest first, narrowed to the product they talk about when there is one. */
async function recentOrders(userId: number, product: ProductKind | null) {
  const since = addDays(istToday(), -LOOKBACK_DAYS);
  const rows = await prisma.order.findMany({
    where: { userId, status: "DELIVERED", slotInstance: { date: { gte: since } }, ...(product ? { items: { some: { productCut: { product: { category: product } } } } } : {}) },
    orderBy: { id: "desc" },
    take: 3,
    include: { items: { select: { productName: true, cutName: true } }, slotInstance: { select: { date: true } } },
  });
  return rows.map((o) => ({ id: o.id, date: o.slotInstance.date, items: [...new Set(o.items.map((i) => `${i.productName} (${i.cutName})`))].slice(0, 2).join(", ") }));
}

async function ownOrder(userId: number, orderId: number) {
  return prisma.order.findFirst({ where: { id: orderId, userId }, include: { slotInstance: { select: { date: true } } } });
}

/**
 * Handles a complaint message or the customer's answer to "which order is this about?". Returns null when the message is
 * neither, so the normal Jinn flow carries on. A ticket is created only when the complaint is tied to one of their orders.
 */
export async function handleComplaint(user: Who, message: string, lang: Lang, history: Turn[]): Promise<Answer | null> {
  const t = TEXT[lang];
  const lastAssistant = [...history].reverse().find((h) => h.role === "assistant")?.text;
  const follow = readFollowUp(message, lastAssistant);

  if (follow.kind !== "not-a-follow-up") {
    if (follow.kind === "no") return { reply: t.askNumber, sources: [] };
    if (follow.kind === "ambiguous") return { reply: t.which, sources: [] };
    const original = [...history].reverse().find((h) => h.role === "user" && understand(h.text).intent === "complaint")?.text ?? message;
    const u = understand(original);
    let order: Awaited<ReturnType<typeof ownOrder>> = null;
    if (follow.kind === "order") {
      order = await ownOrder(user.id, follow.orderId);
      if (!order) return { reply: jinnText(lang).orderNone(follow.orderId), sources: [] }; // not theirs: nothing is revealed
    }
    return ticketFor(user, lang, { original, followUp: message, illness: u.priority === "HIGH", order });
  }

  const check = checkComplaint(message);
  if (check.action === "none") return null;
  if (check.action === "generic-illness") return { reply: `${t.sorry} ${t.generic}`, sources: [] };
  if (check.action === "ticket") {
    const order = await ownOrder(user.id, check.orderId);
    if (!order) return { reply: jinnText(lang).orderNone(check.orderId), sources: [] };
    return ticketFor(user, lang, { original: message, followUp: null, illness: check.illness, order });
  }
  // ask: which order, when, how stored
  const orders = await recentOrders(user.id, check.product);
  const lead = `${t.sorry}${check.illness ? ` ${t.doctor}` : ""}`;
  if (orders.length === 0) return { reply: `${lead} ${t.none(check.product !== null)}`, sources: [] };
  const list = orders.map((o) => `• #${o.id}, ${SAY_DAY.format(o.date)}: ${o.items}`).join("\n");
  return { reply: `${lead}\n${t.ask(list, check.product !== null)}`, sources: orders.map((o) => ({ id: `ORD-${o.id}`, title: `Order #${o.id}`, url: `/orders/${o.id}` })) };
}

async function ticketFor(user: Who, lang: Lang, c: { original: string; followUp: string | null; illness: boolean; order: Awaited<ReturnType<typeof ownOrder>> }): Promise<Answer> {
  const when = c.order ? `Order #${c.order.id}, delivery day ${SAY_DAY.format(c.order.slotInstance.date)}.` : "The customer could not say which order it is about.";
  const details = `Customer complaint: ${c.original}${c.followUp ? `\nCustomer's answer (order, when, how it was stored): ${c.followUp}` : ""}\n${when}${complaintProduct(c.original) ? ` Product: ${complaintProduct(c.original)!.toLowerCase()}.` : ""}`;
  const tk = await tryCreateTicket(user.id, {
    category: c.illness || /smell|stink|rotten|spoil|stale|गंदा|ganda|badbu/i.test(c.original) ? "QUALITY" : "ORDER_ISSUE",
    priority: c.illness ? "HIGH" : "NORMAL",
    summary: c.original.slice(0, 140),
    details,
    order_id: c.order?.id,
  }, "AGENT_FALLBACK");
  if (!tk) return { reply: ticketLimitReply(lang), sources: [] };
  return { reply: jinnText(lang).complaint(c.order?.id, tk.ticketId, c.illness), sources: tk.sources, ticketId: tk.ticketId };
}
