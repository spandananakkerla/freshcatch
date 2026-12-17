import Link from "next/link";
import CartLines from "@/frontend/components/cart/CartLines";
import OpenLocationButton from "@/frontend/components/layout/OpenLocationButton";
import { formatRupees } from "@/shared/format";
import type { CartView } from "@/shared/types/cart";

export default function CartPageView({ cart, storeName }: { cart: CartView; storeName: string | null }) {
  const t = cart.totals;
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">Cart</span></nav>
      <div className="ttl"><h1>Your cart</h1>{storeName && <p>Delivering from {storeName}. Stock and slots are checked against this store.</p>}</div>

      {cart.lines.length === 0 ? (
        <div className="card pad" style={{ textAlign: "center", padding: "40px 20px", marginTop: 18 }}>
          <h2 style={{ fontSize: 26 }}>Your cart is empty</h2>
          <p className="muted" style={{ margin: "8px 0 16px" }}>Pick something from today&apos;s catch.</p>
          <Link href="/products" className="btn">Browse products</Link>
        </div>
      ) : (
        <div className="grid2" style={{ marginTop: 18 }}>
          <CartLines lines={cart.lines} cleaningFeePaise={cart.cleaningFeePaise} />
          <aside className="card pad sticky" style={{ position: "sticky", top: 90 }} aria-labelledby="sum-h">
            <h2 id="sum-h" style={{ fontSize: 22, marginBottom: 12 }}>Order summary</h2>
            <dl className="sumlist">
              <div><dt>Items ({cart.count} {cart.count === 1 ? "pack" : "packs"})</dt><dd>{formatRupees(t.weightPaise)}</dd></div>
              {t.cleaningPaise > 0 && <div><dt>Clean and scale</dt><dd>{formatRupees(t.cleaningPaise)}</dd></div>}
              <div><dt>Delivery</dt><dd>{storeName ? formatRupees(t.deliveryFeePaise) : "Set location"}</dd></div>
              <div className="tot"><dt>Total</dt><dd>{formatRupees(t.totalPaise)}</dd></div>
            </dl>
            <p className="hint" style={{ margin: "8px 0 12px" }}>The price is fixed when you pay. If we pack a little over your weight, you are not charged more.</p>
            {!storeName ? (
              <div className="status"><p style={{ marginBottom: 10 }}>Set your location to check stock and pick a slot.</p><OpenLocationButton /></div>
            ) : (
              <>
                {t.shortfallPaise > 0 && <p className="status error" role="status">Add {formatRupees(t.shortfallPaise)} more to reach this store&apos;s minimum order of {formatRupees(cart.minOrderPaise)}.</p>}
                {cart.hasIssues && <p className="status error" role="status">Fix the items marked above to continue.</p>}
                {!cart.hasIssues && cart.shortToday.length > 0 && <p className="banner" role="status">Short today: {cart.shortToday.join(", ")}. At checkout choose a slot for tomorrow, or reduce these items to order for today.</p>}
                {cart.canCheckout
                  ? <Link href="/checkout" className="btn cta wide">Proceed to checkout</Link>
                  : <span className="btn wide" aria-disabled="true" style={{ background: "var(--track)", borderColor: "var(--fb)", color: "var(--muted)", cursor: "not-allowed" }}>Proceed to checkout</span>}
              </>
            )}
            <p style={{ marginTop: 12 }}><Link href="/products" className="lk">Continue shopping</Link></p>
          </aside>
        </div>
      )}
    </div>
  );
}
