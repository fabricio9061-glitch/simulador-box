// Ajolotes: viven en el fondo de los lagos de agua dulce. No llegan nunca solos: los pone quien juega, desde el menú, y si se extinguen no vuelven.
// Cómo son los de verdad (Ambystoma mexicanum), y qué se tomó de ahí (San Diego Zoo Wildlife Alliance y Animal Diversity Web):
// · Es solitario y muy quieto: de día descansa en el fondo, entre las plantas de la orilla, y de noche se mueve más. Camina por el fondo; apurado,
//   nada ondulando el cuerpo y la cola. Cada tanto sube a tragar aire, aunque respira por las branquias.
// · Come lo que agarra: larvas, renacuajos, alevines y peces chicos. Los siente por el olor y las ondas del agua, se arrima despacio, abre la boca de
//   golpe y los chupa. Con hambre se come a otro ajolote mucho más chico.
// · Cuando huele o siente a un cazador se queda duro, o se mete entre las plantas y casi no se mueve. Lo cazan la garza, el cocodrilo, la nutria y,
//   de chico, la trucha y el bagre.
// · Si le arrancan una pata, la punta de la cola o una branquia, le vuelve a crecer.
// · Se cortejan con una danza: dan vueltas uno alrededor del otro. El macho deja en el fondo un conito, y ella lo levanta si quiere. Después pega los
//   huevos de a uno en las plantas. Nadie los cuida: los peces se los comen. Las crías crecen solas, y nunca pierden las branquias.
import { whoK } from '../ai/who-scares.js?v=890';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatchTiny, tinyStep, tinyStage } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=890';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { scared, attacked, notices, fleeScale, mindOfC, die } from './critter-mind.js';
import { grew, ownHours } from '../ai/own-hours.js?v=890';
import { decide } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { bond } from '../ai/relations.js';
import { ate, taste, idOf } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { parSnap, wetIn, spot, swimTo, coastOn, FISH_SP } from './pond-life.js';
import { goTo } from './cold-shore.js';
import { leaves, fordStep, fordText, cameText } from './fish-cross.js';
import { lilyPads } from './lilies.js';
import { dryAir, blazing } from './desert.js';
import { deadEgg, layOdds, count as badCount } from './egg-fate.js';

const DAY = TICKS_PER_DAY, GROWN = 0.5 * YEAR, REGROW = 1.5 * DAY;
export const HATCH = 0.5 * DAY;                                           // de verdad son dos o tres semanas; un año del juego dura ocho días
const PARCH = 600, DEAD = 1000;                                           // fuera del agua: desde cuándo le hace daño (unas cuatro horas del juego) y cuándo se seca del todo
const WALK = 0.0065, CREEP = 0.004, SWIM = 0.02, DART = 0.065, CRAWL = 0.005;
export const GULP = 80, DANCE = 420;                                      // lo que tarda en subir a tragar aire y bajar, y lo que dura la danza
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const freshAt = (grid, x, y) => { const i = tileOf(grid, x, y), L = i >= 0 && grid.lakeWet?.[i] ? grid.lakes[grid.lakeId[i]] : null; return L && !L.sea ? L : null; };
const edge = (grid, x, y) => { const i = tileOf(grid, x, y); return i >= 0 && grid.lakeRank?.[i] <= 1; };
const shaded = (grid, x, y) => lilyPads(grid).some(p => Math.abs(p.x - x) < 0.35 && Math.abs(p.y - y) < 0.3);
const leafy = (grid, x, y) => edge(grid, x, y) || shaded(grid, x, y);      // las plantas de la orilla, o abajo de un nenúfar
const dark = env => env.hour >= 19 || env.hour < 6;
export const newAxolotl = (L, sex, x, y, rng, extra = {}) => being({ k: 'axolotl', L: L?.id, x, y, z: 0, s: 'rest', t: Math.floor(rng() * 120), face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, sz: 1, tone: 'ww', ...extra });
const mates = (grid, o) => onesOf(grid, 'axolotl').filter(c => c !== o && c.k === 'axolotl' && !c.gone && c.L === o.L);
export const axoUnder = (grid, c) => c.k === 'axolotl' && !c.aloft && c.s !== 'land' && !!grid.lakeWet?.[tileOf(grid, c.x, c.y)];

// El color sale de los dos genes que hereda, uno de cada padre: oscuro (w) tapa a todos, después negro (b), dorado (d) y rosado (r).
const RANK = 'wbdr';
export const coatOf = c => { const t = c.tone ?? 'ww'; return RANK.indexOf(t[0]) <= RANK.indexOf(t[1]) ? t[0] : t[1]; };
export const COAT = { w: 'oscuro, del color del barro', b: 'negro', d: 'dorado', r: 'rosado' };
const MIX = ['wr', 'rr', 'wd', 'dr', 'rr', 'bb', 'wb', 'dd'];

// ---- lo que le falta y le está creciendo: c.limb = [qué, cuándo lo perdió] (0 a 3: patas; 4: punta de la cola; 5: branquias) ----
export const PART = ['una pata de adelante', 'una pata de adelante', 'una pata de atrás', 'una pata de atrás', 'la punta de la cola', 'las branquias de un lado'];
export const regrown = (c, tick) => (c.limb ? Math.max(0, Math.min(1, (tick - c.limb[1]) / REGROW)) : 1);
const pace = (c, tick) => (c.limb && c.limb[0] < 5 ? 0.6 + 0.4 * regrown(c, tick) : 1) * (0.55 + 0.45 * (c.sz ?? 1));
// Lo mordieron. A veces el cazador se queda con un pedazo y él se escapa. true: se salvó.
export function axoSlips(grid, c, from, tick, rng) {
  if (c.limb || (c.sz ?? 1) < 0.4 || rng() > 0.35) return false;
  c.limb = [Math.floor(rng() * 6), tick]; c.vh = Math.max(0.3, (c.vh ?? 1) - 0.3); count(grid, 'ajolotePierde'); axolotlScare(grid, rng, c, from, tick); return true;
}
// ¿Lo puede ver un cazador? Duro entre las plantas, no; pero el recién nacido todavía no sabe esconderse, y casi todos se pierden ahí.
export const axoHidden = c => (!!c.cam && (c.sz ?? 1) > 0.4) || c.s === 'land' || !!c.em;

// ---- los huevos: { x, y, L, at, n, par, tones } en critterState.axoEggs. Y el conito del macho: axoCones, { x, y, L, at } ----
export const eggsOf = grid => grid.critterState?.axoEggs ?? [];
export const conesOf = grid => grid.critterState?.axoCones ?? [];
export const axoEggAt = (e, k) => { const a = k * 2.4 + (e.x * 7 + e.y * 3) % 6, d = 0.06 * Math.sqrt(k + 0.5); return [e.x + Math.cos(a) * d * 1.5, e.y + Math.sin(a) * d]; };
export const axoEggAge = (e, tick) => Math.max(0, Math.min(1, (tick - e.at) / HATCH));
export function roeBeside(grid, c, r) { return eggsOf(grid).find(e => e.n > 0 && e.L === c.L && gap(e, c) < r) ?? null; }
export function axoEggsTick(grid, rng, list, tick) {
  const cs = grid.critterState; if (!cs) return;
  if (cs.axoCones?.length) cs.axoCones = cs.axoCones.filter(q => tick - q.at < 600);
  if (!cs.axoEggs?.length) return;
  const before = list.length;
  cs.axoEggs = cs.axoEggs.filter(e => {
    const L = grid.lakes[e.L]; if (!(e.n > 0) || !L) return false;
    if (!wetIn(grid, L, e.x, e.y)) return (e.dry = (e.dry ?? 0) + 20) < 400;   // bajó el agua: se secan
    if (tick - e.at < HATCH) return true;
    for (let k = 0; k < e.n; k++) {
      if (deadEgg(e, k)) { badCount(grid, 'rot'); continue; }                 // el blanco, con moho: ese no nace
      const q = axoEggAt(e, k), p = wetIn(grid, L, q[0], q[1]) ? q : [e.x, e.y], g = e.tones ?? ['ww', 'ww'], tone = g[0][rng() < 0.5 ? 0 : 1] + g[1][rng() < 0.5 ? 0 : 1];
      list.push(hatchTiny(newAxolotl(L, rng() < 0.5 ? 'M' : 'F', p[0], p[1], rng, { young: true, sz: 0.22, vf: 0.8, born: tick, tone, ...(e.par ? { par: e.par } : {}) }), tick, k)); count(grid, 'ajoloteNace');
    }
    return false;
  });
  const born = list.length - before;
  if (born) cs.axoNews = born === 1 ? 'Nació un ajolote del huevo pegado a una planta' : 'Nacieron ajolotes: salieron de los huevos pegados en las plantas y se arreglan solos';
}

// ---- qué hay para comer ----
const long = c => (c.k === 'axolotl' ? 0.9 * (c.sz ?? 1) : FISH_SP[c.sp ?? 0].len * (c.sz ?? 1));
const MEAL = c => (c.k === 'maggot' || c.k === 'wriggler' ? 0.08 : c.k === 'nymph' ? 0.16 : c.k === 'tadpole' ? 0.28 : 0.2 + long(c) * 0.7);
function shun(o, c, tick, t = 500) { if (c?.e == null) return; const S = (o.shun ??= []); S.push(c.e, tick + t); if (S.length > 12) S.splice(0, 2); }
const shunned = (o, c, tick) => { const S = o.shun; if (S) for (let i = 0; i < S.length; i += 2) if (S[i] === c.e && tick < S[i + 1]) return true; return false; };
// Ve poco: siente a los que se mueven, y a los quietos casi solo cuando los tiene encima.
function findPrey(grid, o, P, r, tick) {
  if (!P) return null; const sz = o.sz ?? 1; let best = null, top = 0;
  const look = (c, id, ease, reach = r) => { if (c.gone || c.em || shunned(o, c, tick)) return; const d = gap(c, o); if (d > reach) return; const v = taste(o, id) * ease * (0.5 + huntSkill(o, id, 0.5)) / (1 + d); if (v > top) { top = v; best = c; } };
  for (const b of P.grubs ?? []) if (sz > 0.4 || b.k === 'maggot' || b.k === 'wriggler' || (b.g ?? 0) < 0.4) look(b, b.k, b.k === 'nymph' ? 1 : 0.8, b.s === 'hang' || b.s === 'lurk' ? r * 0.6 : r);
  if (sz > 0.4) for (const t of P.tad) look(t, 'tadpole', 1.1);
  for (const f of P.fish) if (long(f) < 0.5 * sz) look(f, (f.sz ?? 1) < 0.5 ? 'alevines' : idOf(f), 0.9);
  // Entre ellos: el grande con hambre se traga a los recién nacidos, y las crías amontonadas se muerden entre hermanas. Por eso de cada puesta llegan pocas.
  const vf = o.vf ?? 1, L = grid.lakes?.[o.L], tight = L ? Math.min(1, Math.max(0, crowdOf(grid, L, mates(grid, o)) - 0.6)) : 0;   // amontonados se muerden con menos hambre
  if (vf < (o.young ? 0.85 : 0.75) + 0.18 * tight) for (const c of mates(grid, o)) if ((c.sz ?? 1) < sz * 0.5 ? !c.cam || c.sz < 0.4 : o.young && sz < 0.7 && c.young && (c.sz ?? 1) <= sz * 1.15) look(c, 'axolotl', 0.6 + 0.6 * tight, c.cam ? 0.6 : 1.2);
  return best;
}

// ---- qué quiere hacer ----
const rest = (o, t, cam = false) => { o.s = 'rest'; o.t = t; o.cam = cam; o.prey = o.with = o.then = null; };
function go(o, p, then, fast = false, t = 900) { if (!p) return false; o.s = fast ? 'swim' : 'walk'; [o.tx, o.ty] = p; o.then = then; o.t = t; o.cam = false; return true; }
function leafSpot(grid, L, rng, o, r = 4) {                               // el escondite más cerca: las plantas de la orilla o un nenúfar
  let best = null, bd = 1e9; for (let k = 0; k < 12; k++) { const p = spot(grid, L, rng, o.x, o.y, r, true); if (p && leafy(grid, p[0], p[1])) { const d = Math.hypot(p[0] - o.x, p[1] - o.y) + ([[0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]].every(([x, y]) => wetIn(grid, L, p[0] + x, p[1] + y)) ? 0 : 3); if (d < bd) { bd = d; best = p; } } } return best;
}
const wetN = (grid, L) => { const T = grid.tickNow ?? 0; if (L._axoT == null || T - L._axoT > 600 || T < L._axoT) { Object.defineProperty(L, '_axoT', { value: T, writable: true, configurable: true, enumerable: false }); let n = 0; for (const i of L.tiles) if (grid.lakeWet[i]) n++; Object.defineProperty(L, '_axoN', { value: n, writable: true, configurable: true, enumerable: false }); } return L._axoN; };
export const axoRoom = (grid, L) => Math.max(wetN(grid, L) < 6 ? 3 : 4, Math.min(12, Math.round(wetN(grid, L) / 9)));   // con cuántos grandes siente que el lago ya está lleno: no junta ganas de tener cría
// Qué tan lleno siente el lago, contándose: los grandes pesan uno y las crías, un tercio, porque también son bocas.
const crowdOf = (grid, L, others) => others.reduce((n, c) => n + (c.young ? 0.35 : 1), 1) / axoRoom(grid, L);
const ready = (c, tick) => !c.young && !c.due && tick > (c.wooed ?? 0) && (c.vf ?? 0) > 0.45 && (c.vh ?? 1) > 0.6 && !breedBlockC(c) && !['flee', 'land', 'ford', 'lay', 'dance'].includes(c.s);
function think(grid, rng, o, L, P, tick, env) {
  const night = ownHours(o, env, 19, 6), vf = o.vf ?? 1, m = mindOfC(o), all = mates(grid, o);
  if (o.due && tick >= o.due) { const p = leafSpot(grid, L, rng, o, 5) ?? spot(grid, L, rng, o.x, o.y, 2, true); if (go(o, p, 'lay')) return; }
  if (leaves(grid, rng, o, tick, L, P)) { o.cam = false; return; }        // se abrió un paso con la crecida (fish-cross.js)
  let mate = null; const crowd = crowdOf(grid, L, all);
  if (o.sex === 'M' && crowd < 1 && ready(o, tick)) for (const f of all) if (f.sex === 'F' && ready(f, tick) && gap(f, o) < 9 && (!mate || gap(f, o) < gap(mate, o))) mate = f;
  const food = vf < 0.92 ? findPrey(grid, o, P, 2.6, tick) : null, alone = all.some(c => gap(c, o) < 0.7 && !c.young);
  const want = decide(o, tick, rng, { can: ['Hunt', 'Eat', 'Rest', 'Explore', ...(night ? [] : ['Sleep']), ...(mate ? ['Court'] : [])], night: !night, prey: food ? 1 - Math.min(1, gap(food, o) / 4) : 0, huntBelow: 0.92,
    scale: { Explore: night ? 1.5 : 0.35, Eat: food ? 0.2 : night ? 1 : 0.55, Rest: night ? 0.7 : 1.3 }, add: food ? { Hunt: 0.15 } : {}, extra: { ...(mate ? { Court: (night ? 0.6 : 0.35) * (1 - crowd * 0.5) + m.bold * 0.25 } : {}) } });
  if (want === 'Hunt' && food) { o.s = 'stalk'; o.prey = food; o.t = 500; o.cam = false; return; }
  if (want === 'Court' && mate) { o.s = 'court'; o.with = mate; o.t = 900; o.cam = false; return; }
  if (want === 'Rest' || want === 'Sleep') { if (leafy(grid, o.x, o.y) && !alone) rest(o, 260 + Math.floor(rng() * 420), true); else if (!go(o, leafSpot(grid, L, rng, o), 'hide')) rest(o, 200); return; }   // le gusta estar solo: si hay otro pegado, se corre
  const back = o.fx != null && want === 'Eat' && rng() < 0.4 ? spot(grid, L, rng, o.fx, o.fy, 1, false) : null;   // donde comió la última vez
  if (!go(o, back ?? spot(grid, L, rng, o.x, o.y, want === 'Eat' ? 4 : 2.5, rng() < 0.4), 'sniff', want === 'Eat' && vf < 0.4)) rest(o, 160);
}

// Nadie se encima: el que está pegado a otro se corre, y el que quedó contra la orilla se mete un poco más, para no asomar la cola en el pasto.
function room(grid, o, L, tick) {
  if (['dance', 'court', 'stalk', 'ford'].includes(o.s) || (o.em && tinyStage(o, tick)?.[0] !== 'rest')) return;
  let dx = 0, dy = 0; const m = 0.12 + 0.2 * (o.sz ?? 1);
  for (const c of mates(grid, o)) { const d = gap(c, o), r = 0.2 + 0.13 * ((c.sz ?? 1) + (o.sz ?? 1)); if (d < r && c.s !== 'dance' && !(c.em && tinyStage(c, tick)?.[0] !== 'rest')) { const a = d > 0.01 ? Math.atan2(o.y - c.y, o.x - c.x) : (o.e ?? 0); dx += Math.cos(a); dy += Math.sin(a); } }
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!wetIn(grid, L, o.x + x * m, o.y + y * m) && wetIn(grid, L, o.x - x * m, o.y - y * m)) { dx -= x; dy -= y; }
  const h = Math.hypot(dx, dy); if (h > 0.05 && wetIn(grid, L, o.x + dx / h * 0.014, o.y + dy / h * 0.014)) { o.x += dx / h * 0.014; o.y += dy / h * 0.014; }
}
export function axolotlStep(w, grid, rng, o, tick, env) {
  const L = grid.lakes?.[o.L];
  if (o.s === 'ford' && L) { fordStep(grid, o, tick, L, swimTo, (l, x, y) => wetIn(grid, l, x, y)); if (o.s === 'swim') { o.then = null; o.t = 0; if (o.crossAt === tick) count(grid, 'ajoloteCruza'); } return; }
  const here = freshAt(grid, o.x, o.y);
  if (!here) { ashore(grid, rng, o, tick, env); return; }
  if (o.L !== here.id || o.s === 'land' || o.s === 'flop') { o.L = here.id; if (o.s === 'land' || o.s === 'flop') burst(o.x, o.y, 'splash'); o.way = null; rest(o, 40); }
  if (o.dry > 0) o.dry = Math.max(0, o.dry - 4);                            // otra vez en el agua: la piel se le va mojando
  const P = env.pond?.get(here.id), T = tick + (o.e ?? 0);
  if (T % 4 === 0) room(grid, o, here, tick);
  if (o.em) { if (tinyStep(o, tick, !!P?.hunted?.get(o))) return; rest(o, 60, true); }
  if (o.limb && tick - o.limb[1] > REGROW) { o.limb = undefined; count(grid, 'ajoloteRecupera'); }
  if (T % 8 === 0 && o.s !== 'flee' && alarm(w, grid, rng, o, here, P, tick, env)) return;
  if (tick > (o.airAt ??= tick + Math.floor(rng() * 0.2 * DAY)) && (o.s === 'walk' || o.s === 'rest') && !(o.menace > tick)) { o.s = 'gulp'; o.t = GULP; o.cam = false; o.airAt = tick + (0.1 + rng() * 0.15) * DAY; return; }
  const v = pace(o, tick);
  switch (o.s) {
    case 'walk': case 'swim': {
      if (T % 20 === 0 && o.then === 'sniff' && (o.vf ?? 1) < 0.85) { const c = findPrey(grid, o, P, 1.6, tick); if (c) { o.s = 'stalk'; o.prey = c; o.t = 400; return; } }
      if (o.halt > 0 && o.s === 'walk') { o.halt--; coastOn(grid, here, o); return; } if (o.s === 'walk' && rng() < 0.008) { o.halt = 20 + Math.floor(rng() * 60); return; }   // anda un poco, se queda, sigue
      if (!swimTo(grid, here, o, o.tx, o.ty, (o.s === 'swim' ? SWIM : WALK) * v) && --o.t > 0) return;
      const then = o.then; o.then = null;
      if (then === 'lay') { o.s = 'lay'; o.t = 60; o.eggs = o.clutch = null; return; }
      if (then === 'hide') { rest(o, 240 + Math.floor(rng() * 400), leafy(grid, o.x, o.y)); return; }
      rest(o, 30 + Math.floor(rng() * 90)); return;
    }
    case 'gulp': if (o.t === GULP / 2) { env.rings?.push([o.x, o.y]); count(grid, 'ajoloteAire'); } if (--o.t <= 0) rest(o, 40); return;
    case 'stalk': stalk(grid, rng, o, here, tick, v); return;
    case 'eat': coastOn(grid, here, o); if (--o.t <= 0) rest(o, 50 + Math.floor(rng() * 80)); return;
    case 'court': court(grid, rng, o, here, tick, v); return;
    case 'dance': dance(grid, rng, o, here, tick, v); return;
    case 'lay': lay(grid, rng, o, here, tick); return;
    case 'flee': if (!swimTo(grid, here, o, o.tx, o.ty, DART * (0.5 + 0.5 * v), true) && --o.t > 0) return; o.menace = tick + 500; rest(o, 320 + Math.floor(rng() * 200), leafy(grid, o.x, o.y)); return;
  }
  if (o.s !== 'rest') { rest(o, 30); return; }
  coastOn(grid, here, o);
  if (T % 40 === 0 && (o.vf ?? 1) < 0.75 && !(o.menace > tick)) { const e = roeBeside(grid, o, 0.45); if (e && rng() < 0.4) { e.n--; fed(o, 0.08 / Math.max(0.35, o.sz ?? 1)); o.s = 'eat'; o.t = 30; o.meal = 'huevas'; o.cam = false; count(grid, 'ajoloteComeHuevo'); return; } }   // un huevo pegado al lado también es comida, sea de quien sea
  if (o.cam && T % 40 === 0 && (o.vf ?? 1) < 0.8 && !(o.menace > tick)) { const c = findPrey(grid, o, P, 0.8, tick); if (c) { o.s = 'stalk'; o.prey = c; o.t = 200; o.cam = false; return; } }   // le pasó por delante
  if (--o.t <= 0) think(grid, rng, o, here, P, tick, env);
}
// Se arrima despacio por el fondo y, a tiro, abre la boca de golpe y lo chupa.
function stalk(grid, rng, o, L, tick, v) {
  const c = o.prey; if (!c || c.gone || c.L !== o.L || !wetIn(grid, L, c.x, c.y) || --o.t <= 0) { if (c && !c.gone) shun(o, c, tick); rest(o, 40); return; }
  const d = gap(o, c), bite = 0.2 + 0.12 * (o.sz ?? 1);
  if (d > bite) { swimTo(grid, L, o, c.x, c.y, (d > 1.4 ? SWIM : d < 0.6 ? CREEP * 2.5 : WALK * 1.6) * v, d < 0.6); return; }
  const id = c.k === 'pfish' && (c.sz ?? 1) < 0.5 ? 'alevines' : idOf(c); o.prey = null; o.hx = (c.x - o.x) / (d || 1); o.hy = (c.y - o.y) / (d || 1);
  if (rng() < Math.max(0.35, Math.min(0.85, huntSkill(o, id, 0.6)))) {
    const mf = Math.min(1, MEAL(c) / Math.max(0.35, o.sz ?? 1));
    if (c.k === 'axolotl' && ((c.sz ?? 1) >= 0.3 || (o.sz ?? 1) < 0.6) && !c.limb && rng() < 0.6) { c.limb = [Math.floor(rng() * 6), tick]; c.vh = Math.max(0.2, (c.vh ?? 1) - 0.2); count(grid, 'ajoloteMordisco'); axolotlScare(grid, rng, c, o, tick); fed(o, 0.06); o.s = 'eat'; o.t = 30; o.meal = id; return; }   // entre ellos se mordisquean las patas
    die(c, 'ajolote'); fed(o, mf); ate(o, id, true, mf); learnHunt(o, id, true); o.fedAt = tick; o.fx = o.x; o.fy = o.y; o.meal = id; o.s = 'eat'; o.t = 45; count(grid, c.k === 'axolotl' ? 'ajoloteCanibal' : 'ajoloteCaza'); return;
  }
  learnHunt(o, id, false); ate(o, id, false); shun(o, c, tick, 200); if (c.k === 'pfish' || c.k === 'tadpole') { const a = Math.atan2(c.y - o.y, c.x - o.x); c.s = 'flee'; c.prey = null; c.t = 40; c.tx = c.x + Math.cos(a) * 1.5; c.ty = c.y + Math.sin(a) * 1.5; attacked(c, o.x, o.y, tick, 'axolotl'); }
  rest(o, 50);
}

// ---- la danza ----
function court(grid, rng, o, L, tick, v) {
  const f = o.with; if (!f || f.gone || f.L !== o.L || !ready(f, tick) || --o.t <= 0) { rest(o, 80); o.wooed = tick + 0.3 * DAY; return; }
  if (gap(f, o) > 0.55) { swimTo(grid, L, o, f.x, f.y, WALK * 1.7 * v); return; }
  if (rng() > 0.25 + 0.4 * (f.vf ?? 1) + 0.3 * mindOfC(f).social) { o.wooed = tick + 0.5 * DAY; f.cam = false; go(f, spot(grid, L, rng, f.x, f.y, 3, false), null); rest(o, 100); count(grid, 'ajoloteNoQuiere'); return; }   // ella decide, y esta vez se va
  const X = (o.x + f.x) / 2, Y = (o.y + f.y) / 2; for (const [c, q] of [[o, f], [f, o]]) { c.s = 'dance'; c.with = q; c.t = DANCE; c.prey = c.then = null; c.cam = false; c.cx = X; c.cy = Y; }
  count(grid, 'ajoloteDanza');
}
function dance(grid, rng, o, L, tick, v) {
  const q = o.with; if (!q || q.gone || q.s !== 'dance' || q.with !== o) { rest(o, 60); return; }
  o.t--; if (o.sex === 'F') { if (o.t <= 0) { const c = conesOf(grid).find(z => z.L === o.L && gap(z, o) < 0.35); if (c) taken(grid, rng, o, q, c, tick); else { rest(o, 60); o.wooed = tick + 0.3 * DAY; } return; } }
  else if (o.t <= 0) { o.wooed = tick + 1.2 * DAY; rest(o, 90); return; }
  const u = 1 - o.t / DANCE; let tx, ty;
  if (u < 0.7) { const a = u * 22 + (o.sex === 'F' ? Math.PI : 0) + (o.cx * 3) % 6, r = 0.3; tx = o.cx + Math.cos(a) * r; ty = o.cy + Math.sin(a) * r * 0.9; }   // en ronda, cada uno con el hocico en la cola del otro
  else if (o.sex === 'M') {   // deja un conito, avanza un poco moviendo la cola, deja otro, y ella lo sigue (de verdad deja de 5 a 25)
    const k = Math.floor((u - 0.7) / 0.05); if (k < 5 && (o.got ?? 0) <= k) { o.got = k + 1; (grid.critterState.axoCones ??= []).push({ x: o.x, y: o.y, L: o.L, at: tick }); let h = Math.atan2(o.hy ?? 0, o.hx ?? 1) + (rng() - 0.5) * 0.8; for (let n = 0; n < 8 && !wetIn(grid, L, o.x + Math.cos(h) * 0.35, o.y + Math.sin(h) * 0.35); n++) h += 0.8; o.tx = o.x + Math.cos(h) * 0.35; o.ty = o.y + Math.sin(h) * 0.35; } tx = o.tx; ty = o.ty; }
  else { const c = conesOf(grid).filter(z => z.L === o.L && tick - z.at < DANCE).sort((a, b) => gap(a, o) - gap(b, o))[0]; tx = c?.x ?? q.x; ty = c?.y ?? q.y; }
  if (o.sex === 'M' && u < 0.7) o.got = undefined;
  if (Math.hypot(tx - o.x, ty - o.y) > 0.04) swimTo(grid, L, o, tx, ty, WALK * 1.6 * Math.max(0.8, v), true); else coastOn(grid, L, o);
}
function taken(grid, rng, f, m, cone, tick) {                             // levanta el conito: va a tener huevos
  const cs = grid.critterState; cs.axoCones = cs.axoCones.filter(z => z !== cone); f.due = tick + (0.3 + rng() * 0.3) * DAY; f.sireSnap = JSON.stringify(parSnap(m) ?? null); f.fruit = m.tone; f.wooed = tick + (0.8 + rng() * 0.4) * YEAR; bond(f, m, tick); count(grid, 'ajolotePareja'); rest(f, 90);
}
function lay(grid, rng, o, L, tick) {
  if (--o.t > 0) { coastOn(grid, L, o); return; }
  const cs = grid.critterState; let e = o.eggs != null ? (cs.axoEggs ?? []).find(q => q.id === o.eggs) : null;
  if (!e) { const mom = parSnap(o), dad = o.sireSnap ? JSON.parse(o.sireSnap) : null; e = { id: cs.axoEggId = (cs.axoEggId ?? 0) + 1, x: o.x + (o.hx ?? 1) * 0.12, y: o.y + (o.hy ?? 0) * 0.12, L: L.id, at: tick, n: 0, dud: layOdds('axolotl', o), par: mom ? [mom, dad ?? mom] : null, tones: [o.tone ?? 'ww', o.fruit ?? o.tone ?? 'ww'] }; if (!wetIn(grid, L, e.x, e.y)) { e.x = o.x; e.y = o.y; } (cs.axoEggs ??= []).push(e); o.eggs = e.id; // Cuántos junta su cuerpo: menos si viene flaca o si el lago ya está lleno.
    o.clutch = Math.max(3, Math.round((4 + rng() * 3) * (0.6 + 0.4 * (o.vf ?? 1)) * (1.15 - 0.5 * Math.min(1, crowdOf(grid, L, mates(grid, o)))))); }
  e.n++; o.clutch--; o.t = 28; o.vf = Math.max(0.1, (o.vf ?? 1) - 0.008);   // de a uno
  if (o.clutch > 0) return;
  o.due = undefined; o.sireSnap = o.fruit = undefined; o.eggs = undefined; o.clutch = undefined; count(grid, 'ajolotePone'); cs.axoNews = 'Una ajolote pegó sus huevos, de a uno, en las plantas de la orilla'; rest(o, 120, true);
}

// ---- cuando algo lo asusta ----
const BITERS = new Set([1, 11]);                                          // la trucha y el bagre: a los chicos se los tragan
function alarm(w, grid, rng, o, L, P, tick, env) {
  let m = null, bd = 9, name = null; const sz = o.sz ?? 1, see = (c, d, k, seen) => { if (d < bd && notices(w, o, seen ?? { x: c.x, y: c.y, k, noise: 1.2 }, d, false)) { bd = d; m = c; name = k; } };
  const hunter = P?.hunted?.get(o); if (hunter) see(hunter, gap(hunter, o) * 0.6, idOf(hunter));
  if (sz < 0.6) for (const f of P?.fish ?? []) if (BITERS.has(f.sp) && long(f) > long(o) * 1.6) { const d = gap(f, o); if (d < 1.6) see(f, d + 0.4, idOf(f)); }
  if (sz < 0.5) for (const c of mates(grid, o)) if (c.prey === o && gap(c, o) < 0.9) see(c, gap(c, o), 'axolotl');
  for (const k of ['heron', 'caiman']) for (const c of onesOf(grid, k)) if (c.k === k && !c.gone && !c.young && (c.z ?? 0) < 0.4 && Math.abs(c.x - o.x) < 2.6 && Math.abs(c.y - o.y) < 2.6 && !['bask', 'roost', 'nest'].includes(c.s)) see(c, gap(c, o), k);
  for (const c of ottersIn(w, grid, tick)) { const d = gap(c, o); if (d < 3) see(c, d * 0.8, 'otter', { x: c.x, y: c.y, k: 'otter', noise: 2 }); }
  if (!m) return false;
  const near = bd < (m.prey === o || m.prey?.c === o ? 1.3 : 0.7) * fleeScale(o, tick) * whoK(o, m, tick), safe = leafy(grid, o.x, o.y);
  if (near && !(safe && o.cam && bd > 0.35)) { scared(o, m.x, m.y, tick, name, 0.4); bolt(grid, rng, o, L, m); return true; }
  if (o.s === 'dance' || o.s === 'lay') return false;
  if (o.cam) { o.menace = tick + 200; o.t = Math.max(o.t, 60); return true; }
  if (tick < (o.calmAt ?? 0)) return false;                               // hace un rato que está ahí y no pasa nada: sigue con lo suyo
  scared(o, m.x, m.y, tick, name, 0.2); o.calmAt = tick + 500; o.menace = tick + 200;
  if (safe) { rest(o, 160, true); return true; }
  return go(o, leafSpot(grid, L, rng, o, 3), 'hide', true, 300);         // se mete entre las plantas
}
const OT = new WeakMap();                                                  // las nutrias que andan nadando (animales grandes: ai/otters.js), miradas cada 10 pasos
function ottersIn(w, grid, tick) {
  const m = OT.get(grid), T = Math.floor(tick / 10); if (m?.T === T) return m.out; const out = [];
  if (w) for (const e of w.query('Species', 'Brain', 'Position')) if (w.get(e, 'Species').id === 'otter' && w.get(e, 'Brain').sw) { const p = w.get(e, 'Position'); out.push({ x: p.x, y: p.y, k: 'otter' }); }
  OT.set(grid, { T, out }); return out;
}
function bolt(grid, rng, o, L, from) {
  let best = null, top = -1e9; for (let k = 0; k < 10; k++) { const p = spot(grid, L, rng, o.x, o.y, 3, k % 2 === 0); if (!p) continue; const v = Math.hypot(p[0] - from.x, p[1] - from.y) + (leafy(grid, p[0], p[1]) ? 1.2 : 0) - (Math.hypot(p[0] - from.x, p[1] - from.y) < Math.hypot(p[0] - o.x, p[1] - o.y) ? 2 : 0); if (v > top) { top = v; best = p; } }
  Object.assign(o, { s: 'flee', t: 90, prey: null, with: null, then: null, cam: false, halt: 0 }); if (best) [o.tx, o.ty] = best;
}
export function axolotlScare(grid, rng, o, from, tick) {
  attacked(o, from.x, from.y, tick, from.k === 'pfish' ? idOf(from) : from.k ?? null); const L = freshAt(grid, o.x, o.y); if (!L || o.s === 'land' || o.em) return; o.L = L.id; bolt(grid, rng, o, L, from);
}

// En tierra, o en el mar: se arrastra hasta el agua dulce más cercana. Con la piel seca no aguanta mucho, y la sal le quema.
const SMELLS = 14;                                                       // desde cuántas casillas huele el agua
export const parched = c => Math.max(0, Math.min(1, ((c.dry ?? 0) - PARCH) / (DEAD - PARCH)));   // 0: aguanta bien · 1: se secó del todo
export const dryness = c => Math.max(0, Math.min(1, (c.dry ?? 0) / DEAD));
const muddy = (grid, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = tileOf(grid, x + dx, y + dy); if (i >= 0 && grid.lakeWet?.[i] && !grid.lakes[grid.lakeId[i]]?.sea) return true; } return false; };
function ashore(grid, rng, o, tick, env) {
  if (o.s !== 'land') { o.s = 'land'; o.t = 0; o.prey = o.with = o.then = null; o.way = null; o.cam = false; o.z = 0; o.dry ??= 0; o.em = null; }
  const salt = !!grid.lakeWet?.[tileOf(grid, o.x, o.y)], rain = grid.weather === 'rain';
  // Con la piel mojada (lluvia, o el barro de la orilla) aguanta más, pero las branquias no le sirven en el aire: tampoco vive afuera. El sol del desierto lo seca en un rato.
  const damp = rain ? 0.35 : muddy(grid, o.x, o.y) ? 0.45 : 1;
  o.dry = (o.dry ?? 0) + (salt ? 1.5 : damp * dryAir(grid, o.x, o.y, dark(env)) * (blazing(grid, o.x, o.y, env.hour) ? 1.6 : 1));
  const q = parched(o); o.vw = Math.max(0.05, 1 - o.dry / DEAD); if (q > 0) o.vh = Math.min(o.vh ?? 1, 1 - q);
  if (q >= 1) { count(grid, 'ajoloteSeco'); die(o, salt ? 'agua salada' : 'fuera del agua'); return; }
  if (--o.t <= 0) {
    o.t = 400; let bd = SMELLS; o.goal = null;
    for (const L of grid.lakes ?? []) { if (L.sea || L.level <= 0.5) continue; for (const i of L.tiles) if (grid.lakeWet[i]) { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; o.goal = 1; o.tx = x; o.ty = y; } } }
  }
  if (!o.goal) {                                                          // no huele agua cerca: prueba para un lado, y después para otro
    const a = rng() * 6.283; for (let k = 0; k < 8; k++) { const x = o.x + Math.cos(a + k * 0.8) * 3, y = o.y + Math.sin(a + k * 0.8) * 3; if (grid.inside(Math.floor(x), Math.floor(y))) { o.goal = 2; o.tx = x; o.ty = y; break; } }
    if (!o.goal) return;
  }
  if (o.halt > 0) { o.halt--; return; } if (rng() < 0.004 + 0.012 * o.dry / DEAD) { o.halt = 20 + Math.floor(rng() * 50); return; }   // se cansa: se arrastra, para, sigue. Cuanto más seco, más para
  const d = Math.hypot(o.tx - o.x, o.ty - o.y), v = CRAWL * pace(o, tick) * (1 - 0.4 * parched(o));
  if (o.goal === 2 && d < 0.4) { o.t = 0; return; }
  if (d < 1.5 && o.goal === 1) { o.hx = (o.tx - o.x) / (d || 1); o.hy = (o.ty - o.y) / (d || 1); o.face = o.hx >= 0 ? 1 : -1; o.x += o.hx * v; o.y += o.hy * v; return; }
  if (goTo(grid, o, o.tx, o.ty, v, SWIM) === 'lost') o.t = 120;
}

// ---- una vez por día ----
export function axolotlDay(grid, list, tick, cs) {
  for (const c of list) if (c.k === 'axolotl' && c.young && !c.gone) { c.sz = Math.min(1, (c.sz ?? 0.22) + grew(c, 0.22, GROWN)); if (c.sz >= 0.99) { c.young = false; c.sz = 1; count(grid, 'ajoloteCrece'); } }
  const n = cs.axoNews ?? null; cs.axoNews = null; return n;
}
// Lo pone quien juega. Es la única manera de que haya ajolotes.
export function releaseAxolotl(grid, x, y, rng, tick) {
  const near = onesOf(grid, 'axolotl').filter(c => c.k === 'axolotl' && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length <= near.filter(c => c.sex === 'M').length ? 'F' : 'M', L = freshAt(grid, x + 0.5, y + 0.5);
  const tone = MIX[(near.length + Math.floor(rng() * 2)) % MIX.length], o = newAxolotl(L, sex, x + 0.3 + rng() * 0.4, y + 0.3 + rng() * 0.4, rng, { tone, vf: 0.7, t: 40, born: tick - Math.floor((0.7 + rng() * 1.5) * YEAR), out: 1 });
  if (!L) { o.s = 'land'; o.t = 0; } grid.critters.push(o); count(grid, 'ajoloteSuelto');
  if (L) return `Un ajolote ${COAT[coatOf(o)]}: de día se esconde entre las plantas del fondo y de noche sale a cazar larvas y renacuajos`;
  return !grid.lakes?.some(q => !q.sea && q.level > 0.5) ? 'Los ajolotes viven en lagos de agua dulce, y en este mapa no hay ninguno' : grid.lakeWet?.[tileOf(grid, x + 0.5, y + 0.5)] ? 'Un ajolote en el mar: la sal le hace mal y busca agua dulce' : 'Un ajolote fuera del agua: se le va secando la piel. Si no encuentra un lago a tiempo, se muere';
}

// ---- la ficha ----
const THING = { wriggler: 'una larva de mosquito', maggot: 'una larva', nymph: 'una cría de libélula', tadpole: 'un renacuajo', alevines: 'un alevín', axolotl: 'otro ajolote', huevas: 'un huevo de ajolote' };
export function axolotlDoing(grid, c, tick = 0) {
  if (c.s === 'ford') return fordText(grid, c);
  if (c.s === 'rest') return c.menace > tick ? 'duro entre las plantas: sintió a un cazador' : c.cam ? (c.want === 'Sleep' ? 'durmiendo en el fondo, entre las plantas' : 'quieto en el fondo, entre las plantas') : 'quieto en el fondo';
  if (c.s === 'stalk') return `arrimándose despacio a ${THING[c.prey?.k] ?? 'un pez chico'}`;
  if (c.s === 'eat') return `tragándose ${THING[c.meal] ?? 'un pez chico'} de un solo sorbo`;
  if (c.s === 'walk' || c.s === 'swim') return c.then === 'lay' ? 'buscando una planta para sus huevos' : c.then === 'hide' ? 'yendo a esconderse entre las plantas' : c.s === 'swim' ? 'nadando con todo el cuerpo' : 'caminando por el fondo';
  return { gulp: 'subiendo a tragar un poco de aire', court: 'siguiendo a una hembra', dance: 'bailando en ronda con su pareja', lay: 'pegando sus huevos en una planta, de a uno', flee: '¡escapando a coletazos!', land: grid.lakeWet?.[tileOf(grid, c.x, c.y)] ? 'en agua salada, que le hace mal: busca agua dulce' : c.halt > 0 ? 'fuera del agua, juntando fuerzas' : c.goal === 2 ? 'fuera del agua, y no huele ningún lago cerca' : 'fuera del agua, arrastrándose hacia el lago' }[c.s] ?? 'en el fondo del lago';
}
export function axolotlThought(c, tick) {
  if (tinyStage(c, tick)) return null;
  if (c.s === 'land') return parched(c) > 0.4 ? 'No puedo más… agua…' : dryness(c) > 0.35 ? 'Se me seca la piel. ¿Dónde está el agua?' : 'Esto no es agua. Tiene que estar cerca.';
  if (c.s === 'flee') return '¡A las plantas!';
  if (c.menace > tick) return 'Si no me muevo, no estoy.';
  if (c.s === 'gulp') return 'Un sorbito de aire y vuelvo abajo.';
  if (c.s === 'stalk') return 'Despacito… un poco más… y abro la boca.';
  if (c.s === 'dance') return 'Una vuelta más.';
  if (c.s === 'lay') return 'Este acá. Y este otro, al ladito.';
  if (c.limb && regrown(c, tick) < 1) return 'Me falta un pedazo. No importa, ya está creciendo.';
  return c.due ? 'Tengo que encontrar una planta linda.' : c.s === 'rest' && c.cam ? 'Acá abajo no pasa nada. Qué bien.' : '';
}
export function axolotlInfo(grid, c) {
  const tick = grid.tickNow ?? 0, g = regrown(c, tick);
  return `<strong>${c.young ? 'Ajolotito' : 'Ajolote'}</strong>${axolotlDoing(grid, c, tick)} · Es ${COAT[coatOf(c)]}. ${c.limb && g < 1 ? `Perdió ${PART[c.limb[0]]} y le está volviendo a crecer: va por el ${Math.round(g * 100)} %. ` : ''}${c.s === 'land' ? `Se le está secando la piel: va por el ${Math.round(dryness(c) * 100)} %, y si se le seca del todo se muere. Con lluvia o en el barro aguanta más. ` : ''}${c.due ? 'Va a poner huevos. ' : ''}Vive solo en el fondo del lago y se mueve más de noche. Se arrima despacio a larvas, renacuajos y peces chicos, abre la boca de golpe y los chupa. Cada tanto sube a tragar aire. Si pierde una pata, le crece otra. Lo cazan la garza, el cocodrilo y la nutria${cameText(grid, c)}`;
}
