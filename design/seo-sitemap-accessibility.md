# SEO, Sitemap, robots.txt and Accessibility (WCAG 2.2 AAA target)

Status: specification. The files are implemented during the build (Next.js `app/sitemap.ts`, `app/robots.ts`, metadata helpers); no application code exists yet (D-031).

## 1. Sitemap
Generated at `/sitemap.xml` by `app/sitemap.ts`.
| URL | Priority | Changefreq | Notes |
|---|---|---|---|
| `/` | 1.0 | daily | |
| `/products` | 0.9 | daily | |
| `/products/[slug]` | 0.8 | daily | one per active product, `lastmod` = updated_at |
| `/category/[category]` | 0.8 | daily | chicken, mutton, fish, prawns |
| `/faq` | 0.7 | weekly | |
| `/about`, `/policies/*`, `/privacy`, `/accessibility` | 0.4 | monthly | delivery, cancellation, privacy, terms, accessibility statement |
| `/login`, `/signup` | 0.3 | yearly | optional |
Excluded: `/admin`, `/api`, `/cart`, `/checkout`, `/orders`, `/account`, payment flow pages, search result URLs with query strings.

## 2. robots.txt (spec, served by `app/robots.ts`)
```
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /cart
Disallow: /checkout
Disallow: /orders
Disallow: /account
Disallow: /payment/
Disallow: /*?q=
Sitemap: https://<deployed-domain>/sitemap.xml
```
Env flag `SITE_INDEXABLE=false` (default for local and preview) switches to `Disallow: /` and adds `noindex`, so dev and preview builds never get indexed. The demo domain can set it to `true` for the portfolio.
Note: robots.txt is advisory; private pages are also protected by auth and carry `noindex`.

## 3. On-page SEO
- `<html lang="en-IN">`; one `<h1>` per page; semantic landmarks.
- Unique `title` (≤ 60 chars) and meta description (≤ 155) per page via the Metadata API, e.g. "Fresh Chicken Curry Cut, 500 g – FreshCatch".
- Canonical URLs; no duplicate content from filter query strings (canonical to base list).
- Open Graph and Twitter card tags with product image.
- Descriptive `alt` text for every product image (also an accessibility need).
- Clean slugs: `/products/country-chicken`.
- Structured data (JSON-LD): `Organization`, `WebSite` + `SearchAction`, `Product` + `Offer` (price per kg, availability from stock), `BreadcrumbList`, `FAQPage` on `/faq`, `LocalBusiness` per store (fictional address, flagged as demo).
- Performance (Core Web Vitals): `next/image`, font subsetting, server components, LCP < 2.5 s, CLS < 0.1.
- 404 and error pages with helpful links; `noindex` on thin or demo-generated city pages.

## 4. Accessibility target
**Target: WCAG 2.2 Level AAA** where achievable, Level AA as the hard floor. W3C notes AAA cannot be satisfied for all content, so every exception is listed in an Accessibility Statement page (`/accessibility`).

### 4.1 Requirements by principle
**Perceivable**
- Text contrast ≥ 7:1 (large ≥ 4.5:1), checked by script in CI (1.4.6). Non-text contrast ≥ 3:1 (1.4.11).
- No images of text (1.4.9); all images have alt, decorative ones `alt=""`.
- Text resizes to 200% without loss; reflow at 320 px (1.4.4, 1.4.10); text-spacing overrides supported (1.4.12).
- Line length ≤ 80 chars, spacing rules (1.4.8).
- Information never by colour alone.
- Audio/video: none planned; if added, captions + transcript.
**Operable**
- Full keyboard operation (2.1.1); no keyboard traps; visible, high-contrast focus (2.4.7, 2.4.13).
- Target size ≥ 44×44 px (2.5.5).
- Skip links, heading structure, descriptive link text, breadcrumbs, focus order (2.4.x, 2.4.10 section headings).
- No time limits without warning/extension; checkout session timeout warning (2.2.1, 2.2.6).
- Animation: `prefers-reduced-motion`, pause control for the demo map, no flashing (2.3.x).
- Pointer gestures have simple alternatives; map is not required to complete any task.
**Understandable**
- Plain-language content, lower-secondary reading level (3.1.5); abbreviations explained (3.1.4).
- Consistent navigation and identification (3.2.x); no context change on focus/input (3.2.5 change on request).
- Forms: visible labels, instructions, inline errors with suggestions, `aria-describedby`; confirm/review before submitting orders (3.3.6 error prevention for financial transactions); contextual help (3.3.5).
**Robust**
- Valid semantic HTML first, ARIA only where needed; accordion = button with `aria-expanded` + `aria-controls`; dialogs focus-trapped and return focus; status messages via `aria-live` (4.1.3).
- Chat widget: labelled input, messages in a live region, citations are real links, keyboard and screen-reader tested.

### 4.2 Known AAA limits (documented exceptions)
- OpenStreetMap tiles and third-party map controls cannot be made AAA-contrast; the tracker provides the full text timeline, ETA and weights, and the map is marked decorative-supplementary.
- Third-party fake-bank mock screens are our own pages and follow the same rules.
- 1.4.8 and 3.1.5 depend on content quality, reviewed manually per page.

### 4.3 Testing
- Automated: `axe-core` in Playwright for every page, Lighthouse CI (accessibility ≥ 95), contrast token script.
- Manual: keyboard-only pass, NVDA/VoiceOver pass on checkout and chat, 200% zoom and 320 px reflow, reduced-motion.
- Gate: no serious/critical axe violations to merge.

## 5. Privacy and consent items tied to SEO/UX
- Privacy page states: coordinates sent to OpenStreetMap Nominatim only when the user clicks "Use my location", not stored.
- Cookies: only essential session cookies; no analytics in this build, so no consent banner needed.
