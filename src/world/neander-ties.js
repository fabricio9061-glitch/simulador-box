// El trato entre los neandertales y la gente: visitas, amistad, parejas e hijos mezclados. Lo pidió el dueño (1 ene): «Neandertales que tratan con aldeanos».
// Cómo fue de verdad, y qué sale de ahí:
// · Vivieron cerca y se conocieron. En la cueva de Tinshemet (Israel, hace unos 110 mil años) los dos tallaban la piedra igual, cazaban lo mismo y enterraban a los suyos
//   de la misma manera: se copiaban unos a otros (eurekalert.org/news-releases/1076279). Por eso acá, en las visitas, cada uno le muestra al otro cómo hace algo.
// · Tuvieron hijos, y casi toda la gente de hoy lleva algo de ellos. Acá la cuenta es la de cada familia (Person.nea, de 0 a 1: el promedio de los padres).
// Nadie está obligado: va el que quiere, lo recibe el que quiere, y el que se enamora piensa si deja lo suyo. Cuánto pesa cada cosa lo decidimos nosotros.
// · Brain.tie = { from, to, phase, gift, food, got, left }: la visita, paso a paso (ai/jobs/neander-ties-jobs.js). Brain.tieHost = { e, until }: a quién está atendiendo.
// · Brain.hum.tie = { at: última visita, n: cuántas, no: { pueblo: cuándo no lo recibieron }, love, loveNo }. Lo comercial (caravanas) sigue en world/trade.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { DRY_MEATS, RAW_MEATS } from '../data/meats.js';
import { allVillages, factionOf } from './kingdoms.js';
import { believes } from './tidings.js?v=901';
import { fancies } from './own-call.js?v=901';
import { childrenOf, moveIn, nameOf, related } from './family.js';
import { viewOf } from './life.js?v=901';
import { feel } from './feelings.js';
import { FRIEND, friendsOf, opinion } from './social.js';
import { log, settled, storeOf, waysTo } from './trade.js?v=901';

const id = v => v.id ?? 0, at = (w, e) => w.get(e, 'Position'), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const REACH = 60, PACE = 0.045;                                     // hasta dónde va a visitar a alguien, en casillas, y cuánto camina en un paso de tiempo
export const neanderPart = (w, e) => { const P = w.get(e, 'Person') ?? w.get(e, 'Carcass')?.who; return P?.nea ?? (P?.race === 'neander' ? 1 : 0); };
export const ties = (a, b) => (a.race === 'neander' && !b.race) || (b.race === 'neander' && !a.race);
const folkOf = (w, v) => [...w.query('Person', 'Health', 'Home', 'Brain')].filter(e => (w.get(e, 'Home').village ?? 0) === id(v) && !w.has(e, 'Carcass'));
const adult = (w, e) => lifeStage(w, e) === 'adult', grown = (w, e) => lifeStage(w, e) !== 'young', fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
// Los que ya se eligieron y esperan verse no buscan a otro mientras tanto (world/family.js).
export const promised = (w, e, tick) => { const M = w.get(e, 'Brain')?.hum?.tie; return M?.love != null && tick - M.loveAt < 3 * TPD; };
export const memo = (w, e) => ((w.get(e, 'Brain').hum ??= { y: {} }).tie ??= { at: -1e9, n: 0 });

// ---- quién va ----
const busy = b => b.asleep || b.inDen || b.trade || b.envoy || b.tie || b.tieHost || b.host || b.guest || b.exit || b.march || b.captive || b.mad || b.zv || b.mutant || b.turn || b.carry || b.canoe != null || b.trip || b.over;
const well = (w, e) => { const h = w.get(e, 'Health'), n = w.get(e, 'Needs'); return h.hp > h.max * 0.7 && n.hunger > 0.45 && (n.thirst ?? 1) > 0.4 && n.energy > 0.5 && (n.sleep ?? 1) > 0.45 && !w.has(e, 'Sick') && !w.has(e, 'Pregnancy') && !w.has(e, 'Grief') && !w.get(e, 'Mood')?.break; };
const palIn = (w, e, L) => { let best = null, k = 0.15; for (const o of L) { const q = opinion(w, e, o); if (q > k) { k = q; best = o; } } return [best, best == null ? 0 : k]; };
// Las ganas de ir a verlos: el curioso y el que se da con la gente van; el nervioso, no. Más, si ya tiene a alguien allá. Cada día amanece distinto.
export function visitWish(w, e, u, folk, tick) {
  const m = mindOf(w, e), M = w.get(e, 'Brain').hum?.tie, day = Math.floor(tick / TPD), [, k] = palIn(w, e, folk);
  return 0.08 + 0.36 * m.curious + 0.32 * m.social - 0.3 * (m.nervous - 0.4) + 0.55 * k + 0.5 * viewOf(w, e, u.race ?? null, id(u), tick).k + 0.24 * (hash(e, day, 311) - 0.5) - (tick - (M?.no?.[id(u)] ?? -1e9) < 3 * TPD ? 0.3 : 0);
}
const ENOUGH = 0.5;
// ¿Lo atiende este? Le pesa cómo es, si ya lo conoce y lo que vivió con los de allá.
export function hostWish(w, o, e, tick) {
  const m = mindOf(w, o), h = w.get(e, 'Home')?.village ?? 0;
  return 0.12 + 0.34 * m.social + 0.24 * m.curious - 0.3 * (m.nervous - 0.4) + 0.7 * opinion(w, o, e) + 0.6 * viewOf(w, o, w.get(e, 'Person').race ?? null, h, tick).k;
}

// Qué le lleva: algo de verdad de lo que guardan, nunca lo último. Cada uno da lo que el otro no suele tener.
const OURS = ['bread', 'pot', 'wool', 'cord', 'honey', 'basket', 'wheat', 'apple', 'orange', 'berries'], THEIRS = ['hide', ...DRY_MEATS, 'feather', 'fat', 'bones', ...RAW_MEATS];
export function present(w, v, e, tick, people) {
  const st = storeOf(w, v), L = v.race === 'neander' ? THEIRS : OURS, can = k => countOf(st, k) > (L === OURS && !['pot', 'wool', 'cord', 'basket'].includes(k) ? people * 2 : DRY_MEATS.includes(k) || RAW_MEATS.includes(k) ? people : 2);
  const A = L.filter(can); if (!A.length) return null; const k = A[Math.floor(hash(e, Math.floor(tick / TPD), 97) * Math.min(3, A.length))]; return { [k]: Math.min(2, countOf(st, k) - 1) };
}

// Hasta dónde se conocen: un grupo neandertal y un pueblo de gente, cerca, a pie y sin guerra.
const near = (w, v, u) => ties(v, u) && !v.evac && !u.evac && !v.move && !u.move && !v.trek && !u.trek && !!v.ice === !!u.ice && settled(w, v) && settled(w, u) && w.has(v.storage, 'Position') && w.has(u.storage, 'Position') && Math.hypot(v.center[0] - u.center[0], v.center[1] - u.center[1]) < REACH;
export function tiesSystem(w, grid, root, tick) {
  if (tick % 100 !== 40) return; const towns = allVillages(root); if (!towns.some(v => v.race === 'neander')) return;
  const part = (tick % TPD) / TPD;
  for (const e of w.query('Person', 'Home')) { const P = w.get(e, 'Person'); if (!P.newMix) continue; delete P.newMix; const v = towns.find(t => id(t) === (w.get(e, 'Home').village ?? 0)), f = w.get(e, 'Family'); if (v) { const text = `Nació ${nameOf(w, e)}, con sangre de los dos: ${nameOf(w, f.mother)}${f.father != null ? ` y ${nameOf(w, f.father)}` : ''} son de gente distinta`; log(v, tick, text, !v.mixBorn); v.mixBorn = 1; } }
  if (part > 0.27 && part < 0.48) for (const v of towns) {
    const L = folkOf(w, v), out = L.filter(e => w.get(e, 'Brain').tie).length; if (out >= Math.max(1, Math.floor(L.length / 6)) || L.length - out < 2) continue;   // no se vacía el pueblo
    for (const u of towns) {
      if (u === v || !near(w, v, u)) continue; const U = folkOf(w, u); if (!U.some(o => grown(w, o))) continue;
      let who = null, bs = ENOUGH; for (const e of L) { const b = w.get(e, 'Brain'); if (!grown(w, e) || busy(b) || b.inside || w.has(e, 'Soldier') || !well(w, e) || tick - (b.hum?.tie?.at ?? -1e9) < TPD * (friendsOf(w, e).some(o => U.includes(o)) ? 0.8 : 1.6) || believes(w, e, root, v, u, tick) === 'war') continue; const s = visitWish(w, e, u, U, tick); if (s > bs) { bs = s; who = e; } }
      if (who == null) continue; const W = waysTo(w, grid, v, u, tick, { n: 1 }); if (W?.land == null || W.land > REACH * 1.6) continue;
      const b = w.get(who, 'Brain'); b.plan = null; b.task = null; b.leave = null; b.nextThink = tick; b.tie = { from: id(v), to: id(u), phase: 'load', gift: {}, food: {}, got: {}, left: tick, len: W.land }; break;
    }
  }
}

// ---- lo que queda de una visita ----
export const SHOWN = { neander: ['a sacar lascas de una piedra', 'a ablandar un cuero', 'a leer las huellas'], human: ['a trenzar una cuerda', 'a modelar el barro', 'a guardar semillas'] };
// Cuánto se acercan: si se parecen en el carácter, más.
export function warmth(w, a, b) { const A = mindOf(w, a), B = mindOf(w, b), alike = 1 - (Math.abs(A.social - B.social) + Math.abs(A.curious - B.curious) + Math.abs(A.bold - B.bold)) / 1.5; return 0.1 + 0.14 * alike; }
const kin = (w, a, b) => related(w, a, b);
const free = (w, e) => adult(w, e) && w.get(e, 'Family')?.partner == null && !w.has(e, 'Grief') && w.get(e, 'Home') != null;
// Cuánto lo ata su lugar: los hijos, los amigos, si guía a los suyos y cómo es.
function roots(w, e, v) {
  const m = mindOf(w, e), kids = childrenOf(w, e).filter(c => !grown(w, c)).length, pals = friendsOf(w, e).filter(o => (w.get(o, 'Home')?.village ?? 0) === id(v)).length;
  return 0.25 + Math.min(0.6, kids * 0.3) + Math.min(0.35, pals * 0.07) + (v.leader === e || v.head === e ? 0.5 : 0) + 0.3 * (m.nervous - 0.4) - 0.3 * (m.bold - 0.4) - 0.25 * (m.curious - 0.4);
}
// Se quieren los dos y los dos están solos: el que tiene menos que dejar se pregunta si se muda con el otro. Si ninguno quiere dejar lo suyo, siguen siendo amigos.
export function inLove(w, e, o) { return fem(w, e) !== fem(w, o) && free(w, e) && free(w, o) && !kin(w, e, o) && opinion(w, e, o) >= FRIEND && opinion(w, o, e) >= FRIEND && fancies(w, e, o) && fancies(w, o, e); }
export function courting(w, v, u, e, o, tick) {
  if (!inLove(w, e, o) || [e, o].some(x => w.get(x, 'Brain').envoy || w.get(x, 'Brain').trade)) return null; const M = memo(w, e), N = memo(w, o); if (tick - (M.loveNo ?? -1e9) < 2 * TPD || tick - (N.loveNo ?? -1e9) < 2 * TPD) return null;
  const a = roots(w, e, v), b = roots(w, o, u), goes = a <= b ? e : o;
  if (Math.min(a, b) > 0.75) { M.loveNo = N.loveNo = tick; feel(w, e, 'tristeza', `quiere a ${nameOf(w, o)}, pero ninguno de los dos deja su lugar`, tick, 500); return null; }
  return { goes, stays: goes === e ? o : e };
}
// El que se va: el viaje es el de siempre (Brain.trade con move) y al llegar pregunta si lo reciben (world/alone.js).
export function elope(w, e, love, from, to, tick, there) {
  const b = w.get(e, 'Brain'), M = memo(w, e); M.loveNo = tick; M.at = tick; for (const [x, y] of [[e, love], [love, e]]) Object.assign(memo(w, x), { love: y, loveAt: tick }); b.tie = null; b.plan = null; b.task = null; b.leave = null; b.nextThink = tick;
  b.trade = { move: `Se enamoró de ${nameOf(w, love)}`, love, ask: 1, direct: true, from: id(from), to: id(to), phase: there ? 'visit' : 'load', bag: {}, got: {}, food: {}, at: tick, left: tick, sea: null };
}
// Llegó y lo recibieron (world/refuge.js): si los dos siguen solos, arman su vida juntos.
export function wed(w, u, e, o, tick) {
  for (const x of [e, o]) if (w.has(x, 'Brain')) { const M = memo(w, x); if (M.love === e || M.love === o) M.love = undefined; }
  if (!w.has(o, 'Health') || w.has(o, 'Carcass') || (w.get(o, 'Home')?.village ?? 0) !== id(u) || !free(w, e) || !free(w, o)) return;
  w.get(e, 'Family').partner = o; w.get(o, 'Family').partner = e; moveIn(w, e, w.get(o, 'Home')?.hut);
  for (const [a, b] of [[e, o], [o, e]]) feel(w, a, 'alegria', `ahora vive con ${nameOf(w, b)}`, tick, 700); log(u, tick, `${nameOf(w, e)} y ${nameOf(w, o)} se quieren: desde hoy viven juntos en ${factionOf(u).name}`, !u.mixPair); u.mixPair = 1;
}

// ---- los hijos ---- (systems/reproduction.js) Lo del padre se guarda al quedar embarazada, porque puede morir antes.
// Más de la mitad neandertal nace neandertal; menos, persona; y justo la mitad sale a la madre. null: no tiene nada que ver con ellos.
export function mixOf(w, mom, preg) {
  const P = w.get(mom, 'Person'); if (!P || (P.race && P.race !== 'neander')) return null; const a = neanderPart(w, mom), b = preg.nea ?? a; if (!a && !b) return null;
  const nea = Math.round((a + b) * 500) / 1000; return { nea, race: nea > 0.5 || (nea === 0.5 && P.race === 'neander') ? 'neander' : '', mixed: a !== b };
}
export const keepMix = (w, kid, mix) => { const P = w.get(kid, 'Person'); if (mix.nea > 0 && mix.nea < 1) P.nea = mix.nea; if (mix.mixed && mix.nea >= 0.25 && mix.nea <= 0.75) P.newMix = 1; };

// ---- en palabras ----
export const mixWord = (w, e) => { const n = w.get(e, 'Person')?.nea; return n >= 0.4 && n <= 0.6 ? 'mitad neandertal' : ''; };
export function mixText(w, e) {
  const n = w.get(e, 'Person')?.nea, f = fem(w, e); if (!(n > 0 && n < 1)) return '';
  return n >= 0.45 && n <= 0.55 ? `Es hij${f ? 'a' : 'o'} de los dos: mitad persona, mitad neandertal.` : n > 0.55 ? 'Es neandertal, y también lleva sangre de la gente.' : n >= 0.2 ? 'Uno de sus abuelos era neandertal.' : 'Lleva algo de sangre neandertal, de muy atrás.';
}
export function tieText(w, e, root) {
  const b = w.get(e, 'Brain'), T = b?.trade?.love != null ? b.trade : null, u = T && allVillages(root).find(t => id(t) === T.to); if (!u) return mixText(w, e);
  return [mixText(w, e), /back/.test(T.phase) ? '' : `Quiere a ${nameOf(w, T.love)} y va a ${factionOf(u).name}, a ver si ${fem(w, e) ? 'la' : 'lo'} dejan quedarse.`].filter(Boolean).join(' ');
}
