import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { applyReceiptToPo, openPoLines } from "@/backend/services/admin/purchasing";
import { receiveStock } from "@/backend/services/admin/stock";
import { receivingProblem, type Quality } from "@/shared/rules/receiving";
import type { ReceiptRow, ReceivingOptions } from "@/shared/types/suppliers";

// Goods arriving, with a quality check (D-201). Every delivery leaves a receipt, including a rejected one. The accepted part becomes a stock
// lot in the same database step, so the receipt and the lot cannot disagree.

export interface ReceiptInput { supplierId: number | null; productId: number; weighedG: number; rejectedG: number; tempC: number; quality: Quality; rejectReason: string; note: string; costPerKgPaise?: number; origin?: string; landedTime?: string; purchaseOrderLineId?: number | null }

export async function receivingOptions(storeId: number): Promise<ReceivingOptions> {
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.product.findMany({ where: { active: true }, orderBy: [{ category: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  return { suppliers, products, openLines: await openPoLines(storeId) };
}

export async function recordReceipt(storeId: number, actor: { id: number; email: string }, i: ReceiptInput): Promise<{ receiptId: number; batchId: number | null; acceptedG: number }> {
  const problem = receivingProblem({ weighedG: i.weighedG, rejectedG: i.rejectedG, tempC: i.tempC, quality: i.quality, rejectReason: i.rejectReason, note: i.note });
  if (problem) throw new AdminError(problem);
  // Received against a purchase order: the order's supplier and product apply, and its agreed price is the cost unless one is typed (D-203).
  const line = i.purchaseOrderLineId ? await prisma.purchaseOrderLine.findFirst({ where: { id: i.purchaseOrderLineId, purchaseOrder: { darkStoreId: storeId, status: { in: ["ORDERED", "PART_RECEIVED"] } } }, include: { purchaseOrder: { select: { supplierId: true } } } }) : null;
  if (i.purchaseOrderLineId && !line) throw new AdminError("That purchase order line is not open in this store.", 404);
  if (line && line.productId !== i.productId) throw new AdminError("The product does not match the purchase order line.");
  if (line && i.supplierId && i.supplierId !== line.purchaseOrder.supplierId) throw new AdminError("The supplier does not match the purchase order.");
  if (line) { i.supplierId = line.purchaseOrder.supplierId; if (i.costPerKgPaise === undefined) i.costPerKgPaise = line.agreedCostPerKgPaise; }
  const supplier = i.supplierId ? await prisma.supplier.findFirst({ where: { id: i.supplierId, active: true }, select: { id: true, name: true } }) : null;
  if (i.supplierId && !supplier) throw new AdminError("Choose a supplier that is switched on.", 404);
  const product = await prisma.product.findFirst({ where: { id: i.productId, active: true }, select: { id: true, name: true } });
  if (!product) throw new AdminError("Choose an active product.");
  const acceptedG = i.weighedG - i.rejectedG;
  const data = { darkStoreId: storeId, supplierId: supplier?.id ?? null, productId: product.id, weighedG: i.weighedG, acceptedG, rejectedG: i.rejectedG, costPerKgPaise: i.costPerKgPaise ?? null, tempC: i.tempC, quality: i.quality, rejectReason: i.rejectReason.trim() || null, note: i.note.trim() || null, byUserId: actor.id, purchaseOrderLineId: line?.id ?? null };
  const made = async (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0], batchId: number | null) => {
    const r = await tx.receipt.create({ data: { ...data, batchId } });
    if (line) await applyReceiptToPo(tx, line.id, acceptedG);
    await audit(tx, actor.email, "GOODS_RECEIVED", "Receipt", r.id, undefined, { product: product.name, supplier: supplier?.name ?? null, weighedKg: i.weighedG / 1000, acceptedKg: acceptedG / 1000, rejectedKg: i.rejectedG / 1000, tempC: i.tempC, quality: i.quality });
    return r.id;
  };
  if (acceptedG > 0) {
    let receiptId = 0;
    const { batchId } = await receiveStock(storeId, { productId: product.id, grams: acceptedG, origin: i.origin, supplier: supplier?.name, landedTime: i.landedTime, costPerKgPaise: i.costPerKgPaise }, actor, async (tx, batchId) => { receiptId = await made(tx, batchId); });
    return { receiptId, batchId, acceptedG };
  }
  const receiptId = await prisma.$transaction((tx) => made(tx, null)); // a fully rejected delivery: a receipt, no stock
  return { receiptId, batchId: null, acceptedG: 0 };
}

export async function listReceipts(storeIds: number[], limit: number, showCost: boolean): Promise<{ rows: ReceiptRow[]; total: number }> {
  const [total, rows] = await Promise.all([prisma.receipt.count({ where: { darkStoreId: { in: storeIds } } }), prisma.receipt.findMany({ where: { darkStoreId: { in: storeIds } }, orderBy: { id: "desc" }, take: limit, include: { supplier: { select: { name: true } } } })]);
  const [batches, products] = await Promise.all([prisma.batch.findMany({ where: { id: { in: rows.map((r) => r.batchId).filter((x): x is number => x !== null) } }, select: { id: true, lotCode: true } }), prisma.product.findMany({ where: { id: { in: rows.map((r) => r.productId) } }, select: { id: true, name: true } })]);
  return { total, rows: rows.map((r) => ({ id: r.id, at: r.receivedAt, supplier: r.supplier?.name ?? null, product: products.find((p) => p.id === r.productId)?.name ?? "Product", weighedG: r.weighedG, acceptedG: r.acceptedG, rejectedG: r.rejectedG, tempC: r.tempC, quality: r.quality, rejectReason: r.rejectReason, note: r.note, lotCode: batches.find((b) => b.id === r.batchId)?.lotCode ?? null, costPerKgPaise: showCost ? r.costPerKgPaise : null })) };
}
