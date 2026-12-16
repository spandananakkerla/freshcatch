"use client";

import { useEffect, useState } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";
import type { CutRecipes } from "@/shared/rules/recipes";

/**
 * Two recipe ideas for the chosen cut (D-105). Hand-written recipes show straight away. When the AI is switched on and
 * this cut has no saved AI recipes yet, they are fetched (written once, then saved) and replace the hand-written ones.
 * The label says which it is: "AI-suggested" only for recipes the AI really wrote.
 */
export default function RecipePanel({ cutId, cutName, initial, aiEnabled }: { cutId: number; cutName: string; initial: CutRecipes; aiEnabled: boolean }) {
  const [fetched, setFetched] = useState<Record<number, CutRecipes>>({});
  const [loading, setLoading] = useState(false);
  const current = fetched[cutId] ?? initial;
  const [openAll, setOpenAll] = useState(false);

  // A link such as /products/broiler-chicken#recipes (from Jinn) opens the recipes and scrolls to them.
  useEffect(() => {
    if (window.location.hash === "#recipes") { setOpenAll(true); document.getElementById("recipes")?.scrollIntoView({ block: "start" }); }
  }, []);

  useEffect(() => {
    if (!aiEnabled || initial.ai || fetched[cutId]) return;
    let live = true;
    setLoading(true);
    fetch(`/api/recipes/${cutId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: CutRecipes | null) => { if (live && d) setFetched((f) => ({ ...f, [cutId]: d })); })
      .catch(() => undefined)
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [cutId, aiEnabled, initial.ai, fetched]);

  return (
    <section id="recipes" className="sec recipes" aria-labelledby="rcp-h" style={{ scrollMarginTop: 90 }}>
      <h2 id="rcp-h" style={{ fontSize: 24 }}>Recipe ideas for {cutName.toLowerCase()}</h2>
      <p className="hint" aria-live="polite">{loading ? <FishBusy label="Asking for recipe ideas..." /> : current.ai ? "AI-suggested recipes for this cut" : "Two ideas for this cut"}</p>
      <div className="faqs">
        {current.recipes.map((r) => (
          <details key={r.title} className="card" open={openAll || undefined}>
            <summary>{r.title} <span className="muted" style={{ fontWeight: 400 }}>· {r.minutes} min</span></summary>
            <div style={{ padding: "0 20px 18px" }}>
              <h3 style={{ fontSize: 16, margin: "6px 0" }}>You will need</h3>
              <ul style={{ paddingLeft: 20, listStyle: "disc" }}>{r.ingredients.map((x) => <li key={x}>{x}</li>)}</ul>
              <h3 style={{ fontSize: 16, margin: "12px 0 6px" }}>Steps</h3>
              <ol style={{ paddingLeft: 20, listStyle: "decimal", display: "grid", gap: 4 }}>{r.steps.map((x) => <li key={x}>{x}</li>)}</ol>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
