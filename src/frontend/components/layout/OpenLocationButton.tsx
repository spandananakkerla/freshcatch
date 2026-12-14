"use client";

import { PinIcon } from "@/frontend/components/ui/ProductIcon";

export const OPEN_LOCATION_EVENT = "fc:open-location";

/** Opens the location dialog from anywhere on the page. */
export default function OpenLocationButton({ label = "Set your location", className = "btn" }: { label?: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_LOCATION_EVENT))}>
      <PinIcon /> {label}
    </button>
  );
}
