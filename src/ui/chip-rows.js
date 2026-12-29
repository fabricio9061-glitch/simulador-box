// Fichitas apretadas y sin huecos (v524): se reparten en los renglones justos para que todos queden casi igual de llenos, y el resto lo rellenan
// ensanchándose apenas. Así el borde derecho queda parejo sin gastar lugar. Cada una: [dibujo, nombre, (libre), si va destacada].
// lead: un título que va adentro del primer renglón, delante de la primera.
import { pix } from './card-bits.js?v=631';
import { tr } from '../core/lang.js?v=631';

const GAP = 4, SIDE = 34, FONT = '500 12.5px Inter,sans-serif', TITLE = '600 11.5px Inter,sans-serif';   // SIDE: bordes, dibujo y su espacio (index.html, .crow)
let pen = null; const seen = new Map();
function wide(text, font) {
  const k = font + text; if (seen.has(k)) return seen.get(k);
  pen ??= document.createElement('canvas').getContext('2d'); pen.font = font;
  const w = pen.measureText(tr(text)).width; if (document.fonts?.status === 'loaded') seen.set(k, w); return w;
}
// El ancho que hay adentro de la ficha.
function room() {
  const el = document.getElementById('panel'); if (!el?.clientWidth) return 286;
  const s = getComputedStyle(el); return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
}
export function chipRows(list, lead = '') {
  if (!list.length) return '';
  const W = room(), L = list.map((f, i) => ({ f, i, w: SIDE + wide(f[1], FONT) + GAP }));
  if (lead) L.push({ lead, i: -1, w: wide(lead, TITLE) + 4 + GAP });
  const big = [...L].sort((a, b) => b.w - a.w || a.i - b.i);
  let rows = null;
  for (let n = Math.max(1, Math.ceil(L.reduce((s, c) => s + c.w, 0) / (W + GAP))); !rows; n++) {   // la más larga primero, siempre al renglón más vacío
    const R = Array.from({ length: n }, () => ({ w: 0, c: [] }));
    for (const c of big) { const r = R.reduce((a, b) => (b.w < a.w ? b : a)); r.c.push(c); r.w += c.w; }
    if (n >= L.length || R.every(r => r.w <= W + GAP)) rows = R.filter(r => r.c.length);
  }
  for (const r of rows) r.c.sort((a, b) => a.i - b.i);                     // la favorita, arriba a la izquierda; las demás, en su orden
  rows.sort((a, b) => a.c[0].i - b.c[0].i);
  return `<div class="crows">${rows.map(r => `<div class="crow">${r.c.map(c => c.lead ? `<b class="ctag">${c.lead}</b>` : `<span class="chip${c.f[3] ? ' on' : ''}">${pix(c.f[0])}<span>${c.f[1]}</span></span>`).join('')}</div>`).join('')}</div>`;
}
