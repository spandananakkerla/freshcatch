"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ALL_PERMISSIONS, PERMISSIONS, SENSITIVE } from "@/shared/rules/permissions";
import type { AdminRoleRow } from "@/shared/types/admin";

interface Draft { id: number | null; name: string; description: string; perms: string[] }
const GROUPS = [...new Set(ALL_PERMISSIONS.map((k) => PERMISSIONS[k][0]))];

/** The roles: the built-in ones to read or copy, and the ones made here, with tick boxes for every permission. */
export default function RoleManager({ roles, meIsOwner }: { roles: AdminRoleRow[]; meIsOwner: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function call(method: "POST" | "PATCH" | "DELETE", body: unknown, done: string) {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/roles", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false); setConfirmDelete(null);
    if (!res || !res.ok) { setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." }); return false; }
    setMsg({ ok: true, text: done });
    router.refresh();
    return true;
  }

  async function save() {
    if (!draft) return;
    const payload = { name: draft.name, description: draft.description, permissions: draft.perms };
    const ok = draft.id === null ? await call("POST", payload, "Role created. You can give it to people in the Team list above.") : await call("PATCH", { id: draft.id, ...payload }, "Role saved. People who hold it get the change at once.");
    if (ok) setDraft(null);
  }

  const toggle = (k: string, on: boolean) => draft && setDraft({ ...draft, perms: on ? [...draft.perms, k] : draft.perms.filter((x) => x !== k) });
  const risky = draft ? draft.perms.filter((k) => SENSITIVE.includes(k)).map((k) => PERMISSIONS[k][1]) : [];

  return (
    <section aria-labelledby="roles-h" style={{ marginTop: 28 }}>
      <h2 id="roles-h" style={{ fontSize: 18, margin: "0 0 4px" }}>Roles and permissions</h2>
      <p className="hint" style={{ margin: "0 0 12px" }}>A role is a set of ticked permissions. The built-in roles cannot be changed: copy one to make your own version, then edit it.</p>
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <button type="button" className="btn" disabled={busy} onClick={() => { setMsg(null); setDraft({ id: null, name: "", description: "", perms: [] }); }}>New role</button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ margin: "0 0 12px" }}>{msg.text}</p>}

      {draft && (
        <section className="card pad" aria-labelledby="role-form-h" style={{ marginBottom: 16 }}>
          <h3 id="role-form-h">{draft.id === null ? "New role" : `Edit ${draft.name}`}</h3>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "minmax(0,260px) minmax(0,1fr)", margin: "10px 0" }}>
            <div className="field" style={{ margin: 0 }}><label htmlFor="role-name">Name</label><input id="role-name" value={draft.name} maxLength={40} onChange={(e) => setDraft({ ...draft, name: e.target.value })} disabled={busy} /></div>
            <div className="field" style={{ margin: 0 }}><label htmlFor="role-desc">Short description (optional)</label><input id="role-desc" value={draft.description} maxLength={120} onChange={(e) => setDraft({ ...draft, description: e.target.value })} disabled={busy} /></div>
          </div>
          {GROUPS.map((g) => (
            <fieldset key={g} style={{ border: 0, padding: 0, margin: "0 0 10px" }} disabled={busy}>
              <legend style={{ fontWeight: 700 }}>{g}</legend>
              {ALL_PERMISSIONS.filter((k) => PERMISSIONS[k][0] === g).map((k) => (
                <label key={k} style={{ display: "flex", gap: 8, alignItems: "flex-start", margin: "4px 0" }}>
                  <input type="checkbox" checked={draft.perms.includes(k)} onChange={(e) => toggle(k, e.target.checked)} disabled={k === "team.manage" && !meIsOwner} />
                  <span>{PERMISSIONS[k][1]}{SENSITIVE.includes(k) ? <span className="tag-warn" style={{ marginLeft: 6, fontSize: 12 }}>powerful</span> : null}{PERMISSIONS[k][2] ? <span className="muted" style={{ display: "block", fontSize: 13 }}>{PERMISSIONS[k][2]}</span> : null}</span>
                </label>
              ))}
            </fieldset>
          ))}
          {risky.length > 0 && <p className="tag-warn" role="status">This role can: {risky.join("; ")}. Give it only to people you trust.</p>}
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? "Saving..." : draft.id === null ? "Create role" : "Save role"}</button>
            <button type="button" className="btn out" disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </section>
      )}

      {roles.map((r) => (
        <details key={r.ref} className="card pad" style={{ marginBottom: 10 }}>
          <summary style={{ cursor: "pointer" }}><b>{r.name}</b> <span className="muted">· {r.system ? "built in" : "made here"} · {r.permissions.length} permissions · {r.members} {r.members === 1 ? "person" : "people"}</span></summary>
          <p className="hint" style={{ margin: "8px 0" }}>{r.description || "No description."}</p>
          {GROUPS.map((g) => {
            const keys = ALL_PERMISSIONS.filter((k) => PERMISSIONS[k][0] === g);
            return <p key={g} style={{ margin: "2px 0", fontSize: 14 }}><b>{g}:</b> {keys.map((k) => <span key={k} style={{ marginRight: 10, opacity: r.permissions.includes(k) ? 1 : 0.4 }}>{r.permissions.includes(k) ? "✓" : "✗"} {PERMISSIONS[k][1]}</span>)}</p>;
          })}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10, alignItems: "center" }}>
            <button type="button" className="btn out" disabled={busy} onClick={() => { setMsg(null); setDraft({ id: null, name: `${r.name} copy`.slice(0, 40), description: r.description, perms: r.permissions.filter((k) => k !== "team.manage" || meIsOwner) }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Copy to a new role</button>
            {!r.system && <button type="button" className="btn out" disabled={busy} onClick={() => { setMsg(null); setDraft({ id: Number(r.ref.slice(7)), name: r.name, description: r.description, perms: r.permissions }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>}
            {!r.system && confirmDelete !== r.ref && <button type="button" className="btn out" disabled={busy} onClick={() => setConfirmDelete(r.ref)}>Delete</button>}
            {!r.system && confirmDelete === r.ref && <>
              <span>Delete this role?</span>
              <button type="button" className="btn" disabled={busy} onClick={() => call("DELETE", { id: Number(r.ref.slice(7)) }, "Role deleted.")}>Yes, delete</button>
              <button type="button" className="btn out" disabled={busy} onClick={() => setConfirmDelete(null)}>No</button>
            </>}
          </div>
        </details>
      ))}
    </section>
  );
}
