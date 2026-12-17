"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatRupees, formatWeight } from "@/shared/format";
import { TAG_LABELS, type TagKey } from "@/shared/labels";
import { PACK_SIZES_G, linePricePaise } from "@/shared/rules/weights";

/** Dishes to offer when the typed dish is not something we can plan: the same kind of dish with our meats and fish (D-173). */
function suggestionsFor(typed: string): string[] {
  const kind = /\b(biryani|curry|fry|tikka|masala|kebab|korma|pulao|roast|gravy|soup)\b/i.exec(typed)?.[1]?.toLowerCase();
  if (kind === "biryani" || kind === "pulao") return [`chicken ${kind}`, `mutton ${kind}`, `prawn ${kind}`];
  if (kind) return [`chicken ${kind}`, `mutton ${kind}`, `fish ${kind}`];
  return ["chicken curry", "mutton biryani", "fish fry", "prawn masala"];
}

const OCCASIONS: TagKey[] = ["BIRYANI", "CURRY", "GRILL_BBQ", "HIGH_PROTEIN_KETO"];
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
  const [asked, setAsked] = useState("");
  const [, start] = useTransition();

  function ask(e: React.FormEvent) {
    e.preventDefault();
    void run(dish);
  }

  async function run(text: string) {
    if (text.trim().length < 3 || busy) return;
    setDish(text); setAsked(text);
    setBusy(true); setError(null); setPlan(null); setAdded(false);
    try {
      const res = await fetch("/api/cooking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dish: text }) });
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
    <section className="cook" aria-labelledby="cook-h" style={{ margin: "30px 0" }}>
      <h2 id="cook-h">What are we cooking today?</h2>
      <form onSubmit={ask} className="in2">
        <label className="visually-hidden" htmlFor="cook-q">Dish you want to cook</label>
        <input id="cook-q" value={dish} onChange={(e) => setDish(e.target.value)} placeholder="Type a dish, for example chicken biryani or fish curry" maxLength={80} style={{ flex: 1, border: 0, outline: "none", background: "transparent", minHeight: 40, padding: 0 }} />
        <button className="btn cta" type="submit" disabled={busy || dish.trim().length < 3}>{busy && !plan ? "Finding the recipe…" : "Show me the recipe"}</button>
      </form>
      <ul className="occ" style={{ marginTop: 14 }} aria-label="Or pick an occasion">
        {OCCASIONS.map((t) => <li key={t}><Link href={`/products?tag=${t}`}>{TAG_LABELS[t]}</Link></li>)}
      </ul>
      <p>Type a dish to get the recipe and a basket from today&apos;s stock, or pick an occasion to see what suits it.</p>
      <div aria-live="polite" style={{ textAlign: "left", marginTop: 16 }}>
        {error && <div className="card pad" style={{ marginTop: 14, color: "var(--ink)" }}><p className="status error" style={{ margin: 0 }}>{error}</p></div>}
        {(plan?.kind === "unknown" || plan?.kind === "declined") && (
          <div className="card pad" style={{ marginTop: 14, color: "var(--ink)" }}>
            <p style={{ margin: 0 }}>{plan.kind === "declined" ? "That dish needs something FreshCatch does not sell." : "I could not match that to a dish we can cook with our fish, prawns, chicken or mutton."} Would one of these do?</p>
            <div className="fx" style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
              {suggestionsFor(asked).map((s) => <button key={s} type="button" className="btn out sm2" onClick={() => void run(s)} disabled={busy}>{s}</button>)}
            </div>
          </div>
        )}
        {plan?.kind === "plan" && (
          <div className="grid2 card pad" style={{ marginTop: 14, color: "var(--ink)" }}>
            <div>
              <h3>{plan.dish.title} <span className="muted" style={{ fontWeight: 400 }}>· {plan.dish.minutes} min</span></h3>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>AI-written recipe</p>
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
                  <p style={{ marginTop: 6, fontSize: 14 }}><b>Today:</b> {cut.available && netG <= cut.maxNetG ? "in stock" : "sold out"} · <b>Tomorrow:</b> you can schedule it in any open slot</p>
                  <button className="btn cta" type="button" onClick={add} disabled={busy || added} style={{ marginTop: 8 }}>{added ? "Added to cart" : loggedIn ? "Add to cart" : "Log in to add"}</button>
                  {added && <p style={{ marginTop: 8 }}><Link href="/cart" className="lk">View your cart ›</Link></p>}
                </>
              ) : (
                <>
                  <p style={{ marginTop: 6 }}><b>{plan.product.name}</b> is sold out in your store today. You can still schedule it for tomorrow from its product page: <Link href={`/products/${plan.product.slug}`} className="lk">open {plan.product.name}</Link>.</p>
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
