// Los nidos y refugios que se ven en el suelo y no son una madriguera (esas están en warren.js): el nido de ramas del gorila, el de pasto de la
// jabalina y la chancha, el colchón de hojas del erizo y las cuevas del cangrejo y del escorpión. Acá se sabe dónde está cada uno y de quién es.
// Solo lee. Lo dibujan render/diggings.js, render/nests.js y render/hedgehog-body.js; la ficha (bedCard) está en main.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { creviceAt } from './crevice.js';
const memoOf = b => (b.eth ??= {});                                       // el de ai/ethology.js: copiado, porque los árboles preguntan por los nidos (on-den.js) y se armaría un círculo de importaciones

export const BED_DAYS = { ape: 2.5, sow: 7 };                             // cuánto tardan las ramas y el pasto en deshacerse del todo
const LAIR = { crab: 0.6, scorpion: 0.6, hedgehog: 0.7 };                 // a qué altura de su casilla está la puerta
const laid = (grid, c) => (c.k === 'hedgehog' && c.mom ? null : c.k === 'scorpion' ? c.home ?? (c.dug > 0.1 ? c.site : null) : c.ruin ? null : c.home);
// { kind, o, x, y, key }: o es el nido (gorila, chancha) o el dueño (los demás); x, y, el medio; key, su dibujo en diggings.js.
function lairOf(grid, c) {
  if (c.k === 'lizard') { if (c.gone || c.home == null) return null; const [x, y] = creviceAt(grid, c.home); return { kind: 'lizard', o: c, x, y, key: null }; }   // la grieta (crevice.js)
  const i = !c.gone && LAIR[c.k] ? laid(grid, c) : null; if (i == null) return null;
  return { kind: c.k, o: c, x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + LAIR[c.k], key: { crab: 'cra', scorpion: 'sco' }[c.k] ? `${{ crab: 'cra', scorpion: 'sco' }[c.k]}${i}` : null };
}
const piled = (kind, o) => ({ kind, o, x: o.x + 0.5, y: o.y + 0.6, key: `${kind}${o.x},${o.y}` });
const lasts = (kind, o, tick) => (o.n ?? 6) > 0 && tick - o.at <= BED_DAYS[kind] * TPD;
export function* bedsOf(grid, tick) {
  for (const kind of ['ape', 'sow']) for (const o of grid[kind + 'Nests'] ?? []) if (lasts(kind, o, tick)) yield piled(kind, o);
  for (const c of grid.critters ?? []) { const b = lairOf(grid, c); if (b) yield b; }
}
export function bedNear(grid, tick, wx, wy, r) {
  let best = null, bd = 1;
  for (const b of bedsOf(grid, tick)) {
    const [rx, ry] = b.kind === 'ape' || b.kind === 'sow' ? [0.95, 0.6] : b.kind === 'hedgehog' ? [0.5, 0.35] : [0.3, 0.25], d = Math.hypot((wx - b.x) / Math.max(rx, r), (wy - b.y) / Math.max(ry, r));
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// El mismo nido, ahora (o null si ya no está): el que se eligió puede haberse deshecho, o su dueño haberse mudado.
export function bedNow(grid, tick, b) {
  if (b.kind === 'ape' || b.kind === 'sow') return grid[b.kind + 'Nests']?.includes(b.o) && lasts(b.kind, b.o, tick) ? b : null;
  const n = grid.critters?.includes(b.o) ? lairOf(grid, b.o) : null; return n && n.x === b.x && n.y === b.y ? n : null;
}
// Quién armó el nido de ramas o de pasto (null si murió), y quiénes están acostados ahí ahora.
export function makerOf(w, b) {
  for (const e of w.query('Brain', 'Species', 'Health')) {
    if (w.has(e, 'Carcass')) continue; const B = w.get(e, 'Brain');
    if (b.kind === 'ape' ? w.get(e, 'Species').id === 'gorilla' && (memoOf(B).nest === b.o.id || B.job?.nest === b.o) : B.farrow && B.farrow.x === b.o.x && B.farrow.y === b.o.y) return e;
  }
  return null;
}
const APES = new Set(['gorilla']), SOWS = new Set(['boar', 'pig', 'cerdoli']);
export function inBed(w, b) {
  const kin = b.kind === 'ape' ? APES : SOWS, out = [];
  for (const e of w.query('Brain', 'Species', 'Health', 'Position')) {
    if (!kin.has(w.get(e, 'Species').id) || w.has(e, 'Carcass')) continue;
    const p = w.get(e, 'Position'), B = w.get(e, 'Brain');
    if (Math.hypot(p.x - b.x, p.y - b.y) < 1 && (B.asleep || B.resting || B.job?.nest === b.o || B.job?.lying)) out.push(e);
  }
  return out;
}
