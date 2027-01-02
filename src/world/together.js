// Vivir en comunidad: lo que hace la gente de verdad cuando arma un pueblo. Nadie está obligado a nada: a cada invitación (dar una mano, ir a la
// reunión, sumarse a lo que se habló, perdonar) cada uno contesta según su carácter, lo que siente por el otro, lo que recuerda y cómo está. Puede decir que no.
// · Dar una mano (lendScore, LendHand): cuando alguien levanta una casa, los que lo ven deciden si dejan lo suyo y ayudan. Se acuerdan de quién vino
//   (b.hum.hands[otro]: más de 0, me debe menos de lo que le debo; menos de 0, siempre ayudo yo) y con eso contestan la próxima vez.
// · Reunión (councilSystem, Council): el que anda preocupado llama a los demás al fuego. Va el que quiere, cada uno dice lo que a él le falta, y los que
//   se convencen se comprometen por unos días (b.hum.vow, que mira world/tasks.js). El que no, sigue con lo suyo y nadie lo castiga. Tampoco manda el rey.
// · Historias (tales, listen): junto al fuego uno cuenta algo que vivió, o que le contaron. El que escucha aprende (dónde hay peligro, cómo se hace
//   algo), se calma, se encariña con el que cuenta y se la puede contar a otro: así quedan aunque muera el que las vivió.
// · Hacer las paces (sorryFor, MakeUp): después de una pelea, el que lo siente va a buscar al otro. El otro perdona o no.
// De dónde sale: los «bees» de los colonos (Canadian Encyclopedia), la charla junto al fuego de los ju/'hoansi (Wiessner 2014), los cuentos y la
// cooperación entre los agta (Smith 2017) y cómo aflojan las tensiones los pueblos que crecen (Dunbar 2022).
import { peaceWith } from './whisper.js?v=923';
import { hourOf } from '../core/calendar.js?v=923';
import { TICKS_PER_DAY } from '../core/time.js';
import { SNAKES } from '../data/snake-kinds.js?v=923';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { SPECIES } from '../data/species.js';
import { mindOf, remember, aName } from '../ai/mind.js';
import { bestYield } from '../ai/human-mind.js';
import { opinion, bond } from './social.js';
import { nameOf } from './family.js';
import { SKILLS, skill, practice } from './skills.js';
import { fireOf } from './human-needs.js';
import { bigKind, KINDS } from './build.js';
import { feel } from './feelings.js';
import { humOf, kin, gap, fit, tally } from './brawl.js?v=923';
import { temperOf } from './society.js?v=923';

const TPD = TICKS_PER_DAY;
const grown = (w, e) => lifeStage(w, e) !== 'young';
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const first = (w, e) => nameOf(w, e).split(' ')[0];
const list = a => (a.length < 2 ? a[0] ?? '' : `${a.slice(0, -1).join(', ')} ${/^h?[ií]/i.test(a.at(-1)) ? 'e' : 'y'} ${a.at(-1)}`);
const log = (v, tick, text) => { if (!v) return; (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const up = b => b && !b.asleep && !b.inside && !b.inTavern;
const soft = (w, e) => ({ generoso: 0.15, tirano: -0.2 }[temperOf(w, e)] ?? 0);

// ---- dar una mano ----
const MAX_HANDS = 3, HEAR = 26;
// La obra grande que alguien tiene entre manos: { key, x, y, name } o null.
export function siteOf(w, grid, o) {
  const j = w.get(o, 'Brain')?.job;
  if (j?.type === 'Build' && j.ok && j.tile >= 0 && bigKind(j.kind) && !j.abroad) return { key: `p${j.tile}`, x: j.tile % grid.w, y: (j.tile / grid.w) | 0, name: `${KINDS[j.kind].art} ${KINDS[j.kind].name.toLowerCase()}` };
  if (j?.type === 'Upgrade' && j.ok && w.has(j.hut, 'Position') && w.get(j.hut, 'Structure').upgrade) { const p = w.get(j.hut, 'Position'); return { key: `h${j.hut}`, x: Math.floor(p.x), y: Math.floor(p.y), name: 'una casa mejor' }; }
  return null;
}
// ¿Le nace ayudarlo? Se lo pregunta una vez por obra.
function willLend(w, e, o, home) {
  const m = mindOf(w, e), H = humOf(w.get(e, 'Brain')), n = H.hands?.[o] ?? 0;
  return 0.24 + (m.social - 0.5) * 0.9 + opinion(w, e, o) * 0.5 + (kin(w, e, o) ? 0.3 : 0) + (n > 0 ? 0.35 : n <= -2 ? -0.3 : 0) + (home ? 0.16 : 0) + soft(w, e)
    - (w.get(e, 'Mood')?.stress ?? 0) * 0.25;
}
export function lendTo(ctx, e) {
  const { w, grid, village, tick } = ctx, H = humOf(w.get(e, 'Brain')), n = w.get(e, 'Needs');
  if (n.energy < 0.35 || n.hunger < 0.45 || village?.lowFood === 2 || w.has(e, 'Pregnancy') || w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.6) return null;
  let busy = null;
  for (const o of w.query('Person', 'Brain')) {
    if (o === e || townOf(w, o) !== townOf(w, e)) continue;
    const s = siteOf(w, grid, o); if (!s || w.get(o, 'Brain').job.phase === 'fetch' || gap(w, e, o) > HEAR) continue;   // cuando ya lleva el material: antes sería ir a esperar
    const A = (H.asked ??= {}), k = `${s.key}:${o}`;
    if (!A[k] || tick - A[k].at > TPD) { for (const q of Object.keys(A)) if (tick - A[q].at > TPD) delete A[q]; A[k] = { at: tick, yes: willLend(w, e, o, w.get(e, 'Home')?.hut == null) > 0.42 }; tally(grid, A[k].yes ? 'ayudaSi' : 'ayudaNo'); }
    if (!A[k].yes) continue;
    busy ??= [...w.query('Person', 'Brain')].map(x => w.get(x, 'Brain').job).filter(j => j?.type === 'LendHand');
    if (busy.filter(j => j.to === o).length < MAX_HANDS) return o;
  }
  return null;
}
// El que ya está sacando un árbol donde va una casa, si a este le nace sacarlo con él (como mucho tres por árbol). O null.
const DIGGERS = 3;
export const diggers = (w, i, but) => [...w.query('Person', 'Brain')].filter(o => { const j = o !== but && w.has(o, 'Health') && w.get(o, 'Brain').job; return j && j.type === 'Uproot' && j.tile === i && j.phase !== 'plant'; });
export function digWith(ctx, e, i) {
  const { w, grid, tick } = ctx, L = diggers(w, i, e), o = L.find(x => w.get(x, 'Brain').job.phase === 'dig');
  if (o == null || L.length >= DIGGERS) return null;
  const A = (humOf(w.get(e, 'Brain')).asked ??= {}), k = `t${i}:${o}`;
  if (!A[k] || tick - A[k].at > TPD) { for (const q of Object.keys(A)) if (tick - A[q].at > TPD) delete A[q]; A[k] = { at: tick, yes: willLend(w, e, o, w.get(e, 'Home')?.hut == null) > 0.42 }; tally(grid, A[k].yes ? 'despejarSi' : 'despejarNo'); }
  return A[k].yes ? o : null;
}
// Quedó terminada: el dueño de la obra y los que ayudaron no se lo olvidan.
const thank = (w, e, h) => {
  const A = (humOf(w.get(e, 'Brain')).hands ??= {}), B = (humOf(w.get(h, 'Brain')).hands ??= {});
  A[h] = Math.min(3, (A[h] ?? 0) + 1); B[e] = Math.max(-3, (B[e] ?? 0) - 1);
  if (!A[h]) delete A[h]; if (!B[e]) delete B[e];
  bond(w, e, h, 0.14, false); bond(w, h, e, 0.08, false);
};
export function raised(ctx, e, name) {
  const { w, tick, grid } = ctx, hands = [];
  for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (j?.type === 'LendHand' && j.to === e && j.k > 0) { hands.push(o); j.over = true; } }
  if (!hands.length) return;
  const all = [e, ...hands], names = all.map(o => nameOf(w, o));
  for (const h of hands) thank(w, e, h);
  for (const a of all) {
    for (const b of hands) if (a !== b && a !== e) bond(w, a, b, 0.04, false);
    humOf(w.get(a, 'Brain')).raised = { what: name, n: all.length, at: tick };
    feel(w, a, 'orgullo', `levantaron ${name} entre ${all.length}`, tick, 500);
  }
  tally(grid, 'obraEntreVarios'); log(ctx.village, tick, `${list(names)} levantaron ${name} ${all.length > 2 ? 'entre todos' : 'entre los dos'}`);
}
export const gaveHand = (w, e, o) => thank(w, o, e);

// ---- reunión ----
// Lo que a esta persona le preocupa, de 0 a 1. Sale de lo que le pasa a ella y de lo que ve en el almacén.
const FOOD_TASK = { FishShore: 'fisher', FishBoat: 'fisher', Forage: 'gatherer', PickFruit: 'gatherer', HuntGame: 'hunter', Farm: 'farmer', Honey: 'gatherer' };
const ASK = { casa: 'levantar casas', comida: 'juntar comida', lena: 'juntar leña' };
const NEED = { casa: 'que falta techo', comida: 'que la comida no alcanza', lena: 'que falta leña para el frío' };
export function worries(w, grid, v, e) {
  const n = w.get(e, 'Needs'), m = mindOf(w, e), hut = w.get(e, 'Home')?.hut, st = hut != null && w.has(hut, 'Structure') ? w.get(hut, 'Structure') : null;
  const store = v.storage != null ? w.get(v.storage, 'Inventory') : null, cold = !!v.plan?.cold, wary = 0.8 + m.nervous * 0.4;
  return {
    casa: (!st ? 0.6 : st.owners.length > st.beds ? 0.35 : 0) * wary + (w.get(e, 'Person').dream === 'casa' ? 0.12 : 0),
    comida: (Math.max(0, 0.6 - n.hunger) * 0.9 + (v.lowFood ?? 0) * 0.3) * wary,
    lena: ((cold && countOf(store, 'wood') < 12 ? 0.45 : 0) + Math.max(0, 0.5 - (n.warm ?? 1)) * 0.8) * wary,
  };
}
const top = S => Object.entries(S).reduce((a, b) => (b[1] > a[1] ? b : a));
const GATHER = 560, TURN = 46, EVERY = 2 * TPD;

export function councilSystem(w, grid, v, tick) {
  if (tick % 10 || !v?.center) return;
  const C = v.council;
  if (!C) { if (tick % 60 === 0) call(w, grid, v, tick); return; }
  const here = [...w.query('Person', 'Brain')].filter(e => { const j = w.get(e, 'Brain').job; return j?.type === 'Council' && j.here; });
  if (v.evac || grid.weather === 'rain' || tick - C.at > 1700) { v.council = null; return; }
  if (C.phase === 'gather') {
    const going = [...w.query('Person', 'Brain')].filter(e => w.get(e, 'Brain').job?.type === 'Council').length;
    if (tick - C.at < GATHER && (tick - C.at < 80 || here.length < going * (tick - C.at < 240 ? 1 : 0.6))) return;   // al rato empiezan con los que llegaron: el que viene tarde escucha lo que queda (v900)
    if (here.length < 3) { v.council = null; tally(grid, 'reunionSinGente'); const b = w.get(C.by, 'Brain'); if (b) humOf(b).alone = tick; return; }
    C.phase = 'talk'; C.queue = [C.by, ...here.filter(e => e !== C.by)].filter(e => here.includes(e)).slice(0, 7); C.said = {}; C.next = tick;
  }
  if (tick < C.next) return;
  let who = null; while (C.queue.length && who == null) { const e = C.queue.shift(); if (here.includes(e)) who = e; }
  if (who != null) {                                                     // habla uno por vez; los demás lo escuchan y pesa quién lo dice
    const [t, k] = top(worries(w, grid, v, who)); C.speaker = who; C.topic = k > 0.2 ? t : null; C.next = tick + TURN;
    if (C.topic) C.said[who] = t;
    return;
  }
  C.speaker = null; v.council = null;
  if (here.length > 1) agree(w, grid, v, C, here, tick);                 // si se fueron yendo antes de cerrar, no quedó nada decidido
}
// Alguien no se lo aguanta más y llama a los otros. No hace falta que sea quien manda.
function call(w, grid, v, tick) {
  const h = hourOf(tick);
  if (h < 16 || h > 18.5 || grid.weather === 'rain' || v.evac || v.raid || v.trek?.go || tick < (v.councilAt ?? 0)) return;
  const L = [...w.query('Person', 'Health', 'Brain', 'Home')].filter(e => grown(w, e)); if (L.length < 3) return;
  let best = null, bs = 0.62;
  for (const e of L) {
    const b = w.get(e, 'Brain'), m = mindOf(w, e); if (!fit(w, e) || tick - (humOf(b).alone ?? -1e9) < 3 * TPD) continue;
    const k = top(worries(w, grid, v, e))[1]; if (k < 0.3) continue;
    const s = k * 0.7 + m.social * 0.3 + m.bold * 0.25 + (w.has(e, 'Leader') ? 0.1 : 0); if (s > bs) { bs = s; best = e; }
  }
  if (best == null) return;
  const at = fireOf(w, v) ?? [v.center[0] + 0.5, v.center[1] + 0.5];
  v.council = { at: tick, by: best, x: at[0], y: at[1], phase: 'gather' }; v.councilAt = tick + EVERY; tally(grid, 'llamaReunion');
}
// Cada uno decide por su cuenta si se suma a lo que más se habló.
function agree(w, grid, v, C, here, tick) {
  const n = {}; for (const t of Object.values(C.said)) n[t] = (n[t] ?? 0) + 1;
  if (!Object.keys(n).length) return;
  const views = here.map(e => {
    const own = worries(w, grid, v, e), mine = top(own), S = { ...own };
    for (const [o, t] of Object.entries(C.said)) if (+o !== e) S[t] += 0.08 + opinion(w, e, +o) * 0.25;
    return { e, S, mine: mine[1] > 0.2 ? mine[0] : null, pull: top(S)[0] };
  });
  const votes = {}; for (const q of views) votes[q.pull] = (votes[q.pull] ?? 0) + 1;
  const what = top(votes)[0], yes = [], no = [];
  for (const q of views) {
    const m = mindOf(w, q.e), H = humOf(w.get(q.e, 'Brain')), rest = Math.max(...Object.entries(q.S).filter(([t]) => t !== what).map(([, s]) => s), 0.2 + m.active * 0.15 + (m.bold - 0.5) * 0.4);   // lo suyo también tira, y más al que es de hacer la suya
    const join = q.S[what] + (m.social - 0.5) * 0.4 + soft(w, q.e) * 0.5 > rest;
    (join ? yes : no).push(q.e);
    const best = bestYield(w.get(q.e, 'Brain'))?.k;
    H.met = { at: tick, what, join }; H.vow = join ? { what, until: tick + 2 * TPD, task: what === 'lena' ? 'logger' : what === 'comida' ? FOOD_TASK[best] ?? 'gatherer' : 'builder', or: what === 'casa' ? 'logger' : null } : H.vow?.voice && tick < H.vow.until ? H.vow : null;
    const M = w.get(q.e, 'Mood'); if (M) M.stress = Math.max(0, M.stress - 0.05);      // hablarlo alivia, gane o no
  }
  tally(grid, 'reunion'); for (let k = no.length; k--;) tally(grid, 'noSeSuma');
  const names = no.slice(0, 2).map(e => nameOf(w, e)), all = yes.length === here.length;
  log(v, tick, yes.length < 2 ? `Se juntaron ${here.length} a hablar y no se pusieron de acuerdo: cada uno sigue con lo suyo`
    : `Se juntaron a hablar: ${all ? `los ${here.length}` : `${yes.length} de ${here.length}`} se comprometieron a ${ASK[what]}${all ? '' : `; ${no.length > 2 ? `${names.join(', ')} y otros` : list(names)} ${no.length > 1 ? 'prefieren' : 'prefiere'} seguir con lo suyo`}`);
}
// ¿Va? Lo piensa una vez por reunión.
export function wantsToGo(ctx, e) {
  const { w, village: v, grid, tick } = ctx, C = v?.council; if (!C || !fit(w, e)) return false;
  if (e === C.by) return true;
  const H = humOf(w.get(e, 'Brain')), p = w.get(e, 'Position');
  if (H.goes?.at === C.at) return H.goes.yes;
  if (C.phase !== 'gather' || Math.hypot(p.x - C.x, p.y - C.y) > 34) return false;
  const m = mindOf(w, e), k = top(worries(w, grid, v, e))[1];
  const s = 0.1 + m.social * 0.6 + k * 0.4 + opinion(w, e, C.by) * 0.4 + (w.has(e, 'Leader') ? 0.1 : 0) - (w.get(e, 'Mood')?.stress ?? 0) * 0.15;
  H.goes = { at: C.at, yes: s > 0.6 }; tally(grid, H.goes.yes ? 'vaReunion' : 'faltaReunion');
  return H.goes.yes;
}
// Lo que prometió, si todavía vale: la tarea que eligió (world/tasks.js).
export const vowOf = (b, tick) => (b?.hum?.vow && tick < b.hum.vow.until ? b.hum.vow : null);

// ---- historias ----
const BEASTS = new Set(['camazotz', 'dragon', 'lion', 'polar', 'wolf', 'bear', 'jaguar', 'caiman', ...SNAKES, 'boar', 'fox', 'fire', 'fuego']);
// Lo que tiene para contar: cosas que vivió y cosas que le contaron. { key, t, own, danger?, skill? }
export function tales(w, e, tick) {
  const b = w.get(e, 'Brain'), H = humOf(b), out = [], told = H.told ?? {}, g = w.get(e, 'Grief');
  for (const d of b.mem?.danger ?? []) if (BEASTS.has(d.k)) { const f = d.k === 'fire' || d.k === 'fuego'; out.push({ key: `p${d.k}`, own: true, k: 0.5, t: f ? 'la vez que vio el fuego de cerca' : `la vez que se cruzó con ${aName(d.k)}`, danger: { x: d.x, y: d.y, k: d.k } }); }
  if (H.raised) out.push({ key: 'obra', own: true, k: 0.35, t: `cuando levantaron ${H.raised.what} entre ${H.raised.n}` });
  if (H.fight?.made) out.push({ key: 'paz', own: true, k: 0.45, t: `cómo hizo las paces con ${H.fight.name ?? 'un vecino'}` });
  if (g) out.push({ key: `m${g.of}`, own: true, k: 0.7, t: `cómo era ${g.of}` });
  if ((w.get(e, 'Family')?.generation ?? 1) === 0) out.push({ key: 'origen', own: true, k: 0.3, t: 'cómo llegaron los primeros a esta tierra' });
  for (const s of Object.keys(SKILLS)) if (skill(w, e, s) > 0.4) out.push({ key: `s${s}`, own: true, k: 0.25 + skill(w, e, s) * 0.2, t: `lo que aprendió de la ${SKILLS[s].name}`, skill: s });
  for (const l of H.lore ?? []) if (!out.some(x => x.key === l.key)) out.push({ ...l, own: false, k: 0.25 });
  return out.filter(x => tick - (told[x.key] ?? -1e9) > 2.5 * TPD).sort((a, c) => c.k - a.k);
}
// Las ganas de contar: el sociable, y más los viejos.
export const chatty = (w, e) => (grown(w, e) ? mindOf(w, e).social * 0.6 + (lifeStage(w, e) === 'old' ? 0.35 : 0) + (temperOf(w, e) === 'generoso' ? 0.1 : 0) : 0);
export function tellerNear(w, e, r = 5) {
  for (const o of w.query('Person', 'Brain')) if (o !== e) { const j = w.get(o, 'Brain').job; if (j?.type === 'Leisure' && j.tell && gap(w, e, o) < r) return o; }
  return null;
}
const audience = (w, e) => { let n = 0; for (const o of w.query('Person', 'Brain')) if (o !== e && gap(w, e, o) < 5) { const j = w.get(o, 'Brain').job; if (j?.type === 'Leisure' && j.kind === 'fire') n++; } return n; };
// Un rato junto al fuego (Leisure, cada tick, ya sentado). Devuelve true si está contando.
export function byTheFire(ctx, e, job) {
  const { w, tick, rng, grid } = ctx, p = w.get(e, 'Position'), look = o => { const q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; };
  if (job.tell) {
    job.act = job.tk % 60 < 42 ? 'speak' : null; p.dir = 'side';
    if (tick % 20 === 0 && !audience(w, e)) { job.tell = null; job.act = null; job.told = true; job.label = job.calm; return false; }   // se quedó sin público
    if (++job.tk > 220) { const H = humOf(w.get(e, 'Brain')); (H.told ??= {})[job.tell.key] = tick; for (const k of Object.keys(H.told)) if (tick - H.told[k] > 6 * TPD) delete H.told[k]; job.tell = null; job.act = null; job.told = true; job.label = job.calm; tally(grid, 'cuentaHistoria'); return false; }
    return true;
  }
  if (job.sat == null) { job.sat = 0; } else if (++job.sat === 250) humOf(w.get(e, 'Brain')).fireDay = Math.floor(tick / TPD);   // ya tuvo su rato
  if (tick % 20 !== e % 20 && tick % 20 !== (e + 10) % 20) return false;
  job.calm ??= job.label;
  const o = tellerNear(w, e);
  if (o != null) { look(o); job.label = `Escucha a ${nameOf(w, o)}, que cuenta ${w.get(o, 'Brain').job.tell.t}`; listen(ctx, e, o, job); return false; }
  if (job.label !== job.calm) job.label = job.calm;
  if (!job.told && !job.sing && grown(w, e) && audience(w, e) && rng() < chatty(w, e) * 0.35) {
    const T = tales(w, e, tick)[0]; if (T) { job.tell = T; job.tk = 0; job.label = `Cuenta ${T.t}`; return true; }
  }
  return false;
}
function listen(ctx, e, o, job) {
  const { w, tick, grid } = ctx, T = w.get(o, 'Brain').job.tell, b = w.get(e, 'Brain'), H = humOf(b), M = w.get(e, 'Mood');
  if (M) M.stress = Math.max(0, M.stress - 0.003);
  bond(w, e, o, 0.004, false);
  if (H.wrong) H.wrong.k = Math.round(H.wrong.k * 95) / 100;             // los enojos del día se van aflojando
  if (job.hears !== T.key) { job.hears = T.key; job.hn = 0; }
  if (++job.hn !== 8) return;                                            // la escuchó casi entera: le queda
  if (T.danger) remember(b, 'danger', T.danger.x, T.danger.y, tick, 0.45, T.danger.k);
  if (T.skill) practice(ctx, e, T.skill, 0.02);
  H.tale = { from: nameOf(w, o), t: T.t, at: tick };
  const who = T.own ? nameOf(w, o) : T.of;
  if (T.key === 'origen' || T.key[0] === 'm' || T.key[0] === 'p') {      // estas pasan de boca en boca
    const L = (H.lore ??= []), t2 = T.key[0] === 'p' && T.own ? T.t.replace('la vez que', `la vez que ${who}`) : T.t;
    if (!L.some(l => l.key === T.key)) { L.push({ key: T.key, t: t2, of: who }); if (L.length > 4) L.shift(); }
  }
  tally(grid, 'escuchaHistoria');
}

// ---- hacer las paces ----
// ¿Quiere arreglarse con alguien? Devuelve con quién.
export function sorryFor(ctx, e) {
  const { w, tick } = ctx, H = humOf(w.get(e, 'Brain')), F = H.fight, P = peaceWith(w.get(e, 'Brain'));
  if (P != null && w.has(P, 'Health') && fit(w, P) && fit(w, e) && townOf(w, P) === townOf(w, e) && gap(w, e, P) < 60) return P;   // se lo susurraron y quiere arreglarse (whisper.js)
  if (!F || F.made || tick < (H.sorryAt ?? 0)) return null;
  const age = (tick - F.at) / TPD, o = F.who;
  if (age < 0.3 || age > 6 || !w.has(o, 'Health') || !fit(w, o) || !fit(w, e) || townOf(w, o) !== townOf(w, e) || gap(w, e, o) > 24) return null;
  const m = mindOf(w, e), s = m.social * 0.4 + (1 - m.bold) * 0.2 + opinion(w, e, o) * 0.35 + age * 0.05 + (F.end === 'won' ? 0.08 : 0) + soft(w, e) - (H.wrong?.who === o ? H.wrong.k * 0.4 : 0);
  return s > 0.34 ? o : null;
}
export function forgives(w, o, e, gift) {
  const m = mindOf(w, o), H = humOf(w.get(o, 'Brain'));
  return 0.12 + m.social * 0.35 + opinion(w, o, e) * 0.4 + (gift ? 0.15 : 0) + soft(w, o) - (m.bold - 0.5) * 0.3 - (H.wrong?.who === e ? H.wrong.k * 0.35 : 0) > 0.29;
}
export function reconcile(ctx, e, o) {
  const { w, tick, grid, village } = ctx;
  for (const [a, b] of [[e, o], [o, e]]) { const H = humOf(w.get(a, 'Brain')); if (H.fight?.who === b || a === e) H.fight = { ...H.fight, made: true, name: nameOf(w, b), at: tick }; if (H.wrong?.who === b) H.wrong = null; feel(w, a, 'alegria', `hizo las paces con ${nameOf(w, b)}`, tick, 500); const M = w.get(a, 'Mood'); if (M) M.stress = Math.max(0, M.stress - 0.12); }
  bond(w, e, o, 0.3); tally(grid, 'hacenLasPaces'); log(village, tick, `${nameOf(w, e)} y ${nameOf(w, o)} hicieron las paces`);
}

const DAYWORK = ['Build', 'Upgrade', 'Uproot', 'Woodland', 'Craft', 'Chop', 'Mine', 'MineIron', 'MineGold', 'MineObsidian', 'MineCoal', 'DigClay', 'Dry', 'Farm', 'Manure', 'PlantOrchard', 'Haul'];
// ---- las ganas ---- (desde ai/human-mind.js, con las urgencias ya descartadas)
export function togetherScores(ctx, e, o, job) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), H = humOf(b);
  if (job === 'Council') { if (ctx.village?.council) o.Council = 0.95; return; }
  if (ctx.village?.council && wantsToGo(ctx, e)) { o.Council = 1.12; return; }
  if (job === 'MakeUp') { o.MakeUp = 1; return; }
  const first = b.task === 'herder' && Math.max(o.WaterHerd ?? 0, o.Fodder ?? 0) >= 0.8;   // el pastor con los animales muertos de hambre o de sed: primero ellos, la obra espera
  if (job === 'LendHand') { if (!first) o.LendHand = 1; return; }
  const h = ctx.clock.hour, day = Math.floor(tick / TPD);                 // al caer la noche, el fuego llama: al sociable todas las noches; al solitario, casi nunca
  if (h >= 18 && h < 21 && ctx.grid.weather !== 'rain' && H.fireDay !== day && fireOf(w, ctx.village) && mindOf(w, e).social > 0.32) o.Leisure = Math.max(o.Leisure ?? 0, 0.5 + mindOf(w, e).social);
  if (h >= 18.5 && ctx.village?.lowFood !== 2) for (const k of DAYWORK) if (o[k] && !(k === 'Build' && w.get(e, 'Home')?.hut == null)) o[k] *= 0.5 + 0.45 * mindOf(w, e).active;   // con el sol abajo se larga el trabajo; el inquieto sigue un rato más, y el que no tiene techo no para
  if (tick < (H.togAt ?? 0)) return;
  H.togAt = tick + 30 + e % 11;
  if (sorryFor(ctx, e) != null) o.MakeUp = 1.05;
  else if (!first && !w.has(e, 'Soldier') && lendTo(ctx, e) != null) o.LendHand = 1.1;
}

// ---- en palabras ----
export function togetherThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, H = b.hum, who = o => (o != null && w.has(o, 'Person') ? first(w, o) : 'alguien');
  if (j?.type === 'LendHand') return (H.hands?.[j.to] ?? 0) > 0 ? `${who(j.to)} me ayudó a mí: hoy me toca devolverle la mano.` : w.get(e, 'Home')?.hut == null ? 'Si ayudo a levantarla, después me van a ayudar con la mía.' : `Entre todos se termina antes. Le doy una mano a ${who(j.to)}.`;
  if (j?.type === 'Uproot' && j.to != null && j.phase !== 'plant') return `Con ${who(j.to)} lo sacamos en la mitad del tiempo.`;
  if (j?.type === 'Council') return j.act === 'speak' ? (j.topic ? `Les digo lo que pienso: ${NEED[j.topic]}.` : 'La verdad, a mí no me falta nada.') : 'Quiero escuchar qué piensan los demás. Después decido yo.';
  if (j?.type === 'MakeUp') return `Me quedé mal por lo de ${who(j.to)}. Voy a hablarle.`;
  if (j?.type === 'Leisure' && j.tell) return 'Mirá cómo me escuchan...';
  if (H?.met && tick - H.met.at < 0.5 * TPD) return H.met.join ? `Quedamos en ${ASK[H.met.what]}, y yo cumplo.` : `Los demás quieren ${ASK[H.met.what]}. Yo prefiero seguir con lo mío.`;
  return '';
}
export function togetherText(w, e, tick) {
  const H = w.get(e, 'Brain')?.hum, out = []; if (!H) return '';
  const alive = Object.entries(H.hands ?? {}).filter(([o]) => w.has(+o, 'Health')), owe = alive.filter(([, n]) => n > 0).map(([o]) => nameOf(w, +o)), give = alive.filter(([, n]) => n <= -2).map(([o]) => nameOf(w, +o));
  if (owe.length) out.push(`${list(owe.slice(0, 3))} ${owe.length > 1 ? 'le dieron' : 'le dio'} una mano con una obra, y la quiere devolver.`);
  if (give.length) out.push(`Siente que siempre ayuda a ${list(give.slice(0, 2))} y que no se lo devuelven.`);
  const V = vowOf({ hum: H }, tick); if (V && !V.by) out.push(`En la reunión se comprometió a ${ASK[V.what]}.`);
  else if (H.met && !H.met.join && tick - H.met.at < 2 * TPD) out.push(`Fue a la reunión y no se sumó: los otros querían ${ASK[H.met.what]}.`);
  if (H.fight?.made) out.push(`Hizo las paces con ${H.fight.name}.`);
  if (H.tale && tick - H.tale.at < 4 * TPD) out.push(`Junto al fuego, ${H.tale.from} le contó ${H.tale.t}.`);
  return out.join(' ');
}
export { NEED };
