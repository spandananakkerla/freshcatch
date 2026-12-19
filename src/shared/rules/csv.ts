// A safe CSV writer for the stock downloads (D-196). Cells are quoted when needed, and a cell that starts with = + - or @ gets a
// leading apostrophe so a spreadsheet never runs it as a formula (CSV injection).

export function csvCell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number | null | undefined>>): string {
  return `﻿${[header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")}\r\n`; // BOM so Excel reads rupee signs and accents
}
