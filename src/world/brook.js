// Lo que alcanza el agua cuando desborda y junta dos lagos (fish-cross.js). El dibujo (render/diggings.js) y la simulación usan la misma
// cuenta, así que se lleva justo lo que se ve tapado: las plantas se arrancan, los cultivos se pierden, y las madrigueras, hormigueros y
// nidos se inundan y se rompen (las madrigueras y oseras las cierran warren.js y bear-den.js; las cuevitas, cada bicho en lo suyo).
// · grid.brook: por casilla, 1 donde ahora corre esa agua, o null si no hay ninguna crecida. No se guarda: se rehace con grid.rills.
//   Todo lo que nace, se planta o se cava pregunta ahí antes.
import { vnoise } from '../render/noise.js';
import { burst } from '../core/fx.js';
import { FARM } from './farm.js';
import { drownAnthills } from './flood.js';
import { sweep } from './trees.js';
import { sweptPlant } from './torn.js';

const G = 8;                                                              // puntos de suelo por casilla, como en render/ground.js
export const fullness = r => Math.ceil(r.w * 5) / 5;                      // el cauce crece de a quintos
export const lineOf = (r, W) => r.path.map(i => [i % W * G + 4, ((i / W) | 0) * G + 4]);
export const seedOf = r => r.a * 31 + r.b;
// La forma del cauce: en cada punto, a qué distancia queda el medio (out.d) y hasta dónde llega el agua (out.k). false: lejos.
export function bedOf(line, w, sd, out) {
  const n = line.length - 1, wide = 1.4 + w * 3;
  return (X, Y) => {
    const x = X + 0.5 + (vnoise(X / 5, Y / 5, sd) - 0.5) * 6, y = Y + 0.5 + (vnoise(X / 5, Y / 5, sd + 1) - 0.5) * 5;
    let d = 99;
    for (let k = 0; k < n; k++) {
      const [ax, ay] = line[k], dx = line[k + 1][0] - ax, dy = line[k + 1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(x - ax - dx * u, (y - ay - dy * u) * 1.15));
    }
    if (d > wide + 3) return false;
    out.d = d; out.k = wide + (vnoise(X / 2.6, Y / 2.2, sd + 2) - 0.5) * 2.4;
    return true;
  };
}

// Las casillas donde el agua llega al pie de lo que haya: la parte de abajo, que es donde se apoyan plantas y bocas de madriguera.
function reached(grid, r, set) {
  const W = grid.w, out = {}, bed = bedOf(lineOf(r, W), fullness(r), seedOf(r), out), seen = new Set();
  for (const i of r.path) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x;
    if (!grid.inside(x, y) || seen.has(j)) continue;
    seen.add(j); if (grid.lakeWet[j]) continue;
    let n = 0;
    for (let Y = y * G + 3; Y < y * G + G; Y++) for (let X = x * G + 1; X < x * G + 7; X++) if (bed(X, Y) && out.d < out.k) n++;
    if (n >= 4) set[j] = 1;
  }
}

// Rehace el mapa cuando el cauce cambia y, cada tanto, vuelve a pasar por lo que quedó adentro.
export function brookSystem(grid, w, tick) {
  const R = grid.rills;
  if (!R?.length) { grid.brook = null; grid.brookKey = ''; return; }
  const key = R.map(r => `${seedOf(r)}|${fullness(r)}|${r.path.length}|${r.path[1]}`).join() + `|${grid.map.version ?? 0}`, fresh = key !== grid.brookKey;
  if (fresh || !grid.brook) { grid.brookKey = key; grid.brook = new Uint8Array(grid.w * grid.h); for (const r of R) reached(grid, r, grid.brook); }
  if (fresh || tick % 100 === 0) wash(grid, w, tick);
}

function wash(grid, w, tick) {
  const { brook, w: W } = grid, under = (x, y) => grid.inside(Math.floor(x), Math.floor(y)) && brook[Math.floor(y) * W + Math.floor(x)] === 1;
  let trees = 0, herbs = 0;
  for (let i = 0; i < brook.length; i++) {
    if (!brook[i]) continue;
    const x = i % W + 0.5, y = ((i / W) | 0) + 0.5;
    if (grid.tree[i] || grid.treeCutUntil[i]) {                            // con raíz y todo: no queda tocón
      if (grid.tree[i]) burst(x, y, 'leaf');
      if (grid.planted[i] || !grid.cleared[i]) sweep(grid, i, tick);     // ahí queda barro limpio: después de la crecida puede volver a brotar (trees.js)
      grid.tree[i] = 0; grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; if (grid.snag) grid.snag[i] = 0; trees++;
    }
    if (grid.bush[i]) { sweptPlant(grid, i, 0, tick); grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); burst(x, y, 'leaf'); }
    if (grid.herb?.[i]) { sweptPlant(grid, i, grid.herb[i], tick); grid.herb[i] = 0; herbs++; }
    if (grid.fruit) { grid.fruit[i] = 0; grid.fallen[i] = 0; }
    if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
    if (grid.farm[i]) { grid.farm[i] = FARM.NONE; grid.growth[i] = 0; grid.cropHurt?.delete(i); const k = grid.farmList.indexOf(i); if (k >= 0) grid.farmList.splice(k, 1); }   // también las estacas: lo planean de nuevo en seco
  }
  if (trees) grid.treeVersion++;
  if (herbs) grid.plantV = -1;                                             // rehacer la lista de plantas (harvest.js)
  drownAnthills(grid, a => under(a.x, a.y));
  if (grid.apeNests) grid.apeNests = grid.apeNests.filter(o => !under(o.x, o.y));
  if (grid.sowNests) grid.sowNests = grid.sowNests.filter(o => !under(o.x, o.y));
  for (const c of grid.critters ?? []) {                                   // los nidos en el suelo pierden los huevos
    if (c.gone) continue;
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null && under(c.nx, c.ny)) {
      c.lost = { at: tick, x: Math.round(c.nx * 10) / 10, y: Math.round(c.ny * 10) / 10, stage: c.hatch > c.laid ? Math.round(Math.min(1, (tick - c.laid) / (c.hatch - c.laid)) * 100) / 100 : 0, by: 'crecida' };
      c.eggs = 0;
    } else if (c.k === 'caiman' && c.nest && !c.nest.done && under(c.nest.x, c.nest.y)) c.nest = null;
  }
  if (w) for (const e of [...w.query('Egg', 'Position')]) { const p = w.get(e, 'Position'); if (under(p.x, p.y)) w.destroy(e); }
  const torts = grid.critterState?.tortNests;
  for (let k = (torts?.length ?? 0) - 1; k >= 0; k--) if (under(torts[k].x, torts[k].y)) { torts[k].n = 0; torts[k].done = true; torts.splice(k, 1); }
}
