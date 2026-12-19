import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/backend/db/client";
import { passwordProblem } from "@/shared/rules/password";

// Password reset (D-195). The token is random, sent only inside the outbox email, stored only as a hash, valid for one hour and
// usable once. No email service is connected, so the "email" is a row in the outbox that staff with the right permission can read.

export const RESET_MINUTES = 60;
const MAX_REQUESTS_PER_HOUR = 3; // per account
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export class ResetError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

/** Records a reset email for the account, if there is one. The caller answers the same way whether or not the account exists. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, name: true, email: true } });
  if (!user) return;
  const recent = await prisma.passwordReset.count({ where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
  if (recent >= MAX_REQUESTS_PER_HOUR) return; // quietly: a flood of requests must not flood the outbox
  const token = randomBytes(32).toString("hex");
  await prisma.$transaction([
    prisma.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }), // an older link stops working
    prisma.passwordReset.create({ data: { userId: user.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) } }),
    prisma.emailOutbox.create({ data: {
      toEmail: user.email, userId: user.id, kind: "password_reset", subject: "Reset your FreshCatch password",
      body: `Hello ${user.name.split(" ")[0]},\n\nWe received a request to reset the password of your FreshCatch account. Use the link below within ${RESET_MINUTES} minutes. It works once.\n\n[one-time link]\n\nIf you did not ask for this, you can ignore this email: your password stays as it is.`,
      secretLink: `/reset-password?token=${token}`,
    } }),
  ]);
}

/** Whether a link is still good, so the page can say so before asking for a new password. */
export async function resetTokenValid(token: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(token)) return false;
  const r = await prisma.passwordReset.findUnique({ where: { tokenHash: hash(token) }, select: { usedAt: true, expiresAt: true } });
  return !!r && !r.usedAt && r.expiresAt > new Date();
}

export async function resetPassword(token: string, password: string): Promise<void> {
  if (!/^[0-9a-f]{64}$/.test(token)) throw new ResetError("This link is not valid. Ask for a new one.");
  const r = await prisma.passwordReset.findUnique({ where: { tokenHash: hash(token) }, include: { user: { select: { id: true, name: true, email: true } } } });
  if (!r || r.usedAt || r.expiresAt <= new Date()) throw new ResetError("This link has expired or was already used. Ask for a new one.", 410);
  const problem = passwordProblem(password, { name: r.user.name, email: r.user.email });
  if (problem) throw new ResetError(problem);
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: r.user.id }, data: { passwordHash } }),
    prisma.passwordReset.updateMany({ where: { userId: r.user.id, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.emailOutbox.create({ data: { toEmail: r.user.email, userId: r.user.id, kind: "password_changed", subject: "Your FreshCatch password was changed", body: `Hello ${r.user.name.split(" ")[0]},\n\nThe password of your FreshCatch account was just changed. If this was not you, ask for a reset again and tell us through the support chat.` } }),
  ]);
}
