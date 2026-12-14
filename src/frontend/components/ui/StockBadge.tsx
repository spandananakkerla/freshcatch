import type { StockState } from "@/shared/types/catalogue";

// Status is conveyed by text, never by colour alone.
export default function StockBadge({ state }: { state: StockState }) {
  if (state === "SOLD_OUT") return <span className="pill bad"><i />Sold out for today</span>;
  if (state === "LOW") return <span className="pill warn"><i />Low stock</span>;
  if (state === "UNKNOWN") return <span className="pill info"><i />Set location to see stock</span>;
  return <span className="pill ok"><i />In stock</span>;
}
