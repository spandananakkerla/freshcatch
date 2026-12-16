"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { OPEN_LOCATION_EVENT } from "@/frontend/components/layout/OpenLocationButton";
import { PinIcon } from "@/frontend/components/ui/ProductIcon";

interface Props { currentName: string | null; needsPrompt: boolean; cartCount: number }

/**
 * Header location pill plus the location dialog. Stock, slots and delivery all depend on the store, so with no
 * location set the dialog opens by itself and cannot be dismissed until one is chosen (location-first, D-028).
 * The choice is kept in a cookie for a year.
 */
export default function LocationControl({ currentName, needsPrompt, cartCount }: Props) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [place, setPlace] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [kind, setKind] = useState<"check" | "geo">("check"); // which button started the work, so only that one spins
  const [near, setNear] = useState<{ body: object; city: string } | null>(null);

  useEffect(() => {
    if (needsPrompt && ref.current && !ref.current.open) ref.current.showModal();
  }, [needsPrompt]);

  useEffect(() => {
    const open = () => { setMsg(null); if (ref.current && !ref.current.open) ref.current.showModal(); };
    window.addEventListener(OPEN_LOCATION_EVENT, open);
    return () => window.removeEventListener(OPEN_LOCATION_EVENT, open);
  }, []);

  const done = () => { ref.current?.close(); router.refresh(); };

  async function lookup(body: object, browse = false) {
    setBusy(true);
    setNear(null);
    try {
      const res = await fetch("/api/location", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, browse }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Lookup failed");
      if (!data.serviceable && !browse) {
        // Be honest about it: say which store is nearest and let the person browse it (D-088).
        const where = data.city || "that place"; // a city has many pincodes, so show the name only
        setMsg({ text: `We do not deliver to ${where} yet. Our nearest store is ${data.store.city}, about ${data.distanceKm} km away.`, error: true });
        setNear({ body, city: data.store.city });
      } else {
        setMsg({ text: `Showing ${data.store.name}.`, error: false });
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
    setMsg(null);
    setKind("check");
    void lookup({ query: place.trim() });
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) { setMsg({ text: "Your browser does not support location. Please enter your city or pincode.", error: true }); return; }
    setKind("geo");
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
          Stock, slots and prices are specific to your area.
        </p>
        {currentName && cartCount > 0 && (
          <p className="hint" style={{ marginBottom: 14 }}>
            Your {cartCount} {cartCount === 1 ? "item stays" : "items stay"} in your cart if you change the location. We will check they are in stock at the new store.
          </p>
        )}
        <button type="button" className="btn wide" onClick={useMyLocation} disabled={busy}>{busy && kind === "geo" ? <span className="spin" aria-hidden="true" /> : <PinIcon />} {busy && kind === "geo" ? "Finding you..." : "Use my location"}</button>
        <p style={{ textAlign: "center", margin: "10px 0", color: "var(--muted)" }}>or</p>
        <form onSubmit={checkPlace} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
          <label className="visually-hidden" htmlFor="place">City or pincode</label>
          <input id="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Enter your city or pincode" autoComplete="postal-code" />
          <button type="submit" className="btn out" disabled={busy}>{busy && kind === "check" && <span className="spin" aria-hidden="true" />}{busy && kind === "check" ? "Checking" : "Check"}</button>
        </form>
        <div role="status" aria-live="polite">{msg && <p className={`status${msg.error ? " error" : ""}`}>{msg.text}</p>}</div>
        {near && (
          <p style={{ textAlign: "center", marginTop: 10 }}>
            <button type="button" className="btn out" onClick={() => void lookup(near.body, true)} disabled={busy}>Browse the {near.city} store</button>
          </p>
        )}
        {currentName && <p style={{ textAlign: "center", marginTop: 14 }}><button type="button" className="linkbtn" onClick={() => ref.current?.close()}>Close</button></p>}
      </dialog>
    </>
  );
}
