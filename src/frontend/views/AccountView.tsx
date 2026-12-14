import Link from "next/link";
import type { SavedAddress } from "@/shared/types/orders";
import type { AccountProfile } from "@/shared/types/support";

const month = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", month: "long", year: "numeric" }).format(d);

export default function AccountView({ profile, addresses }: { profile: AccountProfile; addresses: SavedAddress[] }) {
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">Account</span></nav>
      <div className="ttl"><h1>Your account</h1></div>
      <div className="grid2" style={{ marginTop: 18 }}>
        <section className="card pad" aria-labelledby="pf-h">
          <h2 id="pf-h" style={{ fontSize: 22, marginBottom: 10 }}>Details</h2>
          <dl className="sumlist">
            <div><dt>Name</dt><dd>{profile.name}</dd></div>
            <div><dt>Email</dt><dd>{profile.email}</dd></div>
            <div><dt>Phone</dt><dd>{profile.phone ?? "Not added"}</dd></div>
            <div><dt>Member since</dt><dd>{month(profile.memberSince)}</dd></div>
            <div><dt>Orders placed</dt><dd>{profile.orderCount}</dd></div>
          </dl>
          <p className="hint" style={{ marginTop: 12 }}>Editing your details will come later.</p>
        </section>
        <aside style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <section className="card pad" aria-labelledby="ad-h">
            <h2 id="ad-h" style={{ fontSize: 22, marginBottom: 10 }}>Saved addresses</h2>
            {addresses.length === 0 ? <p className="muted">None yet. An address is saved when you place an order.</p> : (
              <ul style={{ display: "grid", gap: 10 }}>
                {addresses.map((a) => (
                  <li key={a.id}><b>{a.label}{a.isDefault ? " (default)" : ""}</b><br /><span className="muted">{[a.line1, a.area, a.city, a.pincode].filter(Boolean).join(", ")}</span></li>
                ))}
              </ul>
            )}
          </section>
          <section className="card pad">
            <p><Link href="/orders" className="lk">Your orders ›</Link></p>
            <p style={{ marginTop: 8 }}><Link href="/support" className="lk">Support tickets ›</Link></p>
          </section>
        </aside>
      </div>
    </div>
  );
}
