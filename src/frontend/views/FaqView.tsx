import Link from "next/link";
import type { FaqGroup } from "@/shared/types/faq";

/** Questions and answers, grouped. Each answer opens with the keyboard or a click; no script is needed. */
export default function FaqView({ groups }: { groups: FaqGroup[] }) {
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">Questions and answers</span></nav>
      <div className="ttl"><h1>Questions and answers</h1><p>Delivery, weights and cuts, freshness, payments, orders and your account.</p></div>
      {groups.length === 0 ? (
        <p className="muted" style={{ marginTop: 18 }}>The questions could not be loaded right now. Please try again in a moment.</p>
      ) : (
        <>
          <nav aria-label="Jump to a topic" style={{ marginTop: 16 }}>
            <ul style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {groups.map((g, i) => <li key={g.category}><a className="chip" href={`#faq-${i}`}>{g.category}</a></li>)}
            </ul>
          </nav>
          {groups.map((g, i) => (
            <section key={g.category} className="sec" aria-labelledby={`faq-${i}`}>
              <h2 id={`faq-${i}`}>{g.category}</h2>
              <div className="faqs">
                {g.items.map((q) => (
                  <details key={q.id} id={`faq-q-${q.id}`} className="card">
                    <summary>{q.question}</summary>
                    <p>{q.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      <p className="muted" style={{ marginTop: 28 }}>Something not covered here? <Link href="/support" className="lk">Open a support ticket</Link>, or look at <Link href="/orders" className="lk">your orders</Link>.</p>
    </div>
  );
}
