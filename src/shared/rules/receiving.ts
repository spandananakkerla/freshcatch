// Quality check when goods arrive (D-201). Fresh meat and fish are chilled at 0 to 4 degrees C (the shop's own promise); a delivery warmer
// than that needs a note, and one above 8 degrees cannot be accepted. Weights are grams as received (before trimming).

export const CHILLED_MAX_C = 4;
export const REJECT_ABOVE_C = 8;
export type Quality = "OK" | "BORDERLINE" | "REJECTED";
export const QUALITY_LABEL: Record<Quality, string> = { OK: "Passed", BORDERLINE: "Passed with a note", REJECTED: "Rejected" };

export interface ReceivingInput { weighedG: number; rejectedG: number; tempC: number | null; quality: Quality; rejectReason: string; note: string }

/** What the quality should start as for this temperature, so the person only changes it when they judge differently. */
export function suggestQuality(tempC: number | null): Quality {
  if (tempC === null) return "OK";
  if (tempC > REJECT_ABOVE_C) return "REJECTED";
  return tempC > CHILLED_MAX_C ? "BORDERLINE" : "OK";
}

/** Why this delivery cannot be recorded as typed, in plain words, or null when it is fine. */
export function receivingProblem(i: ReceivingInput): string | null {
  if (!Number.isInteger(i.weighedG) || i.weighedG < 100 || i.weighedG > 500_000) return "Enter the weight that arrived, from 0.1 kg to 500 kg.";
  if (!Number.isInteger(i.rejectedG) || i.rejectedG < 0 || i.rejectedG > i.weighedG) return "The rejected weight cannot be more than what arrived.";
  if (i.tempC === null || !Number.isFinite(i.tempC) || i.tempC < -30 || i.tempC > 40) return "Enter the temperature of the delivery on arrival, in degrees C.";
  if (i.tempC > REJECT_ABOVE_C && !(i.quality === "REJECTED" && i.rejectedG === i.weighedG)) return `A delivery warmer than ${REJECT_ABOVE_C} degrees C cannot be accepted: reject all of it.`;
  if (i.quality === "REJECTED" && i.rejectedG !== i.weighedG) return "A rejected delivery means all of it is rejected: set the rejected weight to the full weight.";
  if (i.quality !== "REJECTED" && i.rejectedG === i.weighedG) return "Everything is rejected, so the quality must be Rejected.";
  if ((i.quality === "REJECTED" || i.rejectedG > 0) && i.rejectReason.trim().length < 3) return "Give a reason for what was rejected.";
  if (i.tempC > CHILLED_MAX_C && i.quality === "OK") return `A delivery warmer than ${CHILLED_MAX_C} degrees C cannot be marked as fully passed.`;
  if ((i.quality === "BORDERLINE" || i.tempC > CHILLED_MAX_C) && i.quality !== "REJECTED" && i.note.trim().length < 3) return `Add a note: the delivery is ${i.tempC > CHILLED_MAX_C ? `warmer than ${CHILLED_MAX_C} degrees C` : "passed with a concern"}.`;
  return null;
}
