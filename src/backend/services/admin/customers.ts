import { prisma } from "@/backend/db/client";
import type { AdminCustomerDetail, AdminCustomerRow } from "@/shared/types/admin";

// Customers for the staff (D-168). Customers belong to the business, not to one store (like tickets), so every admin sees all of them.
// Only shoppers are listed, never staff accounts, and no password data is ever selected.

const OPEN = ["OPEN", "IN_PROGRESS"] as const;

export async function listCustomers(q: string, limit: number): Promise<{ rows: AdminCustomerRow[]; total: number }> {
  const term = q.trim().slice(0, 60);
  const where = { role: "CUSTOMER" as const, ...(term ? { OR: [{ name: { contains: term, mode: "insensitive" as const } }, { email: { contains: term, mode: "insensitive" as const } }, { phone: { contains: term } }] } : {}) };
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { id: "desc" }, take: limit, select: { id: true, name: true, email: true, phone: true, createdAt: true } }),
  ]);
  const ids = users.map((u) => u.id);
  const [orders, spent, tickets] = await Promise.all([
    prisma.order.groupBy({ by: ["userId"], where: { userId: { in: ids } }, _count: { _all: true }, _max: { createdAt: true } }),
    prisma.order.groupBy({ by: ["userId"], where: { userId: { in: ids }, status: { not: "CANCELLED" } }, _sum: { totalPaise: true } }),
    prisma.supportTicket.groupBy({ by: ["userId"], where: { userId: { in: ids }, status: { in: [...OPEN] } }, _count: { _all: true } }),
  ]);
  const by = <T extends { userId: number | null }>(rows: T[]) => new Map(rows.map((r) => [r.userId, r]));
  const o = by(orders), s = by(spent), t = by(tickets);
  return {
    total,
    rows: users.map((u) => ({
      id: u.id, name: u.name, email: u.email, phone: u.phone, joined: u.createdAt,
      orders: o.get(u.id)?._count._all ?? 0, spentPaise: s.get(u.id)?._sum.totalPaise ?? 0, lastOrderAt: o.get(u.id)?._max.createdAt ?? null, openTickets: t.get(u.id)?._count._all ?? 0,
    })),
  };
}

export async function getCustomer(id: number, ordersLimit: number): Promise<{ customer: AdminCustomerDetail; totalOrders: number } | null> {
  const u = await prisma.user.findFirst({ where: { id, role: "CUSTOMER" }, select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { addresses: true } } } });
  if (!u) return null;
  const [totalOrders, cancelled, spent, last, openTickets, recent, tickets] = await Promise.all([
    prisma.order.count({ where: { userId: id } }),
    prisma.order.count({ where: { userId: id, status: "CANCELLED" } }),
    prisma.order.aggregate({ where: { userId: id, status: { not: "CANCELLED" } }, _sum: { totalPaise: true } }),
    prisma.order.aggregate({ where: { userId: id }, _max: { createdAt: true } }),
    prisma.supportTicket.count({ where: { userId: id, status: { in: [...OPEN] } } }),
    prisma.order.findMany({ where: { userId: id }, orderBy: { id: "desc" }, take: ordersLimit, select: { id: true, createdAt: true, status: true, totalPaise: true, darkStoreId: true, darkStore: { select: { name: true } } } }),
    prisma.supportTicket.findMany({ where: { userId: id }, orderBy: { id: "desc" }, take: 10, select: { id: true, summary: true, status: true, createdAt: true } }),
  ]);
  return {
    totalOrders,
    customer: {
      id: u.id, name: u.name, email: u.email, phone: u.phone, joined: u.createdAt, orders: totalOrders, spentPaise: spent._sum.totalPaise ?? 0, lastOrderAt: last._max.createdAt, openTickets,
      addresses: u._count.addresses, cancelled,
      recentOrders: recent.map((r) => ({ id: r.id, createdAt: r.createdAt, status: r.status, totalPaise: r.totalPaise, storeName: r.darkStore.name, storeId: r.darkStoreId })),
      tickets,
    },
  };
}

export async function customerCounts(): Promise<{ customers: number; newCustomers7d: number }> {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [customers, newCustomers7d] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: since } } }),
  ]);
  return { customers, newCustomers7d };
}
