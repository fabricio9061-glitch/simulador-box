// El puente: tablas sobre pilotes que cruzan agua angosta, de orilla a orilla y siempre derecho.
//
// Lo piden los pies: el pueblo mira cuánto camina para llegar a la otra orilla (reach) y, si por el puente se ahorra una vuelta larga, o si del otro
// lado hay tierra a la que hoy no llega nadie, lo marca (bridgePlan). Se levanta de a un tramo, desde la orilla de acá: cada tramo es una obra común
// (BUILD.BRIDGE, tarea Build) y recién cuando está clavado se marca el que sigue, porque para clavarlo hay que pararse en el anterior.
// La casilla sigue siendo agua: los peces y los que nadan pasan por debajo, y terrainPassable dice que no (nadie siembra ni construye encima).
// Lo que cambia es Grid.cost: por ahí se camina. Pasa cualquiera, también los animales. Los barcos no (waterNav, fishing.js).
// Un tramo roto (una bomba, un tornado) se vuelve a marcar solo; el que estaba parado ahí cae al agua y nada.
import { BUILD, bridgeOf, placePlan } from './build.js';
import { FARM } from './farm.js';
import { MinHeap } from '../core/heap.js';
import { burst } from '../core/fx.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { findPath } from '../ai/pathfinding.js';
import { onCave, onRock } from './ground.js';
import { waterNav } from './fishing.js';
import { B } from './biomes.js';

export const LONGEST = 8, SPAN_WOOD = 2;                                  // casillas de agua que cruza como mucho, y madera por casilla
const REACH = 42, SAVES = 14, ROOM = 45;                                  // hasta dónde miran; cuántos pasos tiene que ahorrar; cuánta tierra tiene que haber enfrente
const wet = (grid, i) => (grid.lakeId?.[i] ?? -1) >= 0;                    // lago o mar, aunque ahora esté seco: cuando llueva vuelve el agua
export const spansOf = b => Array.from({ length: b.n }, (_, k) => [b.x + b.dx * (k + 1), b.y + b.dy * (k + 1)]);
export const doneOf = (grid, b) => { let n = 0; for (const [x, y] of spansOf(b)) { if (grid.built[y * grid.w + x] !== BUILD.BRIDGE) break; n++; } return n; };   // tramos seguidos desde la orilla de acá
export const bridgeAt = (grid, x, y) => bridgeOf(grid, Math.floor(y) * grid.w + Math.floor(x));

// La orilla tiene que ser firme y estar libre: sin casa, campo, roca, cueva, plantas ni barranco.
function bank(grid, x, y) {
  if (!grid.inside(x, y) || !grid.terrainPassable(x, y) || onCave(grid, x, y, 1) || onRock(grid, x, y)) return false;
  const i = y * grid.w + x;
  if ([0, -1, 1, grid.w].some(d => grid.bush[i + d])) return false;         // una mata mide dos casillas: la punta del puente la pisaría
  return !wet(grid, i) && !grid.blocked[i] && !grid.built[i] && !grid.plan[i] && grid.farm[i] === FARM.NONE && !grid.tree[i] && !grid.ore?.[i] && !grid.height?.near?.[i] && !grid.height?.cliff[i];
}
// Un puente que sale de la orilla (x, y) hacia (dx, dy): { x, y, dx, dy, n } o null. Al menos la mitad tiene agua a los dos costados: sobre una
// muesca de la orilla quedaría tirado en la arena.
export function spanFrom(grid, x, y, dx, dy) {
  if (!bank(grid, x, y)) return null;
  const W = grid.w; let n = 0, open = 0;
  for (;;) {
    const X = x + dx * (n + 1), Y = y + dy * (n + 1), i = Y * W + X; if (!grid.inside(X, Y)) return null;
    if (!wet(grid, i)) break;
    if (++n > LONGEST || grid.built[i] || grid.plan[i] || grid.map.bio[i] === B.deep) return null;
    if (grid.built[i + dy * 1 + dx * W] === BUILD.BRIDGE || grid.built[i - dy * 1 - dx * W] === BUILD.BRIDGE) return null;   // pegado a otro no
    if (wet(grid, i + dy + dx * W) && wet(grid, i - dy - dx * W)) open++;
  }
  return n >= 2 && open * 2 >= n && bank(grid, x + dx * (n + 1), y + dy * (n + 1)) ? { x, y, dx, dy, n } : null;
}
// El más corto que pasa por la casilla de agua que se tocó (para el que juega).
export function spanThrough(grid, x, y) {
  if (!grid.inside(x, y) || !wet(grid, y * grid.w + x)) return null;
  let best = null;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    let a = x, b = y, k = 0; while (k <= LONGEST && grid.inside(a, b) && wet(grid, b * grid.w + a)) { a -= dx; b -= dy; k++; }
    const s = spanFrom(grid, a, b, dx, dy); if (s && (!best || s.n < best.n)) best = s;
  }
  return best;
}
// ¿Dejaría a un muelle encerrado? Los barcos no pasan por abajo.
function shutsBoats(w, grid, s) {
  if (![...w.query('Structure')].some(e => { const st = w.get(e, 'Structure'); if (st.kind !== 'dock') return false; const p = w.get(e, 'Position'); return Math.hypot(p.x - s.x, p.y - s.y) < 45; })) return false;
  const nav = waterNav(grid, [B.shallow, B.ocean, B.deep]), mine = new Set(spansOf(s).map(([x, y]) => y * grid.w + x)), cost = (x, y) => (mine.has(y * grid.w + x) ? Infinity : nav.cost(x, y));
  const m = Math.ceil(s.n / 2), side = q => [s.x + s.dx * m + s.dy * q, s.y + s.dy * m + s.dx * q], [a, b] = [side(1), side(-1)];
  if (cost(...a) === Infinity || cost(...b) === Infinity) return false;
  return !findPath({ w: grid.w, h: grid.h, cost, passable: (x, y) => cost(x, y) !== Infinity }, ...a, ...b, { maxNodes: 9000 });
}
export function layBridge(grid, s, owner, tick) {
  const b = { ...s, v: owner, at: tick, done: null, folk: 0, wild: 0 };
  (grid.bridges ??= []).push(b); nextSpan(grid, b); return b;
}
// Marca el primer tramo que falta.
function nextSpan(grid, b) {
  const k = doneOf(grid, b); if (k >= b.n) return true;
  const [x, y] = spansOf(b)[k], i = y * grid.w + x;
  if (grid.plan[i] !== BUILD.BRIDGE) placePlan(grid, x, y, BUILD.BRIDGE, b.v);
  return false;
}

// Cuánto camina la gente desde el centro del pueblo hasta cada casilla (solo cerca).
function reach(grid, cx, cy) {
  const W = grid.w, D = new Map(), q = new MinHeap(), s = cy * W + cx; D.set(s, 0); q.push(s, 0);
  const done = new Set();
  while (q.size) {
    const i = q.pop(); if (done.has(i)) continue; done.add(i); const x = i % W, y = (i / W) | 0, d = D.get(i);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const X = x + a, Y = y + b, j = Y * W + X;
      if (Math.max(Math.abs(X - cx), Math.abs(Y - cy)) > REACH || !grid.passable(X, Y) || (a && b && (!grid.passable(X, y) || !grid.passable(x, Y)))) continue;
      const nd = d + (a && b ? 1.414 : 1); if (nd < (D.get(j) ?? Infinity)) { D.set(j, nd); q.push(j, nd); }
    }
  }
  return D;
}
// Cuánta tierra hay a mano del otro lado.
function room(grid, x, y, most) {
  const W = grid.w, seen = new Set([y * W + x]), q = [y * W + x];
  for (let k = 0; k < q.length && q.length < most; k++) for (const d of [1, -1, W, -W]) { const j = q[k] + d; if (!seen.has(j) && Math.hypot(j % W - x, ((j / W) | 0) - y) < 12 && grid.passable(j % W, (j / W) | 0)) { seen.add(j); q.push(j); } }
  return q.length;
}
// El mejor lugar para un puente cerca del pueblo: { x, y, dx, dy, n, saves } o null.
export function bridgeSite(w, grid, village) {
  const [cx, cy] = village.center.map(Math.round), id = village.id ?? 0, W = grid.w; if (!grid.passable(cx, cy)) return null;
  const D = reach(grid, cx, cy), found = [];
  for (const [i, d] of D) {
    if (d > 34) continue; const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!wet(grid, i + dx + dy * W)) continue;
      const s = spanFrom(grid, x, y, dx, dy); if (!s) continue;
      const ex = x + dx * (s.n + 1), ey = y + dy * (s.n + 1), e = ey * W + ex, own = grid.terr?.[e] ?? -1; if (own >= 0 && own !== id) continue;   // en tierra ajena, no
      const saves = Math.min(50, (D.get(e) ?? Infinity) - d - s.n - 1); if (saves < SAVES) continue;
      found.push({ ...s, saves, far: !D.has(e), score: saves - s.n * 3 - d * 0.7 });
    }
  }
  found.sort((a, b) => b.score - a.score);
  for (const s of found.slice(0, 40)) if (room(grid, s.x + s.dx * (s.n + 1), s.y + s.dy * (s.n + 1), ROOM) >= ROOM && !shutsBoats(w, grid, s)) return s;
  return null;
}
// El pueblo, dos veces por día: con techo para todos los que hay, sin otra obra de estas empezada y con algo de madera.
export function bridgePlan(w, grid, village, tick, store) {
  const id = village.id ?? 0, mine = (grid.bridges ?? []).filter(b => b.v === id);
  if (village.huts.length < 2 || mine.length >= 3 || mine.some(b => b.done == null) || countOf(store, 'wood') < 6 || tick < (village.bridgeAt ?? 0)) return null;
  village.bridgeAt = tick + TICKS_PER_DAY / 2;
  const s = bridgeSite(w, grid, village); if (!s) return null;
  const b = layBridge(grid, { x: s.x, y: s.y, dx: s.dx, dy: s.dy, n: s.n }, id, tick);
  b.why = s.far ? 'far' : 'round';                                       // por qué ahí: lo dice la ficha
  (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: s.far ? 'Van a hacer un puente: del otro lado hay tierra a la que no llegaban' : 'Van a hacer un puente para no dar toda la vuelta al agua' });
  return b;
}

// Lo hecho hasta ahora, para notar qué tramo se rompió y contar una sola vez al que cruza.
const memo = new WeakMap();
export function bridgeSystem(w, grid, village, tick) {
  if (tick % 5 || !grid.bridges?.length) return;
  let M = memo.get(grid); if (!M) memo.set(grid, M = { deck: null, on: new Map() });
  const deck = new Map(), W = grid.w;
  for (const b of grid.bridges) {
    let dry = 0;
    for (const [x, y] of spansOf(b)) { const i = y * W + x; if (grid.map.bio[i] >= B.beach) { dry++; if (grid.built[i] === BUILD.BRIDGE) { grid.built[i] = 0; grid.buildVersion++; } } else if (grid.built[i] === BUILD.BRIDGE) deck.set(i, b); }
    if (dry === b.n) { b.gone = true; continue; }                           // quien juega tapó el agua: ya no hace falta
    if (tick % 50 === 0) {
      const all = nextSpan(grid, b);
      if (all && b.done == null) { b.done = tick; const v = village && [village, ...(village.rivals ?? [])].find(o => (o.id ?? 0) === b.v); if (v) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: 'Terminaron el puente: ya se puede cruzar el agua caminando' }); } }
      else if (!all && b.done != null && doneOf(grid, b) < b.n) b.broke = tick;
      if (all) b.broke = null;
    }
  }
  if (grid.bridges.some(b => b.gone)) grid.bridges = grid.bridges.filter(b => !b.gone);
  const lost = M.deck && [...M.deck.keys()].filter(i => !deck.has(i)); M.deck = deck;
  if (!deck.size && !lost?.length) return;
  for (const e of w.query('Mover', 'Position')) {
    const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), i = Math.floor(p.y) * W + Math.floor(p.x), b = deck.get(i);
    if (b) { if (!m.swim && !m.aloft) { if ((M.on.get(e) ?? -1e9) < tick - 120) { if (w.has(e, 'Person')) b.folk++; else b.wild++; } M.on.set(e, tick); } }
    else if (lost?.includes(i) && !m.swim && !m.aloft && grid.lakeWet?.[i]) { m.swim = 1; m.path.length = 0; burst(p.x, p.y, 'splash'); }
  }
  if (M.on.size > 200) for (const [e, t] of M.on) if (t < tick - 200) M.on.delete(e);
}
