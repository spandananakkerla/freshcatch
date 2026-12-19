import Link from "next/link";
import ReviewActions from "@/frontend/components/admin/ReviewActions";
import ShowMore from "@/frontend/components/ui/ShowMore";
import type { AdminReviewRow } from "@/shared/types/admin-reviews";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(d);

export default function AdminReviewsView({ rows, total, hiddenCount, filter, limit, canModerate }: { rows: AdminReviewRow[]; total: number; hiddenCount: number; filter: "all" | "hidden"; limit: number; canModerate: boolean }) {
  const href = (f: string, n = 0) => `/admin/reviews?${new URLSearchParams({ ...(f === "hidden" ? { show: "hidden" } : {}), ...(n ? { limit: String(n) } : {}) })}`;
  return (
    <>
      <div className="ttl"><h1>Reviews</h1><p>Every customer review. A hidden review is not shown in the shop, is not counted in the rating and is not used for the "Customers say" summary. Hiding always needs a reason, and every change is in the Activity log.</p></div>
      <ul className="chips" aria-label="Filter" style={{ display: "flex", gap: 8, listStyle: "none", padding: 0, margin: "0 0 14px" }}>
        <li><Link href={href("all")} className={filter === "all" ? "chip on" : "chip"} aria-current={filter === "all" ? "true" : undefined}>All</Link></li>
        <li><Link href={href("hidden")} className={filter === "hidden" ? "chip on" : "chip"} aria-current={filter === "hidden" ? "true" : undefined}>Hidden ({hiddenCount})</Link></li>
      </ul>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>{filter === "hidden" ? "No review is hidden." : "There are no reviews yet."}</p> : (
        <div className="stack">
          {rows.map((r) => (
            <article key={r.id} className="card pad" style={{ opacity: r.hidden ? 0.85 : 1 }} aria-label={`Review of ${r.productName} by ${r.reviewer}`}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <p><b><Link href={`/products/${r.productSlug}`}>{r.productName}</Link></b> <span aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <span className="muted">· {r.reviewer} · {when(r.createdAt)}{r.verified ? " · verified purchase" : ""}</span></p>
                {r.hidden && <span className="tag-warn">Hidden</span>}
              </div>
              <p style={{ margin: "6px 0 10px" }}>{r.text ? r.text : <span className="muted">No written review.</span>}</p>
              {r.hidden && <p className="muted" style={{ margin: "0 0 8px" }}>Hidden by {r.hiddenBy} on {r.hiddenAt ? when(r.hiddenAt) : ""}: {r.hiddenReason}</p>}
              {canModerate && <ReviewActions id={r.id} hidden={r.hidden} />}
            </article>
          ))}
        </div>
      )}
      <ShowMore shown={limit} total={total} href={(n) => href(filter, n)} noun="reviews" step={25} />
    </>
  );
}
