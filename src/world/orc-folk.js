// Los orcos: gente que no se queda en ningún lado, y que solo llega desde el menú Vida. Viven de lo que cazan.
// · No tienen casa: tienen toldos de cuero que se desarman. Cuando la caza de alrededor se termina, uno sale a mirar lejos, vuelve y cuenta, y el campamento entero
//   se carga en rastras y se muda. Así vivían los pueblos de las llanuras, que arrastraban su toldo doblado sobre dos varas, y así se siguen mudando los pastores
//   de Mongolia: por dónde hay comida (penn.museum/sites/expedition/nomads-of-the-high-plateau).
// · Manda quien gana en el círculo. Se pelea a mano limpia y hasta que uno afloja, como en la lucha de las fiestas de los pueblos nómadas. Nadie muere ahí.
// · La palabra viene de antes de los juegos: en el poema Beowulf, «orcneas» son seres de la noche (en.wikipedia.org/wiki/Orc). Que no sean malos es decisión nuestra:
//   son bruscos, orgullosos y muy leales. El tótem con los trofeos, el tambor y las rastras a pulso también son nuestros.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { countOf, put } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { isOrc } from '../data/races.js?v=633';
import { aName, mindOf } from '../ai/mind.js';
import { floatText } from '../core/fx.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { canHut, rehome } from './housing.js';
import { bond } from './social.js';
import { force } from './claims.js?v=633';
import { GAME, gameAround } from './hunting.js';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=633';

export const COST = { tent: { wood: 4, hide: 3 }, pit: { wood: 5 }, ring: { wood: 7 } };   // lo que lleva cada cosa
export const costOf = of => Object.values(COST[of]).reduce((a, b) => a + b, 0);
const DONE = {
  tent: { kind: 'hut', name: 'Toldo de cueros', beds: 3, level: 1 }, pit: { kind: 'pit', name: 'Asador', beds: 0, meat: 0 }, ring: { kind: 'ring', name: 'Círculo de lucha', beds: 0 },
};
export const HALF = { tent: 'Toldo a medio armar', pit: 'Asador a medio armar', ring: 'Círculo a medio armar' };
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const orcTown = v => v?.race === 'orc';
export const grown = (w, e) => lifeStage(w, e) !== 'young';
export const mineOf = (w, v) => [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return s.folk === 'orc' && (s.village ?? 0) === (v.id ?? 0); });
const oneOf = (w, v, kind) => mineOf(w, v).find(e => { const s = w.get(e, 'Structure'); return s.kind === kind && !s.loose; }) ?? null;
export const pitOf = (w, v) => oneOf(w, v, 'pit');
export const ringOf = (w, v) => oneOf(w, v, 'ring');
export const workOf = (w, v) => (v?.workAt != null && w.has(v.workAt, 'Structure') && w.get(v.workAt, 'Structure').kind === 'work' ? v.workAt : null);
export const chiefOf = (w, v) => (v?.chief != null && w.has(v.chief, 'Health') && !w.has(v.chief, 'Carcass') && (w.get(v.chief, 'Home')?.village ?? 0) === (v.id ?? 0) ? v.chief : null);
export const foodOf = s => countOf(s, 'meat') + countOf(s, 'dmeat');

// ---- lo que arman ----
function nextWork(w, v, people) {
  const L = mineOf(w, v).map(e => w.get(e, 'Structure')), s = storeOf(w, v), tents = L.filter(q => q.kind === 'hut').length, adults = people.filter(e => grown(w, e)), hide = countOf(s, 'hide') >= COST.tent.hide;
  if (!tents && hide) return 'tent';
  if (!L.some(q => q.kind === 'pit')) return 'pit';
  if (tents * 3 < adults.length && hide) return 'tent';
  if (adults.length >= 3 && !L.some(q => q.kind === 'ring')) return 'ring';
  const pair = ['M', 'F'].every(x => adults.some(e => w.get(e, 'Sex').sex === x));
  return pair && hide && tents * 3 < people.length + 2 && foodOf(s) >= people.length * 3 ? 'tent' : null;   // con carne guardada, un toldo más para los que vengan
}
function plan(w, grid, v, tick, people) {
  if (v.move || workOf(w, v) != null || !people.some(e => grown(w, e)) || tick < (v.noWork ?? 0)) return;
  const of = nextWork(w, v, people); if (!of) return;
  const at = clearing(w, grid, v, 4, of === 'pit'); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of, name: HALF[of], folk: 'orc', parts: 0, got: {}, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e;
}
export const lacks = st => Object.entries(COST[st.of] ?? {}).filter(([k, n]) => (st.got?.[k] ?? 0) < n);
export const waiting = st => Object.values(st.got ?? {}).reduce((a, b) => a + b, 0) - st.parts;      // lo que ya trajeron y todavía no está puesto
const FIRSTS = {
  tent: n => `${n} ató el último cuero del primer toldo`, pit: n => `${n} prendió el asador: esta noche hay tambor`, ring: n => `${n} clavó la última estaca del círculo de lucha: ahí se decide quién manda`,
};
export function tiePart(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'); if (waiting(st) <= 0) return false; st.parts++; if (!st.by.includes(who)) st.by.push(who);
  if (st.parts < costOf(st.of)) return false;
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.workAt = null; Object.assign(st, DONE[of]); st.of = st.parts = st.got = undefined;
  if (of === 'tent') { v.huts.push(e); rehome(w, v); }
  grid.buildVersion++; if (first) say(v, tick, FIRSTS[of](nameOf(w, who)), of !== 'pit'); return true;
}

// ---- los trofeos ----
const PRIZE = { bear: 5, lion: 5, wolf: 3, jaguar: 4, moose: 3, boar: 2, cow: 1, deer: 1, cerdoli: 1 };
export const prizeOf = id => PRIZE[id] ?? 0;
export const honor = (v, e) => (v?.trophies ?? []).filter(t => t.who === e).reduce((n, t) => n + t.worth, 0);
export function trophy(w, v, e, id, tick) {
  if (!orcTown(v) || !PRIZE[id]) return; const L = (v.trophies ??= []), beast = aName(id); L.push({ id, beast, who: e, by: nameOf(w, e), worth: PRIZE[id], day: Math.floor(tick / TPD) + 1 });
  if (L.length > 30) L.splice(L.findIndex(q => q.worth === Math.min(...L.map(z => z.worth))), 1);
  feel(w, e, 'orgullo', 'trajo un trofeo para el tótem', tick, TPD / 4);
  if (PRIZE[id] >= 3) say(v, tick, `${nameOf(w, e)} trajo un trofeo para el tótem: venció a ${beast}`, true);
}

// ---- quién manda ----
export const might = (w, v, e) => force(w, e) + Math.min(0.5, honor(v, e) * 0.04) - (lifeStage(w, e) === 'old' ? 0.25 : 0);
const fitToFight = (w, e) => { const h = w.get(e, 'Health'), n = w.get(e, 'Needs'); return grown(w, e) && !w.has(e, 'Pregnancy') && !w.has(e, 'Bruise') && !w.has(e, 'Carcass') && h.hp > h.max * 0.7 && n.hunger > 0.3 && n.energy > 0.3 && !w.get(e, 'Brain').asleep; };
function crown(w, v, e, tick, text) {
  v.chief = e; v.chiefAt = tick; say(v, tick, text, true); feel(w, e, 'orgullo', 'ahora lo sigue todo el campamento', tick, TPD / 3);
}
function chiefs(w, v, rng, tick, people) {
  const D = v.duel, hour = hourOf(tick);
  if (D) { if (tick > D.until || (hour > 19 && [D.a, D.b].some(e => w.get(e, 'Brain')?.job?.phase !== 'fight')) || [D.a, D.b].some(e => !w.has(e, 'Health') || w.has(e, 'Carcass'))) v.duel = null; return; }
  const adults = people.filter(e => grown(w, e)); if (!adults.length || v.move) return;
  const now = chiefOf(w, v), best = [...adults].sort((a, b) => might(w, v, b) - might(w, v, a));
  if (now == null) {                                                       // sin jefe: los dos más fuertes se miden; si no hay contra quién, queda el que está
    const [a, b] = best.filter(e => fitToFight(w, e)); if (b != null && v.chiefAt != null && ringOf(w, v) != null && hour > 8 && hour < 17) { v.duel = { a, b, at: tick, until: tick + 1600, hurt: {}, open: true }; say(v, tick, `El campamento quedó sin jefe: ${nameOf(w, a)} y ${nameOf(w, b)} lo deciden en el círculo`); return; }
    if (v.chiefAt == null || ringOf(w, v) == null || adults.length < 2) crown(w, v, best[0], tick, v.chiefAt == null ? `${nameOf(w, best[0])} clavó el tótem: por ahora manda` : `${nameOf(w, best[0])} es ahora quien manda en el campamento`); return;
  }
  if (tick % 300 || hour < 9 || hour > 15 || ringOf(w, v) == null || !fitToFight(w, now) || tick - (v.chiefAt ?? 0) < TPD * 0.75 || tick - (v.lastDuel ?? -1e9) < TPD * 0.75) return;
  for (const e of best) {                                                  // cada uno lo piensa: cuánto se anima, y si se ve más fuerte
    if (e === now || !fitToFight(w, e) || w.get(now, 'Family')?.partner === e) continue; const b = w.get(e, 'Brain'), m = mindOf(w, e); if (tick < (b.nextDuel ?? 0)) continue;
    const want = m.bold * 0.7 + (might(w, v, e) - might(w, v, now)) * 0.8 - m.social * 0.15; if (want < 0.42 || rng() > 0.35) continue;
    v.duel = { a: e, b: now, at: tick, until: tick + 1600, hurt: {} }; b.nextDuel = tick + TPD * 3; say(v, tick, `${nameOf(w, e)} desafió a ${nameOf(w, now)}: quien gane en el círculo manda`, true); return;
  }
}
export function duelOver(w, v, win, lose, tick) {
  const D = v.duel, held = !D?.open && v.chief === win; v.duel = null; v.lastDuel = tick; (v.duels ??= []).push({ win: nameOf(w, win), lose: nameOf(w, lose), day: Math.floor(tick / TPD) + 1 }); if (v.duels.length > 20) v.duels.shift();
  if (held) { v.chiefAt = tick; say(v, tick, `${nameOf(w, win)} le ganó a ${nameOf(w, lose)} en el círculo y sigue mandando`, true); feel(w, win, 'orgullo', 'sigue mandando', tick, TPD / 4); }
  else crown(w, v, win, tick, `${nameOf(w, win)} le ganó a ${nameOf(w, lose)} en el círculo: ahora manda el campamento`);
  bond(w, lose, win, mindOf(w, lose).bold > 0.75 ? -0.08 : 0.1, false); bond(w, win, lose, 0.12, false); feel(w, lose, 'tristeza', 'perdió en el círculo', tick, TPD / 6);   // perder ahí no es una vergüenza: casi siempre quedan mejor que antes
}

// ---- la caza se acaba: mirar lejos y mudarse ----
export const LEAN = Math.round(TPD * 0.6);
function lean(w, v, tick, people) {
  if (v.move || tick % 300) return; const s = storeOf(w, v), game = gameAround(w, tick, v.center, true) || (v.kills?.length ?? 0) > 0;
  if (game && foodOf(s) + 1 >= people.length * 0.5) { v.leanAt = null; v.spotted = null; return; }
  if (game && v.leanAt == null) return; v.leanAt ??= tick;
}
export const wantScout = (w, v, tick) => v.leanAt != null && tick - v.leanAt > LEAN && !v.move && !v.spotted;
// Cuántos animales de caza ve uno desde donde está parado, y los anota como vistos (hunting.js cuenta con eso).
export function lookout(w, e, tick) {
  const p = w.get(e, 'Position'); let n = 0;
  for (const c of w.query('Species', 'Health', 'Position')) { if (!GAME.has(w.get(c, 'Species').id) || w.has(c, 'Livestock') || w.has(c, 'Carcass')) continue; const q = w.get(c, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 10) { n++; const b = w.get(c, 'Brain'); if (b) b.seenBy = tick; } }
  return n;
}
function decide(w, grid, v, tick) {
  const S = v.spotted; if (!S || v.move) return; const c = chiefOf(w, v); if (c == null || w.get(c, 'Brain').asleep || hourOf(tick) < 6.5 || hourOf(tick) > 12 || v.duel || workOf(w, v) != null && waiting(w.get(workOf(w, v), 'Structure')) > 0) return;
  const at = campSpot(grid, S.x, S.y); v.spotted = null; if (!at) { v.leanAt = tick; return; }
  const half = workOf(w, v); if (half != null) { const p = w.get(half, 'Position'), s = storeOf(w, v); for (const [k, n] of Object.entries(w.get(half, 'Structure').got)) put(s, k, n); grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)] = 0; grid.buildVersion++; w.destroy(half); v.workAt = null; }
  v.move = { at, since: tick, from: [...v.center] }; say(v, tick, `La caza se terminó acá. ${S.by} vio ${S.n} animales lejos, y ${nameOf(w, c)} mandó levantar el campamento`, true);
  const q = w.get(c, 'Position'); floatText(q.x, q.y - 1.3, '¡Nos vamos!', '#f2c94c');
}
export function campSpot(grid, x, y) { let best = null, bd = 1e9; for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const d = Math.hypot(dx, dy); if (d < bd && canHut(grid, x + dx, y + dy)) { bd = d; best = [x + dx, y + dy]; } } return best; }
// Se desarma: deja de ocupar lugar, y desde ahí va atrás del que lo arrastra.
export function pack(w, grid, v, e) {
  const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)] = 0; st.loose = true; st.lit = false; if (st.kind === 'pit') st.meat = 0;
  if (st.kind === 'hut') { for (const o of st.owners) if (w.has(o, 'Home')) w.get(o, 'Home').hut = null; st.owners = []; v.huts = v.huts.filter(h => h !== e); } grid.buildVersion++;
}
export function plant(w, grid, v, e, x, y, tick) {
  const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); p.x = x + 0.5; p.y = y + 0.5; st.loose = false; st.drag = null; st.camp = v.move?.since ?? 0; if (!st.totem) grid.blocked[y * grid.w + x] = 1;
  if (st.totem) { Object.assign(v, { center: [x, y], streets: null, noStreet: null, moved: tick, resettled: true, leanAt: null }); if (v.move) v.move.planted = tick; }
  if (st.kind === 'hut') { v.huts.push(e); rehome(w, v); } grid.buildVersion++;
}
function moving(w, grid, v, tick) {
  const M = v.move; if (!M) return; const late = tick - M.since > TPD * 1.5;
  for (const e of mineOf(w, v)) { const s = w.get(e, 'Structure'); if (s.drag != null && w.get(s.drag, 'Brain')?.job?.type !== 'Decamp') s.drag = null; }   // lo soltó: espera ahí hasta que otro lo levante
  const left = mineOf(w, v).filter(e => { const s = w.get(e, 'Structure'); return s.kind !== 'work' && s.camp !== M.since; });
  if (left.length && !late) return;
  if (left.length) for (const e of left) { const s = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (!s.loose) { s.camp = M.since; continue; } if (s.totem || M.planted) { const at = campSpot(grid, Math.floor(p.x), Math.floor(p.y)) ?? [Math.floor(p.x), Math.floor(p.y)]; plant(w, grid, v, e, at[0], at[1], tick); } }
  v.move = null; v.moves = (v.moves ?? 0) + 1; say(v, tick, late ? 'Dejaron de andar y armaron el campamento donde estaban' : 'Llegaron todos: el campamento ya está armado en el lugar nuevo', true);
}

// ---- fieras cerca: el que quiere un trofeo ----
const WILD = ['bear', 'lion', 'wolf'];
function beasts(w, v, tick, people) {
  if (v.beast?.band && w.has(v.beast.e, 'Carcass')) { const who = v.beast.band.find(e => people.includes(e) && !w.get(e, 'Brain').asleep); if (who != null) v.skull = { e: v.beast.e, id: v.beast.id, who }; v.nextBeast = tick + TPD * 0.8; }   // cayó defendiéndose de ellos: el trofeo es igual de ellos
  if (v.beast && (tick > v.beast.until || !w.has(v.beast.e, 'Health') || w.has(v.beast.e, 'Carcass'))) v.beast = null;
  if (v.beast || v.move || people.length < 3 || tick < (v.nextBeast ?? 0)) return;
  const n = {}; for (const c of w.query('Species', 'Health')) { const id = w.get(c, 'Species').id; if (WILD.includes(id) && lifeStage(w, c) !== 'young' && !w.has(c, 'Carcass')) (n[id] ??= []).push(c); }
  for (const id of WILD) if ((n[id]?.length ?? 0) > 3) for (const c of n[id]) {   // de las que quedan pocas no buscan: sin fieras no hay trofeos
    const q = w.get(c, 'Position'); if (!q || w.has(c, 'Pregnancy') || w.get(c, 'Brain')?.inDen) continue;
    const eye = people.find(e => { const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); return !b.asleep && Math.hypot(p.x - q.x, p.y - q.y) < 9; }); if (eye == null || Math.hypot(q.x - v.center[0], q.y - v.center[1]) > 26) continue;
    v.beast = { e: c, id, by: eye, until: tick + TPD * 0.4 }; return;
  }
}

// ---- cada campamento ----
export function orcTownSystem(w, world, grid, v, rng, tick) {
  const st = w.get(v.storage, 'Structure'); if (!st?.totem) return;                       // todavía lo están tallando (world/race-start.js)
  if (tick % 20) return;
  const people = folkOf(w, v); moving(w, grid, v, tick);
  if (tick % 100 === 0) for (const e of people) { const b = w.get(e, 'Brain'); b.lean = v.leanAt != null || undefined; b.boss = v.chief === e || undefined; }
  st.hung = (v.trophies ?? []).slice(-8).map(t => t.id);
  if (tick % 100 === 0) { plan(w, grid, v, tick, people); chiefs(w, v, rng, tick, people); lean(w, v, tick, people); decide(w, grid, v, tick); beasts(world, v, tick, people); }
  if (tick % 300 === 0 && !v.move) rehome(w, v);
  const p = pitOf(w, v); if (p != null) { const P = w.get(p, 'Structure'); P.heat = Math.max(0, (P.heat ?? 0) - 20 / (TPD * 0.16)); P.lit = P.heat > 0; }
}
export function totemUp(st, grid) { Object.assign(st, { totem: true, folk: 'orc', name: 'Tótem' }); grid.buildVersion++; }

// ---- lo que cuentan junto al tambor ----
export function boastOf(w, v, e) {
  const T = (v.trophies ?? []).filter(t => t.who === e).sort((a, b) => b.worth - a.worth)[0]; if (T) return `cómo venció a ${T.beast}`;
  const D = (v.duels ?? []).at(-1); if (D && D.win === nameOf(w, e)) return `cómo le ganó a ${D.lose}`;
  const L = (v.trophies ?? []).at(-1); return L ? `cómo ${L.by} venció a ${L.beast}` : v.moves ? 'el camino que hicieron con todo a la rastra' : 'lo grande que va a ser su primera presa';
}

// ---- lo que piensan ----
export function orcThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, t = j?.type;
  if (!isOrc(w, e)) {
    const S = b.sawStar; if (S?.race !== 'orc' || tick - S.at > TPD * 2) return '';
    if (t === 'GazeAlien') return S.st === 'run' ? '¡Qué colmillos! Yo no me quedo a ver qué quiere.' : S.st === 'greet' ? 'Me palmeó la espalda y casi me tira. Creo que fue un saludo.' : 'Es enorme. Y mira igual que nosotros.';
    return Math.floor(tick / 500 + e) % 4 ? '' : 'De noche se oye un tambor. Son los orcos.';
  }
  if (t === 'Decamp') return j.st === 'drag' ? 'Pesa, pero es todo lo que tenemos.' : 'Donde hay caza, ahí es casa.';
  if (t === 'Scout') return 'Alguien tiene que mirar qué hay más allá.';
  if (t === 'Pitch') return 'Bien tirante, que si no el viento se lo lleva.';
  if (t === 'Whittle') return 'Una buena punta vale más que diez gritos.';
  if (t === 'Duel') return j.phase === 'fight' ? '¡Vamos, pegá en serio!' : 'Hoy se ve quién es quién.';
  if (t === 'WatchDuel') return '¡Dale, dale! ¡No te achiques!';
  if (t === 'Roast') return 'Vuelta y vuelta, hasta que chille la grasa.';
  if (t === 'WarDrum') return j.lead ? 'El tambor habla mejor que yo.' : 'Siento el tambor en la panza.';
  if (t === 'TrophyHunt') return 'Ese cráneo va a quedar lindo en el tótem.';
  if (Math.floor(tick / 400 + e) % 3) return '';
  return b.lean ? 'Ya no hay huellas frescas por acá.' : b.boss ? 'Si como yo primero, es porque voy yo adelante.' : mindOf(w, e).bold > 0.8 ? 'Un día de estos, al círculo.' : 'Panza llena, lanza afilada. ¿Qué más?';
}

const FIRE = [0.95, 0.52, 0.2], TORCH = [0.92, 0.58, 0.26];
export function orcLights(w) {
  const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if (s.folk !== 'orc' || s.kind === 'work' || s.loose) continue; const p = w.get(e, 'Position'); if (s.kind === 'pit' && s.lit) out.push([p.x, p.y + 0.2, 3.4, 0.5, FIRE]); else if (s.totem) out.push([p.x + 0.8, p.y + 0.1, 2, 0.3, TORCH]); }
  return out;
}
