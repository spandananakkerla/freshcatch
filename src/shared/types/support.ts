// Data shapes for the customer's support tickets.
export type TicketStatusKey = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface TicketSummary {
  id: number;
  summary: string;
  category: string;
  status: TicketStatusKey;
  orderId: number | null;
  createdAt: Date;
}

export interface AccountProfile {
  name: string;
  email: string;
  phone: string | null;
  memberSince: Date;
  orderCount: number;
}
