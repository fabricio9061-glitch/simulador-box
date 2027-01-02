// El canibalismo. Lo pidió el dueño (1 ene): que sea raro y pese mucho. Eligió dos motivos, el hambre y la maldad; un rito, no. Nada explícito en el dibujo.
// No tiene que ver con la maldición del unicornio, que es mágica. Las tareas: ai/jobs/cannibal-jobs.js. La noticia ('flesh'): tidings.js.
// · En la vida real son dos cosas distintas. En el sitio de Leningrado había dos palabras: comer de un cuerpo y matar para comer. De los 2.105 detenidos hasta fines de 1942 casi
//   todos eran lo primero, muchas mujeres solas con chicos que alimentar, y a esas a veces las perdonaban; a los que mataban, no (beachesofnormandy.com, «900 Days of Starvation»).
// · Es lo último: la expedición Donner comió antes los bueyes, los cueros hervidos y los perros (nationalgeographic.com). Algunos prefirieron morirse, y a uno lo acusaron
//   de haber matado sin que nadie lo pudiera probar (thecollector.com, «5 Tragic Stories of Cannibalism»). Por eso acá el cuento de boca en boca también puede agrandarlo.
// Brain.flesh: { n, at, name, fem, why } lo que hizo · no: { name, at } a quién no quiso tocar · ask: { cuerpo: cuándo lo pensó } · want: el cuerpo que eligió
//   told: el que se le escapó y lo contó · kills, killN: a cuántos mató, y al último · next: cuándo lo vuelve a tentar · prey: a quién sigue · hunted: { by, name, until } lo quisieron matar y corre a avisar
// Carcass.flesh: { by, seen } alguien comió de ese cuerpo, y quiénes ya lo notaron.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf, sightOf } from '../ai/mind.js';
import { spite } from '../ai/own-way.js?v=954';
import { driftE } from '../ai/inner.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { coverECS, inView } from './view.js';
import { feel } from './feelings.js';
import { opinion } from './social.js';
import { childrenOf, nameOf } from './family.js';
import { lived } from './life.js?v=954';
import { creed } from './faith.js?v=954';
import { refuses } from './market.js';
import { catching, rotOf } from './farewell.js';
import { FOOD, foodOn, gap, kin, tally } from './brawl.js?v=954';
import { force } from './claims.js?v=954';
import { adultsOf, sentence } from './orders.js?v=954';
import { temperOf } from './society.js?v=954';
import { rulerOf } from './peoples.js?v=954';
import { allVillages } from './kingdoms.js';
import { alibis, covered, framed, truth } from './blame.js?v=954';
import { hear, newsExile, newsFlesh, newsOf } from './tidings.js?v=954';

const FAR = 22, EYES = 9, BITE = 10, FEED = 0.45, KIN = new Set(['pareja', 'hijo', 'padre', 'hermano']);
const at = (w, e) => w.get(e, 'Position'), F = (w, e) => w.get(e, 'Sex')?.sex === 'F', townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, one = s => (s ?? 'alguien').split(' ')[0];
const state = b => (b.flesh ??= {}), news = (grid, t) => (grid.uniNews ??= []).push(t);
const log = (v, tick, text) => { if (v) { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); } };
const well = (w, e) => w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass');

// Los que lo están viendo ahora, despiertos y sin nada que tape. not: el que no cuenta.
export function watchers(w, e, not = null, r = EYES) {
  const p = at(w, e), L = []; for (const o of w.query('Person', 'Brain', 'Position')) {
    const b = w.get(o, 'Brain'); if (o === e || o === not || b.asleep || b.inside || b.mad?.z || !well(w, o)) continue;
    const q = at(w, o), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < r && d <= sightOf(w, o) && inView(coverECS(w, o, e, q, p), d, r)) L.push(o);
  }
  return L;
}

// ---- por hambre ----
// Un cuerpo del que se podría comer: con carne, sin que nadie se esté ocupando, y de alguien que no murió de algo que se pega. El de un chico, nunca.
export function edible(w, dead) {
  const c = w.get(dead, 'Carcass'); return !!c?.who && !c.zed && !c.wrap && c.fare?.by == null && !c.fare?.over && !c.who.young && c.meat > BITE * 0.5 && !catching(c.cause);
}
// ¿Se anima? La desesperación contra todo lo que lo frena: quién era, el cariño por los demás, lo que cree. Los dos números están puestos para que
// lo piense solo el que de verdad se está muriendo, y que aun así cerca de la mitad no pueda.
export function dares(w, e, dead, c) {
  const h = w.get(e, 'Health'), m = mindOf(w, e), [rel, like] = c.who.ties[e] ?? [null, 0], K = w.get(e, 'Brain').flesh;
  const mouths = childrenOf(w, e).some(k => well(w, k) && lifeStage(w, k) === 'young');   // tiene chicos que dependen de que siga con vida
  const no = 0.84 + 0.25 * m.social + 0.12 * m.nervous - 0.12 * m.bold + 0.12 * (creed(w, e).c ?? 0) + (KIN.has(rel) ? 0.6 : rel === 'amigo' ? 0.2 + 0.15 * like : rel === 'rival' ? -0.1 : 0) - (K?.n ? 0.2 : 0) - (mouths ? 0.12 : 0) + (hash(e, dead, 6401) - 0.5) * 0.5;
  return 0.45 + 0.65 * (1 - h.hp / h.max) > no;
}
function starving(ctx, e, o, b) {
  const { w, grid, tick } = ctx, h = w.get(e, 'Health'), n = w.get(e, 'Needs'); if (!grid.dead?.length || n.hunger > 0.01 || h.hp > h.max * 0.7 || (n.thirst ?? 1) < 0.1 || refuses(w.get(e, 'Person'), 'meat')) return;
  // Mientras haya otra cosa que comer, ni se le ocurre: no tiene nada, no hay fruta en los árboles que conoce, y salió a buscar bayas y no encontró.
  if (o.EatStored > 0 || o.PickFruit > 0 || foodOn(w, e) || b.job?.type === 'Forage' && b.job.ok || !(b.cooldown?.Forage > tick - 400)) return;
  const S = w.get(w.get(e, 'Home')?.storage, 'Inventory'); if (S && FOOD.some(k => countOf(S, k) > 0)) return;
  const K = state(b), A = (K.ask ??= {}), p = at(w, e); let best = null, bd = FAR;
  for (const dead of grid.dead) {
    const c = w.get(dead, 'Carcass'); if (!c?.who?.seen?.[e] || !edible(w, dead) || rotOf(c, tick) > 0.85) continue; const q = at(w, dead), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d >= bd || tick - (A[dead] ?? -1e9) < 0.1 * TPD) continue; A[dead] = tick;
    if (dares(w, e, dead, c)) { bd = d; best = dead; continue; }
    if (K.no?.name !== c.who.name) { tally(grid, 'canibalNoPuede'); feel(w, e, 'tristeza', `se muere de hambre y no puede tocar a ${c.who.name}`, tick, 400); } K.no = { name: c.who.name, at: tick };
  }
  for (const k in A) if (!w.has(+k, 'Carcass')) delete A[k];
  if (best != null) { K.want = best; o.EatDead = 3.5; }
}

// ---- por maldad ----
// Casi nadie es así, y el que lo es, lo es siempre: no le importa nadie. No se contagia ni se aprende.
export const dark = (w, e) => hash(e, 66, 6410) < 0.06 && lifeStage(w, e) === 'adult' && 0.55 * (1 - mindOf(w, e).social) + 0.25 * spite(w, e) + 0.2 * mindOf(w, e).bold > 0.45 && temperOf(w, e) !== 'generoso';
// A quién: un adulto solo, que no sea de los suyos ni le caiga bien, y al que crea que le puede ganar.
export function pickPrey(w, e, night) {
  let best = null, bs = 0.55; const all = [...w.query('Person', 'Brain', 'Position', 'Health')];
  for (const o of all) {
    const d = gap(w, e, o), b = w.get(o, 'Brain'); if (o === e || d > 20 || b.inside || b.mad?.z || b.captive || !well(w, o) || lifeStage(w, o) === 'young' || w.has(o, 'Soldier') || w.has(o, 'Pregnancy') || kin(w, e, o) || w.get(o, 'Mover')?.aloft) continue;
    const op = opinion(w, e, o); if (op > 0.25 || force(w, e) < force(w, o) * 0.85) continue;
    const s = 0.35 + 0.6 * Math.max(0, -op) + (b.asleep ? 0.2 : 0) + (night ? 0.15 : 0) - d * 0.008 + 0.2 * hash(e, o, 6411); if (s <= bs) continue;
    if (all.some(x => x !== e && x !== o && !w.get(x, 'Brain').asleep && !w.get(x, 'Brain').inside && well(w, x) && (gap(w, x, o) < EYES + 1 || gap(w, x, e) < EYES))) continue;
    bs = s; best = o;
  }
  return best;
}
function evil(ctx, e, o, b) {
  const { w, tick, clock } = ctx; if (!dark(w, e)) return; const K = state(b), n = w.get(e, 'Needs'), h = w.get(e, 'Health');
  K.next ??= tick + Math.round(TPD * (3 + 15 * hash(e, 67, 6412))); if (tick < K.next || tick < (K.lookAt ?? 0)) return; K.lookAt = tick + 120;
  if (h.hp < h.max * 0.7 || n.energy < 0.3 || (n.thirst ?? 1) < 0.3 || w.has(e, 'Pregnancy') || w.has(e, 'Sick') || w.has(e, 'Grief') || ctx.village?.evac) return;
  const x = pickPrey(w, e, clock.isNight); if (x != null) { K.prey = x; o.DarkDeed = 2; }
}

// ---- las ganas ---- (ai/utility.js)
export function cannibalScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), cur = b.job?.type, K = b.flesh; if (grid.arena || b.mad?.z) return;
  if (K?.hunted) { if (tick < K.hunted.until) { o.RunForHelp = 4; return; } K.hunted = undefined; }
  if (cur === 'EatDead') { o.EatDead = 3.5; return; } if (b.asleep || b.inside || b.captive || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.TakeCover > 0 || o.Rescue > 0) return;
  if (cur === 'DarkDeed') { o.DarkDeed = 3; return; }
  if (lifeStage(w, e) === 'young') return; starving(ctx, e, o, b); if (!o.EatDead) evil(ctx, e, o, b);
}

// ---- lo que queda después ----
// Comió. kill: lo mató él. Al que lo hizo por hambre no se le va más; al otro no le pesa.
export function ateFlesh(ctx, e, dead, W, kill) {
  const { w, grid, tick } = ctx, K = state(w.get(e, 'Brain')), n = w.get(e, 'Needs'), M = w.get(e, 'Mood'); n.hunger = Math.min(1, n.hunger + FEED);
  K.want = K.no = undefined; K.at = tick; tally(grid, kill ? 'canibalMata' : 'canibalHambre');
  if (kill) { if (M) M.stress = Math.max(0, M.stress - 0.1); return; }
  K.n = (K.n ?? 0) + 1; K.name = W.name; K.fem = W.fem; if (M) M.stress = Math.min(0.95, M.stress + 0.3); feel(w, e, 'tristeza', `comió del cuerpo de ${W.name} para no morirse`, tick, TPD / 2);
  driftE(w, e, 'social', -0.05, 'hizo algo que no se perdona', tick); driftE(w, e, 'nervous', 0.05, 'hizo algo que no se perdona', tick);
  lived(w, e, { k: 'flesh', who: W.name, tie: 'yo', fem: W.fem, by: null, w: 0.95 }, tick); news(grid, `${nameOf(w, e)} se moría de hambre y comió del cuerpo de ${W.name}`);
}
// Lo saca con las manos. El cuerpo queda para que lo puedan enterrar.
export const takeFrom = (w, e, dead) => { const c = w.get(dead, 'Carcass'); c.meat = Math.max(1, c.meat - BITE); (c.flesh ??= { by: [], seen: {} }).seen[e] = 1; if (!c.flesh.by.includes(e)) c.flesh.by.push(e); };
// Lo vieron, o salió todo bien: la noticia nace acá, y de ahí en más va de boca en boca. Devuelve cuántos lo vieron.
export function known(ctx, e, W, x, see) {
  const { w, tick } = ctx, K = state(w.get(e, 'Brain')); newsFlesh(w, ctx.root ?? ctx.village, e, W, x, see, tick); if (x.sold?.length) { K.sold = x.sold.map(o => nameOf(w, o)); tally(ctx.grid, 'canibalMiente'); }
  if (x.tried) { K.told = W.name; K.toldF = W.fem; } else if (see.length) K.caught = [...new Set([...(K.caught ?? []), ...see.map(o => nameOf(w, o))])].slice(-4);
  if (see.length) tally(ctx.grid, 'canibalLoVen'); return see.length;
}

// ---- cada paso ---- (main.js)
export function cannibalSystem(w, grid, root, tick) {
  if (tick % 20 !== 5 || !root || grid.arena) return;
  // El que encuentra un cuerpo así se da cuenta, aunque no sepa quién fue.
  for (const dead of grid.dead ?? []) {
    const c = w.get(dead, 'Carcass'), T = c?.flesh; if (!T || c.wrap) continue;
    for (const o of watchers(w, dead, null, 5)) { if (!T.by.includes(o) && !T.found) { T.found = tick; for (const k of T.by) if (well(w, k)) state(w.get(k, 'Brain')).found = tick; }
      if (T.seen[o]) continue; T.seen[o] = 1; if (newsOf(w, o).some(N => N.k === 'flesh' && N.d.vict === dead)) continue; const M = w.get(o, 'Mood'), rel = c.who.ties[o]?.[0], near = rel && rel !== 'rival';
      if (M) M.stress = Math.min(0.95, M.stress + (near ? 0.25 : 0.12)); feel(w, o, near ? 'enojo' : 'miedo', `alguien comió del cuerpo de ${c.who.name}`, tick, 600); w.get(o, 'Brain').horror = { name: c.who.name, at: tick }; tally(grid, 'canibalEncuentran');
      if (!T.log && lifeStage(w, o) !== 'young') { T.log = 1; log(allVillages(root).find(v => (v.id ?? 0) === townOf(w, o)), tick, `${nameOf(w, o)} encontró el cuerpo de ${c.who.name} y vio que alguien había comido de él`); }
    }
  }
  if (tick % 60 === 5) for (const v of allVillages(root)) judge(w, grid, root, v, tick);
}
// Cuando más de la mitad cree que fue la misma persona, el pueblo se junta y decide; o antes, si la entrega uno de los suyos. Juzgan a quien creen que fue, haya sido o no (blame.js).
// Cada uno vota según lo que piensa. Por hambre a veces lo perdonan; por matar, casi nunca. T.judged: a quiénes ya juzgaron por esto.
export function judge(w, grid, root, v, tick) {
  for (const T of v.talk ?? []) {
    if (T.k !== 'flesh' || tick - T.at > 8 * TPD || v.sentence || v.trek || v.evac || v.banish?.length) continue; if (typeof T.judged === 'number') T.judged = [T.d.who]; const was = T.judged ?? [];
    const town = adultsOf(w, v).filter(o => !w.has(o, 'Carcass')), all = town.map(o => [o, newsOf(w, o).find(N => N.id === T.id)]).filter(([, N]) => N && N.take !== 'doubt'), say = {};
    for (const [o, N] of all) if (N.d.who !== o) say[N.d.who] = (say[N.d.who] ?? 0) + 1;
    const e = Object.keys(say).map(Number).filter(x => !was.includes(x) && well(w, x) && townOf(w, x) === (v.id ?? 0)).sort((a, b) => (T.turned === b ? 99 : say[b]) - (T.turned === a ? 99 : say[a]))[0]; if (e == null || town.length < 4) continue;
    const rest = town.filter(o => o !== e), told = T.turned === e; if (!told && (say[e] < 3 || say[e] * 2 <= rest.length)) continue;
    if (rulerOf(w, v) === e) continue;                                   // al que manda nadie lo juzga: lo que pierde es el cariño de los suyos, y con eso el mando
    const hid = told ? null : covered(w, e, T.id), n = nameOf(w, e), f = F(w, e); if (hid != null) { if (!T.lost) { T.lost = tick; log(v, tick, `Nadie encuentra a ${n}, y ${nameOf(w, hid)} dice que no ${f ? 'la' : 'lo'} vio`); tally(grid, 'noLoEncuentran'); } continue; }
    const first = all.find(([o, N]) => o !== e && N.d.who === e)[1]; T.judged = [...was, e];
    for (const o of rest) if (!all.some(q => q[0] === o)) hear(w, root, o, T, { ...first.d }, { c: 0.85 }, tick);   // los que no sabían se enteran ahí
    const K = rest.map(o => [o, newsOf(w, o).find(N => N.id === T.id)]).filter(([, N]) => N && N.take !== 'doubt'), B = K.filter(([, N]) => N.d.who === e), R = rulerOf(w, v), cover = alibis(w, e, rest, T.id);
    const grave = ([, N]) => (N.d.kill || N.d.tried ? 1 : 0), worst = B.filter(grave).length * 2 > B.length, x = one(T.d.victN);
    const out = K.filter(([o, N]) => (N.d.who === e ? votes(w, o, e, N, cover.length, B.some(([, q]) => q.saw === 1)) : N.d.who === o)), many = `${out.length} de ${K.length}`;   // el que lo hizo de verdad vota para que pague el otro
    if (cover.length) log(v, tick, `${nameOf(w, cover[0])} juró que ${n} no tuvo nada que ver`);
    const real = e === T.d.who; if (real) truth(w, grid, v, T, B.map(q => q[0]), tick);
    if (out.length * 2 <= K.length) { log(v, tick, `El pueblo se juntó por ${worst ? `la muerte de ${x}` : `lo que hizo ${n}`} y votó que ${n} se quede${worst ? '' : `: tenía hambre, y ${T.d.victF ? 'ella ya estaba muerta' : 'él ya estaba muerto'}`}. ${many} querían echar${f ? 'la' : 'lo'}`); tally(grid, 'canibalPerdon'); feel(w, e, 'alegria', 'el pueblo le dio otra oportunidad', tick, 600); continue; }
    const mad = B.filter(([, N]) => N.take === 'mad').length * 2 > B.length, kill = worst && !B.every(([, N]) => N.d.tried) && R != null && !v.race && rest.length >= 6 && (temperOf(w, R) === 'tirano' || mad && mindOf(w, R).bold > 0.5) && !kin(w, R, e);
    log(v, tick, `El pueblo votó ${kill ? 'condenar a muerte' : 'echar'} a ${n} ${worst ? (T.d.tried ? `porque quiso matar a ${x}` : `por la muerte de ${x}`) : `porque comió del cuerpo de ${x}`}: ${many}`); tally(grid, kill ? 'canibalMuerte' : 'canibalEchado');
    if (!real) framed(w, grid, v, T, e, kill ? 'kill' : 'exile', tick);
    if (R != null && !v.race) sentence({ w, grid, tick, village: v, root }, R, e, kill ? 'kill' : 'exile', true);
    else { newsExile(w, root, v, { who: e, by: R, doer: R, kind: 'exile', at: tick, voted: true, name: n }, 'gone', [], tick); (v.banish ??= []).push({ who: e, fled: false, by: R }); }
  }
}
const votes = (w, o, e, N, cover, eye) => {
  if (kin(w, o, e)) return N.way === 'turn'; const op = opinion(w, o, e), m = mindOf(w, o), grave = N.d.kill || N.d.tried, sure = N.saw === 1 ? 0 : (eye ? 0.05 : 0.25) + 0.3 * (1 - N.c) + 0.08 * Math.min(2, cover) * (1 - 0.5 * m.nervous);   // el que no lo vio puede dudar: mucho si no lo vio nadie, y más si los suyos juran por él
  return ({ mad: 0.75, fear: 0.6, horror: 0.36, calm: 0.15, pity: 0 }[N.take] ?? 0.2) + (grave ? 0.3 : 0) - sure - 0.35 * op - 0.2 * m.social + 0.1 * m.nervous + (hash(o, N.at, 6420) - 0.5) * 0.25 > 0.42;
};

// ---- en palabras ----
export function cannibalThought(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b.flesh, j = b.job, slot = (d, k) => hash(e, Math.floor(tick / 400), k) < d;
  if (j?.type === 'EatDead') return j.phase === 'eat' ? 'No pienses. No pienses en nada.' : j.phase === 'kneel' ? `Perdoname, ${one(j.name)}. Perdoname.` : j.phase === 'wait' ? 'Que nadie me vea. Por favor.' : 'No queda nada más. Nada. No me quiero morir.';
  if (j?.type === 'DarkDeed') return j.phase === 'stalk' ? `${one(j.name)} está ahí, y no hay nadie más.` : j.phase === 'fight' ? 'Que no grite.' : 'Nadie lo vio. Nadie lo va a saber.';
  if (j?.type === 'RunForHelp') return `¡${one(K?.hunted?.name)} me quiso matar! ¡Ayuda!`;
  const H = b.horror; if (H && tick - H.at < TPD && slot(0.35, 6431)) return `Alguien le hizo eso a ${one(H.name)}. Alguien de acá.`;
  if (!K) return ''; if (K.no && tick - K.no.at < TPD / 2 && w.get(e, 'Needs').hunger < 0.05 && slot(0.6, 6432)) return `Con ${one(K.no.name)}, no. Antes me muero.`;
  if (K.n) { const d = (tick - K.at) / TPD; if (slot(d < 1 ? 0.6 : d < 8 ? 0.3 : 0.08, 6433)) return K.caught?.length && slot(0.4, 6434) ? 'Me miran distinto. Saben lo que hice.' : ['Cierro los ojos y lo veo.'.replace('lo', K.fem ? 'la' : 'lo'), `Estoy ${F(w, e) ? 'viva' : 'vivo'} gracias a ${one(K.name)}. Y no se lo puedo contar a nadie.`, 'No tenía otra. ¿O sí tenía?'][Math.floor(hash(e, Math.floor(tick / 400), 6435) * 3)]; }
  if (K.kills && slot(0.12, 6436)) return K.caught?.length || K.told ? 'Que digan lo que quieran.' : `Todos preguntan por ${one(K.killN)}. Yo también pregunto.`;
  return '';
}
export function cannibalText(w, e, tick) {
  const K = w.get(e, 'Brain')?.flesh; if (!K) return ''; const f = F(w, e), L = [], seen = K.caught?.length ? ` ${K.caught.length > 1 ? 'Lo vieron' : 'Lo vio'} ${K.caught.map(one).join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : ' Nadie lo vio.';
  if (K.n) L.push(`Se moría de hambre y comió del cuerpo de ${K.name}${K.n > 1 ? `; ya lo hizo ${K.n} veces` : ''}. No se lo perdona.${seen}`);
  if (K.kills) L.push(`Mató a ${K.kills > 1 ? `${K.kills} personas` : K.killN}, y no le pesa.${seen}${K.sold?.length ? ` Le dijo a ${K.sold.map(one).join(' y ')} que ya estaba muerto, y le creyó.`.replace('y le creyó', K.sold.length > 1 ? 'y le creyeron' : 'y le creyó') : ''}`); if (K.tried) L.push(`Quiso matar a ${K.triedN} y no pudo.${K.told === K.triedN ? ` ${K.toldF ? 'Ella' : 'Él'} lo contó.` : ''}`);
  if (K.no && tick - K.no.at < 5 * TPD) L.push(`Se moría de hambre y no quiso tocar el cuerpo de ${K.no.name}.`);
  if (K.escaped && tick - K.escaped.at < 12 * TPD) L.push(`${K.escaped.name} ${f ? 'la' : 'lo'} quiso matar y se escapó.`);
  return L.join(' ');
}
