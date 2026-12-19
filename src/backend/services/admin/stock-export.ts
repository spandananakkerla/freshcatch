import { prisma } from "@/backend/db/client";
import { costOfGrams } from "@/shared/rules/cost";
import { toCsv } from "@/shared/rules/csv";
import { istToday } from "@/shared/rules/time";

// Stock downloads for the store the admin is working in (D-196). Weights are in kilograms with three decimals (the database holds grams).
const kg = (g: number) => (g / 1000).toFixed(3);
const ist = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(",", "") : "");

/** Today's batches: what landed, what is in the store, what is set aside, and what is free. */
export async function stockCsv(storeId: number, withCost = false): Promise<string> {
  const today = istToday();
  const rows = await prisma.batch.findMany({ where: { darkStoreId: storeId, expiresOn: { gte: today } }, orderBy: [{ product: { name: "asc" } }, { id: "asc" }], include: { product: { select: { name: true, category: true } } } });
  return toCsv(
    ["Product", "Category", "Lot", "Origin", "Supplier", "Landed (IST)", "Received kg", "In store kg", "Reserved kg", "Free kg", ...(withCost ? ["Cost per kg (INR)", "Cost is an estimate", "Stock cost (INR)"] : [])],
    rows.map((b) => [b.product.name, b.product.category, b.lotCode, b.origin, b.supplier, ist(b.landedAt), kg(b.grossReceived), kg(b.onHandG), kg(b.reservedG), kg(b.onHandG - b.reservedG), ...(withCost ? [b.costPerKgPaise === null ? "" : (b.costPerKgPaise / 100).toFixed(2), b.costPerKgPaise === null ? "" : b.costEstimated ? "yes" : "no", b.costPerKgPaise === null ? "" : (costOfGrams(b.onHandG, b.costPerKgPaise) / 100).toFixed(2)] : [])]),
  );
}

/** Every stock change of the last 30 days: received, reserved, released, used, written off, corrected. */
export async function movementsCsv(storeId: number): Promise<string> {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const rows = await prisma.stockMovement.findMany({ where: { at: { gte: since }, batch: { darkStoreId: storeId } }, orderBy: { id: "desc" }, take: 20000, include: { batch: { select: { lotCode: true, product: { select: { name: true } } } } } });
  return toCsv(["Time (IST)", "Product", "Lot", "Type", "kg", "Reason", "Order item"], rows.map((m) => [ist(m.at), m.batch.product.name, m.batch.lotCode, m.type, kg(m.grams), m.reason, m.orderItemId]));
}
