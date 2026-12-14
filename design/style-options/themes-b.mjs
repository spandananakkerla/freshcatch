import { leaf } from './icons.mjs';
const LEDE = 'Pick your cut and the exact weight. We cut it after you order and bring it in your same-day slot.';
const TXT = 'Fresh fish, chicken and mutton, ';
const col = (a, b, c, ink) => ({ a, b, c, ink });

// ---------- 19 Bauhaus ----------
const bauhaus = {
  id: '19-bauhaus', no: '19', name: 'Bauhaus',
  vibe: 'Pure geometry. Circles, squares and triangles in primary red, blue and yellow on warm paper, with bold uppercase sans type. Graphic, rational and instantly recognisable.',
  typeNote: 'Josefin Sans (headings and text); prices in Inter',
  gf: 'family=Josefin+Sans:wght@400;600;700',
  vars: { bg: '#F5F1E8', surface: '#ffffff', ink: '#111111', muted: '#3F3F3F', brand: '#111111', brandInk: '#ffffff', line: '#111111', headFont: "'Josefin Sans'", bodyFont: "'Josefin Sans'", headWeight: 700, cardRadius: '0', cardBorder: '3px solid #111111', btnRadius: '0', t1: '#F2C230', t2: '#D62828', t3: '#1D4ED8', t4: '#F5F1E8', footBg: '#111111', footInk: '#F5F1E8', pillR: '0', markRadius: '999px', markBg: '#D62828', cardTitle: '20px', secSize: '38px' },
  iconMode: 'fill', ic: { chicken: col('#D62828', '#ffffff', '#ffffff', '#111111'), mutton: col('#ffffff', '#F2C230', '#ffffff', '#111111'), fish: col('#ffffff', '#F2C230', '#ffffff', '#111111'), prawn: col('#D62828', '#F2C230', '#ffffff', '#111111') }, logo: { body: '#ffffff', tail: '#F2C230', eye: '#D62828' },
  swatches: [['Paper', '#F5F1E8'], ['Black', '#111111'], ['Red', '#D62828'], ['Blue', '#1D4ED8'], ['Yellow', '#F2C230'], ['Grey', '#3F3F3F']],
  pairs: [['#111111', '#F5F1E8', 'black on paper'], ['#3F3F3F', '#F5F1E8', 'muted on paper'], ['#ffffff', '#111111', 'white on black button'], ['#F5F1E8', '#111111', 'footer'], ['#111111', '#F2C230', 'black on yellow']],
  css: `h1,h2,h3,.logo{text-transform:uppercase;letter-spacing:.02em}.hero{padding:34px 0 6px}.hgrid{display:grid;grid-template-columns:1.05fr .95fr;gap:40px;align-items:center;border:3px solid #111;background:#fff;padding:48px}
h1{font-size:56px;line-height:1.04}h1 em{font-style:normal;background:#F2C230;padding:0 8px}.lede{margin:20px 0 26px;font-size:19px;color:var(--muted);max-width:460px}.acts{display:flex;gap:12px}.btn{text-transform:uppercase;letter-spacing:.1em}.btn.ghost{border-width:3px}
.art{position:relative;height:380px}.art i,.art span{position:absolute}.circ{width:260px;height:260px;border-radius:50%;background:#D62828;left:20px;top:20px}.sqr{width:200px;height:200px;background:#1D4ED8;left:170px;top:150px;display:grid;place-items:center}
.tri{width:0;height:0;border-left:80px solid transparent;border-right:80px solid transparent;border-bottom:140px solid #F2C230;right:10px;top:10px}.bar{width:300px;height:14px;background:#111;left:0;bottom:14px}.dot{width:26px;height:26px;border-radius:50%;background:#111;right:40px;bottom:60px}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hgrid"><div class="copy"><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="art"><i class="circ"></i><span class="sqr">${S('fish', 130)}</span><i class="tri"></i><i class="bar"></i><i class="dot"></i></div></div></div></section>`,
};

// ---------- 20 Herb Garden ----------
const herb = {
  id: '20-herb-garden', no: '20', name: 'Herb Garden',
  vibe: 'Botanical and calm. Sage and cream with deep leaf green, fine line illustrations and leaves growing around a round frame. Natural, wholesome and gently premium.',
  typeNote: 'Marcellus (headings) + Nunito Sans (text); prices in Inter',
  gf: 'family=Marcellus&family=Nunito+Sans:wght@400;600;700',
  vars: { bg: '#F3F5EC', surface: '#ffffff', ink: '#20301F', muted: '#46543F', brand: '#3D5A3A', brandInk: '#ffffff', line: '#D8E0C8', headFont: "'Marcellus'", bodyFont: "'Nunito Sans'", headWeight: 400, cardRadius: '22px', cardShadow: '0 8px 24px rgba(32,48,31,.08)', btnRadius: '999px', t1: '#E3EBD0', t2: '#F1E4D6', t3: '#DCE9E3', t4: '#F4EBC7', footBg: '#20301F', footInk: '#E3EBD0', secSize: '36px' },
  iconMode: 'line', ic: { chicken: { ink: '#20301F', sw: 2.4 }, mutton: { ink: '#20301F', sw: 2.4 }, fish: { ink: '#20301F', sw: 2.4 }, prawn: { ink: '#20301F', sw: 2.4 } },
  swatches: [['Cream', '#F3F5EC'], ['Leaf', '#3D5A3A'], ['Sage', '#E3EBD0'], ['Moss', '#20301F'], ['Clay', '#F1E4D6'], ['Mist', '#DCE9E3']],
  pairs: [['#20301F', '#F3F5EC', 'moss on cream'], ['#46543F', '#F3F5EC', 'muted on cream'], ['#ffffff', '#3D5A3A', 'white on leaf button'], ['#20301F', '#E3EBD0', 'moss on sage'], ['#E3EBD0', '#20301F', 'footer']],
  css: `.hero{padding:34px 0 6px}.hgrid{display:grid;grid-template-columns:1fr 1fr;gap:30px;align-items:center;background:#E3EBD0;border-radius:40px;padding:50px 56px;overflow:hidden}
h1{font-size:54px;line-height:1.1}h1 em{font-style:italic;color:var(--brand)}.lede{margin:18px 0 26px;font-size:18px;color:var(--muted);max-width:450px}.acts{display:flex;gap:12px}.eyebrow{letter-spacing:.24em;text-transform:uppercase;font-size:12px;font-weight:700;color:var(--brand);margin-bottom:14px}
.art{position:relative;height:370px;display:grid;place-items:center}.ring{width:290px;height:290px;border-radius:50%;background:#fff;border:2px solid #3D5A3A;display:grid;place-items:center;box-shadow:0 0 0 12px rgba(255,255,255,.55)}.l{position:absolute}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hgrid"><div class="copy"><div class="eyebrow">Fresh · Natural · Cut to order</div><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="art"><span class="l" style="left:20px;top:10px">${leaf('#7FA06A', -30, 84)}</span><span class="l" style="right:20px;top:20px">${leaf('#9DBB88', 70, 70)}</span><span class="l" style="left:40px;bottom:10px">${leaf('#9DBB88', 190, 64)}</span><span class="l" style="right:30px;bottom:20px">${leaf('#7FA06A', 140, 80)}</span><div class="ring">${S('fish', 190)}</div></div></div></div></section>`,
};

// ---------- 21 Old Butcher ----------
const butcher = {
  id: '21-old-butcher', no: '21', name: 'Old Butcher Shop',
  vibe: 'Vintage shop-label. Cream paper, black ink and butcher red, double-line frames, red-and-cream ticket stripes and a slab serif. Traditional, trustworthy and full of character.',
  typeNote: 'Bevan (headings) + Oswald (labels) + Libre Franklin (text); prices in Inter',
  gf: 'family=Bevan&family=Oswald:wght@500;600&family=Libre+Franklin:wght@400;600;700',
  vars: { bg: '#F2E8D5', surface: '#FBF4E4', ink: '#1A1A1A', muted: '#43403A', brand: '#8C1C13', brandInk: '#ffffff', line: '#1A1A1A', headFont: "'Bevan'", bodyFont: "'Libre Franklin'", headWeight: 400, cardRadius: '4px', cardBorder: '4px double #1A1A1A', btnRadius: '2px', t1: '#EAD9B5', t2: '#E9C9C0', t3: '#D9D6BF', t4: '#F0E0B0', footBg: '#1A1A1A', footInk: '#F2E8D5', pillR: '2px', markRadius: '4px', cardTitle: '22px', secSize: '32px' },
  iconMode: 'fill', ic: { chicken: col('#8C1C13', '#E0B15A', '#FBF4E4', '#1A1A1A'), mutton: col('#8C1C13', '#E9A5A0', '#FBF4E4', '#1A1A1A'), fish: col('#FBF4E4', '#8C1C13', '#FBF4E4', '#1A1A1A'), prawn: col('#8C1C13', '#E0B15A', '#FBF4E4', '#1A1A1A') },
  swatches: [['Paper', '#F2E8D5'], ['Ink', '#1A1A1A'], ['Butcher red', '#8C1C13'], ['Label', '#FBF4E4'], ['Mustard', '#E0B15A'], ['Grey', '#43403A']],
  pairs: [['#1A1A1A', '#F2E8D5', 'ink on paper'], ['#43403A', '#F2E8D5', 'muted on paper'], ['#ffffff', '#8C1C13', 'white on red button'], ['#8C1C13', '#F2E8D5', 'red on paper'], ['#F2E8D5', '#1A1A1A', 'footer'], ['#1A1A1A', '#FBF4E4', 'ink on label']],
  css: `.hero{padding:34px 0 6px}.label{border:6px double #1A1A1A;background:#FBF4E4;position:relative;text-align:center;padding:0 40px 44px}
.stripe{height:20px;margin:0 -40px;background:repeating-linear-gradient(45deg,#8C1C13 0 14px,#FBF4E4 14px 28px);border-bottom:3px solid #1A1A1A}.stripe.b{border-bottom:0;border-top:3px solid #1A1A1A;margin-top:36px}
.pre{font-family:Oswald,sans-serif;letter-spacing:.4em;text-transform:uppercase;font-size:14px;font-weight:600;margin:30px 0 10px;color:#8C1C13}h1{font-size:62px;line-height:1.08;max-width:900px;margin:0 auto}h1 em{font-style:normal;color:#8C1C13}
.sub{font-family:Oswald,sans-serif;letter-spacing:.22em;text-transform:uppercase;font-size:15px;margin:16px 0 0}.lede{margin:16px auto 24px;max-width:520px;color:var(--muted)}.acts{display:flex;gap:12px;justify-content:center}.btn.ghost{border-color:#1A1A1A}
.stamps{display:flex;justify-content:center;gap:22px;margin-top:6px}.stamp{width:88px;height:88px;border-radius:50%;border:3px double #1A1A1A;display:grid;place-items:center;background:#F2E8D5}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="label"><div class="stripe"></div><div class="pre">Purveyors of fine</div><h1>Fresh fish, fowl &amp; mutton, <em>delivered today</em></h1><div class="sub">Cut to order · Same-day slots · Chilled 0–4 °C</div><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div><div class="stripe b"></div></div></div></section>`,
};

// ---------- 22 Deep Sea ----------
const deep = {
  id: '22-deep-sea', no: '22', name: 'Deep Sea',
  vibe: 'Bioluminescent night ocean. Deep navy fading to teal, glowing aqua and coral, floating bubbles and frosted dark cards. Mysterious, modern and clearly about seafood.',
  typeNote: 'Space Grotesk (headings) + Inter (text)',
  gf: 'family=Space+Grotesk:wght@500;700',
  vars: { bg: '#05202E', surface: 'rgba(255,255,255,.06)', ink: '#EAF7FF', muted: '#B7D4E3', brand: '#5EE6E0', brandInk: '#04131F', line: 'rgba(94,230,224,.25)', headFont: "'Space Grotesk'", bodyFont: "'Inter'", headWeight: 700, cardRadius: '22px', cardBorder: '1px solid rgba(94,230,224,.32)', btnRadius: '999px', t1: '#0B3A52', t2: '#0E3F4A', t3: '#0A3350', t4: '#0C3C45', footBg: '#03101A', footInk: '#B7D4E3', headerBg: 'transparent', locBg: 'rgba(255,255,255,.06)', pillBg: '#EAF7FF' },
  iconMode: 'fill', ic: { chicken: col('#FFB86B', '#FFD9A8', '#EAF7FF', '#04131F'), mutton: col('#FF8A7A', '#FFC1B8', '#EAF7FF', '#04131F'), fish: col('#EAF7FF', '#5EE6E0', '#EAF7FF', '#04131F'), prawn: col('#FF8A7A', '#FFC1B8', '#EAF7FF', '#04131F') }, logo: { body: '#04131F', tail: '#04131F', eye: '#5EE6E0' },
  swatches: [['Abyss', '#05202E'], ['Trench', '#04131F'], ['Aqua', '#5EE6E0'], ['Foam', '#EAF7FF'], ['Coral', '#FF8A7A'], ['Mist', '#B7D4E3']],
  pairs: [['#EAF7FF', '#05202E', 'foam on abyss'], ['#B7D4E3', '#05202E', 'mist on abyss'], ['#04131F', '#5EE6E0', 'trench on aqua button'], ['#5EE6E0', '#05202E', 'aqua on abyss'], ['#EAF7FF', '#0B3A52', 'foam on tile'], ['#B7D4E3', '#03101A', 'footer']],
  css: `body{background:linear-gradient(#04131F,#06324A 55%,#04131F)}.hero{padding:30px 0 6px}.hgrid{display:grid;grid-template-columns:1.05fr .95fr;gap:30px;align-items:center;padding:30px 10px}
h1{font-size:62px;line-height:1.06;letter-spacing:-.02em}h1 em{font-style:normal;color:#5EE6E0}.lede{margin:18px 0 26px;font-size:19px;color:var(--muted);max-width:470px}.acts{display:flex;gap:12px}.btn.ghost{color:#5EE6E0;border-color:#5EE6E0}
.art{position:relative;height:380px}.glow{position:absolute;left:50px;top:20px;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,rgba(94,230,224,.55) 0,rgba(94,230,224,.18) 45%,transparent 70%)}
.core{position:absolute;left:100px;top:70px;width:240px;height:240px;border-radius:50%;background:#06324A;border:2px solid rgba(94,230,224,.7);display:grid;place-items:center;box-shadow:0 0 60px rgba(94,230,224,.45)}.b{position:absolute;border-radius:50%;border:2px solid rgba(234,247,255,.6);background:rgba(234,247,255,.08)}
.chip{position:absolute;background:rgba(255,255,255,.08);border:1px solid rgba(94,230,224,.4);border-radius:16px;padding:10px 16px;font-size:14px;color:var(--ink)}.chip b{display:block;font-size:16px}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hgrid"><div class="copy"><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="art"><i class="glow"></i><span class="core">${S('fish', 150)}</span><i class="b" style="width:34px;height:34px;left:30px;top:70px"></i><i class="b" style="width:20px;height:20px;left:60px;top:140px"></i><i class="b" style="width:44px;height:44px;right:30px;top:40px"></i><i class="b" style="width:16px;height:16px;right:70px;top:130px"></i><span class="chip" style="right:0;bottom:40px"><b>Rohu · ₹240/kg</b>In stock today</span><span class="chip" style="left:0;bottom:20px"><b>Tiger prawns · ₹680/kg</b>In stock today</span></div></div></div></section>`,
};

// ---------- 23 Nordic ----------
const nordic = {
  id: '23-nordic', no: '23', name: 'Nordic',
  vibe: 'Scandinavian calm. Oat, clay and charcoal, a refined light serif, soft arches and thin outline illustrations. Warm minimal, comfortable and uncluttered.',
  typeNote: 'Instrument Serif (headings) + DM Sans (text); prices in Inter',
  gf: 'family=Instrument+Serif&family=DM+Sans:wght@400;600;700',
  vars: { bg: '#F4EFE8', surface: '#FBF8F3', ink: '#2E2A27', muted: '#54504B', brand: '#8A4129', brandInk: '#ffffff', line: '#DDD3C6', headFont: "'Instrument Serif'", bodyFont: "'DM Sans'", headWeight: 400, cardRadius: '16px', cardBorder: '1px solid #DDD3C6', btnRadius: '999px', t1: '#E8DFD2', t2: '#EBD9CF', t3: '#DDE3D8', t4: '#EFE5CF', footBg: '#2E2A27', footInk: '#DDD3C6', secSize: '42px', cardTitle: '26px', logoSize: '30px' },
  iconMode: 'line', ic: { chicken: { ink: '#2E2A27', sw: 2 }, mutton: { ink: '#2E2A27', sw: 2 }, fish: { ink: '#2E2A27', sw: 2 }, prawn: { ink: '#2E2A27', sw: 2 } },
  swatches: [['Oat', '#F4EFE8'], ['Clay', '#8A4129'], ['Charcoal', '#2E2A27'], ['Sand', '#E8DFD2'], ['Blush', '#EBD9CF'], ['Sage', '#DDE3D8']],
  pairs: [['#2E2A27', '#F4EFE8', 'charcoal on oat'], ['#54504B', '#F4EFE8', 'muted on oat'], ['#ffffff', '#8A4129', 'white on clay button'], ['#8A4129', '#F4EFE8', 'clay on oat'], ['#DDD3C6', '#2E2A27', 'footer'], ['#54504B', '#FBF8F3', 'muted on card']],
  css: `.hero{padding:40px 0 10px}.hgrid{display:grid;grid-template-columns:1.1fr .9fr;gap:50px;align-items:center}h1{font-size:76px;line-height:1.02;letter-spacing:-.01em}h1 em{font-style:italic;color:var(--brand)}
.lede{margin:22px 0 28px;font-size:19px;color:var(--muted);max-width:470px}.acts{display:flex;gap:22px;align-items:center}.lnk{font-weight:600;border-bottom:2px solid var(--ink);padding-bottom:2px}.eyebrow{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted);margin-bottom:16px}
.art{position:relative;height:420px;display:flex;justify-content:center;align-items:flex-end}.arch{width:310px;height:400px;border-radius:155px 155px 0 0;background:#E8DFD2;display:grid;place-items:center}.dot{position:absolute;right:30px;top:40px;width:120px;height:120px;border-radius:50%;background:#EBD9CF}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hgrid"><div class="copy"><div class="eyebrow">Fresh · Cut to order · Same day</div><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="lnk">How it works</a></div></div><div class="art"><i class="dot"></i><div class="arch">${S('fish', 190)}</div></div></div></div></section>`,
};

// ---------- 24 Doodle ----------
const doodle = {
  id: '24-doodle', no: '24', name: 'Doodle',
  vibe: 'Hand-drawn and friendly. Marker outlines, wobbly corners, hard doodle shadows, highlighter-yellow underlines and tilted stickers on a dotted notebook page. Casual and cheerful.',
  typeNote: 'Kalam Bold (headings) + Patrick Hand (text); prices in Inter',
  gf: 'family=Kalam:wght@700&family=Patrick+Hand',
  vars: { bg: '#FFFDF5', surface: '#ffffff', ink: '#1B1B1B', muted: '#3F3F3F', brand: '#1B1B1B', brandInk: '#ffffff', line: '#1B1B1B', headFont: "'Kalam'", bodyFont: "'Patrick Hand'", headWeight: 700, cardRadius: '18px 6px 20px 8px / 8px 20px 6px 18px', cardBorder: '3px solid #1B1B1B', cardShadow: '5px 5px 0 #1B1B1B', btnRadius: '14px 5px 16px 6px / 6px 16px 5px 14px', t1: '#FFE45E', t2: '#FF8FB1', t3: '#7CC4FF', t4: '#B8F0C8', footBg: '#1B1B1B', footInk: '#FFFDF5', cardTitle: '24px', markBg: '#FFE45E', pillBorder: '2px solid #1B1B1B', bodySize: '19px' },
  iconMode: 'fill', ic: { chicken: col('#E8802E', '#FFD27A', '#ffffff', '#1B1B1B'), mutton: col('#ffffff', '#FF8FB1', '#ffffff', '#1B1B1B'), fish: col('#ffffff', '#FFE45E', '#ffffff', '#1B1B1B'), prawn: col('#FF6B4A', '#FFE45E', '#ffffff', '#1B1B1B') }, logo: { body: '#1B1B1B', tail: '#FF6B4A', eye: '#FFE45E' },
  swatches: [['Paper', '#FFFDF5'], ['Marker', '#1B1B1B'], ['Highlighter', '#FFE45E'], ['Pink', '#FF8FB1'], ['Sky', '#7CC4FF'], ['Mint', '#B8F0C8']],
  pairs: [['#1B1B1B', '#FFFDF5', 'marker on paper'], ['#3F3F3F', '#FFFDF5', 'muted on paper'], ['#ffffff', '#1B1B1B', 'white on marker button'], ['#1B1B1B', '#FFE45E', 'marker on highlighter'], ['#FFFDF5', '#1B1B1B', 'footer']],
  css: `body{font-size:19px;background-image:radial-gradient(#d9d4c3 1px,transparent 1px);background-size:22px 22px}.hero{padding:34px 0 6px}.hgrid{display:grid;grid-template-columns:1.05fr .95fr;gap:40px;align-items:center}
h1{font-size:64px;line-height:1.05}h1 em{font-style:normal;background:linear-gradient(transparent 58%,#FFE45E 58%);padding:0 4px}.lede{margin:18px 0 26px;font-size:21px;color:var(--muted);max-width:480px}.acts{display:flex;gap:14px}.btn{border-width:3px;box-shadow:4px 4px 0 #FF8FB1}.btn.ghost{background:#fff;box-shadow:4px 4px 0 #7CC4FF}
.art{position:relative;height:400px}.st{position:absolute;background:#fff;border:3px solid #1B1B1B;box-shadow:6px 6px 0 #1B1B1B;display:grid;place-items:center;border-radius:20px 6px 22px 8px / 8px 22px 6px 20px}.a1{width:230px;height:230px;left:20px;top:40px;transform:rotate(-5deg);background:#7CC4FF}.a2{width:170px;height:170px;right:20px;top:10px;transform:rotate(6deg);background:#FFE45E}.a3{width:170px;height:170px;right:70px;bottom:10px;transform:rotate(-3deg);background:#FF8FB1}
.note{position:absolute;left:10px;bottom:20px;font-family:Kalam,cursive;font-weight:700;font-size:22px;transform:rotate(-4deg);background:#B8F0C8;border:3px solid #1B1B1B;padding:6px 14px;border-radius:12px 4px 14px 5px / 5px 14px 4px 12px}`,
  hero: ({ S }) => `<section class="hero"><div class="in"><div class="hgrid"><div class="copy"><h1>${TXT}<em>delivered today</em></h1><p class="lede">${LEDE}</p><div class="acts"><a class="btn">Shop fresh today</a><a class="btn ghost">How it works</a></div></div><div class="art"><span class="st a1">${S('fish', 150)}</span><span class="st a2">${S('chicken', 100)}</span><span class="st a3">${S('prawn', 100)}</span><span class="note">cut fresh for you!</span></div></div></div></section>`,
};

export const themesB = [bauhaus, herb, butcher, deep, nordic, doodle];
