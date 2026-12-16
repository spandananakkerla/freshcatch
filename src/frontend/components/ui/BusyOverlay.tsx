import FishBusy from "@/frontend/components/ui/FishBusy";

/**
 * A full-screen "please wait" card (D-118): the page behind is dimmed and cannot be clicked while an important step
 * (placing an order, paying) is running, so nothing can be pressed twice. Screen readers hear the message.
 */
export default function BusyOverlay({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="busyov" role="alertdialog" aria-modal="true" aria-live="assertive" aria-label={label}>
      <div className="busyov-card">
        <FishBusy label={label} />
        {hint && <p className="busyov-hint">{hint}</p>}
      </div>
    </div>
  );
}
