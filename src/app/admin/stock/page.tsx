import type { Metadata } from "next";
import AdminStockView from "@/frontend/views/admin/AdminStockView";
import { requireAdminContext } from "@/backend/auth/admin";
import { TRACKING_MODE } from "@/backend/config";
import { getStockOverview } from "@/backend/services/admin/stock";

export const metadata: Metadata = { title: "Admin: daily stock", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminStockPage() {
  const { ctx } = await requireAdminContext();
  if (!ctx.current) return null;
  return <AdminStockView rows={await getStockOverview(ctx.current.id)} storeName={ctx.current.name} isDemo={TRACKING_MODE === "demo"} />;
}
