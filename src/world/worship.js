// Dónde se juntan a rezar, las fiestas y qué pasa con el que cree distinto. Lo pidió el dueño (31 dic): «un lugar donde se junten a rezar, fiestas, y qué más puede pasar con los herejes».
// En qué cree cada uno es de world/faith.js; acá está lo que hacen con eso. Nadie está obligado: ir, hacer el altar, acusar, esconderse o perdonar lo decide cada uno.
// · El altar: lo empieza alguien que cree mucho, si en el pueblo son al menos tres. Primero, piedras sueltas que trae cada uno; si siguen siendo varios, una figura y, si son
//   muchos, un templo chico. Los dioses de un mismo pueblo comparten altar; los que creen en vos tienen el suyo.
// · La fiesta: cada uno trae algo del almacén, lo deja en el altar, escuchan una historia, comen eso mismo y bailan. Puede ir el que no cree, si no le cae mal.
// · El hereje: se esconde (y lo pueden descubrir), cambia, se planta, se va, o lo acusan ante quien manda, que lo defiende, le pide que cambie, o lo echa. Y hay quien voltea altares.
// De la vida real: los nórdicos empezaron rezando al aire libre junto a piedras apiladas (hörgr) y después levantaron casas; en el blót comían juntos lo que habían llevado
//   (en.natmus.dk, «The Viking blót sacrifices»; Wikipedia, «Heathen hof»). A la mayoría de los acusados de herejía no los mataban: les pedían que se retractaran y les daban una
//   penitencia; el que no cedía se arriesgaba al destierro o a la muerte, y muchos siguieron creyendo a escondidas (Christian History 49, «Carrots and Sticks»). Los números son nuestros.
// Structure 'shrine': { god: 'you' o id, fold, lv: 0 a 3, parts: 0 a 1 (lo que lleva de la etapa que sigue), by, day, gifts: [{ k, at, by }], feastAt, feasts, broke }
// village.feast = { shrine, by, k, why, at, phase: gather | rite | eat | dance, since, tale, came: [] }
import { meatTable } from '../data/meats.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=933';
import { hash } from '../core/rng.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { opinion, bond } from './social.js';
import { feel } from './feelings.js';
import { roomToBuild } from './build-room.js?v=933';
import { dirty } from './clearing.js?v=933';
import { onCastle } from './townplan.js';
import { onCave, onRock } from './ground.js';
import { solidAt } from './drawn-room.js';
import { waterIn } from './dry-land.js';
import { temperOf } from './society.js?v=933';
import { FOOD, humOf, wrong, tally } from './brawl.js?v=933';
import { adultsOf, sentence } from './orders.js?v=933';
import { prayerThought } from './prayers.js?v=933';
import { giftName, giveThought, offerNow } from './offerings.js?v=933';
import { zealotSystem, zealThought } from './zealot.js?v=933';
import { devotionSystem, dreadThought, dreads, feastPull, feastReason } from './devotion.js?v=933';
import { riteJob, riteThought, scarred } from './sacrifice.js?v=933';
import { believesHeretic, creed, fe, feOf, foldOf, godById, godTitle, nudge, tale, tolerance } from './faith.js?v=933';

export const ALTAR_BOX = [-1, 1, -2, 0], HOUR = TPD / 24;
export const LEVELS = [null, { name: 'Altar de piedras' }, { name: 'Altar', followers: 4, cost: { stone: 4, wood: 4 }, age: 1.5 }, { name: 'Templo', followers: 7, cost: { stone: 8, wood: 8 }, age: 3 }];
const LOADS = 6, MIN = 3, KEEP = 8;                                       // piedras sueltas del primer altar; creyentes para empezar; lo que dejan en el almacén
const vid = v => v?.id ?? 0, F = (w, e) => w.get(e, 'Sex')?.sex === 'F', lives = (w, e, v) => e != null && w.has(e, 'Health') && !w.has(e, 'Carcass') && (w.get(e, 'Home')?.village ?? 0) === vid(v);
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); };
export const toGod = k => (k === 'you' ? 'a vos' : `a ${godById(k)?.name ?? 'un dios'}`), forGod = k => (k === 'you' ? 'para vos' : `para ${godById(k)?.name ?? 'un dios'}`), ofGod = k => (k === 'you' ? 'tuyo' : `de ${godById(k)?.name ?? 'un dios'}`), inGod = k => (k === 'you' ? 'en vos' : k ? `en ${godById(k)?.name ?? 'un dios'}` : 'en ningún dios');
const storeOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null);
export const edible = () => [...FOOD, 'glow'];                               // glow: los hongos de los aliens (función: brawl.js puede cargar después)
export const storeFood = inv => (inv ? edible().reduce((n, k) => n + countOf(inv, k), 0) : 0);

// ---- los altares ----
export const altars = w => [...w.query('Structure', 'Position')].filter(e => w.get(e, 'Structure').kind === 'shrine');
export const altarFor = (w, v, k) => altars(w).find(e => { const st = w.get(e, 'Structure'); return (st.village ?? 0) === vid(v) && st.fold === foldOf(k); }) ?? null;
export const flock = (w, v, fold) => adultsOf(w, v).filter(e => { const c = creed(w, e); return c.k && foldOf(c.k) === fold; });
// Lo que le falta para la etapa que sigue: null si no hay más, o si no hay gente o material para hacerla.
export function nextStep(w, v, e, tick) {
  const st = w.get(e, 'Structure'), lv = st.lv + 1; if (lv > 3) return null; if (lv === 1) return { lv };
  const L = LEVELS[lv], inv = storeOf(w, v); if (!st.parts && (flock(w, v, st.fold).length < L.followers || tick - (st.doneAt ?? 0) < L.age * TPD)) return null;
  const item = Object.keys(L.cost).find(k => (st.put?.[k] ?? 0) < L.cost[k] && countOf(inv, k) > KEEP); return item ? { lv, item } : null;
}
export const loadsOf = lv => (lv === 1 ? LOADS : Object.values(LEVELS[lv].cost).reduce((a, b) => a + b, 0));
// Dónde: cerca de las casas pero con lugar adelante para juntarse, y sin nada encima.
export function altarSite(w, grid, v) { return siteIn(w, grid, v, 0) ?? siteIn(w, grid, v, 7) ?? siteIn(w, grid, v, 15); }   // un claro; si no hay, donde alcance con sacar unas pocas matas, árboles o tocones
function siteIn(w, grid, v, mess) {
  const W = grid.w, [cx, cy] = v.center, messy = i => mess > 0 && dirty(grid, i) && (v.race !== 'elf' || !(grid.tree[i] || grid.treeCutUntil[i])), bare = (x, y) => { const i = y * W + x; return grid.inside(x, y) && (messy(i) ? grid.terrainPassable(x, y) : grid.passable(x, y) && !grid.tree[i] && !grid.treeCutUntil[i] && !grid.bush?.[i] && !solidAt(grid, i)) && !grid.herb?.[i] && !grid.road?.[i] && !grid.street?.[i] && !grid.farm[i] && !grid.plan[i] && !grid.built[i] && !onCave(grid, i) && !onRock(grid, x, y); };
  let best = null, bs = 1e9;
  for (let dy = -26; dy <= 26; dy++) for (let dx = -26; dx <= 26; dx++) {                 // hasta 26 casillas: a la fiesta van hasta los 28
    const d = Math.hypot(dx, dy), x = cx + dx, y = cy + dy; if (d < 5 || d > 26 || onCastle(dx, dy) || !grid.inside(x - 3, y - 3) || !grid.inside(x + 3, y + 4)) continue;
    const own = grid.terr?.[y * W + x] ?? vid(v); if ((own >= 0 && own !== vid(v)) || !bare(x, y) || messy(y * W + x)) continue;   // en lo suyo o en tierra de nadie: un pueblo recién llegado casi no tiene tierra
    let s = Math.abs(d - 10) + (own < 0 ? 2 : 0); if (s >= bs) continue; let n = 0;
    for (let b = -2; b <= 1 && n <= mess; b++) for (let a = -2; a <= 2; a++) { if (!bare(x + a, y + b)) { n = 99; break; } if (messy((y + b) * W + x + a)) n++; }
    if (n > mess || (s += n * 2) >= bs || waterIn(grid, x, y, [-2, 2, -3, 2])) continue;
    for (let b = 1; b <= 3; b++) for (let a = -2; a <= 2; a++) if (!bare(x + a, y + b)) s += 0.7;
    if (s < bs && roomToBuild(grid, x, y, [-2, 2, -3, 2], w)) { bs = s; best = [x, y]; }
  }
  return best;
}
// Lo que todavía tapa el lugar del altar: lo saca el mismo que lo está levantando (worship-jobs.js).
export function altarMess(grid, x, y) { const L = []; for (let b = -2; b <= 1; b++) for (let a = -2; a <= 2; a++) { const i = (y + b) * grid.w + x + a; if (grid.inside(x + a, y + b) && dirty(grid, i)) L.push(i); } return L; }
export function startAltar(w, grid, v, e, tick) {
  const c = creed(w, e), at = altarSite(w, grid, v); if (!at) { v.altarNo = tick + TPD; return null; }
  const N = {}; for (const o of flock(w, v, foldOf(c.k))) { const k = creed(w, o).k; N[k] = (N[k] ?? 0) + 1; }
  const k = Object.keys(N).sort((a, b) => N[b] - N[a])[0] ?? c.k, a = w.create(), [x, y] = at;                      // lo dedican al que más siguen
  w.add(a, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(a, 'Structure', { kind: 'shrine', name: 'Altar', god: k, fold: foldOf(k), lv: 0, parts: 0, by: nameOf(w, e), day: Math.floor(tick / TPD) + 1, village: vid(v), race: v.race ?? null, owners: [], beds: 0, gifts: [] });
  grid.blocked[y * grid.w + x] = 1; grid.buildVersion = (grid.buildVersion ?? 0) + 1; tally(grid, 'altarEmpieza');
  log(v, tick, `${nameOf(w, e)} empezó a juntar piedras para hacer un altar ${forGod(k)}`); return a;
}
// Alguien dejó una carga. Devuelve si terminó una etapa.
export function lay(w, grid, v, a, e, item, tick) {
  const st = w.get(a, 'Structure'), lv = st.lv + 1; if (lv > 3) return false;
  tally(grid, 'altarCarga'); if (item) (st.put ??= {})[item] = (st.put[item] ?? 0) + 1; st.parts = Math.min(1, st.parts + 1 / loadsOf(lv)); (st.hands ??= {})[e] = (st.hands[e] ?? 0) + 1;
  if (st.parts < 0.999) return false;
  st.lv = lv; st.parts = 0; st.put = undefined; st.doneAt = tick; st.broke = undefined; grid.buildVersion++; tally(grid, 'altarNivel' + lv);
  const who = Object.keys(st.hands).map(Number).filter(o => w.has(o, 'Health')); st.hands = {}; st.name = lv === 3 ? 'Templo' : 'Altar';
  for (const o of who) { nudge(w, o, creed(w, o).k ?? st.god, 0.06); feel(w, o, 'orgullo', `hizo con sus manos el ${lv === 3 ? 'templo' : 'altar'} ${ofGod(st.god)}`, tick, 600); for (const q of who) if (q !== o) bond(w, o, q, 0.04, false); }
  log(v, tick, `${who.length > 1 ? `Entre ${who.length} terminaron` : `${nameOf(w, e)} terminó`} ${lv === 1 ? 'un altar de piedras' : lv === 2 ? 'la figura del altar' : 'un templo'} ${forGod(st.god)}`); return true;
}
const eats = (w, e) => w.get(e, 'Needs');
export const VALUE = { berries: 0.12, wheat: 0.1, milk: 0.14, ...meatTable(0.22), egg: 0.12, bread: 0.3, fish: 0.18, honey: 0.2 };
// Come una de las cosas que dejaron en el altar: primero la más vieja.
export function eatGift(w, e, st) { const F = edible(), i = (st.gifts ?? []).findIndex(g => VALUE[g.k] || F.includes(g.k)); if (i < 0) return null; const g = st.gifts.splice(i, 1)[0]; const n = eats(w, e); n.hunger = Math.min(1, n.hunger + (VALUE[g.k] ?? 0.14)); return g.k; }

// ---- rezar ----
// A qué hora va cada uno: la mayoría, cuando va el resto; el solitario, cuando no hay nadie.
export const prayHour = (w, e, a) => { const s = hash(a, 3, 881) < 0.5 ? 7 : 17; return mindOf(w, e).social > 0.36 ? s + hash(e, a, 882) * 0.8 : 9 + hash(e, a, 883) * 6; };
const wantsPray = (w, e, day) => { const c = creed(w, e), q = feOf(w, e), m = mindOf(w, e); return c.c * 0.8 + 0.2 * m.social + (q?.pray ? 0.25 : 0) + (q?.zeal ? 0.4 : 0) + (w.has(e, 'Grief') ? 0.15 : 0) - 0.15 * m.active + (hash(e, day, 884) - 0.5) * 0.4 > 0.42; };
export function prayed(w, grid, e, st, mates, tick) {
  const q = fe(w, e), c = creed(w, e), M = w.get(e, 'Mood'); q.prayDay = Math.floor(tick / TPD); q.was = { at: tick, n: mates.length + 1, hid: !st || undefined };
  if (c.k) nudge(w, e, c.k, 0.035 + 0.01 * Math.min(4, mates.length)); if (M) M.stress = Math.max(0, M.stress - 0.08); for (const o of mates) bond(w, e, o, 0.02, false);
  if (st && w.get(e, 'Needs').hunger < 0.6 && st.gifts?.[0] && tick - st.gifts[0].at > TPD / 2) eatGift(w, e, st);        // lo que quedó de otro día no se deja echar a perder
  tally(grid, st ? 'reza' : 'rezaAEscondidas');
}
// Quien habla en el altar: el que guía en nombre de ese dios, si está; si no, el que más cree de los que hay.
export const voiceAt = (w, v, st, L) => { const R = v?.polity?.k === 'god' ? v.leader ?? v.head : null; return R != null && L.includes(R) ? R : L.filter(e => { const k = creed(w, e).k; return k && foldOf(k) === st.fold; }).sort((a, b) => creed(w, b).c + 0.3 * mindOf(w, b).social - creed(w, a).c - 0.3 * mindOf(w, a).social || a - b)[0] ?? null; };

// ---- la fiesta ----
const REASONS = [
  [(w, v, g, t) => (g?.dom === 'harvest' || g == null) && countOf(storeOf(w, v), 'bread') + countOf(storeOf(w, v), 'wheat') > 14, 'dar las gracias por lo que dio la tierra'],
  [(w, v, g, t, grid) => g?.dom === 'storm' && t - (v.rainAt ?? -1e9) < 2 * TPD, 'dar las gracias por la lluvia'],
  [(w, v, g, t) => g?.dom === 'birth' && adultsOf(w, v).some(e => w.has(e, 'Pregnancy')), 'pedir por los chicos que están por nacer'],
  [(w, v, g, t) => g?.dom === 'death' && [...w.query('Grief', 'Home')].some(e => (w.get(e, 'Home').village ?? 0) === vid(v)), 'recordar a los que ya no están'],
  [(w, v) => adultsOf(w, v).some(e => w.has(e, 'Sick')), 'pedir por los enfermos'],
];
function callFeast(w, grid, v, tick) {
  const inv = storeOf(w, v), people = [...w.query('Person', 'Home', 'Health')].filter(e => lives(w, e, v)).length; if (v.evac || v.trek || v.sentence || v.council || v.lowFood === 2 || storeFood(inv) < people * 2 || grid.weather === 'rain' || grid.weather === 'snow') return;
  for (const a of altars(w)) {
    const st = w.get(a, 'Structure'); if ((st.village ?? 0) !== vid(v) || st.lv < 1 || Math.hypot(w.get(a, 'Position').x - v.center[0], w.get(a, 'Position').y - v.center[1]) > 28 || tick - (st.feastAt ?? st.doneAt ?? 0) < (st.feastAt == null ? 0.3 : 2) * TPD) continue;
    const L = flock(w, v, st.fold).filter(e => !w.get(e, 'Brain').asleep); if (L.length < MIN) continue; const T = st.god === 'you' ? feastReason(w, v, L, tick) : null; if (st.feastAt != null && !T?.love && tick - st.feastAt < 3.2 * TPD) continue;   // por cariño se juntan más seguido
    const by = L.filter(e => creed(w, e).c * 0.6 + mindOf(w, e).social * 0.7 + (hash(e, Math.floor(tick / TPD), 885) - 0.5) * 0.4 + feastPull(w, e, st.god) + (feOf(w, e)?.zeal ? 0.2 : 0) > 0.62).sort((x, y) => mindOf(w, y).social - mindOf(w, x).social)[0]; if (by == null) continue;
    const g = godById(st.god), why = T?.why ?? REASONS.find(r => r[0](w, v, g, tick, grid))?.[1] ?? (st.feasts ? 'juntarse, que hace días que no lo hacen' : 'estrenar el altar');
    v.feast = { shrine: a, by, k: st.god, why, at: tick, phase: 'gather', since: tick, came: [] }; tally(grid, 'fiesta'); log(v, tick, `${nameOf(w, by)} invitó a todos a una fiesta ${forGod(st.god)}, para ${why}`); return;
  }
}
// La mayoría quiere una fiesta (proposals.js): no esperan los días de siempre, pero alguien la tiene que organizar y tiene que haber comida.
export function feastSoon(w, v, tick) {
  let ok = false; for (const a of altars(w)) { const st = w.get(a, 'Structure'); if ((st.village ?? 0) !== vid(v) || st.lv < 1 || flock(w, v, st.fold).length < MIN) continue; ok = true; if (!v.feast) st.feastAt = Math.min(st.feastAt ?? tick, tick - 3.3 * TPD); } return ok;
}
export const guests = (w, v, a) => [...w.query('Person', 'Brain')].filter(e => { const j = w.get(e, 'Brain').job; return j?.type === 'Feast' && j.on === a; });
function runFeast(w, grid, v, tick) {
  const P = v.feast; if (!P) return; const st = w.has(P.shrine, 'Structure') ? w.get(P.shrine, 'Structure') : null, L = st ? guests(w, v, P.shrine) : [], here = L.filter(e => w.get(e, 'Brain').job.here), t = tick - P.since, next = k => { P.phase = k; P.since = tick; };
  if (!st || v.evac || v.raidedAt > P.at) { v.feast = null; return; }
  if (P.phase === 'gather') { if (t < 1.2 * HOUR || (here.length < L.length && t < (here.length < MIN ? 4.5 : 3) * HOUR)) return; if (here.length < MIN) { v.feast = null; st.feastAt = tick - 2 * TPD; tally(grid, 'fiestaSinGente'); log(v, tick, `A la fiesta ${forGod(P.k)} no fue casi nadie`); return; }
    P.voice = voiceAt(w, v, st, here) ?? P.by; P.came = here; const g = godById(P.k); P.tale = g?.tales.length ? g.tales[hash(tick, P.shrine, 886) * g.tales.length | 0].text : null; next('rite'); return; }
  for (const e of here) if (!P.came.includes(e)) P.came.push(e);
  if (P.phase === 'rite') { if (t > 0.8 * HOUR) next('eat'); return; }
  if (P.phase === 'eat') { if (t > 0.7 * HOUR) next('dance'); return; }
  if (t < 1.8 * HOUR && here.length >= 2) return;
  const all = P.came.filter(e => w.has(e, 'Health') && w.has(e, 'Person'));
  for (const e of all) { const M = w.get(e, 'Mood'), c = creed(w, e); if (M) M.stress = Math.max(0, M.stress - 0.18); const mine = c.k && foldOf(c.k) === st.fold; if (lifeStage(w, e) !== 'young' || mine) nudge(w, e, mine ? c.k : P.k, mine ? 0.08 : 0.05 * (0.5 + mindOf(w, e).social)); for (const o of all) if (o !== e) bond(w, e, o, 0.03, false); fe(w, e).party = { at: tick, k: P.k, mine: mine || undefined }; if (P.k === 'you' && dreads(w, e)) feel(w, e, 'miedo', 'fue a la fiesta de su dios por miedo', tick, 500); else feel(w, e, 'alegria', `estuvo en la fiesta ${forGod(P.k)}`, tick, 700); }
  st.feastAt = tick; st.feasts = (st.feasts ?? 0) + 1; st.last = { n: all.length, at: tick, why: P.why }; v.feast = null; log(v, tick, `${all.length} fueron a la fiesta ${forGod(P.k)}: comieron juntos y bailaron`);
}
// ¿Tiene ganas de ir? El que cree, casi siempre; el que no, por la compañía, salvo que no los soporte.
export function goesTo(w, e, P, st) {
  if (P.by === e) return true; const c = creed(w, e), m = mindOf(w, e), mine = c.k && foldOf(c.k) === st.fold, luck = (hash(e, P.at, 887) - 0.5) * 0.4;
  if (mine) return 0.3 + 0.5 * c.c + 0.4 * m.social + feastPull(w, e, P.k) + luck > 0.5; if (c.k && tolerance(w, e) < 0.25) return false;
  return 0.7 * m.social + 0.25 * m.curious + 0.3 * opinion(w, e, P.by) + luck > 0.55;
}

const altarReady = (w, v, k) => { const a = k && altarFor(w, v, k); return a != null && a !== '' && w.get(a, 'Structure').lv > 0; };
// ---- las ganas ---- (desde ai/human-mind.js, con las urgencias ya descartadas)
export function worshipScores(ctx, e, o, job) {
  const { w, grid, tick, village: v } = ctx; if (!v?.center) return; const h = ctx.clock.hour, P = v.feast, kid = lifeStage(w, e) === 'young';
  if (job === 'Offer' && !feOf(w, e)?.hide && w.get(e, 'Brain').job.ph !== 'get') { o.Offer = 1.2; return; }   // ya lo lleva en la mano, o al animal con él: primero lo deja
  if (v.rite) { const g = riteJob(w, v, e, tick); if (g) { o.Rite = g === 'hide' || v.rite.who === e ? 1.9 : 1.25; return; } }   // (sacrifice.js)
  if (P && w.has(P.shrine, 'Structure')) { if (job === 'Feast') { o.Feast = 1.15; return; } if (P.phase === 'gather' && goesTo(w, e, P, w.get(P.shrine, 'Structure'))) { o.Feast = 1.1; return; } }
  if (kid) return;
  if (job === 'Pray') { o.Pray = 0.95; return; } if (job === 'Topple') { o.Topple = 1; return; } if (job === 'RaiseAltar') { o.RaiseAltar = 0.9; }
  const q = feOf(w, e); if (!q) return; const c = creed(w, e), P0 = q.pray; if (P0?.k === 'you' && !P0.said && !q.hide && (P0.air || !altarReady(w, v, c.k))) { o.Pray = 0.84; return; }   // se arrodilla ahí donde está (prayers.js)
  if (!q.hide && h >= 6.5 && h < 20.5) { if (job === 'Offer') { o.Offer = dreads(w, e) ? 1.1 : 0.97; return; } const g = offerNow(w, v, e, tick); if (g === 'go') { o.Offer = dreads(w, e) ? 1.05 : 0.88; return; } if (g === 'altar' && h < 18.5 && (job === 'RaiseAltar' || (tick >= (q.altarAt ?? 0) && !(tick < v.altarNo)))) { o.RaiseAltar = 0.9; return; } }   // lo que le pediste (offerings.js)
  if (!c.k || tick < (q.nextAt ?? 0)) return; q.nextAt = tick + 25 + e % 9;
  const day = Math.floor(tick / TPD), H = h, m = mindOf(w, e), a = altarFor(w, v, c.k), st = a != null ? w.get(a, 'Structure') : null;
  if (q.prayDay !== day && wantsPray(w, e, day)) {
    if (q.hide) { if (H > 20.5 && H < 23) o.Pray = 0.9; }                 // a escondidas, lejos y de noche
    else if (st?.lv > 0) { const s = prayHour(w, e, a); if (H >= s && H < s + 2.5) o.Pray = 0.82 + 0.3 * c.c; }
  }
  if (job !== 'RaiseAltar' && H > 7.5 && H < 18 && tick >= (q.altarAt ?? 0)) {
    if (a == null) { if (c.c > 0.45 && !(tick < v.altarNo) && !q.hide && c.c * 0.7 + 0.25 * m.active + 0.2 * m.bold + (hash(e, day, 888) - 0.5) * 0.3 > 0.6 && flock(w, v, foldOf(c.k)).length >= MIN) o.RaiseAltar = 0.72; }
    else if (!q.hide && c.c * 0.6 + 0.3 * m.active + (hash(e, day, 889) - 0.5) * 0.4 > 0.32 && nextStep(w, v, a, tick)) o.RaiseAltar = 0.62 + 0.25 * c.c;
  }
  if (H > 22 && c.c > 0.6 && m.bold > 0.5 && tolerance(w, e) < 0.1 && tick - (v.toppleAt ?? -1e9) > 4 * TPD && hash(e, day, 890) < 0.35 && altars(w).some(x => { const s = w.get(x, 'Structure'); return (s.village ?? 0) === vid(v) && s.fold !== foldOf(c.k) && s.lv > 0; })) o.Topple = 0.95;
}
// Volteó el altar de los otros. Los que creen en él y lo ven no se lo perdonan; los que no, lo encuentran roto a la mañana.
export function toppled(w, grid, v, e, a, tick) {
  const st = w.get(a, 'Structure'), p = w.get(a, 'Position'), n = nameOf(w, e), saw = []; st.lv = Math.max(0, st.lv - 1); st.parts = st.lv ? 0 : 0.35; st.put = undefined; st.gifts = []; st.name = 'Altar'; v.toppleAt = tick; grid.buildVersion++; tally(grid, 'volteaAltar');
  for (const o of flock(w, v, st.fold)) { const b = w.get(o, 'Brain'), q = w.get(o, 'Position'); if (o === e || b.asleep || b.inside || Math.hypot(q.x - p.x, q.y - p.y) > 9) continue; saw.push(o); wrong(w, o, e, 'fe', tick, 0.6); bond(w, o, e, -0.3, false); feel(w, o, 'enojo', `vio a ${n} voltear el altar`, tick, 700); }
  st.broke = { at: tick, by: saw.length ? n : null }; fe(w, e).last = { k: 'toppled', by: st.god, at: tick };
  log(v, tick, saw.length ? `${n} volteó el altar ${ofGod(st.god)}, y lo vieron` : `Alguien volteó de noche el altar ${ofGod(st.god)}`);
}

// ---- el hereje ----
// Una vez por noche, el que se enteró de que lo tratan de hereje piensa qué hace.
function answer(w, grid, v, L, tick) {
  for (const e of L) {
    const q = feOf(w, e); if (!q) continue; const c = creed(w, e), m = mindOf(w, e);
    if (q.hide) { const as = q.hide; q.hide = undefined; const n = L.filter(o => o !== e && believesHeretic(w, o, e)).length; if (n && (c.k || as.k) && tick - as.at < 12 * TPD) q.hide = as; else fe(w, e).last = { k: 'open', by: c.k, at: tick }; continue; }
    if (!q.called || tick - q.called.at > 2 * TPD || q.thought === q.called.at) continue; q.thought = q.called.at;
    const foes = L.filter(o => o !== e && believesHeretic(w, o, e)), p = foes.length / L.length, luck = k => (hash(e, tick, k) - 0.5) * 0.3; if (!foes.length) continue;
    const T = foes[0], as = creed(w, T).k, S = { hide: 0.5 * m.nervous + 0.3 * (1 - m.bold) + 0.7 * p + luck(891), recant: 0.35 * m.nervous + 0.35 * m.social + 0.5 * p + 0.4 * Math.max(0, opinion(w, e, T)) - 0.8 * c.c + luck(892), firm: 0.6 * m.bold + 0.55 * c.c + luck(893) };
    const k = Object.keys(S).reduce((a, b) => (S[b] > S[a] ? b : a)); tally(grid, 'hereje:' + k);
    if (k === 'hide') { q.hide = { k: as, at: tick }; q.last = { k: 'hide', by: c.k, at: tick }; }
    else if (k === 'recant') { if (c.k) nudge(w, e, c.k, -0.4); nudge(w, e, as, 0.35); q.last = { k: 'recant', by: as, at: tick }; }
    else { if (c.k) nudge(w, e, c.k, 0.08); q.last = { k: 'stands', by: c.k, at: tick }; }
  }
}
// Alguien no lo aguanta más y lo lleva ante quien manda. Qué hace el que manda depende de cómo es, de en qué cree y de lo que piensa de esa persona.
export function accuse(w, grid, v, L, tick) {
  const R = lives(w, v.leader ?? v.head, v) ? v.leader ?? v.head : null; if (R == null || v.sentence || tick < (v.freeFaith ?? 0) || tick - (v.trialAt ?? -1e9) < 3 * TPD) return null;
  for (const e of L) {
    const q = feOf(w, e); if (e === R || !q?.called || tick - q.called.at > 3 * TPD) continue; const foes = L.filter(o => o !== e && o !== R && believesHeretic(w, o, e)); if (foes.length < 3 || foes.length / L.length < 0.25) continue;
    const A = foes.filter(o => mindOf(w, o).bold > 0.4 && tolerance(w, o) < 0.15 && opinion(w, o, e) < 0.25).sort((a, b) => tolerance(w, a) - tolerance(w, b))[0]; if (A == null) continue;
    return judge(w, grid, v, R, A, e, foes, tick);
  }
  return null;
}
export function judge(w, grid, v, R, A, e, foes, tick) {
  v.trialAt = tick; const t = temperOf(w, R), a = nameOf(w, A), n = nameOf(w, e), r = nameOf(w, R), c = creed(w, e), m = mindOf(w, e), f = F(w, e), rc = creed(w, R), same = rc.k && c.k && foldOf(rc.k) === foldOf(c.k), lo = f ? 'la' : 'lo', q = fe(w, e), end = k => { tally(grid, 'juicio:' + k); q.trial = { how: k, by: r, who: a, at: tick }; return k; };
  if (same || t === 'generoso' || (t !== 'tirano' && (tolerance(w, R) > 0.4 || opinion(w, R, e) > 0.35))) {
    v.freeFaith = tick + 8 * TPD; bond(w, e, R, 0.2, false); for (const o of foes) bond(w, o, R, -0.06, false); feel(w, e, 'alegria', `${r} ${lo} defendió`, tick, 600);
    log(v, tick, `${a} acusó de hereje a ${n}, pero ${r} dijo que cada uno crea en lo que quiera`); return end('defended');
  }
  const hard = believesHeretic(w, R, e), people = adultsOf(w, v).length, yields = 0.45 * m.nervous + 0.3 * (1 - m.bold) + 0.25 * m.social - 0.5 * c.c + (hash(e, tick, 894) - 0.5) * 0.3 > 0.17;
  if (yields) {                                                            // le piden que cambie, y dice que sí: algunos de verdad, otros para que lo dejen en paz
    if (c.c < 0.5) { if (c.k) nudge(w, e, c.k, -0.4); if (rc.k) nudge(w, e, rc.k, 0.3); } else q.hide = { k: rc.k ?? creed(w, A).k, at: tick };
    humOf(w.get(e, 'Brain')).duty = { task: v.lowFood ? 'gatherer' : 'logger', until: tick + TPD }; bond(w, e, R, -0.08, false); feel(w, e, 'tristeza', 'tuvo que decir delante de todos que ya no cree en eso', tick, 600);
    log(v, tick, `${a} acusó de hereje a ${n}. ${r} le pidió que cambiara, dijo que sí, y le tocó un día de tareas como castigo`); return end('yielded');
  }
  if (t !== 'tirano' && !(hard && opinion(w, R, e) < 0)) { bond(w, e, A, -0.15, false); log(v, tick, `${a} acusó de hereje a ${n}. ${r} le pidió que cambiara y dijo que no: ${lo} dejó ir con un reto`); return end('scolded'); }
  if (people < 4) return end('scolded');
  const kill = t === 'tirano' && hard && people >= 10 && mindOf(w, R).bold > 0.6 && (!v.polity || v.polity.k === 'crown' || v.polity.k === 'force' || v.polity.k === 'god') && tick - (v.killAt ?? -1e9) > 4 * TPD;
  sentence({ w, grid, tick, village: v }, R, e, kill ? 'kill' : 'exile', false, `por creer ${inGod(c.k)}`);
  if (c.k) for (const o of flock(w, v, foldOf(c.k))) if (o !== e) { const z = mindOf(w, o); bond(w, o, R, -0.15, false); if (z.nervous > z.bold) { fe(w, o).hide ??= { k: rc.k ?? creed(w, A).k, at: tick }; feel(w, o, 'miedo', `castigaron a ${n} por creer lo mismo`, tick, 600); } else { nudge(w, o, creed(w, o).k, 0.15); feel(w, o, 'enojo', `castigaron a ${n} por creer lo mismo`, tick, 600); } }
  const g = godById(c.k); if (g) tale(g, tick, `A ${n} ${lo} castigaron por creer en ${g.name}, y no quiso cambiar`); return end(kill ? 'kill' : 'exile');
}
// Lo vieron rezando a escondidas: ya no lo puede negar.
export function caught(w, grid, v, e, o, tick) {
  const q = fe(w, e), z = nameOf(w, o); q.hide = undefined; q.called = { o, name: z, at: tick }; q.last = { k: 'caught', by: creed(w, e).k, at: tick, who: o }; bond(w, o, e, -0.15, false); tally(grid, 'descubierto');
  feel(w, e, 'miedo', `${z} ${F(w, e) ? 'la' : 'lo'} vio rezar a escondidas`, tick, 600); log(v, tick, `${z} descubrió a ${nameOf(w, e)} rezando a escondidas`);
}
// Al que lo tratan de hereje le dan ganas de irse (world/settlers.js).
export const outcast = (w, e, tick) => { const q = feOf(w, e); return !q ? 0 : scarred(w, e, tick) + (q.called && tick - q.called.at < 3 * TPD ? 0.12 : 0) + (q.hide ? 0.08 : 0) + (q.trial && q.trial.how !== 'defended' && tick - q.trial.at < 5 * TPD ? 0.14 : 0); };

let ROOT = null;
export function worshipSystem(w, grid, root, tick) {
  ROOT = root; if (!root || tick % 20 !== 5) return; if (tick % 100 === 65) { devotionSystem(w, grid, root, tick); zealotSystem(w, grid, root, tick); } const h = hourOf(tick), day = Math.floor(tick / TPD);
  for (const v of allVillages(root)) {
    if (!v.center) continue; if (grid.weather === 'rain') v.rainAt = tick; runFeast(w, grid, v, tick);
    if (!v.feast && h >= 15.6 && h < 17 && v.feastTry !== day) { v.feastTry = day; callFeast(w, grid, v, tick); }
    if (h >= 21 && h < 23.5 && v.heresyDay !== day) { v.heresyDay = day; const L = adultsOf(w, v); answer(w, grid, v, L, tick); accuse(w, grid, v, L, tick); }
  }
  if (tick % 200 === 5) for (const a of altars(w)) { const st = w.get(a, 'Structure'); if (st.gifts?.length) { const F = edible(); for (const g of st.gifts) if (tick - g.at >= 3 * TPD && g.k !== 'flowers' && !VALUE[g.k] && !F.includes(g.k)) (st.kept ??= {})[g.k] = (st.kept[g.k] ?? 0) + 1; st.gifts = st.gifts.filter(g => tick - g.at < 3 * TPD); } if (st.god !== 'you' && !godById(st.god)) st.god = 'you'; }   // lo que nadie come se echa a perder, las flores se secan y lo valioso lo entierran al pie (offerings.js)
}

// ---- en palabras ----
export function worshipRows(w, v) {
  const out = []; for (const a of altars(w)) { const st = w.get(a, 'Structure'); if ((st.village ?? 0) !== vid(v)) continue; out.push(['star', `${st.lv ? LEVELS[st.lv].name.toLowerCase() : 'un altar a medio hacer'} ${ofGod(st.god)}${st.broke ? ', que alguien volteó' : ''}`, 'Dónde rezan:']); if (st.last) out.push(['bread', `${st.last.n} personas, para ${st.last.why}`, 'La última fiesta:']); }
  const L = adultsOf(w, v), hid = L.filter(e => feOf(w, e)?.hide).length; if (hid) out.push(['see', `${hid}`, 'Creen a escondidas:']); if (v.feast) out.push(['happy', `${forGod(v.feast.k)}, para ${v.feast.why}`, 'Hoy hay fiesta:']); return out;
}
const TRIAL = { defended: q => `${q.who} lo acusó de hereje y ${q.by} lo defendió`, yielded: q => `lo acusaron de hereje y dijo que iba a cambiar`, scolded: q => `lo acusaron de hereje, no quiso cambiar y ${q.by} lo retó`, exile: q => `${q.by} lo quiso echar por lo que cree`, kill: q => `${q.by} lo condenó por lo que cree` };
export function worshipPerson(w, e, tick) {
  const q = feOf(w, e), out = [], f = F(w, e), fix = t => (f ? t.replace(/\blo (acus|defend|ret|quiso|conden)/g, 'la $1') : t); if (!q) return out;
  if (q.hide) out.push(['see', `a los demás les dice que cree ${inGod(q.hide.k)}`, 'A escondidas:']); if (q.trial && tick - q.trial.at < 6 * TPD) out.push(['tense', fix(TRIAL[q.trial.how](q.trial)), 'Lo que pasó:']);
  if (q.was && tick - q.was.at < 2 * TPD) out.push(['calm', q.was.hid ? 'a solas, donde nadie lo viera'.replace('lo', f ? 'la' : 'lo') : q.was.n > 1 ? `en el altar, con ${q.was.n - 1} más` : 'en el altar, a solas', 'Rezó:']); if (q.party && tick - q.party.at < 3 * TPD) out.push(['happy', `en la fiesta ${forGod(q.party.k)}`, 'Estuvo:']); return out;
}
export function worshipThought(w, e, tick) {
  const pt = prayerThought(w, e, tick) ?? riteThought(w, allVillages(ROOT).find(v => vid(v) === (w.get(e, 'Home')?.village ?? 0)), e, tick) ?? giveThought(w, e, tick) ?? dreadThought(w, e, tick) ?? zealThought(w, e, tick); if (pt) return pt; const j = w.get(e, 'Brain').job, q = feOf(w, e); if (!j || !q) return null; const c = creed(w, e);
  if (j.type === 'Pray') return j.hid ? 'Que no me vea nadie.' : q.pray ? `Ojalá me escuche: ${q.pray.for === 'food' ? 'falta comida.' : q.pray.for === 'sick' ? 'me quiero curar.' : q.pray.for === 'kin' ? `que se cure ${q.pray.name}.` : q.pray.for === 'rain' ? 'que llueva.' : q.pray.for === 'beast' ? 'que no vuelva esa fiera.' : 'no doy más.'}` : 'Acá se me aquieta la cabeza.';
  if (j.type === 'Feast') return c.k ? 'Qué lindo cuando estamos todos.' : 'Yo no creo mucho en esto, pero la comida está buena.';
  if (j.type === 'RaiseAltar') return 'Una piedra más. Va a quedar lindo.'; if (j.type === 'Topple') return 'Ese altar no tendría que estar acá.'; return null;
}
export const altarTitle = st => { const g = godById(st.god); return st.god === 'you' || !g ? 'Para vos' : `Para ${g.name}, ${godTitle(g)}`; };
