"use client";

/** Opens the browser's print dialog, which also offers "Save as PDF". */
export default function PrintButton() {
  return <button type="button" className="btn" onClick={() => window.print()}>Print or save as PDF</button>;
}
