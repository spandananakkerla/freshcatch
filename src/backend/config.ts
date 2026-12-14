// Server-side configuration read from environment variables. Frontend code must not import this file:
// pass the values it needs down as props from the route layer (src/app).
export type TrackingMode = "demo" | "live";

export const TRACKING_MODE: TrackingMode = process.env.TRACKING_MODE === "live" ? "live" : "demo";
export const SITE_INDEXABLE = process.env.SITE_INDEXABLE === "true";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
