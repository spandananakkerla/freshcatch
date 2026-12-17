"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatRupees, formatWeight } from "@/shared/format";
import { PACK_SIZES_G, linePricePaise } from "@/shared/rules/weights";
import type { CookingPlan } from "@/shared/types/cooking";

// "What are you cooking tonight?" (D-169): a dish in, a basket out. The page only shows the plan; the cart API checks and prices everything again.
export default function CookingBox({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();
  const [dish, setDish] = useState("");
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<CookingPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cutId, setCutId] = useState<number | null>(null);
  const [netG, setNetG] = useState<number>(500);
  const [added, setAdded] = useState(false);
  const [, start] = useTransition();

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (dish.trim().length < 3 || busy) return;
    setBusy(true); setError(null); setPlan(null); setAdded(false);
    try {
      const res = await fetch("/api/cooking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dish }) });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Something went wrong. Please try again."); return; }
      const p = data as CookingPlan;
      setPlan(p);
      if (p.kind === "plan" && p.suggestion) { setCutId(p.suggestion.cutId); setNetG(p.suggestion.netG); }
    } catch {
      setError("I could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    if (plan?.kind !== "plan" || cutId === null) return;
    if (!loggedIn) { router.push("/login?next=%2F"); return; }
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productCutId: cutId, netG, qty: 1, cleaning: false }) });
      if (res.status === 401) { router.push("/login?next=%2F"); return; }
      if (!res.ok) { const d = await res.json().catch(() => ({})); setError(d.error ?? "That could not be added."); return; }
      setAdded(true);
      start(() => router.refresh());
    } finally {
      setBusy(false);
    }
  }

  const cut = plan?.kind === "plan" ? plan.cuts.find((c) => c.id === cutId) : undefined;
  return (
    <section className="card pad" aria-labelledby="cook-h" style={{ marginBottom: 22 }}>
      <h2 id="cook-h">What are you cooking tonight?</h2>
      <p className="muted" style={{ marginTop: 4 }}>Type a dish. I will show the recipe and a basket from today&apos;s fresh stock, ready to add to your cart.</p>
      <form onSubmit={ask} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
        <label className="visually-hidden" htmlFor="cook-q">Dish you want to cook</label>
        <input id="cook-q" value={dish} onChange={(e) => setDish(e.target.value)} placeholder="For example chicken biryani, fish curry, prawn masala" maxLength={80} style={{ flex: "1 1 260px" }} />
        <button className="btn cta" type="submit" disabled={busy || dish.trim().length < 3}>{busy && !plan ? "Finding the recipe…" : "Show me the recipe"}</button>
      </form>
      <div aria-live="polite">
        {error && <p className="status error" style={{ marginTop: 10 }}>{error}</p>}
        {plan?.kind === "unknown" && <p className="muted" style={{ marginTop: 10 }}>I do not have that dish yet. Try a dish made with our chicken, mutton, fish or prawns, such as chicken curry.</p>}
        {plan?.kind === "declined" && <p className="muted" style={{ marginTop: 10 }}>That one needs something FreshCatch does not sell. I can help with dishes made from our chicken, mutton, fish or prawns.</p>}
        {plan?.kind === "plan" && (
          <div className="grid2" style={{ marginTop: 14 }}>
            <div>
              <h3>{plan.dish.title} <span className="muted" style={{ fontWeight: 400 }}>· {plan.dish.minutes} min</span></h3>
              {plan.dish.fresh && <p className="muted" style={{ fontSize: 13 }}>AI-written recipe, saved for next time.</p>}
              <h4 style={{ marginTop: 8 }}>Ingredients</h4>
              <ul style={{ paddingLeft: 18 }}>{plan.dish.ingredients.map((i, k) => <li key={k}>{i}</li>)}</ul>
              <details style={{ marginTop: 8 }}><summary>Steps</summary><ol style={{ paddingLeft: 18, marginTop: 6 }}>{plan.dish.steps.map((s, k) => <li key={k}>{s}</li>)}</ol></details>
            </div>
            <div className="card pad" aria-labelledby="basket-h" style={{ alignSelf: "start" }}>
              <h3 id="basket-h">Your basket</h3>
              {plan.suggestion && cut ? (
                <>
                  <p style={{ marginTop: 6 }}><b>{plan.product.name}</b></p>
                  <label htmlFor="cook-cut" style={{ display: "block", marginTop: 8 }}>Cut</label>
                  <select id="cook-cut" value={cutId ?? ""} onChange={(e) => { const id = Number(e.target.value); setCutId(id); const c = plan.cuts.find((x) => x.id === id); if (c && netG > c.maxNetG) setNetG(Math.max(250, Math.floor(c.maxNetG / 250) * 250)); setAdded(false); }}>
                    {plan.cuts.map((c) => <option key={c.id} value={c.id} disabled={!c.available}>{c.label}{c.available ? ` · ${formatRupees(c.pricePerKgPaise)}/kg` : " · sold out"}</option>)}
                  </select>
                  <label htmlFor="cook-size" style={{ display: "block", marginTop: 8 }}>Weight</label>
                  <select id="cook-size" value={netG} onChange={(e) => { setNetG(Number(e.target.value)); setAdded(false); }}>
                    {PACK_SIZES_G.map((s) => <option key={s} value={s} disabled={s > cut.maxNetG}>{formatWeight(s)}{s > cut.maxNetG ? " · not enough left" : ""}</option>)}
                  </select>
                  <p style={{ marginTop: 10 }}>Price: <b>{formatRupees(linePricePaise(cut.pricePerKgPaise, netG))}</b></p>
                  <p className="muted" style={{ fontSize: 13 }}>The cart checks stock and price again when you add it.</p>
                  <button className="btn cta" type="button" onClick={add} disabled={busy || added} style={{ marginTop: 8 }}>{added ? "Added to cart" : loggedIn ? "Add to cart" : "Log in to add"}</button>
                  {added && <p style={{ marginTop: 8 }}><Link href="/cart" className="lk">View your cart ›</Link></p>}
                </>
              ) : (
                <>
                  <p style={{ marginTop: 6 }}><b>{plan.product.name}</b> is sold out in your store right now.</p>
                  {plan.alternatives.length > 0 && (
                    <>
                      <p className="muted" style={{ marginTop: 6 }}>You could cook it with:</p>
                      <ul style={{ paddingLeft: 18 }}>{plan.alternatives.map((a) => <li key={a.slug}><Link href={`/products/${a.slug}`} className="lk">{a.name}</Link> · from {formatRupees(a.fromPricePerKgPaise)}/kg</li>)}</ul>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
