// The packing board (D-197): today's orders to cut and pack, with a weigh-in per item.
export interface PackingItem { id: number; productName: string; cutName: string; orderedNetG: number; pricePerKgPaise: number; packedNetG: number | null; creditPaise: number }
export interface PackingOrder { id: number; status: "CONFIRMED" | "PACKING" | "PACKED"; customer: string; slotLabel: string; slotStart: string; items: PackingItem[]; needsAttention: boolean }
