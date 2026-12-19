"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface ConfirmConfig {
  title: string;
  text?: string;
  confirm: string;
  danger?: boolean;
  /** Runs with the typed password. Return an error message to keep the dialog open, or null when it worked. */
  run: (password: string) => Promise<string | null>;
}

/** Asks the person to type their own password again before a risky change (D-192). `ask(config)` opens it. */
export function usePasswordConfirm(): { ask: (c: ConfirmConfig) => void; dialog: ReactNode } {
  const [cfg, setCfg] = useState<ConfirmConfig | null>(null);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (cfg) input.current?.focus(); }, [cfg]);

  const close = () => { setCfg(null); setPw(""); setErr(null); setBusy(false); };
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!cfg || !pw) return;
    setBusy(true); setErr(null);
    const problem = await cfg.run(pw);
    if (problem) { setBusy(false); setErr(problem); setPw(""); input.current?.focus(); } else close();
  }

  const dialog = cfg ? (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "grid", placeItems: "center", zIndex: 70, padding: 16 }} onKeyDown={(e) => { if (e.key === "Escape" && !busy) close(); }}>
      <form role="dialog" aria-modal="true" aria-labelledby="pw-title" onSubmit={submit} className="card pad" style={{ width: "100%", maxWidth: 440, background: "var(--card, #fff)" }}>
        <h2 id="pw-title" style={{ fontSize: 18 }}>{cfg.title}</h2>
        {cfg.text && <p style={{ margin: "8px 0 0" }}>{cfg.text}</p>}
        <div className="field" style={{ margin: "14px 0 0" }}>
          <label htmlFor="pw-confirm">Confirm with your password</label>
          <input id="pw-confirm" ref={input} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} disabled={busy} />
        </div>
        {err && <p role="alert" className="tag-warn" style={{ marginTop: 10 }}>{err}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
          <button type="button" className="btn out" disabled={busy} onClick={close}>Cancel</button>
          <button type="submit" className="btn" disabled={busy || !pw} style={cfg.danger ? { background: "#b3261e", borderColor: "#b3261e" } : undefined}>{busy ? "Working..." : cfg.confirm}</button>
        </div>
      </form>
    </div>
  ) : null;
  return { ask: setCfg, dialog };
}
