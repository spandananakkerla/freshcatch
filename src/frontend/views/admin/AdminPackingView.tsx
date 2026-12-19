import PackingCard from "@/frontend/components/admin/PackingCard";
import type { PackingOrder } from "@/shared/types/packing";

export default function AdminPackingView({ orders, storeName }: { orders: PackingOrder[]; storeName: string }) {
  const groups = new Map<string, PackingOrder[]>();
  for (const o of orders) groups.set(o.slotLabel, [...(groups.get(o.slotLabel) ?? []), o]);
  const waiting = orders.filter((o) => o.status === "CONFIRMED").length, packing = orders.filter((o) => o.status === "PACKING").length, packed = orders.filter((o) => o.status === "PACKED").length;
  return (
    <>
      <div className="ttl"><h1>Packing</h1><p>{storeName} · today's orders to cut and pack, by delivery slot. Weigh every item as it goes in the bag. The price is fixed at checkout: packing more than ordered is never charged, and packing more than 2% under gives a credit for the shortfall.</p></div>
      <div className="kpis" role="group" aria-label="Packing progress">
        <div className="card kpi"><small>Waiting to pack</small><b>{waiting}</b></div>
        <div className="card kpi"><small>Packing now</small><b>{packing}</b></div>
        <div className="card kpi"><small>Packed, ready for the rider</small><b>{packed}</b></div>
      </div>
      {orders.length === 0 ? <p className="card" style={{ padding: 18, marginTop: 12 }}>Nothing to pack right now. Orders appear here once they are Confirmed.</p> : [...groups.entries()].map(([label, list]) => (
        <section key={label} aria-labelledby={`slot-${label}`} style={{ marginTop: 16 }}>
          <h2 id={`slot-${label}`} style={{ fontSize: 18, margin: "0 0 8px" }}>{label}</h2>
          {list.map((o) => <PackingCard key={`${o.id}-${o.status}-${o.items.map((i) => i.packedNetG).join(",")}`} o={o} />)}
        </section>
      ))}
    </>
  );
}
