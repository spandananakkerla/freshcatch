"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminStore } from "@/shared/types/admin";

export default function StoreSwitcher({ stores, currentId }: { stores: AdminStore[]; currentId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function change(id: number) {
    setBusy(true);
    await fetch("/api/admin/store", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeId: id }) });
    router.refresh();
    setBusy(false);
  }
  return (
    <div className="field" style={{ margin: "0 8px 14px" }}>
      <label htmlFor="admin-store" style={{ color: "#EFE6D3", fontSize: 13 }}>Working in store</label>
      <select id="admin-store" value={currentId} disabled={busy || stores.length < 2} onChange={(e) => change(Number(e.target.value))}>
        {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
  );
}
