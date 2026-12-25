// Nenúfares: plantas de verdad que echan raíz en el barro de los lagos y estanques, donde el agua es baja, y sacan hojas que
// flotan. Cada mata (critterState.lily) es una planta con su lugar y su tamaño: crece un poco cada día de primavera y verano, se le
// ponen amarillas las hojas en otoño y en invierno queda solo la raíz, abajo. Si el lago baja, las hojas de la orilla se secan; si
// vuelve el agua, rebrotan. A un lago sin nenúfares llegan solos cuando un pato trae la semilla pegada en las patas.
// Las hojas son lugares donde una rana se puede parar (critters.js, `pad`): por eso cada una tiene su número, siempre el mismo.
import { hash, makeRng } from '../core/rng.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS } from './seasons.js';
import { landAt } from './waterline.js';

const MAX = 48, DEEP = 3;                                                 // hojas por mata, y hasta qué anillo desde la orilla llega el tallo
const fits = L => !L.sea && L.size >= 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Las hojas posibles de una mata, de adentro hacia afuera. Salen de su número: no hace falta guardarlas.
const drawn = new WeakMap();
function leavesOf(c) {
  let l = drawn.get(c); if (l) return l;
  const r = makeRng(c.id * 7919 + c.i); l = [];
  for (let k = 0; k < 700 && l.length < MAX; k++) {
    const a = r() * 6.283, big = 0.17 + r() ** 1.5 * 0.2, turn = r(), q = r(), by = r() < 0.75 && l.length > 2 ? l[Math.floor(r() * l.length)] : null;   // casi todas brotan pegadas a otra: quedan amontonadas, con claros de agua
    const e = by ? (by.r + big) * 0.97 : Math.sqrt(r()) * c.max, x = by ? by.x + Math.cos(a) * e : c.x + Math.cos(a) * e * 1.25, y = by ? by.y + Math.sin(a) * e / 1.5 : c.y + Math.sin(a) * e * 0.9;
    const d = Math.hypot((x - c.x) / 1.25, (y - c.y) / 0.9); if (d > c.max) continue;
    if (l.some(o => Math.hypot(o.x - x, (o.y - y) * 1.5) < (o.r + big) * 0.92)) continue;   // casi pegadas, apenas encimadas
    l.push({ x, y, r: big, turn, q, d, flower: big > 0.2 && q < 0.3 });
  }
  l.sort((a, b) => a.d - b.d).forEach((o, k) => { o.id = c.id * MAX + k; o.c = c; });
  drawn.set(c, l); return l;
}
// ¿Queda toda la hoja sobre el agua que se ve? (la orilla dibujada es una curva: waterline.js)
function afloat(grid, o) {
  const i = Math.floor(o.y) * grid.w + Math.floor(o.x);
  if (!grid.inside(Math.floor(o.x), Math.floor(o.y)) || (grid.lakeId?.[i] ?? -1) < 0 || !grid.lakeWet[i] || grid.lakes[grid.lakeId[i]].sea || grid.lakeRank[i] > DEEP) return false;
  for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -0.7], [0, 0.7]]) if (landAt(grid, o.x + a * o.r, o.y + b * o.r) > 0.4) return false;
  return true;
}
// Las hojas que hay ahora en toda la isla, de atrás para adelante. Se rehace solo si cambia el agua o crece una mata.
let memo = { key: '', list: [], ids: new Map() };
function padsOf(grid) {
  const col = grid.critterState?.lily;
  if (!col?.length || !grid.lakeWet) return none;
  const key = `${grid.lakeVersion}|${grid.map.version ?? 0}|${col.length}|${col.v ?? 0}`;
  if (memo.col === col && memo.wet === grid.lakeWet && memo.key === key) return memo;
  const list = [];
  for (const c of col) for (const o of leavesOf(c)) if (o.d <= c.r && afloat(grid, o)) list.push(o);
  list.sort((a, b) => a.y - b.y);
  return (memo = { col, wet: grid.lakeWet, key, list, ids: new Map(list.map(o => [o.id, o])) });
}
const none = { list: [], ids: new Map() };
export const lilyPads = grid => padsOf(grid).list;

// Cuánto de su tamaño tiene la hoja según la época: 0 no salió (o se pudrió), 1 abierta del todo. Cada una a su tiempo.
export function padGrown(o, tick) {
  const day = tick / TICKS_PER_DAY, s = Math.floor(day / SEASON_DAYS) % 4, d = day % SEASON_DAYS;
  if (s === 3) return 0;
  if (s === 1) return 1;
  if (s === 0) return clamp((day < SEASON_DAYS ? 0.75 : 0) + (d - o.q * 1.2) / 2.5, day < SEASON_DAYS ? 0.7 : 0, 1);   // el mundo empieza con la primavera ya entrada para ellos
  return clamp(1 - (d - 3 - o.turn * 1.6) / 1.2, 0, 1);
}
// Qué tan amarilla está (0 verde … 1).
export const padFaded = (o, tick) => { const day = tick / TICKS_PER_DAY; return Math.floor(day / SEASON_DAYS) % 4 === 2 ? clamp((day % SEASON_DAYS - o.q * 2) / 2, 0, 1) : 0; };
// La flor: desde el final de la primavera y todo el verano. 0 no hay, 1 cerrada (de noche), 2 abierta (de día).
export function padBloom(o, tick) {
  if (!o.flower || padGrown(o, tick) < 1) return 0;
  const day = tick / TICKS_PER_DAY, s = Math.floor(day / SEASON_DAYS) % 4, d = day % SEASON_DAYS, h = (day % 1) * 24;
  if (s > 1 || (s === 0 && d < 3 + o.turn * 2) || (s === 1 && d > 5 + o.turn)) return 0;
  return h > 6.5 + o.turn && h < 17.5 + o.turn ? 2 : 1;
}
const holds = (o, tick) => padGrown(o, tick) > 0.65;                     // aguanta a una rana

// La hoja donde está parada una rana, o null si ya no está (se secó, se pudrió, bajó el agua).
export const padBy = id => (id == null ? null : memo.ids.get(id) ?? null);
export function padStands(grid, id, tick) { const o = padsOf(grid).ids.get(id); return o && holds(o, tick) ? o : null; }
// Las hojas libres a un salto de (x, y), de la más cercana a la más lejana.
export function padsNear(grid, x, y, reach, tick) {
  const { list } = padsOf(grid), out = [];
  for (const o of list) { const d = Math.hypot(o.x - x, o.y - y); if (d < reach && d > 0.15 && holds(o, tick)) out.push([d, o]); }
  if (!out.length) return out;
  const taken = new Set(); for (const c of grid.critters) if (c.k === 'frog' && !c.gone) { if (c.pad != null) taken.add(c.pad); if (c.toPad != null) taken.add(c.toPad); }
  return out.filter(([, o]) => !taken.has(o.id)).sort((a, b) => a[0] - b[0]).map(e => e[1]);
}

// ---- las matas ----
function plant(grid, cs, L, far, r) {                                     // en el agua baja, lejos de las otras matas del lago
  let best = -1, bs = -1;
  for (const i of L.tiles) {
    if (!grid.lakeWet[i] || grid.lakeRank[i] > 2) continue;
    const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.min(9, ...cs.lily.map(c => Math.hypot(c.x - x, c.y - y)));
    if (d < far) continue;
    const s = d * 0.05 + hash(i, L.size, (grid.map.seed ?? 1) + 97 + cs.lily.length) + (grid.lakeRank[i] === 2 ? 0.25 : 0);
    if (s > bs) { bs = s; best = i; }
  }
  if (best < 0) return null;
  const id = cs.lilyId = (cs.lilyId ?? 0) + 1, c = { id, i: best, x: best % grid.w + 0.5, y: ((best / grid.w) | 0) + 0.5, max: 1.3 + hash(best, 3, id) * 1.3, r: 0 };
  c.r = c.max * r; cs.lily.push(c); return c;
}
const lakeHas = (grid, cs, L) => cs.lily.some(c => grid.lakeId[c.i] === L.id);
// Al empezar el mundo (y en partidas viejas): los lagos ya tienen los suyos.
export function initLilies(grid, cs) {
  cs.lily = [];
  for (const L of grid.lakes) if (fits(L)) for (let k = 0, n = clamp(Math.round(L.size / 40), 1, 7); k < n; k++) if (!plant(grid, cs, L, k ? 4 : 0, 0.65 + hash(L.tiles[0], k, 31) * 0.35)) break;
}
// Una vez por día: crecen, y llegan semillas a donde no hay.
export function lilyDay(grid, rng, list, env, cs) {
  const col = cs.lily; if (!col) return null;
  let news = null;
  for (let k = col.length - 1; k >= 0; k--) { const L = grid.lakes[grid.lakeId[col[k].i]]; if (!L || L.sea) col.splice(k, 1); }   // taparon el lago, o ahora es mar
  if (env.season <= 1) {
    for (const c of col) c.r = Math.min(c.max, c.r + 0.07);
    for (const L of grid.lakes) {
      if (!fits(L) || L.level < 30 || lakeHas(grid, cs, L) || !list.some(d => d.k === 'duck' && !d.gone && !d.flock && d.L === L.id) || rng() > 0.3) continue;
      if (plant(grid, cs, L, 0, 0.3)) news = `Brotaron nenúfares en el ${L.name}: un pato trajo la semilla en las patas`;
    }
  }
  col.v = (col.v ?? 0) + 1;
  return news;
}
// Lo que hay que saber para la ficha de una mata.
export function lilyInfo(grid, c, tick) {
  const l = padsOf(grid).list.filter(o => o.c === c && padGrown(o, tick) > 0.1);
  return { leaves: l.length, flowers: l.filter(o => padBloom(o, tick)).length, open: l.some(o => padBloom(o, tick) === 2), faded: l.some(o => padFaded(o, tick) > 0.5),
    frogs: (grid.critters ?? []).filter(f => f.k === 'frog' && !f.gone && f.pad != null && padBy(f.pad)?.c === c).length, lake: grid.lakes[grid.lakeId[c.i]]?.name };
}
