"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { TAG_LABELS, cutLabel, type CategoryKey, type CutKey, type TagKey } from "@/shared/labels";
import { cutProblems, rupeesToPaise } from "@/shared/rules/catalogue";
import type { AdminProductDetail } from "@/shared/types/admin";
import ImagePicker from "@/frontend/components/admin/ImagePicker";
import { imageSet } from "@/shared/images";

const ALL_CUTS: CutKey[] = ["WHOLE", "CURRY_CUT", "BONELESS", "WHOLE_SKIN_ON", "WHOLE_SKIN_OFF"];
const TAGS = Object.keys(TAG_LABELS) as TagKey[];

interface CutState { cut: CutKey; existed: boolean; active: boolean; price: string; yield: string; min: string; max: string; imageId: number | null; thumb: string | null }

export default function ProductForm({ product, categories }: { product: AdminProductDetail | null; categories: Array<{ key: string; label: string }> }) {
  const router = useRouter();
  const errRef = useRef<HTMLDivElement>(null);
  const editing = !!product;
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [category, setCategory] = useState<CategoryKey>(product?.category ?? categories[0]?.key ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [imageId, setImageId] = useState<number | null>(product?.imageId ?? null);
  const [imageThumb, setImageThumb] = useState<string | null>(imageSet(product?.imageId, product?.imageUrl)?.thumb ?? null);
  const [active, setActive] = useState(product?.active ?? true);
  const [landing, setLanding] = useState(product?.usualLandingTime ?? "06:00");
  const [tags, setTags] = useState<TagKey[]>(product?.tags ?? []);
  const [cuts, setCuts] = useState<CutState[]>(
    ALL_CUTS.map((c) => {
      const e = product?.cuts.find((x) => x.cut === c);
      return { cut: c, existed: !!e, active: e?.active ?? false, price: e ? String(e.pricePerKgPaise / 100) : "", yield: e ? String(e.yieldPercent) : "", min: e ? String(e.servesMin) : "2", max: e ? String(e.servesMax) : "3", imageId: e?.imageId ?? null, thumb: imageSet(e?.imageId)?.thumb ?? null };
    }),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setCut = (cut: CutKey, patch: Partial<CutState>) => setCuts((cs) => cs.map((c) => (c.cut === cut ? { ...c, ...patch } : c)));
  const fail = (m: string) => { setError(m); setTimeout(() => errRef.current?.focus(), 0); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const used = cuts.filter((c) => c.active || c.existed);
    const payloadCuts = [];
    for (const c of used) {
      const paise = rupeesToPaise(c.price);
      if (c.active && paise === null) return fail(`Enter a price for ${cutLabel(category, c.cut)}.`);
      payloadCuts.push({ cut: c.cut, pricePerKgPaise: paise ?? 0, yieldPercent: Number(c.yield), servesMin: Number(c.min) || 2, servesMax: Number(c.max) || 3, active: c.active, imageId: c.imageId });
    }
    // The same rules the server applies, so the admin sees problems before sending.
    const problems = cutProblems(payloadCuts.filter((c) => c.active || c.pricePerKgPaise > 0));
    if (problems.length) return fail(problems[0]);
    setBusy(true);
    const res = await fetch(editing ? `/api/admin/products/${product!.id}` : "/api/admin/products", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug: editing ? undefined : slug || undefined, category, description, imageId, active, usualLandingTime: landing, tags, cuts: payloadCuts }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return fail(data.error ?? "Could not save. Please try again.");
    router.push("/admin/products?saved=1");
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate>
      <div ref={errRef} tabIndex={-1} role="alert" aria-live="assertive">{error && <p className="status error">{error}</p>}</div>
      <section className="card pad">
        <h2>Details</h2>
        <div className="field"><label htmlFor="pname">Name</label><input id="pname" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} /></div>
        <div className="field">
          <label htmlFor="pslug">Web address</label>
          <input id="pslug" value={slug} onChange={(e) => setSlug(e.target.value)} disabled={editing} placeholder="made from the name if left empty" maxLength={60} />
          <span className="hint">{editing ? "The address cannot change after the product is created, so existing links keep working." : "Shown as /products/your-address."}</span>
        </div>
        <div className="field"><label htmlFor="pcat">Category</label>
          <select id="pcat" value={category} onChange={(e) => setCategory(e.target.value as CategoryKey)}>{categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></div>
        <div className="field"><label htmlFor="plt">Usual landing time (IST)</label><input id="plt" type="time" value={landing} onChange={(e) => setLanding(e.target.value)} required aria-describedby="plt-h" style={{ maxWidth: 160 }} /><span id="plt-h" className="hint">When this product's fresh stock usually lands at the store. It is shown on the Today's Catch Board as "landed" and is the starting time when you add stock.</span></div>
        <div className="field"><label htmlFor="pdesc">Description</label><textarea id="pdesc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={600} required /></div>
        <ImagePicker id="pimg" label="Photo (optional)" thumb={imageThumb} hint="Shown on the product page and in lists. Without one, a drawing is shown. JPEG, PNG or WebP, up to 5 MB." onChange={(id, thumb) => { setImageId(id); setImageThumb(thumb); }} />
        <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
          <legend className="lbl">Good for</legend>
          <div className="opts">
            {TAGS.map((t) => (
              <label key={t} className="opt"><input type="checkbox" checked={tags.includes(t)} onChange={(e) => setTags(e.target.checked ? [...tags, t] : tags.filter((x) => x !== t))} />{TAG_LABELS[t]}</label>
            ))}
          </div>
        </fieldset>
        <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 22, height: 22, minHeight: 0 }} /> Show this product in the shop</label>
      </section>

      <section className="card pad">
        <h2>Cuts and prices</h2>
        <p className="hint">Customers choose a cut, then 250 g, 500 g or 1 kg. Price is per kg of what they receive (net). Yield is the share of the bought weight that ends up in the pack, used to work out how much to pull from stock. Boneless must cost more than the other cuts.</p>
        {cuts.map((c) => (
          <div key={c.cut} className={`cutrow${c.active ? "" : " off"}`}>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={c.active} onChange={(e) => setCut(c.cut, { active: e.target.checked })} style={{ width: 22, height: 22, minHeight: 0 }} />
              {cutLabel(category, c.cut)}
            </label>
            <div className="field"><label htmlFor={`pr-${c.cut}`}>Price per kg (Rs)</label><input id={`pr-${c.cut}`} inputMode="decimal" value={c.price} onChange={(e) => setCut(c.cut, { price: e.target.value })} disabled={!c.active} /></div>
            <div className="field"><label htmlFor={`yl-${c.cut}`}>Yield %</label><input id={`yl-${c.cut}`} inputMode="numeric" value={c.yield} onChange={(e) => setCut(c.cut, { yield: e.target.value })} disabled={!c.active} /></div>
            <div className="field"><label htmlFor={`mn-${c.cut}`}>Serves (500 g) from</label><input id={`mn-${c.cut}`} inputMode="numeric" value={c.min} onChange={(e) => setCut(c.cut, { min: e.target.value })} disabled={!c.active} /></div>
            <div className="field"><label htmlFor={`mx-${c.cut}`}>to</label><input id={`mx-${c.cut}`} inputMode="numeric" value={c.max} onChange={(e) => setCut(c.cut, { max: e.target.value })} disabled={!c.active} /></div>
            <span className="hint">{c.existed ? (c.active ? "On sale" : "Switched off") : c.active ? "New" : ""}</span>
            {c.active && <div style={{ gridColumn: "1 / -1" }}><ImagePicker id={`img-${c.cut}`} label={`Photo of ${cutLabel(category, c.cut).toLowerCase()} (optional)`} thumb={c.thumb} hint="Shown when a customer picks this cut. Without one, the product photo is used." onChange={(id, thumb) => setCut(c.cut, { imageId: id, thumb })} /></div>}
          </div>
        ))}
      </section>

      <div className="tools">
        <button type="submit" className="btn" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Add product"}</button>
        <Link href="/admin/products" className="btn out">Cancel</Link>
      </div>
    </form>
  );
}
