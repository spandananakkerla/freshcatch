// Charts for the admin dashboard, drawn with plain SVG and HTML (no chart library), like the Tea Trail dashboard (D-191).
// Every chart has a text label, hover titles, and its numbers in a table underneath (the table is the accessible version).
import type { ReactNode } from "react";

const SERIES = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300"]; // categorical colours, fixed order
const OTHER = "#b4b2a9";

/** Rounds the top of an axis up to a clean number with about four steps. */
export function niceScale(max: number): { top: number; step: number } {
  if (max <= 0) return { top: 1, step: 1 };
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? pow * 10;
  return { top: Math.ceil(max / step) * step, step };
}

export function ChartCard({ title, subtitle, children, wide }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  return (
    <figure className="card pad" style={{ margin: 0, gridColumn: wide ? "1 / -1" : undefined }}>
      <figcaption><b>{title}</b>{subtitle ? <span className="muted" style={{ display: "block", fontSize: 13 }}>{subtitle}</span> : null}</figcaption>
      <div style={{ marginTop: 12 }}>{children}</div>
    </figure>
  );
}

/** One bar per day. `value` is in the unit the chart shows; `fmt` writes it as text. */
export function ColumnChart({ points, fmt, label }: { points: Array<{ label: string; value: number }>; fmt: (v: number) => string; label: string }) {
  const W = 640, H = 210, L = 52, B = 26, T = 8, R = 8;
  const max = Math.max(...points.map((p) => p.value), 0);
  const { top, step } = niceScale(max);
  const bw = (W - L - R) / Math.max(points.length, 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const every = Math.ceil(points.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ width: "100%", height: "auto", display: "block" }}>
      {ticks.map((t) => (<g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="currentColor" opacity={0.15} /><text x={L - 6} y={y(t) + 4} fontSize="11" textAnchor="end" fill="currentColor" opacity={0.7}>{fmt(t)}</text></g>))}
      {points.map((p, i) => (
        <g key={p.label}>
          <rect x={L + i * bw + bw * 0.15} width={bw * 0.7} y={y(p.value)} height={Math.max(0, H - B - y(p.value))} rx={2} fill={SERIES[0]}><title>{`${p.label}: ${fmt(p.value)}`}</title></rect>
          {i % every === 0 && <text x={L + i * bw + bw / 2} y={H - 8} fontSize="11" textAnchor="middle" fill="currentColor" opacity={0.7}>{p.label}</text>}
        </g>
      ))}
    </svg>
  );
}

/** Horizontal bars, largest first, with the number at the end of each. */
export function RankedBars({ rows, fmt, label }: { rows: Array<{ name: string; value: number; extra?: string }>; fmt: (v: number) => string; label: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (rows.length === 0) return <p className="muted">Nothing in this period.</p>;
  return (
    <ul aria-label={label} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {rows.map((r, i) => (
        <li key={r.name} title={r.extra ? `${r.name}: ${fmt(r.value)} · ${r.extra}` : `${r.name}: ${fmt(r.value)}`}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span>{r.name}</span><b>{fmt(r.value)}</b></div>
          <div style={{ background: "rgba(128,128,128,.18)", borderRadius: 6, height: 10, marginTop: 3 }}><div style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, height: 10, borderRadius: 6, background: SERIES[i % SERIES.length] }} /></div>
          {r.extra && <span className="muted" style={{ fontSize: 12 }}>{r.extra}</span>}
        </li>
      ))}
    </ul>
  );
}

/** One bar split into shares, with a legend (for a few categories). */
export function SegmentedBar({ rows, fmt, label }: { rows: Array<{ name: string; value: number }>; fmt: (v: number) => string; label: string }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  if (total <= 0) return <p className="muted">Nothing in this period.</p>;
  return (
    <div role="img" aria-label={label}>
      <div style={{ display: "flex", height: 22, borderRadius: 8, overflow: "hidden", background: OTHER }}>
        {rows.map((r, i) => <div key={r.name} title={`${r.name}: ${fmt(r.value)} (${Math.round((r.value / total) * 100)}%)`} style={{ width: `${(r.value / total) * 100}%`, background: SERIES[i % SERIES.length] }} />)}
      </div>
      <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "flex", gap: 14, flexWrap: "wrap", fontSize: 14 }}>
        {rows.map((r, i) => <li key={r.name}><span aria-hidden="true" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: SERIES[i % SERIES.length], marginRight: 6 }} />{r.name} <b>{Math.round((r.value / total) * 100)}%</b> <span className="muted">({fmt(r.value)})</span></li>)}
      </ul>
    </div>
  );
}
