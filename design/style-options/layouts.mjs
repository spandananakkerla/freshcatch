// Two extra page layouts for the style gallery, based on the owner's "Today's Catch Board" design.
//  board  : stock-board table + basket panel + shop-by-cut + "what are you cooking" band
//  signal : card grid that borrows the board's ideas (landed time, stock bars, slots left, cooking band)
const pin = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const user = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
const cart = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10l2-8H7"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg>';
const search = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

const ROWS = [
  ['fish', 'Seer fish', 'Kakinada', '5:40 AM', '3.2 kg left', 64, false, '₹1,100', 'Add'],
  ['fish', 'Rohu', 'Kolleru', '6:10 AM', '4.5 kg left', 75, false, '₹240', 'Add'],
  ['prawn', 'Tiger prawns', 'Nellore', '5:55 AM', 'Only 0.8 kg', 16, true, '₹680', 'Add'],
  ['fish', 'Pomfret', 'Vizag', 'Yesterday', 'Sold out', 0, true, '₹750', 'Notify'],
  ['chicken', 'Broiler chicken', 'Local farm', '7:00 AM', '12 kg left', 85, false, '₹220', 'Add'],
  ['mutton', 'Goat mutton', 'Local supplier', '6:30 AM', '5.5 kg left', 69, false, '₹780', 'Add'],
];

export const LAYOUT_CSS = `
.sm{font-size:var(--small,13px)}
.bd-head{background:var(--headerBg,var(--bg));border-bottom:var(--headerBorder,1px solid var(--line))}
.bd-head .in{display:flex;align-items:center;gap:22px;padding:14px 0}
.bd-search{flex:1;max-width:560px;display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:var(--inputR,999px);padding:10px 16px;color:var(--muted);font-size:15px}
.bd-right{margin-left:auto;display:flex;align-items:center;gap:18px;color:var(--ink);font-weight:600;font-size:15px}.bd-right .lc{display:flex;align-items:center;gap:6px}
.bd-right .cartw{position:relative;display:flex}.bd-right .badge{position:absolute;right:-9px;top:-8px;min-width:20px;height:20px;border-radius:10px;background:var(--cta,var(--brand));color:var(--ctaInk,var(--brandInk));font-size:12px;display:grid;place-items:center;font-weight:700}
.bd-title{padding:30px 0 6px}.bd-title h1{font-size:var(--bdH1,42px)}.bd-title p{color:var(--muted);margin-top:6px;font-size:17px}
.chips{display:flex;gap:10px;margin:16px 0 20px;flex-wrap:wrap}.chip{padding:8px 18px;border-radius:var(--chipR,999px);border:1px solid var(--line);background:var(--surface);font-weight:600;font-size:15px;color:var(--ink)}.chip.on{background:var(--brand);color:var(--brandInk);border-color:var(--brand)}
.bd-grid{display:grid;grid-template-columns:1fr 330px;gap:24px;align-items:start}
.card2{background:var(--surface);border:var(--cardBorder,1px solid var(--line));border-radius:var(--cardRadius,16px);box-shadow:var(--cardShadow,none)}
.tbl{overflow:hidden}.tr{display:grid;grid-template-columns:56px 1.5fr .8fr 1.3fr .8fr 104px;gap:10px;align-items:center;padding:13px 18px;border-top:1px solid var(--line)}
.tr.th{border-top:0;font-size:var(--small,12px);letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700;padding:14px 18px 10px}
.ib{width:44px;height:44px;border-radius:10px;background:var(--tile,var(--t1));display:grid;place-items:center}.ib svg{width:30px;height:30px}
.nm b{display:block;font-size:17px;font-family:var(--bodyFont)}.nm span{font-size:var(--small,13px);color:var(--muted)}
.bar{display:flex;flex-direction:column;gap:5px}.bar i{display:block;height:8px;width:100px;border-radius:4px;background:var(--track,var(--line));overflow:hidden}.bar i s{display:block;height:100%;background:var(--good,var(--brand));border-radius:4px}.bar.low i s{background:var(--bad,#8A1C1C)}.bar span{font-size:var(--small,13px);font-weight:600}.bar.low span{color:var(--bad,#8A1C1C)}
.pr{font-family:Inter,sans-serif;font-weight:700;font-size:18px}.btn.sm2{min-height:38px;padding:0 18px;font-size:15px;border-radius:var(--btnRadius,999px)}.btn.out{background:transparent;color:var(--ink);border-color:var(--line)}
.basket{padding:20px}.basket h3{font-size:20px;margin-bottom:12px}.bl{display:flex;justify-content:space-between;padding:6px 0;font-weight:700}.bl small{display:block;font-weight:400;color:var(--muted);font-size:var(--small,13px)}.slot{margin:12px 0;padding-top:10px;border-top:1px solid var(--line);font-size:var(--small,14px);color:var(--muted)}.tot{display:flex;justify-content:space-between;align-items:baseline;font-weight:700;margin:6px 0 14px}.tot b{font-family:Inter,sans-serif;font-size:26px}
.btn.cta{background:var(--cta,var(--brand));border-color:var(--cta,var(--brand));color:var(--ctaInk,var(--brandInk));width:100%}
.cuts{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.cut{padding:14px}.cut .pic{height:120px;border-radius:12px;background:var(--tile,var(--t1));display:grid;place-items:center;margin-bottom:10px}.cut .pic svg{width:70px;height:70px}.cut h3{font-size:19px}.cut p{font-size:var(--small,14px);color:var(--muted);margin:2px 0}.cut .lf{font-size:var(--small,13px);font-weight:700;margin-bottom:10px;color:var(--ink)}.cut .lf.low{color:var(--bad,#8A1C1C)}
.cook{background:var(--brand);color:var(--brandInk);border-radius:var(--cardRadius,18px);padding:34px 40px;text-align:center;margin-top:30px}.cook h2{font-size:30px;color:var(--brandInk);margin:0 0 14px}.cook .in2{display:flex;max-width:640px;margin:0 auto;background:#fff;border-radius:999px;padding:6px 6px 6px 22px;align-items:center;gap:10px;color:#333;font-size:16px}.cook .in2 span{flex:1;text-align:left}.cook .in2 b{background:var(--cta,var(--accent));color:var(--ctaInk,#111);padding:10px 20px;border-radius:999px;font-size:15px}.cook p{margin-top:12px;font-size:var(--small,14px);opacity:.92}
.sec h2.h2s{font-size:28px}
.sig-top{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 4px}.sigc{display:flex;gap:8px;align-items:center;background:var(--surface);border:var(--cardBorder,1px solid var(--line));border-radius:var(--chipR,999px);padding:8px 16px;font-size:15px}.sigc b{font-family:Inter,sans-serif}
.slots{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 4px}.sl{padding:8px 16px;border-radius:var(--chipR,12px);border:1px solid var(--line);background:var(--surface);font-weight:600;font-size:15px}.sl small{display:block;font-weight:400;color:var(--muted);font-size:var(--small,13px)}.sl.full{opacity:.75;text-decoration:line-through}.sl.on{background:var(--brand);color:var(--brandInk);border-color:var(--brand)}.sl.on small{color:inherit}
.sgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:22px}.sc{background:var(--surface);border:var(--cardBorder,1px solid var(--line));border-radius:var(--cardRadius,16px);box-shadow:var(--cardShadow,none);overflow:hidden}.sc .media{height:140px;background:var(--tile,var(--t1))}.sc .sb{padding:14px 16px}.sc .sb h3{font-size:var(--cardTitle,21px)}.sc .src{font-size:var(--small,13px);color:var(--muted);margin:2px 0 10px}.sc .row{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
`;

const bar = (pct, low, label) => `<div class="bar${low ? ' low' : ''}"><i><s style="width:${pct}%"></s></i><span>${label}</span></div>`;

export function boardHeader(t, logoHtml) {
  return `<header class="bd-head"><div class="in">${logoHtml}<div class="bd-search">${search}<span>Search rohu, boneless chicken...</span></div><div class="bd-right"><span class="lc">${pin} Hyderabad</span><span>${user}</span><span class="cartw">${cart}<i class="badge">2</i></span></div></div></header>`;
}

export function boardMain(t, S) {
  const rows = ROWS.map(([k, n, o, landed, left, pct, low, price, act]) => `<div class="tr"><span class="ib">${S(k, 30)}</span><div class="nm"><b>${n}</b><span>${o}</span></div><span class="sm">${landed}</span>${bar(pct, low, left)}<span class="pr">${price}</span><a class="btn sm2 ${act === 'Notify' ? 'out' : ''}">${act}</a></div>`).join('');
  const cuts = [['fish', 'Rohu curry cut', 'from ₹270/kg', '4.5 kg left', false], ['chicken', 'Chicken curry cut', 'from ₹250/kg', '12 kg left', false], ['mutton', 'Goat curry cut', 'from ₹780/kg', '5.5 kg left', false], ['prawn', 'Tiger prawns', 'from ₹680/kg', 'Only 0.8 kg left', true]]
    .map(([k, n, p, l, low]) => `<div class="card2 cut"><div class="pic">${S(k, 70)}</div><h3>${n}</h3><p>${p}</p><div class="lf ${low ? 'low' : ''}">${l}</div><a class="btn sm2" style="width:100%">Choose cut and weight</a></div>`).join('');
  return `<section><div class="in"><div class="bd-title"><h1>Today's Catch Board</h1><p>Know when it landed. What you see is what is left today.</p></div>
<div class="chips"><span class="chip on">All</span><span class="chip">Fish</span><span class="chip">Chicken</span><span class="chip">Mutton</span><span class="chip">Prawns</span></div>
<div class="bd-grid"><div class="card2 tbl"><div class="tr th"><span></span><span>Item</span><span>Landed</span><span>Left today</span><span>Per kg</span><span></span></div>${rows}</div>
<div class="card2 basket"><h3>Your basket</h3><div class="bl"><div>Rohu<small>500 g · curry cut</small></div><span>₹135</span></div><div class="bl"><div>Broiler chicken<small>1 kg · skin-on</small></div><span>₹220</span></div><div class="slot">Slot: 4–6 PM · 3 places left</div><div class="tot"><span>Total</span><b>₹355</b></div><a class="btn cta">Checkout</a></div></div>
<div class="sec" style="padding-top:34px"><h2 class="h2s">Shop by cut</h2><div class="cuts">${cuts}</div></div>
<div class="cook"><h2>What are you cooking tonight?</h2><div class="in2"><span>Biryani for 6, under ₹900, boneless</span><b>Build my basket</b></div><p>Uses only items in stock today. You review the basket before anything is added.</p></div></div></section>`;
}

export function signalMain(t, S) {
  const cards = ROWS.slice(0, 4).map(([k, n, o, landed, left, pct, low, price]) => `<div class="sc"><div class="media" style="display:grid;place-items:center;position:relative">${S(k, 92)}<span class="pill ${low ? 'low' : 'ok'}"><i></i>${left === 'Sold out' ? 'Sold out' : low ? 'Low stock' : 'In stock'}</span></div><div class="sb"><h3>${n}</h3><div class="src">Landed ${landed} · ${o}</div>${bar(pct, low, left)}<div class="row"><span class="pr">${price}<span style="font-weight:400;font-size:13px;color:var(--muted)"> /kg</span></span><a class="btn sm2">Choose cut</a></div></div></div>`).join('');
  return `<section class="sec"><div class="in"><h1 style="font-size:var(--bdH1,44px);margin-bottom:10px">Fresh today, with the proof</h1><p style="color:var(--muted);font-size:18px;max-width:620px">Every item shows when it landed, where it came from and how much is left. Nothing is hidden.</p>
<div class="sig-top" style="margin-top:18px"><span class="sigc">Landed this morning <b>6 items</b></span><span class="sigc">Slots left today <b>14</b></span><span class="sigc">Chilled <b>0–4 °C</b></span></div>
<h2 class="h2s" style="margin:26px 0 8px">Delivery slots today</h2><div class="slots"><span class="sl full">12–2 PM<small>Full</small></span><span class="sl">2–4 PM<small>4 places left</small></span><span class="sl on">4–6 PM<small>3 places left</small></span><span class="sl">6–8 PM<small>6 places left</small></span></div>
<h2 class="h2s" style="margin:28px 0 14px">Fresh today at FreshCatch - Hyderabad</h2><div class="sgrid">${cards}</div>
<div class="cook"><h2>What are you cooking tonight?</h2><div class="in2"><span>Biryani for 6, under ₹900, boneless</span><b>Build my basket</b></div><p>Uses only items in stock today. You review the basket before anything is added.</p></div></div></section>`;
}
