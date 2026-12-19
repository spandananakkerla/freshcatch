import { prisma } from "@/backend/db/client";
import type { OutboxRow } from "@/shared/types/outbox";

/** The recorded emails, newest first. A one-time link leaves the server only when `showSecrets` is true (D-195). */
export async function listOutbox(limit: number, showSecrets: boolean): Promise<{ rows: OutboxRow[]; total: number }> {
  const [total, rows] = await Promise.all([prisma.emailOutbox.count(), prisma.emailOutbox.findMany({ orderBy: { id: "desc" }, take: limit })]);
  return { total, rows: rows.map((r) => ({ id: r.id, createdAt: r.createdAt, toEmail: r.toEmail, subject: r.subject, body: r.body, kind: r.kind, hasLink: r.secretLink !== null, link: showSecrets ? r.secretLink : null })) };
}
