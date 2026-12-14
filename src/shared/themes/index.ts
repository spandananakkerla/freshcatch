// Theme registry (D-067, D-068). A theme is design tokens only: the page structure never changes.
// Active theme = store override > global setting > DEFAULT_THEME. Every theme must pass the contrast gate
// (npm run themes:check): text pairs at 7:1 (WCAG AAA).

export interface ThemeTokens {
  bg: string; surface: string; ink: string; muted: string;
  brand: string; deep: string; cta: string; onBrand: string; onCta: string;
  bad: string; line: string; track: string; tile: string; hdr: string; soft: string;
  field: string; fieldBorder: string; pillBg: string; chalk: string; chalkAccent: string; selOn: string;
  banner: string; bannerInk: string; sideText: string;
  head: string; body: string; hand: string; headWeight: number;
  iconInk: string; iconTail: string; iconOutline: string;
}

export interface Theme {
  id: string;
  name: string;
  tokens: ThemeTokens;
  /** Extra CSS scoped to this theme (e.g. heading size tweaks for a hand-lettered font). */
  extraCss?: string;
}

const LORA = "var(--font-lora), Georgia, serif";
const INTER = "var(--font-inter), system-ui, sans-serif";
const CAVEAT = "var(--font-caveat), cursive";
const NUNITO = "var(--font-nunito), system-ui, sans-serif";

export const forestLedger: Theme = {
  id: "forest-ledger",
  name: "Forest Ledger",
  tokens: {
    bg: "#EFE6D3", surface: "#FFFBF1", ink: "#1B2A22", muted: "#3D4B43",
    brand: "#1B5A42", deep: "#14402F", cta: "#A02F18", onBrand: "#ffffff", onCta: "#ffffff",
    bad: "#8A1C1C", line: "#E2D6BE", track: "#D8CCB0", tile: "#EADFCB", hdr: "#F7EFDC", soft: "#F7EFDC",
    field: "#ffffff", fieldBorder: "#7d7358", pillBg: "#ffffff", chalk: "#F4F1E8", chalkAccent: "#F2D675", selOn: "#E4EFE8",
    banner: "#FFF3C4", bannerInk: "#3b2a00", sideText: "#EFE6D3",
    head: LORA, body: INTER, hand: CAVEAT, headWeight: 700,
    iconInk: "#1B5A42", iconTail: "#1B5A42", iconOutline: "#1B2A22",
  },
};

export const chalkboardNight: Theme = {
  id: "chalkboard-night",
  name: "Chalkboard Night",
  tokens: {
    bg: "#1F2A27", surface: "#27342F", ink: "#F4F1E8", muted: "#CFCABB",
    brand: "#F2D675", deep: "#161F1D", cta: "#FFA89F", onBrand: "#1F2A27", onCta: "#1F2A27",
    bad: "#FFB4A8", line: "rgba(244,241,232,.28)", track: "rgba(244,241,232,.22)", tile: "rgba(255,255,255,.07)", hdr: "#1A2421", soft: "#223029",
    field: "#1A2421", fieldBorder: "#CFCABB", pillBg: "#F4F1E8", chalk: "#F4F1E8", chalkAccent: "#F2D675", selOn: "#3A4A3E",
    banner: "#F2D675", bannerInk: "#1F2A27", sideText: "#F4F1E8",
    head: CAVEAT, body: NUNITO, hand: CAVEAT, headWeight: 700,
    iconInk: "#F4F1E8", iconTail: "#F2D675", iconOutline: "#1F2A27",
  },
  extraCss: `[data-theme="chalkboard-night"] h1{font-size:calc(var(--h1, 40px) * 1.25)}
[data-theme="chalkboard-night"] h2{font-size:calc(var(--h2, 28px) * 1.25)}
[data-theme="chalkboard-night"] h3,[data-theme="chalkboard-night"] .logo{font-size:1.2em}`,
};

export const THEMES: Record<string, Theme> = {
  [forestLedger.id]: forestLedger,
  [chalkboardNight.id]: chalkboardNight,
};

export const DEFAULT_THEME = forestLedger.id;

export function themeById(id: string | null | undefined): Theme {
  return (id && THEMES[id]) || THEMES[DEFAULT_THEME];
}

const lum = (hex: string) => {
  const h = hex.replace("#", "");
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export interface ThemeCheck { label: string; ratio: number; required: number; ok: boolean }

/** Text pairs a theme must keep at 7:1. Large hand-lettered chalk text needs 4.5:1. Colours with transparency are skipped. */
export function checkTheme(t: Theme): ThemeCheck[] {
  const k = t.tokens;
  const solid = (c: string) => c.startsWith("#");
  const pairs: [string, string, string, number][] = [
    ["ink on page", k.ink, k.bg, 7], ["muted on page", k.muted, k.bg, 7], ["muted on cards", k.muted, k.surface, 7], ["muted on soft panels", k.muted, k.soft, 7],
    ["button text on brand", k.onBrand, k.brand, 7], ["main button text", k.onCta, k.cta, 7], ["low-stock red on cards", k.bad, k.surface, 7],
    ["chalk text on board", k.chalk, k.deep, 7], ["chalk accent (large lettering) on board", k.chalkAccent, k.deep, 4.5],
    ["ink on tiles", k.ink, k.tile, 7], ["ink on header", k.ink, k.hdr, 7],
  ];
  return pairs.filter(([, a, b]) => solid(a) && solid(b)).map(([label, a, b, required]) => {
    const ratio = contrastRatio(a, b);
    return { label, ratio, required, ok: ratio >= required };
  });
}
