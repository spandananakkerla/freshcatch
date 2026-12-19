import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { poStatus, purchaseOrderProblem, receivedValuePaise, type PoLineInput, type PoStatus } from "@/shared/rules/purchasing";
import type { OpenPoLine, PoRow } from "@/shared/types/purchasing";

// Purchase orders (D-203): what was ordered from a supplier at which agreed price, and how much of it has arrived. The agreed price is only
// returned to people who may see costs.

export async function listPurchaseOrders(storeId: number, limit: number, showCost: boolean): Promise<{ rows: PoRow[]; total: number }> {
  const [total, orders] = await Promise.all([prisma.purchaseOrder.count({ where: { darkStoreId: storeId } }), prisma.purchaseOrder.findMany({ where: { darkStoreId: storeId }, orderBy: { id: "desc" }, take: limit, include: { supplier: { select: { name: true } }, lines: { orderBy: { id: "asc" } }, invoices: { select: { id: true, number: true, amountPaise: true } } } })]);
  const names = new Map((await prisma.product.findMany({ where: { id: { in: orders.flatMap((o) => o.lines.map((l) => l.productId)) } }, select: { id: true, name: true } })).map((p) => [p.id, p.name]));
  return { total, rows: orders.map((o) => ({
    id: o.id, supplier: o.supplier.name, supplierId: o.supplierId, status: o.status, expectedOn: o.expectedOn, note: o.note, createdAt: o.createdAt,
    lines: o.lines.map((l) => ({ id: l.id, productId: l.productId, product: names.get(l.productId) ?? "Product", orderedG: l.orderedG, receivedG: l.receivedG, agreedCostPerKgPaise: showCost ? l.agreedCostPerKgPaise : null })),
    receivedValuePaise: showCost ? receivedValuePaise(o.lines) : null, invoices: o.invoices,
  })) };
}

export async function createPurchaseOrder(storeId: number, actor: { id: number; email: string }, i: { supplierId: number; expectedOn?: string; note?: string; lines: PoLineInput[] }): Promise<number> {
  const problem = purchaseOrderProblem(i.lines);
  if (problem) throw new AdminError(problem);
  const supplier = await prisma.supplier.findFirst({ where: { id: i.supplierId, active: true }, select: { id: true, name: true } });
  if (!supplier) throw new AdminError("Choose a supplier that is switched on.", 404);
  const products = await prisma.product.findMany({ where: { id: { in: i.lines.map((l) => l.productId) }, active: true }, select: { id: true } });
  if (products.length !== i.lines.length) throw new AdminError("One of the products is not available.");
  const expectedOn = i.expectedOn ? new Date(`${i.expectedOn}T00:00:00Z`) : null;
  if (expectedOn && Number.isNaN(expectedOn.getTime())) throw new AdminError("The expected date is not valid.");
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.create({ data: { darkStoreId: storeId, supplierId: supplier.id, expectedOn, note: i.note?.trim().slice(0, 300) || null, createdById: actor.id, lines: { create: i.lines.map((l) => ({ productId: l.productId, orderedG: l.orderedG, agreedCostPerKgPaise: l.agreedCostPerKgPaise })) } } });
    await audit(tx, actor.email, "PO_CREATE", "PurchaseOrder", po.id, undefined, { supplier: supplier.name, lines: i.lines.length, totalKg: i.lines.reduce((s, l) => s + l.orderedG, 0) / 1000 });
    return po.id;
  });
}

/** Cancel an order nothing has arrived for, or close one that will not be filled in full (a short delivery that is accepted as final). */
export async function changePurchaseOrder(storeId: number, actor: { email: string }, id: number, action: "cancel" | "close"): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findFirst({ where: { id, darkStoreId: storeId }, include: { lines: true } });
    if (!po) throw new AdminError("That purchase order was not found.", 404);
    if (po.status === "CANCELLED" || po.status === "RECEIVED") throw new AdminError(`This order is already ${po.status === "RECEIVED" ? "received" : "cancelled"}.`, 409);
    const any = po.lines.some((l) => l.receivedG > 0);
    if (action === "cancel" && any) throw new AdminError("Goods have already arrived against this order, so it cannot be cancelled. Close it instead.", 409);
    if (action === "close" && !any) throw new AdminError("Nothing has arrived yet. Cancel the order instead.", 409);
    await tx.purchaseOrder.update({ where: { id }, data: { status: action === "cancel" ? "CANCELLED" : "RECEIVED" } });
    await audit(tx, actor.email, action === "cancel" ? "PO_CANCEL" : "PO_CLOSE", "PurchaseOrder", id, { status: po.status }, { status: action === "cancel" ? "CANCELLED" : "RECEIVED" });
  });
}

/** The lines still waiting for stock, for the Receiving form (no price: it is only used on the server). */
export async function openPoLines(storeId: number): Promise<OpenPoLine[]> {
  const pos = await prisma.purchaseOrder.findMany({ where: { darkStoreId: storeId, status: { in: ["ORDERED", "PART_RECEIVED"] } }, orderBy: { id: "desc" }, take: 30, include: { supplier: { select: { name: true } }, lines: true } });
  const names = new Map((await prisma.product.findMany({ where: { id: { in: pos.flatMap((o) => o.lines.map((l) => l.productId)) } }, select: { id: true, name: true } })).map((p) => [p.id, p.name]));
  return pos.flatMap((o) => o.lines.filter((l) => l.receivedG < l.orderedG).map((l) => ({ lineId: l.id, poId: o.id, supplierId: o.supplierId, supplier: o.supplier.name, productId: l.productId, product: names.get(l.productId) ?? "Product", remainingG: l.orderedG - l.receivedG })));
}

/** Called from Receiving, inside its database step: adds the accepted grams to the order line and moves the order's status on. */
export async function applyReceiptToPo(tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0], lineId: number, acceptedG: number): Promise<void> {
  const line = await tx.purchaseOrderLine.update({ where: { id: lineId }, data: { receivedG: { increment: acceptedG } } });
  const po = await tx.purchaseOrder.findUniqueOrThrow({ where: { id: line.purchaseOrderId }, include: { lines: true } });
  const next = poStatus(po.status as PoStatus, po.lines);
  if (next !== po.status) await tx.purchaseOrder.update({ where: { id: po.id }, data: { status: next } });
}
