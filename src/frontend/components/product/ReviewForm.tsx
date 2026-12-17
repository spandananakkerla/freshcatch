"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";
import { REVIEW_TEXT_MAX, checkReview, type ReviewField } from "@/shared/rules/review";

/** Rating and review form for a customer who has received the product. Checked on the page before it is sent. */
export default function ReviewForm({ slug, existing, onSaved, onCancel }: { slug: string; existing: { rating: number; text: string } | null; onSaved?: (r: { rating: number; text: string }) => void; onCancel?: () => void }) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.text ?? "");
  const [problems, setProblems] = useState<Partial<Record<ReviewField, string>>>({});
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = sending || pending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const found = checkReview({ rating, text });
    if (Object.keys(found).length) {
      setProblems(found);
      requestAnimationFrame(() => document.getElementById(found.rating ? "rate-1" : "rtext")?.focus());
      return;
    }
    setProblems({});
    setMsg(null);
    setSending(true);
    startTransition(async () => {
      const res = await fetch(`/api/products/${slug}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, text }) }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      if (!res || !res.ok) setMsg({ text: data?.error ?? "We could not save your review. Please check your connection and try again.", error: true });
      else {
        setSending(false); onSaved?.({ rating, text: text.trim() }); router.refresh();
        // The "Customers say" summary is rebuilt right after the review is saved: the plain version at once, the AI-written one a few seconds
        // later. Look again a few times, so the new summary appears on its own without a manual reload (D-178).
        for (const ms of [3000, 6000, 10000, 15000]) setTimeout(() => router.refresh(), ms);
        return;
      }
      setSending(false);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="card pad" style={{ display: "grid", gap: 12 }} aria-label={existing ? "Edit your review" : "Write a review"} noValidate>
      <h3 style={{ fontSize: 20 }}>{existing ? "Your review" : "Write a review"}</h3>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="lbl" style={{ marginBottom: 6 }}>Your rating</legend>
        <div className="rategrp" role="group" aria-label="Choose 1 to 5 stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} id={`rate-${n}`} type="button" className={`ratebtn${n <= rating ? " on" : ""}`} aria-pressed={n === rating} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} onClick={() => { setRating(n); setProblems((p) => ({ ...p, rating: undefined })); }}>★</button>
          ))}
        </div>
        {problems.rating && <p className="status error" style={{ margin: "6px 0 0" }}>{problems.rating}</p>}
      </fieldset>
      <div className="field">
        <label htmlFor="rtext">Your review (optional)</label>
        <textarea id="rtext" rows={4} maxLength={REVIEW_TEXT_MAX} value={text} onChange={(e) => { setText(e.target.value); setProblems((p) => ({ ...p, text: undefined })); }} aria-invalid={problems.text ? true : undefined} aria-describedby="rtext-h" placeholder="How fresh was it? How was the cut?" />
        <span id="rtext-h" className={problems.text ? "field-error" : "hint"}>{problems.text ?? `${text.length}/${REVIEW_TEXT_MAX}`}</span>
      </div>
      <div role="status" aria-live="polite">{msg && <p className={`status${msg.error ? " error" : ""}`} style={{ margin: 0 }}>{msg.text}</p>}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="submit" className="btn" disabled={busy}>{busy ? <FishBusy label="Saving your review..." /> : existing ? "Update review" : "Submit review"}</button>
        {existing && onCancel && <button type="button" className="btn out" disabled={busy} onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
