// Builds the style gallery: one standalone HTML page per style option plus index.html.
// Run: node design/style-options/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconSvg, logoSvg } from './icons.mjs';
import { themesA } from './themes-a.mjs';
import { themesB } from './themes-b.mjs';
import { themesC } from './themes-c.mjs';
import { themesD } from './themes-d.mjs';
import { LAYOUT_CSS, boardHeader, boardMain, signalMain } from './layouts.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const themes = [...themesA, ...themesB, ...themesC, ...themesD];

const lum = (h) => { h = h.replace('#', ''); const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const CATS = [['chicken', 'Chicken', '4 items'], ['mutton', 'Mutton', '2 items'], ['fish', 'Fish', '5 items'], ['prawn', 'Prawns', '2 items']];
const PRODS = [['chicken', 'Chicken', 'Broiler Chicken', '₹220', 'In stock', 'ok'], ['fish', 'Fish', 'Rohu', '₹240', 'In stock', 'ok'], ['mutton', 'Mutton', 'Goat Mutton', '₹780', 'Low stock', 'low'], ['prawn', 'Prawns', 'Tiger Prawns', '₹680', 'In stock', 'ok']];

const BASE = `*{box-sizing:border-box}html{-webkit-font-smoothing:antialiased}
body{margin:0;min-width:1280px;background:var(--bg);color:var(--ink);font-family:var(--bodyFont),system-ui,sans-serif;line-height:1.55;font-size:17px}
h1,h2,h3,p{margin:0}h1,h2,h3{font-family:var(--headFont),Georgia,serif;font-weight:var(--headWeight,700);line-height:1.12}
a{color:inherit;text-decoration:none}ul{margin:0}
.in{max-width:1184px;margin:0 auto}
.spec{background:#fff;color:#111;border-bottom:1px solid #d9d9d9;font-family:Inter,sans-serif}
.spec .in{display:flex;justify-content:space-between;align-items:center;padding:26px 0;gap:48px;max-width:1184px}
.spec h4{margin:0 0 6px;font-size:34px;font-weight:700;font-family:Inter,sans-serif}.spec p{margin:0 0 4px;font-size:14px;color:#444;max-width:540px;line-height:1.4;font-family:Inter,sans-serif}
.sw{display:flex;gap:10px}.sw div{text-align:center;font-size:11px;color:#444;line-height:1.3}.sw i{display:block;width:58px;height:58px;border-radius:10px;border:1px solid #ccc;margin-bottom:4px}
.site-header{background:var(--headerBg,var(--bg));border-bottom:var(--headerBorder,1px solid var(--line))}
.site-header .in{display:flex;align-items:center;justify-content:space-between;padding:14px 0}
.hl{display:flex;align-items:center;gap:18px}
.logo{display:flex;align-items:center;gap:10px;font-family:var(--headFont),Georgia,serif;font-weight:var(--headWeight,700);font-size:var(--logoSize,26px);color:var(--ink)}
.mark{width:40px;height:40px;border-radius:var(--markRadius,12px);background:var(--markBg,var(--brand));display:grid;place-items:center}
.loc{font-size:14px;color:var(--muted);padding:8px 16px;border-radius:var(--pillRadius,999px);background:var(--locBg,transparent);border:1px solid var(--line)}.loc b{color:var(--ink)}
.site-header nav{display:flex;align-items:center;gap:22px;font-weight:600;font-size:15px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 24px;border-radius:var(--btnRadius,999px);background:var(--brand);color:var(--brandInk);font-weight:700;border:2px solid var(--brand);font-family:var(--bodyFont),sans-serif;font-size:16px}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--ink)}
.sec{padding:34px 0 8px}.sec h2{font-size:var(--secSize,34px);margin-bottom:18px}
.cats{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.cat,.card{background:var(--surface);border-radius:var(--cardRadius,16px);border:var(--cardBorder,0);box-shadow:var(--cardShadow,none);overflow:hidden;display:block}
.media{height:150px;display:grid;place-items:center;position:relative}.card .media{height:170px}.media svg{width:92px;height:92px}
.pill{position:absolute;left:12px;top:12px;background:var(--pillBg,#fff);border-radius:var(--pillR,999px);padding:3px 10px;font-size:13px;font-weight:700;display:flex;gap:6px;align-items:center;border:var(--pillBorder,0);box-shadow:0 1px 3px rgba(0,0,0,.25);font-family:Inter,sans-serif}
.pill i{width:8px;height:8px;border-radius:50%;background:currentColor}.pill.ok{color:#1b5e20}.pill.low{color:#6b4200}
.t1{background:var(--t1)}.t2{background:var(--t2)}.t3{background:var(--t3)}.t4{background:var(--t4)}
.lab,.body{padding:14px 16px}.lab h3,.body h3{font-size:var(--cardTitle,22px)}.lab p{margin-top:2px;color:var(--muted);font-size:14px}
.body small{display:block;text-transform:uppercase;letter-spacing:.12em;font-size:12px;font-weight:700;color:var(--muted)}
.price{font-family:Inter,sans-serif;font-weight:700;font-size:22px;margin-top:4px}.price span{font-weight:400;font-size:13px;color:var(--muted)}
footer{margin-top:44px;background:var(--footBg);color:var(--footInk);padding:30px 0}footer .row{display:flex;justify-content:space-between;align-items:center}
footer .fl{font-family:var(--headFont),Georgia,serif;font-weight:var(--headWeight,700);font-size:26px}footer nav{display:flex;gap:22px;font-size:15px}footer p{margin-top:12px;font-size:14px}`;

function page(t) {
  const vars = Object.entries(t.vars).map(([k, v]) => `--${k}:${v}`).join(';');
  const ic = (k, size) => iconSvg(k, t.iconMode, t.ic[k], size);
  const S = (k, size) => iconSvg(k, t.iconMode, t.ic[k], size);
  const logo = t.logo ?? { body: '#ffffff', tail: t.vars.brandInk === '#ffffff' ? '#ffd9cc' : '#ffffff', eye: t.vars.brand };
  const html = t.layout === 'board' ? boardMain(t, S) : t.layout === 'signal' ? signalMain(t, S) : t.hero({ S, ic });
  const logoHtml = `<a class="logo"><span class="mark">${logoSvg(logo.body, logo.tail, logo.eye)}</span>FreshCatch</a>`;
  const hdr = t.layout === 'board' ? boardHeader(t, logoHtml) : `<header class="site-header"><div class="in"><div class="hl">${logoHtml}<span class="loc">Delivering from <b>FreshCatch - Hyderabad</b></span></div><nav><a>Products</a><a>FAQ</a><a>Log in</a><a class="btn" style="min-height:40px;padding:0 18px;font-size:15px">Sign up</a></nav></div></header>`;
  const showDefault = t.layout !== 'board' && t.layout !== 'signal';
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=1280"><title>${t.no} ${t.name} - FreshCatch style option</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${t.gf}&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>:root{${vars}}${BASE}${LAYOUT_CSS}${t.css}</style></head><body>
<div class="spec"><div class="in"><div><h4>${t.no}&nbsp; ${t.name}</h4><p>${t.vibe}</p><p>Type: ${t.typeNote}</p></div><div class="sw">${t.swatches.map(([l, h]) => `<div><i style="background:${h}"></i>${l}<br>${h}</div>`).join('')}</div></div></div>
${hdr}
${html}
${showDefault ? `<section class="sec"><div class="in"><h2>Shop by category</h2><div class="cats">${CATS.map(([k, n, c], i) => `<a class="cat"><div class="media t${i + 1}">${ic(k, 92)}</div><div class="lab"><h3>${n}</h3><p>${c}</p></div></a>`).join('')}</div></div></section>
<section class="sec"><div class="in"><h2>Fresh today at FreshCatch - Hyderabad</h2><div class="cards">${PRODS.map(([k, cat, n, p, st, cls], i) => `<div class="card"><div class="media t${i + 1}">${ic(k, 92)}<span class="pill ${cls}"><i></i>${st}</span></div><div class="body"><small>${cat}</small><h3>${n}</h3><div class="price"><span>from </span>${p}<span> /kg</span></div></div></div>`).join('')}</div></div></section>` : ''}
<footer><div class="in"><div class="row"><span class="fl">FreshCatch</span><nav><a>Products</a><a>FAQ</a><a>Privacy</a><a>Accessibility</a></nav></div><p>FreshCatch is a demo project. Stores, orders, payments and trust claims shown here are fictional samples.</p></div></footer>
</body></html>`;
}

const report = [];
for (const t of themes) {
  fs.writeFileSync(path.join(dir, `${t.id}.html`), page(t));
  for (const [fg, bg, label] of t.pairs ?? []) {
    const r = ratio(fg, bg);
    report.push(`${r >= 7 ? 'AAA ' : r >= 4.5 ? 'AA  ' : r >= 3 ? 'LARGE' : 'FAIL '} ${r.toFixed(1).padStart(4)}  ${t.no} ${label}`);
  }
}
fs.writeFileSync(path.join(dir, 'themes.json'), JSON.stringify(themes.map((t) => ({ id: t.id, no: t.no, name: t.name, vibe: t.vibe })), null, 1));
const groups = [['Catch Board, as you designed it (31 to 32)', (t) => t.group === 'adopt'], ['Catch Board layout blended with other styles (33 to 38)', (t) => t.group === 'blend'], ['Card layout using the Catch Board ideas (39 to 41)', (t) => t.group === 'idea'], ['Skins on the original card layout (13 to 30)', (t) => !t.group]];
const card = (t) => '<a class="c" href="' + t.id + '.html"><img src="previews/' + t.id + '.png" alt=""><div><b>' + t.no + ' ' + t.name + '</b><span>' + t.vibe + '</span></div></a>';
const idx = '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>FreshCatch style options 13 to 41</title><style>body{margin:0;background:#f3f1ec;font-family:Inter,system-ui,sans-serif;color:#111}header{padding:28px 40px}h1{margin:0 0 6px;font-size:30px}h2{margin:26px 40px 12px;font-size:21px}p{margin:0;color:#444;max-width:780px;line-height:1.5}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;padding:0 40px 20px}.c{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.1);text-decoration:none;color:inherit;display:block}.c img{width:100%;height:340px;object-fit:cover;object-position:top;display:block;border-bottom:1px solid #ddd}.c div{padding:12px 16px}.c b{font-size:18px}.c span{display:block;font-size:13px;color:#555;margin-top:4px;line-height:1.4}</style></head><body><header><h1>FreshCatch style options 13 to 41</h1><p>Click a card to open the full page for that style. Options 01 to 12 are the boards in the Figma file. Tell me the numbers you like, or which ones to blend.</p></header>' + groups.map(([title, f]) => '<h2>' + title + '</h2><div class="g">' + themes.filter(f).map(card).join('') + '</div>').join('') + '</body></html>';
fs.writeFileSync(path.join(dir, 'index.html'), idx);
console.log(report.join('\n'));
console.log(`\nbuilt ${themes.length} pages and index.html`);
