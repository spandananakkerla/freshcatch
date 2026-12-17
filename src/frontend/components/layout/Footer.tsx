import Link from "next/link";
import { LogoMark } from "@/frontend/components/ui/ProductIcon";

export default function SiteFooter({ siteName, showDemoNote }: { siteName: string; showDemoNote: boolean }) {
  return (
    <footer className="foot">
      <div className="in">
        <div className="r">
          <Link href="/" className="logo" aria-label={`${siteName} home`} style={{ color: "var(--chalk)" }}><span className="mark"><LogoMark /></span>{siteName}</Link>
          <nav aria-label="Footer">
            <Link href="/products">Products</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/about">About</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/accessibility">Accessibility</Link>
          </nav>
        </div>
        <p>&copy; {new Date().getFullYear()} {siteName}</p>
        {showDemoNote && <p>{siteName} is a demo project. Stores, orders, payments and trust claims shown here are fictional samples.</p>}
      </div>
    </footer>
  );
}
