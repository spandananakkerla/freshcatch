import Link from "next/link";
import MyReview from "@/frontend/components/product/MyReview";
import Stars from "@/frontend/components/ui/Stars";
import type { ProductReviews as Data } from "@/shared/types/reviews";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(d);

/** Ratings, the "Customers say" summary, the reviews, and the form for customers who have received the product. */
export default function ProductReviews({ slug, data }: { slug: string; data: Data }) {
  const { ratings, reviews, customersSay, eligibility, mine } = data;
  return (
    <section className="sec" aria-labelledby="rev-h">
      <h2 id="rev-h">Ratings and reviews</h2>
      {ratings.count === 0 ? (
        <p className="muted">No reviews yet. Be the first to review this once it has been delivered to you.</p>
      ) : (
        <div className="card pad" style={{ display: "grid", gap: 14 }}>
          <div className="revhead">
            <div><b className="revavg">{ratings.average.toFixed(1)}</b> <span className="muted">out of 5</span></div>
            <div><Stars value={ratings.average} size={22} /> <span className="muted">{ratings.count} {ratings.count === 1 ? "review" : "reviews"}</span></div>
            <ul className="revdist" aria-label="Ratings breakdown">
              {[5, 4, 3, 2, 1].map((n) => (
                <li key={n}><span>{n} star</span><i aria-hidden="true"><s style={{ width: `${(ratings.distribution[n - 1] / ratings.count) * 100}%` }} /></i><span>{ratings.distribution[n - 1]}</span></li>
              ))}
            </ul>
          </div>
          {customersSay && (
            <div className="saybox">
              <h3 style={{ fontSize: 18, marginBottom: 6 }}>Customers say</h3>
              <p>{customersSay.summary}</p>
              <ul className="revtags" aria-label="Review themes">{customersSay.tags.map((t) => <li key={t}>{t}</li>)}</ul>
              <p className="hint" style={{ marginTop: 6 }}>{customersSay.aiGenerated ? "AI-generated from customer reviews" : "Summary from customer reviews"}</p>
            </div>
          )}
        </div>
      )}

      {reviews.length > 0 && (
        <ul className="revlist">
          {reviews.map((r) => (
            <li key={r.id} className="rev">
              <p><Stars value={r.rating} /> <b>{r.name}</b>{r.mine && <span className="vp"> Your review</span>}{r.verified && <span className="vp">Verified purchase</span>} <span className="muted" style={{ marginLeft: 6 }}>{when(r.createdAt)}</span></p>
              {r.text && <p style={{ marginTop: 4, whiteSpace: "pre-line" }}>{r.text}</p>}
            </li>
          ))}
        </ul>
      )}

      <div style={{ marginTop: 16 }}>
        {eligibility === "CAN_REVIEW" && <MyReview slug={slug} existing={mine} />}
        {eligibility === "LOGGED_OUT" && <p className="muted"><Link href={`/login?next=${encodeURIComponent(`/products/${slug}`)}`} className="lk">Log in</Link> to review a product you have received.</p>}
        {eligibility === "NOT_BOUGHT" && <p className="muted">You can review this product once an order containing it has been delivered to you.</p>}
      </div>
    </section>
  );
}
