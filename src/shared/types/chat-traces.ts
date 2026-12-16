export interface TraceRow {
  id: number;
  at: string; // ISO
  mode: string;
  lang: string;
  intent: string;
  verdict: string;
  question: string;
  reply: string;
  tools: { name: string; ms: number; sources: string[] }[];
  sources: string[];
  ticketId: number | null;
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  latencyMs: number;
  who: string; // the customer's name, or "Guest"
}

export interface TraceStats {
  turns: number;
  ai: number;
  basic: number;
  replaced: number; // replies the safety checks replaced
  tickets: number;
  avgMs: number;
  inputTokens: number;
  outputTokens: number;
  costPaise: number;
}
