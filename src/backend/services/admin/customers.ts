import { prisma } from "@/backend/db/client";
import { maskEmail, maskPhone } from "@/shared/rules/mask";
import type { AdminCustomerDetail, AdminCustomerRow } from "@/shared/types/admin";

// Without the "customers.contacts" permission email and phone are partly hidden and customers cannot be searched by them (D-193).
const contact = (u: { email: string; phone: string | null }, full: boolean) => ({ email: full ? u.email : maskEmail(u.email), phone: full ? u.phone : u.phone ? maskPhone(u.phone) : null });

// Customers for the staff (D-168). Customers belong to the business, not to one store (like tickets), so every admin sees all of them.
// Only shoppers are listed, never staff accounts, and no password data is ever selected.

const OPEN = ["OPEN", "IN_PROGRESS"] as const;

// A store admin sees only customers who have ordered from one of their stores, and only those orders (D-188). `scope` is the list of
// their store ids; a head admin passes null and sees everything.
const inStores = (scope: number[] | null) => (scope ? { darkStoreId: { in: scope } } : {});
const customerScope = (scope: number[] | null) => (scope ? { orders: { some: inStores(scope) } } : {});

export async function listCustomers(q: string, limit: number, scope: number[] | null = null, full = true): Promise<{ rows: AdminCustomerRow[]; total: number }> {
  const term = q.trim().slice(0, 60);
  const where = { role: "CUSTOMER" as const, ...customerScope(scope), ...(term ? { OR: [{ name: { contains: term, mode: "insensitive" as const } }, ...(full ? [{ email: { contains: term, mode: "insensitive" as const } }, { phone: { contains: term } }] : [])] } : {}) };
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { id: "desc" }, take: limit, select: { id: true, name: true, email: true, phone: true, createdAt: true } }),
  ]);
  const ids = users.map((u) => u.id);
  const [orders, spent, tickets] = await Promise.all([
    prisma.order.groupBy({ by: ["userId"], where: { userId: { in: ids }, ...inStores(scope) }, _count: { _all: true }, _max: { createdAt: true } }),
    prisma.order.groupBy({ by: ["userId"], where: { userId: { in: ids }, ...inStores(scope), status: { not: "CANCELLED" } }, _sum: { totalPaise: true } }),
    prisma.supportTicket.groupBy({ by: ["userId"], where: { userId: { in: ids }, status: { in: [...OPEN] } }, _count: { _all: true } }),
  ]);
  const by = <T extends { userId: number | null }>(rows: T[]) => new Map(rows.map((r) => [r.userId, r]));
  const o = by(orders), s = by(spent), t = by(tickets);
  return {
    total,
    rows: users.map((u) => ({
      id: u.id, name: u.name, ...contact(u, full), joined: u.createdAt,
      orders: o.get(u.id)?._count._all ?? 0, spentPaise: s.get(u.id)?._sum.totalPaise ?? 0, lastOrderAt: o.get(u.id)?._max.createdAt ?? null, openTickets: t.get(u.id)?._count._all ?? 0,
    })),
  };
}

export async function getCustomer(id: number, ordersLimit: number, scope: number[] | null = null, full = true): Promise<{ customer: AdminCustomerDetail; totalOrders: number } | null> {
  const u = await prisma.user.findFirst({ where: { id, role: "CUSTOMER", ...customerScope(scope) }, select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { addresses: true } } } });
  if (!u) return null;
  const [totalOrders, cancelled, spent, last, openTickets, recent, tickets] = await Promise.all([
    prisma.order.count({ where: { userId: id, ...inStores(scope) } }),
    prisma.order.count({ where: { userId: id, ...inStores(scope), status: "CANCELLED" } }),
    prisma.order.aggregate({ where: { userId: id, ...inStores(scope), status: { not: "CANCELLED" } }, _sum: { totalPaise: true } }),
    prisma.order.aggregate({ where: { userId: id, ...inStores(scope) }, _max: { createdAt: true } }),
    prisma.supportTicket.count({ where: { userId: id, status: { in: [...OPEN] } } }),
    prisma.order.findMany({ where: { userId: id, ...inStores(scope) }, orderBy: { id: "desc" }, take: ordersLimit, select: { id: true, createdAt: true, status: true, totalPaise: true, darkStoreId: true, darkStore: { select: { name: true } } } }),
    prisma.supportTicket.findMany({ where: { userId: id }, orderBy: { id: "desc" }, take: 10, select: { id: true, summary: true, status: true, createdAt: true } }),
  ]);
  return {
    totalOrders,
    customer: {
      id: u.id, name: u.name, ...contact(u, full), joined: u.createdAt, orders: totalOrders, spentPaise: spent._sum.totalPaise ?? 0, lastOrderAt: last._max.createdAt, openTickets,
      addresses: u._count.addresses, cancelled,
      recentOrders: recent.map((r) => ({ id: r.id, createdAt: r.createdAt, status: r.status, totalPaise: r.totalPaise, storeName: r.darkStore.name, storeId: r.darkStoreId })),
      tickets,
    },
  };
}

export async function customerCounts(scope: number[] | null = null): Promise<{ customers: number; newCustomers7d: number }> {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [customers, newCustomers7d] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER", ...customerScope(scope) } }),
    prisma.user.count({ where: { role: "CUSTOMER", ...customerScope(scope), createdAt: { gte: since } } }),
  ]);
  return { customers, newCustomers7d };
}
