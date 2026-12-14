import bcrypt from "bcryptjs";
import { prisma } from "@/backend/db/client";

export type RegisterResult = { ok: true } | { ok: false; reason: "EMAIL_TAKEN" };

export async function registerUser(input: { name: string; email: string; password: string }): Promise<RegisterResult> {
  if (await prisma.user.findUnique({ where: { email: input.email } })) return { ok: false, reason: "EMAIL_TAKEN" };
  const passwordHash = await bcrypt.hash(input.password, 10);
  await prisma.user.create({ data: { name: input.name, email: input.email, passwordHash, role: "CUSTOMER" } });
  return { ok: true };
}
