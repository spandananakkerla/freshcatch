import { prisma } from "@/backend/db/client";
import type { AccountProfile, TicketStatusKey, TicketSummary } from "@/shared/types/support";

/** The user's own tickets, newest first. */
export async function listTicketsForUser(userId: number): Promise<TicketSummary[]> {
  const rows = await prisma.supportTicket.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });
  return rows.map((t) => ({ id: t.id, summary: t.summary, category: t.category, status: t.status as TicketStatusKey, orderId: t.orderId, createdAt: t.createdAt }));
}

export async function getAccountProfile(userId: number): Promise<AccountProfile> {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { _count: { select: { orders: true } } } });
  return { name: u.name, email: u.email, phone: u.phone, memberSince: u.createdAt, orderCount: u._count.orders };
}
