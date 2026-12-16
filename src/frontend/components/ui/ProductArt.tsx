import type { CategoryKey } from "@/shared/labels";

/**
 * A drawn picture for every product, used when the product has no photo (D-096). Natural colours for the food,
 * soft theme colour for the plate, so it sits well in every theme. A photo, when one is added, replaces it.
 */

interface FishLook { body: string; belly: string; fin: string; L: number; H: number; stripes?: "bars" | "spots"; many?: number }

const LOOKS: Record<string, FishLook> = {
  "seer-fish": { body: "#7d97ad", belly: "#dfe8ee", fin: "#4f6b82", L: 150, H: 44, stripes: "spots" },
  "rohu-fish": { body: "#9aa57e", belly: "#f0e2c5", fin: "#c97b5a", L: 140, H: 58 },
  "catla-fish": { body: "#8e9a8f", belly: "#e8e6d6", fin: "#64706a", L: 134, H: 66 },
  "pomfret-fish": { body: "#b9c6cf", belly: "#f4f7f8", fin: "#8ea0ac", L: 108, H: 92 },
  "hilsa-fish": { body: "#a7b7c4", belly: "#f4f7fa", fin: "#7f93a3", L: 148, H: 60 },
  "mackerel-fish": { body: "#4f8a8b", belly: "#e7efe9", fin: "#2f5f61", L: 150, H: 44, stripes: "bars" },
  "sardine-fish": { body: "#a9bccb", belly: "#f1f5f8", fin: "#7b93a6", L: 78, H: 26, many: 3 },
  "rawas-fish": { body: "#e0937a", belly: "#f7d9c9", fin: "#b9604a", L: 142, H: 52 },
  "bhetki-fish": { body: "#d9c27d", belly: "#f6efd4", fin: "#a98f45", L: 140, H: 56 },
};

function Fish({ cx, cy, f, flip = false }: { cx: number; cy: number; f: FishLook; flip?: boolean }) {
  const { L, H } = f;
  const x1 = cx + L / 2;
  const tx = cx - L * 0.26;
  const body = `M ${x1} ${cy} C ${x1 - 0.12 * L} ${cy - 0.62 * H}, ${cx - 0.08 * L} ${cy - 0.58 * H}, ${tx} ${cy} C ${cx - 0.08 * L} ${cy + 0.58 * H}, ${x1 - 0.12 * L} ${cy + 0.62 * H}, ${x1} ${cy} Z`;
  const tail = `M ${tx + 2} ${cy} L ${tx - 0.24 * L} ${cy - 0.44 * H} Q ${tx - 0.15 * L} ${cy} ${tx - 0.24 * L} ${cy + 0.44 * H} Z`;
  const fin = `M ${cx - 0.1 * L} ${cy - 0.46 * H} Q ${cx + 0.02 * L} ${cy - 0.98 * H} ${cx + 0.2 * L} ${cy - 0.5 * H} Z`;
  const belly = `M ${x1 - 0.1 * L} ${cy + 0.06 * H} C ${cx + 0.2 * L} ${cy + 0.5 * H}, ${cx - 0.08 * L} ${cy + 0.5 * H}, ${tx + 0.04 * L} ${cy + 0.06 * H} C ${cx} ${cy + 0.22 * H}, ${cx + 0.2 * L} ${cy + 0.22 * H}, ${x1 - 0.1 * L} ${cy + 0.06 * H} Z`;
  const eye = { x: x1 - 0.17 * L, y: cy - 0.1 * H, r: Math.max(2.2, H * 0.075) };
  return (
    <g transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}>
      <path d={tail} fill={f.fin} />
      <path d={fin} fill={f.fin} />
      <path d={body} fill={f.body} />
      <path d={belly} fill={f.belly} opacity=".9" />
      {f.stripes === "bars" && [0.12, 0.02, -0.08, -0.18, -0.28].map((k, i) => (
        <path key={i} d={`M ${cx + k * L} ${cy - 0.42 * H} q ${0.03 * L} ${0.2 * H} 0 ${0.38 * H}`} stroke={f.fin} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      ))}
      {f.stripes === "spots" && [[0.05, -0.2], [0.14, -0.12], [-0.04, -0.12], [-0.12, -0.18], [0.0, -0.3]].map(([a, b], i) => <circle key={i} cx={cx + a * L} cy={cy + b * H} r="2" fill={f.fin} />)}
      <path d={`M ${x1 - 0.26 * L} ${cy - 0.34 * H} q ${-0.06 * L} ${0.34 * H} 0 ${0.68 * H}`} stroke={f.fin} strokeWidth="1.6" fill="none" opacity=".6" />
      <circle cx={eye.x} cy={eye.y} r={eye.r} fill="#fff" />
      <circle cx={eye.x + 0.6} cy={eye.y} r={eye.r * 0.55} fill="#23303a" />
    </g>
  );
}

function FishScene({ f }: { f: FishLook }) {
  if (f.many) {
    return (
      <>
        <Fish cx={88} cy={50} f={f} /><Fish cx={116} cy={74} f={f} flip /><Fish cx={92} cy={98} f={f} />
      </>
    );
  }
  return <Fish cx={100} cy={70} f={f} />;
}

function Prawn({ cx, cy, s, body, stripe }: { cx: number; cy: number; s: number; body: string; stripe: string }) {
  const segs = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    const a = Math.PI * (0.15 + 0.95 * t); // the curl
    return { x: cx + Math.cos(a) * 42 * s, y: cy - Math.sin(a) * 30 * s + 14 * s, r: (15 - 7 * t) * s };
  });
  return (
    <g>
      <path d={`M ${segs[6].x} ${segs[6].y} l ${-18 * s} ${6 * s} M ${segs[6].x} ${segs[6].y} l ${-14 * s} ${14 * s} M ${segs[6].x} ${segs[6].y} l ${-6 * s} ${18 * s}`} stroke={body} strokeWidth={5 * s} strokeLinecap="round" />
      {segs.slice().reverse().map((g, i) => <circle key={i} cx={g.x} cy={g.y} r={g.r} fill={body} stroke={stripe} strokeWidth={1.4 * s} />)}
      <path d={`M ${segs[0].x + 8 * s} ${segs[0].y - 8 * s} q ${28 * s} ${-26 * s} ${46 * s} ${-14 * s} M ${segs[0].x + 10 * s} ${segs[0].y - 4 * s} q ${30 * s} ${-14 * s} ${48 * s} ${2 * s}`} stroke={stripe} strokeWidth={1.8 * s} fill="none" strokeLinecap="round" />
      <circle cx={segs[0].x + 5 * s} cy={segs[0].y - 4 * s} r={3 * s} fill="#23303a" />
    </g>
  );
}

const Drumstick = ({ rot = -30, x = 100, y = 72, meat = "#d98a4e", dark = "#a9622d", s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x="12" y="-6" width="46" height="12" rx="6" fill="#f1e9d9" />
    <circle cx="60" cy="-6" r="8" fill="#f1e9d9" /><circle cx="60" cy="6" r="8" fill="#f1e9d9" />
    <ellipse cx="-12" cy="0" rx="40" ry="30" fill={meat} />
    <path d="M -34 -14 q 22 -16 40 -2" stroke={dark} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".55" />
  </g>
);

function Hen({ body, comb, wing, big }: { body: string; comb: string; wing: string; big?: boolean }) {
  return (
    <g>
      <path d="M 52 70 q -22 -18 -10 -38 q 14 14 22 28 q 2 -26 16 -34 q 4 22 -4 38 Z" fill={wing} />
      <ellipse cx="102" cy="82" rx="54" ry="38" fill={body} />
      <path d="M 82 82 q 22 -22 50 -2 q -24 26 -50 2 Z" fill={wing} opacity=".8" />
      <circle cx="148" cy="46" r="20" fill={body} />
      {[0, 1, 2].map((i) => <circle key={i} cx={138 + i * 9} cy={(big ? 26 : 29) + (i === 1 ? -4 : 0)} r={big ? 8 : 6} fill={comb} />)}
      <path d="M 166 46 l 16 5 l -16 6 Z" fill="#e7a73a" />
      <circle cx="154" cy="43" r="3" fill="#23303a" />
      <ellipse cx="148" cy="62" rx="5" ry="8" fill={comb} />
      <path d="M 92 120 v 12 M 112 120 v 12 M 86 134 h 12 M 106 134 h 12" stroke="#e7a73a" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

const Fillet = ({ color, hi, x = 100, y = 76, s = 1, rot = 0, edge }: { color: string; hi: string; x?: number; y?: number; s?: number; rot?: number; edge?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -58 6 C -60 -30 -10 -44 30 -34 C 62 -26 66 8 40 28 C 10 46 -52 40 -58 6 Z" fill={color} stroke={edge} strokeWidth={edge ? 2.5 : 0} />
    <path d="M -36 4 C -20 -14 10 -18 36 -6 M -30 20 C -10 8 14 8 40 14" stroke={hi} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
  </g>
);

const Wing = ({ x, y, rot, meat }: { x: number; y: number; rot: number; meat: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d="M -46 8 Q -36 -26 4 -26 Q 40 -26 52 4 Q 28 -6 14 14 Q -6 30 -46 8 Z" fill={meat} />
    <path d="M 46 -2 q 14 -4 18 6 q -8 8 -20 4 Z" fill="#c6793f" />
    <path d="M -28 0 q 18 -14 40 -6" stroke="#a9622d" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".6" />
  </g>
);

const Mound = ({ base, dot, bowl }: { base: string; dot: string; bowl: string }) => (
  <g>
    <path d="M 44 84 Q 52 44 100 40 Q 148 44 156 84 Z" fill={base} />
    {[[70, 70], [88, 56], [108, 62], [126, 52], [96, 78], [130, 76], [60, 80], [114, 46]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="3" fill={dot} />)}
    <path d="M 34 80 H 166 Q 160 122 100 124 Q 40 122 34 80 Z" fill={bowl} />
  </g>
);

const Cubes = ({ meat, fat }: { meat: string; fat: string }) => (
  <g>
    {[[58, 78, -8], [100, 84, 6], [140, 76, 12], [78, 50, 10], [122, 48, -10]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
        <rect x="-22" y="-20" width="44" height="40" rx="9" fill={meat} />
        <path d="M -16 -8 q 12 -8 24 -2" stroke={fat} strokeWidth="4" fill="none" strokeLinecap="round" />
        {i % 2 === 0 && <circle cx="10" cy="8" r="4" fill="#f1e9d9" />}
      </g>
    ))}
  </g>
);

const Leg = () => (
  <g transform="translate(96 72) rotate(-18)">
    <rect x="30" y="-8" width="44" height="16" rx="8" fill="#f1e9d9" />
    <circle cx="78" cy="-8" r="9" fill="#f1e9d9" /><circle cx="78" cy="8" r="9" fill="#f1e9d9" />
    <path d="M -56 4 C -60 -34 -10 -48 30 -30 C 40 -10 40 10 30 30 C -10 46 -52 40 -56 4 Z" fill="#b5493f" />
    <path d="M -38 6 C -20 -16 8 -18 24 -4" stroke="#e8c3a8" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".85" />
  </g>
);

const Chops = () => (
  <g>
    {[[58, 80, -10], [100, 76, 4], [142, 82, 12]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
        <rect x="-5" y="-48" width="10" height="34" rx="5" fill="#f1e9d9" />
        <path d="M -24 -14 Q 0 -26 24 -14 Q 30 20 0 28 Q -30 20 -24 -14 Z" fill="#b5493f" />
        <path d="M -20 -8 Q 0 -18 20 -8" stroke="#f1e9d9" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
    ))}
  </g>
);

function art(slug: string, category: CategoryKey) {
  if (LOOKS[slug]) return <FishScene f={LOOKS[slug]} />;
  switch (slug) {
    case "basa-fish": return <><Fillet color="#eadcc0" hi="#fffaf0" edge="#c9b27d" x={78} y={74} s={0.85} rot={-8} /><Fillet color="#eadcc0" hi="#fffaf0" edge="#c9b27d" x={124} y={84} s={0.8} rot={8} /></>;
    case "tiger-prawns": return <><Prawn cx={86} cy={64} s={1.1} body="#e98d5f" stripe="#8d3d24" /></>;
    case "small-prawns": return <><Prawn cx={72} cy={52} s={0.72} body="#f2a58b" stripe="#b3573d" /><Prawn cx={120} cy={92} s={0.72} body="#f2a58b" stripe="#b3573d" /></>;
    case "broiler-chicken": return <Hen body="#f6efe3" comb="#d8473e" wing="#e3d4bb" />;
    case "country-chicken": return <Hen body="#b57345" comb="#b8242b" wing="#7e4a29" big />;
    case "chicken-breast": return <><Fillet color="#f3c8b5" hi="#fde9de" x={84} y={72} s={0.95} rot={-6} /><Fillet color="#f3c8b5" hi="#fde9de" x={122} y={92} s={0.7} rot={10} /></>;
    case "chicken-drumsticks": return <><Drumstick x={78} y={78} rot={-28} /><Drumstick x={124} y={66} rot={-48} s={0.9} /></>;
    case "chicken-thigh": return <><Drumstick x={84} y={80} rot={-20} meat="#e29a5c" s={1.1} /><Fillet color="#f0c3a4" hi="#fde5d2" x={134} y={96} s={0.55} rot={14} /></>;
    case "chicken-wings": return <><Wing x={74} y={66} rot={-14} meat="#e2a15e" /><Wing x={128} y={92} rot={168} meat="#d98a4e" /></>;
    case "chicken-keema": return <Mound base="#e9a58f" dot="#cf7d68" bowl="#e7dccb" />;
    case "goat-mutton": return <Cubes meat="#b5493f" fat="#e9c9b6" />;
    case "mutton-leg": return <Leg />;
    case "mutton-chops": return <Chops />;
    case "mutton-keema": return <Mound base="#9c3a36" dot="#6f2423" bowl="#e7dccb" />;
    default: return category === "FISH" ? <Fish cx={100} cy={70} f={LOOKS["rohu-fish"]} /> : category === "PRAWNS" ? <Prawn cx={86} cy={64} s={1.1} body="#e98d5f" stripe="#8d3d24" /> : <Cubes meat="#b5493f" fat="#e9c9b6" />;
  }
}

/** The drawn picture of a product. Fills its container; the container sets the size. */
export default function ProductArt({ slug, category, size, title }: { slug: string; category: CategoryKey; size?: number; title?: string }) {
  return (
    <svg viewBox="0 0 200 140" width={size ? size * (200 / 140) : "100%"} height={size ?? "100%"} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false" preserveAspectRatio="xMidYMid meet" style={{ display: "block" }}>
      <ellipse cx="100" cy="124" rx="62" ry="8" fill="currentColor" opacity=".12" />
      {art(slug, category)}
    </svg>
  );
}
