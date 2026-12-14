import { THEMES, type ThemeTokens } from "@/shared/themes";

const VAR_NAMES: Record<keyof ThemeTokens, string> = {
  bg: "--bg", surface: "--surface", ink: "--ink", muted: "--muted", brand: "--brand", deep: "--deep", cta: "--cta",
  onBrand: "--onBrand", onCta: "--onCta", bad: "--bad", line: "--line", track: "--track", tile: "--tile", hdr: "--hdr", soft: "--soft",
  field: "--field", fieldBorder: "--fb", pillBg: "--pillBg", chalk: "--chalk", chalkAccent: "--ca", selOn: "--selOn",
  banner: "--banner", bannerInk: "--bannerInk", sideText: "--sideText", head: "--head", body: "--body", hand: "--hand",
  headWeight: "--headWeight", iconInk: "--icon-ink", iconTail: "--icon-tail", iconOutline: "--icon-outline",
};

/** CSS for every registered theme, each scoped by [data-theme]. Small enough to inline once. */
export function themesCss(): string {
  return Object.values(THEMES)
    .map((t) => {
      const vars = (Object.keys(VAR_NAMES) as (keyof ThemeTokens)[]).map((k) => `${VAR_NAMES[k]}:${t.tokens[k]}`).join(";");
      return `[data-theme="${t.id}"]{${vars}}${t.extraCss ?? ""}`;
    })
    .join("\n");
}

