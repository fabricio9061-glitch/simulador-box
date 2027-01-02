// Los orcos: gente que no se queda en ningún lado, y que solo llega desde el menú Vida. Viven de lo que cazan.
// · No tienen casa: tienen toldos de cuero que se desarman. Cuando la caza de alrededor se termina, uno sale a mirar lejos, vuelve y cuenta, y el campamento entero
//   se carga en rastras y se muda. Así vivían los pueblos de las llanuras, que arrastraban su toldo doblado sobre dos varas, y así se siguen mudando los pastores
//   de Mongolia: por dónde hay comida (penn.museum/sites/expedition/nomads-of-the-high-plateau).
// · Manda quien gana en el círculo. Se pelea a mano limpia y hasta que uno afloja, como en la lucha de las fiestas de los pueblos nómadas. Nadie muere ahí.
// · Crecen por etapas (race-lore.js), y siempre con todo a cuestas: del toldo de cueros a una ciudad sobre ruedas. Las costillas que sostienen el gran toldo salen de
//   Mezhyrich, en Ucrania, donde hace 18.000 años hubo casas hechas con huesos de mamut (livescience.com/archaeology/18-000-years-ago-ice-age-humans-built-dwellings-
//   out-of-mammoth-bones-in-ukraine). El carro, de los mongoles: Rubruck vio en 1253 casas enteras que viajaban armadas arriba de carros tirados por 22 bueyes
//   (depts.washington.edu/silkroad/texts/rubruck.html). Las torres y los tambores son nuestros.
// · La palabra viene de antes de los juegos: en el poema Beowulf, «orcneas» son seres de la noche (en.wikipedia.org/wiki/Orc). Que no sean malos es decisión nuestra:
//   son bruscos, orgullosos y muy leales. El tótem con los trofeos, el tambor y las rastras a pulso también son nuestros.
import { amount, dryIn, meatIn, putAll, smoked } from '../entities/meat.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { countOf, put } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { isOrc } from '../data/races.js?v=927';
import { aName, mindOf } from '../ai/mind.js';
import { floatText } from '../core/fx.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { canHut, rehome } from './housing.js';
import { bond, opinion } from './social.js';
import { drawnBox } from './drawn-room.js';
import { roomToBuild } from './build-room.js?v=927';
import { force } from './claims.js?v=927';
import { GAME, gameAround } from './hunting.js';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=927';
import { headSystem, loreSystem, loreThought, stageOf, townKnows } from './race-lore.js?v=927';
import { TOWN_COST, TOWN_FIRST, TOWN_ORDER, TOWN_WHY, isCivic, townDone, townHalf } from '../data/race-town.js?v=927';
import { civicDone, civicPack, civicSite, civicSystem, guardSystem, civicWish } from './race-town.js?v=927';

export const COST = {
  tent: { wood: 4, hide: 3 }, pit: { wood: 5 }, ring: { wood: 7 }, smoker: { wood: 5, hide: 2 }, tent2: { wood: 2, hide: 3, bones: 3 }, bigtent: { wood: 6, hide: 6, bones: 3 },
  horde1: { wood: 8, hide: 6, bones: 6 }, horde2: { wood: 16, hide: 2, bones: 3 }, horde3: { wood: 14, hide: 6, bones: 6 }, horde: { wood: 38, hide: 14, bones: 15 }, ...TOWN_COST.orc,
};   // lo que lleva cada cosa
export const costOf = of => Object.values(COST[of]).reduce((a, b) => a + b, 0);
const DONE = {
  smoker: { kind: 'smoker', name: 'Ahumadero', beds: 0, hung: 0, ready: 0 }, bigtent: { kind: 'hut', name: 'Toldo grande', beds: 4, level: 2 },
  horde1: { kind: 'hut', horde: 1, name: 'Gran toldo', beds: 4, level: 1 }, horde: { kind: 'hut', horde: 3, name: 'Ciudad que camina', beds: 14, level: 1 },
  tent: { kind: 'hut', name: 'Toldo de cueros', beds: 3, level: 1 }, pit: { kind: 'pit', name: 'Asador', beds: 0, meat: 0 }, ring: { kind: 'ring', name: 'Círculo de lucha', beds: 0 }, ...townDone('orc'),
};
// Lo que se agranda donde ya está: qué queda y qué hay que saber. Lo que falta va en Structure.up, igual que en una obra nueva.
export const GROW = {
  tent2: { needs: 'frame', set: { level: 2, beds: 4, name: 'Toldo grande' }, label: 'Lo están agrandando con costillas' },
  horde2: { needs: 'wheel', set: { horde: 2, beds: 8, name: 'Toldo con ruedas' }, label: 'Lo están subiendo a un carro' },
  horde3: { needs: 'wagon', set: { horde: 3, beds: 14, name: 'Ciudad que camina' }, label: 'Le están poniendo las torres' },
};
export const jobAt = st => (st?.kind === 'work' ? st : st?.up ?? null);
export const WIDE = [-4, 4, -4, 1], isWide = st => !!st.horde || st.of === 'horde1' || st.of === 'horde';   // el lugar que ocupa lo grande, con una casilla libre alrededor
export const HALF = { smoker: 'Ahumadero a medio armar', bigtent: 'Toldo grande a medio armar', horde1: 'Gran toldo a medio armar', horde: 'Ciudad a medio armar', tent: 'Toldo a medio armar', pit: 'Asador a medio armar', ring: 'Círculo a medio armar', ...townHalf('orc') };
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const orcTown = v => v?.race === 'orc';
export const grown = (w, e) => lifeStage(w, e) !== 'young';
export const mineOf = (w, v) => [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return s.folk === 'orc' && (s.village ?? 0) === (v.id ?? 0); });
const oneOf = (w, v, kind) => mineOf(w, v).find(e => { const s = w.get(e, 'Structure'); return s.kind === kind && !s.loose; }) ?? null;
export const pitOf = (w, v) => oneOf(w, v, 'pit');
export const ringOf = (w, v) => oneOf(w, v, 'ring');
export const smokerOf = (w, v) => oneOf(w, v, 'smoker');
export const hordeOf = (w, v) => mineOf(w, v).find(e => w.get(e, 'Structure').horde) ?? null;
export const workOf = (w, v) => (v?.workAt != null && w.has(v.workAt, 'Structure') && jobAt(w.get(v.workAt, 'Structure')) ? v.workAt : null);
export const chiefOf = (w, v) => (v?.chief != null && w.has(v.chief, 'Person') && w.has(v.chief, 'Health') && !w.has(v.chief, 'Carcass') && (w.get(v.chief, 'Home')?.village ?? 0) === (v.id ?? 0) ? v.chief : null);
export const foodOf = s => meatIn(s) + dryIn(s);

// ---- lo que arman ----
function nextWork(w, v, people) {
  const L = mineOf(w, v).map(e => w.get(e, 'Structure')), s = storeOf(w, v), tents = L.filter(q => q.kind === 'hut').length, beds = L.reduce((n, q) => n + (q.kind === 'hut' ? q.beds : 0), 0), adults = people.filter(e => grown(w, e)), hide = countOf(s, 'hide') >= COST.tent.hide;
  if (!tents && hide) return 'tent';
  if (!L.some(q => q.kind === 'pit')) return 'pit';
  if (beds < adults.length && hide) return 'tent';
  if (adults.length >= 3 && !L.some(q => q.kind === 'ring')) return 'ring';
  const aim = wish(w, v, L, adults); if (aim) return aim;
  const pair = ['M', 'F'].every(x => adults.some(e => w.get(e, 'Sex').sex === x));
  return pair && hide && beds < people.length + 2 && foodOf(s) >= people.length * 3 ? 'tent' : null;   // con carne guardada, un toldo más para los que vengan
}
// Con lo primero armado, el jefe elige qué sigue, según cómo es (v.aim guarda qué mandó y por qué).
const WHY = { horde: ['quiere que se vea de lejos quiénes son', 'nadie le va a decir que es demasiado grande'], tent2: ['duermen todos apretados', 'los suyos primero, dice'], smoker: ['no soporta ver carne tirada', 'ya pasó hambre una vez, y no piensa repetirla'], ...TOWN_WHY.orc };
const ORDER = { horde1: 'levantar un gran toldo con costillas', horde2: 'subir el gran toldo a un carro', horde3: 'ponerle torres y tambores al carro, y que entren todos', tent2: 'agrandar un toldo con huesos', smoker: 'armar un ahumadero', ...TOWN_ORDER.orc };
export const orderText = v => `${v.aim.who} mandó ${ORDER[v.aim.of]}: ${v.aim.why}`;
function wish(w, v, L, adults) {
  const e = chiefOf(w, v); if (e == null || adults.length < 3) return null; const m = mindOf(w, e), S = [], k = q => townKnows(v, q), H = hordeOf(w, v), h = H != null ? w.get(H, 'Structure').horde : 0;
  if (!h && k('frame')) S.push(['horde1', 0.55 + m.bold * 0.6, 'horde']); else if (h && h < 3 && k(GROW[`horde${h + 1}`].needs)) S.push([`horde${h + 1}`, 0.5 + m.bold * 0.6, 'horde', H]);
  if (k('frame')) { const t = mineOf(w, v).find(o => { const s = w.get(o, 'Structure'); return s.kind === 'hut' && !s.horde && (s.level ?? 1) < 2; }); if (t != null) S.push(['tent2', 0.25 + m.social * 0.6, 'tent2', t]); }
  if (k('smoke') && !L.some(q => q.kind === 'smoker')) S.push(['smoker', 0.55 + m.nervous * 0.5, 'smoker']);
  civicWish(w, v, m, S);
  if (!S.length) return null; const [of, s, why, on, alt] = S.sort((a, b) => b[1] - a[1])[0]; v.aim = { of, who: nameOf(w, e), why: WHY[why][alt ?? (s > 0.9 ? 1 : 0)], on }; return of;
}
const begin = of => ({ of, parts: 0, got: {}, by: [] });
// Desde Construir, sobre el gran toldo que ya tienen. now lo deja hecho; si no, lo agrandan ellos. Devuelve false si no hay qué agrandar.
export function growHorde(w, grid, v, of, now) {
  const e = of === 'horde' ? hordeOf(w, v) : null, st = e != null ? w.get(e, 'Structure') : null; if (!st || st.horde >= 3 || st.loose) return false;
  if (now) { if (st.up) { st.up = undefined; if (v.workAt === e) v.workAt = null; } Object.assign(st, GROW.horde3.set); rehome(w, v); grid.buildVersion++; return true; }
  if (st.up || workOf(w, v) != null) return !!st.up; st.up = begin(`horde${st.horde + 1}`); v.workAt = e; v.aim = null; return true;
}
function plan(w, grid, v, tick, people) {
  if (v.move || workOf(w, v) != null || !people.some(e => grown(w, e)) || tick < (v.noWork ?? 0)) return;
  v.aim = null; const of = nextWork(w, v, people); if (!of) return;
  if (GROW[of]) { w.get(v.aim.on, 'Structure').up = begin(of); v.workAt = v.aim.on; say(v, tick, orderText(v)); return; }
  const at = isCivic({ kind: of }) ? civicSite(w, grid, v, of) : of === 'horde1' ? clearing(w, grid, v, 6, false, WIDE) : clearing(w, grid, v, 4, of === 'pit'); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of, name: HALF[of], folk: 'orc', parts: 0, got: {}, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e; if (v.aim) say(v, tick, orderText(v));
}
export const lacks = q => { const st = jobAt(q); return st ? Object.entries(COST[st.of] ?? {}).filter(([k, n]) => (st.got?.[k] ?? 0) < n) : []; };
export const waiting = q => { const st = jobAt(q); return st ? Object.values(st.got ?? {}).reduce((a, b) => a + b, 0) - st.parts : 0; };      // lo que ya trajeron y todavía no está puesto
const FIRSTS = {
  tent: n => `${n} ató el último cuero del primer toldo`, pit: n => `${n} prendió el asador: esta noche hay tambor`, ring: n => `${n} clavó la última estaca del círculo de lucha: ahí se decide quién manda`,
  smoker: n => `${n} colgó la primera tira en el ahumadero: esa carne no se pierde más`, tent2: n => `${n} ató la última costilla del primer toldo grande`, horde1: n => `${n} subió el último cuero del gran toldo: se ve de lejos`,
  horde2: n => `${n} calzó la última rueda: el gran toldo ya puede andar`, horde3: n => `${n} plantó la última bandera, y sonaron los dos tambores: la ciudad ya camina`,
  ...TOWN_FIRST.orc,
};
export function tiePart(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'), U = jobAt(st); if (waiting(st) <= 0) return false; U.parts++; if (!U.by.includes(who)) U.by.push(who);
  if (U.parts < costOf(U.of)) return false;
  if (st.up) {
    const of = U.of; st.up = undefined; Object.assign(st, GROW[of].set); st.by = [...new Set([...(st.by ?? []), ...U.by])]; v.workAt = null; v.aim = null; grid.buildVersion++; rehome(w, v);
    if (!(v.firsts ??= {})[of]) { v.firsts[of] = 1; say(v, tick, FIRSTS[of](nameOf(w, who)), true); } return true;
  }
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.workAt = null; v.aim = null; Object.assign(st, DONE[of]); st.of = st.parts = st.got = undefined;
  if (st.kind === 'hut') { v.huts.push(e); rehome(w, v); }
  civicDone(w, v, e); grid.buildVersion++; if (first && FIRSTS[of]) say(v, tick, FIRSTS[of](nameOf(w, who)), of !== 'pit'); return true;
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
  v.chief = v.head = e; v.chiefAt = v.headAt = tick; (v.heads ??= []).push({ name: nameOf(w, e), day: Math.floor(tick / TPD) + 1 }); if (v.heads.length > 12) v.heads.shift(); say(v, tick, text, true); feel(w, e, 'orgullo', 'ahora lo sigue todo el campamento', tick, TPD / 3);
}
function chiefs(w, v, rng, tick, people) {
  if (v.polity && v.polity.k !== 'force') {                                // eligieron otra forma de gobernarse (polity.js): el círculo queda para medirse, no para mandar
    v.duel = null; v.head = chiefOf(w, v) ?? undefined; v.headDay ??= Math.floor(tick / TPD); const was = v.head; headSystem(w, v, tick, people, e => might(w, v, e)); if (v.head !== was) { v.chief = v.head; v.chiefAt = tick; } return;
  }
  if (v.recall) { const e = v.recall.lead; v.recall = null; if (e != null && e !== chiefOf(w, v) && people.includes(e)) crown(w, v, e, tick, `${nameOf(w, e)} manda ahora en el campamento`); }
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
export const wantScout = (w, v, tick) => v.leanAt != null && tick - v.leanAt > LEAN * (townKnows(v, 'signal') ? 0.5 : 1) && !v.move && !v.spotted;
// Cuántos animales de caza ve uno desde donde está parado, y los anota como vistos (hunting.js cuenta con eso).
export function lookout(w, e, tick, far = 10) {
  const p = w.get(e, 'Position'); let n = 0;
  for (const c of w.query('Species', 'Health', 'Position')) { if (!GAME.has(w.get(c, 'Species').id) || w.has(c, 'Livestock') || w.has(c, 'Carcass')) continue; const q = w.get(c, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < far) { n++; const b = w.get(c, 'Brain'); if (b) b.seenBy = tick; } }
  return n;
}
function decide(w, grid, v, tick) {
  const S = v.spotted; if (!S || v.move) return; const c = chiefOf(w, v); if (c == null || w.get(c, 'Brain').asleep || hourOf(tick) < 6.5 || hourOf(tick) > 12 || v.duel || workOf(w, v) != null && waiting(w.get(workOf(w, v), 'Structure')) > 0) return;
  const at = campSpot(grid, S.x, S.y); v.spotted = null; if (!at) { v.leanAt = tick; return; }
  const half = workOf(w, v), U = half != null ? jobAt(w.get(half, 'Structure')) : null; if (U) for (const [k, n] of Object.entries(U.got ?? {})) put(storeOf(w, v), k, n);
  if (U && w.get(half, 'Structure').up) { w.get(half, 'Structure').up = undefined; v.workAt = null; v.aim = null; grid.buildVersion++; }   // lo que estaban agrandando sigue otro día, en el lugar nuevo
  else if (half != null) { const p = w.get(half, 'Position'); grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)] = 0; grid.buildVersion++; w.destroy(half); v.workAt = null; }
  v.move = { at, since: tick, from: [...v.center] }; say(v, tick, `La caza se terminó acá. ${S.by} vio ${S.n} animales lejos, y ${nameOf(w, c)} mandó levantar el campamento`, true);
  const q = w.get(c, 'Position'); floatText(q.x, q.y - 1.3, '¡Nos vamos!', '#f2c94c');
}
export function campSpot(grid, x, y) { let best = null, bd = 1e9; for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const d = Math.hypot(dx, dy); if (d < bd && canHut(grid, x + dx, y + dy)) { bd = d; best = [x + dx, y + dy]; } } return best; }
// Se desarma: deja de ocupar lugar, y desde ahí va atrás del que lo arrastra.
export function pack(w, grid, v, e) {
  const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)] = 0; st.loose = true; st.cart = townKnows(v, 'wheel') || undefined; st.lit = false; if (st.kind === 'pit') { st.meat = 0; st.cuts = undefined; } if (st.kind === 'smoker') { const s = storeOf(w, v); putAll(s, smoked(st, st.ready ?? 0)); const raw = st.cuts ?? {}; putAll(s, raw); put(s, 'meat', Math.max(0, (st.hung ?? 0) - amount(raw))); st.hung = st.ready = 0; st.cuts = undefined; }
  civicPack(w, v, e);
  if (st.kind === 'hut') { const I = w.get(e, 'Inventory'), s = storeOf(w, v); if (I && s) { putAll(s, I.items); I.items = {}; } }   // lo que guardaban en la casa va con lo de todos en la mudanza
  if (st.kind === 'hut') { for (const o of st.owners) if (w.has(o, 'Home')) w.get(o, 'Home').hut = null; st.owners = []; v.huts = v.huts.filter(h => h !== e); } grid.buildVersion++;
}
// ¿Entra acá sin tocar el dibujo de nada de lo que ya está armado?
export const artOf = (w, e) => drawnBox({ ...w.get(e, 'Structure'), loose: false });
export const roomFor = (w, grid, e, [x, y]) => roomToBuild(grid, x, y, artOf(w, e), w.real ?? w);
export function plant(w, grid, v, e, x, y, tick) {
  const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); p.x = x + 0.5; p.y = y + 0.5; st.loose = false; st.cart = undefined; st.drag = null; st.camp = v.move?.since ?? 0; if (!st.totem) grid.blocked[y * grid.w + x] = 1;
  if (st.totem) { Object.assign(v, { center: [x, y], streets: null, noStreet: null, moved: tick, resettled: true, leanAt: null }); if (v.move) v.move.planted = tick; }
  if (st.kind === 'hut') { v.huts.push(e); rehome(w, v); } civicDone(w, v, e); grid.buildVersion++;
}
function moving(w, grid, v, tick) {
  const M = v.move; if (!M) return; const late = tick - M.since > TPD * 1.5;
  for (const e of mineOf(w, v)) { const s = w.get(e, 'Structure'); if (s.drag != null && w.get(s.drag, 'Brain')?.job?.type !== 'Decamp') s.drag = null; }   // lo soltó: espera ahí hasta que otro lo levante
  const left = mineOf(w, v).filter(e => { const s = w.get(e, 'Structure'); return s.kind !== 'work' && s.camp !== M.since; });
  if (left.length && !late) return;
  if (left.length) for (const e of left) { const s = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (!s.loose) { s.camp = M.since; continue; } if (isWide(s)) { s.camp = M.since; s.drag = null; continue; } if (s.totem || M.planted) { const at = campSpot(grid, Math.floor(p.x), Math.floor(p.y)) ?? [Math.floor(p.x), Math.floor(p.y)]; plant(w, grid, v, e, at[0], at[1], tick); } }
  v.move = null; v.resettled = true; v.moves = (v.moves ?? 0) + 1; say(v, tick, late ? 'Dejaron de andar y armaron el campamento donde estaban' : 'Llegaron todos: el campamento ya está armado en el lugar nuevo', true);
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
// Lo grande que quedó cargado porque no había dónde ponerlo: apenas hay lugar cerca, lo arman ahí.
function settleWide(w, grid, v, tick) { for (const e of mineOf(w, v)) { const s = w.get(e, 'Structure'); if (!s.loose || !isWide(s)) continue; const at = clearing(w, grid, v, 6, false, WIDE); if (at) { plant(w, grid, v, e, at[0], at[1], tick); v.resettled = true; } } }
// La carne colgada se ahúma sola mientras haya humo: medio día cada tanda.
const SMOKE_DAYS = 0.4;
export const SMOKE_ROOM = 8;
function smoking(w, v) { const e = smokerOf(w, v), s = e != null ? w.get(e, 'Structure') : null; if (!s || !(s.hung > 0)) return; s.left = (s.left ?? SMOKE_DAYS) - 20 / TPD; if (s.left <= 0) { s.ready = (s.ready ?? 0) + s.hung; s.hung = 0; s.left = null; } }
function standing(w, v) { const L = mineOf(w, v).map(e => w.get(e, 'Structure')); return { homes: L.filter(s => s.kind === 'hut').length, pit: L.some(s => s.kind === 'pit'), ring: L.some(s => s.kind === 'ring'), smoker: L.some(s => s.kind === 'smoker'), horde: Math.max(0, ...L.map(s => s.horde ?? 0)) }; }
// Al que gana lo siguen casi todos; el que se cree más y no lo quiere, no (es el que un día lo desafía).
function followers(w, v, people) { const c = chiefOf(w, v); v.head = c ?? undefined; for (const e of people) { const b = w.get(e, 'Brain'); b.head = c === e || undefined; b.follows = c == null ? undefined : e === c || opinion(w, e, c) + 0.25 > (mindOf(w, e).bold - 0.6) * 0.9 ? c : e; } }
export function orcTownSystem(w, world, grid, v, rng, tick) {
  guardSystem(w, world, grid, v, rng, tick);
  const st = w.get(v.storage, 'Structure'); if (!st?.totem) return;                       // todavía lo están tallando (world/race-start.js)
  if (tick % 20) return; smoking(w, v);
  const people = folkOf(w, v); civicSystem(w, world, grid, v, rng, tick); moving(w, grid, v, tick);
  if (tick % 100 === 0) for (const e of people) { const b = w.get(e, 'Brain'); b.lean = v.leanAt != null || undefined; b.boss = v.chief === e || undefined; }
  st.hung = (v.trophies ?? []).slice(-8).map(t => t.id);
  if (tick % 100 === 0) { plan(w, grid, v, tick, people); chiefs(w, v, rng, tick, people); lean(w, v, tick, people); decide(w, grid, v, tick); beasts(world, v, tick, people);
    followers(w, v, people); if (!v.move) loreSystem(w, v, tick, people, standing(w, v)); if (v.stageNews) { say(v, tick, `${v.faction?.name ?? 'El campamento'} ${stageOf(v)?.said ?? ''}`, true); v.stageNews = 0; } }
  if (tick % 300 === 0 && !v.move) settleWide(w, grid, v, tick);
  if (tick % 300 === 0 && !v.move) rehome(w, v, tick, grid);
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
  if (t === 'SmokeMeat') return 'Despacio. El humo no tiene apuro, y yo tampoco.';
  if (t === 'Roast') return 'Vuelta y vuelta, hasta que chille la grasa.';
  if (t === 'WarDrum') return j.lead ? 'El tambor habla mejor que yo.' : 'Siento el tambor en la panza.';
  if (t === 'TrophyHunt') return 'Ese cráneo va a quedar lindo en el tótem.';
  const lore = loreThought(w, e, tick); if (lore) return lore;
  if (Math.floor(tick / 400 + e) % 3) return '';
  return b.lean ? 'Ya no hay huellas frescas por acá.' : b.boss ? 'Si como yo primero, es porque voy yo adelante.' : mindOf(w, e).bold > 0.8 ? 'Un día de estos, al círculo.' : 'Panza llena, lanza afilada. ¿Qué más?';
}

const FIRE = [0.95, 0.52, 0.2], TORCH = [0.92, 0.58, 0.26];
export function orcLights(w) {
  const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if (s.folk !== 'orc' || s.kind === 'work' || s.loose) continue; const p = w.get(e, 'Position'); if (s.kind === 'pit' && s.lit) out.push([p.x, p.y + 0.2, 3.4, 0.5, FIRE]); else if (s.horde && s.owners?.length) { const up = s.horde > 1 ? 0.85 : 0; out.push([p.x, p.y + 0.2 - up, 2.6 + s.horde * 0.5, 0.42, FIRE]); if (s.horde > 2) for (const k of [-2.8, 2.8]) out.push([p.x + k, p.y - 0.6, 1.8, 0.26, TORCH]); } else if (s.kind === 'smoker' && s.hung > 0) out.push([p.x, p.y + 0.2, 1.5, 0.28, FIRE]); else if (s.totem) out.push([p.x + 0.8, p.y + 0.1, 2, 0.3, TORCH]); }
  return out;
}
