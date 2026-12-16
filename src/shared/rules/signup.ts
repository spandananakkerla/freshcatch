// What a sign-up needs, checked on the page before anything is sent and again on the server (D-090, D-091).
import { passwordProblem } from "@/shared/rules/password";

export type SignupField = "name" | "email" | "password";

export function checkSignup(v: { name: string; email: string; password: string }): Partial<Record<SignupField, string>> {
  const out: Partial<Record<SignupField, string>> = {};
  if (v.name.trim().length < 2) out.name = "Please enter your name (at least 2 characters).";
  if (!v.email.trim()) out.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) out.email = "That email address does not look right. Please check it.";
  const pw = v.password ? passwordProblem(v.password, v) : "Please choose a password.";
  if (pw) out.password = pw;
  return out;
}
