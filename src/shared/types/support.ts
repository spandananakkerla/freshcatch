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

export type MessageAuthorKey = "USER" | "AGENT_BOT" | "STAFF";
export type TicketPriorityKey = "LOW" | "NORMAL" | "HIGH";
export type TicketSourceKey = "AGENT" | "AGENT_FALLBACK" | "USER" | "BUTCHER_STATION";

export const TICKET_STATUS_LABEL: Record<TicketStatusKey, string> = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved", CLOSED: "Closed" };
export const TICKET_PRIORITY_LABEL: Record<TicketPriorityKey, string> = { LOW: "Low", NORMAL: "Normal", HIGH: "High" };

/** Who raised a ticket, in words a person reads. */
export const TICKET_SOURCE_LABEL: Record<TicketSourceKey, string> = { AGENT: "Jinn (AI)", AGENT_FALLBACK: "Jinn (basic mode)", USER: "Customer", BUTCHER_STATION: "Butcher station" };

export interface TicketMessageView { id: number; author: MessageAuthorKey; body: string; at: Date }

/** One ticket with its whole conversation, for the customer who owns it or for an admin. */
export interface TicketDetail {
  id: number;
  summary: string;
  category: string;
  priority: TicketPriorityKey;
  status: TicketStatusKey;
  source: TicketSourceKey;
  orderId: number | null;
  createdAt: Date;
  customerName: string | null;
  customerEmail: string | null;
  messages: TicketMessageView[];
}

export interface AdminTicketRow {
  id: number;
  summary: string;
  category: string;
  priority: TicketPriorityKey;
  status: TicketStatusKey;
  source: TicketSourceKey;
  customerName: string | null;
  createdAt: Date;
  lastActivity: Date;
  messageCount: number;
}
