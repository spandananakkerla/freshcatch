"use client";

import { useState } from "react";
import ReviewForm from "@/frontend/components/product/ReviewForm";
import Stars from "@/frontend/components/ui/Stars";

/**
 * A customer's own review (D-111). Once it is saved it is shown as a card with an Edit button; the form opens again only
 * when they choose to edit. One review per customer per product, so a second submit replaces the first on purpose.
 */
export default function MyReview({ slug, existing }: { slug: string; existing: { rating: number; text: string } | null }) {
  const [saved, setSaved] = useState<{ rating: number; text: string } | null>(null); // what was just saved, before the page data arrives
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const current = saved ?? existing;

  if (!current || editing) {
    return (
      <ReviewForm
        slug={slug}
        existing={current}
        onSaved={(r) => { setSaved(r); setEditing(false); setNote(current ? "Your review is updated. Thank you." : "Thank you for your review."); }}
        onCancel={current ? () => setEditing(false) : undefined}
      />
    );
  }
  return (
    <section className="card pad" aria-labelledby="myrev-h" style={{ display: "grid", gap: 8 }}>
      <h3 id="myrev-h" style={{ fontSize: 20 }}>Your review</h3>
      <div role="status" aria-live="polite">{note && <p className="okbox" style={{ margin: 0 }}>{note}</p>}</div>
      <p><Stars value={current.rating} size={22} /></p>
      {current.text ? <p style={{ whiteSpace: "pre-line" }}>{current.text}</p> : <p className="muted">You rated this product without writing a review.</p>}
      <div><button type="button" className="btn out" onClick={() => { setNote(null); setEditing(true); }}>Edit review</button></div>
    </section>
  );
}
