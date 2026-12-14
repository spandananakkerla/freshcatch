"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { UserIcon } from "@/frontend/components/ui/ProductIcon";

/** Account dropdown: opens on click, closes on Esc, outside click or navigation. */
export default function UserMenu({ name, email, isAdmin }: { name: string; email: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const menuId = useId();
  const first = name.split(" ")[0];

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="umenu" ref={root}>
      <button ref={btn} type="button" className="ubtn" aria-expanded={open} aria-controls={menuId} aria-haspopup="true" aria-label={`Account menu for ${name}`} onClick={() => setOpen((o) => !o)}>
        <UserIcon /> <span className="uname">{first}</span>
        <svg className="chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="upanel" id={menuId}>
          <div className="uwho"><b>{name}</b><span>{email}</span></div>
          <Link href="/account">Account</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/support">Support tickets</Link>
          {isAdmin && <Link href="/admin">Admin portal</Link>}
          <button type="button" className="uout" onClick={() => signOut({ callbackUrl: "/" })}>Log out</button>
        </div>
      )}
    </div>
  );
}
