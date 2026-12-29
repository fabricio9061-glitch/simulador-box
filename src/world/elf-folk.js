// Los elfos: gente del bosque que no tala, no caza y no clava nada. Solo llega desde el menú Vida.
// · Sus casas no se construyen: se plantan. La semilla crece mientras tenga agua, y tres veces hay que guiarle las ramas a mano para que se abra una puerta y se cierre
//   un techo. Así hacen los khasi de Meghalaya sus puentes de raíces vivas: los guían y los atan de a poco, entre todos, y cada año aguantan más
//   (en.wikipedia.org/wiki/Living_root_bridge). Acá tarda un día y no quince años.
// · En los cuentos del norte, los elfos bailaban de noche en el pasto, y donde bailaban quedaba un círculo de hongos (los älvringar suecos); vivían en los bosques, y a
//   veces adentro de un árbol grande (en.wikipedia.org/wiki/Elf). De ahí el claro de la danza y que se escondan entre las hojas.
// · Curan: tienen un huerto de hierbas y salen a buscar al que está lastimado, sea persona, ciervo o lobo. El animal se acuerda.
// · Cada uno planta su árbol, y ese es su árbol toda la vida. Eso, el árbol madre y que curen a los tocones es decisión nuestra.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf, phaseOf } from '../core/calendar.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage, displayName } from '../entities/spawn.js';
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { isElf } from '../data/races.js?v=626';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { rehome } from './housing.js';
import { orchardPlan } from './harvest.js';
import { REGROW_DAYS, SAPLING_TICKS, treeAt } from './trees.js';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=626';

export const DAYS = { home: 0.38, herbs: 0.2, glade: 0.22 }, KNOTS = 3;    // días con agua que tarda en crecer cada cosa, y cuántas veces hay que guiarle las ramas
export const DRINK = 0.28, SOAK = 0.56;                                     // lo que le dura un viaje de agua, y lo más que guarda la tierra (en días)
export const HERBS = 8, HERB_DAYS = 0.14, MOTHER_DAYS = 4;                 // hierbas que entran en el huerto, lo que tarda cada una, y lo que tarda el árbol madre en llegar a su altura
const DONE = {
  home: { kind: 'hut', name: 'Casa viva', beds: 3, level: 1 }, herbs: { kind: 'herbs', name: 'Huerto de hierbas', beds: 0, n: 1, wet: 0.2 }, glade: { kind: 'glade', name: 'Claro de la danza', beds: 0 },
};
export const YOUNG = { home: 'Casa que está creciendo', herbs: 'Huerto recién plantado', glade: 'Claro que está creciendo' };
const SEEDS = ['walnut', 'apple', 'cherry', 'orange', 'date', 'berries'];
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const elfTown = v => v?.race === 'elf';
export const grown = (w, e) => lifeStage(w, e) !== 'young';
export const mineOf = (w, v) => [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return s.folk === 'elf' && (s.village ?? 0) === (v.id ?? 0); });
const oneOf = (w, v, kind) => mineOf(w, v).find(e => w.get(e, 'Structure').kind === kind) ?? null;
export const herbsOf = (w, v) => oneOf(w, v, 'herbs');
export const gladeOf = (w, v) => oneOf(w, v, 'glade');
export const sproutOf = (w, v) => (v?.workAt != null && w.has(v.workAt, 'Structure') && w.get(v.workAt, 'Structure').kind === 'work' ? v.workAt : null);
export const FARE = ['berries', 'honey', 'egg', 'milk', 'bread', ...GOOD_FOOD_LIST];
export const foodOf = s => FARE.reduce((n, k) => n + countOf(s, k), 0);
export const seedIn = s => SEEDS.find(k => countOf(s, k) > 0) ?? null;
// No tienen rey: escuchan al que más vio.
export const eldest = (w, v) => { let best = null, t = -1; for (const e of folkOf(w, v)) { const a = w.get(e, 'Age')?.ticks ?? 0; if (grown(w, e) && a > t) { t = a; best = e; } } return best; };

// ---- lo que hacen crecer ----
function nextWork(w, v, people) {
  const L = mineOf(w, v).map(e => w.get(e, 'Structure')), homes = L.filter(q => q.kind === 'hut').length, adults = people.filter(e => grown(w, e)), s = storeOf(w, v);
  if (!homes) return 'home';
  if (!L.some(q => q.kind === 'herbs')) return 'herbs';
  if (adults.length >= 2 && !L.some(q => q.kind === 'glade')) return 'glade';
  if (homes * 3 < adults.length) return 'home';
  const pair = ['M', 'F'].every(x => adults.some(e => w.get(e, 'Sex').sex === x));
  return pair && homes * 3 < people.length + 2 && foodOf(s) >= people.length * 3 ? 'home' : null;
}
function plan(w, grid, v, tick, people) {
  if (sproutOf(w, v) != null || !people.some(e => grown(w, e)) || tick < (v.noWork ?? 0)) return;
  const of = nextWork(w, v, people); if (!of) return;
  if (!seedIn(storeOf(w, v))) { v.noWork = tick + 200; return; }            // sin una semilla no hay casa: primero, a juntar
  const at = clearing(w, grid, v, of === 'glade' ? 5 : 4, of === 'glade'); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of, name: YOUNG[of], folk: 'elf', g: 0, wet: 0, knots: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e;
}
export const wantsHands = st => st.kind === 'work' && (!st.seed || (st.knots < KNOTS && st.g >= (st.knots + 1) / KNOTS - 1e-6));   // hay que plantar la semilla, o ya creció hasta donde llega sola
export const wantsWater = st => (st.kind === 'work' ? !!st.seed && !wantsHands(st) && st.wet < 0.16 : st.kind === 'herbs' && (st.n ?? 0) < HERBS && st.wet < 0.05);
const FIRSTS = {
  home: n => `${n} ató la última rama de la primera casa viva`, herbs: n => `${n} plantó el huerto: ya hay con qué curar`, glade: n => `${n} abrió el claro de la danza: esta noche se baila`,
};
export function knot(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'); if (!wantsHands(st)) return false; if (!st.by.includes(who)) st.by.push(who);
  if (!st.seed) return false;
  if (++st.knots < KNOTS) return false;
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.workAt = null; Object.assign(st, DONE[of]); st.of = st.g = st.knots = undefined; if (of !== 'herbs') st.wet = undefined;
  if (of === 'home') { v.huts.push(e); rehome(w, v); }
  grid.buildVersion++; if (first) say(v, tick, FIRSTS[of](nameOf(w, who)), true); return true;
}
function growAll(w, grid, v, dt) {
  const rain = grid.weather === 'rain';
  for (const e of mineOf(w, v)) {
    const st = w.get(e, 'Structure'); if (st.heart) { st.g = Math.min(1, (st.g ?? 0) + dt / MOTHER_DAYS); continue; }
    if (st.kind !== 'work' && st.kind !== 'herbs' || (st.kind === 'work' && !st.seed)) continue;
    if (rain) st.wet = Math.min(SOAK, (st.wet ?? 0) + dt * 4); if (!(st.wet > 0)) continue; st.wet = Math.max(0, st.wet - dt);
    if (st.kind === 'herbs') st.n = Math.min(HERBS, (st.n ?? 0) + dt / HERB_DAYS); else st.g = Math.min((st.knots + 1) / KNOTS, st.g + dt / DAYS[st.of]);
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
// Le limpian la base y la raíz vuelve a echar varas: en dos días es un árbol. Es lo que se hace en los montes que se cortan y rebrotan de la misma cepa.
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
export const hurtOf = (w, o) => { const h = w.get(o, 'Health'), s = w.get(o, 'Sick'); return Math.max(1 - h.hp / h.max, s && s.kind !== 'zombie' && s.kind !== 'peste' && !(s.treatedUntil > 0 && s.severity < 0.3) ? 0.2 + s.severity * 0.6 : 0, h.venom > 0 ? 0.6 : 0); };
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
  const h = w.get(o, 'Health'), b = w.get(o, 'Brain'), s = w.get(o, 'Sick'), n = whoIs(w, o); h.hp = Math.min(h.max, h.hp + h.max * 0.45); h.venom = 0; if (s) s.treatedUntil = tick + TPD * 0.8; b.elfAt = tick + TPD * 0.4;
  if (!w.has(o, 'Person')) { (b.owes ??= []).push(e); if (b.owes.length > 6) b.owes.shift(); } else feel(w, o, 'alegria', 'un elfo lo curó', tick, 400);
  const M = w.get(e, 'Brain'); (M.cured ??= []).push({ n, day: Math.floor(tick / TPD) + 1 }); if (M.cured.length > 12) M.cured.shift(); feel(w, e, 'alegria', 'alguien ya no sufre', tick, 400);
  v.cures = (v.cures ?? 0) + 1; deed(v, tick, 'heal', nameOf(w, e), n); if (v.cureDay !== Math.floor(tick / TPD)) { v.cureDay = Math.floor(tick / TPD); say(v, tick, `${nameOf(w, e)} curó a ${n} con hierbas del huerto`); }
}

// ---- cada bosque ----
export function elfTownSystem(w, world, grid, v, rng, tick) {
  const st = w.get(v.storage, 'Structure'); if (!st?.heart) return;                       // la semilla todavía no prendió (world/race-start.js)
  if (tick % 20) return;
  growAll(w, grid, v, 20 / TPD); if (st.g >= 1 && !v.tall) { v.tall = 1; say(v, tick, 'El árbol madre llegó a su altura y se llenó de flores', true); }
  if (tick % 100 === 0) {
    const people = folkOf(w, v); plan(w, grid, v, tick, people);
    if (tick % 200 === 0) { ownTrees(w, grid, v, tick, people); v.hurt = someoneHurt(world, v, tick); }
    if (tick % 300 === 0) { mournCuts(w, grid, v, tick, people); v.sprouting = stumpsNear(grid, v, tick); rehome(w, v); }
    if (tick % 600 === 0) v.orchardPlan = orchardPlan(grid, v, storeOf(w, v), people.length, tick);   // plantan frutales de lo que juntan: es su comida
    const boss = eldest(w, v); if (boss !== v.eldest) { v.eldest = boss; }
  }
}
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
  if (b.lostTree && tick - b.lostTree < TPD) return 'Había un árbol que era mío. Ahora hay un hueco.';
  if (Math.floor(tick / 400 + e) % 3) return '';
  return b.cured?.length && (e + tick) % 2 ? 'Los que curé andan por ahí. Me gusta pensar en eso.' : b.myTree == null ? 'Todavía no encontré el lugar para mi árbol.' : 'El bosque no tiene apuro. Yo tampoco.';
}

// ---- luces de noche: las flores del árbol madre, las ventanas, los hongos del claro ----
const GOLD = [0.86, 0.72, 0.36], MOON = [0.5, 0.66, 0.6];
export function elfLights(w) {
  const out = []; for (const e of w.query('Structure', 'Position')) {
    const s = w.get(e, 'Structure'); if (s.folk !== 'elf' || s.kind === 'work') continue; const p = w.get(e, 'Position');
    out.push(s.heart ? [p.x, p.y - 1.4 * (0.4 + (s.g ?? 1) * 0.6), 2.2 + (s.g ?? 1) * 1.8, 0.34, GOLD] : s.kind === 'glade' ? [p.x, p.y, 3, 0.3, MOON] : s.kind === 'hut' ? [p.x, p.y + 0.1, 1.9, 0.26, GOLD] : [p.x, p.y, 1.4, 0.12, MOON]);
  }
  return out;
}
