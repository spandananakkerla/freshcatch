# Design folder guide

Open the HTML galleries by double-clicking the `index.html` files.

| Item | What it is |
|---|---|
| `wireframes/index.html` | **Wireframes** of every screen (22: customer, admin, mobile), grey layouts with notes and the tables each screen reads and writes. Rebuild: `node design/wireframes/build.mjs` |
| `data-model.html` / `data-model.md` | **Schema and data models**: 27 tables and 17 enums with diagrams per area, database CHECK rules, who writes what, and the view-model types the screens use. Generated from `prisma/schema.prisma` and `src/shared/types` by `npm run docs:model` (diagram pictures are re-rendered with `design/erd/render.mjs`) |
| `PRD.md` | Product requirements (v1.1, describes the interim UI; to be updated once a design is chosen) |
| `system-architecture.md` | Components, weight and stock rules, order stages, demo rollover |
| `ux-design.md` | Pages, states, interim visual system (style choice pending) |
| `seo-sitemap-accessibility.md` | Sitemap, robots, SEO, WCAG AAA target and test plan |
| `ai-agent-jinn.md` | Jinn's behaviour, citations, red-team tests |
| `scope-review.md` | Triage of the extended feature list (Now, Phase 2, Future) |
| `blend/index.html` | **Latest (version 2, D-066).** Five full blended designs (A-E), 19 pages each plus mobile, reflecting the agreed structure and flow |
| `style-options/index.html` | 29 single-page style options (13-41), including the Catch Board versions |
| `reference/` | Owner's Catch Board screens (exported PNGs) |

Figma boards 01-12 are in the Figma file "FreshCatch - UI style options" (not in this folder).

Rebuild galleries: `node design/blend/build.mjs` then `node design/blend/index.mjs`; `node design/style-options/build.mjs`. Screenshots for previews were taken with a headless browser script kept outside the project.
