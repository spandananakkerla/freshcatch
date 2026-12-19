"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { categoryKeyFromName } from "@/shared/rules/categories";

/** Add a new category. Its permanent key is made from the name. Add a photo and the rest afterwards, in its own card. */
export default function CategoryNew() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [hsn, setHsn] = useState("");
  const [blurb, setBlurb] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, hsn, blurb: blurb.trim() || null }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: "Category added. It appears in the shop once it has a product." }); setName(""); setHsn(""); setBlurb("");
    router.refresh();
  }

  const key = categoryKeyFromName(name);
  return (
    <form onSubmit={add} className="card pad" aria-labelledby="newcat-h" style={{ marginBottom: 18 }}>
      <h2 id="newcat-h" style={{ fontSize: 18 }}>Add a category</h2>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", marginTop: 10, alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="nc-n">Name</label><input id="nc-n" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Farm eggs" required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="nc-h">GST code (HSN)</label><input id="nc-h" inputMode="numeric" value={hsn} onChange={(e) => setHsn(e.target.value)} maxLength={8} placeholder="0407" required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="nc-b">One-line description (optional)</label><input id="nc-b" value={blurb} onChange={(e) => setBlurb(e.target.value)} maxLength={90} /></div>
      </div>
      {key && <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>Its permanent key will be <code>{key}</code> (it stays the same if you rename the category later).</p>}
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}><button className="btn cta" type="submit" disabled={busy}>{busy ? "Adding..." : "Add category"}</button>{msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}</div>
    </form>
  );
}
