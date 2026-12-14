"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { OPEN_LOCATION_EVENT } from "@/frontend/components/layout/OpenLocationButton";
import { PinIcon } from "@/frontend/components/ui/ProductIcon";

interface Props { currentName: string | null; needsPrompt: boolean }

/**
 * Header location pill plus the location dialog. Stock, slots and delivery all depend on the store, so with no
 * location set the dialog opens by itself and cannot be dismissed until one is chosen (location-first, D-028).
 * The choice is kept in a cookie for a year.
 */
export default function LocationControl({ currentName, needsPrompt }: Props) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [place, setPlace] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    if (needsPrompt && ref.current && !ref.current.open) ref.current.showModal();
  }, [needsPrompt]);

  useEffect(() => {
    const open = () => { setMsg(null); if (ref.current && !ref.current.open) ref.current.showModal(); };
    window.addEventListener(OPEN_LOCATION_EVENT, open);
    return () => window.removeEventListener(OPEN_LOCATION_EVENT, open);
  }, []);

  const done = () => { ref.current?.close(); router.refresh(); };

  async function lookup(body: object) {
    setBusy(true);
    try {
      const res = await fetch("/api/location", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Lookup failed");
      if (!data.serviceable) {
        setMsg({ text: `${[data.city, data.pincode].filter(Boolean).join(", ") || "That place"}: we do not deliver here yet.`, error: true });
      } else {
        setMsg({ text: `Delivering from ${data.store.name}.${data.demoNote ? " " + data.demoNote : ""}`, error: false });
        done();
      }
    } catch (err) {
      setMsg({ text: err instanceof Error ? err.message : "Something went wrong. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  function checkPlace(e: React.FormEvent) {
    e.preventDefault();
    if (place.trim().length < 2) { setMsg({ text: "Enter a city or a 6-digit pincode.", error: true }); return; }
    setMsg({ text: "Checking...", error: false });
    void lookup({ query: place.trim() });
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) { setMsg({ text: "Your browser does not support location. Please enter your city or pincode.", error: true }); return; }
    setBusy(true);
    setMsg({ text: "Finding your location...", error: false });
    navigator.geolocation.getCurrentPosition(
      (pos) => { setBusy(false); void lookup({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      (err) => {
        setBusy(false);
        setMsg({ text: err.code === err.PERMISSION_DENIED ? "Location permission was denied. Please enter your city or pincode instead." : "We could not get your location. Please enter your city or pincode.", error: true });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60_000 },
    );
  }

  return (
    <>
      <button type="button" className="loc pillbtn" onClick={() => { setMsg(null); ref.current?.showModal(); }} aria-haspopup="dialog">
        <PinIcon /> <span className="loc-text">{currentName ?? "Set location"}</span> <span aria-hidden="true">▾</span>
        <span className="visually-hidden">Change delivery location</span>
      </button>
      <dialog
        ref={ref}
        className="location-dialog"
        aria-labelledby="loc-title"
        // Until a location exists the page has no data to show, so Esc must not close the dialog.
        onCancel={(e) => { if (!currentName) e.preventDefault(); }}
      >
        <h2 id="loc-title" style={{ fontSize: 26, marginBottom: 6 }}>Where should we deliver?</h2>
        <p className="hint" style={{ marginBottom: 14 }}>
          Stock, slots and prices are specific to your area. &quot;Use my location&quot; sends your coordinates once to OpenStreetMap to find your city and pincode. Nothing is stored except your choice, kept on this device.
        </p>
        <button type="button" className="btn wide" onClick={useMyLocation} disabled={busy}><PinIcon /> Use my location</button>
        <p style={{ textAlign: "center", margin: "10px 0", color: "var(--muted)" }}>or</p>
        <form onSubmit={checkPlace} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
          <label className="visually-hidden" htmlFor="place">City or pincode</label>
          <input id="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Enter your city or pincode" autoComplete="postal-code" />
          <button type="submit" className="btn out" disabled={busy}>Check</button>
        </form>
        <div role="status" aria-live="polite">{msg && <p className={`status${msg.error ? " error" : ""}`}>{msg.text}</p>}</div>
        {currentName && <p style={{ textAlign: "center", marginTop: 14 }}><button type="button" className="linkbtn" onClick={() => ref.current?.close()}>Close</button></p>}
      </dialog>
    </>
  );
}
