// Builds design/blend/index.html (all variants) and design/blend/<variant>/index.html (all pages of one variant).
// Run after build.mjs and after previews exist: node design/blend/index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const label = (id) => id.replace(/^\d+-/, '').replace(/-/g, ' ');
const MOBILE = new Set(['00-location-prompt', '01-home', '05-product', '07-checkout', '12-jinn']);

const STYLE = `body{margin:0;background:#f3f1ec;font-family:Inter,system-ui,sans-serif;color:#111}header{padding:28px 40px}h1{margin:0 0 6px;font-size:30px}h2{margin:0 0 4px;font-size:22px}p{margin:0;color:#444;max-width:820px;line-height:1.5}
.g{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;padding:10px 40px 40px}.c{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.1);text-decoration:none;color:inherit;display:block}
.c img{width:100%;height:300px;object-fit:cover;object-position:top;display:block;border-bottom:1px solid #ddd}.c div{padding:10px 16px;font-weight:700;text-transform:capitalize}.c span{display:block;font-weight:400;font-size:13px;color:#555;text-transform:none}
.v{background:#fff;margin:0 40px 28px;border-radius:16px;box-shadow:0 2px 10px rgba(0,0,0,.1);padding:22px}.v .row{display:flex;gap:14px;margin:14px 0}.v .row img{height:300px;border:1px solid #ddd;border-radius:10px;object-fit:cover;object-position:top}.v .row img.d{width:calc(50% - 7px)}.v .row img.m{width:150px}
.btn{display:inline-block;background:#111;color:#fff;border-radius:999px;padding:10px 20px;font-weight:700;text-decoration:none;margin-top:6px}a.back{display:inline-block;margin:0 40px 6px;color:#111}`;

for (const v of manifest) {
  const cards = v.pages.map((id) => `<a class="c" href="${id}.html"><img src="previews/${id}.png" alt=""><div>${label(id)}${MOBILE.has(id) ? '<span>Mobile view: previews/m-' + id + '.png</span>' : ''}</div></a>`).join('');
  const mob = [...MOBILE].map((id) => `<a class="c" href="previews/m-${id}.png"><img src="previews/m-${id}.png" alt="" style="height:420px;object-fit:contain;background:#ddd"><div>Mobile: ${label(id)}</div></a>`).join('');
  fs.writeFileSync(path.join(dir, v.id, 'index.html'), `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>${v.name}</title><style>${STYLE}</style></head><body><header><a class="back" style="margin:0" href="../index.html">All variants</a><h1>${v.name}</h1><p>${v.note}</p></header><div class="g">${cards}</div><header style="padding-top:0"><h2>Mobile screens</h2></header><div class="g" style="grid-template-columns:repeat(4,1fr)">${mob}</div></body></html>`);
}

const variants = manifest.map((v) => `<div class="v"><h2>${v.name}</h2><p>${v.note}</p><div class="row"><img class="d" src="${v.id}/previews/01-home.png" alt=""><img class="d" src="${v.id}/previews/05-product.png" alt=""><img class="m" src="${v.id}/previews/m-01-home.png" alt=""></div><a class="btn" href="${v.id}/index.html">Open all ${v.pages.length} pages</a></div>`).join('');
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>FreshCatch blended design: variants</title><style>${STYLE}</style></head><body><header><h1>FreshCatch blended design: ${manifest.length} variants</h1><p>Each variant is the same product (Catch Board structure) in a different look, shown on every required page: home, login, sign up, product list with search and filters, product page, basket, checkout with the fake payment flow, order history, order detail, FAQ, Jinn, and three admin screens. Open a variant to see all pages, with mobile screens.</p></header>${variants}</body></html>`);
console.log('indexes built');
