import Link from "next/link";
import type { ProductView } from "@/shared/types/catalogue";
import { formatRupees } from "@/shared/format";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import { ProductThumb } from "@/frontend/components/ui/ProductImage";

export function formatLanded(d: Date | null): string {
  if (!d) return "Not landed today";
  return new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\s?([ap])m/i, (_, x: string) => ` ${x.toUpperCase()}M`);
}

function leftText(p: ProductView): string {
  if (p.stockState === "UNKNOWN") return "Set location";
  if (p.stockState === "SOLD_OUT") return "Sold out";
  const kg = (p.leftNetG / 1000).toFixed(p.leftNetG < 10000 ? 1 : 0).replace(/\.0$/, "");
  return p.stockState === "LOW" ? `Only ${kg} kg` : `${kg} kg left`;
}

/** One row of the Today's Catch Board. The whole row opens the product page, so there is no Add button (D-060). */
export default function BoardRow({ p }: { p: ProductView }) {
  const low = p.stockState === "LOW" || p.stockState === "SOLD_OUT";
  const landed = formatLanded(p.landedAt);
  return (
    <li className="tr v2">
      <span className="ib"><ProductThumb slug={p.slug} category={p.category} name={p.name} images={p.images} /></span>
      <div className="nm">
        <b><Link href={`/products/${p.slug}`}>{p.name}</Link></b>
        <span>{[p.origin, p.landedAt ? `landed ${landed}` : null].filter(Boolean).join(" · ") || " "}</span>
      </div>
      <span className="landed">{landed}</span>
      <div className={`bar${low ? " low" : ""}`}>
        <i><s style={{ width: `${p.leftPct}%` }} /></i>
        <span title="Net weight you can buy, after trimming, for the best-yield cut. Other cuts use more stock per kg.">{leftText(p)}</span>
      </div>
      <span className="pr">from {formatRupees(p.fromPricePerKgPaise)}</span>
      <span className="go">
        {p.stockState === "SOLD_OUT"
          ? <Link href={`/products/${p.slug}`} className="btn sm2 out">View</Link>
          : <Link href={`/products/${p.slug}`} className="lk">Choose cut ›</Link>}
      </span>
    </li>
  );
}

export function BoardHead() {
  return (
    <div className="tr th" aria-hidden="true">
      <span /><span>Item</span><span>Landed</span><span>Left today (net)</span><span>From per kg</span><span />
    </div>
  );
}
