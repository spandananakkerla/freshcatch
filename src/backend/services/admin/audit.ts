import { prisma } from "@/backend/db/client";
import type { Tx } from "@/backend/services/stock";

/** Every admin change is recorded with who did it and what it was before and after. */
export async function audit(db: Tx | typeof prisma, actor: string, action: string, entity: string, entityId: number | string, before?: unknown, after?: unknown) {
  await db.auditLog.create({
    data: { actor, action, entity, entityId: String(entityId), before: (before ?? undefined) as never, after: (after ?? undefined) as never },
  });
}
