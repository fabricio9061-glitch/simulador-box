// El bebedero y el comedero de los corrales. Cada uno ocupa una casilla (BUILD.TROUGH y BUILD.MANGER): lo que le queda adentro está en
// grid.troughs: { i, k: 'water' | 'food', v, w }. v es cuánto tiene; w, cuánto de la comida es trigo (el resto es pasto cortado).
// Nada aparece solo: el agua la traen a balde del pozo o del lago (ai/jobs/pen-jobs.js), o cae con la lluvia; el pasto se corta afuera (Fodder) y el trigo sale del almacén.
import { BUILD, placePlan } from './build.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { drinkableNear } from './lakes.js';

export const CAP = { water: 6, food: 9 };
export const BUCKET = 2.4;                                                   // lo que lleva un balde, en la misma cuenta que lo que toma una vaca
const KIND = { [BUILD.TROUGH]: 'water', [BUILD.MANGER]: 'food' };
// Cuánta agua toma cada uno para pasar de muerto de sed a saciado: una vaca de verdad toma 50 litros por día; un chancho, 15; una oveja, 7; una gallina, un vaso.
const GULP = { cow: 1, pig: 0.45, boar: 0.45, goat: 0.3, sheep: 0.3, chicken: 0.06 };
export const gulpOf = id => GULP[id] ?? 0.3;
// Y cuánto pasto gasta cada uno para llenarse, en el corral (la vaca, 1): de verdad come unos 12 kilos secos por día; un chancho, la mitad o menos; una oveja, 1,5 a 2, y acá un poco más; una gallina, un puñado.
// Hasta la v938 una gallina vaciaba el comedero igual que una vaca.
const MUNCH = { cow: 1, pig: 0.45, cerdoli: 0.45, boar: 0.45, goat: 0.3, sheep: 0.3, chicken: 0.06 };
export const munchOf = id => MUNCH[id] ?? 1;
// El pasto que queda en el piso del corral, por lo que comen todos los que viven ahí: con 1,5 o más alcanza para más de un día, y nadie sale a cortar (lo pidió el dueño, 2 ene).
export function pastureDays(w, grid, pen) {
  const P = grid.pens?.[pen]; if (!P) return 0; const now = grid.tickNow ?? 0;
  if (P.pastAt != null && now >= P.pastAt && now - P.pastAt < 100) return P.past;
  let grass = 0, eat = 0; for (const i of P.tiles) if (!grid.built[i]) grass += Math.max(0, grid.grass[i] - 0.1);
  for (const e of w.query('Livestock', 'Position', 'Species')) { const p = w.get(e, 'Position'); if (grid.pen[Math.floor(p.y) * grid.w + Math.floor(p.x)] === pen) eat += munchOf(w.get(e, 'Species').id) * 1.5; }
  P.pastAt = now; return P.past = eat ? grass / eat : 99;
}
// El balde o la brazada de pasto que alguien dejó de llevar porque lo interrumpió algo: sigue siendo suyo medio día, y la próxima vez arranca desde ahí.
export function keepLoad(b, k, n, tick) { b.penLoad = n > 0.1 ? { k, n, at: tick } : null; }
export const loadOf = (b, k, tick) => (b?.penLoad?.k === k && tick - b.penLoad.at < TICKS_PER_DAY / 2 ? b.penLoad.n : 0);

// Los que están en pie. Si cambió alguna construcción, la lista se pone al día: los nuevos arrancan vacíos y lo de uno roto se pierde.
export function troughs(grid) {
  if (grid.troughsV === grid.buildVersion && grid.troughs) return grid.troughs;
  const was = new Map((grid.troughs ?? []).map(t => [t.i, t])), L = [];
  for (let i = 0; i < grid.built.length; i++) { const k = KIND[grid.built[i]]; if (!k) continue; const t = was.get(i); L.push(t?.k === k ? t : { i, k, v: 0, w: 0 }); }
  grid.troughs = L; grid.troughsV = grid.buildVersion;
  return L;
}
export const troughAt = (grid, i) => troughs(grid).find(t => t.i === i) ?? null;
export const penTrough = (grid, pen, k) => { let best = null; for (const t of troughs(grid)) if (t.k === k && grid.pen?.[t.i] === pen && (!best || t.v > best.v)) best = t; return best; };
// Dónde se apoya el hocico, para arrimarse de costado (ai/reach.js).
export const troughSpot = (grid, i) => ({ x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.92, r: 0.22 });   // (quedan un poco adelante: la cabeza se ve sobre el borde)
// El que pone quien juega con la mano ya viene lleno; después lo mantiene la gente.
export function fillNow(grid, i) { const t = troughAt(grid, i); if (t) t.v = CAP[t.k]; }

// Lo que toma o come un animal de ahí. Devuelve cuánto había de verdad.
export function takeFrom(t, n) { const k = Math.min(t.v, n); if (t.v > 0) t.w = Math.max(0, (t.w ?? 0) * (1 - k / t.v)); t.v -= k; return k; }
export function pourIn(t, n, wheat = 0) { const k = Math.max(0, Math.min(CAP[t.k] - t.v, n)); t.v += k; if (n > 0) t.w = (t.w ?? 0) + wheat * k / n; return k; }

// Agua para un animal encerrado: su bebedero, o la orilla de un lago si el corral da a uno. null: no tiene.
export function penWater(grid, pen) {
  const t = penTrough(grid, pen, 'water'); if (t?.v > 0.02) return { t };
  const P = grid.pens?.[pen]; if (!P) return null;
  const now = grid.tickNow ?? 0; if (!(now - (P.shoreAt ?? -1e9) < 300 && now >= P.shoreAt)) { P.shoreAt = now; P.shore = P.tiles.find(i => grid.passable(i % grid.w, (i / grid.w) | 0) && drinkableNear(grid, i % grid.w, (i / grid.w) | 0)) ?? -1; }
  return P.shore >= 0 ? { at: [P.shore % grid.w, (P.shore / grid.w) | 0] } : null;
}

// La lluvia junta agua en los bebederos. Se llama cada 50 ticks (world/ranch.js).
export function rainIn(grid) { if (grid.weather === 'rain') for (const t of troughs(grid)) if (t.k === 'water') pourIn(t, 50 / TICKS_PER_DAY * 4); }

// ---- cuáles hay que llenar ----
// Uno por persona: el que va en camino lo tiene apartado mientras dure su tarea.
const busy = (w, grid, i, e) => { const o = grid.troughBy?.get(i); return o != null && o !== e && w.get(o, 'Brain')?.job?.tr === i; };
export const claimTrough = (grid, i, e) => (grid.troughBy ??= new Map()).set(i, e);
export const freeTrough = (grid, i, e) => { if (grid.troughBy?.get(i) === e) grid.troughBy.delete(i); };
// El más vacío de esa clase en los corrales de un pueblo que tengan animales. pens: los suyos (pensOf, world/ranch.js).
export function lowTrough(w, grid, pens, k, e) {
  let best = null, bq = k === 'water' ? 0.55 : 0.5;
  for (const t of troughs(grid)) {
    const q = t.v / CAP[k]; if (t.k !== k || q >= bq || busy(w, grid, t.i, e)) continue;
    const P = grid.pens[grid.pen[t.i]]; if (!P?.cows || !pens.includes(P) || k === 'food' && pastureDays(w, grid, grid.pen[t.i]) >= 1.5) continue;
    best = t; bq = q;
  }
  return best;
}

// ---- dónde ponerlos ----
// En el fondo del corral, contra la cerca, lejos de la puerta, con lugar a los dos lados para que coman y tomen varios. Los dos, separados.
function spot(grid, pen, other) {
  const W = grid.w, In = new Set(pen.tiles), gx = pen.gate % W, gy = (pen.gate / W) | 0; let best = -1, bs = -Infinity;
  const open = i => In.has(i) && !grid.built[i] && !grid.plan[i] && !grid.blocked[i] && !grid.tree[i] && !grid.ore?.[i];
  for (const i of pen.tiles) {
    const x = i % W, y = (i / W) | 0; if (!open(i) || grid.treeCutUntil?.[i] || !grid.passable(x, y)) continue;
    const g = Math.max(Math.abs(x - gx), Math.abs(y - gy)); if (g < 2) continue;
    const sides = (open(i - 1) ? 1 : 0) + (open(i + 1) ? 1 : 0), d = other < 0 ? 9 : Math.max(Math.abs(x - other % W), Math.abs(y - ((other / W) | 0)) * 1.5); if (!sides || d < 2 || !In.has(i + W) && !In.has(i - W)) continue;
    const s = sides * 4 + (In.has(i - W) ? 0 : 3) + Math.min(d, 4) * 1.5 + Math.min(g, 5) * 0.5;
    if (s > bs) { bs = s; best = i; }
  }
  return best;
}
// El pueblo marca los suyos apenas tiene animales encerrados. Los corrales de antes también los reciben.
export function planTroughs(grid, v, pens, tick) {
  if (tick % 300 || v.auto === false) return null;
  const vid = v.id ?? 0; let news = null;
  for (const P of pens) {
    if (!P.cows || (grid.maker?.[P.gate] || vid + 1) - 1 !== vid) continue;
    const has = k => P.tiles.find(i => grid.built[i] === k || grid.plan[i] === k) ?? -1;
    for (const [k, o] of [[BUILD.TROUGH, BUILD.MANGER], [BUILD.MANGER, BUILD.TROUGH]]) {
      if (has(k) >= 0) continue;
      const i = spot(grid, P, has(o));
      if (i >= 0 && placePlan(grid, i % grid.w, (i / grid.w) | 0, k, vid)) news = 'Van a hacer un bebedero y un comedero para los animales del corral';
    }
  }
  return news;
}
