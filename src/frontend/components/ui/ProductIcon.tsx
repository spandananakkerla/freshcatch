import type { CategoryKey } from "@/shared/labels";

// Themeable SVG icons (D-069). Colours come from the active theme's CSS variables
// (--icon-ink, --icon-tail, --icon-outline), so every theme restyles them without new files.
export type IconKind = "fish" | "chicken" | "mutton" | "prawn";
export type IconMode = "line" | "fill";

export const kindForCategory = (c: CategoryKey): IconKind =>
  c === "FISH" ? "fish" : c === "CHICKEN" ? "chicken" : c === "MUTTON" ? "mutton" : "prawn";

const FILL: Record<IconKind, { a: string; b: string; c: string }> = {
  fish: { a: "#ffffff", b: "var(--icon-tail)", c: "#ffffff" },
  chicken: { a: "#C66A1F", b: "#F1A557", c: "#ffffff" },
  mutton: { a: "#B5483F", b: "#E48A82", c: "#ffffff" },
  prawn: { a: "#E5603E", b: "#F5B7A0", c: "#ffffff" },
};

export default function ProductIcon({ kind, mode = "line", size = 30 }: { kind: IconKind; mode?: IconMode; size?: number }) {
  const line = mode === "line";
  const ink = line ? "var(--icon-ink)" : "var(--icon-outline)";
  const sw = line ? 2.6 : 4;
  const col = FILL[kind];
  const F = (c: string) => (line ? "none" : c);
  const st = { stroke: ink, strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false">
      {kind === "fish" && (
        <>
          <path d="M96 60 L114 40 L114 80 Z" style={{ ...st, fill: F(col.b) }} />
          <path d="M14 60 C32 28 78 28 98 60 C78 92 32 92 14 60 Z" style={{ ...st, fill: F(col.a) }} />
          <path d="M52 44 Q60 60 52 76" style={st} />
          <circle cx="32" cy="56" r="4" style={{ fill: ink }} />
        </>
      )}
      {kind === "chicken" && (
        <>
          <path d="M92 98 L62 68" style={{ stroke: line ? ink : col.c, strokeWidth: line ? sw : 9, strokeLinecap: "round" }} />
          <circle cx="97" cy="97" r="7" style={{ ...st, fill: F(col.c) }} />
          <circle cx="102" cy="90" r="6" style={{ ...st, fill: F(col.c) }} />
          <path d="M26 44 C24 20 58 12 76 28 C92 44 82 66 62 74 C46 80 32 68 28 56 C27 52 26 48 26 44 Z" style={{ ...st, fill: F(col.a) }} />
        </>
      )}
      {kind === "mutton" && (
        <>
          <path d="M56 36 L48 14" style={{ stroke: line ? ink : col.c, strokeWidth: line ? sw : 9, strokeLinecap: "round" }} />
          <circle cx="46" cy="11" r="6.5" style={{ ...st, fill: F(col.c) }} />
          <circle cx="54" cy="9" r="5.5" style={{ ...st, fill: F(col.c) }} />
          <path d="M22 72 C14 48 34 28 60 30 C86 32 100 54 90 72 C80 90 36 92 22 72 Z" style={{ ...st, fill: F(col.a) }} />
          <ellipse cx="58" cy="58" rx="21" ry="14" style={{ fill: F(col.b), stroke: line ? ink : "none", strokeWidth: sw }} />
        </>
      )}
      {kind === "prawn" && (
        <>
          <path d="M26 88 C12 52 44 22 80 32 C100 38 98 66 82 68" style={{ stroke: line ? ink : col.a, strokeWidth: line ? sw : 16, strokeLinecap: "round" }} />
          <path d="M16 96 L30 84 L36 100 Z" style={{ ...st, fill: F(col.b) }} />
          <path d="M80 70 C84 82 78 94 66 98" style={st} />
          <path d="M96 30 C104 22 110 22 114 26" style={st} />
          <circle cx="90" cy="40" r="3.5" style={{ fill: ink }} />
        </>
      )}
    </svg>
  );
}

export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden="true" focusable="false">
      <path d="M2 13c3-6 11-6 15 0-4 6-12 6-15 0Z" fill="var(--onBrand)" />
      <path d="M16 13l7-5.5v11L16 13Z" fill="var(--icon-tail-on-brand, #E7C7B9)" />
      <circle cx="7" cy="12" r="1.3" fill="var(--brand)" />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}
export function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </svg>
  );
}
export function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 4h2l2.4 11h10l2-8H7" />
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="17" cy="20" r="1.5" />
    </svg>
  );
}
export function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}
