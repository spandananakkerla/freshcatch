"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// `head: true` entries are for head admins only (D-188); a store admin does not see them.
const ITEMS: Array<{ href: string; label: string; exact?: boolean; head?: boolean }> = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/support", label: "Support tickets" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/stock", label: "Daily stock" },
  { href: "/admin/products", label: "Products", head: true },
  { href: "/admin/categories", label: "Categories", head: true },
  { href: "/admin/settings", label: "Slots and settings", head: true },
  { href: "/admin/chats", label: "Jinn traces", head: true },
  { href: "/admin/team", label: "Team and roles", head: true },
  { href: "/admin/activity", label: "Activity log", head: true },
];

export default function AdminNav({ level = "HEAD" }: { level?: "HEAD" | "STORE" }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections">
      {ITEMS.filter((i) => level === "HEAD" || !i.head).map((i) => {
        const on = i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/");
        return <Link key={i.href} href={i.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>{i.label}</Link>;
      })}
    </nav>
  );
}
