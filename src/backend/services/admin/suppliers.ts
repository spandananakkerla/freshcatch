import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { gstinProblem } from "@/shared/rules/gst";
import type { SupplierRow } from "@/shared/types/suppliers";

// Suppliers (D-201). A supplier belongs to the business, not to one store. The delivery figures come from the receipts, never typed in.

export async function listSuppliers(): Promise<SupplierRow[]> {
  const [suppliers, stats] = await Promise.all([
    prisma.supplier.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }),
    prisma.receipt.groupBy({ by: ["supplierId"], where: { supplierId: { not: null } }, _count: { _all: true }, _sum: { weighedG: true, rejectedG: true }, _avg: { tempC: true }, _max: { receivedAt: true } }),
  ]);
  const by = new Map(stats.map((s) => [s.supplierId, s]));
  return suppliers.map((s) => { const st = by.get(s.id); return { id: s.id, name: s.name, phone: s.phone, city: s.city, gstin: s.gstin, supplies: s.supplies, paymentTermsDays: s.paymentTermsDays, notes: s.notes, active: s.active, deliveries: st?._count._all ?? 0, weighedG: st?._sum.weighedG ?? 0, rejectedG: st?._sum.rejectedG ?? 0, avgTempC: st?._avg.tempC ?? null, lastAt: st?._max.receivedAt ?? null }; });
}

export interface SupplierInput { name: string; phone?: string; city?: string; gstin?: string; supplies?: string; paymentTermsDays: number; notes?: string; active: boolean }

function clean(i: SupplierInput) {
  const name = i.name.trim();
  if (name.length < 2 || name.length > 60) throw new AdminError("Give the supplier a name of 2 to 60 characters.");
  const gstin = (i.gstin ?? "").trim().toUpperCase();
  if (gstin && gstinProblem(gstin)) throw new AdminError(gstinProblem(gstin)!);
  if (!Number.isInteger(i.paymentTermsDays) || i.paymentTermsDays < 0 || i.paymentTermsDays > 120) throw new AdminError("Payment terms are 0 to 120 days.");
  const t = (v: string | undefined, max: number) => { const x = (v ?? "").trim(); return x ? x.slice(0, max) : null; };
  return { name, phone: t(i.phone, 20), city: t(i.city, 60), gstin: gstin || null, supplies: t(i.supplies, 120), paymentTermsDays: i.paymentTermsDays, notes: t(i.notes, 300), active: i.active };
}

export async function saveSupplier(actor: { email: string }, id: number | null, input: SupplierInput): Promise<number> {
  const data = clean(input);
  try {
    return await prisma.$transaction(async (tx) => {
      const before = id ? await tx.supplier.findUnique({ where: { id } }) : null;
      if (id && !before) throw new AdminError("That supplier was not found.", 404);
      const row = id ? await tx.supplier.update({ where: { id }, data }) : await tx.supplier.create({ data });
      await audit(tx, actor.email, "SUPPLIER_SAVE", "Supplier", row.id, before ? { name: before.name, active: before.active, paymentTermsDays: before.paymentTermsDays, gstin: before.gstin } : undefined, { name: row.name, active: row.active, paymentTermsDays: row.paymentTermsDays, gstin: row.gstin });
      return row.id;
    });
  } catch (e) {
    if (e instanceof AdminError) throw e;
    if ((e as { code?: string }).code === "P2002") throw new AdminError("A supplier with that name already exists.", 409);
    throw e;
  }
}
