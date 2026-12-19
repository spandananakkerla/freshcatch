import { prisma } from "@/backend/db/client";
import { maskEmail } from "@/shared/rules/mask";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { COMMENT_MAX, COMMENT_MIN, ticketInclude, toTicketDetail } from "@/backend/services/support";
import type { AdminTicketRow, TicketDetail, TicketPriorityKey, TicketSourceKey, TicketStatusKey } from "@/shared/types/support";

// Support tickets for the staff (D-163). A ticket belongs to a customer, not to a store, so every admin sees every ticket.

// A store admin sees only the tickets of customers who have ordered from one of their stores, or tickets about an order of those stores (D-188).
const ticketScope = (scope: number[] | null) => (scope ? { OR: [{ user: { orders: { some: { darkStoreId: { in: scope } } } } }, { order: { darkStoreId: { in: scope } } }] } : {});

export interface TicketFilter { status?: TicketStatusKey; source?: TicketSourceKey; priority?: TicketPriorityKey }

export async function listAdminTickets(f: TicketFilter, limit: number, scope: number[] | null = null): Promise<{ rows: AdminTicketRow[]; total: number }> {
  const where = { ...ticketScope(scope), ...(f.status ? { status: f.status } : {}), ...(f.source ? { source: f.source } : {}), ...(f.priority ? { priority: f.priority } : {}) };
  const [total, rows] = await Promise.all([prisma.supportTicket.count({ where }), prisma.supportTicket.findMany({
    where,
    orderBy: { id: "desc" },
    take: limit,
    include: { user: { select: { name: true } }, messages: { select: { createdAt: true }, orderBy: { id: "desc" }, take: 1 }, _count: { select: { messages: true } } },
  })]);
  return { total, rows: rows.map((t) => ({
    id: t.id, summary: t.summary, category: t.category, priority: t.priority as TicketPriorityKey, status: t.status as TicketStatusKey, source: t.source as TicketSourceKey,
    customerName: t.user?.name ?? null, createdAt: t.createdAt, lastActivity: t.messages[0]?.createdAt ?? t.createdAt, messageCount: t._count.messages,
  })) };
}

export async function getAdminTicket(ticketId: number, scope: number[] | null = null, full = true): Promise<TicketDetail | null> {
  const t = await prisma.supportTicket.findFirst({ where: { id: ticketId, ...ticketScope(scope) }, include: ticketInclude });
  if (!t) return null;
  const detail = toTicketDetail(t);
  return full || !detail.customerEmail ? detail : { ...detail, customerEmail: maskEmail(detail.customerEmail) }; // D-193
}

/** A reply from the support team. A reply on an open ticket moves it to In progress. */
export async function staffReply(ticketId: number, body: string, actor: { email: string }, scope: number[] | null = null): Promise<void> {
  const text = body.trim();
  if (text.length < COMMENT_MIN) throw new AdminError("Please write a reply.");
  if (text.length > COMMENT_MAX) throw new AdminError(`Please keep the reply under ${COMMENT_MAX} characters.`);
  const t = await prisma.supportTicket.findFirst({ where: { id: ticketId, ...ticketScope(scope) }, select: { status: true } });
  if (!t) throw new AdminError("Ticket not found.", 404);
  await prisma.$transaction(async (tx) => {
    await tx.ticketMessage.create({ data: { ticketId, author: "STAFF", body: text } });
    if (t.status === "OPEN") await tx.supportTicket.update({ where: { id: ticketId }, data: { status: "IN_PROGRESS" } });
    await audit(tx, actor.email, "TICKET_REPLY", "SupportTicket", ticketId, { status: t.status }, { replyLength: text.length });
  });
}

export async function setTicketStatus(ticketId: number, status: TicketStatusKey, actor: { email: string }, scope: number[] | null = null): Promise<void> {
  const t = await prisma.supportTicket.findFirst({ where: { id: ticketId, ...ticketScope(scope) }, select: { status: true } });
  if (!t) throw new AdminError("Ticket not found.", 404);
  if (t.status === status) return;
  await prisma.$transaction(async (tx) => {
    await tx.supportTicket.update({ where: { id: ticketId }, data: { status } });
    await audit(tx, actor.email, "TICKET_STATUS", "SupportTicket", ticketId, { status: t.status }, { status });
  });
}

export async function countOpenTickets(scope: number[] | null = null): Promise<number> {
  return prisma.supportTicket.count({ where: { ...ticketScope(scope), status: { in: ["OPEN", "IN_PROGRESS"] } } });
}
