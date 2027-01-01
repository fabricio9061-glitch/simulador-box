// El grupo de suricatas se muda entero. Una familia de verdad no tiene una sola madriguera: va cambiando, más seguido cuando la comida afloja,
// y pesa sobre todo cómo le va a la hembra que manda (Strandburg-Peshkin, Clutton-Brock y Manser 2020, Behavioral Ecology).
// Acá lo decide ella (ai/moving.js), sintiendo su hambre y la de los suyos. Los demás eligen: el sociable y el que tiene hambre la siguen; el que
// está bien comido o cuidando crías se puede quedar, y si después le falta comida se irá por su cuenta.
// Donde vuelven a comer bien se quedan: en una madriguera vacía, si hay una cerca, o empezando otra entre todos.
import { hourOf } from '../core/calendar.js?v=873';
import { TICKS_PER_DAY } from '../core/time.js';
import { leads, gang } from '../ai/meerkats.js';
import { kin } from '../ai/herd.js';
import { mindOf, dangerAt } from '../ai/mind.js';
import { tallyMove } from '../ai/moving.js';
import { findPath } from '../ai/pathfinding.js';
import { rate } from './habitat.js';
import { B } from './biomes.js';
import { lifeStage } from '../entities/spawn.js';
import { burrowById, residents, hideable, homeFits, foundWarren } from './warren.js';

const FAR = 24, NEAR = 14;
export const inClan = (w, e) => w.get(e, 'Species')?.id === 'meerkat';
const brain = (w, e) => w.get(e, 'Brain');
const apart = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };

// La que manda siente también el hambre de los suyos: la oye en los pedidos y la ve en lo que tardan en encontrar algo.
export function clanFood(w, e, food) {
  if (!inClan(w, e) || !leads(w, e)) return food;
  const g = gang(w, e); if (!g.length) return food;
  return Math.min(food, 0.5 * food + 0.5 * g.reduce((s, o) => s + (w.get(o, 'Needs')?.hunger ?? 1), 0) / g.length);
}
// Las madrigueras donde ya viven otras suricatas y queda lugar.
const lived = (w, grid, not, tick) => (grid.burrows ?? []).filter(o => { if (o.sp !== 'meerkat' || o.id === not) return false; const n = residents(w, o.id, tick).home.length; return n > 0 && n < 14; });
// Adónde: un lugar de los que le gustan a su especie, a un buen rato de camino, al que se pueda llegar a pie. Tira para donde recuerda haber comido.
const LIKE = { home: 1, ok: 0.6, far: 0.15, bad: -3 };                     // si no hay sabana ni desierto cerca, se va igual a otro bioma; a la nieve no
function pickGoal(w, grid, rng, e, tick) {
  const b = brain(w, e), p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y), old = burrowById(grid, b.warren) ?? p, L = [];
  for (let k = 0; k < 90; k++) {
    const a = rng() * 6.283, r = FAR + 4 + rng() * 22, X = Math.round(old.x + Math.cos(a) * r), Y = Math.round(old.y + Math.sin(a) * r);
    if (!grid.inside(X, Y) || !homeFits(grid, X, Y)) continue;
    let near = 0; for (let dy = -9; dy <= 9; dy += 3) for (let dx = -9; dx <= 9; dx += 3) if (grid.inside(X + dx, Y + dy)) { const t = grid.map.bio[(Y + dy) * grid.w + X + dx]; if (t !== B.beach && grid.passable(X + dx, Y + dy)) near += LIKE[rate('meerkat', t, b.likes)]; }
    const known = (b.mem?.food ?? []).some(m => Math.hypot(m.x - X, m.y - Y) < 12);
    L.push([near / 49 + (known ? 0.4 : 0) + 0.25 * rng() - dangerAt(b, X, Y) * 0.5 - Math.hypot(X - x, Y - y) * 0.006, X, Y]);
  }
  const alone = !gang(w, e).length;                                      // la que se quedó sola busca compañía antes que nada
  for (const o of lived(w, grid, b.warren, tick)) { const d = Math.hypot(o.x - x, o.y - y); if (d < 60 && (alone || Math.hypot(o.x - old.x, o.y - old.y) > 14)) L.push([(alone ? 2 : 0.9) - d * 0.012, o.x, o.y]); }
  L.sort((u, v) => v[0] - u[0]);
  for (const [s, X, Y] of L.slice(0, 14)) if (s > -0.2 && findPath(grid, x, y, X, Y, { maxNodes: 6000 })) return [X, Y];
  return null;
}
// El tramo que sigue hacia ese lugar, o null si no tiene uno elegido (o se cerró el camino).
export function towardGoal(w, grid, b, x, y) {
  const g = b.mv?.goal; if (!g || Math.hypot(g[0] - x, g[1] - y) < 3) return null;
  const path = findPath(grid, x, y, g[0], g[1], { maxNodes: 6000 }); if (!path?.length) { b.mv.goal = null; return null; }
  const t = path[Math.min(path.length - 1, 11)]; return Array.isArray(t) ? [t[0], t[1]] : [t.x, t.y];
}
export const arrivedClan = (b, p) => !!b.mv?.goal && Math.hypot(b.mv.goal[0] - p.x, b.mv.goal[1] - p.y) < 4;
// Un viaje largo se empieza de mañana: hay que llegar antes de que oscurezca. La que ya no da más sale aunque sea de tarde.
export const goodHour = (w, e, tick) => { const h = hourOf(tick); return !inClan(w, e) || (h > 7.4 && h < ((w.get(e, 'Needs')?.hunger ?? 1) < 0.2 ? 16 : 13.5)); };
// Se puso en marcha: cada uno decide si va con ella.
export function callClan(w, grid, rng, e, tick) {
  if (!inClan(w, e)) return;
  const goal = pickGoal(w, grid, rng, e, tick); if (goal) { const p = w.get(e, 'Position'), m = brain(w, e).mv; m.goal = goal; m.a = Math.round(Math.atan2(goal[1] - p.y, goal[0] - p.x) * 100) / 100; }
  if (!leads(w, e)) return;
  for (const o of gang(w, e)) {
    const b = brain(w, o); if (b.kit || b.mv || lifeStage(w, o) === 'young' || apart(w, e, o) > 30) continue;   // la cría va con su madre
    const go = b.job?.type !== 'Babysit' && 0.3 + 0.5 * mindOf(w, o).social + 0.8 * (1 - (w.get(o, 'Needs')?.hunger ?? 1)) > 0.65;
    if (!go) { tallyMove(grid, 'suricataSeQueda'); continue; }
    b.mv = { ...b.mv, ...brain(w, e).mv, with: e }; b.lean = 0; b.settled2 = null; tallyMove(grid, 'suricataVaConElGrupo');
  }
}
// El macho grande que en su grupo no tiene con quién criar (son todas su madre, sus hermanas o sus hijas) sale a recorrer otros grupos, de mañana
// y bien comido; la hembra que quedó sin ningún macho ajeno, también, pero le cuesta más. Así hacen los de verdad: los machos dejan su grupo por
// su cuenta para buscar pareja en otro (Kalahari Meerkat Project). Devuelve true si salió.
export function rove(w, grid, rng, e, tick) {
  const b = brain(w, e), sx = w.get(e, 'Sex')?.sex, h = hourOf(tick);
  if (!inClan(w, e) || b.mv || lifeStage(w, e) !== 'adult' || h < 7.4 || h > 12 || (w.get(e, 'Needs')?.hunger ?? 1) < 0.5 || tick - (b.roveAt ?? -1e9) < TICKS_PER_DAY || rng() > (sx === 'M' ? 0.12 : 0.04)) return false;
  const match = o => o !== e && inClan(w, o) && w.get(o, 'Sex')?.sex !== sx && lifeStage(w, o) === 'adult' && !kin(w, e, o);
  b.roveAt = tick;
  if (gang(w, e).some(match)) return false;                              // en casa ya tiene con quién
  const p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y);
  const L = lived(w, grid, b.warren, tick).filter(o => residents(w, o.id, tick).home.some(match)).sort((u, v) => Math.hypot(u.x - x, u.y - y) - Math.hypot(v.x - x, v.y - y));
  for (const o of L) if (findPath(grid, x, y, o.x, o.y, { maxNodes: 9000 })) {
    b.mv = { a: Math.round(Math.atan2(o.y - p.y, o.x - p.x) * 100) / 100, at: tick, x: Math.round(p.x), y: Math.round(p.y), goal: [o.x, o.y], rove: 1 };
    b.lean = 0; b.settled2 = null; tallyMove(grid, 'suricataBuscaPareja'); return true;
  }
  return false;
}
// La que sigue: a quién, o null si anda sola o la que guiaba murió.
export function guideOf(w, b) {
  const g = b.mv?.with; if (g == null) return null;
  if (w.has(g, 'Brain') && w.has(g, 'Health')) return g;
  b.mv.with = null; return null;
}
// Un paso del que sigue a otra: true mientras lo maneje esto. Cuando ella se queda, él también, y viven juntos.
export function followClan(w, grid, e, tick) {
  const b = brain(w, e), g = guideOf(w, b); if (g == null) return false;
  if (brain(w, g).mv) return true;
  const p = w.get(e, 'Position'), den = brain(w, g).warren;
  b.mv = null; b.lean = 0; b.settled2 = tick; b.home = [Math.floor(p.x), Math.floor(p.y)];
  if (den != null) { b.warren = den; const o = burrowById(grid, den); if (o) b.home = [o.x, o.y]; }
  return true;
}
// Una madriguera hecha y sin nadie: de otras suricatas, de un cerdo hormiguero, de conejos.
function emptyDen(w, grid, p, not, tick) {
  let best = null, bd = NEAR;
  for (const o of grid.burrows ?? []) {
    if (o.id === not || !['meerkat', 'aardvark', 'rabbit'].includes(o.sp) || !hideable(o) || (o.raid?.until ?? 0) > tick) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y); if (d >= bd) continue;
    const R = residents(w, o.id, tick); if (!R.home.length && !R.inside.length) { bd = d; best = o; }
  }
  return best;
}
// Encontró un lugar donde se come bien y está lejos de la casa vieja: elige dónde van a vivir. Devuelve true si se ocupó.
export function settleClan(w, grid, rng, e, tick, d) {
  if (!inClan(w, e)) return false;
  const b = brain(w, e), p = w.get(e, 'Position'), was = burrowById(grid, b.warren);
  const pals = lived(w, grid, was?.id, tick).filter(o => Math.hypot(o.x - p.x, o.y - p.y) < 18).sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y))[0];
  if (pals) { b.warren = pals.id; b.home = [pals.x, pals.y]; tallyMove(grid, 'suricataSeSuma'); return true; }   // acá ya hay otras: vive con ellas
  if (was && (d <= FAR || Math.hypot(was.x - p.x, was.y - p.y) <= FAR)) return true;        // quedaron cerca: siguen en la suya
  let den = emptyDen(w, grid, p, was?.id, tick);
  if (den) { Object.assign(den, { was: den.was ?? den.sp, sp: 'meerkat', camp: false }); tallyMove(grid, 'suricataReusaMadriguera'); }
  for (let k = 0; k < 40 && !den; k++) {
    const t = grid.nearbyTile(rng, Math.floor(p.x), Math.floor(p.y), 3 + (k >> 3));
    if (t && homeFits(grid, t[0], t[1])) { den = foundWarren(grid, 'meerkat', t[0], t[1], tick); den.prog = 0.02; }   // apenas el raspón: la cavan entre todos
  }
  if (!den) return false;
  den.owner = e; den.used = tick; (den.log ??= []).unshift({ t: tick, txt: 'un grupo de suricatas se mudó acá porque donde vivía ya no había qué comer' });
  for (const o of gang(w, e)) if (lifeStage(w, o) === 'young' && !brain(w, o).kit && apart(w, e, o) < NEAR) brain(w, o).warren = den.id;   // las crías que vinieron
  b.warren = den.id; b.home = [den.x, den.y]; tallyMove(grid, 'suricataGrupoSeInstala');
  return true;
}
