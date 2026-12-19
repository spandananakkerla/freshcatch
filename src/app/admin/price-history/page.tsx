import type { Metadata } from "next";
import AdminPriceHistoryView from "@/frontend/views/admin/AdminPriceHistoryView";
import { requirePermission } from "@/backend/auth/admin";
import { prisma } from "@/backend/db/client";
import { getPriceHistory } from "@/backend/services/admin/procurement";

export const metadata: Metadata = { title: "Admin: price history", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPriceHistoryPage({ searchParams }: { searchParams: Promise<{ product?: string; days?: string }> }) {
  const { ctx } = await requirePermission("costs.view");
  if (!ctx.current) return null;
  const q = await searchParams;
  const days = [30, 90, 180].includes(Number(q.days)) ? Number(q.days) : 90;
  const products = await prisma.product.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const id = Number(q.product);
  const history = Number.isInteger(id) && id > 0 ? await getPriceHistory(ctx.stores.map((s) => s.id), id, days) : null;
  return <AdminPriceHistoryView products={products} history={history} days={days} selected={Number.isInteger(id) ? id : null} />;
}
