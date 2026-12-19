import { prisma } from "@/backend/db/client";
import { advanceDemoOrders } from "@/backend/services/progress";
import type { OrderStatusKey } from "@/shared/order-labels";
import { categoryMap } from "@/backend/services/categories";
import { gstBreakdown } from "@/shared/rules/gst";
import type { CategoryKey } from "@/shared/labels";
import { slotLabel } from "@/shared/rules/slots";
import type { OrderDetail, OrderItemGroup, OrderSummary, SavedAddress } from "@/shared/types/orders";

/** The user's own orders, newest first. Only this user's rows are ever queried. */
export async function listOrdersForUser(userId: number, limit: number): Promise<{ orders: OrderSummary[]; total: number }> {
  await advanceDemoOrders({ userId });
  const total = await prisma.order.count({ where: { userId } });
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    include: { items: { select: { productName: true } }, darkStore: { select: { name: true } }, slotInstance: { select: { date: true, template: { select: { startTime: true, endTime: true } } } } },
  });
  return { total, orders: orders.map((o) => ({
    id: o.id,
    createdAt: o.createdAt,
    storeName: o.darkStore.name,
    status: o.status as OrderStatusKey,
    scheduledFor: o.stockPending ? o.slotInstance.date : null,
    deliveryDate: o.slotInstance.date,
    slotText: slotLabel(o.slotInstance.template.startTime, o.slotInstance.template.endTime),
    totalPaise: o.totalPaise,
    itemNames: [...new Set(o.items.map((i) => i.productName))],
    packs: o.items.length,
  })) };
}

/**
 * One order, only if it belongs to the user. Someone else's order id returns null, exactly like a missing order,
 * so ids cannot be used to discover other customers' orders.
 */
export const orderDetailInclude = {
  items: { orderBy: { id: "asc" as const }, include: { productCut: { select: { product: { select: { category: true } } } } } },
  events: { orderBy: { at: "asc" as const } },
  payments: { orderBy: { id: "asc" as const } },
  address: true,
  darkStore: { select: { name: true, gstin: true } },
  slotInstance: { include: { template: true } },
};
type OrderRow = Awaited<ReturnType<typeof prisma.order.findFirstOrThrow<{ include: typeof orderDetailInclude }>>>;

/** Shapes one order row for display. Shared by the customer's order page and the admin's. */
export function toOrderDetail(order: OrderRow, cats: Map<string, { hsn: string }> = new Map()): OrderDetail {
  // Identical packs are shown as one line with a pack count.
  const groups = new Map<string, OrderItemGroup>();
  for (const i of order.items) {
    const key = `${i.productName}|${i.cutName}|${i.orderedNetG}|${i.cleaningFeePaise}`;
    const g = groups.get(key) ?? { name: i.productName, category: i.productCut.product.category as CategoryKey, cutName: i.cutName, netG: i.orderedNetG, packs: 0, linePaise: 0, cleaningPaise: 0 };
    g.packs += 1;
    g.linePaise += i.linePaise;
    g.cleaningPaise += i.cleaningFeePaise;
    groups.set(key, g);
  }
  const cleaningPaise = order.items.reduce((s, i) => s + i.cleaningFeePaise, 0);
  const pay = order.payments[0];
  const gst = gstBreakdown({
    items: [...groups.values()].map((g) => ({ description: `${g.name}, ${g.cutName}`, category: g.category, hsn: cats.get(g.category)?.hsn, amountPaise: g.linePaise })),
    cleaningPaise,
    deliveryPaise: order.deliveryFeePaise,
    itemsPercent: order.gstItemsPercent,
    feesPercent: order.gstFeesPercent,
  });
  return {
    id: order.id,
    gstin: order.darkStore.gstin,
    gst: { ...gst, itemsPercent: order.gstItemsPercent, feesPercent: order.gstFeesPercent },
    createdAt: order.createdAt,
    isDemo: order.isDemo,
    scheduled: order.stockPending,
    needsAttention: order.needsAttention,
    storeName: order.darkStore.name,
    status: order.status as OrderStatusKey,
    events: order.events.map((e) => ({ status: e.status as OrderStatusKey, at: e.at, note: e.note })),
    items: [...groups.values()],
    itemsPaise: order.subtotalPaise - cleaningPaise,
    cleaningPaise,
    deliveryFeePaise: order.deliveryFeePaise,
    totalPaise: order.totalPaise,
    payment: pay ? { method: pay.method, provider: pay.provider, last4: pay.last4, status: pay.status } : null,
    slotLabel: slotLabel(order.slotInstance.template.startTime, order.slotInstance.template.endTime),
    slotDate: order.slotInstance.date,
    address: { label: order.address.label, line1: order.address.line1, area: order.address.area, city: order.address.city, pincode: order.address.pincode, phone: order.address.phone },
  };
}

/**
 * One order, only if it belongs to the user. Someone else's order id returns null, exactly like a missing order,
 * so ids cannot be used to discover other customers' orders.
 */
export async function getOrderForUser(userId: number, orderId: number): Promise<OrderDetail | null> {
  await advanceDemoOrders({ userId, id: orderId });
  const order = await prisma.order.findFirst({ where: { id: orderId, userId }, include: orderDetailInclude });
  return order ? toOrderDetail(order, await categoryMap()) : null;
}

export async function listAddressesForUser(userId: number): Promise<SavedAddress[]> {
  const rows = await prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { id: "asc" }] });
  return rows.map((a) => ({ id: a.id, label: a.label, line1: a.line1, area: a.area, city: a.city, pincode: a.pincode, phone: a.phone, isDefault: a.isDefault }));
}
