import { DEFAULT_THEME, themeById } from "@/shared/themes/index";
import { prisma } from "@/backend/db/client";

/**
 * Active theme id: store override > global setting > default (D-068).
 * The page must still render when the database is unreachable, so every lookup is guarded.
 */
export async function resolveThemeId(storeId?: number | null): Promise<string> {
  const override = process.env.THEME_OVERRIDE; // local preview only
  if (override) return themeById(override).id;
  try {
    if (storeId) {
      const store = await prisma.darkStore.findUnique({ where: { id: storeId }, select: { theme: true } });
      if (store?.theme) return themeById(store.theme).id;
    }
    const global = await prisma.appSetting.findUnique({ where: { key: "theme" } });
    if (typeof global?.value === "string") return themeById(global.value).id;
  } catch {
    /* no database yet: fall through to the default */
  }
  return DEFAULT_THEME;
}
