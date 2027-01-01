// La gente y el dragón (world/dragon.js). Lo pidió el dueño (1 ene): que todo lo mitológico cause algo, y cada cosa lo suyo. El unicornio maravilla; el dragón aterra.
// · En las crónicas medievales un dragón en el cielo era un presagio: después venían hambre, peste o guerra (english-heritage.org.uk, «Dragons and their origins»).
// · En Silene (san Jorge) y en Cracovia (Wawel) el pueblo le dejaba ovejas para que no bajara. Y siempre hubo alguno que fue a plantársele para que lo cuenten.
// Nadie se entera por arte de magia: lo ve con sus ojos o se lo cuentan, y solo sabe dónde vive el que lo vio ahí, el que lo vio volver o al que se lo dijeron.
// brain.dragon: { st, at, x, y, n, o, den, believe, from, left, take, dareAt, balked, stood, giftAt, gave, jeers }
//   st: 'home' (corre a encerrarse) · 'freeze' (se queda duro) · 'awe' (no puede sacarle los ojos) · 'dare' (le planta cara) · 'told' (se lo contaron)
//   left: 'scar' (quedó asustado), 'small' (se siente chico: nos tenemos que cuidar entre todos), 'glory' (quiere plantársele) · take: 'omen' (mal presagio), 'wrath' (su dios está enojado)
// Las tareas: ai/jobs/dragon-folk-jobs.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf, sightOf, fovOf, heading, remember } from '../ai/mind.js';
import { SPECIES } from '../data/species.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { cover, inView, tallC, tallOf } from './view.js';
import { onesOf } from './kinds.js';
import { feel } from './feelings.js';
import { opinion } from './social.js';
import { nameOf } from './family.js';
import { creed, nudge, godById } from './faith.js?v=873';
import { flaming } from './dragon.js?v=873';
import { pick, marked, laughedAt, legendOf } from './wonder.js?v=873';

const AGAIN = 0.2 * TPD, TALK = 8 * TPD;
export const GIFT = 4, SPARE = 10, GIFT_KEEPS = 1.5 * TPD;                 // cuánta carne le dejan, cuánta tiene que sobrar en el almacén, y cuánto dura en el pasto
const at = (w, e) => w.get(e, 'Position'), gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), F = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; }, news = (grid, t) => (grid.uniNews ??= []).push(t);
export const dragons = grid => onesOf(grid, 'dragon').filter(c => c.k === 'dragon' && !c.gone);
export const atHome = c => c.s === 'sleep' || c.s === 'lie' || c.s === 'eat' || c.s === 'took' || c.s === 'gift';
const denAt = (grid, c) => [c.home % grid.w + 0.5, ((c.home / grid.w) | 0) + 0.8];
const sees = (w, e, c, d, tick) => {
  const p = at(w, e), r = sightOf(w, e) * ((c.z ?? 0) > 1.5 ? 1.25 : 1); if (d > r) return false; let a = Math.abs(Math.atan2(c.y - p.y, c.x - p.x) - heading(w, e)) % 6.2832; if (a > 3.1416) a = 6.2832 - a;   // volando se lo ve de más lejos
  const loud = d < 14 && tick - (c.roarAt ?? -99) < 40 || (c.z ?? 0) > 0.6 && d < 8;   // el rugido y el aletazo hacen dar vuelta la cabeza
  return (d < 2.5 || loud || a <= fovOf(SPECIES[w.get(e, 'Species').id], w.get(e, 'Brain').job)) && inView(cover(p.x, p.y, c.x, c.y, tallOf(w, e, true), tallC(c)), d, r);
};
const BUSY = new Set(['DareDragon', 'GiftDragon']);

// ---- verlo ---- (cada diez pasos, desde critters.js)
export function dragonSights(w, grid, tick) {
  const L = dragons(grid).filter(c => !c.aloft); if (!L.length) return;
  for (const e of w.query('Person', 'Brain', 'Position')) {
    const b = w.get(e, 'Brain'); if (b.asleep || b.mad?.z || b.inside || !w.has(e, 'Health') || w.has(e, 'Carcass') || w.get(e, 'Mover')?.aloft) continue;
    const p = at(w, e); for (const c of L) { const d = gap(p, c); if (d < 15 && sees(w, e, c, d, tick)) { met(w, grid, e, c, d, tick); break; } }
  }
}
function met(w, grid, e, c, d, tick) {
  const b = w.get(e, 'Brain'), K = b.dragon, den = atHome(c) || c.s === 'home' || c.s === 'haul' ? denAt(grid, c) : K?.den;   // lo vio en la guarida, o volviendo a ella
  if (K?.n && (tick - K.at < AGAIN || BUSY.has(b.job?.type))) { K.x = c.x; K.y = c.y; K.den = den; K.o = c.e; return; }
  const m = mindOf(w, e), kid = lifeStage(w, e) === 'young', n = (K?.n ?? 0) + 1, h = k => 0.3 * hash(e, n, 6400 + k), wild = flaming(c, tick) || (c.s === 'dive' || c.s === 'grip' || c.s === 'raid') && d < 8 ? 1 : 0, still = c.s === 'sleep' ? 0.2 : 0;
  const S = { home: 0.12 + 0.6 * m.nervous - 0.25 * m.bold + (kid ? 0.3 : 0) + 0.3 * wild - still + h(1), freeze: 0.2 + 0.45 * m.nervous - 0.06 * (n - 1) + h(2), awe: 0.08 + 0.5 * m.curious + still - 0.4 * wild + h(3), dare: -0.05 + 0.75 * m.bold - 0.4 * m.nervous - (kid ? 1 : 0) + h(4) };
  if (K?.n && S[K.st] != null) S[K.st] += 0.2;
  const st = pick(S), N = b.dragon = { ...K, st, at: tick, x: c.x, y: c.y, o: c.e, den, n, believe: true, done: n > 3 ? 1 : 0 };
  if (!w.get(e, 'Pregnancy')) b.nextThink = Math.min(b.nextThink ?? tick, tick + 3 + (e % 6)); if (den) remember(b, 'danger', den[0], den[1], tick, st === 'dare' ? 0.3 : 0.6, 'dragon');
  if (!N.felt) first(w, grid, e, N, m, tick); else feel(w, e, 'miedo', 'volvió a ver al dragón', tick, 250);
  tally(grid, `dragonVe_${st}`); if (K?.from != null && K.believe === false) feel(w, e, 'miedo', `${nameOf(w, K.from)} decía la verdad: hay un dragón`, tick, 400);
  if (tick >= (grid.dragonToldAt ?? 0)) { grid.dragonToldAt = tick + TPD; news(grid, `${nameOf(w, e)} ${{ home: 'vio un dragón y corrió a encerrarse', freeze: 'vio un dragón y se quedó sin poder moverse', awe: 'vio un dragón y no pudo sacarle los ojos de encima', dare: 'vio un dragón y le plantó cara' }[st]}`); }
}
function first(w, grid, e, K, m, tick) {
  K.felt = 1; const c = creed(w, e), h = k => 0.25 * hash(e, k, 6411), M = w.get(e, 'Mood'), kid = lifeStage(w, e) === 'young'; if (M) M.stress = Math.min(0.95, M.stress + { home: 0.2, freeze: 0.22, awe: 0.06, dare: 0.05 }[K.st]);
  feel(w, e, K.st === 'awe' ? 'curioso' : K.st === 'dare' ? 'enojo' : 'miedo', 'vio un dragón', tick, TPD / 5);
  K.left = pick({ scar: (K.st === 'home' || K.st === 'freeze' ? 0.3 : -0.1) + 0.4 * m.nervous + h(1), small: 0.2 + 0.45 * m.social + h(2), glory: (kid || K.st === 'home' || K.st === 'freeze' ? -0.4 : 0.15) + 0.6 * m.bold + h(3), none: 0.4 + h(4) });
  K.take = pick({ wrath: c.k ? 0.1 + 0.55 * c.c + 0.25 * m.nervous + h(5) : -1, omen: 0.15 + 0.4 * m.nervous + 0.1 * m.social + h(6), none: 0.3 + 0.2 * m.bold + h(7) });
  if (K.take === 'wrath') { nudge(w, e, c.k, 0.1); tally(grid, 'dragonCastigo'); }
  marked(w, e, 'dragon', K.left === 'none' ? (K.take === 'none' ? 'awe' : K.take) : K.left, tick, { scar: { nervous: 0.04 }, small: { social: 0.03 }, glory: { bold: 0.03 } }[K.left], 'vio un dragón', 0.75);
  if (K.left === 'glory') K.dareAt = tick + TPD * (0.2 + 0.8 * hash(e, 8, 6412)); K.giftAt = tick + TPD * (0.15 + 0.5 * hash(e, 9, 6413)); tally(grid, `dragonDeja_${K.left}`);
}
// Corre a su casa y cierra la puerta (world/shelter.js).
export const dragonHide = (b, tick) => { const K = b.dragon; return K?.st === 'home' && K.n && tick - K.at < 160 && !BUSY.has(b.job?.type) ? K : null; };

// ---- contarlo ---- A casi todos les entra el miedo: le creen más que al del unicornio, y aprenden por dónde no ir.
export function tellDragon(w, grid, e, o, tick) {
  const K = w.get(e, 'Brain').dragon, ob = w.get(o, 'Brain'), Q = ob.dragon; if (!K?.believe || tick - K.at > TALK && hash(e, Math.floor(tick / TPD), 6420) > 0.1) return null;
  const tip = K.den && !Q?.den, boast = K.stood && Q?.hero !== e && e !== o; if (Q?.believe && !boast || Q?.from === e && !boast && tick - Q.at < 2 * TPD) return null;
  const m = mindOf(w, o), yes = Q?.n > 0 || Q?.believe || 0.45 + 0.4 * opinion(w, o, e) + 0.3 * m.nervous + 0.15 * m.curious - 0.25 * m.bold + (lifeStage(w, o) === 'young' ? 0.3 : 0) + (hash(e, o, 6421) - 0.5) * 0.3 > 0.42;
  ob.dragon = { ...Q, st: Q?.n ? Q.st : 'told', at: Q?.n ? Q.at : tick, x: Q?.x ?? K.x, y: Q?.y ?? K.y, n: Q?.n ?? 0, from: Q?.from ?? e, believe: yes, den: Q?.den ?? (yes ? K.den : undefined), giftAt: Q?.giftAt ?? tick + TPD * (0.2 + 0.5 * hash(o, 9, 6413)), ...(boast && yes ? { hero: e } : {}) };
  if (!yes) laughedAt(w, e, o, K, tick); else { if (tip) remember(ob, 'danger', K.den[0], K.den[1], tick, 0.5, 'dragon'); if (boast) feel(w, o, 'curioso', `${nameOf(w, e)} se le plantó al dragón`, tick, 400); else feel(w, o, 'miedo', `${nameOf(w, e)} le contó que hay un dragón`, tick, 300); }
  tally(grid, yes ? 'dragonCreen' : 'dragonNoCreen'); return { t: 'dragon', k: yes, hero: !!(boast && yes) };
}
export const dragonLegend = (w, grid, root, tick) => { if (tick % 300 === 90) legendOf(w, grid, root, tick, { key: 'dragon', mark: 'dragonLegend', saw: K => K?.n > 0, yes: K => !!K?.believe, min: 3, share: 0.6, tally: 'dragonLeyenda', list: 'uniNews', text: n => `Lo vieron ${n}: en el pueblo ya se vive mirando al cielo por el dragón`, news: p => `En ${p} ya nadie sale sin mirar al cielo: el dragón es parte de su historia` }); };

// ---- las ganas ---- (ai/utility.js)
const meatOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null);
export const giftsOut = (grid, tick) => (grid.dragonGifts ?? []).filter(g => g.n > 0 && tick - g.at < GIFT_KEEPS);
export function dragonPeopleScores(ctx, e, o) {
  const { w, grid, tick, clock, village: v } = ctx, b = w.get(e, 'Brain'), K = b.dragon, cur = b.job?.type; if (!K) return; if (!K.felt && tick - K.at > TALK * 2) { b.dragon = null; return; }
  if (b.asleep || b.inside || b.brawl || o.FleeFire > 0 || o.Defend > 0 || o.Rescue > 0 || o.Flee > 0) return;
  if (cur === 'DareDragon') { o.DareDragon = 1.8; o.TakeCover = 0; return; } if (o.TakeCover > 0) return;
  if (cur === 'WatchDragon') { o.WatchDragon = 1.6; return; } if (cur === 'GiftDragon') { o.GiftDragon = 1.5; return; }
  if (K.n && !K.done && tick - K.at < 160) { o.WatchDragon = 1.55; return; }
  const n = w.get(e, 'Needs'), H = w.get(e, 'Health'); if (clock.isNight || !K.believe || lifeStage(w, e) !== 'adult' || w.has(e, 'Pregnancy') || n.hunger < 0.5 || (n.thirst ?? 1) < 0.45 || n.energy < 0.5 || H.hp < H.max * 0.75 || tick < (K.askAt ?? 0)) return;
  K.askAt = tick + 90; const m = mindOf(w, e);
  if (K.left === 'glory' && !K.stood && (K.balked ?? 0) < 2 && K.den && tick >= (K.dareAt ?? 0)) { o.DareDragon = 0.95; return; }
  // Le deja carne para que no baje: el asustado y el que piensa en los demás. Solo de lo que sobra
  if (K.den && tick >= (K.giftAt ?? 0) && K.left !== 'glory' && 0.35 * m.nervous + 0.45 * m.social + (K.left === 'scar' || K.left === 'small' ? 0.1 : 0) + (K.take === 'wrath' ? 0.12 : 0) + 0.2 * hash(e, Math.floor(tick / TPD), 6430) > 0.52 && !giftsOut(grid, tick).length && countOf(meatOf(w, v), 'meat') >= SPARE) o.GiftDragon = 0.9;
}

// ---- en palabras ----
const one = (w, o) => (o != null && w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'alguien');
export function dragonMindThought(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b?.dragon, j = b?.job; if (!K || !w.has(e, 'Person') || b.asleep) return '';
  if (j?.type === 'WatchDragon') return { home: '¡A casa! ¡Todos a casa!', freeze: 'Las piernas no me responden.', awe: 'Si me muevo me ve. Pero no puedo dejar de mirarlo.', dare: '¡Acá estoy! ¡Andate de acá!' }[K.st] ?? '';
  if (j?.type === 'DareDragon') return j.face ? (j.off ? '¿En qué estaba pensando? ¡Corré!' : 'No des un paso atrás. Ni uno.') : 'Hoy me va a ver la cara. Que después lo cuenten.'; if (j?.type === 'GiftDragon') return 'Que coma esto y nos deje en paz.';
  const t = tick - K.at; if (t > 4 * TPD && !K.n || hash(e, Math.floor(tick / 500), 6440) > (t < TPD / 2 ? 0.5 : t < 5 * TPD ? 0.18 : 0.05)) return '';
  if (!K.n) return K.believe ? (K.hero != null && hash(e, Math.floor(tick / 500), 6441) < 0.5 ? `${one(w, K.hero)} se le plantó al dragón. Yo no podría.` : `${one(w, K.from)} vio un dragón. Hoy no me alejo.`) : `¿Un dragón? ${one(w, K.from)} vio un pájaro grande.`;
  if (K.stood) return 'Lo miré a los ojos y no retrocedí.'; if (K.balked) return 'Me temblaron las piernas. No se lo voy a contar a nadie.'; if (K.gave && hash(e, Math.floor(tick / 500), 6442) < 0.4) return 'Mientras tenga la panza llena, no baja.';
  return { scar: 'Cada sombra que pasa me hace mirar para arriba.', small: 'Contra eso, solos no somos nada. Juntos, no sé.', glory: 'Algún día voy a ir hasta donde duerme.' }[K.left] ?? (K.take === 'wrath' ? 'Algo hicimos mal. Por eso nos lo mandaron.' : K.take === 'omen' ? 'Atrás de un dragón siempre viene algo peor.' : 'Era más grande que una casa. Y volaba.');
}
export function dragonMindText(w, e, tick) {
  const K = w.get(e, 'Brain')?.dragon; if (!K || !w.has(e, 'Person')) return ''; const c = creed(w, e), g = F(w, e), L = [], god = c.k != null && c.k !== 'you' ? godById(c.k)?.name : null;
  if (K.n) L.push(`Vio al dragón ${K.n > 1 ? `${K.n} veces` : 'una vez'}${K.take === 'wrath' ? `, y cree que ${god ? `${god} está enojado con ellos` : 'es un castigo del cielo'}` : K.take === 'omen' ? ', y cree que es un mal presagio' : ''}.`);
  else if (K.believe || tick - K.at < TALK) L.push(`${one(w, K.from)} le contó del dragón y ${K.believe ? 'le cree' : 'no le cree'}.`);
  if (K.den) L.push('Sabe dónde tiene la guarida.'); if (K.stood) L.push(`Se le plantó adelante y no retrocedió.`); else if (K.balked) L.push('Fue a plantársele y salió corriendo.'); else if (K.left === 'glory') L.push(`Está ${g ? 'decidida' : 'decidido'} a plantársele.`);
  if (K.gave) L.push(`Le dejó carne ${K.gave > 1 ? `${K.gave} veces` : 'una vez'} para que no baje.`); return L.join(' ');
}
