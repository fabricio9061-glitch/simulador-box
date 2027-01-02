// Los pedidos a un pueblo (Civilizaciones → Pedidos): quien juega les pide algo a todos y cada uno decide si cumple. Nadie está obligado.
// Cada adulto lo oye, lo piensa un rato (el dormido, cuando se despierta) y contesta solo: pesa si él ve que hace falta, cuánto cree en la voz
// (faithOf, whisper.js), su carácter, el hambre y el cansancio, cuántas veces les pidieron algo y qué contestaron antes los que quiere.
// El que acepta se compromete por un día (b.hum.vow con voice: 1, lo leen world/tasks.js y ai/utility.js). Al final se mira quién cumplió y cómo
// les fue, y con eso cada uno cree un poco más o un poco menos en la voz.
//   v.plea = { what, at, until, need, n, who: { persona: { yes (null: lo piensa), why, think, wait, out, did, hp, kept } }, told, over }
//   v.pleas = los anteriores: [{ what, at, yes, no, kept }]     b.hum.plea = { what, at, yes, why }: lo que contestó esa persona
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { hash } from '../core/rng.js';
import { countOf } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { bestYield } from '../ai/human-mind.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';
import { demand } from './build.js';
import { stoneStock } from './quarry.js?v=938';
import { likedTask } from './dreams.js';
import { opinion } from './social.js';
import { nameOf } from './family.js';
import { allVillages } from './kingdoms.js';
import { adultsOf } from './orders.js?v=938';
import { humOf, tally } from './brawl.js?v=938';
import { temperOf } from './society.js?v=938';
import { madOf } from './mad.js';
import { faithOf } from './whisper.js?v=938';

const TPD = TICKS_PER_DAY, DECIDE = 0.7 * TPD, TIRED = 2 * TPD, KEPT = 200;   // KEPT: cuánto tiene que trabajar en eso para que cuente como cumplido (un par de viajes)
// say: el botón; to: en una frase; task: la tarea que toma; or: la otra, si en esa no hay nada; jobs: lo que cuenta como cumplir
export const OWN_WAY = 'Los aliens no siembran, no talan ni pican piedra: deciden entre ellos en la ronda, no por pedidos';
export const ownWay = v => v.race === 'elf' ? 'Los elfos no toman pedidos de afuera: siguen a quien eligieron, y a lo que el bosque necesita' : v.race === 'neander' ? 'Los neandertales no toman pedidos: hacen lo que le hace falta al grupo ese día' : v.race === 'orc' ? 'Los orcos no toman pedidos: siguen a quien gana en el círculo, y a la caza' : v.race === 'dwarf' ? 'Los enanos no toman pedidos de afuera: siguen a quien eligieron, y a su piedra' : OWN_WAY;
export const PLEAS = {
  comida: { say: 'Junten comida', to: 'juntar comida', task: 'gatherer', or: 'fisher', jobs: ['Forage', 'PickFruit', 'HuntGame', 'FishShore', 'FishBoat', 'Farm', 'Honey', 'CollectEgg', 'Milk', 'Haul'] },
  siembra: { say: 'Siembren', to: 'sembrar', task: 'farmer', or: null, jobs: ['Farm', 'Manure', 'PlantOrchard'] },
  lena: { say: 'Junten leña', to: 'juntar leña', task: 'logger', or: null, jobs: ['Chop', 'Uproot', 'Haul'] },
  casa: { say: 'Levanten casas', to: 'levantar casas', task: 'builder', or: 'logger', jobs: ['Build', 'Upgrade', 'Chop', 'Mine', 'Uproot'] },
  piedra: { say: 'Piquen piedra', to: 'picar piedra', task: 'miner', or: null, jobs: ['Mine', 'MineCoal', 'Haul'] },
};
const FOOD_TASK = { FishShore: 'fisher', FishBoat: 'fisher', HuntGame: 'hunter', Farm: 'farmer' };
const first = (w, e) => nameOf(w, e).split(' ')[0];

// Cuánto hace falta de verdad, de 0 a 1. Es lo mismo que ellos ven en el almacén, en el campo y en las obras.
export function pleaNeed(w, grid, v, what) {
  const inv = v.storage != null ? w.get(v.storage, 'Inventory') : null, people = adultsOf(w, v), n = Math.max(1, people.length), at = k => (inv ? countOf(inv, k) : 0);
  if (what === 'comida') { const f = inv ? foodIn(inv) / n : 0; return f < 2 ? 1 : f < 4 ? 0.75 : f < 8 ? 0.45 : f < 12 ? 0.2 : 0; }
  if (what === 'siembra') return v.sowGap > 0 ? 0.5 + Math.min(0.4, v.sowGap / (n * 8)) : (v.toTill || v.toSow || v.toReap) ? 0.35 : 0.1;
  if (what === 'casa') { const out = people.filter(e => { const h = w.get(e, 'Home').hut; return h == null || !w.has(h, 'Structure'); }).length; return out ? 0.45 + 0.5 * out / n : v.upgrading != null ? 0.3 : 0; }
  const miss = demand(grid, what === 'lena' ? 'wood' : 'stone', v) - at(what === 'lena' ? 'wood' : 'stone');
  if (what === 'lena') return v.plan?.woodGap > 0 ? 0.85 : miss > 0 ? 0.6 : at('wood') < 10 ? 0.4 : 0;
  return miss > 0 ? 0.6 : at('stone') < stoneStock(v) ? 0.35 : 0;
}

// ---- pedirlo ----
export function askTown(w, grid, v, what, tick) {
  if (!PLEAS[what] || !v) return { ok: false, text: '' };
  if (v.race) return { ok: false, text: ownWay(v) };
  if (!v.center) return { ok: false, text: 'Todavía no armaron su campamento: primero dejalos instalarse' };
  if (v.plea && !v.plea.over) { if (v.plea.what === what && !v.plea.told) return { ok: false, text: 'Ya se lo pediste: lo están pensando' }; close(w, grid, v, tick, false); }
  const recent = (v.pleas ?? []).filter(p => tick - p.at < TIRED).length;
  v.plea = { what, at: tick, until: tick + DECIDE, need: Math.round(pleaNeed(w, grid, v, what) * 100) / 100, n: recent, who: {} };
  for (const e of adultsOf(w, v)) hear(w, v.plea, v, e, tick);
  tally(grid, 'pedido');
  return { ok: true, text: '' };
}
function hear(w, P, v, e, tick) {
  const b = w.get(e, 'Brain'), h = w.get(e, 'Health'), out = w.has(e, 'Soldier') ? 'cuida al pueblo' : w.has(e, 'Healer') ? 'cura a los enfermos' : b.trade || b.envoy || v.caravan?.trader === e ? 'está de viaje' : null;
  if (out) { P.who[e] = { out }; return; }
  // el decidido contesta enseguida; el que duda espera a ver qué hacen los demás
  P.who[e] = { yes: null, think: tick + 60 + Math.floor((hash(e, tick, 921) * 0.5 + (1 - mindOf(w, e).bold) * 0.5) * 440), did: 0, hp: Math.round(h.hp / h.max * 100) / 100 };
}

// ---- lo piensa ----
const housed = (w, v) => { const L = adultsOf(w, v); return L.filter(e => w.get(e, 'Home').hut != null).length / Math.max(1, L.length); };   // qué parte del pueblo tiene casa
export function weigh(w, v, P, e, tick) {
  const b = w.get(e, 'Brain'), m = mindOf(w, e), n = w.get(e, 'Needs'), faith = faithOf(w, { e }), A = PLEAS[P.what], no = [], yes = [];
  let s = 0.22 + faith * 0.45 + (hash(e, Math.floor(P.at / 100), 922) - 0.5) * 0.26;
  const add = (d, why) => { if (d > 0) { s += d; if (why) yes.push([d, why]); } }, less = (d, why) => { if (d > 0) { s -= d; no.push([d, why]); } };
  const roofless = w.get(e, 'Home').hut == null, food = P.what === 'comida' || P.what === 'siembra';
  // lo que lo frena
  if (madOf(b, tick) || w.get(e, 'Mood')?.break) less(9, 'está pasando un mal momento');
  if (w.get(e, 'Sick')?.severity > 0.2 || w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.5) less(9, 'está mal y necesita recuperarse');
  if (n.energy < 0.3) less(0.3, 'necesita descansar');
  if (n.hunger < 0.35 && P.what !== 'comida') less(0.35, 'tiene hambre y eso va primero');
  if (!food && v.lowFood === 2) less(0.3, 'falta comida y eso va primero');
  if (P.need < 0.15) less(0.1, 'no ve que haga falta');
  less(Math.max(0, P.n - 1) * 0.1, 'ya les pidieron demasiadas cosas');
  if (b.hum?.vow && tick < b.hum.vow.until && !b.hum.vow.voice) less(0.25, 'ya se comprometió a otra cosa');
  if (roofless && P.what !== 'casa' && P.what !== 'lena') less(0.03 + 0.12 * housed(w, v), 'primero quiere tener su casa');   // duele más si los otros ya tienen la suya; si nadie tiene, es lo normal
  less((b.leave?.w ?? 0) * 0.3, 'tiene ganas de irse de ahí');
  if (w.has(e, 'Pregnancy')) less(0.12, 'espera un hijo y prefiere cuidarse');
  less((0.5 - m.active) * 0.5, 'hoy no tiene ganas'); less(Math.max(0, m.bold - 0.55) * 0.4 + Math.max(0, 0.45 - m.social) * 0.4, 'prefiere hacer la suya');
  // lo que lo anima
  add(P.need * 0.35, P.need > 0.3 ? 've que hace falta' : ''); add(roofless && P.what === 'casa' ? 0.2 : 0, 'no tiene casa'); add(n.hunger < 0.5 && P.what === 'comida' ? 0.12 : 0, 'tiene hambre');
  add((m.social - 0.5) * 0.3, 'le gusta ayudar'); add((m.active - 0.5) * 0.25, 'tiene ganas de hacer algo'); add(likedTask(w, e) === A.task ? 0.12 : 0, 'le gusta ese trabajo');
  add(temperOf(w, e) === 'generoso' ? 0.06 : 0, 'le gusta ayudar'); if (faith > 0.55) yes.push([(faith - 0.42) * 0.45, 'confía en la voz']);
  // qué dijeron los que quiere, y los que no aguanta
  let pull = 0, big = 0, who = null;
  for (const [o, q] of Object.entries(P.who)) if (+o !== e && q.yes != null) { const k = opinion(w, e, +o) * (q.yes ? 0.14 : -0.14); pull += k; if (opinion(w, e, +o) > 0.2 && Math.abs(k) > Math.abs(big)) { big = k; who = +o; } }
  pull = clamp(pull, -0.2, 0.2);
  if (pull > 0) add(pull, who != null && big > 0 ? `se sumó con ${first(w, who)}` : ''); else if (pull < 0) less(-pull, who != null && big < 0 ? `piensa igual que ${first(w, who)}` : 'no le gusta quiénes van');
  const top = L => L.sort((a, c) => c[0] - a[0])[0];
  const mine = top(yes.map(([d, y]) => [y === 've que hace falta' ? d * 0.3 : d, y]));   // que hace falta lo ven todos: cuenta primero lo que es suyo
  if (s > 0.5) return { yes: true, s, why: mine?.[0] > 0.04 ? mine[1] : 'le pareció bien' };
  return { yes: false, s, why: top(no)?.[0] > 0.06 ? top(no)[1] : faith < 0.42 ? 'desconfía de las voces que no sabe de dónde vienen' : 'prefiere seguir con lo suyo' };
}
export const BUSY = new Set(['Flee', 'FleeFire', 'Retreat', 'Hide', 'Defend', 'Rescue', 'Extinguish', 'FishBoat', 'WhaleHunt', 'Umiak', 'Raid', 'March', 'Breakdown', 'Evacuate']);
function answer(w, grid, v, P, e, q, tick) {
  const A = weigh(w, v, P, e, tick), b = w.get(e, 'Brain'), H = humOf(b), D = PLEAS[P.what]; q.yes = A.yes; q.why = A.why; delete q.wait;
  H.plea = { what: P.what, at: tick, yes: A.yes, why: A.why }; tally(grid, A.yes ? 'pedidoSi' : 'pedidoNo');
  if (!A.yes) return;
  const best = P.what === 'comida' ? FOOD_TASK[bestYield(b)?.k] : null;     // sale a buscar comida de la manera que mejor le rinde
  H.vow = { what: P.what, until: tick + TPD, task: best ?? D.task, or: D.or, by: 'una voz', voice: 1 };
  b.task = H.vow.task; b.nextThink = Math.min(b.nextThink ?? tick, tick);
}

// ---- cómo salió ----
const votes = P => { const L = Object.values(P.who).filter(q => q.out == null); return { all: L.length, yes: L.filter(q => q.yes).length, no: L.filter(q => q.yes === false).length, kept: L.filter(q => q.yes && q.kept).length }; };
// judge: false si le pidieron otra cosa antes de que terminara: no se saca ninguna conclusión.
function close(w, grid, v, tick, judge = true) {
  const P = v.plea, now = judge ? pleaNeed(w, grid, v, P.what) : 0, better = judge && P.need >= 0.15 && now < P.need - 0.08;
  for (const [k, q] of Object.entries(P.who)) {
    const e = +k; if (q.out != null || q.yes == null) continue;
    q.kept = q.did >= KEPT; if (judge && q.yes && !q.kept) { const [s, n] = Object.entries(q.lost ?? {}).sort((a, c) => c[1] - a[1])[0] ?? []; if (n >= KEPT) q.end = STOPPED[s]; }
    if (!judge || !w.has(e, 'Health') || !w.has(e, 'Needs')) continue;
    const h = w.get(e, 'Health'), bad = q.yes && (w.get(e, 'Needs').hunger < 0.2 || h.hp / h.max < q.hp - 0.15);
    const d = bad ? -0.1 : q.yes ? (!q.kept ? 0 : P.need < 0.15 ? -0.04 : better ? 0.08 : 0.02) : better ? 0.03 : 0;
    if (d) { w.get(e, 'Brain').faith = Math.round(clamp(faithOf(w, { e }) + d, 0.03, 0.95) * 100) / 100; q.end = bad ? 'le fue mal y ya no cree tanto en la voz' : d < 0 ? 'siente que trabajó para nada' : d > 0.05 ? 'le salió bien y ahora cree más en la voz' : q.end; }
  }
  const V = votes(P); (v.pleas ??= []).push({ what: P.what, at: P.at, yes: V.yes, no: V.no, kept: V.kept }); if (v.pleas.length > 6) v.pleas.shift();
  P.over = tick; return V;
}

// Cada 10 pasos, todos los pueblos. Devuelve lo que hay para contar: [{ v, text, what, yes, all, done, kept }].
export function pleaSystem(w, grid, root, tick) {
  const out = []; if (tick % 10 || !root) return out;
  for (const v of allVillages(root)) {
    const P = v.plea; if (!P || P.over) { if (P && tick - P.over > TPD) v.plea = null; continue; }
    const people = adultsOf(w, v), here = new Set(people), to = PLEAS[P.what].to;
    for (const k of Object.keys(P.who)) if (!here.has(+k)) delete P.who[k];   // murió o se fue a vivir a otro lado
    if (!Object.keys(P.who).length) { v.plea = null; continue; }
    if (!P.told) {
      for (const e of people) {
        if (!P.who[e]) hear(w, P, v, e, tick);
        const q = P.who[e], b = w.get(e, 'Brain'); if (q.out != null || q.yes != null || tick < q.think) continue;
        const wait = b.asleep || b.inside ? 'sleep' : BUSY.has(b.job?.type) || w.get(e, 'Mover')?.aloft || b.canoe != null ? 'busy' : null;
        if (wait) { q.wait = wait; continue; }
        answer(w, grid, v, P, e, q, tick);
      }
      const V = votes(P); if (V.yes + V.no < V.all && tick < P.until) { work(w, P); continue; }
      for (const q of Object.values(P.who)) if (q.out == null && q.yes == null) { q.out = 'no llegó a contestar'; }
      const T = votes(P); P.told = tick; P.until = tick + TPD;
      if (!T.all) { v.plea = null; continue; }
      out.push({ v, what: P.what, yes: T.yes, all: T.all, text: !T.yes ? `Les pediste ${to} y nadie quiso` : T.yes === T.all ? T.all > 1 ? `Les pediste ${to} y todos dijeron que sí` : `Le pediste ${to} y dijo que sí` : `Les pediste ${to}: ${T.yes} de ${T.all} dijeron que sí` });
      if (!T.yes) close(w, grid, v, tick);
      continue;
    }
    work(w, P);
    if (tick < P.until) continue;
    const V = close(w, grid, v, tick);
    out.push({ v, what: P.what, yes: V.yes, all: V.all, done: true, kept: V.kept, text: !V.kept ? `Nadie llegó a ${to} como había prometido` : V.kept === V.yes ? V.yes > 1 ? `Cumplieron con ${to} los ${V.yes} que habían dicho que sí` : `Cumplió con ${to} la única persona que había dicho que sí` : `Cumplieron con ${to} ${V.kept} de los ${V.yes} que habían dicho que sí` });
  }
  return out;
}
// Cuánto trabajó cada uno en lo que prometió, y cuánto le sacaron el peligro y los entierros.
const STOP = { Flee: 'run', TakeCover: 'run', Defend: 'run', Stand: 'run', Hide: 'run', Bury: 'dead', Farewell: 'dead', SeeDead: 'dead' };
const STOPPED = { run: 'el peligro no le dio tiempo', dead: 'estuvo despidiendo a los suyos' };
function work(w, P) {
  const jobs = PLEAS[P.what].jobs;
  for (const [k, q] of Object.entries(P.who)) {
    if (!q.yes || !w.has(+k, 'Brain')) continue;
    const j = w.get(+k, 'Brain').job, s = STOP[j?.type];
    if (jobs.includes(j?.type) || (P.what === 'siembra' && j?.type === 'Craft' && /hoe$/.test(j.recipe ?? ''))) q.did += 10;   // sin azada no se siembra: hacerla es parte
    else if (s) (q.lost ??= {})[s] = (q.lost[s] ?? 0) + 10;
  }
}

// ---- lo que cambia en el pueblo ----
// Lo que esta persona le prometió a la voz, mientras dure ('comida', 'lena'...). Lo lee ai/utility.js para que tenga ganas aunque el almacén no esté vacío.
export const pledged = (b, tick) => (b?.hum?.vow?.voice && tick < b.hum.vow.until ? b.hum.vow.what : null);
// ¿La mayoría se comprometió a eso? Entonces planean un poco más: otra casa, un pedazo más de campo.
export function agreed(v, what) {
  const P = v?.plea; if (!P?.told || P.over || P.what !== what) return false;
  const V = votes(P); return V.yes * 2 > V.all;
}

// ---- en palabras ----
export function pleaThought(w, e, tick) {
  const b = w.get(e, 'Brain'), P = b.hum?.plea; if (!P || !PLEAS[P.what] || tick - P.at > 0.2 * TPD) return '';
  return P.yes ? `Una voz nos pidió ${PLEAS[P.what].to}. Yo voy.` : `Una voz nos pidió ${PLEAS[P.what].to}. Yo no voy.`;
}
export function pleaText(w, e, tick) {
  const P = w.get(e, 'Brain')?.hum?.plea; if (!P || !PLEAS[P.what] || tick - P.at > 2 * TPD) return '';
  return P.yes ? `La voz les pidió ${PLEAS[P.what].to} y dijo que sí: ${P.why}.` : `La voz les pidió ${PLEAS[P.what].to} y dijo que no: ${P.why}.`;
}
// Un renglón con cómo va el pedido, para las fichas.
export function pleaStatus(v) {
  const P = v.plea; if (!P) return null;
  const V = votes(P), say = PLEAS[P.what].say;
  if (P.over) return { say, tone: V.kept ? 'yes' : 'no', text: !V.yes ? 'Nadie quiso' : `Cumplieron ${V.kept} de ${V.yes}` };
  if (!P.told) return { say, tone: 'think', text: V.yes + V.no ? `Lo están pensando: ${V.yes} dicen que sí y ${V.no} que no` : 'Escucharon la voz y lo están pensando' };
  return { say, tone: V.yes ? 'yes' : 'no', text: `${V.yes} de ${V.all} dijeron que sí, y tienen un día para cumplir` };
}
