import { prisma } from "@/backend/db/client";
import { getStockOverview } from "@/backend/services/admin/stock";
import type { OrderStatusKey } from "@/shared/order-labels";
import { slotLabel } from "@/shared/rules/slots";
import { addDays, istToday } from "@/shared/rules/time";
import type { DashboardData } from "@/shared/types/admin";

export async function getDashboard(storeId: number): Promise<DashboardData> {
  const today = istToday();
  const [todays, scheduledTomorrow, needsAttention, instances, stock] = await Promise.all([
    prisma.order.findMany({ where: { darkStoreId: storeId, slotInstance: { date: today } }, select: { status: true, totalPaise: true } }),
    prisma.order.count({ where: { darkStoreId: storeId, status: { not: "CANCELLED" }, slotInstance: { date: addDays(today, 1) } } }),
    prisma.order.count({ where: { darkStoreId: storeId, needsAttention: true, status: { notIn: ["DELIVERED", "CANCELLED"] } } }),
    prisma.slotTemplate.findMany({ where: { darkStoreId: storeId }, orderBy: { startTime: "asc" }, include: { instances: { where: { date: today } } } }),
    getStockOverview(storeId),
  ]);
  const todayByStatus: DashboardData["todayByStatus"] = {};
  let revenue = 0;
  for (const o of todays) {
    const s = o.status as OrderStatusKey;
    todayByStatus[s] = (todayByStatus[s] ?? 0) + 1;
    if (s !== "CANCELLED") revenue += o.totalPaise;
  }
  return {
    todayByStatus,
    todayTotal: todays.length,
    todayRevenuePaise: revenue,
    scheduledTomorrow,
    needsAttention,
    slotFill: instances.map((t) => ({ label: slotLabel(t.startTime, t.endTime), booked: t.instances[0]?.bookedCount ?? 0, capacity: t.instances[0]?.capacity ?? t.capacity })),
    lowStock: stock.filter((r) => r.onHandG > 0 && r.freeG < Math.max(2000, r.onHandG * 0.2)).map((r) => ({ name: r.name, freeG: r.freeG })),
    noStockToday: stock.filter((r) => r.batches.length === 0).map((r) => r.name),
  };
}
