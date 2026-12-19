import RoleManager from "@/frontend/components/admin/RoleManager";
import { TeamAdd, TeamMemberEditor } from "@/frontend/components/admin/TeamEditor";
import type { AdminTeamData } from "@/shared/types/admin";

export default function AdminTeamView({ data, meId, meIsOwner }: { data: AdminTeamData; meId: number; meIsOwner: boolean }) {
  return (
    <>
      <div className="ttl"><h1>Team and roles</h1><p>Who can sign in to this portal, which role they hold and for which stores, and what each role allows. Every change is written to the Activity log.</p></div>
      <TeamAdd stores={data.stores} roles={data.roles} />
      <h2 style={{ fontSize: 18, margin: "0 0 10px" }}>Admins ({data.members.length})</h2>
      {data.members.map((m) => <TeamMemberEditor key={`${m.id}-${m.role}-${m.storeIds.join(",")}`} m={m} stores={data.stores} roles={data.roles} isMe={m.id === meId} />)}
      <RoleManager roles={data.roles} meIsOwner={meIsOwner} />
    </>
  );
}
