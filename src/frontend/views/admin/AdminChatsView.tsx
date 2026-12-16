import Link from "next/link";
import { formatRupees } from "@/shared/format";
import type { TraceRow, TraceStats } from "@/shared/types/chat-traces";

const when = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
const href = (p: { verdict: string | null; mode: string | null; days: number }) => {
  const q = new URLSearchParams();
  if (p.verdict) q.set("verdict", p.verdict);
  if (p.mode) q.set("mode", p.mode);
  if (p.days !== 7) q.set("days", String(p.days));
  return `/admin/chats${q.size ? `?${q}` : ""}`;
};
const VERDICT: Record<string, string> = { ok: "Answered", escalate: "Sent to support", refuse: "Declined" };

export default function AdminChatsView({ rows, stats, verdict, mode, days }: { rows: TraceRow[]; stats: TraceStats; verdict: string | null; mode: string | null; days: number }) {
  const cur = { verdict, mode, days };
  const chip = (label: string, next: Partial<typeof cur>, on: boolean) => <Link key={label} href={href({ ...cur, ...next })} className={on ? "chip on" : "chip"} aria-current={on ? "true" : undefined}>{label}</Link>;
  return (
    <>
      <div className="ttl"><h1>Jinn traces</h1><p>Every chat turn from the last {days === 1 ? "day" : `${days} days`}: what was asked, how Jinn answered, which tools it used, and whether the safety checks changed the reply. Newest first, up to 100.</p></div>
      <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }} role="group" aria-label="Totals for this period">
        <div className="kpi card"><b>{stats.turns}</b><span>Turns ({stats.ai} AI, {stats.basic} basic)</span></div>
        <div className="kpi card"><b>{stats.replaced}</b><span>Replaced by the safety checks</span></div>
        <div className="kpi card"><b>{stats.tickets}</b><span>Support tickets created</span></div>
        <div className="kpi card"><b>{stats.avgMs} ms</b><span>Average time to reply</span></div>
        <div className="kpi card"><b>{formatRupees(stats.costPaise)}</b><span>AI cost estimate ({stats.inputTokens + stats.outputTokens} tokens)</span></div>
      </div>
      <p className="muted" style={{ margin: "14px 0 6px" }}>Show:</p>
      <ul className="chips" aria-label="Filters" style={{ display: "flex", gap: 8, flexWrap: "wrap", listStyle: "none", padding: 0, margin: "0 0 16px" }}>
        {[chip("All", { verdict: null }, !verdict), chip("Answered", { verdict: "ok" }, verdict === "ok"), chip("Sent to support", { verdict: "escalate" }, verdict === "escalate"), chip("Declined", { verdict: "refuse" }, verdict === "refuse"),
          chip("AI mode", { mode: mode === "ai" ? null : "ai" }, mode === "ai"), chip("Basic mode", { mode: mode === "basic" ? null : "basic" }, mode === "basic"),
          chip("1 day", { days: 1 }, days === 1), chip("7 days", { days: 7 }, days === 7), chip("30 days", { days: 30 }, days === 30)].map((c, i) => <li key={i}>{c}</li>)}
      </ul>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>No chat turns match. Open the chat button and ask Jinn something.</p> : (
        <div className="stack">
          {rows.map((r) => (
            <details key={r.id} className="card" style={{ padding: "12px 16px" }}>
              <summary style={{ cursor: "pointer" }}>
                <b>{r.question.length > 90 ? `${r.question.slice(0, 90)}...` : r.question}</b>
                <span className="muted"> — {r.who}, {when(r.at)} · {r.mode === "ai" ? "AI" : "basic"} · {VERDICT[r.verdict] ?? r.verdict} · {r.latencyMs} ms{r.ticketId ? ` · ticket TKT-${r.ticketId}` : ""}</span>
              </summary>
              <dl style={{ margin: "12px 0 0", display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px" }}>
                <dt className="muted">Question</dt><dd style={{ margin: 0 }}>{r.question}</dd>
                <dt className="muted">Reply</dt><dd style={{ margin: 0, whiteSpace: "pre-wrap" }}>{r.reply}</dd>
                <dt className="muted">Understood as</dt><dd style={{ margin: 0 }}>{r.intent}, language {r.lang}</dd>
                <dt className="muted">Sources cited</dt><dd style={{ margin: 0 }}>{r.sources.length ? r.sources.join(", ") : "none"}</dd>
                <dt className="muted">Tools used</dt><dd style={{ margin: 0 }}>{r.tools.length ? r.tools.map((t) => `${t.name} (${t.ms} ms${t.sources.length ? `, returned ${t.sources.join(" ")}` : ""})`).join("; ") : "none (the basic mode reads the same sources directly)"}</dd>
                {r.model && (<><dt className="muted">Model</dt><dd style={{ margin: 0 }}>{r.model}, {r.inputTokens ?? 0} tokens in, {r.outputTokens ?? 0} out</dd></>)}
              </dl>
            </details>
          ))}
        </div>
      )}
    </>
  );
}
