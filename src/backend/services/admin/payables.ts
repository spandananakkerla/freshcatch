import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { dueDate, invoiceMatch, invoiceProblem, invoiceState, receivedValuePaise } from "@/shared/rules/purchasing";
import { istToday } from "@/shared/rules/time";
import type { InvoiceRow, PayablesSummary } from "@/shared/types/purchasing";

// What the shop owes its suppliers (D-203). A supplier's invoice is recorded, matched to what was received on its purchase order, and later marked
// paid. This is a record only: no money moves.

export async function listInvoices(storeId: number, filter: "all" | "open", limit: number): Promise<{ rows: InvoiceRow[]; total: number; summary: PayablesSummary }> {
  const today = istToday();
  const where = { darkStoreId: storeId, ...(filter === "open" ? { paidOn: null } : {}) };
  const [total, rows, all] = await Promise.all([
    prisma.supplierInvoice.count({ where }),
    prisma.supplierInvoice.findMany({ where, orderBy: [{ paidOn: { sort: "asc", nulls: "first" } }, { dueOn: "asc" }], take: limit, include: { supplier: { select: { name: true } }, purchaseOrder: { include: { lines: true } } } }),
    prisma.supplierInvoice.findMany({ where: { darkStoreId: storeId }, select: { amountPaise: true, gstPaise: true, dueOn: true, paidOn: true } }),
  ]);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const s: PayablesSummary = { owedPaise: 0, owedCount: 0, overduePaise: 0, overdueCount: 0, dueSoonPaise: 0, dueSoonCount: 0, paidThisMonthPaise: 0, inputGstPaise: 0 };
  for (const i of all) {
    const st = invoiceState(i.dueOn, i.paidOn, today);
    if (st !== "PAID") { s.owedPaise += i.amountPaise; s.owedCount++; }
    if (st === "OVERDUE") { s.overduePaise += i.amountPaise; s.overdueCount++; }
    if (st === "DUE_SOON") { s.dueSoonPaise += i.amountPaise; s.dueSoonCount++; }
    if (i.paidOn && i.paidOn >= monthStart) s.paidThisMonthPaise += i.amountPaise;
    if (i.dueOn >= monthStart || !i.paidOn) s.inputGstPaise += i.gstPaise;
  }
  return { total, summary: s, rows: rows.map((i) => {
    const expected = i.purchaseOrder ? receivedValuePaise(i.purchaseOrder.lines) : null;
    const m = expected !== null && expected > 0 ? invoiceMatch(i.amountPaise, expected) : null;
    return { id: i.id, supplier: i.supplier.name, supplierId: i.supplierId, number: i.number, invoiceDate: i.invoiceDate, dueOn: i.dueOn, amountPaise: i.amountPaise, gstPaise: i.gstPaise, paidOn: i.paidOn, paidRef: i.paidRef, state: invoiceState(i.dueOn, i.paidOn, today), poId: i.purchaseOrderId, expectedPaise: expected, differencePaise: m?.differencePaise ?? null, flagged: m?.flagged ?? false };
  }) };
}

export async function addInvoice(storeId: number, actor: { id: number; email: string }, i: { supplierId: number; number: string; invoiceDate: string; amountPaise: number; gstPaise: number; purchaseOrderId?: number | null; note?: string }): Promise<number> {
  const problem = invoiceProblem(i);
  if (problem) throw new AdminError(problem);
  const supplier = await prisma.supplier.findUnique({ where: { id: i.supplierId }, select: { id: true, name: true, paymentTermsDays: true } });
  if (!supplier) throw new AdminError("Choose a supplier.", 404);
  const date = new Date(`${i.invoiceDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date > new Date(istToday().getTime() + 86_400_000)) throw new AdminError("The invoice date is not valid.");
  if (i.purchaseOrderId) { const po = await prisma.purchaseOrder.findFirst({ where: { id: i.purchaseOrderId, darkStoreId: storeId, supplierId: supplier.id } }); if (!po) throw new AdminError("That purchase order is not this supplier's, or not in this store.", 404); }
  try {
    return await prisma.$transaction(async (tx) => {
      const inv = await tx.supplierInvoice.create({ data: { supplierId: supplier.id, darkStoreId: storeId, purchaseOrderId: i.purchaseOrderId ?? null, number: i.number.trim(), invoiceDate: date, dueOn: dueDate(date, supplier.paymentTermsDays), amountPaise: i.amountPaise, gstPaise: i.gstPaise, note: i.note?.trim().slice(0, 300) || null, createdById: actor.id } });
      await audit(tx, actor.email, "INVOICE_ADD", "SupplierInvoice", inv.id, undefined, { supplier: supplier.name, number: inv.number, amountPaise: inv.amountPaise, dueOn: inv.dueOn.toISOString().slice(0, 10) });
      return inv.id;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new AdminError("That supplier already has an invoice with this number.", 409);
    throw e;
  }
}

export async function markInvoicePaid(storeId: number, actor: { email: string }, id: number, paidOn: string, ref: string): Promise<void> {
  const date = new Date(`${paidOn}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date > new Date(istToday().getTime() + 86_400_000)) throw new AdminError("The payment date is not valid.");
  await prisma.$transaction(async (tx) => {
    const inv = await tx.supplierInvoice.findFirst({ where: { id, darkStoreId: storeId } });
    if (!inv) throw new AdminError("That invoice was not found.", 404);
    if (inv.paidOn) throw new AdminError("This invoice is already marked paid.", 409);
    await tx.supplierInvoice.update({ where: { id }, data: { paidOn: date, paidRef: ref.trim().slice(0, 60) || null } });
    await audit(tx, actor.email, "INVOICE_PAID", "SupplierInvoice", id, { paid: false }, { paid: true, paidOn: paidOn, ref: ref.trim().slice(0, 60) || null });
  });
}
