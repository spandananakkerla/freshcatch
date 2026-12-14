import { themesA } from './themes-a.mjs';
import { themesB } from './themes-b.mjs';
import { themesC } from './themes-c.mjs';
const [clean, , chalk] = themesA;
const [, , butcher, deep, nordic] = themesB;
const [, , blueprint] = themesC;
const col = (a, b, c, ink) => ({ a, b, c, ink });
const line = (ink, sw = 2.4) => ({ chicken: { ink, sw }, mutton: { ink, sw }, fish: { ink, sw }, prawn: { ink, sw } });

// ---------------- A. Catch Board adopted ----------------
const boardBase = {
  gf: 'family=Lora:wght@600;700', layout: 'board', group: 'adopt', iconMode: 'line', ic: line('#1F5C45'), logo: { body: '#ffffff', tail: '#E7C7B9', eye: '#1F5C45' },
  vars: { bg: '#EFE6D3', surface: '#FFFBF1', ink: '#1B2A22', muted: '#5E6B63', brand: '#1F5C45', brandInk: '#ffffff', line: '#E2D6BE', cta: '#B2371E', ctaInk: '#ffffff', bad: '#B2371E', good: '#1F5C45', track: '#E6DCC6', tile: '#EADFCB', t1: '#EADFCB', t2: '#EADFCB', t3: '#EADFCB', t4: '#EADFCB', headFont: "'Lora'", bodyFont: "'Inter'", headWeight: 700, cardRadius: '14px', btnRadius: '999px', small: '12px', bdH1: '42px', headerBg: '#F7EFDC', footBg: '#1F5C45', footInk: '#EFE6D3', markRadius: '10px' },
  css: '',
};
const original = {
  ...boardBase, id: '31-catch-board-original', no: '31', name: 'Catch Board (as designed)',
  vibe: 'Your design, recreated in HTML as faithfully as I could from the exported images: cream page, forest green, terracotta action, serif headings, a stock-board table with landed times and "left today" bars, a basket panel and a "what are you cooking tonight?" band. Colours are estimated from the images.',
  typeNote: 'Lora (headings) + Inter (text)',
  swatches: [['Cream', '#EFE6D3'], ['Card', '#FFFBF1'], ['Forest', '#1F5C45'], ['Terracotta', '#B2371E'], ['Ink', '#1B2A22'], ['Grey', '#5E6B63']],
  pairs: [['#1B2A22', '#EFE6D3', 'ink on cream'], ['#5E6B63', '#FFFBF1', 'muted grey on card (as estimated)'], ['#ffffff', '#1F5C45', 'white on forest button'], ['#ffffff', '#B2371E', 'white on terracotta button'], ['#B2371E', '#FFFBF1', 'red "only 0.8 kg" on card'], ['#EFE6D3', '#1F5C45', 'footer']],
};
const aaa = {
  ...boardBase, id: '32-catch-board-aaa', no: '32', name: 'Catch Board (AAA-tuned)',
  vibe: 'The same design with the colours and small text corrected for the 7:1 target: darker grey captions, a deeper terracotta button, a darker red for low stock and slightly larger small text. It shows what the adopted version would really look like on the site.',
  typeNote: 'Lora (headings) + Inter (text)',
  swatches: [['Cream', '#EFE6D3'], ['Card', '#FFFBF1'], ['Forest', '#1B5A42'], ['Terracotta', '#A02F18'], ['Ink', '#1B2A22'], ['Grey', '#3D4B43']],
  pairs: [['#1B2A22', '#EFE6D3', 'ink on cream'], ['#3D4B43', '#FFFBF1', 'muted grey on card'], ['#ffffff', '#1B5A42', 'white on forest button'], ['#ffffff', '#A02F18', 'white on terracotta button'], ['#8A1C1C', '#FFFBF1', 'red "only 0.8 kg" on card'], ['#EFE6D3', '#14402F', 'footer']],
};
aaa.vars = { ...boardBase.vars, muted: '#3D4B43', brand: '#1B5A42', cta: '#A02F18', bad: '#8A1C1C', good: '#1B5A42', small: '13px', footBg: '#14402F' };
aaa.ic = line('#1B5A42');

// ---------------- B. Board layout blended with other styles ----------------
const blendBase = { layout: 'board', group: 'blend', css: '' };
const bDeep = {
  ...deep, ...blendBase, id: '33-board-deep-sea', no: '33', name: 'Board × Deep Sea',
  vibe: 'The stock board at night: dark ocean blue, glowing aqua bars and coral for low stock and the checkout button. Feels like a live trading screen for seafood.', typeNote: 'Space Grotesk (headings) + Inter (text)',
  vars: { ...deep.vars, cta: '#FF8A7A', ctaInk: '#04131F', bad: '#FFB4A8', good: '#5EE6E0', track: 'rgba(255,255,255,.16)', tile: '#0B3A52', small: '13px', headerBg: 'transparent', cardBorder: '1px solid rgba(94,230,224,.32)' },
  css: `body{background:linear-gradient(#04131F,#06324A 55%,#04131F)}.bd-search,.chip{background:rgba(255,255,255,.06)}.cook .in2{color:#04131F}`,
};
const bButcher = {
  ...butcher, ...blendBase, id: '34-board-old-butcher', no: '34', name: 'Board × Old Butcher',
  vibe: 'The stock board as a vintage shop ledger: cream paper, black ink, butcher red, double-line card frames and a slab serif.', typeNote: 'Bevan (headings) + Libre Franklin (text)',
  vars: { ...butcher.vars, cta: '#8C1C13', ctaInk: '#ffffff', bad: '#8C1C13', good: '#1A1A1A', track: '#D9CDB0', tile: '#EAD9B5', chipR: '2px', inputR: '2px', small: '13px', bdH1: '40px', cardBorder: '3px double #1A1A1A', btnRadius: '2px' },
};
const bBlue = {
  ...blueprint, ...blendBase, id: '35-board-blueprint', no: '35', name: 'Board × Blueprint',
  vibe: 'The stock board as a technical sheet: blueprint blue with a fine grid, white outlines, monospace figures and survey-yellow bars.', typeNote: 'IBM Plex Sans (headings) + IBM Plex Mono (text)',
  vars: { ...blueprint.vars, cta: '#FFD166', ctaInk: '#0B2A4A', bad: '#FFB4A8', good: '#FFD166', track: 'rgba(234,243,255,.2)', tile: 'rgba(255,255,255,.07)', small: '13px', chipR: '2px', inputR: '2px', bdH1: '40px', cardBorder: '1px dashed rgba(234,243,255,.6)' },
  css: blueprint.css.split('.hero{')[0],
};
const bSpice = {
  ...blendBase, id: '36-board-spice-bazaar', no: '36', name: 'Board × Spice Bazaar',
  vibe: 'The stock board with festive Indian warmth: cream, maroon and saffron, a display serif and rounded saffron call-to-action buttons.', typeNote: 'Abril Fatface (headings) + Poppins (text); prices in Inter',
  gf: 'family=Abril+Fatface&family=Poppins:wght@400;600;700',
  vars: { bg: '#FFF6E5', surface: '#FFFDF7', ink: '#3A1218', muted: '#5A3A33', brand: '#6D1A2A', brandInk: '#FFF6E5', line: '#E2B97A', cta: '#F29A1F', ctaInk: '#3A1218', bad: '#9E1B2B', good: '#1E5B4F', track: '#F0DDB5', tile: '#FCE3B4', t1: '#FCE3B4', t2: '#F6C9C9', t3: '#CFE5DD', t4: '#FFD7A8', headFont: "'Abril Fatface'", bodyFont: "'Poppins'", headWeight: 400, cardRadius: '14px', btnRadius: '10px', chipR: '10px', inputR: '12px', small: '13px', bdH1: '44px', footBg: '#6D1A2A', footInk: '#FFF6E5', markRadius: '12px', cardBorder: '2px solid #E2B97A' },
  iconMode: 'fill', ic: { chicken: col('#C2561F', '#F29A1F', '#ffffff', '#3A1218'), mutton: col('#9E2A3A', '#E48A8F', '#ffffff', '#3A1218'), fish: col('#ffffff', '#1E5B4F', '#ffffff', '#3A1218'), prawn: col('#E5532E', '#F29A1F', '#ffffff', '#3A1218') },
  logo: { body: '#FFF6E5', tail: '#F29A1F', eye: '#6D1A2A' },
  swatches: [['Cream', '#FFF6E5'], ['Maroon', '#6D1A2A'], ['Saffron', '#F29A1F'], ['Green', '#1E5B4F'], ['Ink', '#3A1218'], ['Gold', '#E2B97A']],
  pairs: [['#3A1218', '#FFF6E5', 'ink on cream'], ['#5A3A33', '#FFFDF7', 'muted on card'], ['#FFF6E5', '#6D1A2A', 'cream on maroon button'], ['#3A1218', '#F29A1F', 'ink on saffron'], ['#9E1B2B', '#FFFDF7', 'red low stock on card'], ['#FFF6E5', '#6D1A2A', 'footer']],
};
const bNordic = {
  ...nordic, ...blendBase, id: '37-board-nordic', no: '37', name: 'Board × Nordic',
  vibe: 'The stock board in warm minimal Scandinavian: oat and clay, a light serif, thin outline icons and sage bars. Quiet and easy to read.', typeNote: 'Instrument Serif (headings) + DM Sans (text)',
  vars: { ...nordic.vars, cta: '#8A4129', ctaInk: '#ffffff', bad: '#8A2E1C', good: '#54704D', track: '#E2D8CB', tile: '#E8DFD2', small: '13px', bdH1: '54px', cardRadius: '16px' },
};
const bChalk = {
  ...chalk, ...blendBase, id: '38-board-chalkboard', no: '38', name: 'Board × Chalkboard',
  vibe: 'The stock board as a literal catch board: chalk on slate, hand-lettered headings, dashed chalk borders and yellow bars. The most on-theme of the blends.', typeNote: 'Caveat Bold (headings) + Nunito (text)',
  vars: { ...chalk.vars, cta: '#F2D675', ctaInk: '#1F2A27', bad: '#F28B82', good: '#F2D675', track: 'rgba(244,241,232,.2)', tile: 'rgba(255,255,255,.07)', small: '14px', bdH1: '66px', cardRadius: '8px', cardBorder: '2px dashed rgba(244,241,232,.55)', chipR: '8px', inputR: '8px' },
};

// ---------------- C. Board ideas on the card layout ----------------
const iClassic = {
  id: '39-cards-classic-signals', no: '39', name: 'Cards × Classic + signals', layout: 'signal', group: 'idea', css: '', gf: 'family=Fraunces:wght@600;700',
  vibe: 'The familiar card grid in the Classic look, now showing the board\'s proof: landed time and origin, a "left today" bar, slots-left chips and the cooking-tonight band.', typeNote: 'Fraunces (headings) + Inter (text)',
  vars: { bg: '#FFF8F1', surface: '#ffffff', ink: '#14212B', muted: '#3A4854', brand: '#0B4F6C', brandInk: '#ffffff', line: '#E4DCCF', cta: '#FF8F73', ctaInk: '#14212B', bad: '#8A1C1C', good: '#0B4F6C', track: '#E4DCCF', tile: '#FFE2B8', t1: '#FFE2B8', t2: '#CFE8F2', t3: '#F8D4D0', t4: '#FFD9CC', headFont: "'Fraunces'", bodyFont: "'Inter'", headWeight: 600, cardRadius: '18px', cardShadow: '0 8px 24px rgba(20,33,43,.1)', btnRadius: '999px', small: '13px', bdH1: '46px', footBg: '#083A50', footInk: '#E8F3F8' },
  iconMode: 'fill', ic: { chicken: col('#C66A1F', '#F1A557', '#ffffff', '#14212B'), mutton: col('#C2554D', '#E48A82', '#ffffff', '#14212B'), fish: col('#ffffff', '#5FA8C4', '#ffffff', '#14212B'), prawn: col('#FF6B4A', '#FFB09B', '#ffffff', '#14212B') }, logo: { body: '#ffffff', tail: '#FF8F73', eye: '#0B4F6C' },
  swatches: [['Cream', '#FFF8F1'], ['Teal', '#0B4F6C'], ['Coral', '#FF8F73'], ['Ink', '#14212B'], ['Sand', '#E4DCCF'], ['Sun', '#FFE2B8']],
  pairs: [['#14212B', '#FFF8F1', 'ink on cream'], ['#3A4854', '#ffffff', 'muted on card'], ['#ffffff', '#0B4F6C', 'white on teal button'], ['#8A1C1C', '#ffffff', 'red low stock on card'], ['#14212B', '#FF8F73', 'ink on coral']],
};
const iClean = {
  ...clean, id: '40-cards-clean-signals', no: '40', name: 'Cards × Clean Fresh + signals', layout: 'signal', group: 'idea', css: '',
  vibe: 'Mint and forest green with the board\'s signals: landed times, stock bars, slots left and the cooking band. Fresh and reassuring.', typeNote: 'Plus Jakarta Sans (headings and text)',
  vars: { ...clean.vars, cta: '#DDF3E4', ctaInk: '#0B3D24', bad: '#8A1C1C', good: '#0B5C34', track: '#D5E8DC', tile: '#DDF3E4', small: '13px', bdH1: '46px' },
  pairs: [['#10281C', '#F7FBF8', 'ink on snow'], ['#3B5546', '#ffffff', 'muted on card'], ['#ffffff', '#0B5C34', 'white on forest button'], ['#8A1C1C', '#ffffff', 'red low stock on card'], ['#0B3D24', '#DDF3E4', 'ink on mint button']],
};
const iDark = {
  id: '41-cards-dark-gourmet-signals', no: '41', name: 'Cards × Dark Gourmet + signals', layout: 'signal', group: 'idea', css: '', gf: 'family=Gloock&family=Inter:wght@400;600',
  vibe: 'Near-black green and brass gold with the board\'s signals: landed time, glowing stock bars, slots-left chips and the cooking band. Premium and informative.', typeNote: 'Gloock (headings) + Inter (text)',
  vars: { bg: '#0F1412', surface: '#18211D', ink: '#F5EFE6', muted: '#B9C2BC', brand: '#D4A85A', brandInk: '#0F1412', line: '#2E3A34', cta: '#0F1412', ctaInk: '#F5EFE6', bad: '#FFB4A8', good: '#D4A85A', track: 'rgba(255,255,255,.14)', tile: '#2A2418', t1: '#2A2418', t2: '#2B1D1A', t3: '#16262B', t4: '#2A201A', headFont: "'Gloock'", bodyFont: "'Inter'", headWeight: 400, cardRadius: '18px', cardBorder: '1px solid #2E3A34', btnRadius: '999px', small: '13px', bdH1: '48px', footBg: '#080C0A', footInk: '#B9C2BC', headerBg: '#0F1412', pillBg: '#F5EFE6' },
  iconMode: 'fill', ic: { chicken: col('#E8A24D', '#F5C27A', '#F5EFE6', '#0F1412'), mutton: col('#E8664D', '#F59A87', '#F5EFE6', '#0F1412'), fish: col('#F5EFE6', '#7DC4E0', '#F5EFE6', '#0F1412'), prawn: col('#E8664D', '#F5C27A', '#F5EFE6', '#0F1412') }, logo: { body: '#0F1412', tail: '#0F1412', eye: '#D4A85A' },
  swatches: [['Night', '#0F1412'], ['Panel', '#18211D'], ['Cream', '#F5EFE6'], ['Gold', '#D4A85A'], ['Coral', '#E8664D'], ['Mist', '#B9C2BC']],
  pairs: [['#F5EFE6', '#0F1412', 'cream on night'], ['#B9C2BC', '#18211D', 'mist on panel'], ['#0F1412', '#D4A85A', 'night on gold button'], ['#FFB4A8', '#18211D', 'coral low stock on panel'], ['#F5EFE6', '#0F1412', 'cook band button text']],
};

export const themesD = [original, aaa, bDeep, bButcher, bBlue, bSpice, bNordic, bChalk, iClassic, iClean, iDark];
