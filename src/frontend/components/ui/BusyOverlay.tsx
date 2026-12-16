"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import FishBusy from "@/frontend/components/ui/FishBusy";

/**
 * A full-screen "please wait" card (D-118): the page behind is dimmed and cannot be clicked while an important step
 * (placing an order, paying) is running, so nothing can be pressed twice. It is drawn on the page body, outside the
 * page's own layers, so nothing (not even the chat button) can sit above it. Screen readers hear the message.
 */
export default function BusyOverlay({ label, hint }: { label: string; hint?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  return createPortal(
    <div className="busyov" role="alertdialog" aria-modal="true" aria-live="assertive" aria-label={label}>
      <div className="busyov-card">
        <FishBusy label={label} />
        {hint && <p className="busyov-hint">{hint}</p>}
      </div>
    </div>,
    document.body,
  );
}
