import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { cache } from "react";
import { authOptions } from "@/backend/auth/options";
import { prisma } from "@/backend/db/client";

/**
 * The logged-in user, checked against the database. A login cookie can outlive its account (a reset database,
 * a deleted user), so a session whose user no longer exists counts as logged out instead of failing later with
 * a foreign-key error. The role also comes from the database, so a role change applies immediately.
 */
export const getCurrentUser = cache(async () => {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, phone: true, role: true, adminLevel: true, adminActive: true } });
  return user;
});

export async function requireUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role !== "ADMIN" || !user.adminActive) redirect("/"); // a deactivated admin is treated like a customer (D-192)
  return user;
}
