import { prisma } from "@/backend/db/client";
import { auditChanges, auditLabel, auditLink, entityLabel } from "@/shared/rules/audit-view";
import type { AdminAuditRow } from "@/shared/types/admin";

/** The newest admin changes first, written in words (D-187). The log is shared by all admins: every admin edits the shared catalogue. */
export async function getAuditRows(limit: number): Promise<{ rows: AdminAuditRow[]; total: number }> {
  const [total, rows] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({ orderBy: { id: "desc" }, take: limit }),
  ]);
  return {
    total,
    rows: rows.map((r) => ({
      id: r.id,
      at: r.at.toISOString(),
      actor: r.actor,
      action: r.action,
      label: auditLabel(r.action),
      what: entityLabel(r.entity, r.entityId),
      link: auditLink(r.entity, r.entityId),
      changes: auditChanges(r.before, r.after),
    })),
  };
}
