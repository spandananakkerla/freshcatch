import Link from "next/link";
import BoardRow, { BoardHead } from "@/frontend/components/ui/BoardRow";
import OpenLocationButton from "@/frontend/components/layout/OpenLocationButton";
import LocationRequired from "@/frontend/components/layout/LocationRequired";
import CookingBox from "@/frontend/components/product/CookingBox";
import ProductIcon, { kindForCategory } from "@/frontend/components/ui/ProductIcon";
import { CATEGORY_LABELS, TAG_LABELS, type CategoryKey, type TagKey } from "@/shared/labels";
import type { ProductView } from "@/shared/types/catalogue";
import type { SlotDays } from "@/shared/types/slots";

const CATS = Object.keys(CATEGORY_LABELS) as CategoryKey[];
const OCCASIONS: TagKey[] = ["BIRYANI", "CURRY", "GRILL_BBQ", "HIGH_PROTEIN_KETO"];
const places = (n: number) => `${n} ${n === 1 ? "place" : "places"} left`;

interface Props {
  storeName: string | null;
  slots: SlotDays | null;
  products: ProductView[];
  selectedCategory: CategoryKey | null;
  dbDown: boolean;
  loggedIn: boolean;
}

export default function HomeView({ storeName, slots, products, selectedCategory: cat, dbDown, loggedIn }: Props) {
  const board = (cat ? products.filter((p) => p.category === cat) : products).slice(0, 8);
  const inStock = (c: CategoryKey) => products.filter((p) => p.category === c && p.stockState !== "SOLD_OUT").length;
  const total = (c: CategoryKey) => products.filter((p) => p.category === c).length;

  return (
    <>
      <section className="hero2" aria-labelledby="hero-title">
        <div className="in"><div className="hero2in">
          <div>
            <p className="eyebrow">Fresh. Cut to order. Today.</p>
            <h1 id="hero-title">Fresh fish, chicken and mutton, delivered today</h1>
            <p className="lede">Pick your cut and the exact weight. We cut it after you order and bring it in the same-day slot you choose.</p>
            <div className="hchips">
              {storeName && <span className="hchip">{storeName}</span>}
              {slots?.next && <span className="hchip">Next slot: {slots.next.day === "tomorrow" ? "Tomorrow " : ""}{slots.next.slot.label} · {places(slots.next.slot.placesLeft)}</span>}
            </div>
            <div className="fx">
              {storeName ? <a href="#board" className="btn cta">See today&apos;s board</a> : <OpenLocationButton className="btn cta" />}
              <Link href="/faq" className="btn onhero">How it works</Link>
            </div>
          </div>
          <div className="slotpanel" id="slots" style={{ scrollMarginTop: 90 }}>
            <h3>Delivery slots</h3>
            {slots ? (
              <>
                {(() => {
                  const today = slots.days[0];
                  const tomorrow = slots.days[1];
                  const shown = today.hasOpen ? today : tomorrow;
                  return (
                    <>
                      <p className="sm" style={{ opacity: 0.92 }}>
                        {today.hasOpen ? "A slot closes when it is full. You choose yours at checkout." : "Today's slots are over. You can order for tomorrow."}
                      </p>
                      <ul className="slots">
                        {shown.slots.map((s) => (
                          <li key={s.templateId} className={`slt${s.status !== "OPEN" ? " full" : ""}${slots.next?.slot.templateId === s.templateId && slots.next.day === shown.key ? " on" : ""}`}>
                            {s.label}
                            <small>{s.status === "FULL" ? "Full" : s.status === "CLOSED" ? "Closed" : places(s.placesLeft)}</small>
                          </li>
                        ))}
                      </ul>
                      {today.hasOpen && tomorrow.hasOpen && <p className="sm" style={{ opacity: 0.85, marginTop: 8 }}>Tomorrow&apos;s slots open for booking too.</p>}
                    </>
                  );
                })()}
              </>
            ) : (
              <p className="sm" style={{ opacity: 0.92 }}>Slots depend on your area. Set your location to see today&apos;s delivery slots.</p>
            )}
          </div>
        </div></div>
      </section>

      <div className="in page">
        {dbDown ? (
          <p className="status error">The product catalogue is not available right now. Please try again shortly.</p>
        ) : !storeName ? (
          <div id="board"><LocationRequired title="Today's Catch Board" text="What landed this morning and how much is left depends on your area. Set your location to see it." /></div>
        ) : (
          <>
          <CookingBox loggedIn={loggedIn} />
          <section id="board" aria-labelledby="board-title">
            <div className="sechead">
              <div>
                <h2 id="board-title" style={{ fontSize: 32 }}>Today&apos;s Catch Board</h2>
                <p className="muted">Know when it landed. What you see is what is left today.</p>
              </div>
              <span className="upd">{storeName}</span>
            </div>
            <ul className="chips" aria-label="Filter the board by category">
              <li><Link href="/" className={`chip${!cat ? " on" : ""}`} aria-current={!cat ? "true" : undefined}>All</Link></li>
              {CATS.map((c) => (
                <li key={c}><Link href={`/?category=${c}`} className={`chip${cat === c ? " on" : ""}`} aria-current={cat === c ? "true" : undefined}>{CATEGORY_LABELS[c]}</Link></li>
              ))}
            </ul>
            {board.length === 0 ? (
              <p className="status">Nothing is on the board for this choice yet. New stock arrives in the morning.</p>
            ) : (
              <div className="card" style={{ overflow: "hidden" }}>
                <BoardHead />
                <ul>{board.map((p) => <BoardRow key={p.id} p={p} />)}</ul>
              </div>
            )}
            <p style={{ marginTop: 14 }}><Link href="/products" className="btn out">See all products</Link></p>
          </section>
          </>
        )}

        <ul className="trust" aria-label="Why you can trust FreshCatch">
          <li><ProductIcon kind="chicken" size={26} /> Cut after you order</li>
          <li><ProductIcon kind="fish" size={26} /> Chilled at 0–4 °C</li>
          <li><ProductIcon kind="prawn" size={26} /> Weighed, shown on your order</li>
        </ul>

        <section className="cook" style={{ marginTop: 30 }} aria-labelledby="cook-title">
          <h2 id="cook-title">What are we cooking today?</h2>
          <ul className="occ">
            {OCCASIONS.map((t) => <li key={t}><Link href={`/products?tag=${t}`}>{TAG_LABELS[t]}</Link></li>)}
          </ul>
          <p>Pick an occasion to see what suits it. Items are filtered by what is in stock at your store.</p>
        </section>

        <section className="sec" aria-labelledby="cats-title">
          <h2 id="cats-title">Shop by category</h2>
          <ul className="cats4">
            {CATS.map((c) => (
              <li key={c}>
                <Link href={`/products?category=${c}`} className="card cat4">
                  <div className="pic"><ProductIcon kind={kindForCategory(c)} mode="fill" size={64} /></div>
                  <h3>{CATEGORY_LABELS[c]}</h3>
                  <p>{dbDown ? "Browse" : storeName ? `${total(c)} items · ${inStock(c)} in stock` : "Set location to see stock"}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
