// Image sourcing helper (D-017, D-047). Reads PEXELS_API_KEY from .env; never prints it.
//   node scripts/pexels.mjs search <queries.json> <outDir>   find candidates + download small previews
//   node scripts/pexels.mjs fetch  <picks.json>               download chosen photos to public/products and write credits
// queries.json: { "<slug>": "search terms" }      picks.json: { "<slug>": <pexelsPhotoId> }
import fs from "node:fs";
import path from "node:path";

try { process.loadEnvFile(".env"); } catch { /* .env optional if the variable is already set */ }
const KEY = process.env.PEXELS_API_KEY;
if (!KEY) { console.error("PEXELS_API_KEY is not set in .env"); process.exit(1); }

const api = async (url) => {
  const res = await fetch(url, { headers: { Authorization: KEY } });
  if (res.status === 401) { console.error("Pexels rejected the key (401). Check PEXELS_API_KEY."); process.exit(1); }
  if (res.status === 429) { console.error("Pexels rate limit reached. Try again later."); process.exit(1); }
  if (!res.ok) throw new Error(`Pexels ${res.status}`);
  return res.json();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [cmd, input, outDir] = process.argv.slice(2);

if (cmd === "search") {
  const queries = JSON.parse(fs.readFileSync(input, "utf8"));
  fs.mkdirSync(outDir, { recursive: true });
  const result = {};
  for (const [slug, q] of Object.entries(queries)) {
    const data = await api(`https://api.pexels.com/v1/search?${new URLSearchParams({ query: q, per_page: "10", orientation: "landscape" })}`);
    result[slug] = data.photos.map((p) => ({ id: p.id, photographer: p.photographer, photographerUrl: p.photographer_url, page: p.url, alt: p.alt, w: p.width, h: p.height }));
    for (const p of data.photos) {
      const file = path.join(outDir, `${slug}-${p.id}.jpg`);
      if (!fs.existsSync(file)) fs.writeFileSync(file, Buffer.from(await (await fetch(p.src.medium)).arrayBuffer()));
    }
    console.log(slug, data.photos.length);
    await sleep(300);
  }
  fs.writeFileSync(path.join(outDir, "candidates.json"), JSON.stringify(result, null, 1));
} else if (cmd === "fetch") {
  const picks = JSON.parse(fs.readFileSync(input, "utf8"));
  const creditsPath = "src/data/image-credits.json";
  fs.mkdirSync("src/data", { recursive: true });
  const credits = fs.existsSync(creditsPath) ? JSON.parse(fs.readFileSync(creditsPath, "utf8")) : {};
  for (const [slug, id] of Object.entries(picks)) {
    const p = await api(`https://api.pexels.com/v1/photos/${id}`);
    const buf = Buffer.from(await (await fetch(`${p.src.original}?auto=compress&cs=tinysrgb&w=1400`)).arrayBuffer());
    fs.writeFileSync(`public/products/${slug}.jpg`, buf);
    credits[slug] = { photoId: p.id, photographer: p.photographer, photographerUrl: p.photographer_url, source: p.url, alt: p.alt, licence: "Pexels License" };
    console.log("saved", slug, `(${Math.round(buf.length / 1024)} KB)`);
    await sleep(300);
  }
  fs.writeFileSync(creditsPath, JSON.stringify(credits, null, 1));
} else {
  console.error("Usage: pexels.mjs search <queries.json> <outDir> | fetch <picks.json>");
  process.exit(1);
}
