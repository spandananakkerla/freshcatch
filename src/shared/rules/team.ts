// Rules for changing who is an admin and which role they hold (D-189, D-190). Pure code; the server applies them inside the
// same database step as the change.

export interface TeamChange {
  actorId: number; // the admin making the change
  actorIsOwner: boolean;
  targetId: number; // the account being changed
  targetIsOwner: boolean; // the target holds the Owner role now
  ownerCount: number; // Owners now
  /** What the target becomes: true = Owner, false = another role, null = admin access removed. */
  newIsOwner: boolean | null;
  storeCount: number; // stores they will be assigned to
}

/** Why the change cannot be made, in plain words, or null when it is allowed. */
export function teamChangeProblem(c: TeamChange): string | null {
  if (c.actorId === c.targetId) return "You cannot change your own role or stores. Ask another owner to do it.";
  if ((c.targetIsOwner || c.newIsOwner === true) && !c.actorIsOwner) return "Only an owner can give, change or remove the Owner role.";
  if (c.targetIsOwner && c.newIsOwner !== true && c.ownerCount <= 1) return "There must always be at least one owner.";
  if (c.newIsOwner === false && c.storeCount < 1) return "Everyone except an owner needs at least one store.";
  return null;
}
