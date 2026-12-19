"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminStore, AdminTeamRow } from "@/shared/types/admin";

type Level = "HEAD" | "STORE";

function StorePicker({ id, stores, picked, onChange }: { id: string; stores: AdminStore[]; picked: number[]; onChange: (ids: number[]) => void }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ fontWeight: 700, fontSize: 14 }}>Stores they work in</legend>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
        {stores.map((s) => (
          <label key={s.id} className="opt" style={{ padding: "4px 10px", display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
            <input type="checkbox" id={`${id}-${s.id}`} checked={picked.includes(s.id)} onChange={(e) => onChange(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))} />
            <span>{s.city}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const LEVEL_HELP: Record<Level, string> = {
  HEAD: "Head admin: everything, in every store you assign, plus products, prices, categories, settings, Jinn traces, the Activity log and this page.",
  STORE: "Store admin: only the stores below. Stock, orders, and the customers and support tickets of those stores. No products, prices, settings, traces, Activity log or this page.",
};

/** One admin: change the level and the stores, or remove their admin access. */
export function TeamMemberEditor({ m, stores, isMe }: { m: AdminTeamRow; stores: AdminStore[]; isMe: boolean }) {
  const router = useRouter();
  const [level, setLevel] = useState<Level>(m.level);
  const [picked, setPicked] = useState<number[]>(m.storeIds);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(next: Level | null) {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: m.id, level: next, storeIds: picked }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false); setConfirmRemove(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: next === null ? "Admin access removed." : "Saved. It applies the next time they open a page." });
    router.refresh();
  }

  return (
    <section className="card pad" aria-labelledby={`tm-${m.id}`} style={{ marginBottom: 14 }}>
      <h2 id={`tm-${m.id}`} style={{ fontSize: 18 }}>{m.name} {isMe ? <span className="muted" style={{ fontWeight: 400 }}>(you)</span> : null}</h2>
      <p className="muted" style={{ margin: "2px 0 10px" }}>{m.email}</p>
      <div className="field" style={{ margin: "0 0 10px", maxWidth: 260 }}>
        <label htmlFor={`lv-${m.id}`}>Level</label>
        <select id={`lv-${m.id}`} value={level} onChange={(e) => setLevel(e.target.value as Level)} disabled={busy}>
          <option value="HEAD">Head admin</option>
          <option value="STORE">Store admin</option>
        </select>
      </div>
      <p className="hint" style={{ margin: "0 0 10px" }}>{LEVEL_HELP[level]}</p>
      <StorePicker id={`st-${m.id}`} stores={stores} picked={picked} onChange={setPicked} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14, alignItems: "center" }}>
        <button type="button" className="btn" disabled={busy} onClick={() => send(level)}>{busy ? "Saving..." : "Save"}</button>
        {!isMe && !confirmRemove && <button type="button" className="btn out" disabled={busy} onClick={() => setConfirmRemove(true)}>Remove admin access</button>}
        {!isMe && confirmRemove && <>
          <span>They will become an ordinary customer. Sure?</span>
          <button type="button" className="btn" disabled={busy} onClick={() => send(null)}>Yes, remove</button>
          <button type="button" className="btn out" disabled={busy} onClick={() => setConfirmRemove(false)}>No</button>
        </>}
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ marginTop: 10 }}>{msg.text}</p>}
    </section>
  );
}

/** Make an existing account an admin. The person must have signed up first. */
export function TeamAdd({ stores }: { stores: AdminStore[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<Level>("STORE");
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function add() {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, level, storeIds: picked }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: "Added. They have admin access now." }); setEmail(""); setPicked([]);
    router.refresh();
  }

  return (
    <section className="card pad" aria-labelledby="tm-add" style={{ marginBottom: 20 }}>
      <h2 id="tm-add" style={{ fontSize: 18 }}>Add an admin</h2>
      <p className="hint" style={{ margin: "4px 0 12px" }}>The person signs up on the website first. Then enter the email they signed up with. Nothing about their password changes.</p>
      <div className="field" style={{ margin: "0 0 10px", maxWidth: 360 }}>
        <label htmlFor="tm-email">Account email</label>
        <input id="tm-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} autoComplete="off" />
      </div>
      <div className="field" style={{ margin: "0 0 10px", maxWidth: 260 }}>
        <label htmlFor="tm-level">Level</label>
        <select id="tm-level" value={level} onChange={(e) => setLevel(e.target.value as Level)} disabled={busy}>
          <option value="STORE">Store admin</option>
          <option value="HEAD">Head admin</option>
        </select>
      </div>
      <p className="hint" style={{ margin: "0 0 10px" }}>{LEVEL_HELP[level]}</p>
      <StorePicker id="tm-new" stores={stores} picked={picked} onChange={setPicked} />
      <div style={{ marginTop: 14 }}><button type="button" className="btn" disabled={busy || !email.trim()} onClick={add}>{busy ? "Adding..." : "Add admin"}</button></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ marginTop: 10 }}>{msg.text}</p>}
    </section>
  );
}
