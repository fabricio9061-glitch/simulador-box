// El terremoto (pestaña Divinidad). Vive en grid.quakes unos segundos y no se guarda; lo que queda son las grietas (grid.cracks, sí).
// Mientras tiembla: los que están cerca se despiertan y corren (grid.boom, tornado.js), se caen algunos árboles y se vienen abajo casas.
// Como en la realidad, lo que más aguanta es la madera, que se dobla: caen antes las casas de piedra y los muros. A quien agarra adentro
// lo lastima el techo. A las minas de carbón se les pueden caer los puntales (mine-fall.js). El castillo y el almacén quedan en pie. Se desmoronan bocas de madriguera y se raja el hielo.
// Las grietas nacen cerca del centro, no pasan por agua, roca, campos ni construcciones, y se tapan solas en unos días (render/diggings.js).
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { tear } from './torn.js';
import { BUILD, placePlan } from './build.js';
import { cutTree, isCactus } from './trees.js';
import { structures } from './fire.js';
import { stub } from './ruins.js?v=913';
import { remember } from '../ai/mind.js';
import { die, scared } from './critter-mind.js';
import { onRock, onCave } from './ground.js';
import { tileAt, wetAt } from './anywhere.js';
import { mineFall } from './mine-fall.js';
import { blastIce } from './ice-break.js?v=913';
import { topple } from './bombs.js?v=913';

export const QUAKE_R = 15, SHAKE = 130;                                   // hasta dónde se siente fuerte, y cuánto dura (ticks)
const KEEP = new Set(['storage', 'stash', 'camp', 'well', 'plaza', 'shrine', 'memorial', 'pile', 'dock', 'ruin']);
const S = { the: 'El terremoto', r: QUAKE_R, hole: 0 }, ICE = { r: 2.6, hole: 0.8 };
const MAX_CRACKS = 24, CRACK_DAYS = 9;

// Con cuánta fuerza sacude ahora (0 a 1): sube de golpe y se va apagando.
export const strength = (q, tick) => Math.max(0, Math.min(1, (tick - q.born) / 12)) * Math.max(0, Math.min(1, (q.until - tick) / 70));

export function startQuake(w, grid, x, y, tick, rng = Math.random) {
  const q = { x, y, born: tick, until: tick + SHAKE, seed: Math.floor(rng() * 9999), t: null, fell: 0, homeless: 0, hurt: 0 };
  (grid.quakes ??= []).push(q);
  grid.boom = { x, y, until: q.until, r: QUAKE_R, k: 'terremoto' };
  const far = p => Math.hypot(p.x - x, p.y - y) > QUAKE_R;
  for (const e of w.query('Brain', 'Position')) {
    const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (far(p) || b.inDen) continue;
    b.asleep = false; b.nextThink = tick; remember(b, 'danger', x, y, tick, 0.4);
  }
  for (const c of grid.critters ?? []) if (!c.gone && !c.away && c.mi && !far(c) && !wetAt(grid, tileAt(grid, c.x, c.y)) && c.s !== 'hib' && c.s !== 'hole' && c.s !== 'under' && (c.z ?? 0) < 1.5) scared(c, x, y, tick, null, 0.5);
  split(grid, q, tick);
  return q;
}
// Un paso. Devuelve { news, destroyed } si algo se vino abajo.
export function quakeTick(w, grid, rng, tick) {
  if (grid.cracks?.length && tick % 200 === 0) grid.cracks = grid.cracks.filter(c => crackAge(c, tick) < 1);
  const list = grid.quakes;
  if (!list?.length) return null;
  const res = { news: [], destroyed: false };
  for (const q of list) {
    if (tick % 10 === 0 && tick < q.until) rattle(w, grid, rng, tick, q, strength(q, tick), res);
    if (tick >= q.until) {
      const n = q.fell, t = [];
      if (n) t.push(n === 1 ? 'cayó un edificio' : `cayeron ${n} edificios`);
      if (q.homeless) t.push(q.homeless === 1 ? 'una persona quedó sin techo' : `${q.homeless} personas quedaron sin techo`);
      if (t.length) res.news.push(`El terremoto pasó: ${t.join(' y ')}`);
    }
  }
  if (list.some(q => tick >= q.until)) grid.quakes = list.filter(q => tick < q.until);
  return res.news.length || res.destroyed ? res : null;
}

function rattle(w, grid, rng, tick, q, f, res) {
  if (f <= 0) return;
  const near = (x, y) => Math.max(0, 1 - Math.hypot(x - q.x, y - q.y) / QUAKE_R) * f, W = grid.w, seen = new Set();
  // las casas
  for (const [, s] of structures(w, grid)) {
    if (seen.has(s.e) || !w.has(s.e, 'Structure')) continue; seen.add(s.e);
    const k = near(s.ax + 0.5, s.ay); if (!k) continue;
    if (rng() < k * 0.8) burst(s.ax + rng(), s.ay - rng(), 'dust');
    if (s.st.hall || KEEP.has(s.st.kind) || rng() > k * (s.stone ? 0.14 : 0.075)) continue;
    const { st } = s, owners = st.owners ?? [], under = [];
    for (const e of w.query('Person', 'Brain', 'Position', 'Health')) {   // los de adentro, y el que pasaba pegado a la pared
      const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
      if (b.inside ? owners.includes(e) || b.job?.tav === s.e : Math.hypot(p.x - s.ax - 0.5, p.y - s.ay) < 1.3) under.push([e, b.inside ? 0.5 : 0.25]);
    }
    q.homeless += owners.length; q.fell++;
    topple(w, grid, s, S, false, res, 'wind');
    for (const [e, k2] of under) crush(w, e, k2 * (0.5 + rng()), q, tick);
  }
  // los muros de piedra, árboles y lo demás: unas cuantas casillas al azar en cada sacudón
  for (let n = 0; n < 60; n++) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * QUAKE_R, tx = Math.floor(q.x + Math.cos(a) * d), ty = Math.floor(q.y + Math.sin(a) * d);
    if (!grid.inside(tx, ty)) continue;
    const i = ty * W + tx, k = near(tx + 0.5, ty + 0.5); if (!k) continue;
    if (grid.built[i] === BUILD.WALL && rng() < k * 0.3) {
      grid.built[i] = BUILD.NONE; grid.buildVersion++; burst(tx + 0.5, ty + 0.3, 'stone'); stub(grid, i, BUILD.WALL, 'wind', tick);
      if (!(grid.terr?.[i] < 0)) placePlan(grid, tx, ty, BUILD.WALL, Math.max(0, grid.terr?.[i] ?? 0));
    } else if (grid.tree[i]) { if (rng() < k * 0.13) fellTree(w, grid, i, tick, q); else if (rng() < 0.3) burst(tx + 0.5, ty - 0.4, 'leaf'); }
    else if ((grid.bush?.[i] || grid.herb?.[i]) && rng() < 0.3 && tear(grid, i, k * 4, [0, 0], tick, rng, 'quake')) burst(tx + 0.5, ty + 0.3, 'leaf');   // la planta baja casi siempre aguanta: se mueve con el suelo
    else if (n < 8 && !wetAt(grid, i)) burst(tx + 0.5, ty + 0.5, onRock(grid, tx, ty) ? 'stone' : 'dust');
    else if (n < 6) burst(tx + 0.5, ty + 0.5, 'splash');
  }
  if (tick - q.born < 25) for (const o of grid.burrows ?? []) if (near(o.x + 0.5, o.y + 0.5) > 0.45 && rng() < 0.35) o.dmg = Math.max(o.dmg ?? 0, 0.6);   // la boca se desmorona y hay que arreglarla
  if (tick - q.born >= 20 && tick - q.born < 30) for (const m of [...grid.coalMines ?? []]) {   // las minas: en el sacudón fuerte pueden ceder los puntales
    const k = near(m.x + 0.5, m.y + 0.5), said = rng() < k * 0.9 ? mineFall(w, grid, m, 0.3 + k * 0.6, tick, S.the, { hurt: k * 0.5, onHurt: () => q.hurt++ }) : null;
    if (said) res.news.push(said);
  }
  if (tick % 30 === 0) { const a = rng() * 6.283, d = Math.sqrt(rng()) * QUAKE_R * 0.8, X = q.x + Math.cos(a) * d, Y = q.y + Math.sin(a) * d, i = tileAt(grid, X, Y); if (i >= 0 && wetAt(grid, i)) blastIce(grid, rng, tick, X, Y, ICE); }
}
function crush(w, e, k, q, tick) {
  const H = w.get(e, 'Health'); if (!H) return;
  H.hp -= H.max * k; H.cause = 'terremoto'; q.hurt++;
  const b = w.get(e, 'Brain'); if (b) { b.asleep = false; b.nextThink = tick; }
}
// Un árbol que cae: el que estaba justo ahí recibe el golpe.
function fellTree(w, grid, i, tick, q) {
  const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
  const soft = isCactus(grid, i); cutTree(grid, i, tick); burst(x, y - 0.4, 'leaf'); burst(x, y, soft ? 'leaf' : 'wood');
  for (const e of w.query('Health', 'Position', 'Mover')) { const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (!b?.inDen && !b?.inside && Math.hypot(p.x - x, p.y - y) < 0.7) crush(w, e, 0.3, q, tick); }
  for (const c of grid.critters ?? []) if (!c.gone && !c.away && !c.aloft && c.mi && (c.z ?? 0) < 0.5 && c.s !== 'hib' && c.s !== 'hole' && c.s !== 'under' && Math.hypot(c.x - x, c.y - y) < 0.6) { c.vh = Math.max(0, (c.vh ?? 1) - 0.3); if (c.vh <= 0) die(c, 'terremoto'); }
}

// ---- las grietas ----
// { pts: [[x, y], ...], at, seed }: una línea quebrada en casillas.
export const crackAge = (c, tick) => (tick - c.at) / (CRACK_DAYS * TICKS_PER_DAY);
// ¿Puede rajarse el suelo acá? La misma cuenta sirve para dejar de verla si después construyen encima.
export const canCrack = (grid, i) => i >= 0 && !wetAt(grid, i) && !grid.blocked[i] && !grid.built[i] && !grid.farm[i] && !grid.road?.[i] && !grid.ore?.[i] && !grid.bush?.[i] && !grid.tree[i] && !grid.craterAt?.[i] && !(grid.lava?.[i] > 0.02) && !grid.cone?.[i] && !onRock(grid, i % grid.w, (i / grid.w) | 0) && !onCave(grid, i % grid.w, (i / grid.w) | 0);
function split(grid, q, tick) {
  const list = grid.cracks ??= [], h = (a, b) => hash(a, b, q.seed), turn = h(1, 1) * 6.283;
  const run = (x, y, a, n, id) => {
    const pts = [];
    for (let k = 0; k <= n; k++) {
      if (!canCrack(grid, tileAt(grid, x, y))) break;
      pts.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
      a += (h(id * 31 + k, 2) - 0.5) * 1.1; const L = 0.8 + h(id * 31 + k, 3) * 0.7;
      const nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L * 0.8;
      if (!canCrack(grid, tileAt(grid, (x + nx) / 2, (y + ny) / 2))) break;
      x = nx; y = ny;
    }
    if (pts.length > 2) list.push({ pts, at: tick, seed: (q.seed + id * 17) % 9999 });
    return pts;
  };
  const had = list.length;
  for (let j = 0; j < 24 && list.length - had < 8; j++) {                  // en un pueblo casi no hay suelo libre: prueba en más lugares
    const a = turn + j * 0.9 + h(j, 4) * 0.6, d = j ? 1.5 + h(j, 5) * (j < 8 ? 6 : 10) : 0, main = run(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * 0.8, a + (h(j, 6) - 0.5), j ? 4 + Math.floor(h(j, 7) * 5) : 9, j + 1);
    if (main.length > 4) { const m = main[2]; run(m[0], m[1], a + (h(j, 8) < 0.5 ? -1 : 1), 3, j + 41); }   // una rama
  }
  while (list.length > MAX_CRACKS) list.shift();
}
