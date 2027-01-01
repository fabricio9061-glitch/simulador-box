// Guardar distancia: que nadie ande, descanse ni se despierte al lado de algo peligroso como si nada (1 ene).
// · Ve de cerca algo que le puede hacer daño aunque ahora no lo esté cazando (una cobra, un león echado, un oso más grande que él): lo mira y se corre unos pasos, caminando.
//   Hasta dónde lo deja estar sale de él: el valiente aguanta más cerca, el nervioso menos, y más lejos todavía si esa clase de animal ya lo lastimó (ai/learning.js).
//   Los leones también se corren de una cobra (nautil.us/the-lion-versus-the-cobra-1238258). El tejón de la miel, la suricata y el que come serpientes no se apartan de ellas.
//   La serpiente hace lo mismo: no se echa al lado de un animal grande, tampoco si lo ve dormido.
// · Antes de echarse mira alrededor, y al despertar también: levanta la cabeza y mira para todos lados. Dormido no se entera de la serpiente, que no hace ruido.
// · El que se acaba de escapar (ai/shook.js) no vuelve a pasar por ahí: rodea, o lo deja para más tarde. Con mucha hambre o sed se arriesga (ai/dare.js).
// Las distancias son nuestras.
import { SPECIES } from '../data/species.js';
import { FOODWEB } from '../data/foodweb.js';
import { VENOMOUS, isSnake } from '../data/snake-kinds.js?v=885';
import { rollOf } from '../core/roll.js';
import { lifeStage } from '../entities/spawn.js';
import { onesOf } from '../world/kinds.js';
import { cover, inView, tallC, tallOf } from '../world/view.js';
import { aName, mindOf, perceives, sightOf } from './mind.js';
import { isPredatorOf, tileOf } from './senses.js';
import { DEFENSE } from './fight.js';
import { fearOf } from './learning.js';
import { dareOf } from './dare.js';
import { count } from './ethology.js';
import { findPath } from './pathfinding.js';
import { liking, FOND } from './kith.js';
import { freshness, shake, shun } from './shook.js';

const UNFAZED = new Set(['ratel', 'meerkat', 'elephant', 'unicorn', 'bigfoot']);   // a una serpiente la enfrentan, o no les hace nada
const LAND = { jaguar: c => c.z < 0.3, polar: c => c.s !== 'swim', caiman: c => c.s === 'bask' || c.s === 'trek' || c.s === 'nest' };   // las criaturas que cazan en tierra, a la vista
const prey = (k, id) => !!(SPECIES[k].prey?.includes(id) || SPECIES[k].preyYoung?.includes(id) || SPECIES[k].hungryPrey?.includes(id));
// ¿Un k le puede hacer daño a un id? A cuántas casillas no lo quiere tener (0: no le importa). Por especie, sin mirar a nadie en particular.
function room(id, k) {
  if (id === k || k === 'human' || SPECIES[id].mutant) return 0;
  if (prey(k, id) || SPECIES[id].fears?.includes(k)) return isSnake(k) ? 3 : 5;
  if (isSnake(id)) return !isSnake(k) && (DEFENSE[k]?.hit ?? 0) >= 10 && !prey(id, k) ? 3 : 0;   // y la serpiente tampoco se queda al lado de uno que la puede pisar, aunque duerma
  if (VENOMOUS.has(k)) return UNFAZED.has(id) || prey(id, k) ? 0 : 2.6;
  if (k === 'boa') return UNFAZED.has(id) || prey(id, k) ? 0 : 1.6;
  return SPECIES[id].prey && SPECIES[k].prey && (DEFENSE[k]?.hit ?? 0) >= 2 * (DEFENSE[id]?.hit ?? 0) ? 4 : 0;   // el cazador chico le deja lugar al grande
}
const mine = (b, m, k, tick) => (1.25 - 0.5 * m.bold + 0.3 * (m.nervous - 0.5)) * (1 + 0.6 * fearOf(b, k, tick));
// Lo peligroso que tiene más encima, de lo que ve u oye él. wide: a cuánto más de lo que tolera le presta atención. Devuelve { e, k, x, y, d, r } o null.
export function hazard(w, grid, e, tick, wide = 1, around = false) {
  const id = w.get(e, 'Species').id, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), m = mindOf(w, e), pet = w.has(e, 'Pet');
  let best = null, bs = 1;
  const L = rollOf(w, `lugar:${id}`, k => room(id, k) > 0);
  for (let i = 0; i < L.length; i += 2) {
    const o = L[i], q = L[i + 1], dx = q.x - p.x, dy = q.y - p.y;
    if (dx > 12 || dx < -12 || dy > 12 || dy < -12 || o === e || !w.has(o, 'Health') || w.has(o, 'Person')) continue;
    const k = w.get(o, 'Species').id, d = Math.hypot(dx, dy), r = room(id, k) * mine(b, m, k, tick) * wide;
    if (d >= r * bs || w.get(o, 'Brain')?.inDen || lifeStage(w, o) === 'young' || pet && w.has(o, 'Pet')) continue;
    if (prey(k, id) && !isPredatorOf(w, o, e) && !SPECIES[id].fears?.includes(k)) continue;   // a este no lo caza (solo a los chicos, o con mucha hambre)
    if (liking(b, o, tick) > FOND) continue;
    const B = w.get(o, 'Brain');
    if (!(around && d < 4 && !B?.buried && B?.perched == null && inView(cover(p.x, p.y, q.x, q.y, tallOf(w, e), tallOf(w, o)), d, 6)) && !perceives(w, e, o, d, q)) continue;
    bs = d / r; best = { e: o, k, x: q.x, y: q.y, d, r: r / wide };
  }
  for (const k in LAND) if (FOODWEB[k].eats.includes(id) && (DEFENSE[k]?.hit ?? 0) > (DEFENSE[id]?.hit ?? 0)) for (const c of onesOf(grid, k)) {
    const d = Math.hypot(c.x - p.x, c.y - p.y), r = 5 * mine(b, m, k, tick) * wide;
    if (d >= r * bs || c.gone || c.young || !LAND[k](c) || d > sightOf(w, e, m) || !inView(cover(p.x, p.y, c.x, c.y, tallOf(w, e), tallC(c)), d, r)) continue;
    bs = d / r; best = { e: c.e, k, x: c.x, y: c.y, d, r: r / wide };
  }
  return best;
}

// Las ganas de correrse. Se llama desde ai/utility.js con las que ya tiene.
const REST = ['Sleep', 'Loaf', 'PrideRest', 'Shelter', 'Shade', 'CoolOff', 'GetWarm'], WOKE = 30;
const BUSY = new Set(['Hunt', 'Mob', 'Mate', 'Nurse', 'Brood', 'FrogHunt', 'LayEggs', 'Protect', 'Charge', 'Threaten', 'Contest', 'Swim']);
export function clearScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), job = b.job, M = w.get(e, 'Mover');
  if (b.asleep || b.inDen || b.mad || b.perched != null || b.buried || M?.swim || M?.aloft || w.get(e, 'Livestock')?.penned || SPECIES[w.get(e, 'Species').id].mutant || BUSY.has(job?.type) || o.Flee > 0 || o.FleeFire > 0) return;
  if (job?.type === 'StepAside') { o.StepAside = 2; return; }
  const rest = Math.max(0, ...REST.map(k => o[k] ?? 0)), woke = tick - (b.wokeAt ?? -1e9) < WOKE, dare = dareOf(w, e); if (dare > 0.6) return;
  const H = hazard(w, grid, e, tick, rest > 0.9 || woke ? 1.6 : 1, woke); if (!H) return;   // para echarse, más lejos que para pasar
  b.near = H; o.StepAside = Math.max(1.5 * (1 - dare), rest + 0.25);
}

// ---- el camino ----
// Estas tareas van a donde tienen que ir, pase lo que pase.
const STRAIGHT = new Set(['Flee', 'FleeFire', 'Retreat', 'StepAside', 'Protect', 'Charge', 'Threaten', 'Frenzy', 'Zombie', 'Hunt', 'RaidBurrow', 'Track', 'Heed', 'LeadAway', 'Follow', 'Mob', 'Contest', 'Scraps', 'Rescue', 'Unbind', 'Trodden', 'Stand', 'StandGround', 'FaceOff', 'Hold', 'VisitKits', 'Investigate', 'Swim', 'Labor', 'Alert', 'DenHide']);
const wary = (w, e, type, b, tick) => !STRAIGHT.has(type) && !w.has(e, 'Person') && freshness(b, tick) > 0.15 && dareOf(w, e) < 0.3;
// Antes de buscar el camino: que le salga caro pasar por donde está el otro.
export function beforePath(w, e, type, tick) {
  const b = w.get(e, 'Brain'); if (!b.shook || !wary(w, e, type, b, tick)) return;
  const S = b.shook; shun.on = true; shun.x = S.x; shun.y = S.y; shun.r = S.r + 1.5; shun.k = 14 * freshness(b, tick);
}
// Ya lo buscó. ¿Igual termina al lado del otro? Entonces lo deja para más tarde. true: no va.
export function afterPath(ctx, e, type) {
  shun.on = false; const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), S = b.shook, path = w.get(e, 'Mover')?.path;
  if (!S || !path?.length || !wary(w, e, type, b, tick)) return false;
  const n = w.get(e, 'Needs'); if (Math.min(n?.hunger ?? 1, n?.thirst ?? 1) < 0.45) return false;   // con hambre o sed no espera: va igual, rodeando
  const p = w.get(e, 'Position'), near = ([x, y]) => Math.hypot(x + 0.5 - S.x, y + 0.5 - S.y), d = near(path[path.length - 1]);
  if (d > S.r * 0.8 || d >= Math.hypot(p.x - S.x, p.y - S.y) - 0.5) return false;
  count(grid, 'noVuelvePorAhi'); return true;
}

// ---- lo que hace ----
export const CLEAR_JOBS = {
  StepAside: {
    label: 'Se corre a un costado',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), H = b.near, M = w.get(e, 'Mover'); M.path.length = 0; job.ok = !!H; if (!H) return;
      const m = mindOf(w, e), p = w.get(e, 'Position'), woke = tick - (b.wokeAt ?? -1e9) < WOKE, A = aName(H.k);
      shake(b, m, H.e, H.k, H.x, H.y, tick, H.r); b.near = null; job.k = H.k; job.woke = woke;
      p.face = H.x >= p.x ? 1 : -1; M.hd = Math.atan2(H.y - p.y, H.x - p.x);
      job.look = tick + Math.round(woke ? 6 + 8 * m.bold : 4 + 12 * m.curious); job.run = H.d < 1.6 && m.nervous > m.bold;   // la mira un momento; el nervioso que la tiene pegada sale de un salto
      job.label = woke ? `Se despertó con ${A} al lado` : `Vio ${A} muy cerca`; count(grid, woke ? 'despiertaYSeCorre' : 'seCorre');
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), S = b.shook, M = w.get(e, 'Mover'); if (!job.ok || !S) return 'FAIL';
      if (tick < job.look) return 'RUNNING';
      if (!job.going) {
        const [x, y] = tileOf(w.get(e, 'Position')), want = S.r * 1.6 + 1, a0 = Math.atan2(y + 0.5 - S.y, x + 0.5 - S.x); let best = null, bs = -1e9;
        for (let i = 0; i < 24; i++) {
          const a = a0 + (rng() - 0.5) * 2.6, r = want + rng() * 2, tx = Math.round(S.x + Math.cos(a) * r), ty = Math.round(S.y + Math.sin(a) * r);
          if (!grid.passable(tx, ty) || grid.lakeWet?.[ty * grid.w + tx]) continue;
          const s = -Math.hypot(tx - x, ty - y) - Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))); if (s > bs) { bs = s; best = [tx, ty]; }
        }
        const path = best && findPath(grid, x, y, best[0], best[1], { maxNodes: 400, gates: M.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates }); if (!path) return 'FAIL';
        M.path = path; M.run = !!job.run; job.going = true; job.label = `Se aleja de ${aName(job.k)}`; return 'RUNNING';
      }
      return M.path.length ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};
// Lo que piensa.
export function clearThought(b) {
  const j = b.job, A = aName(j.k), it = A.startsWith('una ') ? 'la' : 'lo';
  return j.going ? `No quiero estar tan cerca de ${A}. Me corro un poco.` : j.woke ? `¡Abrí los ojos y tengo ${A} al lado! Despacito...` : `Hay ${A} ahí nomás. ${it === 'la' ? 'La' : 'Lo'} miro y me corro.`;
}
