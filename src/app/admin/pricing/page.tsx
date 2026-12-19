import type { Metadata } from "next";
import AdminPricingView from "@/frontend/views/admin/AdminPricingView";
import { requirePermission } from "@/backend/auth/admin";
import { getPricing } from "@/backend/services/admin/procurement";
import { can } from "@/shared/rules/permissions";

export const metadata: Metadata = { title: "Admin: pricing check", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const { ctx } = await requirePermission("costs.view");
  const { rows, target } = await getPricing(ctx.stores.map((s) => s.id));
  return <AdminPricingView rows={rows} target={target} canSetTarget={can(ctx.permissions, "settings.edit")} />;
}
