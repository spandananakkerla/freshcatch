import { TeamAdd, TeamMemberEditor } from "@/frontend/components/admin/TeamEditor";
import type { AdminTeamData } from "@/shared/types/admin";

export default function AdminTeamView({ data, meId }: { data: AdminTeamData; meId: number }) {
  return (
    <>
      <div className="ttl"><h1>Team and roles</h1><p>Who can sign in to this portal, at which level and for which stores. Only head admins see this page. Every change is written to the Activity log.</p></div>
      <details className="card pad" style={{ marginBottom: 14 }}>
        <summary><b>What can each level do?</b></summary>
        <table className="t" style={{ marginTop: 10 }}>
          <caption className="visually-hidden">What head admins and store admins can do</caption>
          <thead><tr><th scope="col">Area</th><th scope="col">Head admin</th><th scope="col">Store admin</th></tr></thead>
          <tbody>
            <tr><th scope="row">Stock, slots and orders</th><td>Their assigned stores</td><td>Their assigned stores</td></tr>
            <tr><th scope="row">Customers and support tickets</th><td>All</td><td>Only those of their stores</td></tr>
            <tr><th scope="row">Products, prices, categories</th><td>Yes</td><td>No</td></tr>
            <tr><th scope="row">Slots and settings, Jinn traces, Activity log</th><td>Yes</td><td>No</td></tr>
            <tr><th scope="row">This page</th><td>Yes</td><td>No</td></tr>
          </tbody>
        </table>
      </details>
      <TeamAdd stores={data.stores} />
      <h2 style={{ fontSize: 18, margin: "0 0 10px" }}>Admins ({data.members.length})</h2>
      {data.members.map((m) => <TeamMemberEditor key={`${m.id}-${m.level}-${m.storeIds.join(",")}`} m={m} stores={data.stores} isMe={m.id === meId} />)}
    </>
  );
}
