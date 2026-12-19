import { prisma } from "@/backend/db/client";
import { istToday } from "@/shared/rules/time";
import type { InsightRow, Insights } from "@/shared/types/insights";

// The numbers behind the dashboard charts (D-191). Orders are counted by delivery day, in India time; cancelled orders are left out of
// sales and counted on their own. `storeIds` are the stores being looked at; `scope` limits customers and tickets like everywhere else
// (null = every store). `withAi` adds the Jinn and AI cost figures for people who may read Jinn traces.

const rows = <T,>(p: Promise<unknown>) => p as Promise<T[]>;
const n = (v: unknown) => Number(v ?? 0);

export async function getInsights(storeIds: number[], scope: number[] | null, days: number, withAi: boolean): Promise<Insights> {
  const today = istToday();
  const from = new Date(today.getTime() - (days - 1) * 86_400_000);
  const from7 = new Date(today.getTime() - 6 * 86_400_000);
  const ids = storeIds.length ? storeIds : [0];
  const ticketIds = scope ?? (await prisma.darkStore.findMany({ select: { id: true } })).map((s) => s.id);

  const [summary, daily, byStatus, payments, slots, products, categories, cancels, stores, tickets, reviews, waste, ai, storeNames] = await Promise.all([
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT count(*)::int AS orders,
        coalesce(sum(o."totalPaise") FILTER (WHERE o.status <> 'CANCELLED'), 0)::bigint AS revenue,
        count(*) FILTER (WHERE o.status = 'CANCELLED')::int AS cancelled,
        coalesce(sum(o."totalPaise") FILTER (WHERE o.status = 'CANCELLED'), 0)::bigint AS cancelled_value,
        coalesce(sum(o."deliveryFeePaise") FILTER (WHERE o.status <> 'CANCELLED'), 0)::bigint AS fees,
        count(DISTINCT o."userId")::int AS customers,
        count(*) FILTER (WHERE s.date >= ${from7})::int AS orders7,
        coalesce(sum(o."totalPaise") FILTER (WHERE s.date >= ${from7} AND o.status <> 'CANCELLED'), 0)::bigint AS revenue7,
        (SELECT count(*)::int FROM "OrderItem" i JOIN "Order" o2 ON o2.id = i."orderId" JOIN "SlotInstance" s2 ON s2.id = o2."slotInstanceId" WHERE o2."darkStoreId" = ANY(${ids}::int[]) AND s2.date >= ${from} AND s2.date <= ${today} AND o2.status <> 'CANCELLED') AS items,
        (SELECT coalesce(sum(i."orderedNetG"), 0)::bigint FROM "OrderItem" i JOIN "Order" o2 ON o2.id = i."orderId" JOIN "SlotInstance" s2 ON s2.id = o2."slotInstanceId" WHERE o2."darkStoreId" = ANY(${ids}::int[]) AND s2.date >= ${from} AND s2.date <= ${today} AND o2.status <> 'CANCELLED') AS grams
      FROM "Order" o JOIN "SlotInstance" s ON s.id = o."slotInstanceId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today}`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT to_char(d, 'YYYY-MM-DD') AS date, to_char(d, 'DD Mon') AS label, count(o.id)::int AS orders,
        coalesce(sum(o."totalPaise") FILTER (WHERE o.status <> 'CANCELLED'), 0)::bigint AS revenue
      FROM generate_series(${from}::date, ${today}::date, interval '1 day') AS d
      LEFT JOIN "SlotInstance" s ON s.date = d::date
      LEFT JOIN "Order" o ON o."slotInstanceId" = s.id AND o."darkStoreId" = ANY(${ids}::int[])
      GROUP BY d ORDER BY d`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT o.status::text AS name, count(*)::int AS value, coalesce(sum(o."totalPaise"), 0)::bigint AS paise
      FROM "Order" o JOIN "SlotInstance" s ON s.id = o."slotInstanceId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} GROUP BY 1 ORDER BY 2 DESC`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT o."paymentMethod"::text AS name, count(*)::int AS value, coalesce(sum(o."totalPaise"), 0)::bigint AS paise
      FROM "Order" o JOIN "SlotInstance" s ON s.id = o."slotInstanceId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY 2 DESC`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT t."startTime" AS name, count(*)::int AS value
      FROM "Order" o JOIN "SlotInstance" s ON s.id = o."slotInstanceId" JOIN "SlotTemplate" t ON t.id = s."templateId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY 1`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT i."productName" AS name, p.category::text AS category, coalesce(sum(i."orderedNetG"), 0)::bigint AS grams,
        coalesce(sum(i."linePaise" + i."cleaningFeePaise"), 0)::bigint AS revenue, count(DISTINCT o.id)::int AS orders
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" JOIN "SlotInstance" s ON s.id = o."slotInstanceId"
      JOIN "ProductCut" c ON c.id = i."productCutId" JOIN "Product" p ON p.id = c."productId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} AND o.status <> 'CANCELLED'
      GROUP BY i."productName", p.category ORDER BY revenue DESC`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT p.category::text AS name, coalesce(sum(i."linePaise" + i."cleaningFeePaise"), 0)::bigint AS value
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" JOIN "SlotInstance" s ON s.id = o."slotInstanceId"
      JOIN "ProductCut" c ON c.id = i."productCutId" JOIN "Product" p ON p.id = c."productId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY 2 DESC`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT regexp_replace(e.note, '^Cancelled by you: ', '') AS name, count(*)::int AS value
      FROM "OrderEvent" e JOIN "Order" o ON o.id = e."orderId" JOIN "SlotInstance" s ON s.id = o."slotInstanceId"
      WHERE e.status = 'CANCELLED' AND o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} AND e.note IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT d.name AS name, count(*)::int AS orders, coalesce(sum(o."totalPaise") FILTER (WHERE o.status <> 'CANCELLED'), 0)::bigint AS value
      FROM "Order" o JOIN "SlotInstance" s ON s.id = o."slotInstanceId" JOIN "DarkStore" d ON d.id = o."darkStoreId"
      WHERE o."darkStoreId" = ANY(${ids}::int[]) AND s.date >= ${from} AND s.date <= ${today} GROUP BY d.name ORDER BY value DESC`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT t.status::text AS name, count(*)::int AS value FROM "SupportTicket" t
      WHERE t."userId" IN (SELECT "userId" FROM "Order" WHERE "darkStoreId" = ANY(${ticketIds}::int[])) OR t."orderId" IN (SELECT id FROM "Order" WHERE "darkStoreId" = ANY(${ticketIds}::int[]))
      GROUP BY 1 ORDER BY 2 DESC`),
    rows<Record<string, unknown>>(prisma.$queryRaw`SELECT count(*)::int AS count, avg(rating)::float AS average FROM "Review"`),
    rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT coalesce(sum(m.grams), 0)::bigint AS grams FROM "StockMovement" m JOIN "Batch" b ON b.id = m."batchId"
      WHERE m.type = 'WASTE' AND b."darkStoreId" = ANY(${ids}::int[]) AND m."at" >= ${from}`),
    withAi ? rows<Record<string, unknown>>(prisma.$queryRaw`
      SELECT (SELECT count(*)::int FROM "AiUsage" WHERE "createdAt" >= ${from}) AS calls,
        (SELECT coalesce(sum("costMicroUsd"), 0)::bigint FROM "AiUsage" WHERE "createdAt" >= ${from}) AS cost,
        (SELECT count(*)::int FROM "ChatTrace" WHERE "createdAt" >= ${from}) AS turns,
        (SELECT count(*)::int FROM "ChatTrace" WHERE "createdAt" >= ${from} AND mode = 'basic') AS basic,
        (SELECT count(*)::int FROM "ChatTrace" WHERE "createdAt" >= ${from} AND verdict <> 'ok') AS replaced`) : Promise.resolve([]),
    prisma.darkStore.findMany({ where: { id: { in: ids } }, select: { name: true }, orderBy: { id: "asc" } }),
  ]);

  const s = summary[0] ?? {};
  const orders = n(s.orders), cancelled = n(s.cancelled), live = orders - cancelled, revenue = n(s.revenue);
  const newCustomers = await prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: from }, orders: { some: { darkStoreId: { in: ids } } } } });
  const row = (r: Record<string, unknown>, extra?: (r: Record<string, unknown>) => string): InsightRow => ({ name: String(r.name), value: n(r.value), ...(extra ? { extra: extra(r) } : {}) });

  return {
    days,
    storeNames: storeNames.map((x) => x.name),
    summary: {
      orders, revenuePaise: revenue, aovPaise: live > 0 ? Math.round(revenue / live) : 0, cancelled, cancelledPaise: n(s.cancelled_value),
      itemsSold: n(s.items), netGrams: n(s.grams), customers: n(s.customers), newCustomers, deliveryFeesPaise: n(s.fees),
      orders7d: n(s.orders7), revenue7d: n(s.revenue7), cancelRatePct: orders > 0 ? Math.round((cancelled / orders) * 100) : 0,
    },
    daily: daily.map((d) => ({ date: String(d.date), label: String(d.label), orders: n(d.orders), revenuePaise: n(d.revenue) })),
    byStatus: byStatus.map((r) => ({ name: String(r.name), value: n(r.value), extra: String(n(r.paise)) })),
    payments: payments.map((r) => ({ name: String(r.name), value: n(r.value), extra: String(n(r.paise)) })),
    slots: slots.map((r) => row(r)),
    topProducts: products.slice(0, 8).map((r) => ({ name: String(r.name), category: String(r.category), kg: n(r.grams) / 1000, revenuePaise: n(r.revenue), orders: n(r.orders) })),
    categories: categories.map((r) => row(r)),
    cancelReasons: cancels.map((r) => row(r)),
    stores: stores.map((r) => ({ name: String(r.name), value: n(r.value), extra: `${n(r.orders)} orders` })),
    tickets: { byStatus: tickets.map((r) => row(r)), open: tickets.filter((r) => ["OPEN", "IN_PROGRESS"].includes(String(r.name))).reduce((a, r) => a + n(r.value), 0), total: tickets.reduce((a, r) => a + n(r.value), 0) },
    reviews: { count: n(reviews[0]?.count), average: reviews[0]?.average == null ? null : Math.round(Number(reviews[0].average) * 10) / 10 },
    wasteGrams: n(waste[0]?.grams),
    ai: withAi && ai[0] ? { calls: n(ai[0].calls), costMicroUsd: n(ai[0].cost), turns: n(ai[0].turns), basic: n(ai[0].basic), replaced: n(ai[0].replaced) } : null,
  };
}
