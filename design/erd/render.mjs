// Renders design/erd/*.mmd to SVG with Mermaid in headless Edge (offline).
// Needs: npm i --no-save mermaid playwright-core   then: node design/erd/render.mjs design/erd   then: npm run docs:model (embeds the pictures)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2];
const lib = fs.readFileSync(new URL("../../node_modules/mermaid/dist/mermaid.min.js", import.meta.url), "utf8");
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage();
await p.setContent("<html><body><div id='o'></div></body></html>");
await p.addScriptTag({ content: lib });
await p.evaluate(() => mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "loose", er: { useMaxWidth: false } }));
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".mmd"))) {
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  try {
    const svg = await p.evaluate(async ([id, s]) => (await mermaid.render("g" + id, s)).svg, [f.replace(".mmd", ""), src]);
    fs.writeFileSync(path.join(dir, f.replace(".mmd", ".svg")), svg);
    console.log("rendered", f, Math.round(svg.length / 1024) + " KB");
  } catch (e) { console.log("FAILED", f, String(e).slice(0, 200)); }
}
await b.close();
