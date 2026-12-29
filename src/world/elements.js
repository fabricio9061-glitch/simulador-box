// Fuego, lava y agua que quien juega echa desde el cielo (pestaña Divinidad). Cada chorro vive en grid.pours por ticks y no se guarda:
//   { k: 'fire' | 'lava' | 'water', x, y, born, from, until, wetEnd, seed }   (from: cuándo toca el suelo; until: cuándo se corta)
// · fuego: prende todo lo que arde ahí, y donde no hay nada que arda deja unas llamas que duran poco. Lo demás es de fire.js: salta,
//   quema a los que toca, la lluvia lo apaga y la gente va a apagarlo.
// · lava: cae un chorro espeso y desde ahí es lava como la del volcán (volcano.js): corre cuesta abajo, quema y se hace roca. En el agua
//   se templa con vapor y levanta el fondo: con varias, asoma tierra nueva.
// · agua: un chaparrón en ese lugar, no en todo el mundo. Apaga fuegos y a quien se quema, templa la lava (queda obsidiana), lava la
//   ceniza, ayuda al pasto y a lo sembrado, y llena la laguna donde cae.
// El dibujo está en render/pours.js.
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { FARM } from './farm.js';
import { fuelAt, ignite, structures } from './fire.js';
import { LAVA_COOL, BASALT_DAYS, lavaAt } from './volcano.js';
import { drink } from './lakes.js';
import { tileAt, wetAt } from './anywhere.js';
import { isleAt } from './ice-isle.js';
import { meltBerg } from './ice-break.js?v=654';
import { scared, die } from './critter-mind.js';
import { singe } from './sear.js';
import { scour } from './bombs.js?v=654';

export const FALL = { fire: 16, lava: 14, water: 10 }, LAST = { fire: 1, lava: 54, water: 110 };   // cuánto tarda en llegar y cuánto dura
export const WET_R = 2.7, DRY_OUT = 420;                                  // hasta dónde moja, y cuánto tarda en secarse el suelo
const FIRE_R = 1.35, MAX = 24;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Lo que la lava rodea en vez de tapar, igual que la del volcán.
const FIRM = st => st.hall || st.kind === 'storage' || st.kind === 'stash' || st.kind === 'camp';

export function pour(grid, k, x, y, tick, rng = Math.random) {
  const list = grid.pours ??= [], from = tick + FALL[k], until = from + LAST[k];
  list.push({ k, x, y, born: tick, from, until, wetEnd: k === 'water' ? until + DRY_OUT : until, seed: Math.floor(rng() * 9999) });
  if (list.length > MAX) list.shift();
}
// Un paso. Devuelve { news, destroyed, land, doused, saved, tempered } si hay algún chorro. land: asomó tierra nueva. Lo que hizo el agua:
// doused, casillas apagadas; saved, seres que se quemaban y apagó; tempered, casillas de lava templadas.
export function poursTick(w, grid, rng, tick, sea) {
  const list = grid.pours;
  if (!list?.length) return null;
  const res = { news: [], destroyed: false, land: false, doused: 0, saved: 0, tempered: 0 };
  for (const p of list) {
    if (tick < p.from || tick >= p.until) continue;
    if (p.k === 'fire') kindle(w, grid, p, tick);
    else if (p.k === 'lava' && (tick - p.from) % 6 === 0) melt(w, grid, p, tick, sea, res);
    else if (p.k === 'water' && (tick - p.from) % 10 === 0) soak(w, grid, p, rng, tick, res);
  }
  if (list.some(p => tick >= p.wetEnd)) grid.pours = list.filter(p => tick < p.wetEnd);
  return res;
}
const around = (grid, x, y, R, f) => {
  for (let ty = Math.floor(y - R); ty <= y + R; ty++) for (let tx = Math.floor(x - R); tx <= x + R; tx++) if (grid.inside(tx, ty)) { const d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y); if (d <= R) f(ty * grid.w + tx, d, tx, ty); }
};

// ---- fuego ----
function kindle(w, grid, p, tick) {
  const mid = tileAt(grid, p.x, p.y), sAt = structures(w, grid);
  burst(p.x, p.y, 'spark'); burst(p.x, p.y, 'ember');
  if (wetAt(grid, mid) || isleAt(grid, p.x, p.y)) { burst(p.x, p.y, 'steam'); burst(p.x, p.y, 'splash'); return; }   // en el agua o el hielo se apaga
  around(grid, p.x, p.y, FIRE_R, (i, d, tx, ty) => {
    if (wetAt(grid, i) || lavaAt(grid, i)) return;
    const f = fuelAt(grid, i, tick, sAt);
    if (f) ignite(grid, i, tick, f);
    else if (!grid.tree[i] && !grid.ore?.[i] && !sAt.has(i) && !grid.built[i] && (i === mid || hash(tx, ty, p.seed) < 0.45)) ignite(grid, i, tick, 'grass');   // en suelo pelado, unas llamas que se van solas
  });
}

// ---- lava ----
function melt(w, grid, p, tick, sea, res) {
  let i = tileAt(grid, p.x, p.y);
  if (i < 0) return;
  for (let k = 0; k < 4 && grid.map.peak?.[i]; k++) i += grid.w;           // sobre un pico de hielo: chorrea hasta el pie
  burst(p.x, p.y, 'lavabomb');
  if (wetAt(grid, i)) { harden(grid, p, i, tick, sea, res); return; }
  const spot = firm(w, grid, i) ? N4.map(([dx, dy]) => i + dy * grid.w + dx).find(j => j >= 0 && j < grid.lava.length && !wetAt(grid, j) && !firm(w, grid, j)) : i;   // sobre el castillo o el almacén resbala al costado
  if (spot == null) return;
  if (!lavaAt(grid, spot)) { cover(w, grid, spot, res); grid.lavaList.push(spot); }
  grid.lava[spot] += 0.62; grid.lavaHeat[spot] = LAVA_COOL;
  grid.lavaWas = true;
}
const standing = (w, grid, i) => { for (const e of w.query('Structure', 'Position')) { const q = w.get(e, 'Position'); if (Math.floor(q.y) * grid.w + Math.floor(q.x) === i) return e; } return null; };
const firm = (w, grid, i) => { if (!grid.blocked[i]) return false; const e = standing(w, grid, i); return e != null && !!FIRM(w.get(e, 'Structure')); };
// Lo que había en la casilla queda debajo.
function cover(w, grid, i, res) {
  const e = standing(w, grid, i);
  if (e != null) {
    for (const o of w.query('Person', 'Brain')) { const b = w.get(o, 'Brain'); if (b.inside && (w.get(e, 'Structure').owners?.includes(o) || b.job?.tav === e)) { b.inside = false; b.inTavern = false; } }
    const ruin = w.get(e, 'Structure').kind === 'ruin'; w.destroy(e); grid.blocked[i] = 0; grid.buildVersion++; res.destroyed = true;
    if (!ruin) res.news.push('La lava sepultó un edificio');
  }
  scour(grid, i);
  if (grid.farm[i]) { grid.farm[i] = FARM.NONE; grid.growth[i] = 0; const k = grid.farmList.indexOf(i); if (k >= 0) grid.farmList.splice(k, 1); }
  grid.cleared[i] = 1; grid.basalt[i] = 0; grid.ash[i] = 0; grid.quench[i] = 0;
}
// En el agua: vapor, el fondo que sube, y el agua hierve alrededor.
function harden(grid, p, mid, tick, sea, res) {
  burst(p.x + (hash(tick, 1, p.seed) - 0.5) * 1.6, p.y, 'steam'); burst(p.x, p.y, 'splash');
  const top = sea + 0.022, ice = meltBerg(grid, p.x, p.y, tick);          // si hay un iceberg o una placa, la lava se gasta en derretirlo
  if (!ice) around(grid, p.x, p.y, 1.9, (i, d, tx, ty) => {
    if (!wetAt(grid, i)) return;
    const was = grid.map.elev[i], up = 0.011 * (1.15 - d / 2.1) * (0.6 + hash(tx, ty, 67) * 0.8);
    grid.map.elev[i] = Math.min(top, was + up);
    if (was < sea && grid.map.elev[i] >= sea) { res.land = true; grid.basalt[i] = BASALT_DAYS; }
  });
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || c.aloft || c.k === 'ring' || c.k === 'krill') continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y); if (d > 4 || !wetAt(grid, tileAt(grid, c.x, c.y))) continue;
    if (c.mi) scared(c, p.x, p.y, tick, null, 0.6);
    if (d < 1.5 && (c.z ?? 0) < 0.4) { c.vh = Math.max(0, (c.vh ?? 1) - (c.k === 'whale' ? 0.03 : 0.16)); singe(c, tick, 0.1, 0); if (c.vh <= 0) die(c, 'lava'); }
  }
}

// ---- agua ----
function soak(w, grid, p, rng, tick, res) {
  const lakes = new Map();
  around(grid, p.x, p.y, WET_R, i => {
    const L = grid.lakes?.[grid.lakeId?.[i] ?? -1]; if (L && !L.sea) lakes.set(L, (lakes.get(L) ?? 0) + 1);
    if (grid.fire?.[i]) {                                                  // apagado antes de consumirse: queda chamuscado, como cuando lo apaga la gente
      grid.fire[i] = Math.max(0, grid.fire[i] - 90); burst(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.3, 'steam');
      if (!grid.fire[i]) { grid.burnt[i] = Math.max(grid.burnt[i], 25); res.doused++; }
    }
    if (lavaAt(grid, i)) { if (!grid.quench[i]) res.tempered++; grid.quench[i] = 1; grid.lavaHeat[i] = Math.min(grid.lavaHeat[i], 30); if (rng() < 0.5) burst(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 'steam'); }
    if (wetAt(grid, i)) return;
    if (grid.ash?.[i]) { grid.ash[i] = Math.max(0, grid.ash[i] - 8); if (!grid.ash[i]) grid.fertile[i] = 40; }
    if (grid.burnt?.[i] && !grid.fire?.[i]) grid.burnt[i] = Math.max(0, grid.burnt[i] - 1);
    if (!grid.burnt?.[i]) { const max = grid.grassMax(i); if (grid.grass[i] < max) grid.grass[i] = Math.min(max, grid.grass[i] + max * 0.03); }
    if (grid.farm[i] === FARM.SOWN) grid.growth[i] = Math.min(0.99, grid.growth[i] + 0.005);   // un riego vale por casi medio día
  });
  for (const [L, n] of lakes) if (L.level < 100) { const add = Math.min(100 - L.level, n / L.size * 9); drink(grid, L, -add * L.size * 0.8); }   // un trago al revés: el lago sube
  const near = q => Math.hypot(q.x - p.x, q.y - p.y) < WET_R;
  for (const e of [...w.query('OnFire', 'Position')]) if (near(w.get(e, 'Position'))) { w.remove(e, 'OnFire'); res.saved++; const H = w.get(e, 'Health'); if (H) H.aflame = 0; }
  for (const c of grid.critters ?? []) if (!c.gone && c.aflame > tick && near(c)) { c.aflame = 0; res.saved++; }
}
