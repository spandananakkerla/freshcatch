import type { Metadata } from "next";
import AdminTeamView from "@/frontend/views/admin/AdminTeamView";
import { requirePermission } from "@/backend/auth/admin";
import { getTeam } from "@/backend/services/admin/team";

export const metadata: Metadata = { title: "Admin: team and roles", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const { user, ctx } = await requirePermission("team.manage");
  return <AdminTeamView data={await getTeam()} meId={user.id} meIsOwner={ctx.isOwner} />;
}
