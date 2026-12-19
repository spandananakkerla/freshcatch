// Rules for changing who is an admin (D-189). Pure code; the server applies them inside the same step as the change.

export type AdminLevelKey = "HEAD" | "STORE";

export interface TeamChange {
  actorId: number; // the head admin making the change
  targetId: number; // the account being changed
  targetIsHead: boolean; // the target is a head admin now
  headCount: number; // head admins now
  /** What the target becomes: HEAD, STORE, or null to remove their admin access. */
  newLevel: AdminLevelKey | null;
  storeCount: number; // stores they will be assigned to
}

/** Why the change cannot be made, in plain words, or null when it is allowed. */
export function teamChangeProblem(c: TeamChange): string | null {
  const losesHead = c.targetIsHead && c.newLevel !== "HEAD";
  if (c.actorId === c.targetId && (losesHead || c.newLevel === null)) return "You cannot lower or remove your own access. Ask another head admin to do it.";
  if (losesHead && c.headCount <= 1) return "There must always be at least one head admin.";
  if (c.newLevel === "STORE" && c.storeCount < 1) return "A store admin needs at least one store.";
  return null;
}
