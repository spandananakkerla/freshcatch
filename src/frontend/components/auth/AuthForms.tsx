"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { passwordProblem, passwordStrength } from "@/shared/rules/password";
import { checkSignup } from "@/shared/rules/signup";

// Only same-site relative paths are allowed as a post-login destination.
function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const errRef = useRef<HTMLDivElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", { redirect: false, email: String(form.get("email")), password: String(form.get("password")) });
    setBusy(false);
    if (res?.ok) {
      router.push(safeNext(next));
      router.refresh();
    } else {
      setError("The email or password is incorrect, or there were too many attempts. Please try again in a minute.");
      requestAnimationFrame(() => errRef.current?.focus());
    }
  }

  return (
    <form onSubmit={onSubmit} className="form-card" noValidate>
      {error && (
        <div ref={errRef} tabIndex={-1} role="alert" className="error-summary">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="btn wide" type="submit" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const errRef = useRef<HTMLDivElement>(null);

  const [pw, setPw] = useState("");
  const [who, setWho] = useState({ name: "", email: "" });
  const live = pw ? passwordProblem(pw, who) : null; // shown as soon as the person stops typing a bad one

  function showFieldErrors(fe: Record<string, string | undefined>) {
    setFieldErrors(Object.fromEntries(Object.entries(fe).filter(([, v]) => v)) as Record<string, string>);
    const first = (["name", "email", "password"] as const).find((f) => fe[f]);
    if (first) requestAnimationFrame(() => document.getElementById(first)?.focus());
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name"));
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    // Check on the page first: nothing is sent until the form is complete.
    const found = checkSignup({ name, email, password });
    if (Object.keys(found).length) { showFieldErrors(found); return; }
    setBusy(true);
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const data = await res?.json().catch(() => ({}));
      setBusy(false);
      // One message only: beside its field when the problem belongs to a field, otherwise at the top.
      if (data?.fieldErrors && Object.keys(data.fieldErrors).length) showFieldErrors(data.fieldErrors);
      else { setError(data?.error ?? "We could not create your account. Please check your connection and try again."); requestAnimationFrame(() => errRef.current?.focus()); }
      return;
    }
    const login = await signIn("credentials", { redirect: false, email, password });
    setBusy(false);
    if (login?.ok) {
      router.push(safeNext(next));
      router.refresh();
    } else {
      router.push("/login");
    }
  }

  return (
    <form onSubmit={onSubmit} className="form-card" noValidate>
      {error && (
        <div ref={errRef} tabIndex={-1} role="alert" className="error-summary">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="name">Full name</label>
        <input id="name" name="name" type="text" autoComplete="name" required onChange={(e) => setWho((w) => ({ ...w, name: e.target.value }))} aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? "name-err" : undefined} />
        {fieldErrors.name && <span id="name-err" className="field-error">{fieldErrors.name}</span>}
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required onChange={(e) => setWho((w) => ({ ...w, email: e.target.value }))} aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "email-err" : undefined} />
        {fieldErrors.email && <span id="email-err" className="field-error">{fieldErrors.email}</span>}
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!fieldErrors.password} aria-describedby={fieldErrors.password ? "password-err password-hint" : "password-hint"} />
        <span id="password-hint" className="hint" aria-live="polite">{pw && !live ? `Strength: ${passwordStrength(pw)}. ` : ""}At least 10 characters; a few random words joined together work well.</span>
        {fieldErrors.password && <span id="password-err" className="field-error">{fieldErrors.password}</span>}
      </div>
      <button className="btn wide" type="submit" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
    </form>
  );
}
