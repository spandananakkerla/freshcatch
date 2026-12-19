"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/support", label: "Support tickets" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/stock", label: "Daily stock" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/settings", label: "Slots and settings" },
  { href: "/admin/chats", label: "Jinn traces" },
  { href: "/admin/activity", label: "Activity log" },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections">
      {ITEMS.map((i) => {
        const on = i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/");
        return <Link key={i.href} href={i.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>{i.label}</Link>;
      })}
    </nav>
  );
}
