import type { Metadata } from "next";
import "@/frontend/styles/globals.css";
import SiteFooter from "@/frontend/components/layout/Footer";
import SiteHeader, { type HeaderUser } from "@/frontend/components/layout/Header";
import { fontVariableClasses } from "@/frontend/fonts";
import { themesCss } from "@/frontend/themes/css";
import { getCurrentUser } from "@/backend/auth/session";
import { SITE_INDEXABLE, SITE_URL, TRACKING_MODE } from "@/backend/config";
import { cartCount } from "@/backend/services/cart";
import { getStoreChoice } from "@/backend/services/store";
import { resolveThemeId } from "@/backend/services/theme";
import { SITE_NAME } from "@/shared/constants";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "FreshCatch - Fresh fish, chicken and mutton, delivered today", template: "%s | FreshCatch" },
  description:
    "Choose your cut and weight. Fresh fish, chicken, mutton and prawns, cut after you order and delivered in your same-day slot.",
  robots: SITE_INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
};

// Route layer: fetch what the header, footer and theme need from the backend, then hand it to the frontend.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The shell must still render when the database is unreachable (for example before it is connected).
  let choice: Awaited<ReturnType<typeof getStoreChoice>> | null = null;
  let user: HeaderUser | null = null;
  let items = 0;
  try {
    choice = await getStoreChoice();
    const u = await getCurrentUser();
    if (u) { user = { name: u.name, email: u.email, role: u.role }; items = await cartCount(u.id); }
  } catch { /* no database yet */ }
  const theme = await resolveThemeId(choice?.store?.id ?? null);

  return (
    <html lang="en-IN" data-theme={theme} data-scroll-behavior="smooth" className={fontVariableClasses} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themesCss() }} />
      </head>
      <body suppressHydrationWarning>
        <a className="skip-link" href="#main">Skip to main content</a>
        <SiteHeader
          user={user}
          cartCount={items}
          siteName={SITE_NAME}
          location={choice ? { storeName: choice.store?.name ?? null, needsPrompt: !choice.isSet } : null}
        />
        <main id="main">{children}</main>
        <SiteFooter siteName={SITE_NAME} showDemoNote={TRACKING_MODE === "demo"} />
      </body>
    </html>
  );
}
