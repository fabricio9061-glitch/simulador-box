// La mente que les deja el Mutágeno a los dos gigantes (ai/coloso.js y ai/atomo.js). Al mutar no solo cambia el cuerpo: dejan de ser los que eran (lo pidió el dueño, 29 dic).
// · Salen furiosos (Brain.eth.wild, hasta qué tick): van contra lo que tengan más cerca, sea gente de cualquier raza, un animal, una casa o los de su propia familia.
// · Después buscan un lugar tranquilo para ellos solos (eth.lair): el que tenga menos criaturas cerca y esté lejos de los pueblos. Si hay alguien, lo despejan. Ahí descansan,
//   y al que entra lo echan o lo matan.
// · Al andar rompen lo que se cruzan: árboles, cultivos, murallas y casas, y pisan a los más chicos. De vez en cuando salen a destruir.
// Cada uno a su manera: el coloso a los golpes, el atomosaurio con la boca de cerca y con el aliento de lejos.
import { cover, tallC, tallOf } from '../world/view.js';
import { forceOf } from '../world/mettle.js?v=899';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { hourOf } from '../core/calendar.js?v=899';
import { FARM } from '../world/farm.js';
import { die } from '../world/critter-mind.js';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { provoke } from './temper.js';
import { BODY } from './fight.js?v=899';
import { flatten, thud, scare, prey, breakWall, WALLS } from './coloso.js?v=899';
import { tileOf } from './senses.js';
import { aName, mindOf } from './mind.js';
import { crave, giveUp, raids, seekSpot, NEVER, URGE, EVERY } from './mutant-itch.js?v=899';
import { foeHitting } from './struck.js?v=899';
import { hooks } from '../world/mad.js';
import { growUp, size, vigor } from '../world/mutant-kid.js?v=899';
import { KIND } from './mutant-kinds.js?v=899';
import { crushHomes } from '../world/trampled.js';
import { SWIM_JOBS, swimScores, reachWet } from './mutant-swim.js?v=899';

const LAIR = 10, SIGHT = 18, PASS = 8, WILD = 0.7 * TPD;                   // cuánto mide su lugar; hasta dónde ve al que ataca cuando está furioso y cuando va de paso; cuánto le dura la furia del principio
const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), kindOf = (w, e) => w.get(e, 'Species')?.id;
const keyOf = x => (x == null || typeof x === 'number' ? x : x.e);
export const enraged = (M, tick) => tick < (M.wild ?? 0);
export function goWild(M, tick) { M.wild = tick + WILD; M.lair = null; M.town = null; M.itch = 0; M.raidAt = NEVER; M.why = null; }   // recién descargado: las ganas de volver a salir le nacen después (mutant-itch.js)
export const nightAt = tick => { const h = hourOf(tick); return h < 6 || h >= 20; };
// Cada tick, para los que eran animales (los que eran gente lo hacen en folk-kit.js). hour: si es la hora en que él anda.
export function stirBeast(w, grid, e, M, tick, hour) {
  if (tick % EVERY !== e % EVERY) return; const n = w.get(e, 'Needs'), p = at(w, e), [x, y] = M.lair ?? [p.x, p.y];
  crave(M, mindOf(w, e), tick, { calm: !enraged(M, tick) && n.hunger > 0.3 && (n.thirst ?? 1) > 0.3, hour, sees: M.house != null, why: URGE[kindOf(w, e)]?.({ w, grid, tick, M, x, y, food: n.hunger }) });
}
export const inLair = (w, e, M, more = 0) => !!M.lair && Math.hypot(at(w, e).x - M.lair[0], at(w, e).y - M.lair[1]) < LAIR * 0.5 + more;

// ---- a quién ataca ----
export const bigC = c => !c.gone && c.mi && (c.z ?? 0) < 0.6 && (BODY[c.k] ?? 0) >= 4 && !c.under && !c.deep && !c.away && !c.aloft && !c.swim && c.s !== 'under';
function fair(w, e, o) {
  if (o === e) return false; const c = w.get(o, 'Critter'); if (c) return bigC(c);
  const b = w.get(o, 'Brain'); return !!b && w.has(o, 'Health') && !w.has(o, 'Carcass') && !(b.silk?.wrap >= 1) && !b.inside && !b.inDen && !b.burrow && !b.inBoat && b.canoe == null && !w.get(o, 'Mover')?.aloft && !w.get(o, 'Mover')?.swim;
}
export function quarry(ctx, e, M) {
  const { w, grid, tick } = ctx, p = at(w, e), wild = enraged(M, tick), L = M.lair, blind = KIND[kindOf(w, e)]?.front, quake = KIND[kindOf(w, e)]?.quake; let best = null, bd = 1e9;
  const see = (o, q, big, person) => {
    const d = dist(p, q), home = L && Math.hypot(q.x - L[0], q.y - L[1]) < LAIR; if (d > (wild ? SIGHT : home ? 24 : PASS) || M.skip?.[o] > tick || blind && d > 2.4 && (q.x - p.x) * (p.face ?? 1) < -0.6) return;
    if (grid.lakeWet?.[Math.floor(q.y) * grid.w + Math.floor(q.x)]) return;
    if (quake && d > 3.5 && w.has(o, 'Mover') && !w.get(o, 'Mover').path.length) return;   // casi no ve: siente los pasos, y ése está quieto
    if (!quake && d > 3 && !home && cover(p.x, p.y, q.x, q.y, tallOf(w, e, true), w.has(o, 'Species') ? tallOf(w, o) : tallC(q)) >= 1) return;   // algo se lo tapa (por arriba de las matas y las piedras, tan alto, ve)
    const v = d - (person ? 4 : 0) - (big ? 1 : 0) + (KIND[kindOf(w, o)] ? 8 : 0); if (v < bd) { bd = v; best = o; }
  };
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (fair(w, e, o)) see(o, at(w, o), true, w.has(o, 'Person'));
  for (const c of grid.critters ?? []) if (c.e != null && bigC(c)) see(c.e, c, false, false);
  return best;
}
// Un golpe: al que buscaba le va casi todo, y a los que estaban pegados, la mitad.
function strike(ctx, e, foe, x, y, K) {
  const { w, grid, tick, rng } = ctx, V = vigor(w.get(e, 'Brain'), tick) * forceOf(w, e) * (1 + (memoOf(w.get(e, 'Brain')).fury ?? 0));   // fury: el que se enfurece con cada herida (ai/encono.js)
  const hurt = (o, k) => {
    k *= V;
    const c = w.get(o, 'Critter'); if (c) { if (c._H) { c._H.hp -= K.hit * k; if (c._H.hp <= 0) die(c, K.cause); else hooks.struck?.(w, tick, c, e, 0.4 * k); } return; }
    const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= (K.hit + H.max * (KIND[kindOf(w, o)] ? 0.06 : 0.2)) * k * (0.8 + rng() * 0.4); H.cause = K.cause; b.asleep = false; b.nextThink = tick; b.reel = tick; if (H.hp > 0) hooks.struck?.(w, tick, o, e, 0.3 * k);   // (entre gigantes aguantan más golpes)
  };
  if (foe != null && fair(w, e, foe)) hurt(foe, 1);
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (o !== foe && fair(w, e, o) && Math.hypot(at(w, o).x - x, at(w, o).y - y) < 1.1) hurt(o, 0.5);
  for (const c of grid.critters ?? []) if (c.e !== foe && !c.gone && c.mi && c._H && (c.z ?? 0) < 0.5 && !c.under && Math.hypot(c.x - x, c.y - y) < 0.9) hurt(c.e, 0.5);
}

// ---- su lugar ----
// El más tranquilo de los que tiene a mano. A cada uno le gusta el suyo: al coloso con árboles, que son su comida; al atomosaurio, abierto y al sol.
function pickLair(ctx, e) {
  const { w, grid, rng } = ctx, p = at(w, e), who = [], id = kindOf(w, e), H = [];
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (o !== e && !w.has(o, 'Carcass')) who.push(at(w, o), ...(KIND[kindOf(w, o)] ? Array(12).fill(at(w, o)) : []));
  for (const c of grid.critters ?? []) if (bigC(c)) who.push(c);
  for (const s of w.query('Structure', 'Position')) if (w.get(s, 'Structure').kind !== 'ruin') H.push(at(w, s));
  const L = [];
  for (let k = 0; k < 60; k++) {
    const a = rng() * Math.PI * 2, r = 10 + rng() * 50, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r); if (!grid.inside(x, y) || x < 6 || y < 6 || x > grid.w - 7 || y > grid.h - 7 || !grid.passable(x, y, false) || grid.lakeWet?.[y * grid.w + x]) continue;
    let v = r * 0.06, wet = 0, trees = 0; for (const q of who) if (Math.hypot(q.x - x, q.y - y) < LAIR) v += 1; for (const q of H) { const d = Math.hypot(q.x - x, q.y - y); if (d < 22) v += (22 - d) * 0.2; }
    for (let b = -6; b <= 6; b += 3) for (let c = -6; c <= 6; c += 3) { const i = (y + b) * grid.w + x + c; if (grid.lakeWet?.[i] || !grid.inside(x + c, y + b)) wet++; else if (grid.tree[i]) trees++; }
    if (KIND[id].site && !KIND[id].site(grid, x, y, rng)) v += 8;          // la que teje necesita un claro
    L.push([v + wet * 0.8 + (KIND[id].near ? -Math.min(6, trees) * 0.5 : trees * 0.4), x, y]);
  }
  L.sort((a, b) => a[0] - b[0]);
  for (const [, x, y] of L.slice(0, 4)) if (goTo(ctx, e, x, y, { maxNodes: 9000 })) return [x + 0.5, y + 0.5];
  return null;
}

// Lo que decide, además de comer, beber y dormir. Lo llaman colosoScores y atomoScores con lo suyo ya puesto. shy: no se toca (tiene hambre o sed de verdad).
export function mutantScores(ctx, e, o) {
  const { w, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, wild = enraged(M, tick), id = kindOf(w, e);
  for (const k of ['Social', 'Play', 'Follow', 'Protect', 'Groom', 'Mate', 'Flee', 'Retreat', 'Shelter', 'Wander']) if (o[k]) o[k] = k === 'Wander' ? o[k] * 0.3 : 0;
  b.heat = null; b.retreat = null; b.protect = null; if (o.Alert > 0.4) o.Alert = 0.4;
  if (wild && n.sleep > 0.1) { o.Sleep = 0; b.asleep = false; }
  if (swimScores(ctx, e, o)) return;                                       // en el agua (mutant-swim.js)
  const by = foeHitting(w, e, tick);                                       // le están pegando: se da vuelta contra ese antes que nada (ai/struck.js)
  if (by != null && !(M.skip?.[keyOf(by)] > tick) && fair(w, e, keyOf(by))) { M.foe = keyOf(by); M.house = null; b.asleep = b.resting = false; o.Sleep = 0; o[KIND[id].wreck] = 0; o.Savage = 7.8; return; }
  if (by != null && !(M.skip?.[keyOf(by)] > tick) && reachWet(w, ctx.grid, e, by)) { M.dipAt = keyOf(by); M.house = null; b.asleep = b.resting = false; o.Sleep = 0; o[KIND[id].wreck] = 0; o.MutantSwim = 7.8; return; }   // le pega desde el agua: se mete a buscarlo
  const need = n.hunger < 0.15 || (n.thirst ?? 1) < 0.15; if (need && !wild || b.asleep && !wild) return;
  if (job === 'Savage') o.Savage = 7;
  else if (tick >= (M.nextAt ?? 0) || wild) { const q = quarry(ctx, e, M); if (q != null) { M.foe = q; o.Savage = 7; } else if (tick < (M.nextAt ?? 0)) M.nextAt = tick; }
  // Las casas: furioso, las que vea; si no, las que tenga al lado, las del pueblo que lo lastimó o, cada tanto, sale a buscar un pueblo.
  const far = M.town != null && (M.rage ?? 0) > 0.34 ? 60 : wild ? 30 : raids(M, tick) && !clock.isNight ? 60 : PASS;
  const wreck = KIND[id].wreck;
  if (job === wreck && b.job.sky !== true) o[wreck] = 9; else if (tick >= (M.wreckAt ?? 0) && (!clock.isNight || wild || far === PASS)) {
    const s = prey(ctx, e, M, far);
    if (s) { M.house = s.e; const d = Math.hypot(s.ax - at(w, e).x, s.ay - at(w, e).y), q = o.Savage && M.foe != null && at(w, M.foe) ? dist(at(w, M.foe), at(w, e)) : 1e9; o[wreck] = d + 2 < q || M.turn && d < 16 ? 7.5 : 6; } else { M.house = null; M.wreckAt = tick + 80; }
  }
  if (o.Savage || o[wreck] > 1 || clock.isNight && !wild) return;
  if (wild) { if (tick > M.wild - WILD * 0.6) { M.wild = 0; if (raids(M, tick)) giveUp(M); } else o.Wander = Math.max(o.Wander ?? 0, 0.6); return; }   // no queda nadie cerca: se le pasa
  if (raids(M, tick) && by == null) { o.MutantSeek = n.hunger < 0.35 || (n.thirst ?? 1) < 0.35 ? 0.6 : 3.4; if (job === 'Sleep' || b.asleep) b.asleep = false; return; }   // le ganaron las ganas y no ve ninguna casa: sale a buscar
  if (!M.lair || !inLair(w, e, M, 4)) { if (tick >= (M.lairAt ?? 0)) o.MutantGo = n.hunger < 0.35 || (n.thirst ?? 1) < 0.35 ? 0.55 : 0.95; return; }
  o.MutantRest = job === 'MutantRest' ? 0.5 : 0.42;
}

export const MUTANT_JOBS = {
  ...SWIM_JOBS,
  // Va contra uno: lo corre, lo alcanza y le pega.
  Savage: {
    label: '¡Ataca!',
    start(ctx, e, job) { const { w, tick } = ctx, M = memoOf(w.get(e, 'Brain')); job.foe = M.foe != null && fair(w, e, M.foe) ? M.foe : quarry(ctx, e, M); job.t = 0; job.ok = job.foe != null; job.at = tick; job.hits = 0; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, K = KIND[kindOf(w, e)], M = memoOf(w.get(e, 'Brain')), m = w.get(e, 'Mover'), p = at(w, e), Z = size(w, e, tick), far = K.reach[1] * Z, tall = K.tall * Math.max(0.7, Z); if (!job.ok) return 'FAIL';
      const hitter = keyOf(foeHitting(w, e, tick)), back = hitter != null && !(M.skip?.[hitter] > tick) && fair(w, e, hitter);
      if (back && hitter !== job.foe) { M.foe = job.foe = hitter; job.t = job.hits = 0; job.next = null; job.at = tick; m.path = []; }   // deja al que corría y se da vuelta
      const q = at(w, job.foe); if (!q || (!fair(w, e, job.foe) && !(job.next != null && tick - (job.hitAt ?? -99) < 8))) return job.hitAt && tick - job.hitAt < 10 ? 'RUNNING' : 'DONE';
      const dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y), close = dx <= far && dy <= tall; job.near = close; job.t++;
      job.label = `${back ? 'Se defiende de' : close ? K.does : 'Ataca a'} ${nameOf(w, job.foe)}`;
      const lunge = job.next != null && tick <= job.next && dx <= far + 1.5 && dy <= tall + 0.9;   // ya largó el golpe: se le tira encima aunque el otro corra
      if (lunge && !close) { const v = 0.12 / Math.hypot(dx, dy || 0.01), X = p.x + (q.x - p.x) * v, Y = p.y + (q.y - p.y) * v; if (grid.passable(Math.floor(X), Math.floor(Y), false)) { p.x = X; p.y = Y; } }
      if (!close && !lunge) {
        if (job.t > (back ? 500 : job.hits ? 260 : 170)) { (M.skip ??= {})[job.foe] = tick + 600; return 'DONE'; }
        job.next = null; if (tick >= job.at || !m.path.length) { job.at = tick + 14; const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 1600 })) { (M.skip ??= {})[job.foe] = tick + 400; return 'FAIL'; } }
        m.run = true; return 'RUNNING';
      }
      m.path = []; m.run = false; if (dx > 0.1) p.face = q.x > p.x ? 1 : -1;
      if (dx < K.reach[0] * Z) { const v = 0.05 * -p.face, X = p.x + v; if (grid.passable(Math.floor(X), Math.floor(p.y), false)) p.x = X; }   // con la boca tan adelante, se echa para atrás
      job.smash = true; job.next ??= tick + (job.hits ? K.wind : 7); if (tick < job.next) return 'RUNNING';
      job.hitAt = tick; job.next = tick + Math.round(K.rest * (1 - 0.45 * (M.fury ?? 0))); job.hits++; const hx = q.x, hy = q.y; thud(grid, hx, hy, 2.6); burst(hx, hy, 'dust', rng); burst(hx, hy + 0.2, 'soil', rng);
      strike(ctx, e, job.foe, hx, hy, K); if (job.hits % 2) scare(w, grid, e, tick, 10, kindOf(w, e)); count(grid, 'mutanteGolpe'); return 'RUNNING';
    },
    end(ctx, e, job) { const M = memoOf(ctx.w.get(e, 'Brain')); ctx.w.get(e, 'Mover').run = false; M.foe = null; M.turn = true; M.nextAt = ctx.tick + (enraged(M, ctx.tick) ? 4 : inLair(ctx.w, e, M, 6) ? 40 : 260); if (M.skip) for (const k in M.skip) if (M.skip[k] < ctx.tick) delete M.skip[k]; },
  },
  // Se va lejos de todos.
  MutantGo: {
    label: 'Busca un lugar tranquilo',
    start(ctx, e, job) { const M = memoOf(ctx.w.get(e, 'Brain')); job.t = 0; job.ok = M.lair ? goTo(ctx, e, Math.floor(M.lair[0]), Math.floor(M.lair[1]), { maxNodes: 9000 }) : false; if (!job.ok) { M.lair = pickLair(ctx, e); job.ok = !!M.lair; if (job.ok) count(ctx.grid, 'mutanteLugar'); } },
    step(ctx, e, job) { const { w } = ctx, M = memoOf(w.get(e, 'Brain')); if (!job.ok || !M.lair || ++job.t > 2600) return 'FAIL'; job.label = 'Busca un lugar tranquilo, lejos de todos'; if (inLair(w, e, M)) return 'DONE'; return w.get(e, 'Mover').path.length ? 'RUNNING' : 'FAIL'; },
    end(ctx, e, job) { const M = memoOf(ctx.w.get(e, 'Brain')); if (!job.ok || job.t > 2600) { M.lair = null; M.lairAt = ctx.tick + 400; } },
  },
  // Con ganas de romper y sin nada a la vista: camina por la isla, para el lado del humo si lo ve. Se le pasa andando (mutant-itch.js) o cuando da con un pueblo.
  MutantSeek: {
    label: 'Sale a buscar algo que romper',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = at(w, e), M = memoOf(w.get(e, 'Brain')); job.t = 0; job.ok = false;
      for (let k = 0; k < 3 && !job.ok; k++) { const q = seekSpot(w, grid, p, rng, (x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && grid.passable(X, Y, false) && !grid.lakeWet?.[Y * grid.w + X]; }); job.ok = !!q && goTo(ctx, e, Math.floor(q[0]), Math.floor(q[1]), { maxNodes: 9000 }); }
      if (job.ok) count(grid, 'mutanteBusca'); else giveUp(M);             // está encerrado: se queda con las ganas
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, M = memoOf(w.get(e, 'Brain')); if (!job.ok || ++job.t > 2600) return 'FAIL'; if (!raids(M, tick)) return 'DONE';
      if (job.t % 40 === 0 && prey(ctx, e, M, 60)) { M.wreckAt = tick; return 'DONE'; }
      return walking(ctx, e) ? 'RUNNING' : 'DONE';
    },
  },
  MutantRest: {
    label: 'Descansa en su lugar',
    start(ctx, e, job) { job.t = 0; job.seat = true; ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) { const n = ctx.w.get(e, 'Needs'); ctx.w.get(e, 'Brain').resting = true; n.energy = Math.min(1, n.energy + 0.0003); job.label = 'Solo en su lugar: no deja entrar a nadie'; return ++job.t < 320 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },
};
const nameOf = (w, o) => (w.has(o, 'Person') ? 'una persona' : aName(kindOf(w, o) ?? w.get(o, 'Critter')?.k));

// Cada paso, para el que no está mutando: lo que aplasta al andar.
export function trample(w, grid, e, tick, rng) {
  const p = at(w, e), m = w.get(e, 'Mover'), K = KIND[kindOf(w, e)], Z = size(w, e, tick); if (tick % 60 === e % 60) growUp(w, e, tick); if (!m.swim && !m.aloft && tick % 5 === e % 5) crushHomes(w, grid, e, p.x, p.y + 0.1, ...(K.foot ?? [1.3, 0.9]).map(v => v * Z), K.cause, kindOf(w, e), tick, rng);   // los nidos y las madrigueras (world/trampled.js)
  if (!m.path.length || m.swim || m.aloft || tick % (m.run ? 7 : 13)) return;
  burst(p.x, p.y + 0.3, 'dust', rng); if (!K.light) thud(grid, p.x, p.y, m.run ? 1.3 : 0.7); if (!K.light && flatten(grid, p.x, p.y + 0.4, 1.6, tick, rng, m.run ? 0.9 : 0.45)) count(grid, 'colosoPisa');
  const R = (K.light ? 0.9 : 1.8) * Z; for (let y = Math.floor(p.y - R * 0.89); y <= p.y + R * 0.89; y++) for (let x = Math.floor(p.x - R); x <= p.x + R; x++) {
    if (!grid.inside(x, y)) continue; const i = y * grid.w + x;
    if (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) { grid.farm[i] = FARM.ZONED; grid.growth[i] = 0; burst(x + 0.5, y + 0.4, 'grass', rng); count(grid, 'mutanteCultivo'); }
    else if (WALLS.has(grid.built[i])) { breakWall(grid, i, tick); burst(x + 0.5, y, 'wood', rng); burst(x + 0.5, y, 'dust', rng); }
  }
  for (const c of grid.critters ?? []) if (!c.gone && c.mi && (c.z ?? 0) < 0.2 && !c.under && !c.deep && !c.swim && !c.aloft && !(c.k === 'lizard' && c.s === 'den') && Math.hypot(c.x - p.x, c.y - p.y - 0.3) < 0.9 && rng() < 0.35) die(c, K.cause);   // al que queda debajo del pie
}
// Al que entra a su lugar le ruge, aunque esté descansando. Devuelve si hay alguien.
export function guardLair(w, grid, e, M, tick) {
  if (!M.lair || !inLair(w, e, M, 6) || tick < (M.warnAt ?? 0)) return false;
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (fair(w, e, o) && Math.hypot(at(w, o).x - M.lair[0], at(w, o).y - M.lair[1]) < LAIR) { M.warnAt = tick + 300; return true; }
  return false;
}
