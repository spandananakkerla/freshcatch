import { DEFAULT_THEME, themeById } from "@/shared/themes/index";
import { prisma } from "@/backend/db/client";
import { ttlCache } from "@/backend/services/ttl-cache";

/**
 * Active theme id: store override > global setting > default (D-068).
 * The page must still render when the database is unreachable, so every lookup is guarded.
 */
// The global theme is read on every page and changes rarely: remember it for a few seconds.
const globalTheme = ttlCache(15_000, () => prisma.appSetting.findUnique({ where: { key: "theme" } }));
export const forgetGlobalTheme = () => globalTheme.clear();

/** `storeTheme` is the store's own theme when the caller already loaded the store (saves a query). */
export async function resolveThemeId(storeId?: number | null, storeTheme?: string | null): Promise<string> {
  const override = process.env.THEME_OVERRIDE; // local preview only
  if (override) return themeById(override).id;
  try {
    if (storeId) {
      const theme = storeTheme !== undefined ? storeTheme : (await prisma.darkStore.findUnique({ where: { id: storeId }, select: { theme: true } }))?.theme;
      if (theme) return themeById(theme).id;
    }
    const global = await globalTheme.get();
    if (typeof global?.value === "string") return themeById(global.value).id;
  } catch {
    /* no database yet: fall through to the default */
  }
  return DEFAULT_THEME;
}
