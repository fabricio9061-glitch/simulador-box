// Los elfos: gente del bosque que no tala, no caza y no clava nada. Solo llega desde el menú Vida.
// · Sus casas no se construyen: se plantan. La semilla crece mientras tenga agua, y tres veces hay que guiarle las ramas a mano para que se abra una puerta y se cierre
//   un techo. Así hacen los khasi de Meghalaya sus puentes de raíces vivas: los guían y los atan de a poco, entre todos, y cada año aguantan más
//   (en.wikipedia.org/wiki/Living_root_bridge). Acá tarda un día y no quince años.
// · En los cuentos del norte, los elfos bailaban de noche en el pasto, y donde bailaban quedaba un círculo de hongos (los älvringar suecos); vivían en los bosques, y a
//   veces adentro de un árbol grande (en.wikipedia.org/wiki/Elf). De ahí el claro de la danza y que se escondan entre las hojas.
// · Curan: tienen un huerto de hierbas y salen a buscar al que está lastimado, sea persona, ciervo o lobo. El animal se acuerda.
// · Crecen por etapas (race-lore.js), hasta un bosque sagrado. En Mawphlang, también en Meghalaya, hay uno de verdad: de ahí no se saca ni una hoja
//   (downtoearth.org.in/news/nature-s-timeless-abode-59409). Las secuoyas toman agua de la niebla (fs.usda.gov, psw_gtr238_273): de ahí el manantial. Y un tocón
//   de kauri sigue vivo porque los vecinos le pasan savia por las raíces (Bader y Leuzinger, 2019, sciencedaily.com/releases/2019/07/190725150952.htm).
// · Cada uno planta su árbol, y ese es su árbol toda la vida. Eso, el árbol madre y que curen a los tocones es decisión nuestra.
import { isMeat } from '../data/meats.js';
import { owes } from '../ai/kith.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf, phaseOf } from '../core/calendar.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage, displayName } from '../entities/spawn.js';
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { isElf } from '../data/races.js?v=949';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { rehome } from './housing.js';
import { orchardPlan } from './harvest.js';
import { mindOf } from '../ai/mind.js';
import { headOf, headSystem, loreSystem, loreThought, stageOf, townKnows } from './race-lore.js?v=949';
import { REGROW_DAYS, SAPLING_TICKS, treeAt } from './trees.js';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=949';
import { TOWN_COST, TOWN_FIRST, TOWN_ORDER, TOWN_WHY, isCivic, townDone, townHalf } from '../data/race-town.js?v=949';
import { civicDone, civicSite, civicSystem, guardSystem, civicWish } from './race-town.js?v=949';

export const DAYS = { home: 0.26, herbs: 0.14, glade: 0.15, home2: 0.3, spring: 0.2, grove1: 0.5, grove2: 0.55, grove3: 0.6, bighome: 0.6, sacred: 1.5, ...TOWN_COST.elf }, KNOTS = 3;    // días con agua que tarda en crecer cada cosa, y cuántas veces hay que guiarle las ramas
export const DRINK = 0.28, SOAK = 0.56;                                     // lo que le dura un viaje de agua, y lo más que guarda la tierra (en días)
export const HERBS = 8, HERB_DAYS = 0.14, MOTHER_DAYS = 4;                 // hierbas que entran en el huerto, lo que tarda cada una, y lo que tarda el árbol madre en llegar a su altura
const DONE = {
  spring: { kind: 'spring', name: 'Manantial del rocío', beds: 0, n: 1 }, grove1: { kind: 'hut', grove: 1, name: 'Casas en la copa', beds: 4, level: 1 },
  bighome: { kind: 'hut', name: 'Casa alta', beds: 4, level: 2 }, sacred: { kind: 'hut', grove: 3, name: 'Bosque sagrado', beds: 14, level: 1 },
  home: { kind: 'hut', name: 'Casa viva', beds: 3, level: 1 }, herbs: { kind: 'herbs', name: 'Huerto de hierbas', beds: 0, n: 1, wet: 0.2 }, glade: { kind: 'glade', name: 'Claro de la danza', beds: 0 }, ...townDone('elf'),
};
export const YOUNG = { home: 'Casa que está creciendo', herbs: 'Huerto recién plantado', glade: 'Claro que está creciendo', spring: 'Manantial que está creciendo', grove1: 'Árbol grande que está creciendo', bighome: 'Casa alta que está creciendo', sacred: 'Bosque que está creciendo', ...townHalf('elf') };
// Lo que sigue creciendo donde ya está: qué queda y qué hay que saber. Lo que falta va en Structure.up, igual que en una planta nueva.
export const GROW = {
  home2: { needs: 'graft', set: { level: 2, beds: 4, name: 'Casa alta' }, label: 'Le está creciendo otro piso' },
  grove2: { needs: 'bridge', set: { grove: 2, beds: 8, name: 'Bosque unido' }, label: 'Le están creciendo los puentes' },
  grove3: { needs: 'glow', set: { grove: 3, beds: 14, name: 'Bosque sagrado' }, label: 'La savia está empezando a alumbrar' },
};
const TIES = { grove1: 4, grove2: 5, grove3: 6, sacred: 9 };                // lo grande lleva más manos
export const knotsOf = of => TIES[of] ?? KNOTS;
export const growAt = st => (st?.kind === 'work' ? st : st?.up ?? null);   // lo que está creciendo ahí, sea planta nueva o algo que se agranda
export const SPRING = 4;                                                    // cuántos viajes de agua guarda el manantial
const SEEDS = ['walnut', 'apple', 'cherry', 'orange', 'date', 'berries'];
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const elfTown = v => v?.race === 'elf';
export const grown = (w, e) => lifeStage(w, e) !== 'young';
export const mineOf = (w, v) => [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return s.folk === 'elf' && (s.village ?? 0) === (v.id ?? 0); });
const oneOf = (w, v, kind) => mineOf(w, v).find(e => w.get(e, 'Structure').kind === kind) ?? null;
export const herbsOf = (w, v) => oneOf(w, v, 'herbs');
export const gladeOf = (w, v) => oneOf(w, v, 'glade');
export const springOf = (w, v) => oneOf(w, v, 'spring');
export const groveOf = (w, v) => mineOf(w, v).find(e => w.get(e, 'Structure').grove) ?? null;
export const sproutOf = (w, v) => (v?.workAt != null && w.has(v.workAt, 'Structure') && growAt(w.get(v.workAt, 'Structure')) ? v.workAt : null);
export const FARE = ['berries', 'honey', 'egg', 'milk', 'bread', ...GOOD_FOOD_LIST.filter(k => !isMeat(k) && k !== 'dfish')];   // nada de un animal muerto
export const foodOf = s => FARE.reduce((n, k) => n + countOf(s, k), 0);
export const seedIn = s => SEEDS.find(k => countOf(s, k) > 0) ?? null;

// ---- lo que hacen crecer ----
function nextWork(w, v, people) {
  const L = mineOf(w, v).map(e => w.get(e, 'Structure')), huts = L.filter(q => q.kind === 'hut'), homes = huts.length, beds = huts.reduce((n, q) => n + q.beds, 0), adults = people.filter(e => grown(w, e)), s = storeOf(w, v);
  if (!homes) return 'home';
  if (!L.some(q => q.kind === 'herbs')) return 'herbs';
  if (adults.length >= 2 && !L.some(q => q.kind === 'glade')) return 'glade';
  if (beds < adults.length) return 'home';
  const aim = wish(w, v, L, adults); if (aim) return aim;
  const pair = ['M', 'F'].every(x => adults.some(e => w.get(e, 'Sex').sex === x));
  return pair && beds < people.length + 2 && foodOf(s) >= people.length * 3 ? 'home' : null;
}
// Con lo primero hecho, quien guía elige qué crece después, según cómo es (v.aim guarda qué pidió y por qué).
const WHY = { grove: ['sueña con vivir entre las hojas', 'no le tiene miedo a la altura'], home2: ['quiere que todos duerman más cómodos', 'le gustan las casas con lugar para muchos'], spring: ['no quiere que nadie camine tanto por el agua', 'le puede la curiosidad por el rocío'], ...TOWN_WHY.elf };
const ORDER = { grove1: 'hacer crecer un árbol para vivir arriba', grove2: 'unir los árboles con puentes vivos', grove3: 'llevar la savia que alumbra a todo el bosque', home2: 'darle otro piso a una casa', spring: 'juntar el rocío en un manantial', ...TOWN_ORDER.elf };
export const orderText = v => `${v.aim.who} pidió ${ORDER[v.aim.of]}: ${v.aim.why}`;
function wish(w, v, L, adults) {
  const e = headOf(w, v); if (e == null || adults.length < 3) return null; const m = mindOf(w, e), S = [], k = q => townKnows(v, q), G = groveOf(w, v), g = G != null ? w.get(G, 'Structure').grove : 0;
  if (!g && k('graft')) S.push(['grove1', 0.65 + m.bold * 0.5, 'grove']); else if (g && g < 3 && k(GROW[`grove${g + 1}`].needs)) S.push([`grove${g + 1}`, 0.6 + m.bold * 0.5, 'grove', G]);
  if (k('graft')) { const h = mineOf(w, v).find(o => { const s = w.get(o, 'Structure'); return s.kind === 'hut' && !s.grove && (s.level ?? 1) < 2; }); if (h != null) S.push(['home2', 0.3 + m.social * 0.6, 'home2', h]); }
  if (k('fog') && !L.some(q => q.kind === 'spring')) S.push(['spring', 0.5 + m.curious * 0.6, 'spring']);
  civicWish(w, v, m, S);
  if (!S.length) return null; const [of, s, why, on, alt] = S.sort((a, b) => b[1] - a[1])[0]; v.aim = { of, who: nameOf(w, e), why: WHY[why][alt ?? (s > 0.95 ? 1 : 0)], on }; return of;
}
const begin = of => ({ of, seed: 1, g: 0, wet: 0.02, knots: 0, by: [] });
function plan(w, grid, v, tick, people) {
  if (sproutOf(w, v) != null || !people.some(e => grown(w, e)) || tick < (v.noWork ?? 0)) return;
  v.aim = null; const of = nextWork(w, v, people); if (!of) return;
  if (GROW[of]) { w.get(v.aim.on, 'Structure').up = begin(of); v.workAt = v.aim.on; say(v, tick, orderText(v)); return; }
  if (!seedIn(storeOf(w, v))) { v.noWork = tick + 200; return; }            // sin una semilla no hay casa: primero, a juntar
  const at = isCivic({ kind: of }) ? civicSite(w, grid, v, of) : of === 'grove1' ? clearing(w, grid, v, 6, false, [-4, 4, -4, 1]) : clearing(w, grid, v, of === 'glade' ? 5 : 4, of === 'glade'); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of, name: YOUNG[of], folk: 'elf', g: 0, wet: 0, knots: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e; if (v.aim) say(v, tick, orderText(v));
}
// Desde Construir, sobre el árbol que ya tienen. now lo deja crecido; si no, lo hacen crecer ellos. Devuelve false si no hay qué agrandar.
export function growGrove(w, grid, v, of, now) {
  const e = of === 'sacred' ? groveOf(w, v) : null, st = e != null ? w.get(e, 'Structure') : null; if (!st || st.grove >= 3) return false;
  if (now) { if (st.up) { st.up = undefined; if (v.workAt === e) v.workAt = null; } Object.assign(st, GROW.grove3.set); rehome(w, v); grid.buildVersion++; return true; }
  if (st.up || sproutOf(w, v) != null) return !!st.up; st.up = begin(`grove${st.grove + 1}`); v.workAt = e; v.aim = null; return true;
}
export const wantsHands = q => { const st = growAt(q); return !!st && (!st.seed || (st.knots < knotsOf(st.of) && st.g >= (st.knots + 1) / knotsOf(st.of) - 1e-6)); };   // hay que plantar la semilla, o ya creció hasta donde llega sola
export const wantsWater = st => (growAt(st) ? !!growAt(st).seed && !wantsHands(st) && growAt(st).wet < 0.16 : st.kind === 'herbs' && (st.n ?? 0) < HERBS && st.wet < 0.05);
const FIRSTS = {
  home: n => `${n} ató la última rama de la primera casa viva`, herbs: n => `${n} plantó el huerto: ya hay con qué curar`, glade: n => `${n} abrió el claro de la danza: esta noche se baila`,
  spring: n => `${n} tendió la última hebra del manantial: el rocío ya cae solo`, grove1: n => `${n} subió la escalera viva: ya hay casas arriba del árbol`, home2: n => `${n} ató el segundo piso de la primera casa alta`,
  grove2: n => `${n} cruzó el primer puente vivo sin tocar el suelo`, grove3: n => `${n} ató la última rama, y el bosque entero se encendió`,
  ...TOWN_FIRST.elf,
};
export function knot(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'), U = growAt(st); if (!wantsHands(st)) return false; if (!U.by.includes(who)) U.by.push(who);
  if (!U.seed) return false;
  if (++U.knots < knotsOf(U.of)) return false;
  if (st.up) {
    const of = U.of; st.up = undefined; Object.assign(st, GROW[of].set); st.by = [...new Set([...(st.by ?? []), ...U.by])]; v.workAt = null; v.aim = null; grid.buildVersion++; rehome(w, v);
    if (!(v.firsts ??= {})[of]) { v.firsts[of] = 1; say(v, tick, FIRSTS[of](nameOf(w, who)), true); } return true;
  }
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.workAt = null; v.aim = null; Object.assign(st, DONE[of]); st.of = st.g = st.knots = undefined; if (of !== 'herbs') st.wet = undefined;
  if (st.kind === 'hut') { v.huts.push(e); rehome(w, v); }
  civicDone(w, v, e); grid.buildVersion++; if (first && FIRSTS[of]) say(v, tick, FIRSTS[of](nameOf(w, who)), true); return true;
}
function growAll(w, grid, v, dt) {
  const rain = grid.weather === 'rain';
  for (const e of mineOf(w, v)) {
    const st = w.get(e, 'Structure'); if (st.heart) { st.g = Math.min(1, (st.g ?? 0) + dt / MOTHER_DAYS); continue; }
    if (st.kind === 'spring') { st.n = Math.min(SPRING, (st.n ?? 0) + dt * (rain ? 14 : 5)); continue; }   // gota a gota, del aire; con lluvia, enseguida
    const U = growAt(st) ?? (st.kind === 'herbs' ? st : null); if (!U || (U !== st || st.kind === 'work') && !U.seed) continue;
    if (rain) U.wet = Math.min(SOAK, (U.wet ?? 0) + dt * 4); if (!(U.wet > 0)) continue; U.wet = Math.max(0, U.wet - dt);
    if (st.kind === 'herbs') st.n = Math.min(HERBS, (st.n ?? 0) + dt / HERB_DAYS); else U.g = Math.min(1, (U.knots + 1) / knotsOf(U.of), U.g + dt / DAYS[U.of]);
  }
}

// ---- lo que recuerdan entre todos, que es de lo que cantan ----
export function deed(v, tick, k, who, what) { const L = (v.deeds ??= []); L.push({ k, who, what, day: Math.floor(tick / TPD) + 1 }); if (L.length > 40) L.shift(); }
export function songOf(w, v, e, rng) {
  const L = v.deeds ?? [], q = L.length ? L[Math.max(0, L.length - 1 - Math.floor(rng() * Math.min(6, L.length)))] : null;
  if (!q) return 'la semilla que trajeron de lejos';
  return q.k === 'heal' ? `cómo ${q.who} curó a ${q.what}` : q.k === 'tree' ? `el árbol que plantó ${q.who}` : q.k === 'stump' ? `el tocón que ${q.who} hizo brotar` : q.k === 'lost' ? `el árbol que perdió ${q.who}` : 'los árboles que ya no están';
}

// ---- los árboles de alrededor ----
export const REACH = 17;
// Los tocones que se pueden salvar: cortados o quemados, todavía con raíz, y fuera de la tierra de otro pueblo.
export function stumpsNear(grid, v, tick) {
  const [cx, cy] = v.center, out = [];
  for (let y = Math.max(1, cy - REACH); y <= Math.min(grid.h - 2, cy + REACH); y++) for (let x = Math.max(1, cx - REACH); x <= Math.min(grid.w - 2, cx + REACH); x++) {
    const i = y * grid.w + x; if (grid.tree[i] || grid.treeCutUntil[i] - tick <= SAPLING_TICKS + TPD * 0.25 || !treeAt(grid, i) || grid.fire?.[i] || grid.blocked[i] || grid.built[i] || grid.farm[i] || (grid.terr && grid.terr[i] >= 0 && grid.terr[i] !== (v.id ?? 0))) continue;
    out.push(i);
  }
  return out;
}
// Le limpian la base y la raíz vuelve a echar varas: en unos días es un árbol. Es lo que se hace en los montes que se cortan y rebrotan de la misma cepa.
export function resprout(grid, i, tick) { grid.treeCutUntil[i] = tick + SAPLING_TICKS; if (grid.snag) grid.snag[i] = 0; grid.treeVersion++; }
function mournCuts(w, grid, v, tick, people) {
  const [cx, cy] = v.center, fresh = REGROW_DAYS * TPD - 320; let n = 0;
  for (let y = Math.max(1, cy - REACH); y <= Math.min(grid.h - 2, cy + REACH); y++) for (let x = Math.max(1, cx - REACH); x <= Math.min(grid.w - 2, cx + REACH); x++) { const i = y * grid.w + x; if (!grid.tree[i] && grid.treeCutUntil[i] - tick > fresh && !grid.built[i] && !grid.farm[i] && !grid.blocked[i]) n++; }
  if (!n) return; v.felled = (v.felled ?? 0) + n; for (const e of people) if (!w.get(e, 'Brain').asleep) feel(w, e, 'tristeza', 'cerca de su casa cayó un árbol', tick, 300);
  if (v.cutDay !== Math.floor(tick / TPD)) { v.cutDay = Math.floor(tick / TPD); say(v, tick, n === 1 ? 'Cerca del árbol madre cayó un árbol' : `Cerca del árbol madre cayeron ${n} árboles`); deed(v, tick, 'cut', null, n); }
}
export const treeLives = (grid, i, tick) => !!grid.tree[i] || (grid.treeCutUntil[i] > 0 && grid.treeCutUntil[i] - tick <= SAPLING_TICKS + 5);   // de pie o todavía brote (entre que cumple y que se para pasa un rato: ahí tampoco está perdido)
function ownTrees(w, grid, v, tick, people) {
  for (const e of people) {
    const b = w.get(e, 'Brain'); if (b.myTree == null || treeLives(grid, b.myTree, tick)) continue;
    b.myTree = null; b.lostTree = tick; feel(w, e, 'duelo', 'perdió su árbol', tick, TPD / 2); deed(v, tick, 'lost', nameOf(w, e)); say(v, tick, `${nameOf(w, e)} perdió su árbol`, true);
  }
}

// ---- a quién hay que curar ----
export const hurtOf = (w, o) => { const h = w.get(o, 'Health'), s = w.get(o, 'Sick'); return Math.max(1 - h.hp / h.max, s && s.kind !== 'zombie' && s.kind !== 'peste' && s.kind !== 'mutageno' && !(s.treatedUntil > 0 && s.severity < 0.3) ? 0.2 + s.severity * 0.6 : 0, h.venom > 0 ? 0.6 : 0); };
export function someoneHurt(w, v, tick) {
  let best = null, bs = 0;
  for (const o of w.query('Species', 'Health', 'Position', 'Brain')) {
    if (w.has(o, 'Carcass')) continue; const b = w.get(o, 'Brain'); if (b.inDen || b.mad?.z || w.get(o, 'Mover')?.aloft || tick < (b.elfAt ?? 0) || (b.inside && !w.has(o, 'Person'))) continue;
    const hurt = hurtOf(w, o); if (hurt < 0.32) continue; const p = w.get(o, 'Position'), d = Math.hypot(p.x - v.center[0], p.y - v.center[1]); if (d > 28) continue;
    const j = b.job?.type; if (j === 'Hunt' || j === 'Frenzy' || j === 'Flee') continue; const s = hurt * (isElf(w, o) ? 1.6 : 1) / (8 + d); if (s > bs) { bs = s; best = o; }
  }
  return best;
}
const whoIs = (w, o) => (w.has(o, 'Person') ? nameOf(w, o) : displayName(w, o));
export function healed(w, v, e, o, tick) {
  const h = w.get(o, 'Health'), b = w.get(o, 'Brain'), s = w.get(o, 'Sick'), n = whoIs(w, o); h.hp = Math.min(h.max, h.hp + h.max * (townKnows(v, 'balm') ? 0.7 : 0.45)); h.venom = 0; if (s) s.treatedUntil = tick + TPD * 0.8; b.elfAt = tick + TPD * 0.4;
  if (!w.has(o, 'Person')) { owes(w, o, e, 0.6, tick, 'curó'); (b.owes ??= []).push(e); if (b.owes.length > 6) b.owes.shift(); } else feel(w, o, 'alegria', 'un elfo lo curó', tick, 400);
  const M = w.get(e, 'Brain'); (M.cured ??= []).push({ n, day: Math.floor(tick / TPD) + 1 }); if (M.cured.length > 12) M.cured.shift(); feel(w, e, 'alegria', 'alguien ya no sufre', tick, 400);
  v.cures = (v.cures ?? 0) + 1; deed(v, tick, 'heal', nameOf(w, e), n); if (v.cureDay !== Math.floor(tick / TPD)) { v.cureDay = Math.floor(tick / TPD); say(v, tick, `${nameOf(w, e)} curó a ${n} con hierbas del huerto`); }
}

// ---- cada bosque ----
export function elfTownSystem(w, world, grid, v, rng, tick) {
  guardSystem(w, world, grid, v, rng, tick);
  const st = w.get(v.storage, 'Structure'); if (!st?.heart) return;                       // la semilla todavía no prendió (world/race-start.js)
  if (tick % 20) return;
  civicSystem(w, world, grid, v, rng, tick); growAll(w, grid, v, 20 / TPD); if (st.g >= 1 && !v.tall) { v.tall = 1; say(v, tick, 'El árbol madre llegó a su altura y se llenó de flores', true); }
  if (tick % 100 === 0) {
    const people = folkOf(w, v); plan(w, grid, v, tick, people);
    if (tick % 200 === 0) { ownTrees(w, grid, v, tick, people); v.hurt = someoneHurt(world, v, tick); }
    if (tick % 300 === 0) { mournCuts(w, grid, v, tick, people); v.sprouting = stumpsNear(grid, v, tick); rehome(w, v, tick, grid); }
    if (tick % 600 === 0) v.orchardPlan = orchardPlan(grid, v, storeOf(w, v), people.length, tick);   // plantan frutales de lo que juntan: es su comida
    loreSystem(w, v, tick, people, standing(w, v)); if (v.stageNews) { say(v, tick, `${v.faction?.name ?? 'El pueblo'} ${stageOf(v)?.said ?? ''}`, true); v.stageNews = 0; }
    headSystem(w, v, tick, people, e => { const b = w.get(e, 'Brain'), k = w.get(e, 'Skills'); return Math.min(1.2, (b.cured?.length ?? 0) * 0.15) + (b.myTree != null ? 0.25 : 0) + ((k?.farm ?? 0) + (k?.build ?? 0)) * 1.2 + Math.min(0.5, (w.get(e, 'Age')?.ticks ?? 0) / TPD / 60); });
    v.well = springOf(w, v);
    if (tick % 600 === 0 && townKnows(v, 'roots') && v.sprouting?.length) { const i = v.sprouting[Math.floor(rng() * v.sprouting.length)]; if (!grid.tree[i] && grid.treeCutUntil[i] - tick > SAPLING_TICKS) { resprout(grid, i, tick); v.sprouting = v.sprouting.filter(j => j !== i); v.fed = (v.fed ?? 0) + 1; if (v.fed === 1) say(v, tick, 'Un tocón brotó solo: los árboles de al lado le pasaron savia por las raíces'); } }
  }
}
function standing(w, v) { const G = groveOf(w, v); return { homes: mineOf(w, v).filter(e => w.get(e, 'Structure').kind === 'hut').length, herbs: herbsOf(w, v) != null, glade: gladeOf(w, v) != null, spring: springOf(w, v) != null, grove: G != null ? w.get(G, 'Structure').grove : 0 }; }
export function heartUp(st, grid) { Object.assign(st, { heart: true, folk: 'elf', name: 'Árbol madre' }); st.g ??= 0.12; grid.buildVersion++; }
// La primera noche de cada temporada comen todos juntos en el claro.
export const feastNow = (v, tick) => v.feast !== phaseOf(tick) && hourOf(tick) > 19;

// ---- lo que piensan ----
export function elfThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, t = j?.type;
  if (!isElf(w, e)) {
    const S = b.sawStar; if (S?.race !== 'elf' || tick - S.at > TPD * 2) return '';
    if (t === 'GazeAlien') return S.st === 'run' ? 'Salió de entre los árboles sin hacer ruido. No me gusta.' : S.st === 'greet' ? 'Me saludó como si me conociera de antes.' : 'No se le mueve ni una hoja al pasar.';
    return Math.floor(tick / 500 + e) % 4 ? '' : 'Dicen que de noche bailan en un círculo de hongos.';
  }
  if (t === 'Nurture') return j.phase === 'pour' ? 'Tomá, despacito. No hay apuro.' : 'Tiene sed. Se le nota en las hojas.';
  if (t === 'GuideBranch') return 'Por acá, así. Vos solo tenés que crecer.';
  if (t === 'HealBeast') return j.phase === 'heal' ? 'Quieto. Ya pasa, ya pasa.' : 'Le duele. Lo oigo desde acá.';
  if (t === 'Resprout') return 'Abajo sigue vivo. Solo hay que acordárselo.';
  if (t === 'OwnTree') return j.plant ? 'Vamos a crecer juntos, vos y yo.' : 'Le cuento mi día. Él no me interrumpe.';
  if (t === 'TreeHide') return j.up ? 'Quieto como una rama. Que siga de largo.' : 'Al árbol, rápido.';
  if (t === 'MoonDance') return j.lead ? 'Esta la aprendí del viento.' : 'La luna marca el paso.';
  const lore = loreThought(w, e, tick); if (lore) return lore;
  if (b.lostTree && tick - b.lostTree < TPD) return 'Había un árbol que era mío. Ahora hay un hueco.';
  if (Math.floor(tick / 400 + e) % 3) return '';
  return b.cured?.length && (e + tick) % 2 ? 'Los que curé andan por ahí. Me gusta pensar en eso.' : b.myTree == null ? 'Todavía no encontré el lugar para mi árbol.' : 'El bosque no tiene apuro. Yo tampoco.';
}

// ---- luces de noche: las flores del árbol madre, las ventanas, los hongos del claro ----
const GOLD = [0.86, 0.72, 0.36], MOON = [0.5, 0.66, 0.6], SAP = [0.46, 0.84, 0.74];
export function elfLights(w) {
  const out = []; for (const e of w.query('Structure', 'Position')) {
    const s = w.get(e, 'Structure'); if (s.folk !== 'elf' || s.kind === 'work') continue; const p = w.get(e, 'Position');
    out.push(s.heart ? [p.x, p.y - 1.4 * (0.4 + (s.g ?? 1) * 0.6), 2.2 + (s.g ?? 1) * 1.8, 0.34, GOLD] : s.kind === 'glade' ? [p.x, p.y, 3, 0.3, MOON] : s.grove ? [p.x, p.y - 1.6, 2.6 + s.grove * 1.3, s.grove > 2 ? 0.34 : 0.26, s.grove > 2 ? SAP : GOLD] : s.kind === 'hut' ? [p.x, p.y + 0.1, 1.9, 0.26, GOLD] : [p.x, p.y, 1.4, 0.12, MOON]);
  }
  return out;
}
