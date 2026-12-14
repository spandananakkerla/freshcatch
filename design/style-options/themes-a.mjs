import { leaf } from './icons.mjs';
const LEDE = 'Pick your cut and the exact weight. We cut it after you order and bring it in your same-day slot.';
const TXT = 'Fresh fish, chicken and mutton, ';
const col = (a, b, c, ink) => ({ a, b, c, ink });

// ---------- 13 Clean Fresh ----------
const clean = {
  id: '13-clean-fresh', no: '13', name: 'Clean Fresh',
  vibe: 'Health-forward and bright. Crisp white, mint and deep green, rounded shapes, leaf accents and a stats strip that says "chilled and cut to order". Feels clean and reassuring.',
  typeNote: 'Plus Jakarta Sans (headings and text); prices in Inter',
  gf: 'family=Plus+Jakarta+Sans:wght@400;600;700;800',
  vars: { bg: '#F7FBF8', surface: '#ffffff', ink: '#10281C', muted: '#3B5546', brand: '#0B5C34', brandInk: '#ffffff', line: '#D5E8DC', headFont: "'Plus Jakarta Sans'", bodyFont: "'Plus Jakarta Sans'", headWeight: 800, cardRadius: '22px', cardShadow: '0 8px 28px rgba(16,40,28,.09)', btnRadius: '14px', t1: '#DDF3E4', t2: '#FFE9DD', t3: '#DDEEF7', t4: '#FFF0C9', footBg: '#0B3D24', footInk: '#DDF3E4', pillR: '10px', markRadius: '12px' },
  iconMode: 'fill', ic: { chicken: col('#D9822B', '#F2B66D', '#ffffff', '#10281C'), mutton: col('#C2554D', '#E48A82', '#ffffff', '#10281C'), fish: col('#ffffff', '#3A8DB5', '#ffffff', '#10281C'), prawn: col('#F26B4F', '#FFB59E', '#ffffff', '#10281C') },
  swatches: [['Snow', '#F7FBF8'], ['Forest', '#0B5C34'], ['Mint', '#DDF3E4'], ['Ink', '#10281C'], ['Peach', '#FFE9DD'], ['Sky', '#DDEEF7']],
  pairs: [['#10281C', '#F7FBF8', 'ink on snow'], ['#3B5546', '#F7FBF8', 'muted on snow'], ['#ffffff', '#0B5C34', 'white on forest button'], ['#10281C', '#DDF3E4', 'ink on mint hero'], ['#0B5C34', '#DDF3E4', 'forest on mint (emphasis)'], ['#3B5546', '#DDF3E4', 'muted on mint'], ['#DDF3E4', '#0B3D24', 'footer']],
  css: `.hero{padding:34px 0 6px}.hbox{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;background:#DDF3E4;border-radius:36px;padding:48px 52px;overflow:hidden}
h1{font-size:54px;letter-spacing:-.02em}h1 em{font-style:normal;color:var(--brand)}.chip{display:inline-block;background:#fff;border-radius:999px;padding:6px 16px;font-weight:700;font-size:14px;color:#0B5C34;margin-bottom:18px}
.lede{margin:16px 0 24px;font-size:18px;color:var(--muted);max-width:480px}.acts{display:flex;gap:12px}
.stats{list-style:none;display:flex;gap:28px;padding:0;margin:28px 0 0}.stats li{font-size:14px;color:var(--muted)}.stats b{display:block;font-size:22px;color:var(--ink)}
.art{position:relative;height:350px}.blob{position:absolute;inset:20px 10px;border-radius:46% 54% 50% 50%/55% 45% 55% 45%;background:#fff;opacity:.7}
.c{position:absolute;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 14px 30px rgba(16,40,28,.15)}
.c1{width:210px;height:210px;left:90px;top:50px}.c2{width:120px;height:120px;left:10px;top:200px}.c3{width:110px;height:110px;right:10px;top:30px}.c4{width:90px;height:90px;right:40px;bottom:20px}
.lf{position:absolute}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hbox"><div class="copy"><span class="chip">100% fresh · chilled 0–4 °C</span><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div><ul class="stats"><li><b>Cut</b>after you order</li><li><b>0–4 °C</b>chilled chain</li><li><b>Same-day</b>delivery slots</li></ul></div><div class="art"><i class="blob"></i><span class="lf" style="left:0;top:20px">${leaf('#7CC79A', -20, 64)}</span><span class="lf" style="right:0;bottom:60px">${leaf('#A7DDBC', 60, 78)}</span><span class="c c1">${S('fish', 120)}</span><span class="c c2">${S('chicken', 62)}</span><span class="c c3">${S('mutton', 60)}</span><span class="c c4">${S('prawn', 52)}</span></div></div></div></section>`,
};

// ---------- 14 Sunset Glow ----------
const sunset = {
  id: '14-sunset-glow', no: '14', name: 'Sunset Glow',
  vibe: 'Warm and glossy. A soft apricot-to-pink gradient, shiny orbs, big rounded geometric type and gradient buttons. Energetic and appetising without being loud.',
  typeNote: 'Syne ExtraBold (headings) + Nunito Sans (text); prices in Inter',
  gf: 'family=Syne:wght@700;800&family=Nunito+Sans:wght@400;600;700',
  vars: { bg: '#FFF8F3', surface: '#ffffff', ink: '#2B1420', muted: '#5A3B49', brand: '#8F1D3A', brandInk: '#ffffff', line: '#F0DCE0', headFont: "'Syne'", bodyFont: "'Nunito Sans'", headWeight: 800, cardRadius: '26px', cardShadow: '0 12px 30px rgba(143,29,58,.12)', btnRadius: '999px', t1: '#FFE3C7', t2: '#FFD3DC', t3: '#F3D9FA', t4: '#FFE9B8', footBg: '#2B1420', footInk: '#FFD9E0', cardTitle: '17px' },
  iconMode: 'fill', ic: { chicken: col('#E8802E', '#F5B66D', '#ffffff', '#2B1420'), mutton: col('#D9455F', '#F7A3B0', '#ffffff', '#2B1420'), fish: col('#ffffff', '#E2406C', '#ffffff', '#2B1420'), prawn: col('#F2644A', '#FFB59E', '#ffffff', '#2B1420') },
  swatches: [['Cream', '#FFF8F3'], ['Berry', '#8F1D3A'], ['Apricot', '#FFD9B8'], ['Blush', '#FFB8C6'], ['Orchid', '#EBC0F5'], ['Ink', '#2B1420']],
  pairs: [['#2B1420', '#FFF8F3', 'ink on cream'], ['#5A3B49', '#FFF8F3', 'muted on cream'], ['#ffffff', '#8F1D3A', 'white on berry'], ['#2B1420', '#FFB8C6', 'ink on blush (hero)'], ['#2B1420', '#FFD9B8', 'ink on apricot (hero)'], ['#2B1420', '#EBC0F5', 'ink on orchid (hero)'], ['#5A3B49', '#FFB8C6', 'muted on blush (hero)'], ['#8F1D3A', '#FFD9B8', 'berry on apricot (emphasis)']],
  css: `.hero{padding:30px 0 6px}.hbox{position:relative;display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:30px;border-radius:40px;padding:54px 56px;background:linear-gradient(120deg,#FFD9B8 0%,#FFB8C6 55%,#EBC0F5 100%);overflow:hidden}
h1{font-size:60px;letter-spacing:-.03em}h1 em{font-style:normal;color:var(--brand)}.lede{margin:18px 0 26px;font-size:19px;color:var(--ink);max-width:470px}
.btn{background:linear-gradient(90deg,#8F1D3A,#B3204F);border-color:transparent}.btn.ghost{background:rgba(255,255,255,.55);color:var(--ink);border-color:var(--ink)}.acts{display:flex;gap:12px}
.art{position:relative;height:340px}.orb{position:absolute;border-radius:50%;box-shadow:0 20px 40px rgba(143,29,58,.25)}
.o1{width:250px;height:250px;right:40px;top:20px;background:radial-gradient(circle at 30% 25%,#fff 0,#ffd0a8 16%,#ff8a5b 55%,#e2406c 100%)}.o2{width:130px;height:130px;left:10px;bottom:20px;background:radial-gradient(circle at 30% 25%,#fff 0,#ffe0f2 18%,#d787f0 60%,#9a43c9 100%)}.o3{width:70px;height:70px;right:0;bottom:30px;background:radial-gradient(circle at 30% 25%,#fff 0,#fff1b8 20%,#ffc233 70%)}
.sq{position:absolute;background:#fff;border-radius:26px;display:grid;place-items:center;box-shadow:0 16px 30px rgba(43,20,32,.18)}.s1{width:170px;height:170px;right:80px;top:70px;transform:rotate(-6deg)}.s2{width:104px;height:104px;left:50px;top:30px;transform:rotate(8deg)}.s3{width:96px;height:96px;left:160px;bottom:0;transform:rotate(-4deg)}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hbox"><div class="copy"><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="art"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i><span class="sq s1">${S('fish', 110)}</span><span class="sq s2">${S('chicken', 62)}</span><span class="sq s3">${S('prawn', 58)}</span></div></div></div></section>`,
};

// ---------- 15 Chalkboard ----------
const chalk = {
  id: '15-chalkboard', no: '15', name: 'Chalkboard Butcher',
  vibe: 'A shop-front menu board. Slate green, chalk white and a warm yellow, hand-lettered headlines, dashed chalk borders and a "today\'s specials" list with dotted price leaders. Friendly and very local.',
  typeNote: 'Caveat Bold (headings) + Nunito (text); prices in Inter',
  gf: 'family=Caveat:wght@600;700&family=Nunito:wght@400;600;700',
  vars: { bg: '#1F2A27', surface: '#27342F', ink: '#F4F1E8', muted: '#CFCABB', brand: '#F2D675', brandInk: '#1F2A27', line: 'rgba(244,241,232,.35)', headFont: "'Caveat'", bodyFont: "'Nunito'", headWeight: 700, cardRadius: '6px', cardBorder: '2px dashed rgba(244,241,232,.55)', btnRadius: '8px', t1: 'rgba(255,255,255,.04)', t2: 'rgba(255,255,255,.07)', t3: 'rgba(255,255,255,.04)', t4: 'rgba(255,255,255,.07)', footBg: '#161E1C', footInk: '#CFCABB', secSize: '46px', cardTitle: '30px', logoSize: '34px', markRadius: '8px', pillBg: '#F4F1E8' },
  iconMode: 'line', ic: { chicken: { ink: '#F4F1E8', sw: 2.8 }, mutton: { ink: '#F4F1E8', sw: 2.8 }, fish: { ink: '#F4F1E8', sw: 2.8 }, prawn: { ink: '#F4F1E8', sw: 2.8 } }, logo: { body: '#1F2A27', tail: '#1F2A27', eye: '#F2D675' },
  swatches: [['Slate', '#1F2A27'], ['Board', '#243330'], ['Chalk', '#F4F1E8'], ['Yellow', '#F2D675'], ['Coral', '#F28B82'], ['Wood', '#8A5A38']],
  pairs: [['#F4F1E8', '#1F2A27', 'chalk on slate'], ['#CFCABB', '#1F2A27', 'muted on slate'], ['#1F2A27', '#F2D675', 'slate on yellow button'], ['#F2D675', '#243330', 'yellow on board'], ['#F4F1E8', '#243330', 'chalk on board'], ['#CFCABB', '#27342F', 'muted on card'], ['#CFCABB', '#161E1C', 'footer']],
  css: `.hero{padding:30px 0 6px}.board{border:14px solid #8A5A38;border-radius:8px;background:#243330;box-shadow:inset 0 0 50px rgba(0,0,0,.5),0 10px 26px rgba(0,0,0,.4);padding:36px 46px;display:grid;grid-template-columns:1.1fr .9fr;gap:44px;align-items:center}
h1{font-size:84px;line-height:.98}h1 em{font-style:normal;color:#F2D675;background:linear-gradient(transparent 86%,rgba(242,214,117,.7) 86%)}.lede{margin:16px 0 22px;font-size:19px;color:var(--muted);max-width:470px}.acts{display:flex;gap:12px}.btn.ghost{color:var(--ink);border-color:var(--ink)}
.menu{border:2px dashed rgba(244,241,232,.55);padding:22px 26px;border-radius:6px;position:relative}.menu h3{font-size:44px;color:#F2D675;margin-bottom:8px;text-align:center}.menu ul{list-style:none;padding:0}.menu li{display:flex;align-items:baseline;gap:8px;font-size:22px;padding:5px 0}
.menu li i{flex:1;border-bottom:3px dotted rgba(244,241,232,.5);transform:translateY(-5px)}.menu li b{font-family:Inter,sans-serif;font-size:20px}.menu .note{margin-top:10px;font-size:15px;color:var(--muted);text-align:center}
.cat,.card{background:var(--surface)}.pill{color:#1b5e20}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="board"><div class="copy"><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="menu"><h3>Today's catch</h3><ul><li>Broiler chicken<i></i><b>₹220/kg</b></li><li>Rohu (fish)<i></i><b>₹240/kg</b></li><li>Goat mutton<i></i><b>₹780/kg</b></li><li>Tiger prawns<i></i><b>₹680/kg</b></li></ul><p class="note">Cut to order · same-day slots</p></div></div></div></section>`,
};

// ---------- 16 Art Deco ----------
function sunburst() {
  let s = '<svg viewBox="0 0 800 330" preserveAspectRatio="xMidYMax slice" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">';
  for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; s += `<line x1="400" y1="330" x2="${(400 + Math.cos(a) * 620).toFixed(1)}" y2="${(330 + Math.sin(a) * 620).toFixed(1)}" stroke="#D4AF37" stroke-opacity=".28" stroke-width="1.4"/>`; }
  for (const r of [70, 120, 170, 220]) s += `<path d="M${400 - r} 330 A${r} ${r} 0 0 1 ${400 + r} 330" fill="none" stroke="#D4AF37" stroke-opacity=".5" stroke-width="1.6"/>`;
  return s + '</svg>';
}
const deco = {
  id: '16-art-deco', no: '16', name: 'Art Deco',
  vibe: 'Gatsby-era glamour. Near-black with ivory and polished gold, radiating sunburst lines, stepped gold frames and a display serif. Premium, theatrical and very confident.',
  typeNote: 'Limelight (headings) + Josefin Sans (text); prices in Inter',
  gf: 'family=Limelight&family=Josefin+Sans:wght@400;600;700',
  vars: { bg: '#0E0E10', surface: '#17171A', ink: '#F3E9D2', muted: '#C9BFA5', brand: '#D4AF37', brandInk: '#0E0E10', line: '#4A4224', headFont: "'Limelight'", bodyFont: "'Josefin Sans'", headWeight: 400, cardRadius: '0', cardBorder: '1px solid #D4AF37', btnRadius: '0', t1: '#1D1A10', t2: '#241615', t3: '#101C20', t4: '#201A12', footBg: '#08080A', footInk: '#C9BFA5', pillR: '0', markRadius: '0', pillBorder: '1px solid #D4AF37', cardTitle: '24px' },
  iconMode: 'line', ic: { chicken: { ink: '#D4AF37', sw: 2.4 }, mutton: { ink: '#D4AF37', sw: 2.4 }, fish: { ink: '#D4AF37', sw: 2.4 }, prawn: { ink: '#D4AF37', sw: 2.4 } }, logo: { body: '#0E0E10', tail: '#0E0E10', eye: '#D4AF37' },
  swatches: [['Onyx', '#0E0E10'], ['Panel', '#17171A'], ['Ivory', '#F3E9D2'], ['Gold', '#D4AF37'], ['Sand', '#C9BFA5'], ['Bronze', '#4A4224']],
  pairs: [['#F3E9D2', '#0E0E10', 'ivory on onyx'], ['#C9BFA5', '#0E0E10', 'sand on onyx'], ['#0E0E10', '#D4AF37', 'onyx on gold button'], ['#D4AF37', '#0E0E10', 'gold on onyx'], ['#C9BFA5', '#17171A', 'sand on panel'], ['#C9BFA5', '#08080A', 'footer']],
  css: `.hero{padding:34px 0 6px}.frame{position:relative;overflow:hidden;border:1px solid #D4AF37;outline:1px solid #D4AF37;outline-offset:8px;margin:8px;padding:60px 40px 56px;text-align:center;background:linear-gradient(#111114,#0E0E10)}
.frame>*{position:relative}.eyebrow{letter-spacing:.38em;text-transform:uppercase;font-size:13px;color:#D4AF37;font-weight:700}h1{font-size:66px;line-height:1.08;margin:16px auto 0;max-width:900px}h1 em{font-style:normal;color:#D4AF37}
.lede{margin:18px auto 28px;color:var(--muted);font-size:19px;max-width:560px}.acts{display:flex;gap:14px;justify-content:center}.btn{letter-spacing:.14em;text-transform:uppercase;font-size:14px}.btn.ghost{color:#D4AF37;border-color:#D4AF37}
.cat,.card{outline:1px solid rgba(212,175,55,.25);outline-offset:-6px}`,
  hero: () => `<section class="hero"><div class="in"><div class="frame">${sunburst()}<div class="eyebrow">Fresh · Cut to order · Today</div><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div></div></section>`,
};

// ---------- 17 Washi ----------
const washi = {
  id: '17-washi', no: '17', name: 'Washi Minimal',
  vibe: 'Japanese-inspired calm. Warm paper white, ink black, one vermilion seal, a thin-line fish and a lot of quiet space. Precise and refined, like a good sushi counter.',
  typeNote: 'Shippori Mincho (headings) + Zen Kaku Gothic New (text); prices in Inter',
  gf: 'family=Shippori+Mincho:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Noto+Serif+JP:wght@700',
  vars: { bg: '#FAF7F0', surface: '#FAF7F0', ink: '#1D1D1B', muted: '#4A4A45', brand: '#1D1D1B', brandInk: '#FAF7F0', line: '#D9D3C4', headFont: "'Shippori Mincho'", bodyFont: "'Zen Kaku Gothic New'", headWeight: 600, cardRadius: '2px', cardBorder: '1px solid #D9D3C4', btnRadius: '2px', t1: '#F1ECE0', t2: '#F1ECE0', t3: '#F1ECE0', t4: '#F1ECE0', footBg: '#1D1D1B', footInk: '#D9D3C4', pillR: '2px', markRadius: '2px', markBg: '#A82414' },
  iconMode: 'line', ic: { chicken: { ink: '#1D1D1B', sw: 1.8 }, mutton: { ink: '#1D1D1B', sw: 1.8 }, fish: { ink: '#1D1D1B', sw: 1.8 }, prawn: { ink: '#1D1D1B', sw: 1.8 } }, logo: { body: '#FAF7F0', tail: '#FAF7F0', eye: '#A82414' },
  swatches: [['Washi', '#FAF7F0'], ['Sumi', '#1D1D1B'], ['Vermilion', '#A82414'], ['Stone', '#F1ECE0'], ['Line', '#D9D3C4'], ['Grey', '#4A4A45']],
  pairs: [['#1D1D1B', '#FAF7F0', 'sumi on washi'], ['#4A4A45', '#FAF7F0', 'muted on washi'], ['#FAF7F0', '#1D1D1B', 'washi on sumi button'], ['#ffffff', '#A82414', 'white on vermilion seal'], ['#A82414', '#FAF7F0', 'vermilion on washi'], ['#D9D3C4', '#1D1D1B', 'footer']],
  css: `.hero{padding:44px 0 20px}.hgrid{display:grid;grid-template-columns:60px 1.1fr 1fr;gap:40px;align-items:center}
.vert{writing-mode:vertical-rl;letter-spacing:.5em;font-size:13px;text-transform:uppercase;color:var(--muted);justify-self:center;border-left:1px solid var(--line);padding-left:14px}
h1{font-size:60px;line-height:1.2;font-weight:600}h1 em{font-style:normal;border-bottom:3px solid #A82414;padding-bottom:2px}.lede{margin:22px 0 28px;color:var(--muted);font-size:18px;max-width:440px}.acts{display:flex;gap:16px;align-items:center}.btn.ghost{border-color:var(--line)}
.art{position:relative;height:400px;display:grid;place-items:center}.sun{position:absolute;width:300px;height:300px;border-radius:50%;background:#A82414;opacity:.92}.fishline{position:relative}
.seal{position:absolute;right:20px;bottom:10px;width:78px;height:78px;background:#A82414;color:#fff;display:grid;place-items:center;font-family:'Noto Serif JP',serif;font-weight:700;font-size:44px;transform:rotate(-4deg)}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hgrid"><div class="vert">Fresh · Cut to order · Same day</div><div class="copy"><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="art"><i class="sun"></i><span class="fishline">${iconWhite(S('fish', 250))}</span><span class="seal">鮮</span></div></div></div></section>`,
};
function iconWhite(svg) { return svg.replace(/stroke="#1D1D1B"/g, 'stroke="#FAF7F0"').replace(/fill="#1D1D1B"/g, 'fill="#FAF7F0"'); }

// ---------- 18 Azulejo ----------
const star = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ffffff"/><path d="M32 6 L38 26 L58 32 L38 38 L32 58 L26 38 L6 32 L26 26 Z" fill="none" stroke="#1D4A9E" stroke-width="2"/><circle cx="32" cy="32" r="5" fill="#1D4A9E"/><circle cx="0" cy="0" r="6" fill="none" stroke="#1D4A9E" stroke-width="2"/><circle cx="64" cy="0" r="6" fill="none" stroke="#1D4A9E" stroke-width="2"/><circle cx="0" cy="64" r="6" fill="none" stroke="#1D4A9E" stroke-width="2"/><circle cx="64" cy="64" r="6" fill="none" stroke="#1D4A9E" stroke-width="2"/></svg>');
const azulejo = {
  id: '18-azulejo', no: '18', name: 'Azulejo',
  vibe: 'Mediterranean tile-shop charm. Cobalt blue on warm white with terracotta accents and a hand-painted tile pattern. Sunny, crafted and a little bit seaside.',
  typeNote: 'Libre Baskerville (headings) + Lato (text); prices in Inter',
  gf: 'family=Libre+Baskerville:wght@400;700&family=Lato:wght@400;700',
  vars: { bg: '#FDFBF5', surface: '#ffffff', ink: '#0F2A5E', muted: '#35476B', brand: '#1D4A9E', brandInk: '#ffffff', line: '#C9D6EE', headFont: "'Libre Baskerville'", bodyFont: "'Lato'", headWeight: 700, cardRadius: '12px', cardBorder: '2px solid #1D4A9E', btnRadius: '10px', t1: '#E6EEFB', t2: '#F8DDD0', t3: '#E6EEFB', t4: '#F8DDD0', footBg: '#0F2A5E', footInk: '#E6EEFB', markRadius: '10px', pillR: '8px', cardTitle: '20px' },
  iconMode: 'fill', ic: { chicken: col('#C8643B', '#F0B493', '#ffffff', '#0F2A5E'), mutton: col('#C8643B', '#F0B493', '#ffffff', '#0F2A5E'), fish: col('#ffffff', '#1D4A9E', '#ffffff', '#0F2A5E'), prawn: col('#C8643B', '#F0B493', '#ffffff', '#0F2A5E') },
  swatches: [['Linen', '#FDFBF5'], ['Cobalt', '#1D4A9E'], ['Navy', '#0F2A5E'], ['Terracotta', '#C8643B'], ['Clay', '#F8DDD0'], ['Glaze', '#E6EEFB']],
  pairs: [['#0F2A5E', '#FDFBF5', 'navy on linen'], ['#35476B', '#FDFBF5', 'muted on linen'], ['#ffffff', '#1D4A9E', 'white on cobalt'], ['#E6EEFB', '#0F2A5E', 'footer'], ['#0F2A5E', '#E6EEFB', 'navy on glaze'], ['#0F2A5E', '#F8DDD0', 'navy on clay']],
  css: `.band{height:34px;background:url("data:image/svg+xml,${star}") repeat-x;background-size:34px 34px;border-bottom:2px solid #1D4A9E}.hero{padding:30px 0 6px}
.hgrid{display:grid;grid-template-columns:1.1fr .9fr;gap:44px;align-items:center}h1{font-size:50px;line-height:1.14}h1 em{font-style:italic;color:#C8643B;color:#9A431D}.lede{margin:18px 0 26px;font-size:19px;color:var(--muted);max-width:470px}.acts{display:flex;gap:12px}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#1D4A9E;padding:6px;border-radius:14px;width:380px;justify-self:center}.tile{aspect-ratio:1;background:#fff url("data:image/svg+xml,${star}");background-size:100% 100%;display:grid;place-items:center;border-radius:6px}
.tile.c{background:#E6EEFB}.eyebrow{font-weight:700;letter-spacing:.2em;text-transform:uppercase;font-size:13px;color:#1D4A9E;margin-bottom:14px}`,
  hero: ({ S }) => `<div class="band"></div><section class="hero"><div class="in"><div class="hgrid"><div class="copy"><div class="eyebrow">Fresh · Cut to order · Today</div><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="tiles"><span class="tile"></span><span class="tile"></span><span class="tile"></span><span class="tile"></span><span class="tile c">${S('fish', 74)}</span><span class="tile"></span><span class="tile"></span><span class="tile"></span><span class="tile"></span></div></div></div></section>`,
};

export const themesA = [clean, sunset, chalk, deco, washi, azulejo];
