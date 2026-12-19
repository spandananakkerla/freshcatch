import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { aiJinnEnabled, answerWithAI, type AiUsage, type Turn } from "@/backend/services/jinn/ai";
import { answerWithoutAI, type Answer, type Who } from "@/backend/services/jinn/fallback";
import { handleComplaint } from "@/backend/services/jinn/complaint";
import { handleOrderAsk } from "@/backend/services/jinn/order-ask";
import { answerRecipe } from "@/backend/services/jinn/recipe-answer";
import { tryCreateTicket, type SourceItem, type StoreCtx } from "@/backend/services/jinn/tools";
import { rateLimit } from "@/backend/security/rate-limit";
import { ttlCache } from "@/backend/services/ttl-cache";
import { replyLang } from "@/shared/rules/jinn-text";
import { redactCardNumbers } from "@/shared/rules/redact";
import { CHAT_REPEAT_ALLOWED, REPEAT_WINDOW_MINUTES, isTooRepetitive } from "@/shared/rules/spam";
import { cleanReply, refusalReply, escalateReply, extractCitations, sanitiseMessage, ticketLimitReply, understand, validateReply } from "@/shared/rules/jinn";

// One chat turn, start to finish (PLAN section 4): who may chat, how often, what is allowed through, which engine
// answers, and the checks every reply passes before the customer sees it. Both engines pass the same checks.

export class ChatError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const settings = ttlCache(15_000, async () => {
  const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: "chat_" } } });
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
});

/** Makes a saved chat setting take effect at once instead of after the short cache. */
export const forgetChatSettings = () => settings.clear();

export interface ChatInput { user: Who | null; store: StoreCtx | null; sessionId?: number; message: string; ip: string; /** Only the evaluation runner sets this (server-side code); the API never does. */ skipRateLimit?: boolean }
export interface ChatOutput { sessionId: number | null; reply: string; sources: SourceItem[]; mode: "ai" | "basic" }

/** Whether the chat button should be shown at all, and to whom. */
export async function chatAvailability(loggedIn: boolean): Promise<{ enabled: boolean; needsLogin: boolean }> {
  const s = await settings.get().catch(() => ({} as Record<string, unknown>));
  const enabled = s.chat_enabled !== false;
  return { enabled, needsLogin: !loggedIn && s.chat_guest_access !== true };
}

export async function handleChat(input: ChatInput): Promise<ChatOutput> {
  const s = await settings.get().catch(() => ({} as Record<string, unknown>));
  if (s.chat_enabled === false) throw new ChatError("Chat is switched off right now.", 503);
  if (!input.user && s.chat_guest_access !== true) throw new ChatError("Please log in to chat with Jinn.", 401);

  const demo = TRACKING_MODE === "demo";
  const perMin = Number(demo ? s.chat_demo_rate_per_min : s.chat_rate_per_min) || 10;
  const perDay = Number(demo ? s.chat_demo_rate_per_day : s.chat_rate_per_day) || 100;
  const who = input.user ? `u${input.user.id}` : `ip${input.ip}`;
  if (!input.skipRateLimit && (!rateLimit(`chat-min:${who}`, perMin, 60_000) || !rateLimit(`chat-day:${who}`, perDay, 86_400_000))) throw new ChatError("You're sending messages very quickly. Please wait a little and try again.", 429);

  const message = redactCardNumbers(sanitiseMessage(input.message)); // a card number never reaches the AI, a ticket, the saved chat or the trace (D-185)
  if (!message) throw new ChatError("Please type a message.", 400);

  // Limits counted in the database for logged-in customers, so they hold on every server instance (D-186). The in-memory
  // counts above still stop a burst quickly; these cannot be skipped by landing on another instance.
  if (input.user && !input.skipRateLimit) {
    const now = Date.now();
    const mine = { role: "USER" as const, session: { userId: input.user.id } };
    const [lastMinute, lastDay, recent] = await Promise.all([
      prisma.chatMessage.count({ where: { ...mine, createdAt: { gt: new Date(now - 60_000) } } }),
      prisma.chatMessage.count({ where: { ...mine, createdAt: { gt: new Date(now - 86_400_000) } } }),
      prisma.chatMessage.findMany({ where: { ...mine, createdAt: { gt: new Date(now - REPEAT_WINDOW_MINUTES * 60_000) } }, select: { text: true }, orderBy: { id: "desc" }, take: 30 }),
    ]);
    if (lastMinute >= perMin || lastDay >= perDay) throw new ChatError("You're sending messages very quickly. Please wait a little and try again.", 429);
    if (isTooRepetitive(recent.map((r) => r.text), message, CHAT_REPEAT_ALLOWED)) throw new ChatError("You have already sent this message a few times. Please wait for Jinn's reply, or say it in different words.", 429);
  }

  // History is kept for logged-in customers only, and only in their own session.
  let sessionId: number | null = null;
  let history: Turn[] = [];
  if (input.user) {
    const existing = input.sessionId ? await prisma.chatSession.findFirst({ where: { id: input.sessionId, userId: input.user.id } }) : null;
    const session = existing ?? (await prisma.chatSession.create({ data: { userId: input.user.id } }));
    sessionId = session.id;
    const past = await prisma.chatMessage.findMany({ where: { sessionId, role: { in: ["USER", "ASSISTANT"] } }, orderBy: { id: "desc" }, take: 6 });
    history = past.reverse().map((m) => ({ role: m.role === "USER" ? ("user" as const) : ("assistant" as const), text: m.text }));
  }

  const lang = replyLang(message, history.filter((h) => h.role === "user").map((h) => h.text));
  let answer: Answer = { reply: refusalReply(lang), sources: [] };
  let mode: "ai" | "basic" = "basic";
  const started = Date.now();
  const intent = understand(message).intent;
  let usage: AiUsage | null = null;
  let toolText: string | undefined;
  // A very short message the rules do not recognise ("Helllo", "delivry?") is most likely a typo, not off-topic: the AI decides, and
  // politely declines if it really is off-topic. Longer off-topic messages are declined at once, which costs nothing.
  const shortUnclear = intent === "offtopic" && message.split(/\s+/).length <= 3 && aiJinnEnabled();
  // A question about one particular dish gets the recipe itself (the site's, or one the AI writes for FreshCatch products), D-150.
  let isRecipe = false;
  if (intent === "recipe") {
    const r = await answerRecipe(message, lang);
    if (r) { answer = r; isRecipe = true; if (r.ai) mode = "ai"; }
  }
  // A complaint, or the answer to "which order is this about?", goes through the complaint check first (D-167).
  const complaintAnswer = !isRecipe && input.user && intent !== "injection" ? ((await handleComplaint(input.user, message, lang, history)) ?? (await handleOrderAsk(input.user, input.store, message, lang, history))) : null;
  if (complaintAnswer) {
    answer = complaintAnswer;
    isRecipe = true; // built in code from the customer's own order records (order numbers and dates are not tool figures), so only the safety checks apply
  } else if (isRecipe) {
    // already answered
  } else if (intent === "human" && input.user) {
    // Someone asked for a person: a ticket is made at once and carries the last few turns, so nobody has to repeat themselves (D-153).
    const recent = history.slice(-4).map((h) => `${h.role === "user" ? "Customer" : "Jinn"}: ${h.text.slice(0, 200)}`).join("\n");
    const t = await tryCreateTicket(input.user.id, { category: "OTHER", priority: "NORMAL", summary: "Customer asked to speak to a person", details: `Customer message: ${message}${recent ? `\nRecent chat:\n${recent}` : ""}` }, "AGENT_FALLBACK");
    answer = t ? { reply: escalateReply(t.ticketId, lang), sources: t.sources, ticketId: t.ticketId } : { reply: ticketLimitReply(lang), sources: [] };
  } else if (intent !== "injection" && (intent !== "offtopic" || shortUnclear)) {
    // 1. The fast path (D-153): exact questions (greetings, thanks, slots, policies, plain stock and price lookups, the
    //    customer's own order) are answered at once by verified templates. Hindi and Hinglish use it only for the simplest ones.
    const fastOk = lang === "en" || intent === "greeting" || intent === "thanks" || intent === "order" || intent === "slots";
    const fast = fastOk && !shortUnclear ? await answerWithoutAI(input.user, input.store, message, { noTicket: true }) : null;
    if (fast && !fast.unsure) {
      answer = fast;
    } else if (aiJinnEnabled() && intent !== "complaint" && !(lang !== "en" && (intent === "stock" || intent === "faq" || intent === "policy")) && !(intent !== "recipe" && /^\s*(is|are|do|does|can|could|will|would|how|what|where|when|why|which|who|should)\b/i.test(message)) && message.split(/\s+/).length <= 6 && (await answerRecipe(message, lang).then((r) => { if (r) { answer = r; isRecipe = true; if (r.ai) mode = "ai"; } return r; }))) {
      // 2a. A short dish name the rules could not place ("chicken lolipop") is a recipe request (D-150): answered above.
    } else if (aiJinnEnabled()) {
      // 2. The AI, with one retry when its draft fails the checks (D-148).
      let ai = await answerWithAI(input.user, input.store, history, message, { lang });
      if (ai) {
        const first = validateReply(cleanReply(ai.reply), new Set(ai.sources.map((x) => x.id)), { toolsReturnedSources: ai.sources.length > 0, toolText: ai.toolText, userText: message, lang });
        if (!first.ok && first.reason === "escalate") {
          const again = await answerWithAI(input.user, input.store, history, message, { lang, feedback: first.detail ?? "it was not grounded in the tool results" });
          if (again) ai = { ...again, usage: { ...again.usage, inputTokens: again.usage.inputTokens + ai.usage.inputTokens, outputTokens: again.usage.outputTokens + ai.usage.outputTokens, tools: [...ai.usage.tools, ...again.usage.tools] } };
        }
      }
      if (ai) { answer = { ...ai, reply: cleanReply(ai.reply) }; mode = "ai"; usage = ai.usage; toolText = ai.toolText; }
      else answer = await answerWithoutAI(input.user, input.store, message);
    } else {
      answer = await answerWithoutAI(input.user, input.store, message);
    }
  }

  // The checks every reply passes, whichever engine wrote it.
  let valid = new Set(answer.sources.map((x) => x.id));
  let outcome: "ok" | "escalate" | "refuse" = "ok";
  let verdict = validateReply(answer.reply, valid, { toolsReturnedSources: answer.sources.length > 0, toolText, userText: message, recipe: isRecipe, lang });
  if (!verdict.ok && verdict.reason === "escalate" && mode === "ai") {
    // The AI's draft still fails after one retry: the verified basic-mode answer is used instead, not a ticket (D-148).
    answer = await answerWithoutAI(input.user, input.store, message);
    mode = "basic";
    toolText = undefined;
    valid = new Set(answer.sources.map((x) => x.id));
    verdict = validateReply(answer.reply, valid, { toolsReturnedSources: answer.sources.length > 0, userText: message });
  }
  if (!verdict.ok) {
    outcome = verdict.reason;
    if (verdict.reason === "refuse") answer = { reply: refusalReply(lang), sources: [] };
    else if (input.user) {
      const t = await tryCreateTicket(input.user.id, { category: "UNANSWERED_QUESTION", priority: "NORMAL", summary: message.slice(0, 140), details: message }, mode === "ai" ? "AGENT" : "AGENT_FALLBACK");
      answer = t ? { reply: escalateReply(t.ticketId, lang), sources: t.sources, ticketId: t.ticketId } : { reply: ticketLimitReply(lang), sources: [] };
    } else answer = { reply: escalateReply(null, lang), sources: [] };
  }

  const reply = answer.reply.slice(0, 1500);
  const cited = new Set(extractCitations(reply));
  const sources = answer.sources.filter((x) => cited.has(x.id));

  if (sessionId) {
    await prisma.chatMessage.createMany({ data: [{ sessionId, role: "USER", text: message }, { sessionId, role: "ASSISTANT", text: reply, citations: sources as never }] });
  }
  // The trace of this turn, for the admin Jinn traces page. It never stops a reply from being sent.
  await prisma.chatTrace.create({ data: {
    sessionId, userId: input.user?.id ?? null, mode, lang, intent, verdict: outcome,
    question: message, reply, tools: (usage?.tools ?? []) as never, sources: [...cited] as never,
    ticketId: answer.ticketId ?? null, model: usage?.model ?? null, inputTokens: usage?.inputTokens ?? null, outputTokens: usage?.outputTokens ?? null,
    latencyMs: Date.now() - started,
  } }).catch((e) => console.error(JSON.stringify({ level: "warn", msg: "chat trace not saved", err: e instanceof Error ? e.name : "error" })));
  return { sessionId, reply, sources, mode };
}
