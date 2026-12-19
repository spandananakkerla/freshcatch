"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePasswordConfirm } from "@/frontend/components/admin/PasswordDialog";
import { ALL_PERMISSIONS, PERMISSIONS, SENSITIVE } from "@/shared/rules/permissions";
import type { AdminRoleRow } from "@/shared/types/admin";

interface Draft { id: number | null; name: string; description: string; perms: string[] }
const GROUPS = [...new Set(ALL_PERMISSIONS.map((k) => PERMISSIONS[k][0]))];

/** The roles: the built-in ones to read or copy, and the ones made here, with tick boxes for every permission. */
export default function RoleManager({ roles, meIsOwner }: { roles: AdminRoleRow[]; meIsOwner: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const { ask, dialog } = usePasswordConfirm();
  const call = (method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>, done: string) => async (password: string): Promise<string | null> => {
    setMsg(null);
    const res = await fetch("/api/admin/roles", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, password }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res || !res.ok) return data?.error ?? "That could not be saved. Please try again.";
    setMsg({ ok: true, text: done });
    router.refresh();
    return null;
  };

  function save() {
    if (!draft) return;
    const payload = { name: draft.name, description: draft.description, permissions: draft.perms };
    const run = draft.id === null ? call("POST", payload, "Role created. You can give it to people in the Team list above.") : call("PATCH", { id: draft.id, ...payload }, "Role saved. People who hold it get the change at once.");
    ask({ title: draft.id === null ? `Create the role ${draft.name.trim() || ""}?` : `Save the role ${draft.name}?`, text: risky.length ? `This role can: ${risky.join("; ")}.` : undefined, confirm: draft.id === null ? "Create role" : "Save role", run: async (pw) => { const e = await run(pw); if (!e) setDraft(null); return e; } });
  }

  const toggle = (k: string, on: boolean) => draft && setDraft({ ...draft, perms: on ? [...draft.perms, k] : draft.perms.filter((x) => x !== k) });
  const risky = draft ? draft.perms.filter((k) => SENSITIVE.includes(k)).map((k) => PERMISSIONS[k][1]) : [];

  return (
    <section aria-labelledby="roles-h" style={{ marginTop: 28 }}>
      <h2 id="roles-h" style={{ fontSize: 18, margin: "0 0 4px" }}>Roles and permissions</h2>
      <p className="hint" style={{ margin: "0 0 12px" }}>A role is a set of ticked permissions. The built-in roles cannot be changed: copy one to make your own version, then edit it.</p>
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <button type="button" className="btn" onClick={() => { setMsg(null); setDraft({ id: null, name: "", description: "", perms: [] }); }}>New role</button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "hint" : "tag-warn"} style={{ margin: "0 0 12px" }}>{msg.text}</p>}

      {draft && (
        <section className="card pad" aria-labelledby="role-form-h" style={{ marginBottom: 16 }}>
          <h3 id="role-form-h">{draft.id === null ? "New role" : `Edit ${draft.name}`}</h3>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "minmax(0,260px) minmax(0,1fr)", margin: "10px 0" }}>
            <div className="field" style={{ margin: 0 }}><label htmlFor="role-name">Name</label><input id="role-name" value={draft.name} maxLength={40} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
            <div className="field" style={{ margin: 0 }}><label htmlFor="role-desc">Short description (optional)</label><input id="role-desc" value={draft.description} maxLength={120} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
          </div>
          {GROUPS.map((g) => (
            <fieldset key={g} style={{ border: 0, padding: 0, margin: "0 0 10px" }}>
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
            <button type="button" className="btn" onClick={save}>{draft.id === null ? "Create role" : "Save role"}</button>
            <button type="button" className="btn out" onClick={() => setDraft(null)}>Cancel</button>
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
            <button type="button" className="btn out" onClick={() => { setMsg(null); setDraft({ id: null, name: `${r.name} copy`.slice(0, 40), description: r.description, perms: r.permissions.filter((k) => k !== "team.manage" || meIsOwner) }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Copy to a new role</button>
            {!r.system && <button type="button" className="btn out" onClick={() => { setMsg(null); setDraft({ id: Number(r.ref.slice(7)), name: r.name, description: r.description, perms: r.permissions }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>}
            {!r.system && <button type="button" className="btn out" onClick={() => ask({ title: `Delete the role ${r.name}?`, text: r.members > 0 ? `${r.members} ${r.members === 1 ? "person holds" : "people hold"} it, so it cannot be deleted until they are moved to another role.` : undefined, confirm: "Delete role", danger: true, run: call("DELETE", { id: Number(r.ref.slice(7)) }, "Role deleted.") })}>Delete</button>}
          </div>
        </details>
      ))}
      {dialog}
    </section>
  );
}
