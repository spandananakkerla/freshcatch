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

Figma boards 01-12 are in the Figma file "FreshCatch - UI style options" (not in this folder).

The style explorations (the blended designs A to E, the 29 single-page style options and the reference screens) are kept privately, not in this repository; the decisions they led to are D-050 to D-067 in `DECISION_AUDIT_LOG.md`. The data-model diagrams in `erd/` and the wireframes stay here.
