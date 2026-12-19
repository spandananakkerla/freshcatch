"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePasswordConfirm } from "@/frontend/components/admin/PasswordDialog";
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

/** One admin: change the role and stores, switch their access off or on, or remove their admin access. Each change asks for your password. */
export function TeamMemberEditor({ m, stores, roles, isMe }: { m: AdminTeamRow; stores: AdminStore[]; roles: AdminRoleRow[]; isMe: boolean }) {
  const router = useRouter();
  const [role, setRole] = useState(m.role);
  const [picked, setPicked] = useState<number[]>(m.storeIds);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { ask, dialog } = usePasswordConfirm();

  function change(payload: Record<string, unknown>, done: string) {
    return async (password: string) => {
      setMsg(null);
      const res = await fetch("/api/admin/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: m.id, ...payload, password }) }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      if (!res || !res.ok) return data?.error ?? "That could not be saved. Please try again.";
      setMsg({ ok: true, text: done });
      router.refresh();
      return null;
    };
  }

  return (
    <section className="card pad" aria-labelledby={`tm-${m.id}`} style={{ marginBottom: 14, opacity: m.active ? 1 : 0.8 }}>
      <h2 id={`tm-${m.id}`} style={{ fontSize: 18 }}>{m.name} {isMe ? <span className="muted" style={{ fontWeight: 400 }}>(you)</span> : null} {!m.active ? <span className="tag-warn" style={{ fontSize: 13 }}>access switched off</span> : null}</h2>
      <p className="muted" style={{ margin: "2px 0 10px" }}>{m.email}</p>
      {isMe && <p className="hint" style={{ margin: "0 0 10px" }}>You cannot change your own role or stores. Ask another owner.</p>}
      <RoleSelect id={`lv-${m.id}`} roles={roles} value={role} onChange={setRole} disabled={isMe} />
      <StorePicker id={`st-${m.id}`} stores={stores} picked={picked} onChange={setPicked} disabled={isMe} />
      {!isMe && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14, alignItems: "center" }}>
          <button type="button" className="btn" onClick={() => ask({ title: `Save changes for ${m.name}?`, text: "They get the new role and stores the next time they open a page.", confirm: "Save", run: change({ role, storeIds: picked }, "Saved. It applies the next time they open a page.") })}>Save</button>
          {m.active
            ? <button type="button" className="btn out" onClick={() => ask({ title: `Switch off ${m.name}'s access?`, text: "They cannot open the admin portal until you switch it back on. Their role and stores are kept.", confirm: "Switch off", danger: true, run: change({ active: false }, "Access switched off.") })}>Switch access off</button>
            : <button type="button" className="btn out" onClick={() => ask({ title: `Switch on ${m.name}'s access?`, confirm: "Switch on", run: change({ active: true }, "Access switched on.") })}>Switch access on</button>}
          <button type="button" className="btn out" onClick={() => ask({ title: `Remove ${m.name}'s admin access?`, text: "They become an ordinary customer and lose their stores.", confirm: "Remove access", danger: true, run: change({ role: null, storeIds: [] }, "Admin access removed.") })}>Remove admin access</button>
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ marginTop: 10 }}>{msg.text}</p>}
      {dialog}
    </section>
  );
}

/** Make an existing account an admin. The person must have signed up first. Asks for your password. */
export function TeamAdd({ stores, roles }: { stores: AdminStore[]; roles: AdminRoleRow[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("operator");
  const [picked, setPicked] = useState<number[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { ask, dialog } = usePasswordConfirm();

  const run = async (password: string) => {
    setMsg(null);
    const res = await fetch("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role, storeIds: picked, password }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res || !res.ok) return data?.error ?? "That could not be saved. Please try again.";
    setMsg({ ok: true, text: "Added. They have admin access now." }); setEmail(""); setPicked([]);
    router.refresh();
    return null;
  };

  return (
    <section className="card pad" aria-labelledby="tm-add" style={{ marginBottom: 20 }}>
      <h2 id="tm-add" style={{ fontSize: 18 }}>Add an admin</h2>
      <p className="hint" style={{ margin: "4px 0 12px" }}>The person signs up on the website first. Then enter the email they signed up with. Nothing about their password changes.</p>
      <div className="field" style={{ margin: "0 0 10px", maxWidth: 360 }}>
        <label htmlFor="tm-email">Account email</label>
        <input id="tm-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
      </div>
      <RoleSelect id="tm-role" roles={roles} value={role} onChange={setRole} />
      <StorePicker id="tm-new" stores={stores} picked={picked} onChange={setPicked} />
      <div style={{ marginTop: 14 }}><button type="button" className="btn" disabled={!email.trim()} onClick={() => ask({ title: `Add ${email.trim()} as an admin?`, confirm: "Add admin", run })}>Add admin</button></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ marginTop: 10 }}>{msg.text}</p>}
      {dialog}
    </section>
  );
}
