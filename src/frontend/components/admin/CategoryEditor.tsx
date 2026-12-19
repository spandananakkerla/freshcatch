"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ImagePicker from "@/frontend/components/admin/ImagePicker";
import FishBusy from "@/frontend/components/ui/FishBusy";
import type { AdminCategoryRow } from "@/shared/types/categories";

/** One category: its photo (an existing product photo, an upload, or automatic), its place in the row and its one-line description. */
export default function CategoryEditor({ c }: { c: AdminCategoryRow }) {
  const router = useRouter();
  const [imageId, setImageId] = useState<number | null>(c.imageId);
  const [thumb, setThumb] = useState<string | null>(c.chosenThumb);
  const [sortOrder, setSortOrder] = useState(c.sortOrder);
  const [blurb, setBlurb] = useState(c.blurb ?? "");
  const [name, setName] = useState(c.label);
  const [hsn, setHsn] = useState(c.hsn);
  const [active, setActive] = useState(c.active);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/categories", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: c.key, name, hsn, active, sortOrder, blurb: blurb.trim() || null, imageId }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: "Saved. The home page shows it now." });
    router.refresh();
  }

  const shown = thumb ?? c.autoThumb;
  return (
    <section className="card pad" aria-labelledby={`cat-${c.key}`} style={{ marginBottom: 16 }}>
      <h2 id={`cat-${c.key}`}>{c.label}</h2>
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 10 }}>
        <div style={{ width: 180 }}>
          <p className="muted" style={{ margin: "0 0 6px", fontSize: 13 }}>{thumb ? "Your chosen photo" : "Automatic photo"}</p>
          {shown ? <img src={shown} alt="" width={180} height={120} style={{ objectFit: "cover", borderRadius: 12, width: 180, height: 120 }} /> : <p className="muted">No photo yet.</p>}
        </div>
        <div style={{ flex: "1 1 320px" }}>
          {c.options.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: 15 }}>Pick a photo of one of the {c.label.toLowerCase()} products</legend>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                {c.options.map((o) => (
                  <label key={o.imageId} className="opt" style={{ padding: 4, cursor: "pointer", display: "grid", gap: 4, justifyItems: "center", width: 84 }}>
                    <input type="radio" name={`photo-${c.key}`} checked={imageId === o.imageId} onChange={() => { setImageId(o.imageId); setThumb(o.thumb); }} className="visually-hidden" />
                    <img src={o.thumb} alt="" width={72} height={72} style={{ objectFit: "cover", borderRadius: 8, outline: imageId === o.imageId ? "3px solid var(--cta)" : "none" }} />
                    <span style={{ fontSize: 11, textAlign: "center", lineHeight: 1.2 }}>{o.productName}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <ImagePicker id={`up-${c.key}`} label="Or upload a new photo" thumb={null} hint="A landscape photo works best. JPEG, PNG or WebP, up to 5 MB." onChange={(id, t) => { setImageId(id); setThumb(t); }} />
          {imageId !== null && <button type="button" className="linkbtn" onClick={() => { setImageId(null); setThumb(null); }}>Use the automatic photo instead</button>}
        </div>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0,1fr) 120px", marginTop: 14, alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor={`blurb-${c.key}`}>One-line description (optional)</label>
          <input id={`blurb-${c.key}`} value={blurb} onChange={(e) => setBlurb(e.target.value)} maxLength={90} placeholder="For example: Curry cut, whole and boneless" />
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor={`ord-${c.key}`}>Place (1 = first)</label>
          <input id={`ord-${c.key}`} type="number" min={1} max={99} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginTop: 14, alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor={`nm-${c.key}`}>Name</label><input id={`nm-${c.key}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor={`hsn-${c.key}`}>GST code (HSN)</label><input id={`hsn-${c.key}`} inputMode="numeric" value={hsn} onChange={(e) => setHsn(e.target.value)} maxLength={8} /></div>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Shown in the shop</label>
      </div>
      <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>{c.productCount} {c.productCount === 1 ? "product" : "products"} in this category. Switching it off hides it from the shop; it needs all its products switched off first.</p>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" className="btn cta" onClick={save} disabled={busy}>{busy ? <FishBusy label="Saving..." /> : "Save"}</button>
        {c.productCount === 0 && !confirmDelete && <button type="button" className="btn out" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete category</button>}
        {c.productCount === 0 && confirmDelete && <><span>Delete {c.label} for good?</span><button type="button" className="btn" disabled={busy} onClick={async () => { setBusy(true); const r = await fetch("/api/admin/categories", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: c.key }) }).catch(() => null); const d = await r?.json().catch(() => ({})); setBusy(false); setConfirmDelete(false); if (!r || !r.ok) return setMsg({ ok: false, text: d?.error ?? "That could not be deleted." }); router.refresh(); }}>Yes, delete</button><button type="button" className="btn out" onClick={() => setConfirmDelete(false)}>No</button></>}
        <div role="status" aria-live="polite">{msg && <span className={msg.ok ? "" : "field-error"}>{msg.text}</span>}</div>
      </div>
    </section>
  );
}
