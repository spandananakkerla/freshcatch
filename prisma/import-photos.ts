// Attaches the photos in photos-inbox/ to products and cuts (D-099, D-100). Safe to repeat: a product or cut that
// already has a picture gets the new one, and the old picture is removed.
//   file name                         -> what it becomes
//   hilsa.jpg                         -> the Hilsa product picture
//   hilsa-currycut.jpg                -> the picture of Hilsa's curry cut (cuts: currycut, boneless, whole, skinoff, skinon, peeled)
// A product with only cut pictures uses its whole-cut (else first) picture as the product picture.
import "dotenv/config";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "../src/backend/db/client";
import { storeImage } from "../src/backend/services/images";

const KEYS: Record<string, string> = {
  bhetki: "bhetki-fish", hilsa: "hilsa-fish", mackerel: "mackerel-fish", pomfret: "pomfret-fish", rawas: "rawas-fish", sardine: "sardine-fish",
  vanjaram: "seer-fish", seer: "seer-fish", catla: "catla-fish", rohu: "rohu-fish", basafillet: "basa-fish", basa: "basa-fish",
  goatmutton: "goat-mutton", muttonchops: "mutton-chops", muttonleg: "mutton-leg", muttonkeema: "mutton-keema",
  broilerchicken: "broiler-chicken", countrychicken: "country-chicken", chickenbreast: "chicken-breast", chickendrumstick: "chicken-drumsticks",
  chickenthigh: "chicken-thigh", chickenwings: "chicken-wings", chickenkeema: "chicken-keema", tigerprawns: "tiger-prawns", prawns: "small-prawns",
};
const CUT_TOKENS: [string, string][] = [["currycut", "CURRY_CUT"], ["boneless", "BONELESS"], ["peeled", "BONELESS"], ["skinoff", "WHOLE_SKIN_OFF"], ["skinon", "WHOLE"], ["whole", "WHOLE"], ["bone", "WHOLE"]];

export function parseName(file: string): { slug: string; cut: string | null } | null {
  let n = file.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z]/g, "");
  let cut: string | null = null;
  for (const [tok, c] of CUT_TOKENS) if (n.endsWith(tok) && n.length > tok.length) { cut = c; n = n.slice(0, -tok.length); break; }
  const key = KEYS[n] ? n : Object.keys(KEYS).filter((k) => n.startsWith(k)).sort((a, b) => b.length - a.length)[0];
  return key ? { slug: KEYS[key], cut } : null;
}

async function main() {
  const dir = "photos-inbox";
  const files = readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
  const bySlug = new Map<string, { product?: string; cuts: Map<string, string> }>();
  for (const f of files) {
    const p = parseName(f);
    if (!p) { console.log("SKIPPED (name not recognised):", f); continue; }
    const e: { product?: string; cuts: Map<string, string> } = bySlug.get(p.slug) ?? { cuts: new Map() };
    if (p.cut) e.cuts.set(p.cut, f); else e.product = f;
    bySlug.set(p.slug, e);
  }
  let setProducts = 0, setCuts = 0;
  for (const [slug, e] of bySlug) {
    const product = await prisma.product.findUnique({ where: { slug }, include: { cuts: true } });
    if (!product) { console.log("NO PRODUCT:", slug); continue; }
    const old: number[] = [];
    const productFile = e.product ?? e.cuts.get("WHOLE") ?? [...e.cuts.values()][0];
    if (productFile) {
      const id = await storeImage(readFileSync(join(dir, productFile)));
      if (product.imageId) old.push(product.imageId);
      await prisma.product.update({ where: { id: product.id }, data: { imageId: id, imageAlt: product.name } });
      setProducts++;
    }
    for (const [cut, file] of e.cuts) {
      const c = product.cuts.find((x) => x.cut === cut);
      if (!c) { console.log(`NO CUT ${cut} on ${slug} (file ${file})`); continue; }
      if (file === productFile && !e.product && cut === "WHOLE") continue; // the product picture is already this one
      const id = await storeImage(readFileSync(join(dir, file)));
      if (c.imageId) old.push(c.imageId);
      await prisma.productCut.update({ where: { id: c.id }, data: { imageId: id } });
      setCuts++;
    }
    for (const id of old) await prisma.productImage.deleteMany({ where: { id, products: { none: {} }, cuts: { none: {} } } });
  }
  console.log(`done: ${files.length} files, ${setProducts} product pictures, ${setCuts} cut pictures`);
  await prisma.$disconnect();
}
main();
