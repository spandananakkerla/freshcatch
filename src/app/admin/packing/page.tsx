import type { Metadata } from "next";
import AdminPackingView from "@/frontend/views/admin/AdminPackingView";
import { requirePermission } from "@/backend/auth/admin";
import { getPackingBoard } from "@/backend/services/admin/packing";

export const metadata: Metadata = { title: "Admin: packing", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPackingPage() {
  const { ctx } = await requirePermission("orders.update");
  if (!ctx.current) return null;
  return <AdminPackingView orders={await getPackingBoard(ctx.current.id)} storeName={ctx.current.name} />;
}
