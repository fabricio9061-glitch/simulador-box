// El que queda solo. Lo pidió el dueño (31 dic): «Lo deciden ellos tienen libre albedrío no?». Cuando en un pueblo queda una sola persona, ella piensa qué hace: seguir
// ahí por su cuenta o ir a pedir lugar en otro pueblo, aunque sea de otra raza. Y los de ese pueblo, cuando la ven llegar, piensan si la reciben.
// · Nadie está obligado: cada cuenta sale de su carácter (ai/mind.js), de lo que vivió con esa gente (world/life.js), de a quién conoce, del hambre y de cómo se llevan los
//   dos pueblos. La raza empuja un poco, distinto en cada uno (ai/own-way.js). La guerra pesa mucho, pero no decide sola.
// · El viaje es el del que se muda (Brain.trade con move, world/refuge.js) y además `ask`: al llegar pregunta. Si le dicen que no, se vuelve a lo suyo.
// · Brain.hum.solo = { at: desde cuándo está solo, next: cuándo lo vuelve a pensar, no: { pueblo: cuándo le dijeron que no }, stay: ya eligió quedarse }
// · Los neandertales, por ahora, solo con neandertales: el trato con los demás el dueño lo quiere charlar antes.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { share, spite } from '../ai/own-way.js?v=818';
import { lifeStage } from '../entities/spawn.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';
import { allVillages, factionOf } from './kingdoms.js';
import { custom } from './customs.js?v=818';
import { feel } from './feelings.js';
import { nameOf } from './family.js';
import { lifeOf, heavy, viewOf } from './life.js?v=818';
import { bond, opinion } from './social.js';
import { log, tieOf, waysTo } from './trade.js?v=818';

const id = v => v.id ?? 0, FAR = 90, AGAIN = 6 * TPD, SEES = 16;
const raceIn = (w, e) => w.get(e, 'Person')?.race ?? null, own = (e, k) => hash(e, k, 733) - 0.5;
const at = (w, e) => w.get(e, 'Position'), dist = (w, e, v) => Math.hypot(v.center[0] - at(w, e).x, v.center[1] - at(w, e).y);
const folkOf = (w, v) => [...w.query('Person', 'Health', 'Home', 'Brain')].filter(e => !w.has(e, 'Carcass') && (w.get(e, 'Home').village ?? 0) === id(v));
const grown = (w, e) => lifeStage(w, e) !== 'young';
const apartKinds = (a, b) => (a === 'neander') !== (b === 'neander');
const tie = (root, v, u) => (v && v !== u ? tieOf(root, v, u)?.state ?? 'neutral' : 'neutral');
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';

// ---- lo que piensa el que está solo ---- Más de 0: iría a pedir lugar ahí.
export function wish(w, root, v, u, e, tick) {
  const mine = raceIn(w, e), theirs = u.race ?? null; if (apartKinds(mine, theirs)) return -9;
  const m = mindOf(w, e), n = w.get(e, 'Needs'), days = Math.max(0, tick - (w.get(e, 'Brain').hum?.solo?.at ?? tick)) / TPD, war = tie(root, v, u);
  let s = -0.36 + 0.85 * m.social - 0.4 * (m.bold - 0.5) + 0.3 * (m.nervous - 0.5) + 0.3 * own(e, 1) + Math.min(0.3, days * 0.06);   // el sociable extraña, el valiente se arregla; estar solo pesa cada día más
  if (n?.hunger < 0.4) s += 0.2;
  s += mine === theirs ? 0.18 : -0.1 * Math.max(0, share(e)) + 0.12 * (m.curious - 0.5);
  s += 0.7 * viewOf(w, e, theirs, id(u), tick).k + (war === 'war' ? -0.1 - 0.25 * spite(w, e) : war === 'ally' ? 0.15 : 0) + 0.12 * custom(u, 'host');
  for (const q of lifeOf(w, e)) if (q.k === 'exiled' && q.tie === 'yo' && q.town === id(u)) s -= 0.8 * heavy(w, e, q, tick);   // de ahí lo echaron
  let pal = 0; for (const o of folkOf(w, u)) { const k = opinion(w, e, o); if (Math.abs(k) > Math.abs(pal)) pal = k; }
  return s + 0.45 * pal - 0.2 * Math.min(1, dist(w, e, u) / FAR);
}

// ---- lo que piensan los del pueblo ---- Contesta cada adulto que lo ve llegar, y el que manda, que pesa por dos. Devuelve { ok, who: el que más pesó para ese lado, why }.
function voice(w, root, v, u, e, o, tick, food) {
  const m = mindOf(w, o), race = raceIn(w, e), war = tie(root, v, u), k = opinion(w, o, e), see = viewOf(w, o, race, v ? id(v) : -1, tick).k, S = [];
  const add = (d, why) => { S.push([d, why]); return d; };
  let s = 0.07 + 0.7 * (m.social - 0.4) - 0.3 * (m.nervous - 0.5) + 0.45 * own(o * 31 + e, 2) + (w.get(o, 'Person')?.temper === 'generoso' ? 0.15 : 0);
  s += add(0.8 * k, k > 0 ? 'lo conoce' : 'no lo quiere cerca') + add(0.7 * see, see > 0 ? 'los suyos fueron buenos' : 'los suyos le hicieron daño') + add(0.25 * custom(u, 'host'), custom(u, 'host') > 0 ? 'ahí se recibe bien al que llega' : 'desconfían del que llega');
  if (war === 'war') s += add(-0.08 - 0.3 * spite(w, o), 'están en guerra'); else if (war === 'ally') s += add(0.15, 'son aliados');
  s += (raceIn(w, o) === race) ? 0.12 : add(-0.12 * Math.max(0, share(o)), 'no es como ellos');
  if (food < 2) s += add(-0.1, 'no les alcanza la comida');
  if (w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.5) s += add(0.15 * m.social * 2, 'llegó lastimado');
  const why = S.filter(q => q[0] * s > 0 && Math.abs(q[0]) > 0.06).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0]?.[1] ?? (s > 0 ? 'hay lugar para uno más' : 'no se fían de un desconocido');
  return { s, why };
}
export function hears(w, root, v, u, e, tick) {
  const all = folkOf(w, u).filter(o => o !== e && grown(w, o)); if (!all.length) return { ok: true, who: null, why: '' };
  const p = at(w, e), near = all.filter(o => o === (u.leader ?? u.head) || (!w.get(o, 'Brain').asleep && Math.hypot(at(w, o).x - p.x, at(w, o).y - p.y) < SEES)), L = near.length ? near : all;
  const st = u.storage != null && w.get(u.storage, 'Inventory'), food = st ? foodIn(st) / all.length : 0; let sum = 0, best = null;
  const said = L.map(o => { const q = voice(w, root, v, u, e, o, tick, food), k = o === (u.leader ?? u.head) ? 2 : 1; sum += Math.max(-0.6, Math.min(0.6, q.s)) * k; return { o, ...q, k }; });
  for (const q of said) if (q.s * sum > 0 && (!best || Math.abs(q.s) * q.k > Math.abs(best.s) * best.k)) best = q;
  for (const q of said) bond(w, q.o, e, q.s > 0 ? 0.05 : -0.03, false);
  return { ok: sum > 0, who: best?.o ?? null, why: best?.why ?? '' };
}

// Llegó y pregunta (ai/jobs/trade-jobs.js). Devuelve si lo reciben; lo que pasó queda en la historia de los dos pueblos y en lo que él siente.
export function asks(w, root, v, u, e, tick) {
  const R = hears(w, root, v, u, e, tick), b = w.get(e, 'Brain'), H = (b.hum ??= { y: {} }), who = R.who != null ? nameOf(w, R.who) : null;
  if (R.ok) { feel(w, e, 'alegria', `lo recibieron en ${factionOf(u).name}`.replace('lo rec', fem(w, e) ? 'la rec' : 'lo rec'), tick, 500); H.solo = undefined; if (R.who != null) bond(w, e, R.who, 0.12, false); return true; }
  (((H.solo ??= { at: tick }).no ??= {}))[id(u)] = tick; H.solo.next = tick + TPD * 0.4;
  feel(w, e, 'tristeza', `en ${factionOf(u).name} le dijeron que no`, tick, 500); if (R.who != null) bond(w, e, R.who, -0.12, false);
  const text = `${factionOf(u).name} no quiso recibir a ${nameOf(w, e)}${who ? `: ${who} dijo que no, porque ${R.why}` : ''}`; for (const t of new Set([v, u])) if (t) log(t, tick, text);
  return false;
}
// El que volvió y su pueblo ya no está (main.js, resettle): ¿se queda con los que tiene al lado? Lo decide él, y también ellos.
export const joins = (w, root, u, e, tick) => wish(w, root, null, u, e, tick) > 0 && asks(w, root, null, u, e, tick);

// ---- cada tanto ----
export function aloneSystem(w, grid, root, tick) {
  if (tick % 100 !== 60) return;
  const by = {}; for (const e of w.query('Person', 'Health', 'Home', 'Brain')) if (!w.has(e, 'Carcass')) (by[w.get(e, 'Home').village ?? 0] ??= []).push(e);
  const towns = allVillages(root); if (towns.length < 2) return;
  for (const v of towns) {
    const L = by[id(v)]; if (!v.center || L?.length !== 1 || v.move || v.trek) { if (L) for (const e of L) { const H = w.get(e, 'Brain').hum; if (H?.solo && !w.get(e, 'Brain').trade) H.solo = undefined; } continue; }
    const e = L[0], b = w.get(e, 'Brain'), H = (b.hum ??= { y: {} }), S = (H.solo ??= { at: tick, next: tick + Math.round(TPD * (0.6 + 0.8 * hash(e, 5, 733))) });   // lo piensa un rato largo: quien juega puede estar por traerle compañía
    if (tick < S.next || b.asleep || b.trade || b.envoy || b.exit || b.canoe != null || b.trip || b.over || b.mad || b.zv || b.mutant || w.has(e, 'Sick') || !grown(w, e)) continue;
    S.next = tick + Math.round(TPD * 0.5);
    const T = towns.filter(u => u !== v && u.center && by[id(u)]?.length && !u.evac && !u.move && !!u.ice === !!v.ice && u.storage != null && w.has(u.storage, 'Position') && v.storage != null && w.has(v.storage, 'Position') && dist(w, e, u) < FAR && !(tick - (S.no?.[id(u)] ?? -1e9) < AGAIN))
      .map(u => ({ u, s: wish(w, root, v, u, e, tick) })).filter(q => q.s > 0).sort((a, b) => b.s - a.s), budget = { n: 3 };
    const to = T.find(q => waysTo(w, grid, v, q.u, tick, budget)?.land != null)?.u;
    if (!to) { S.stay = 1; continue; }
    S.stay = undefined; b.plan = null; b.task = null; b.leave = null; b.nextThink = tick;
    b.trade = { move: fem(w, e) ? 'Se quedó sola' : 'Se quedó solo', ask: 1, direct: true, from: id(v), to: id(to), phase: 'load', bag: {}, got: {}, food: {}, at: tick, sea: null };
  }
}

// Para la ficha.
export function aloneText(w, e, root) {
  const b = w.get(e, 'Brain'), S = b?.hum?.solo, T = b?.trade; if (!S) return '';
  const f = fem(w, e), no = Object.entries(S.no ?? {}).sort((a, b) => b[1] - a[1])[0], u = no && allVillages(root).find(t => id(t) === +no[0]), said = u ? ` En ${factionOf(u).name} le dijeron que no.` : '';
  if (T?.ask) { const t = allVillages(root).find(q => id(q) === T.to); return t && !/back/.test(T.phase) ? `Se quedó ${f ? 'sola' : 'solo'} y va a pedir lugar en ${factionOf(t).name}.` : said.trim(); }
  return S.stay ? `Se quedó ${f ? 'sola' : 'solo'} y prefiere vivir por su cuenta.${said}` : `Se quedó ${f ? 'sola' : 'solo'}: piensa si busca compañía.${said}`;
}
