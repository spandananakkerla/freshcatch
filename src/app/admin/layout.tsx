import AdminShell from "@/frontend/components/admin/AdminShell";
import { requireAdminContext } from "@/backend/auth/admin";

export const dynamic = "force-dynamic";

// Every admin page sits inside this layout, so the admin check and the store context are done once, here.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { ctx } = await requireAdminContext();
  return <AdminShell ctx={ctx}>{children}</AdminShell>;
}
