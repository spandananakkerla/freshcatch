"use client";

import { useRef, useState } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";

/** Choose, preview, replace or remove one picture. The file is sent to the server, which makes the three sizes. */
export default function ImagePicker({ id, label, thumb, hint, onChange }: { id: string; label: string; thumb: string | null; hint?: string; onChange: (imageId: number | null, thumb: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function upload(file: File) {
    setErr(null);
    // Checked here first, so nothing is sent for an obviously wrong file.
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setErr("Please choose a JPEG, PNG or WebP picture.");
    if (file.size > 5 * 1024 * 1024) return setErr("That picture is larger than 5 MB. Please choose a smaller one.");
    setBusy(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/admin/images", { method: "POST", body }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setErr(data?.error ?? "The upload failed. Please check your connection and try again.");
    onChange(data.id, data.images?.thumb ?? null);
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <span className="ib" style={{ width: 72, height: 72 }}>{thumb ? <img src={thumb} alt="" width={72} height={72} style={{ objectFit: "cover", borderRadius: 10 }} /> : <span className="hint">No photo</span>}</span>
        <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} disabled={busy} aria-describedby={`${id}-h`} />
        {thumb && !busy && <button type="button" className="linkbtn" onClick={() => onChange(null, null)}>Remove photo</button>}
        {busy && <FishBusy label="Uploading..." />}
      </div>
      <span id={`${id}-h`} className="hint">{hint ?? "JPEG, PNG or WebP, up to 5 MB, at least 200 pixels wide."}</span>
      <div role="alert">{err && <span className="field-error">{err}</span>}</div>
    </div>
  );
}
