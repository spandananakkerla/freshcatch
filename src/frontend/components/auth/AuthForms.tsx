"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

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

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: String(form.get("name")), email, password }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setBusy(false);
      setError(data.error ?? "Sign-up failed. Please try again.");
      setFieldErrors(data.fieldErrors ?? {});
      requestAnimationFrame(() => errRef.current?.focus());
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
        <input id="name" name="name" type="text" autoComplete="name" required aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? "name-err" : undefined} />
        {fieldErrors.name && <span id="name-err" className="field-error">{fieldErrors.name}</span>}
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "email-err" : undefined} />
        {fieldErrors.email && <span id="email-err" className="field-error">{fieldErrors.email}</span>}
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} aria-invalid={!!fieldErrors.password} aria-describedby={fieldErrors.password ? "password-err password-hint" : "password-hint"} />
        <span id="password-hint" className="hint">At least 10 characters.</span>
        {fieldErrors.password && <span id="password-err" className="field-error">{fieldErrors.password}</span>}
      </div>
      <button className="btn wide" type="submit" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
    </form>
  );
}
