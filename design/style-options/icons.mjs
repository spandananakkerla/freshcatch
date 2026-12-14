// Inline SVG art for the style gallery. mode 'fill' (coloured) or 'line' (outline only).
export function iconSvg(kind, mode, c, size = 120) {
  const line = mode === 'line';
  const F = (col) => (line ? 'none' : col);
  const S = c.ink, sw = line ? (c.sw ?? 3) : 4;
  const head = `<svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`;
  const st = `stroke="${S}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  if (kind === 'fish') return head + `<path d="M96 60 L114 40 L114 80 Z" fill="${F(c.b)}" ${st}/><path d="M14 60 C32 28 78 28 98 60 C78 92 32 92 14 60 Z" fill="${F(c.a)}" ${st}/><path d="M52 44 Q60 60 52 76" ${st}/><circle cx="32" cy="56" r="4" fill="${S}"/></svg>`;
  if (kind === 'chicken') return head + `<path d="M92 98 L62 68" stroke="${line ? S : c.c}" stroke-width="${line ? sw : 9}" stroke-linecap="round"/><circle cx="97" cy="97" r="7" fill="${F(c.c)}" ${st}/><circle cx="102" cy="90" r="6" fill="${F(c.c)}" ${st}/><path d="M26 44 C24 20 58 12 76 28 C92 44 82 66 62 74 C46 80 32 68 28 56 C27 52 26 48 26 44 Z" fill="${F(c.a)}" ${st}/></svg>`;
  if (kind === 'mutton') return head + `<path d="M56 36 L48 14" stroke="${line ? S : c.c}" stroke-width="${line ? sw : 9}" stroke-linecap="round"/><circle cx="46" cy="11" r="6.5" fill="${F(c.c)}" ${st}/><circle cx="54" cy="9" r="5.5" fill="${F(c.c)}" ${st}/><path d="M22 72 C14 48 34 28 60 30 C86 32 100 54 90 72 C80 90 36 92 22 72 Z" fill="${F(c.a)}" ${st}/><ellipse cx="58" cy="58" rx="21" ry="14" fill="${F(c.b)}" ${line ? `stroke="${S}" stroke-width="${sw}"` : ''}/></svg>`;
  return head + `<path d="M26 88 C12 52 44 22 80 32 C100 38 98 66 82 68" stroke="${line ? S : c.a}" stroke-width="${line ? sw : 16}" stroke-linecap="round"/><path d="M16 96 L30 84 L36 100 Z" fill="${F(c.b)}" ${st}/><path d="M80 70 C84 82 78 94 66 98" ${st}/><path d="M96 30 C104 22 110 22 114 26" ${st}/><circle cx="90" cy="40" r="3.5" fill="${S}"/></svg>`;
}
export function logoSvg(body, tail, eye, size = 26) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d="M2 13c3-6 11-6 15 0-4 6-12 6-15 0Z" fill="${body}"/><path d="M16 13l7-5.5v11L16 13Z" fill="${tail}"/><circle cx="7" cy="12" r="1.3" fill="${eye}"/></svg>`;
}
export function leaf(color, rot = 0, size = 60) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 60 60" style="transform:rotate(${rot}deg)" aria-hidden="true"><path d="M8 52 C8 20 28 6 54 6 C54 34 38 54 8 52 Z" fill="${color}"/><path d="M10 50 C22 36 34 24 48 12" stroke="#ffffff" stroke-opacity=".55" stroke-width="2" fill="none"/></svg>`;
}
