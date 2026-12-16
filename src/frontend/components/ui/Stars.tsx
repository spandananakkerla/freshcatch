/** A star rating, read-only. The coloured stars are clipped to the average, so 4.3 shows 4 and a bit. */
export default function Stars({ value, size = 18 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="starsro" style={{ fontSize: size }} role="img" aria-label={`${value.toFixed(1).replace(/\.0$/, "")} out of 5 stars`}>
      <span aria-hidden="true" className="sr-bg">★★★★★</span>
      <span aria-hidden="true" className="sr-fg" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}
