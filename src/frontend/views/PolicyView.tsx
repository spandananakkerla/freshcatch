import Link from "next/link";
import type { ReactNode } from "react";
import type { PolicyDoc } from "@/shared/content/policies";

// "{support}" in the text becomes a link to the support tickets page.
const withLinks = (text: string): ReactNode[] =>
  text.split("{support}").flatMap((part, i, all) => (i < all.length - 1 ? [part, <Link key={i} href="/support" className="lk">support ticket</Link>] : [part]));

export default function PolicyView({ doc }: { doc: PolicyDoc }) {
  return (
    <div className="in page prose">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">{doc.title}</span></nav>
      <div className="ttl"><h1>{doc.title}</h1><p>{doc.intro} {doc.updated}</p></div>
      {doc.sections.map((s) => (
        <section key={s.heading} className="sec">
          <h2>{s.heading}</h2>
          {s.bullets && <ul>{s.bullets.map((b) => <li key={b}>{withLinks(b)}</li>)}</ul>}
          {s.paragraphs?.map((p) => <p key={p}>{withLinks(p)}</p>)}
        </section>
      ))}
    </div>
  );
}
