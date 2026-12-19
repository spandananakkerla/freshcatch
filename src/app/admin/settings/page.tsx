import type { Metadata } from "next";
import AdminSettingsView from "@/frontend/views/admin/AdminSettingsView";
import { requireHeadAdminContext } from "@/backend/auth/admin";
import { getSettings } from "@/backend/services/admin/settings";

export const metadata: Metadata = { title: "Admin: slots and settings", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { ctx } = await requireHeadAdminContext();
  if (!ctx.current) return null;
  return <AdminSettingsView settings={await getSettings(ctx.current.id)} />;
}
