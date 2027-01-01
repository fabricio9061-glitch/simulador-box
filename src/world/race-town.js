// Lo que cualquier pueblo necesita y cada raza hace a su manera: torre, defensa, taller, mercado y puente. Los nombres y lo que cuesta, en data/race-town.js.
//
// · Lo levanta cada raza con su propio trabajo de siempre (piedra, palos y cueros, ramas guiadas, tierra derretida): acá solo se decide qué falta (civicWish),
//   dónde va (civicSite) y qué queda andando cuando está listo (civicDone).
// · Lo pide quien guía, según cómo es: al nervioso le urge la torre y la defensa, al curioso el taller, al sociable el mercado. Si hace poco una fiera
//   atacó a alguien, la torre y la defensa pasan adelante.
// · La torre y el mercado son los mismos de la gente (lookout.js y stall.js): sube el que quiere y se lo ve arriba; atiende el que quiere y se lo ve atrás.
// · La defensa se queda quieta hasta que una fiera despierta se arrima. Ahí se gasta una carga y la fiera se va para el otro lado. No mata a nadie. Con las
//   cuatro cargas gastadas no hace nada, hasta que alguien va y la arregla (Ward, ai/jobs/town-jobs.js).
// · El puente es el de la gente (bridge.js), con el material y el dibujo de cada raza.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf, put } from '../entities/inventory.js';
import { burst } from '../core/fx.js';
import { aName, mindOf } from '../ai/mind.js';
import { attackers } from '../ai/stand.js';
import { aliveX, at, byKey, idOf } from '../ai/temper.js';
import { hurtF } from '../ai/fight.js';
import { BRIDGE, CIVIC, LOADS, NAMES, NEEDS, isCivic } from '../data/race-town.js?v=871';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=871';
import { townKnows } from './race-lore.js?v=871';
import { bridgePlan } from './bridge.js?v=871';
import { scared } from './critter-mind.js';

const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); };
// Las que hay en pie de ese pueblo (sin las que están a medio hacer ni las que van a la rastra).
export function civicIn(w, v, kind = null) {
  const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if ((s.folk || s.alien) && !s.shop && !s.loose && CIVIC.has(s.kind) && (!kind || s.kind === kind) && (s.village ?? 0) === (v.id ?? 0)) out.push(e); } return out;
}
export const guardsOf = (w, v) => civicIn(w, v, 'guard');
export const shopOf = (w, v) => civicIn(w, v, 'shop')[0] ?? null;
const can = (v, of) => { const k = NEEDS[v.race]?.[of]; return !!NAMES[v.race]?.[of] && (!k || townKnows(v, k)); };

// ---- qué falta ---- Suma a la lista de quien guía [qué, cuántas ganas, por qué, sobre cuál, cuál de los dos motivos].
export function civicWish(w, v, m, L) {
  const have = {}; for (const e of civicIn(w, v)) { const k = w.get(e, 'Structure').kind; have[k] = (have[k] ?? 0) + 1; }
  const fear = !!v.scared, city = Math.min(3, v.stage ?? 0), posts = 1 + (fear ? 1 : 0) + (city >= 2 ? 1 : 0), more = city * 0.2, alt = x => (x > 0.55 ? 1 : 0);   // cuanto más crece el pueblo, más falta hacen: nadie termina una ciudad entera sin una torre
  if (!have.lookout && can(v, 'lookout')) L.push(['lookout', (fear ? 0.95 : 0.5) + more + m.nervous * 0.3, 'lookout', undefined, fear ? 1 : 0]);
  if ((have.guard ?? 0) < posts && can(v, 'guard')) L.push(['guard', (fear ? 1 : have.guard ? 0.2 : 0.5) + (have.guard ? 0 : more) + m.nervous * 0.25, 'guard', undefined, fear ? 1 : 0]);
  if (!have.shop && can(v, 'shop')) L.push(['shop', 0.45 + more + m.curious * 0.4, 'shop', undefined, alt(m.curious)]);
  if (!have.market && can(v, 'market')) L.push(['market', 0.4 + more + m.social * 0.45, 'market', undefined, alt(m.social)]);
}
// Dónde: el mercado bien al medio; la torre y el taller entre las casas; la defensa en el borde, del lado por donde vino la última fiera.
export function civicSite(w, grid, v, of) {
  if (of === 'guard') {
    const [cx, cy] = v.center, G = guardsOf(w, v).map(e => w.get(e, 'Position')), T = v.threatFrom, a0 = T ? Math.atan2(T[1] - cy, T[0] - cx) : ((v.id ?? 0) * 2.4) % 6.28;
    for (const da of [0, 1.05, -1.05, 2.1, -2.1, 3.14]) {
      const x = Math.round(cx + Math.cos(a0 + da) * 9), y = Math.round(cy + Math.sin(a0 + da) * 7.5); if (!grid.inside(x, y) || !grid.passable(x, y) || G.some(p => Math.hypot(p.x - x, p.y - y) < 7)) continue;
      const q = clearing(w, grid, { ...v, center: [x, y] }, 3); if (q && Math.hypot(q[0] - x, q[1] - y) < 7) return q;
    }
    return null;
  }
  return clearing(w, grid, v, 4, of === 'market', of === 'lookout' ? [-2, 2, -3, 1] : [-2, 2, -2, 1]);
}
// Ya está: queda andando. (También cuando los orcos la vuelven a armar en otro lado.)
export function civicDone(w, v, e) {
  const st = w.get(e, 'Structure'); if (!isCivic(st) || st.shop) return;
  if (st.kind === 'lookout') v.lookout = e;
  if (st.kind === 'market') { if (!w.has(e, 'Inventory')) w.add(e, 'Inventory', { items: {}, cap: 40 }); v.stall = e; }
}
// Los orcos se mudan: el que está arriba baja, y lo del mostrador vuelve al tótem.
export function civicPack(w, v, e) {
  const st = w.get(e, 'Structure'); if (!isCivic(st)) return;
  if (st.kind === 'lookout') { const g = st.guard, b = g != null && w.has(g, 'Brain') ? w.get(g, 'Brain') : null; if (b?.job?.type === 'Lookout') { b.inside = false; b.job = null; } st.guard = null; v.lookout = null; }
  if (st.kind === 'market') { const I = w.get(e, 'Inventory'), s = storeOf(w, v); if (I && s) for (const [k, n] of Object.entries(I.items)) if (n > 0) put(s, k, n); if (I) I.items = {}; st.keeper = null; st.due = undefined; if (!st.shop) v.stall = null; }
}

// ---- la defensa ----
export const REACH = 4.4;                                                 // desde cuán cerca salta
const WILD = new Set(['lion', 'wolf', 'bear', 'jaguar']), PAIN = { dwarf: 0.1, orc: 0.12, elf: 0.03, alien: 0 };   // cuánto lastima, en partes de la vida entera
function near(w, tick, q) {
  let best = null, bd = REACH; const see = (x, p) => { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; best = x; } };
  for (const o of w.query('Species', 'Brain', 'Health', 'Position')) { const b = w.get(o, 'Brain'), z = b.mad?.z; if ((!z && (w.has(o, 'Person') || !WILD.has(idOf(w, o)))) || b.asleep || b.inside || b.inDen || !aliveX(w, o) || w.get(o, 'Mover')?.aloft || (b.retreat && tick < b.retreat.until) || (b.wardAt ?? -1e9) > tick - 260) continue; see(o, w.get(o, 'Position')); }
  for (const o of w.query('Critter')) { const c = w.get(o, 'Critter'); if (c && (c.k === 'jaguar' || c.mad?.z) && !c.under && (c.z ?? 0) < 1 && c.s !== 'sleep' && aliveX(w, c) && (c.wardAt ?? -1e9) <= tick - 260) see(c, c); }
  return best;
}
function repel(w, world, grid, v, e, X, rng, tick) {
  const st = w.get(e, 'Structure'), q = w.get(e, 'Position'), big = typeof X === 'number', b = big ? world.get(X, 'Brain') : X, p = at(world, X), d = Math.max(0.4, Math.hypot(p.x - q.x, p.y - q.y)), k = 9 / d, z = b.mad?.z, race = v.race;
  st.n = Math.max(0, st.n - 1); st.hitAt = tick; st.hitTo = [p.x - q.x, p.y - q.y]; st.stops = (st.stops ?? 0) + 1; b.wardAt = tick; const who = z ? 'un zombie' : aName(idOf(world, X));
  const max = big ? world.get(X, 'Health').max : 10, life = big ? world.get(X, 'Health').hp : (X.vh ?? 1) * 10, dmg = Math.min(max * PAIN[race], Math.max(0, life - max * 0.2)); if (dmg > 0) hurtF(world, X, dmg, 'una defensa');   // nunca es lo que lo mata
  if (z) { b.mad.foe = null; b.mad.next = tick + 160; if (big) world.get(X, 'Mover').path.length = 0; }                                                          // a un zombie no se lo espanta, pero queda parado un rato
  else if (big) { b.retreat = { x: p.x + (p.x - q.x) * k, y: p.y + (p.y - q.y) * k, until: tick + 280 }; (b.cooldown ??= {}).Hunt = tick + 700; b.nextThink = tick; }
  else { X.prey = null; if (['stalk', 'chase', 'hunt'].includes(X.s)) X.s = 'walk'; scared(X, q.x, q.y, tick, 'human', 0.9); }
  burst(p.x, p.y - 0.2, { dwarf: 'stone', orc: 'wood', elf: 'leaf', alien: 'spark' }[race], rng); threat(v, tick, p);
  if (tick - (v.wardLog ?? -1e9) > TPD / 3) { v.wardLog = tick; log(v, tick, { dwarf: `La trampa de rocas corrió a ${who}`, orc: `Las estacas frenaron a ${who}`, elf: `El zarzal no dejó pasar a ${who}`, alien: `El velo de luz espantó a ${who}` }[race]); }
}
function threat(v, tick, p) { v.threatUntil = Math.max(v.threatUntil ?? 0, tick + 2 * TPD); v.threatFrom = [p.x, p.y]; }

// ---- cada pueblo, cada 20 tics ----
// Anda sola desde que está armada, también antes de que prenda la semilla o terminen la casa grande.
export function guardSystem(w, world, grid, v, rng, tick) {
  if (tick % 20) return;
  for (const e of guardsOf(w, v)) { const st = w.get(e, 'Structure'); if (!(st.n >= 1)) continue; const X = near(world, tick, w.get(e, 'Position')); if (X != null) repel(w, world, grid, v, e, X, rng, tick); }
}
export function civicSystem(w, world, grid, v, rng, tick) {
  const L = attackers(world, tick); if (L.length) for (const { x, v: who } of L) if (world.has(who, 'Person') && (world.get(who, 'Home')?.village ?? 0) === (v.id ?? 0)) threat(v, tick, at(world, byKey(world, x)) ?? world.get(who, 'Position'));
  if (tick % 100) return; v.scared = (v.threatUntil ?? 0) > tick || undefined;
  for (const [k, kind] of [['lookout', 'lookout'], ['stall', 'market']]) if (v[k] == null || !w.has(v[k], 'Structure') || w.get(v[k], 'Structure').loose) { v[k] = null; const e = civicIn(w, v, kind)[0]; if (e != null) civicDone(w, v, e); }
  const s = shopOf(w, v); if (s != null && v.race === 'elf') { const S = w.get(s, 'Structure'); S.n = Math.min(4, (S.n ?? 0) + 100 / TPD * 3); }   // las hebras del telar vuelven a crecer
  if (tick % 600 === 0) bridgeFor(w, grid, v, tick);
}
// Un puente, si alguien sabe hacerlo, sobra con qué y ahorra camino (dónde, lo decide bridge.js, igual que con la gente).
function bridgeFor(w, grid, v, tick) {
  const D = BRIDGE[v.race]; if (!D || !townKnows(v, D.needs) || v.move || (D.item && countOf(storeOf(w, v), D.item) < 12) || folkOf(w, v).length < 3) return;
  const b = bridgePlan(w, grid, v, tick, { items: { wood: 99 } }); if (b) b.race = v.race;
}
// El tramo que falta: { i, b } o null.
export function spanOf(grid, v) {
  for (const b of grid.bridges ?? []) { if (b.v !== (v.id ?? 0) || !b.race) continue; for (let k = 1; k <= b.n; k++) { const i = (b.y + b.dy * k) * grid.w + b.x + b.dx * k; if (grid.plan[i] === 18) return { i, b }; } }
  return null;
}
export const guardFull = st => (st.n ?? 0) >= LOADS;
