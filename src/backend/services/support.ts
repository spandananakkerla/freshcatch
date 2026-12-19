import { prisma } from "@/backend/db/client";
import { redactCardNumbers } from "@/shared/rules/redact";
import { COMMENT_DAILY_LIMIT, COMMENT_REPEAT_ALLOWED, REPEAT_WINDOW_MINUTES, isTooRepetitive } from "@/shared/rules/spam";
import type { AccountProfile, MessageAuthorKey, TicketDetail, TicketPriorityKey, TicketSourceKey, TicketStatusKey, TicketSummary } from "@/shared/types/support";

/** The user's own tickets, newest first. */
export async function listTicketsForUser(userId: number, limit: number): Promise<{ tickets: TicketSummary[]; total: number }> {
  const [total, rows] = await Promise.all([prisma.supportTicket.count({ where: { userId } }), prisma.supportTicket.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: limit })]);
  return { total, tickets: rows.map((t) => ({ id: t.id, summary: t.summary, category: t.category, status: t.status as TicketStatusKey, orderId: t.orderId, createdAt: t.createdAt })) };
}

export async function getAccountProfile(userId: number): Promise<AccountProfile> {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { _count: { select: { orders: true } } } });
  return { name: u.name, email: u.email, phone: u.phone, memberSince: u.createdAt, orderCount: u._count.orders };
}

export class SupportError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export const COMMENT_MIN = 2;
export const COMMENT_MAX = 1000;

export const ticketInclude = { messages: { orderBy: { id: "asc" as const } }, user: { select: { name: true, email: true } } };
type TicketRow = NonNullable<Awaited<ReturnType<typeof prisma.supportTicket.findFirst<{ include: typeof ticketInclude }>>>>;

/** One ticket as a conversation. A ticket made before conversations existed starts with what the customer wrote. */
export function toTicketDetail(t: TicketRow): TicketDetail {
  const messages = t.messages.length > 0
    ? t.messages.map((m) => ({ id: m.id, author: m.author as MessageAuthorKey, body: m.body, at: m.createdAt }))
    : [{ id: 0, author: "USER" as const, body: t.details, at: t.createdAt }];
  return {
    id: t.id, summary: t.summary, category: t.category, priority: t.priority as TicketPriorityKey, status: t.status as TicketStatusKey, source: t.source as TicketSourceKey,
    orderId: t.orderId, createdAt: t.createdAt, customerName: t.user?.name ?? null, customerEmail: t.user?.email ?? null, messages,
  };
}

/** One of the customer's own tickets with its conversation. Someone else's ticket looks like a missing one. */
export async function getTicketForUser(userId: number, ticketId: number): Promise<TicketDetail | null> {
  const t = await prisma.supportTicket.findFirst({ where: { id: ticketId, userId }, include: ticketInclude });
  return t ? toTicketDetail(t) : null;
}

/** The customer adds a comment to their own open ticket. A comment on a resolved ticket reopens it. */
export async function addCustomerComment(userId: number, ticketId: number, body: string): Promise<void> {
  const text = redactCardNumbers(body.trim());
  if (text.length < COMMENT_MIN) throw new SupportError("Please write a few words.");
  if (text.length > COMMENT_MAX) throw new SupportError(`Please keep it under ${COMMENT_MAX} characters.`);
  const t = await prisma.supportTicket.findFirst({ where: { id: ticketId, userId }, select: { id: true, status: true } });
  if (!t) throw new SupportError("Ticket not found.", 404);
  if (t.status === "CLOSED") throw new SupportError("This ticket is closed. Please open a new one if you still need help.", 409);
  // Counted in the database, so the limits hold on every server instance (D-186).
  const mine = { author: "USER" as const, ticket: { userId } };
  const [today, recent] = await Promise.all([
    prisma.ticketMessage.count({ where: { ...mine, createdAt: { gt: new Date(Date.now() - 86_400_000) } } }),
    prisma.ticketMessage.findMany({ where: { ...mine, createdAt: { gt: new Date(Date.now() - REPEAT_WINDOW_MINUTES * 60_000) } }, select: { body: true }, take: 30 }),
  ]);
  if (today >= COMMENT_DAILY_LIMIT) throw new SupportError("You have reached today's limit of messages on your tickets. Please try again tomorrow, or add what you need in one message.", 429);
  if (isTooRepetitive(recent.map((r) => r.body), text, COMMENT_REPEAT_ALLOWED)) throw new SupportError("You have already sent this message. Our team will see it; please wait for their reply.", 429);
  await prisma.$transaction([
    prisma.ticketMessage.create({ data: { ticketId, author: "USER", body: text } }),
    ...(t.status === "RESOLVED" ? [prisma.supportTicket.update({ where: { id: ticketId }, data: { status: "OPEN" } })] : []),
  ]);
}
