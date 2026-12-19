import Link from "next/link";
import AdminNav from "@/frontend/components/admin/AdminNav";
import StoreSwitcher from "@/frontend/components/admin/StoreSwitcher";
import type { AdminContext } from "@/shared/types/admin";

/** The admin frame: a sidebar with the sections and the store switcher, and the page on the right. */
export default function AdminShell({ ctx, children }: { ctx: AdminContext; children: React.ReactNode }) {
  return (
    <div className="adm">
      <aside className="side" aria-label="Admin">
        <p className="st" style={{ marginTop: 0 }}>Admin portal</p>
        {ctx.current ? <StoreSwitcher stores={ctx.stores} currentId={ctx.current.id} /> : null}
        {ctx.level === "STORE" ? <p className="muted" style={{ margin: "0 0 6px", fontSize: 13 }}>Store admin</p> : null}
        <AdminNav level={ctx.level} />
        <p className="st">Shortcuts</p>
        <Link href="/">View the shop</Link>
      </aside>
      <div className="am">
        {ctx.current ? children : (
          <div className="warnbox" role="alert">
            Your account is not assigned to any store yet, so stock and orders are not available. Ask a head admin to assign you a store.
          </div>
        )}
      </div>
    </div>
  );
}
