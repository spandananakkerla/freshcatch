"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { passwordProblem } from "@/shared/rules/password";

/** Step 1: ask for a reset link. The answer is the same for every email, on purpose. */
export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    const email = String(new FormData(e.currentTarget).get("email"));
    const res = await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setError(data?.error ?? "That did not work. Please try again.");
    setDone(true);
  }

  if (done) return (
    <div className="card" role="status">
      <p><b>Thank you.</b> If an account has that email, a reset link has been recorded for it.</p>
      <p className="fine" style={{ marginTop: 8 }}>This demo site has no email service connected, so the email is not delivered to an inbox: it waits in the store's Outbox, where staff with the right permission can read it and pass the link on. The link works once and for one hour.</p>
      <p className="fine" style={{ marginTop: 8 }}><Link href="/login" className="lk">Back to log in</Link></p>
    </div>
  );
  return (
    <form onSubmit={onSubmit} className="form-card" noValidate>
      {error && <div role="alert" className="error-summary">{error}</div>}
      <p className="fine" style={{ margin: "0 0 10px" }}>Enter the email of your account. We will record a link to choose a new password.</p>
      <div className="field"><label htmlFor="fp-email">Email</label><input id="fp-email" name="email" type="email" autoComplete="email" required /></div>
      <button className="btn wide" type="submit" disabled={busy}>{busy ? "Sending..." : "Send me a reset link"}</button>
    </form>
  );
}

/** Step 2: choose a new password with the one-time link. */
export function ResetForm({ token }: { token: string }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errRef = useRef<HTMLDivElement>(null);
  const live = pw ? passwordProblem(pw) : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw !== pw2) { setError("The two passwords are not the same."); return; }
    setBusy(true);
    const res = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: pw }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) { setError(data?.error ?? "That did not work. Please try again."); requestAnimationFrame(() => errRef.current?.focus()); return; }
    setDone(true);
  }

  if (done) return <div className="card" role="status"><p><b>Your password was changed.</b></p><p style={{ marginTop: 8 }}><Link href="/login" className="btn">Log in</Link></p></div>;
  return (
    <form onSubmit={onSubmit} className="form-card" noValidate>
      {error && <div ref={errRef} tabIndex={-1} role="alert" className="error-summary">{error}</div>}
      <div className="field"><label htmlFor="rp-pw">New password</label><input id="rp-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />{live && <p className="fine" role="status">{live}</p>}</div>
      <div className="field"><label htmlFor="rp-pw2">New password again</label><input id="rp-pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></div>
      <button className="btn wide" type="submit" disabled={busy || !pw || !!live}>{busy ? "Saving..." : "Change my password"}</button>
    </form>
  );
}
