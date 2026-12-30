// La materia orgánica que se pudre: los cadáveres, la bosta de los que pastan y la fruta caída. Ahí comen, se juntan y crían las moscas (flies.js, maggots.js).
// · La bosta es de quien la hizo: cada animal junta lo que come (la panza que subió) y, cuando ya digirió bastante, la deja donde está parado.
//   Las larvas y las moscas se la van comiendo; lo que queda se seca, se deshace y abona el pasto.
// · La fruta es la que ya se cae de los árboles y se pudre al pie (grid.fallen, harvest.js): la comen también los animales que pasan.
// Un lugar se nombra así: { t: 'carcass', e } · { t: 'dung', id } · { t: 'fruit', i }. organicAt dice qué queda ahí.
import { openNear } from './open-spot.js';
import { tileAt, wetAt } from './anywhere.js';
import { TICKS_PER_DAY } from '../core/time.js';

const DAY = TICKS_PER_DAY;
export const NIGH = 1.6;                                                // hasta acá está "en" su comida
export const BODY = 0.26;                                               // el lomo del cadáver, desde su punto
// Los que pastan y cuánto dejan cada vez (una vaca, 1)
const DROPS = { cow: 1, elephant: 1.5, moose: 0.9, gorilla: 0.6, pig: 0.6, boar: 0.6, cerdoli: 0.6, deer: 0.45, sheep: 0.4, goat: 0.4 };
const DIGEST = 0.4;                                                     // cuánta panza tiene que haber llenado entre una y otra
const DRIES = 2.2 * DAY;                                                // en cuánto se seca y se deshace la más grande
const ME = 0.28;                                                        // lo que ocupa: no cae pegada a una planta, una piedra ni otra bosta

export const dungOf = grid => grid.bugLife?.dung ?? [];
export const keyOf = h => (h?.t === 'carcass' ? 'c' + h.e : h?.t === 'dung' ? 'd' + h.id : h?.t === 'fruit' ? 'f' + h.i : null);
// Qué hay en ese lugar: dónde, cuánta comida queda, para cuántas larvas alcanza (food, room), y cómo se gasta (take). null si ya no hay nada.
export function organicAt(w, grid, h) {
  if (h?.t === 'carcass') {
    const c = w.has(h.e, 'Carcass') && w.has(h.e, 'Position') ? w.get(h.e, 'Carcass') : null; if (!c || c.meat <= 0.02) return null;
    const p = w.get(h.e, 'Position'); return { x: p.x, y: p.y + BODY, wide: 0.12 + Math.min(0.32, c.meat * 0.012), food: c.meat, room: Math.min(40, 5 + c.meat * 1.5), take: n => { c.meat = Math.max(0, c.meat - n); } };
  }
  if (h?.t === 'dung') {
    const d = dungOf(grid).find(o => o.id === h.id); if (!d || d.m <= 0.02) return null;
    return { x: d.x, y: d.y, wide: 0.07 + 0.09 * d.big, food: d.m * 12, room: d.m * 24, take: n => { d.m = Math.max(0, d.m - n * 0.35); } };
  }
  if (h?.t === 'fruit') {
    const n = grid.fallen?.[h.i] ?? 0; if (n < 0.3) return null;
    return { x: h.i % grid.w + 0.5, y: ((h.i / grid.w) | 0) + 0.85, wide: 0.22, food: n * 3, room: n * 5, take: k => { grid.fallen[h.i] = Math.max(0, grid.fallen[h.i] - k * 1.5); } };
  }
  return null;
}
// Todo lo que huele a podrido a menos de r casillas. fn(lugar, distancia).
export function eachOrganic(w, grid, x, y, r, fn) {
  const near = (h, px, py) => { const d = Math.hypot(px - x, py - y); if (d < r) fn(h, d, px, py); };
  for (const e of w.query('Carcass', 'Position')) { if (w.get(e, 'Carcass').meat <= 0.3) continue; const p = w.get(e, 'Position'); near({ t: 'carcass', e }, p.x, p.y); }
  for (const d of dungOf(grid)) if (d.m > 0.12) near({ t: 'dung', id: d.id }, d.x, d.y);
  if (grid.fallen) for (const i of grid.plantList ?? []) if (grid.fallen[i] >= 0.8) near({ t: 'fruit', i }, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.85);
}

function drop(grid, x, y, big, tick) {
  const L = grid.bugLife.dung ??= [];
  const at = openNear(grid, x, y, ME, 1.2, (a, b) => { const i = tileAt(grid, a, b); return i >= 0 && !wetAt(grid, i) && grid.terrainPassable(i % grid.w, (i / grid.w) | 0) && !grid.built?.[i] && !L.some(o => Math.hypot(o.x - a, o.y - b) < 0.5); });
  if (!at) return false;
  const id = grid.bugLife.dungN = (grid.bugLife.dungN ?? 0) + 1;
  L.push({ id, x: Math.round(at[0] * 100) / 100, y: Math.round(at[1] * 100) / 100, m: big, big, at: tick });
  return true;
}
// Cada 50 ticks: los que pastan hacen lo suyo, y la bosta que ya estaba se seca (con lluvia se deshace antes).
export function dungLife(w, grid, rng, tick) {
  const bl = grid.bugLife; if (!bl) return;
  const G = grid.guts ??= new Map(), first = !bl.dungInit; bl.dungInit = true;
  for (const e of w.query('Species', 'Needs', 'Position')) {
    const id = w.get(e, 'Species').id, big = DROPS[id]; if (!big || w.has(e, 'Carcass')) continue;
    const h = w.get(e, 'Needs').hunger, p = w.get(e, 'Position'), g = G.get(e);
    if (!g) { G.set(e, { h, full: rng() * DIGEST, seen: tick }); if (first && rng() < 0.6) drop(grid, p.x + (rng() - 0.5) * 5, p.y + (rng() - 0.5) * 5, big * (0.4 + rng() * 0.6), tick); continue; }   // (al empezar la isla ya anduvieron por ahí)
    if (h > g.h) g.full += h - g.h; g.h = h; g.seen = tick;
    const b = w.get(e, 'Brain'); if (g.full < DIGEST || b?.asleep || b?.inDen || b?.inside || w.get(e, 'Mover')?.aloft) continue;
    if (drop(grid, p.x - (p.face ?? 1) * 0.35, p.y + 0.1, big * (w.get(e, 'Age')?.stage === 'baby' ? 0.4 : 1), tick)) g.full = 0;
  }
  for (const [e, g] of G) if (g.seen !== tick) G.delete(e);
  if (!bl.dung?.length) return;
  const k = 50 / DRIES * (grid.weather === 'rain' ? 2 : 1);
  for (const d of bl.dung) {
    const i = tileAt(grid, d.x, d.y); d.m -= k; if (i < 0 || wetAt(grid, i)) d.m = 0;
    if (d.m <= 0 && i >= 0 && grid.grass?.[i] > 0) grid.grass[i] = Math.min(1, grid.grass[i] + 0.15);   // abona
  }
  bl.dung = bl.dung.filter(d => d.m > 0);
}
