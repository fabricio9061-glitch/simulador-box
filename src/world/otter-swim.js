// Cómo entra al agua, nada y sale un animal grande que se mete porque quiere (la nutria; ai/otters.js). El cuerpo que nada es b.sw: { x, y, hx, hy, sv },
// lo que usan los peces y las focas (steer.js), así dobla en curvas largas y parejas. b.sw.under: va por abajo; si no, asoma la cabeza y el lomo.
// Mientras nada, Mover.stroke avisa que no se cayó: flood.js no la lleva a la orilla.
import { rateAt } from './habitat.js';
import { glideTo } from './steer.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';

export const wetAt = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && !!grid.lakeWet?.[Y * grid.w + X] && (grid.lakeId?.[Y * grid.w + X] ?? -1) >= 0; };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---- las orillas: cada casilla de tierra que da al agua, y a qué agua ----
const SH = new WeakMap();
export function shores(grid) {
  const now = Math.floor((grid.tickNow ?? 0) / 400), c = SH.get(grid);
  if (c && c.now === now && c.lakes === grid.lakes) return c.list;
  const list = [], { w, h } = grid;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (wetAt(grid, x, y) || !grid.passable(x, y, false)) continue;
    const s = SIDES.find(([a, b]) => wetAt(grid, x + a, y + b)); if (!s) continue;
    const wx = x + s[0], wy = y + s[1]; list.push({ x, y, wx, wy, lake: grid.lakeId[wy * w + wx], islet: false });
  }
  islets(grid, list);
  SH.set(grid, { now, lakes: grid.lakes, list });
  return list;
}
// Marca las orillas de los islotes: pedacitos de tierra de los que solo se sale nadando y donde no hay nada que hacer.
const ISLET = 30, AROUND = [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]];
function islets(grid, list) {
  const { w } = grid, small = new Map();                                   // casilla -> si su pedazo de tierra es chico
  for (const s of list) {
    const i = s.y * w + s.x;
    if (!small.has(i)) {
      const seen = new Set([i]); let big = false;
      for (const j of seen) {
        if (seen.size > ISLET || small.get(j) === false) { big = true; break; }
        for (const [a, b] of AROUND) { const X = j % w + a, Y = ((j / w) | 0) + b; if (grid.inside(X, Y) && !wetAt(grid, X, Y) && grid.passable(X, Y, false)) seen.add(Y * w + X); }
      }
      for (const j of seen) small.set(j, !big);
    }
    s.islet = small.get(i);
  }
}
// Dónde puede vivir una al empezar la isla: orillas de su bioma, de aguas grandes; primero las dulces, y con vertiente (sin ella no tienen peces: initPond).
export function otterHomes(grid) {
  const big = s => { const L = grid.lakes?.[s.lake]; return L && (L.sea ? 1 : L.spring && L.tiles.length >= 30 ? 2 : 0); };
  return shores(grid).filter(s => big(s) && rateAt(grid, 'otter', s.x, s.y) === 'home' && !grid.tree[s.y * grid.w + s.x] && !grid.bush?.[s.y * grid.w + s.x])
    .map(s => ({ ...s, k: -big(s) + hash(s.x, s.y, (grid.map.seed ?? 1) + 61) * 0.9 })).sort((a, b) => a.k - b.k);
}

// ---- por el agua ----
// El camino más corto nadando desde (x, y) hasta una casilla de agua que cumpla goal(i, x, y). Devuelve los centros, o null.
export function waterWay(grid, x, y, goal, max = 2200) {
  const { w } = grid, X = Math.floor(x), Y = Math.floor(y); if (!wetAt(grid, X, Y)) return null;
  const s = Y * w + X, from = new Map([[s, -1]]), q = [s];
  for (let k = 0; k < q.length && k < max; k++) {
    const i = q[k], cx = i % w, cy = (i / w) | 0;
    if (goal(i, cx, cy)) { const out = []; for (let j = i; j !== -1; j = from.get(j)) out.push([j % w + 0.5, ((j / w) | 0) + 0.5]); return out.reverse(); }
    for (const [a, b] of SIDES) { const j = (cy + b) * w + cx + a; if (!from.has(j) && wetAt(grid, cx + a, cy + b)) { from.set(j, i); q.push(j); } }
  }
  return null;
}
// ¿Puede ir derecho de un punto a otro sin salir del agua?
export function clearWater(grid, x, y, tx, ty) {
  const n = Math.ceil(Math.hypot(tx - x, ty - y) * 2.5);
  for (let k = 1; k <= n; k++) if (!wetAt(grid, x + (tx - x) * k / n, y + (ty - y) * k / n)) return false;
  return true;
}

// ---- el cuerpo en el agua ----
export function dipIn(ctx, e) {
  const { w, rng } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover'), b = w.get(e, 'Brain');
  m.path.length = 0; m.vx = m.vy = 0; m.run = false; m.stroke = true; m.swim = 1;
  b.sw = { x: p.x, y: p.y, hx: p.face ?? 1, hy: 0, sv: 0.02, under: false }; b.asleep = false; burst(p.x, p.y, 'splash', rng);
}
// Un paso nadando hacia (tx, ty). true: llegó (o la orilla no la deja seguir).
export function paddle(ctx, e, tx, ty, v) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover'), s = w.get(e, 'Brain').sw, x = s.x, y = s.y;
  m.swim = 1; m.stroke = true;
  const r = glideTo(s, tx, ty, v, 0.13, (a, b) => wetAt(grid, a, b));
  if (!wetAt(grid, s.x, s.y)) { s.x = x; s.y = y; return true; }
  p.x = s.x; p.y = s.y; if (Math.abs(s.hx) > 0.25) p.face = s.hx > 0 ? 1 : -1;
  return r;
}
// Sigue un camino de casillas mirando dos más adelante, así redondea las curvas.
export function along(ctx, e, way, v) {
  const s = ctx.w.get(e, 'Brain').sw;
  while (way.length > 1 && (Math.hypot(way[0][0] - s.x, way[0][1] - s.y) < 0.8 || clearWater(ctx.grid, s.x, s.y, way[1][0], way[1][1]))) way.shift();
  return !way.length || paddle(ctx, e, way[0][0], way[0][1], v) && way.length <= 1;
}
// Sale (o la sacan) del agua. Si queda en lo hondo porque la cortaron en el medio, flood.js la lleva a la orilla.
export function dipOut(ctx, e) {
  const { w, grid, rng, tick } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), p = w.get(e, 'Position'); if (!b.sw) return;
  b.sw = null; m.stroke = false; b.wetAt = tick; if (wetAt(grid, p.x, p.y)) m.swim = 2; else { m.swim = 0; burst(p.x, p.y, 'splash', rng); }
}
// El tramo entre la tierra y el agua, a pasitos. true: ya está del otro lado.
export function cross(ctx, e, x, y, v = 0.045) {
  const p = ctx.w.get(e, 'Position'), m = ctx.w.get(e, 'Mover'), dx = x + 0.5 - p.x, dy = y + 0.5 - p.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, v);
  m.path.length = 0; p.x += dx / d * s; p.y += dy / d * s; if (Math.abs(dx) > 0.1) p.face = dx > 0 ? 1 : -1;
  return d <= v;
}
