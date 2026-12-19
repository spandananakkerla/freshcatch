"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { PAGE_PERMISSION } from "@/shared/rules/permissions";

// An entry shows only when the admin's role holds the permission its page needs (PAGE_PERMISSION, D-190).
const ITEMS: Array<{ href: string; label: string; exact?: boolean }> = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/packing", label: "Packing" },
  { href: "/admin/finance", label: "Payments and GST" },
  { href: "/admin/support", label: "Support tickets" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/stock", label: "Daily stock" },
  { href: "/admin/receiving", label: "Receiving" },
  { href: "/admin/suppliers", label: "Suppliers" },
  { href: "/admin/purchasing", label: "Purchase orders" },
  { href: "/admin/reorder", label: "Reorder" },
  { href: "/admin/price-history", label: "Price history" },
  { href: "/admin/pricing", label: "Pricing check" },
  { href: "/admin/supplier-performance", label: "Supplier scores" },
  { href: "/admin/payables", label: "Supplier invoices" },
  { href: "/admin/trace", label: "Traceability" },
  { href: "/admin/wastage", label: "Wastage" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/settings", label: "Slots and settings" },
  { href: "/admin/chats", label: "Jinn traces" },
  { href: "/admin/team", label: "Team and roles" },
  { href: "/admin/outbox", label: "Emails" },
  { href: "/admin/activity", label: "Activity log" },
];

export default function AdminNav({ permissions }: { permissions: string[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections">
      {ITEMS.filter((i) => { const need = PAGE_PERMISSION[i.href]; return !need || permissions.includes(need); }).map((i) => {
        const on = i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/");
        return <Link key={i.href} href={i.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>{i.label}</Link>;
      })}
    </nav>
  );
}
