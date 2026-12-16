import Link from "next/link";
import LocationControl from "./LocationControl";
import UserMenu from "./UserMenu";
import { CartIcon, LogoMark, SearchIcon } from "@/frontend/components/ui/ProductIcon";

export interface HeaderUser { name: string; email: string; role: "CUSTOMER" | "ADMIN" }
interface Props {
  user: HeaderUser | null;
  cartCount: number;
  /** null when the database could not be reached: the location control is then hidden. */
  location: { storeName: string | null; needsPrompt: boolean } | null;
  siteName: string;
}

/** Site header. Pure presentation: the route layer fetches the user, cart count and location and passes them in. */
export default function SiteHeader({ user, cartCount, location, siteName }: Props) {
  return (
    <header className="hdr">
      <div className="in">
        <Link href="/" className="logo" aria-label={`${siteName} home`}><span className="mark"><LogoMark /></span>{siteName}</Link>
        {location && <LocationControl currentName={location.storeName} needsPrompt={location.needsPrompt} cartCount={cartCount} />}
        <form action="/products" role="search" className="search" aria-label="Search products">
          <SearchIcon />
          <label htmlFor="hq" className="visually-hidden">Search products</label>
          <input id="hq" name="q" type="search" placeholder="Search rohu, boneless chicken..." />
        </form>
        <nav className="nav2" aria-label="Main">
          <Link href="/products">Products</Link>
          <Link href="/faq">FAQ</Link>
        </nav>
        <div className="hr">
          <Link href="/cart" className="cartw" aria-label={cartCount ? `Cart, ${cartCount} ${cartCount === 1 ? "pack" : "packs"}` : "Cart"}>
            <CartIcon />{cartCount > 0 && <i className="badge" aria-hidden="true">{cartCount}</i>}
          </Link>
          {user ? (
            <UserMenu name={user.name} email={user.email} isAdmin={user.role === "ADMIN"} />
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/signup" className="btn sm2">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
