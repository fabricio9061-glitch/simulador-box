// Pulpos: viven solos en el fondo de la costa, cada uno en la cueva que se cava. Cómo son los de verdad (el pulpo común), y qué se tomó de ahí:
// · La cueva es un hueco que cava en la arena. Tapa la entrada con piedras que va a buscar de a una, y al lado de la puerta se le juntan los
//   caparazones y las valvas de lo que comió. Algunos la usan mucho tiempo y otros se mudan a los pocos días.
// · Es más de noche: sale al caer el sol y vuelve al amanecer. Anda por el fondo de a tramos, gateando y parándose a cada rato, y mete los
//   brazos en los huecos para ver qué hay. Cuando tiene apuro nada para atrás, a chorro, con los brazos juntos.
// · Come sobre todo cangrejos y también almejas. Al cangrejo le cae encima, y si está en la playa salta del agua para agarrarlo. La almeja la
//   abre tironeando con las ventosas y, si no puede, le hace un agujerito y le mete veneno. Casi siempre se lleva la comida a la cueva.
// · Si no hay cangrejos ni almejas, come peces: se arrima despacio, del color del fondo, y le cae encima con los brazos abiertos como un paraguas.
// · Es de los que comen lo que hay: el que se queda sin cangrejos ni almejas cerca pesca más, y si le va mal en un lugar prueba en otro.
// · No tiene con qué defenderse: cambia de color y se queda duro, igual al fondo. Si no alcanza, larga una nube de tinta y sale a chorro.
// · Dos que se cruzan se miden con los brazos, y el que pierde se va. La hembra con hambre a veces se come al macho.
// · El macho la toca con un brazo estirado, sin arrimarse. Ella cuelga los huevos del techo de su cueva, los limpia y les tira agua limpia, no
//   come más y se muere poco después de que nacen. Las crías viajan con la corriente y casi todas se pierden.
// · Aguanta un rato fuera del agua: camina con los brazos hasta el mar. Vive uno o dos años.
import { whoK } from '../ai/who-scares.js?v=921';
import { onesOf } from './kinds.js';
import { being, plain } from './being.js';
import { hatchTiny, cloud } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=921';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { scared, attacked, notices, fleeScale, mindOfC, die, dozing } from './critter-mind.js';
import { accepts, farFor, grew, ownHours } from '../ai/own-hours.js?v=921';
import { decide } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { bond, contest } from '../ai/relations.js';
import { NAP } from '../ai/sleep.js';
import { ate, taste, mealFrac, idOf } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { restless, setOff, settle, tallyMove } from '../ai/moving.js';
import { parSnap } from './pond-life.js';
import { coast } from './steer.js';
import { seaAt, seaBy, goTo, menaces, coldShore } from './cold-shore.js';
import { seaBed, weedAt, seaPath } from './sea-bed.js';
import { swimTo, clear, placeNear } from './sea-swim.js';
import { crabOut } from './shore-life.js';
import { startFew } from './start-count.js';
import { hatchable, count as badCount } from './egg-fate.js';

const DAY = TICKS_PER_DAY, GROWN = 0.45 * YEAR, ADULT = 0.55 * YEAR, BROOD = YEAR / 7, DRIFT = YEAR / 12, SETTLES = 0.3;
const CRAWL = 0.013, CREEP = 0.008, SWIM = 0.03, JET = 0.085, SHORE = 0.0075;
export const LEAP = 11, REACH = 1.7;                                      // cuánto dura el salto y hasta dónde llega (casillas)
const MERO = 9, INK = 90;                                                 // INK: lo que dura la nube
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const icy = (grid, x, y) => { const C = coldShore(grid), i = tileOf(grid, x, y); return C.far?.[i] <= 9 || C.chill?.[i] <= 9; };
const wet = grid => (x, y) => seaAt(grid, x, y);
export const octoActive = (o, env) => ownHours(o, env, 18.5, 6.5);      // sus horas de andar
export const newOctopus = (sex, x, y, rng, extra = {}) => (being({ k: 'octopus', x, y, z: 0, s: 'still', t: Math.floor(rng() * 120), face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, sz: 1, ink: 1, ...extra }));
const warm = grid => { const b = seaBed(grid); return b ? (b.warmFor === grid._cold && b.warm) || (b.warmFor = grid._cold, b.warm = b.tiles.filter(i => b.far[i] <= 3 && !icy(grid, i % grid.w, (i / grid.w) | 0))) : []; };
export const octoRoom = grid => { const n = warm(grid).length; return n < 25 ? 0 : Math.max(4, Math.min(12, Math.round(n / 45))); };
const others = (grid, o) => onesOf(grid, 'octopus').filter(c => c !== o && c.k === 'octopus' && !c.gone);

// ---- la cueva ----
// { id, x, y, dig (0 a 1: cuánto cavó), st (piedras en la puerta), want (cuántas le gustan a quien la hizo), mid (restos de lo que comió: [qué, x, y]), eggs, at (cuándo puso), par }
export const densOf = grid => grid.critterState?.octoDens ?? [];
export const denOf = (grid, o) => (o.den != null ? densOf(grid).find(d => d.id === o.den) ?? null : null);
export const ownerOfDen = (grid, d) => onesOf(grid, 'octopus').find(c => c.k === 'octopus' && c.den === d.id && !c.gone) ?? null;
export const inDen = c => c.s === 'den' || c.s === 'brood';
// Adentro de la cueva está quieto en el medio del hueco: el envión con el que llegó a chorro no lo saca por el otro lado.
const tuck = (o, d) => { o.x = d.x; o.y = d.y; o.sv = 0; };
const fits = (grid, x, y) => { const b = seaBed(grid), i = tileOf(grid, x, y); return !!b && i >= 0 && b.far[i] >= 1 && b.far[i] <= 3 && seaAt(grid, x - 0.4, y) && seaAt(grid, x + 0.4, y) && seaAt(grid, x, y - 0.4) && seaAt(grid, x, y + 0.4) && !icy(grid, x, y); };
const clearOfAll = (grid, x, y, self) => densOf(grid).every(d => d === self || Math.hypot(d.x - x, d.y - y) > 3.5) && !grid.critters.some(c => (c.k === 'coral' || c.k === 'urchin') && !c.gone && Math.abs(c.x - x) < 0.8 && Math.abs(c.y - y) < 0.8);
function pickDen(grid, rng, o, r = 10) {
  const free = densOf(grid).filter(d => !ownerOfDen(grid, d) && !(d.eggs > 0) && Math.hypot(d.x - o.x, d.y - o.y) < r).sort((a, b) => gap(a, o) - gap(b, o))[0];
  if (free && rng() < 0.7) return free;                                    // una que quedó vacía: la arregla y listo
  const food = onesOf(grid, 'clam').filter(c => c.k === 'clam' && !c.gone && Math.abs(c.x - o.x) < r + 6 && Math.abs(c.y - o.y) < r + 6);
  const p = placeNear(grid, rng, o, r, (i, x, y, b) => (fits(grid, x, y) && clearOfAll(grid, x, y) ? (b.far[i] === 2 ? 1 : 0) + (weedAt(grid, x, y) ? -1 : 0) + Math.min(2, food.filter(c => Math.hypot(c.x - x, c.y - y) < 6).length * 0.4) : -99));
  if (!p || !fits(grid, p[0], p[1]) || !clearOfAll(grid, p[0], p[1])) return null;
  const cs = grid.critterState, m = mindOfC(o), d = { id: cs.octoDenId = (cs.octoDenId ?? 0) + 1, x: p[0], y: p[1], dig: 0, st: 0, want: 4 + Math.round(m.nervous * 4 + (1 - m.active) * 3), mid: [], eggs: 0 };
  (cs.octoDens ??= []).push(d); return d;
}
export function wreckOctoDens(grid, x, y, r) { const cs = grid.critterState; if (!cs?.octoDens) return; cs.octoDens = cs.octoDens.filter(d => Math.hypot(d.x - x, d.y - y) > r); }

// ---- qué hay para comer ----
// Desde qué lugar del agua le salta a un cangrejo que anda por la arena mojada.
function leapSpot(grid, c) {
  let best = null, bd = REACH; const X = Math.floor(c.x), Y = Math.floor(c.y);
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = X + 0.5 + i * 0.5, y = Y + 0.5 + j * 0.5, d = Math.hypot(x - c.x, y - c.y); if (d < bd && d > 0.3 && seaAt(grid, x, y)) { bd = d; best = [x, y]; } }
  return best;
}
const FISHY = new Set([2, 6, 8]);                                         // sardina, pez loro y lenguado: los que andan cerca del fondo de la costa
const small = o => (o.sz ?? 1) < 0.55;
// Lo que se le escapó o quedó donde no llega: por un rato ni lo mira y busca otra cosa. (o.shun: quién y hasta cuándo, de a pares)
function shun(o, c, tick, t = 700) { if (c?.e == null) return; const S = (o.shun ??= []); S.push(c.e, tick + t); if (S.length > 12) S.splice(0, 2); }
const shunned = (o, c, tick) => { const S = o.shun; if (S) for (let i = 0; i < S.length; i += 2) if (S[i] === c.e && tick < S[i + 1]) return true; return false; };
function findPrey(grid, o, r) {
  const busy = new Set(others(grid, o).map(c => c.prey).filter(Boolean)), seen = [], fish = [], sz = o.sz ?? 1, vf = o.vf ?? 1, tick = tick0(grid);
  for (const c of grid.critters) {
    if (c === o || c.gone || c.aloft || Math.abs(c.x - o.x) > r || Math.abs(c.y - o.y) > r || busy.has(c) || shunned(o, c, tick)) continue;
    if (c.k === 'clam') { if ((c.deep ?? 0) > 0.8 || (c.sz ?? 1) < 0.35 || (c.sz ?? 1) > sz + 0.45 || !seaAt(grid, c.x, c.y)) continue; seen.push([taste(o, 'clam') * (0.5 + 0.5 * (c.sz ?? 1)), gap(c, o), c, [c.x, c.y]]); }
    else if (c.k === 'crab') { if (small(o) || !crabOut(c) || c.s === 'home' || gap(c, o) > 7) continue; const p = leapSpot(grid, c); if (p) seen.push([taste(o, 'crab') * 1.2 * (0.5 + huntSkill(o, 'crab', 0.5)), Math.hypot(p[0] - o.x, p[1] - o.y), c, p]); }
    else if (c.k === 'pfish') { if (!FISHY.has(c.sp) || (c.sz ?? 1) > sz || vf > 0.85 || c.hide > 0 || gap(c, o) > 7 || !seaAt(grid, c.x, c.y)) continue; const id = idOf(c); fish.push([taste(o, id) * (0.5 + huntSkill(o, id, 0.4)), gap(c, o), c, [c.x, c.y]]); }
    else if (c.k === 'octopus' && (o.vf ?? 1) < 0.3 && (c.sz ?? 1) < sz * 0.5 && !inDen(c) && gap(c, o) < 4 && !c.cam) seen.push([0.5, gap(c, o), c, [c.x, c.y]]);
  }
  // El pez es lo más difícil de agarrar: con cangrejos o almejas a mano, solo el que pasa al lado y si tiene hambre. Si no hay, sale a pescar.
  const lack = !seen.length; for (const f of fish) if (lack || (vf < 0.6 && f[1] < 4)) seen.push([f[0] * (lack ? 1.1 : 0.6 + 0.4 * Math.max(0, 0.5 - vf)), ...f.slice(1)]);
  seen.sort((a, b) => (1.5 + a[1]) / a[0] - (1.5 + b[1]) / b[0]);
  for (const [, d, c, p] of seen.slice(0, 5)) { if (clear(grid, o.x, o.y, p[0], p[1]) || (seaPath(grid, o.x, o.y, p[0], p[1], 2000)?.length ?? 99) < Math.max(5, d * 1.8)) return c; }
  return null;
}
function hunt(o, c) { o.s = 'stalk'; o.prey = c; o.t = 1500; o.jet = false; o.wayTo = null; }
function go(o, x, y, then, t = 1500) { o.s = 'go'; o.tx = x; o.ty = y; o.then = then; o.t = t; o.wayTo = null; o.jet = Math.hypot(x - o.x, y - o.y) > 5; return true; }
const still = (o, t) => { o.s = 'still'; o.t = t; o.then = null; o.prey = null; o.with = null; o.jet = false; };
const home = (grid, o, d) => { if (gap(o, d) < 0.25) { o.s = 'den'; tuck(o, d); o.t = 200; } else go(o, d.x, d.y, 'den'); };

// Cada hembra madura a su tiempo, unas a la mitad del año y otras casi al año: si no, ponían todas juntas y todas juntas se morían.
const ripeAge = f => (0.5 + 0.45 * ((f.ph ?? 0) / 6)) * YEAR;
const ready = (f, tick) => f.sex === 'F' && !f.young && !f.due && !f.spent && f.s !== 'brood' && tick - (f.born ?? 0) > ripeAge(f) && (f.vf ?? 0) > 0.4 && !breedBlockC(f);
function think(w, grid, rng, o, tick, env) {
  const on = octoActive(o, env), vf = o.vf ?? 1, d = denOf(grid, o), m = mindOfC(o);
  if (o.meal) { bring(grid, o); return; }                                  // lo asustaron con la comida encima: no la soltó
  if (o.spent && d) { home(grid, o, d); o.t = 400; return; }                // ya nacieron: no come más y se queda ahí
  if (o.den != null && !d) o.den = null;                                   // se la llevó una bomba, o quedó en seco
  if (o.mv && !d && vf > 0.55) { settle(o, tick); count(grid, 'pulpoSeInstala'); }
  if (!d && !o.mv && vf > 0.3) { const n = pickDen(grid, rng, o, o.noDen ? 22 : 10); if (n) { o.den = n.id; o.noDen = 0; go(o, n.x, n.y, 'den'); return; } o.noDen = 1; }
  if (o.due && tick >= o.due && d && d.dig >= 1 && !(d.eggs > 0)) { if (gap(o, d) < 0.25) lay(grid, rng, o, d, tick); else home(grid, o, d); return; }
  let bride = null;
  if (o.sex === 'M' && !o.young && tick - (o.born ?? 0) > ADULT && tick > (o.wooed ?? 0) && vf > 0.35) for (const f of others(grid, o)) if (ready(f, tick) && gap(f, o) < 14 && o.no !== f.e && (!bride || farFor(o, f, gap(f, o)) < farFor(o, bride, gap(bride, o)))) bride = f;
  if (!bride && tick > (o.wooed ?? 0)) o.no = null;
  const food = vf < 0.9 ? findPrey(grid, o, vf < 0.45 ? 11 : 7) : null, work = d ? (d.dig < 1 ? 0.75 + (o.due ? 0.5 : 0) : d.st < d.want ? 0.32 : 0) : 0;
  const can = ['Eat', 'Rest', 'Explore', ...(on && (o.vs ?? 1) > NAP ? [] : ['Sleep']), ...(work ? ['Den'] : []), ...(bride ? ['Court'] : [])];
  const want = decide(o, tick, rng, { can, night: !on, food: food ? 1 : 0, scale: { Explore: on ? 0.9 : 0.35, Eat: on ? 1.15 : 0.8 }, extra: { ...(work ? { Den: work } : {}), ...(bride ? { Court: 0.45 + m.bold * 0.3 } : {}) } });
  if (want === 'Eat') {
    if (food) { hunt(o, food); return; }
    if (o.mv) { if (march(grid, rng, o, tick)) return; }
    const back = o.ex != null && rng() < 0.5 && Math.hypot(o.ex - o.x, o.ey - o.y) < 16 ? [o.ex + (rng() - 0.5) * 2, o.ey + (rng() - 0.5) * 2] : null;
    const p = back && seaAt(grid, back[0], back[1]) ? back : placeNear(grid, rng, o, vf < 0.4 ? 14 : 8, (i, x, y, b) => (icy(grid, x, y) ? -9 : (b.sand.has(i) ? 1.5 : 0) + (weedAt(grid, x, y) ? 0.5 : 0) + Math.hypot(x - o.x, y - o.y) * 0.14));
    if (p) { go(o, p[0], p[1], 'poke'); return; }                          // no ve nada: a tantear a otro lado
  }
  if (want === 'Den') { build(grid, rng, o, d); return; }
  if (want === 'Court') { o.with = bride; o.s = 'court'; o.t = 1200; o.near = 0; o.wayTo = null; return; }
  // Lejos de la cueva y sin dar más, duerme donde está, del color del fondo; el miedoso aguanta un poco más con tal de llegar.
  if (want === 'Sleep' || want === 'Rest') { if (d && gap(o, d) < (want === 'Sleep' && (o.vs ?? 1) < 0.15 ? 3 + m.nervous * 8 : 99)) { home(grid, o, d); if (o.s === 'den') o.t = 300 + Math.floor(rng() * 500); return; } still(o, 250 + Math.floor(rng() * 300)); return; }
  if (o.mv && march(grid, rng, o, tick)) return;
  const near = d ?? o, p = placeNear(grid, rng, o, 7, (i, x, y) => (icy(grid, x, y) ? -9 : -Math.max(0, Math.hypot(near.x - x, near.y - y) - 8) * 0.4 + rng()));
  if (p) go(o, p[0], p[1], 'poke'); else if (!seekBed(grid, o)) still(o, 160);
}
// Lejos de todo fondo conocido (lo soltaron mar adentro): nada hasta la costa más cercana.
function seekBed(grid, o) {
  let at = null, bd = 1e9; for (const i of warm(grid)) { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; at = [x, y]; } }
  return !!at && bd > 1 && go(o, at[0], at[1], 'poke', 9000);
}
// Se va de acá: por la costa, para el lado que eligió, hasta donde haya qué comer.
function march(grid, rng, o, tick) {
  if (tick - o.mv.at > 4 * DAY) { settle(o, tick); return false; }
  const p = placeNear(grid, rng, o, 26, (i, x, y) => (icy(grid, x, y) ? -9 : ((x - o.mv.x) ** 2 + (y - o.mv.y) ** 2) ** 0.5 * 0.2 + (Math.cos(o.mv.a) * (x - o.x) + Math.sin(o.mv.a) * (y - o.y)) * 0.08));
  return !!p && go(o, p[0], p[1], 'poke', 3000);
}
// Cava, y después va por las piedras de a una.
function build(grid, rng, o, d) {
  if (d.dig < 1) { if (gap(o, d) < 0.3) { o.s = 'dig'; o.t = 240; } else go(o, d.x, d.y, 'dig'); return; }
  if (o.stone) { go(o, d.x, d.y, 'drop'); return; }
  const a = rng() * 6.283, r = 1.4 + rng() * 2, x = d.x + Math.cos(a) * r, y = d.y + Math.sin(a) * r;
  if (seaAt(grid, x, y) && clear(grid, o.x, o.y, x, y)) go(o, x, y, 'stone'); else still(o, 30);
}

export function octopusStep(w, grid, rng, o, tick, env) {
  if (o.s === 'leap') { leap(grid, rng, o, tick); return; }
  if (!seaAt(grid, o.x, o.y)) { ashore(grid, o, tick); return; }
  if (o.s === 'land') { o.dry = 0; o.L = grid.lakeId[tileOf(grid, o.x, o.y)]; burst(o.x, o.y, 'splash'); const d = denOf(grid, o); if (o.meal) bring(grid, o); else still(o, d ? 40 : 90); }
  if (o.L == null) o.L = grid.lakeId[tileOf(grid, o.x, o.y)];
  if (o.ink < 1) o.ink = Math.min(1, o.ink + 1 / (0.4 * DAY));             // la tinta se junta de a poco
  const T = tick + (o.e ?? 0);
  if (T % 10 === 0 && o.s !== 'flee' && alarm(w, grid, rng, o, tick, env)) return;
  if (T % 100 === 0 && o.den != null && !o.due && !o.spent && o.s !== 'brood' && restless(o, 100)) {   // hace días que acá no come: deja la cueva y se muda
    setOff(o, tick, rng); o.den = null; tallyMove(grid, 'pulpoSeMuda'); if (inDen(o)) still(o, 20);
  }
  if (inDen(o)) { const d = denOf(grid, o); if (d && gap(d, o) < 1) tuck(o, d); else still(o, 20); }   // sin cueva (se la llevó una bomba) no se queda asomado a la nada
  switch (o.s) {
    case 'go': travel(grid, rng, o, tick, env); return;
    case 'stalk': stalk(w, grid, rng, o, tick, env); return;
    case 'pull': pull(grid, rng, o, tick); return;
    case 'eat': eat(grid, rng, o, tick); return;
    case 'court': court(grid, rng, o, tick); return;
    case 'spar': spar(grid, rng, o, tick); return;
    case 'brood': brood(grid, rng, o, tick); return;
    case 'dig': {
      const d = denOf(grid, o); if (!d) { still(o, 20); return; }
      d.dig = Math.min(1, d.dig + 1 / 1100); if (d.dig >= 1) { count(grid, 'pulpoCueva'); still(o, 30); return; }
      if (--o.t <= 0) think(w, grid, rng, o, tick, env); return;
    }
    case 'flee': {
      const r = swimTo(grid, o, o.tx, o.ty, JET, 0.2); if (!r && --o.t > 0) return;
      o.jet = false; const d = denOf(grid, o); if (d && gap(d, o) < 0.5) home(grid, o, d); else { still(o, 160); o.cam = true; } return;
    }
  }
  if (o.s !== 'den') coast(o, wet(grid));                                  // still, poke
  if (o.s === 'poke' && T % 40 === 0 && (o.vf ?? 1) < 0.9) { const c = findPrey(grid, o, 3); if (c) { hunt(o, c); return; } }   // tocó algo
  if (o.s === 'den' && denOf(grid, o)?.eggs > 0 && o.sex === 'F') { o.s = 'brood'; return; }
  if (--o.t > 0) return;
  if (o.cam) { o.cam = false; if (o.menace) { o.menace = 0; count(grid, 'pulpoInvisible'); } }   // pasó de largo y no lo vio
  think(w, grid, rng, o, tick, env);
}
// Gatea de a tramos: anda un poco, se para, mira, sigue. Si queda lejos, nada a chorro.
function travel(grid, rng, o, tick, env) {
  const T = tick + (o.e ?? 0);
  if (!o.jet) { if (o.halt > 0) { o.halt--; coast(o, wet(grid)); return; } if (rng() < 0.007) { o.halt = 25 + Math.floor(rng() * 70); return; } }
  if (T % 30 === 0 && !o.meal && !o.stone) {
    if (o.then === 'poke' && (o.vf ?? 1) < 0.8) { const c = findPrey(grid, o, o.jet ? 3 : 5); if (c) { hunt(o, c); return; } }
    if (o.then !== 'den' && meet(grid, rng, o, tick)) return;
  }
  const left = Math.hypot(o.tx - o.x, o.ty - o.y); if (o.jet && left < 1.2) o.jet = false;
  const r = swimTo(grid, o, o.tx, o.ty, o.jet ? SWIM : CRAWL, o.jet ? 0.09 : 0.14); if (!r && --o.t > 0) return;
  const then = r === true ? o.then : null, d = denOf(grid, o); o.then = null; o.jet = false;
  if (then === 'den' && d) { o.s = 'den'; o.x = d.x; o.y = d.y; o.sv = 0; o.t = octoActive(o, env) ? 60 : 400 + Math.floor(rng() * 500); return; }
  if (then === 'eat' && o.meal) { if (d && gap(d, o) < 0.5) { o.x = d.x; o.y = d.y; o.sv = 0; } startMeal(o, rng); return; }
  if (then === 'dig' && d) { o.s = 'dig'; o.t = 240; return; }
  if (then === 'stone') { o.stone = 1 + Math.floor(rng() * 3); if (d) go(o, d.x, d.y, 'drop'); return; }
  if (then === 'drop' && o.stone) { o.stone = 0; if (d) { d.st++; if (d.st === d.want) count(grid, 'pulpoPiedras'); o.s = 'den'; o.x = d.x; o.y = d.y; o.t = 40; } return; }
  if (o.meal) { startMeal(o, rng); return; }                               // no pudo llegar a la cueva: come donde está
  if (then === 'poke') { o.s = 'poke'; o.t = 90 + Math.floor(rng() * 170); return; }
  still(o, 50);
}
// Se acerca despacio, del color del fondo.
function stalk(w, grid, rng, o, tick, env) {
  const c = o.prey; if (!c || c.gone || c.aloft || --o.t <= 0) { if (c && !c.gone) shun(o, c, tick); still(o, 40); return; }
  if (c.k === 'crab') {
    if (!crabOut(c) || c.s === 'home') { shun(o, c, tick); still(o, 60); return; }
    if ((tick + (o.e ?? 0)) % 10 === 0) { const p = leapSpot(grid, c); if (!p) { if ((o.miss = (o.miss ?? 0) + 1) > 12) { o.miss = 0; shun(o, c, tick); still(o, 40); } return; } o.miss = 0; [o.tx, o.ty] = p; }
    const d = gap(o, c);
    if (d < 3 && (tick + (o.e ?? 0)) % 10 === 0 && notices(w, c, { x: o.x, y: o.y, k: 'octopus', noise: 0.2 }, d, env.night) && rng() < (d < 2 ? 0.09 : 0.05)) {   // lo descubrió: corre a su cueva
      scared(c, o.x, o.y, tick, 'octopus', 0.5); c.s = 'home'; c.v = 0.06; c.prey = null; learnHunt(o, 'crab', false); ate(o, 'crab', false); shun(o, c, tick); still(o, 80); return;
    }
    if (d < REACH && d > 0.2 && Math.hypot(o.tx - o.x, o.ty - o.y) < 0.5) { o.s = 'leap'; o.lp = [o.x, o.y, c.x, c.y, 0]; o.face = c.x > o.x ? 1 : -1; o.hx = (c.x - o.x) / d; o.hy = (c.y - o.y) / d; burst(o.x, o.y, 'splash'); return; }
    if (swimTo(grid, o, o.tx, o.ty, d > 3.5 ? CRAWL * 1.6 : CREEP, 0.16) === 'lost') { shun(o, c, tick, 1800); still(o, 40); }
    return;
  }
  if (!seaAt(grid, c.x, c.y)) { still(o, 40); return; }
  const d = gap(o, c), kin = c.k === 'octopus';
  if (c.k === 'pfish') { pounce(grid, rng, o, c, d, tick); return; }
  if (kin && (inDen(c) || c.cam)) { still(o, 60); return; }
  if (d > 0.3) { if (swimTo(grid, o, c.x, c.y, kin ? (d < 1.6 ? 0.06 : CRAWL) : d > 4 ? SWIM : CRAWL * 1.3, 0.16) === 'lost') { shun(o, c, tick, 1800); still(o, 40); } return; }
  if (kin) { if (rng() < 0.45) { die(c, 'pulpo'); take(grid, o, c, tick); } else { octopusScare(grid, rng, c, o, tick); still(o, 80); } return; }
  o.s = 'pull'; o.t = 50 + Math.round((c.deep ?? 0) * 110); o.sv = 0;
}
// Al pez se le arrima despacio y, cuando lo tiene a tiro, se le tira encima. Si le erra, el pez sale disparado y no lo sigue: nada mucho más rápido.
function pounce(grid, rng, o, c, d, tick) {
  if (d > 8 || c.hide > 0) { shun(o, c, tick, 300); still(o, 40); return; }
  if (d > 0.35) { if (swimTo(grid, o, c.x, c.y, d < 0.9 ? JET : d > 2 ? CRAWL * 1.5 : CREEP * 1.4, 0.16) === 'lost') { shun(o, c, tick, 1800); still(o, 40); } return; }
  const id = idOf(c);
  if (rng() < Math.max(0.2, Math.min(0.7, huntSkill(o, id, 0.4)))) { die(c, 'pulpo'); take(grid, o, c, tick); count(grid, 'pulpoPez'); return; }
  learnHunt(o, id, false); ate(o, id, false); attacked(c, o.x, o.y, tick, 'octopus'); c.hide = 60;
  const a = Math.atan2(c.y - o.y, c.x - o.x); c.s = 'flee'; c.prey = null; c.t = 40; c.tx = c.x + Math.cos(a) * 2; c.ty = c.y + Math.sin(a) * 2; shun(o, c, tick); still(o, (o.vf ?? 1) < 0.4 ? 50 : 120);
}
function take(grid, o, c, tick) { o.meal = c.k === 'pfish' ? idOf(c) : c.k; o.mealSz = c.sz ?? 1; o.prey = null; o.ex = o.x; o.ey = o.y; learnHunt(o, c.k, true); if (seaAt(grid, o.x, o.y)) bring(grid, o); }
function bring(grid, o) { const d = denOf(grid, o); if (d && gap(d, o) < 14) { go(o, d.x, d.y, 'eat', 2600); } else { o.s = 'eat'; o.t = 0; } }
// Mete los brazos en la arena y saca la almeja.
function pull(grid, rng, o, tick) {
  const c = o.prey; if (!c || c.gone || gap(c, o) > 0.6) { still(o, 40); return; }
  if (--o.t > 0) return;
  if (rng() < 0.12 + (c.deep ?? 0) * 0.45) { c.deep = 1; ate(o, 'clam', false); learnHunt(o, 'clam', false); shun(o, c, tick); still(o, 40); return; }   // se enterró más hondo
  die(c, 'pulpo'); take(grid, o, c, tick);
}
// Salta del agua y le cae encima con los brazos abiertos.
function leap(grid, rng, o, tick) {
  const l = o.lp; if (!l) { o.z = 0; still(o, 20); return; }
  l[4]++; const u = Math.min(1, l[4] / LEAP); o.x = l[0] + (l[2] - l[0]) * u; o.y = l[1] + (l[3] - l[1]) * u; o.z = Math.sin(u * Math.PI) * 0.45;
  if (u < 1) return;
  const c = o.prey; o.z = 0; o.lp = null; o.prey = null; o.s = 'land'; o.t = 0; burst(o.x, o.y, seaAt(grid, o.x, o.y) ? 'splash' : 'dust');
  const got = c && !c.gone && !c.aloft && crabOut(c) && gap(c, o) < 0.75 && rng() < Math.max(0.35, Math.min(0.85, huntSkill(o, 'crab', 0.5) + 0.1));
  if (got) { die(c, 'pulpo'); take(grid, o, c, tick); count(grid, 'pulpoSalto'); if (grid.critterState && !grid.eth.pulpoAviso) { grid.eth.pulpoAviso = 1; grid.critterState.octoNews = 'Un pulpo saltó del agua y agarró un cangrejo en la orilla'; } o.s = 'land'; return; }
  shun(o, c, tick); learnHunt(o, 'crab', false); ate(o, 'crab', false); if (c && !c.gone && crabOut(c)) { attacked(c, o.x, o.y, tick, 'octopus'); c.s = 'home'; c.v = 0.06; c.prey = null; }
}
function startMeal(o, rng) { o.s = 'eat'; o.drill = o.meal === 'clam' && rng() < 0.2 + 0.4 * (o.mealSz ?? 1) ? 1 : 0; o.t = o.full = Math.round((o.meal === 'clam' ? (o.drill ? 420 : 260) : 300) * (0.6 + 0.4 * (o.mealSz ?? 1))); }
function eat(grid, rng, o, tick) {
  coast(o, wet(grid)); if (!o.meal) { still(o, 40); return; }
  if (!o.full) startMeal(o, rng);
  if (--o.t > 0) return;
  const k = o.meal, mf = Math.min(1, mealFrac('octopus', k, o.mealSz ?? 1) / Math.max(0.3, o.sz ?? 1)), d = denOf(grid, o);
  fed(o, mf); ate(o, k, true, mf); o.fedAt = tick; o.meal = null; o.full = 0; count(grid, k === 'crab' ? 'pulpoCangrejo' : k === 'clam' ? (o.drill ? 'pulpoAgujero' : 'pulpoAlmeja') : k === 'octopus' ? 'pulpoCanibal' : 'pulpoComePez');
  if (d && gap(d, o) < 0.5) {                                              // tira los restos al lado de la puerta
    if (k === 'crab' || k === 'clam') { const a = 0.3 + rng() * 2.5, r = 0.42 + rng() * 0.3; d.mid.push([k === 'crab' ? 1 : 0, Math.round(Math.cos(a) * r * 100) / 100, Math.round(Math.sin(a) * r * 60) / 100]); if (d.mid.length > 14) d.mid.shift(); if (d.mid.length === 8) count(grid, 'pulpoJardin'); }
    o.s = 'den'; o.t = 80; return;
  }
  still(o, 60);
}

// ---- entre ellos ----
function meet(grid, rng, o, tick) {
  if (small(o) || o.meal || tick < (o.sparAt ?? 0)) return false;
  const c = others(grid, o).find(q => gap(q, o) < 1.3 && !small(q) && !q.meal && !inDen(q) && !['flee', 'leap', 'land', 'court', 'spar'].includes(q.s) && !(ready(q, tick) && o.sex === 'M') && !(ready(o, tick) && q.sex === 'M'));
  if (!c) return false;
  for (const [a, b] of [[o, c], [c, o]]) { a.s = 'spar'; a.with = b; a.t = 130; a.prey = null; a.jet = false; a.meal = null; a.sparAt = tick + 0.5 * DAY; a.then = null; }
  return true;
}
function spar(grid, rng, o, tick) {
  const c = o.with; if (!c || c.gone || c.s !== 'spar' || c.with !== o) { still(o, 40); return; }
  const d = gap(o, c) || 1; o.hx = (c.x - o.x) / d; o.hy = (c.y - o.y) / d; if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1;
  if (d > 0.75) { const x = o.x + o.hx * CREEP, y = o.y + o.hy * CREEP; if (seaAt(grid, x, y)) { o.x = x; o.y = y; } }
  if (--o.t > 0) return;
  const [, l] = contest(o, c, tick, rng), v = l === o ? c : o; count(grid, 'pulpoPelea'); still(v, 80); l.with = null; bolt(grid, rng, l, v, false);
}
function court(grid, rng, o, tick) {
  const f = o.with; if (!f || f.gone || --o.t <= 0 || !ready(f, tick) || f.s === 'flee' || f.s === 'land') { still(o, 80); o.wooed = tick + 0.4 * DAY; return; }
  const d = gap(f, o);
  if (d > 1.15) { o.near = 0; o.jet = d > 6; swimTo(grid, o, f.x, f.y, o.jet ? SWIM : CRAWL * 1.3, 0.14); return; }   // a un brazo de distancia: más cerca es peligroso
  coast(o, wet(grid)); o.hx = (f.x - o.x) / d; o.hy = (f.y - o.y) / d; if (!inDen(f)) { f.s = 'still'; f.t = 40; f.halt = 0; }
  if ((o.near = (o.near ?? 0) + 1) < 260) return;
  if (!accepts(f, o, tick, (f.born ?? 0) + ripeAge(f))) { o.near = 0; o.no = f.e; o.wooed = tick + 0.2 * DAY; count(grid, 'pulpaNoQuiso'); bolt(grid, rng, f, o, false); still(o, 60); return; }   // no le gustó: se va y lo deja plantado
  o.near = 0; o.wooed = tick + DAY; f.due = tick + YEAR / 16; f.sireSnap = JSON.stringify(parSnap(o) ?? null); bond(f, o, tick); count(grid, 'pulpoPareja');
  if ((f.vf ?? 1) < 0.5 && (f.sz ?? 1) >= (o.sz ?? 1) && rng() < 0.35 * (1.3 - (f.vf ?? 1))) { die(o, 'pulpo'); f.prey = null; take(grid, f, o, tick); return; }   // ella tenía hambre
  still(o, 60);
}
function lay(grid, rng, o, d, tick) {
  const mom = parSnap(o), dad = o.sireSnap ? JSON.parse(o.sireSnap) : null; d.eggs = 12 + Math.floor(rng() * 7); d.at = tick; d.par = mom ? [mom, dad ?? mom] : null;
  o.due = null; o.sireSnap = null; o.s = 'brood'; o.x = d.x; o.y = d.y; o.sv = 0; count(grid, 'pulpoPone'); if (grid.critterState) grid.critterState.octoNews = 'Una pulpa puso sus huevos: los cuida en la cueva y no va a comer hasta que nazcan';
}
function brood(grid, rng, o, tick) {
  const d = denOf(grid, o); if (!d || !(d.eggs > 0)) { still(o, 30); return; }
  if (tick - d.at < BROOD) return;
  const cs = grid.critterState; (cs.octoLarvae ??= []); const live = hatchable(rng, 'octopus', d.eggs); badCount(grid, 'rot', d.eggs - live); d.eggs = live; for (let n = 0; n < d.eggs; n++) cs.octoLarvae.push({ x: d.x, y: d.y, at: tick + DRIFT * (0.8 + rng() * 0.5), par: d.par });
  cloud(grid, d.x, d.y, d.eggs, tick); d.eggs = 0; d.par = null; o.spent = tick; o.agemax = Math.min(o.agemax ?? 1e9, (o.age ?? 0) + 0.5 * DAY); o.s = 'den'; o.t = 300; count(grid, 'pulpoNacen'); cs.octoNews = 'Nacieron los pulpitos: se los llevó la corriente. La madre los cuidó sin comer y ya no le queda mucho';
}

// ---- cuando algo lo asusta ----
const hunterName = m => m.k === 'pfish' ? 'mero' : m.k;
function alarm(w, grid, rng, o, tick, env) {
  const near = []; for (const m of menaces(w, grid, tick)) { const d = gap(m, o); if (m.wet ? d < 6 : d < 2.5 && m.k !== 'fox') near.push([d, m.c ?? m, !!m.wet, m]); }
  for (const f of env.pond?.get(o.L)?.fish ?? []) if (f.sp === MERO && (f.sz ?? 1) > 0.7 && !f.gone) { const d = gap(f, o); if (d < 3) near.push([d, f, true, { ...plain(f), noise: 1 }]); }
  if ((o.sz ?? 1) < 0.5) for (const q of others(grid, o)) if ((q.sz ?? 1) > (o.sz ?? 1) * 2 && q.s === 'stalk' && q.prey === o && gap(q, o) < 1.8) near.push([gap(q, o), q, true, { x: q.x, y: q.y, noise: 0.5 }]);
  near.sort((a, b) => a[0] - b[0]);
  for (const [d, m, sea, seen] of near) {
    const after = m.prey === o || m.prey?.c === o; if (!notices(w, o, seen, d, false)) continue;
    if (inDen(o)) { if (sea) scared(o, m.x, m.y, tick, hunterName(m), 0.2); return false; }      // en la cueva está a salvo: se mete más adentro
    const idle = !after && (m.s === 'rest' || tick < (o.lullU ?? 0) || (o.vf ?? 1) < 0.5);   // el mero que descansa o pasa de largo no es el que viene por él: se queda duro, no vuelve a la cueva cada vez
    if (after ? d < 2.6 : d < (idle ? 0.5 : (sea ? 1.2 : 0.9) * fleeScale(o, tick) * whoK(o, m, tick))) { octopusScare(grid, rng, o, m, tick); return true; }
    if (o.cam) return sea; if (tick < (o.lullU ?? 0) && (!sea || d > (idle ? 0.8 : 2))) continue;   // el que anda cerca sin haberlo visto: después de un rato ve que no pasa nada
    if (d < (sea ? (idle ? 2.5 : 5) : 2.2) * Math.min(1.3, fleeScale(o, tick))) { still(o, 90); o.cam = true; o.sv = 0; o.menace = sea ? 1 : 0; o.lullU = tick + (sea ? 90 + (Math.max(0, 0.6 - (o.vf ?? 1)) + Math.max(0, 0.35 - (o.vs ?? 1))) * 900 : 700);   // con hambre o muerto de sueño no se puede quedar duro: se escurre a comer o a su cueva todo el día
      scared(o, m.x, m.y, tick, hunterName(m), 0.3); return true; }   // se queda duro, del color del fondo
  }
  return false;
}
export function octopusScare(grid, rng, o, from, tick) {
  attacked(o, from.x, from.y, tick, from.k === 'pfish' ? 'mero' : from.k ?? null);
  if (o.s === 'land' || o.s === 'leap' || !seaAt(grid, o.x, o.y)) return;
  if (inDen(o)) { if (o.s === 'den') o.t = Math.max(o.t, 160); return; }
  bolt(grid, rng, o, from, (o.ink ?? 1) >= 1 && gap(from, o) < 3);
  if (!o.inked) return;
  o.inked = false; count(grid, 'pulpoTinta');                               // el que lo perseguía se queda mordiendo la nube
  if ((from.prey === o || from.prey?.c === o) && rng() < 0.75) { from.prey = null; from.s = from.k === 'octopus' ? 'still' : 'swim'; from.t = 90; count(grid, 'pulpoEscapa'); }
}
function bolt(grid, rng, o, from, ink) {
  if (ink) { o.ink = 0; o.inked = true; (grid.inks ??= []).push({ x: o.x, y: o.y, at: tick0(grid), sz: o.sz ?? 1, q: rng() }); if (grid.inks.length > 12) grid.inks.shift(); }
  const d = denOf(grid, o), safe = d && d.dig > 0.6 && gap(d, o) < 9 && Math.hypot(d.x - from.x, d.y - from.y) > gap(d, o) * 0.8;
  const p = safe ? [d.x, d.y] : placeNear(grid, rng, o, 7, (i, x, y) => { const his = Math.hypot(x - from.x, y - from.y), mine = Math.hypot(x - o.x, y - o.y); return Math.min(6, his) - (his < mine ? 5 : 0) + (weedAt(grid, x, y) ? 1 : 0); });
  Object.assign(o, { s: 'flee', t: 150, prey: null, with: null, meal: gap(from, o) < 0.8 ? null : o.meal, stone: 0, wayTo: null, then: null, jet: true, cam: false, menace: 0, halt: 0 }); if (p) [o.tx, o.ty] = p;
}
const tick0 = grid => grid.tickNow ?? 0;
export const inkNow = (grid, tick) => { if (!grid.inks?.length) return []; grid.inks = grid.inks.filter(q => tick >= q.at && tick - q.at < INK); return grid.inks; };
export { INK };

// Fuera del agua: camina con los brazos hasta el mar. Si tarda mucho se reseca.
function ashore(grid, o, tick) {
  if (o.s !== 'land') { o.s = 'land'; o.t = 0; o.prey = null; o.with = null; o.way = null; o.jet = false; o.cam = false; o.stone = 0; o.z = 0; }
  o.dry = (o.dry ?? 0) + 1;
  if (o.dry > 1400 && tick % 20 === 0 && grid.weather !== 'rain') { o.vh = Math.max(0, (o.vh ?? 1) - 0.012); if (o.vh <= 0) { die(o, 'fuera del agua'); return; } }
  if (--o.t <= 0) {
    o.t = 500; const p = seaBy(grid, o.x, o.y, 6);
    if (p) [o.tx, o.ty] = p; else { let bd = 1e9; for (const i of seaBed(grid)?.tiles ?? []) { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; o.tx = x; o.ty = y; } } }
  }
  goTo(grid, o, o.tx, o.ty, SHORE, CRAWL);
}

// ---- una vez por día ----
export function octopusDay(grid, rng, list, tick, cs) {
  const all = list.filter(c => c.k === 'octopus' && !c.gone); let news = cs.octoNews ?? null; cs.octoNews = null;
  for (const c of all) if (c.young) { c.sz = Math.min(1, (c.sz ?? 0.25) + grew(c, 0.25, GROWN)); if (c.sz >= 0.99) { c.young = false; c.sz = 1; } }
  cs.octoDens = (cs.octoDens ?? []).filter(d => {                         // la que nadie usa se llena de arena; los huevos sin madre se pierden
    if (!seaAt(grid, d.x, d.y)) return false; const own = ownerOfDen(grid, d); if (own) { d.old = 0; return true; }
    if (d.eggs > 0) d.eggs = Math.max(0, d.eggs - 6); return (d.old = (d.old ?? 0) + 1) < 5;
  });
  const room = octoRoom(grid); if (!room) return news;
  let n = all.length; const later = [];
  for (const l of cs.octoLarvae ?? []) {
    if (tick < l.at) { later.push(l); continue; }
    if (rng() > SETTLES * (1 - Math.min(1, n / room) ** 2)) continue;       // se la comió alguien, o no encontró lugar
    const p = placeNear(grid, rng, l, 16, (i, x, y) => (icy(grid, x, y) ? -99 : weedAt(grid, x, y) ? 1 : 0)); if (!p || icy(grid, p[0], p[1])) continue;
    list.push(hatchTiny(newOctopus(rng() < 0.5 ? 'M' : 'F', p[0], p[1], rng, { young: true, sz: 0.25, vf: 0.75, born: tick, ...(l.par ? { par: l.par } : {}) }), tick)); n++; count(grid, 'pulpitoSeAsienta');
  }
  cs.octoLarvae = later;
  const F = all.some(c => c.sex === 'F' && !c.spent), M = all.some(c => c.sex === 'M');   // la corriente trae alguno de otras costas
  if ((n < room * 0.3 || !F || !M) && !later.length && !(cs.octoDens ?? []).some(d => d.eggs > 0) && tick - (cs.octoIn ?? -1e9) > 3 * DAY) { cs.octoIn = tick; putIn(grid, rng, list, tick, n < 2 ? 4 : 2, n < 2 ? null : F ? 'M' : 'F', false); news ??= 'Llegaron pulpos por la costa'; }
  return news;
}
function putIn(grid, rng, list, tick, n, sex, settled) {
  const src = warm(grid); if (!src.length) return [];
  const out = [], far = seaBed(grid).far;
  for (let tries = 0; out.length < n && tries < 400; tries++) {
    const i = src[Math.floor(rng() * src.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5; if (!fits(grid, x, y) || !clearOfAll(grid, x, y) || (tries < 200 && far[i] !== 2) || (tries < 250 && out.length % 2 && gap(out[out.length - 1], { x, y }) > 14)) continue;
    const age = settled ? 0.15 + 0.85 * ((out.length * 0.618 + rng() * 0.15) % 1) : 0.45 + rng() * 0.45;   // al empezar la isla hay de todas las edades
    const o = newOctopus(sex ?? (out.length % 2 ? 'M' : 'F'), x, y, rng, { born: tick - Math.floor(age * YEAR), ...(age * YEAR < GROWN ? { young: true, sz: 0.25 + age * YEAR / GROWN * 0.75 } : {}) });
    if (settled) { const cs = grid.critterState, d = { id: cs.octoDenId = (cs.octoDenId ?? 0) + 1, x, y, dig: 1, st: 2 + Math.floor(rng() * 4), want: 6 + Math.floor(rng() * 4), mid: [], eggs: 0 }; (cs.octoDens ??= []).push(d); o.den = d.id; o.s = 'den'; }
    out.push(o); list.push(o);
  }
  return out;
}
export function initOctopus(grid, rng, list, tick) { const r = octoRoom(grid); if (r) putIn(grid, rng, list, tick, startFew(grid, Math.max(4, Math.round(r * 0.6))), null, true); }
export function releaseOctopus(grid, x, y, rng, tick) {
  if (!grid.lakes?.some(L => L.sea)) return 'Los pulpos viven en el mar: en este mapa no hay mar';
  const near = onesOf(grid, 'octopus').filter(c => c.k === 'octopus' && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length <= near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  const o = newOctopus(sex, x + 0.5, y + 0.5, rng, { vf: 0.7, t: 40, born: tick - Math.floor((0.5 + rng() * 0.4) * YEAR), out: 1 }), in1 = seaAt(grid, o.x, o.y); if (!in1) { o.s = 'land'; o.t = 0; } grid.critters.push(o);
  return in1 ? 'Un pulpo: va a cavar su cueva en el fondo y sale de noche a cazar cangrejos y almejas' : 'Un pulpo fuera del agua: camina con los brazos a buscar el mar';
}

// ---- la ficha ----
const THING = { crab: 'un cangrejo', clam: 'una almeja', octopus: 'otro pulpo', sardina: 'una sardina', pezloro: 'un pez loro', lenguado: 'un lenguado' };
export const eggAge = (d, tick) => Math.max(0, Math.min(1, (tick - d.at) / BROOD));
export function octopusDoing(c, tick = 0) {
  if (c.s === 'den') return c.spent ? 'en su cueva, sin fuerzas: ya cuidó a sus crías' : c.want === 'Sleep' || c.want === 'Rest' ? 'durmiendo en su cueva: mientras sueña cambia de color' : 'mirando desde la puerta de su cueva';
  if (c.s === 'go') return c.meal ? `llevando ${THING[c.meal]} a su cueva` : c.stone ? 'llevando una piedra para la puerta de su cueva' : c.then === 'stone' ? 'buscando una piedra para su cueva' : c.mv ? 'mudándose: busca otra costa con comida' : c.jet ? 'nadando a chorro' : c.then === 'den' ? 'volviendo a su cueva' : 'gateando por el fondo';
  if (c.s === 'stalk') return c.prey?.k === 'crab' ? 'acechando a un cangrejo de la orilla' : c.prey?.k === 'octopus' ? 'persiguiendo a un pulpo más chico' : c.prey?.k === 'pfish' ? 'arrimándose despacio a un pez' : 'yendo hacia una almeja';
  if (c.s === 'eat') return c.meal === 'clam' ? (c.drill ? 'haciéndole un agujerito a una almeja que no pudo abrir' : 'abriendo una almeja con las ventosas') : `comiéndose ${THING[c.meal] ?? 'lo que cazó'}`;
  if (c.s === 'still') return dozing(c) ? 'durmiendo en el fondo, del color de la arena' : c.cam ? 'quieto, del mismo color que el fondo, para que no lo vean' : 'quieto en el fondo';
  return { poke: 'metiendo los brazos en los huecos del fondo, a ver qué hay', pull: 'sacando una almeja de la arena', leap: '¡saltando fuera del agua!', dig: 'cavando su cueva en la arena', flee: '¡escapando a chorro!', spar: 'midiéndose con otro pulpo, brazo contra brazo', court: 'cortejando: estira un brazo y no se arrima', brood: 'cuidando sus huevos: los limpia y les tira agua fresca', land: c.meal ? 'volviendo al agua con su presa' : 'fuera del agua, caminando con los brazos hacia el mar' }[c.s] ?? 'en el fondo del mar';
}
export function octopusThought(c, tick) {
  if (c.spent) return 'Ya se fueron todos con la corriente. Puedo descansar.';
  if (c.s === 'brood') return 'No me muevo de acá hasta que nazca el último.';
  if (c.s === 'stalk') return c.prey?.k === 'crab' ? 'Despacito… que crea que soy una piedra.' : '';
  if (c.s === 'eat') return c.drill ? 'No se quiere abrir. Le hago un agujerito y listo.' : '';
  if (c.s === 'flee') return '¡Tinta y a correr!';
  if (c.cam) return 'Soy una piedra. Soy una piedra.';
  if (c.s === 'land') return c.dry > 900 ? 'Me estoy secando. ¿Dónde está el agua?' : c.meal ? 'Lo tengo. De vuelta al agua.' : 'Piedra, arena, piedra… el mar tiene que estar para allá.';
  if (c.s === 'spar') return 'Este pedazo de fondo es mío.';
  if (c.s === 'court') return 'Con un brazo alcanza. Más cerca, no me animo.';
  if (c.s === 'dig' || c.stone || c.then === 'stone') return 'Con unas piedras más, por esa puerta no entra nadie.';
  if (c.s === 'poke') return 'Acá abajo hay algo… o no.';
  return c.due ? 'Dentro de poco voy a poner mis huevos.' : '';
}
export function octopusInfo(grid, c) {
  const d = denOf(grid, c), tick = grid.tickNow ?? 0, n = d?.mid.length ?? 0;
  return `<strong>${c.young ? 'Pulpito' : 'Pulpo'}</strong>${octopusDoing(c, tick)} · ${d ? `Tiene su cueva${d.dig < 1 ? ', todavía a medio cavar' : d.st ? `, con ${d.st} ${d.st === 1 ? 'piedra' : 'piedras'} en la puerta` : ''}${n ? ` y restos de ${n} ${n === 1 ? 'comida' : 'comidas'} al lado` : ''}${d.eggs ? `. Cuida ${d.eggs} huevos` : ''}. ` : 'No tiene cueva todavía. '}${(c.ink ?? 1) >= 1 ? '' : 'Largó la tinta y todavía la está juntando. '}Vive solo en el fondo de la costa y sale sobre todo de noche. Come cangrejos y almejas; a los cangrejos de la orilla les salta desde el agua. Para que no lo vean toma el color del fondo, y si lo atacan larga tinta. Lo cazan el tiburón y el mero`;
}
