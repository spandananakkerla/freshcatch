import type { Metadata } from "next";
import AdminReorderView from "@/frontend/views/admin/AdminReorderView";
import { requirePermission } from "@/backend/auth/admin";
import { prisma } from "@/backend/db/client";
import { getReorder } from "@/backend/services/admin/procurement";
import { can } from "@/shared/rules/permissions";

export const metadata: Metadata = { title: "Admin: reorder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminReorderPage() {
  const { ctx } = await requirePermission("purchasing.manage");
  if (!ctx.current) return null;
  const [rows, suppliers] = await Promise.all([getReorder(ctx.current.id), prisma.supplier.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } })]);
  const showCost = can(ctx.permissions, "costs.view");
  return <AdminReorderView rows={rows.map((r) => (showCost ? r : { ...r, lastCostPerKgPaise: null }))} suppliers={suppliers} storeName={ctx.current.name} />;
}
