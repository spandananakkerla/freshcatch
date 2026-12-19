"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminRoleRow, AdminStore, AdminTeamRow } from "@/shared/types/admin";

function StorePicker({ id, stores, picked, onChange, disabled }: { id: string; stores: AdminStore[]; picked: number[]; onChange: (ids: number[]) => void; disabled?: boolean }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }} disabled={disabled}>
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

function RoleSelect({ id, roles, value, onChange, disabled }: { id: string; roles: AdminRoleRow[]; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const mine = roles.find((r) => r.ref === value);
  return (
    <>
      <div className="field" style={{ margin: "0 0 10px", maxWidth: 300 }}>
        <label htmlFor={id}>Role</label>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
          <optgroup label="Built-in roles">{roles.filter((r) => r.system).map((r) => <option key={r.ref} value={r.ref}>{r.name}</option>)}</optgroup>
          {roles.some((r) => !r.system) && <optgroup label="Your roles">{roles.filter((r) => !r.system).map((r) => <option key={r.ref} value={r.ref}>{r.name}</option>)}</optgroup>}
        </select>
      </div>
      {mine && <p className="hint" style={{ margin: "0 0 10px" }}>{mine.description || `${mine.permissions.length} permissions.`} Open Roles below to see exactly what it allows.</p>}
    </>
  );
}

/** One admin: change the role and the stores, or remove their admin access. */
export function TeamMemberEditor({ m, stores, roles, isMe }: { m: AdminTeamRow; stores: AdminStore[]; roles: AdminRoleRow[]; isMe: boolean }) {
  const router = useRouter();
  const [role, setRole] = useState(m.role);
  const [picked, setPicked] = useState<number[]>(m.storeIds);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(next: string | null) {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: m.id, role: next, storeIds: picked }) }).catch(() => null);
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
      {isMe && <p className="hint" style={{ margin: "0 0 10px" }}>You cannot change your own role or stores. Ask another owner.</p>}
      <RoleSelect id={`lv-${m.id}`} roles={roles} value={role} onChange={setRole} disabled={busy || isMe} />
      <StorePicker id={`st-${m.id}`} stores={stores} picked={picked} onChange={setPicked} disabled={busy || isMe} />
      {!isMe && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14, alignItems: "center" }}>
          <button type="button" className="btn" disabled={busy} onClick={() => send(role)}>{busy ? "Saving..." : "Save"}</button>
          {!confirmRemove && <button type="button" className="btn out" disabled={busy} onClick={() => setConfirmRemove(true)}>Remove admin access</button>}
          {confirmRemove && <>
            <span>They will become an ordinary customer. Sure?</span>
            <button type="button" className="btn" disabled={busy} onClick={() => send(null)}>Yes, remove</button>
            <button type="button" className="btn out" disabled={busy} onClick={() => setConfirmRemove(false)}>No</button>
          </>}
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ marginTop: 10 }}>{msg.text}</p>}
    </section>
  );
}

/** Make an existing account an admin. The person must have signed up first. */
export function TeamAdd({ stores, roles }: { stores: AdminStore[]; roles: AdminRoleRow[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("operator");
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function add() {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role, storeIds: picked }) }).catch(() => null);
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
      <RoleSelect id="tm-role" roles={roles} value={role} onChange={setRole} disabled={busy} />
      <StorePicker id="tm-new" stores={stores} picked={picked} onChange={setPicked} disabled={busy} />
      <div style={{ marginTop: 14 }}><button type="button" className="btn" disabled={busy || !email.trim()} onClick={add}>{busy ? "Adding..." : "Add admin"}</button></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ marginTop: 10 }}>{msg.text}</p>}
    </section>
  );
}
