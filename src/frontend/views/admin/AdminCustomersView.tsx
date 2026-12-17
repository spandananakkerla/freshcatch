import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees } from "@/shared/format";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import type { AdminCustomerRow } from "@/shared/types/admin";

const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", year: "numeric" }).format(d);

export default function AdminCustomersView({ customers, total, q }: { customers: AdminCustomerRow[]; total: number; q: string }) {
  const href = (limit?: number) => `/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), ...(limit ? { limit: String(limit) } : {}) }).toString()}`;
  return (
    <>
      <div className="ttl"><h1>Customers</h1><p>Everyone who has signed up, newest first. Open a customer to see their orders and tickets.</p></div>
      <form method="get" action="/admin/customers" role="search" className="tools" style={{ marginBottom: 14 }}>
        <label className="visually-hidden" htmlFor="cq">Search customers by name, email or phone</label>
        <input id="cq" name="q" defaultValue={q} placeholder="Search name, email or phone" maxLength={60} style={{ maxWidth: 320 }} />
        <button className="btn out sm2" type="submit">Search</button>
        {q && <Link href="/admin/customers" className="lk">Clear</Link>}
      </form>
      {customers.length === 0 ? <p className="card pad muted">No customers match.</p> : (
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="t">
            <caption className="visually-hidden">Customers</caption>
            <thead><tr><th scope="col">Customer</th><th scope="col">Phone</th><th scope="col">Joined</th><th scope="col">Orders</th><th scope="col">Spent</th><th scope="col">Last order</th><th scope="col">Open tickets</th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15 }}><Link href={`/admin/customers/${c.id}`} className="lk">{c.name}</Link><br /><span className="muted" style={{ fontWeight: 400 }}>{c.email}</span></th>
                  <td>{c.phone ?? "–"}</td>
                  <td>{day(c.joined)}</td>
                  <td>{c.orders}</td>
                  <td>{formatRupees(c.spentPaise)}</td>
                  <td>{c.lastOrderAt ? day(c.lastOrderAt) : "–"}</td>
                  <td>{c.openTickets > 0 ? <span className="tag-warn">{c.openTickets}</span> : 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ShowMore shown={customers.length} total={total} noun="customers" step={25} href={(n) => href(n)} />
    </>
  );
}
