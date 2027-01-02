// La gente y las hadas (world/fairies.js). Nadie se entera por arte de magia: la ve, le pasa algo o se lo cuentan.
// brain.fairy: { st, at, x, y, n, believe, from, knot, giftAt, ring }
//   st: 'awe' (se queda mirando) · 'fear' (se persigna y se va) · 'healed' (un hada lo curó) · 'told' (se lo contaron; believe: si lo creyó) · 'knot' (amaneció con el pelo enredado)
//   n: cuántas veces las vio · ring: las vio bailar · giftAt: desde cuándo piensa en dejarles algo
// El que cree puede dejarles leche, pan o miel (GiftFairy), como hacían antes en las casas de campo; y el que las ve bailar puede meterse en la ronda (RingDance).
// Lo que les queda (v872), y que no es lo del unicornio. Sale de los cuentos de hadas ingleses y galeses: el que oyó su música se queda con ganas de volver, el que
// cuenta el secreto pierde la suerte, y al árbol de las hadas no se le mete el hacha (en.wikipedia.org/wiki/Fairy; Sikes, «British Goblins»).
//   left: 'long' (las extraña: vuelve al lugar al caer la tarde, LongFairy) · 'secret' (no se lo cuenta a nadie) · 'play' (se vuelve más curioso) · 'wary' (les teme)
// Lo decide cada uno según cómo es. Las tareas: ai/jobs/fairy-jobs.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf, sightOf, fovOf, heading } from '../ai/mind.js';
import { SPECIES } from '../data/species.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { cover, inView, tallC, tallOf } from './view.js';
import { feel } from './feelings.js';
import { opinion } from './social.js';
import { pick, marked, laughedAt, legendOf } from './wonder.js?v=922';
import { nameOf } from './family.js';
import { fairies, favorOf, veiled, openRing, dancersAt, lentBy, tell, GIFT_KEEPS } from './fairies.js?v=922';

const AGAIN = 0.2 * TPD, LAST = 8 * TPD;
export const OFFER = ['milk', 'honey', 'bread', 'berries'];                // lo que se les dejaba, de lo que más les gusta a lo que menos
const at = (w, e) => w.get(e, 'Position'), gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
export const saw = K => !!K && (K.st === 'awe' || K.st === 'fear');
const sees = (w, e, c, d) => {
  const p = at(w, e), r = sightOf(w, e); if (d > r) return false; let a = Math.abs(Math.atan2(c.y - p.y, c.x - p.x) - heading(w, e)) % 6.2832; if (a > 3.1416) a = 6.2832 - a;
  return (d < 1.3 || a <= fovOf(SPECIES[w.get(e, 'Species').id], w.get(e, 'Brain').job)) && inView(cover(p.x, p.y, c.x, c.y, tallOf(w, e, true), tallC(c)), d, r);
};
export function fairySights(w, grid, tick, env) {
  const L = fairies(grid).filter(c => !c.aloft && !veiled(c, tick) && c.s !== 'sleep' && c.s !== 'sit'), any = L.length;
  for (const e of w.query('Person', 'Brain', 'Position')) {
    const b = w.get(e, 'Brain'); if (b.asleep || b.mad?.z || !w.has(e, 'Health') || w.has(e, 'Carcass')) continue;
    if (b.fairy?.knot) waken(w, grid, e, b, tick); if (!any || b.inside || w.get(e, 'Mover')?.aloft) continue;
    const p = at(w, e); for (const c of L) { const d = gap(p, c); if (d < 9 && sees(w, e, c, d)) { met(w, grid, e, c, tick, env); break; } }
  }
}
function waken(w, grid, e, b, tick) {                                      // se despierta, se toca la cabeza...
  const K = b.fairy, kid = lifeStage(w, e) === 'young', m = mindOf(w, e), fun = kid || m.curious > m.nervous + 0.1; b.fairy = { ...K, knot: 0, knots: (K.knots ?? 0) + 1, knotAt: tick, ...(saw(K) || K.st === 'healed' ? {} : { st: 'knot', at: tick, believe: fun || K.believe || m.nervous > 0.55 }) };
  feel(w, e, fun ? 'alegria' : 'enojo', 'amaneció con el pelo todo enredado', tick, 500); tell(grid, 'hadaPelo');
}
function met(w, grid, e, c, tick, env) {
  const b = w.get(e, 'Brain'), K = b.fairy, dance = c.s === 'dance'; if (saw(K) && tick - K.at < AGAIN) { K.x = c.x; K.y = c.y; K.ring ||= dance; return; }
  const m = mindOf(w, e), kid = lifeStage(w, e) === 'young', r = (hash(e, K?.n ?? 0, 6201) - 0.5) * 0.3, st = (kid ? 0.35 : 0) + m.curious * 0.7 + m.bold * 0.25 + (K?.st === 'healed' || b.luck > 0 && lentBy(grid, e) ? 0.5 : 0) + r > 0.25 + m.nervous * 0.5 ? 'awe' : 'fear';
  b.fairy = { ...K, st, at: tick, x: c.x, y: c.y, n: (K?.n ?? 0) + 1, believe: true, ring: dance, done: 0, giftAt: K?.giftAt ?? tick + TPD * (0.15 + 0.4 * hash(e, 3, 6202)) }; b.nextThink = Math.min(b.nextThink ?? tick, tick + 4);
  feel(w, e, st === 'awe' ? 'alegria' : 'miedo', dance ? 'vio a las hadas bailando en ronda' : 'vio un hada', tick, 500); const M = w.get(e, 'Mood'); if (M) M.stress = Math.max(0, Math.min(0.95, M.stress + (st === 'awe' ? -0.08 : 0.08)));
  if (!K?.felt) first1(w, grid, e, b.fairy, m, tick); else if (dance && !K.ring && K.left === 'play' && m.curious + m.social > 1) b.fairy.left = 'long'; if (K?.longing) { b.fairy.longing = 0; b.fairy.miss = 0; feel(w, e, 'alegria', 'las hadas volvieron', tick, TPD / 5); tell(grid, 'hadaReencuentro'); }
  tell(grid, `hadaVe_${st}`); if (b.fairy.left !== 'secret' && tick >= (grid.fairyToldAt ?? 0)) { grid.fairyToldAt = tick + TPD; env.news?.(`${nameOf(w, e)} dice que vio ${dance ? 'hadas bailando' : 'un hada'}`); }
}
// La primera vez: lo que le deja.
function first1(w, grid, e, K, m, tick) {
  const kid = lifeStage(w, e) === 'young', h = k => 0.3 * hash(e, k, 6210); K.felt = 1;
  K.left = K.st === 'fear' ? 'wary' : pick({ long: (K.ring ? 0.35 : 0.1) + 0.3 * m.curious + 0.2 * m.nervous + h(1), secret: 0.15 + 0.45 * (1 - m.social) + 0.15 * m.nervous - (kid ? 0.2 : 0) + h(2), play: 0.2 + 0.35 * m.curious + 0.2 * m.active + (kid ? 0.3 : 0) + h(3) });
  marked(w, e, 'fairy', K.left, tick, { play: { curious: 0.03 }, wary: { nervous: 0.02 }, long: { social: -0.02 } }[K.left], K.ring ? 'vio bailar a las hadas' : 'vio un hada', 0.6);
  K.longAt = tick + TPD * 0.5; tell(grid, `hadaDeja_${K.left}`);
}
// El que las vio no hacha esos árboles si tiene otros a mano. Cuánto le cuesta cada casilla (claims.js).
export function fairyGlade(w, grid, e) {
  const K = w.get(e, 'Brain')?.fairy; if (!K?.believe || !K.felt || K.x == null) return null;
  return i => (Math.hypot(i % grid.w + 0.5 - K.x, ((i / grid.w) | 0) + 0.5 - K.y) < 6 ? 30 : 0);
}
export const fairyLegend = (w, grid, root, tick) => { if (tick % 300 === 210) legendOf(w, grid, root, tick, { key: 'fairy', mark: 'fairyLegend', saw: K => !!K?.felt, yes: K => !!K?.believe && K.left !== 'secret', min: 3, share: 0.5, tally: 'hadaLeyenda', list: 'uniNews', text: n => `Las vieron ${n}: el lugar de las hadas ya tiene fama, y pocos se animan a hachar ahí`, news: p => `En ${p} todos saben dónde están las hadas, y pocos se animan a hachar ahí` }); };
// En una charla: lo cuenta, y el otro le cree o no.
export function tellFairy(w, grid, e, o, tick) {
  const K = w.get(e, 'Brain').fairy, ob = w.get(o, 'Brain'), Q = ob.fairy; if (!K?.believe || K.left === 'secret' || tick - K.at > LAST || K.st === 'told' && hash(e, o, 6203) < 0.5 || Q && Q.st !== 'knot') return null;
  const m = mindOf(w, o), believe = 0.28 + 0.4 * opinion(w, o, e) + 0.35 * m.curious + 0.15 * m.nervous - 0.25 * m.bold + (Q ? 0.35 : 0) + (lifeStage(w, o) === 'young' ? 0.3 : 0) + (hash(e, o, 6204) - 0.5) * 0.3 > 0.42;
  ob.fairy = { ...Q, st: 'told', at: tick, x: K.x, y: K.y, n: 0, from: e, believe, giftAt: tick + TPD * (0.2 + 0.5 * hash(o, 3, 6202)) }; if (believe) feel(w, o, 'curioso', `${nameOf(w, e)} le contó de las hadas`, tick, 250);
  else if (K.felt) laughedAt(w, e, o, K, tick); tell(grid, believe ? 'hadaCreen' : 'hadaNoCreen'); return { t: 'fairy', k: believe };
}
// ---- las ganas ---- (ai/utility.js)
export function offerFrom(ctx, e) { const { w, village: v } = ctx, I = w.get(e, 'Inventory'), S = v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null; for (const k of OFFER) { if (countOf(I, k) >= 1) return { k, mine: true }; if (S && countOf(S, k) >= 6) return { k }; } return null; }   // de lo que sobra: si en el almacén hay poco, no se toca
export function fairyPeopleScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), K = b.fairy, cur = b.job?.type; if (!K) return; if (tick - K.at > LAST * 2 && !K.felt && !K.gifts) { b.fairy = null; return; }
  if (b.asleep || b.inside || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.TakeCover > 0 || o.Rescue > 0) return;
  if (cur === 'WatchFairy') { o.WatchFairy = 1.4; return; } if (cur === 'RingDance') { o.RingDance = 1.7; return; } if (cur === 'GiftFairy') o.GiftFairy = 1.5;
  const m = mindOf(w, e), n = w.get(e, 'Needs');
  if (K.ring && saw(K) && tick - K.at < 500 && K.danceAt !== Math.floor(tick / TPD)) {
    const r = openRing(grid, at(w, e), 14, tick); if (r) { const L = dancersAt(grid, r), v = m.curious * 0.5 + m.social * 0.5 + (lifeStage(w, e) === 'young' ? 0.15 : 0) + (K.st === 'awe' ? 0.15 : -0.5) + (hash(e, Math.floor(tick / TPD), 6205) - 0.5) * 0.3; if (L.length > 1 && v > 0.72 && !L.some(c => favorOf(c, e) < -0.3)) { o.RingDance = 1.5; return; } }
  }
  if (saw(K) && !K.done && tick - K.at < 200) { o.WatchFairy = 1.35; return; }
  if (cur === 'LongFairy') { o.LongFairy = 1.5; return; }
  if (K.left === 'long' && clock.hour >= 18 && clock.hour < 20.5 && tick >= (K.longAt ?? 0) && (K.miss ?? 0) < 4 && n.hunger > 0.45 && (n.thirst ?? 1) > 0.35 && n.energy > 0.3 && !w.has(e, 'Pregnancy') && Math.hypot(at(w, e).x - K.x, at(w, e).y - K.y) < 50) { o.LongFairy = 1.15; return; }   // vuelve a ver si están
  if (cur === 'GiftFairy' || clock.isNight || !K.believe || tick < (K.giftAt ?? 0) || n.hunger < 0.45 || (n.thirst ?? 1) < 0.3 || lifeStage(w, e) === 'young') return;
  if (tick < (K.askAt ?? 0)) return; K.askAt = tick + 90;
  const v = 0.3 * m.social + 0.35 * m.curious + 0.25 * m.nervous + (K.st === 'healed' ? 0.5 : K.n ? 0.15 : 0) + (b.luck < 0 || K.knots ? 0.15 : 0) + (hash(e, Math.floor(tick / TPD), 6206) - 0.5) * 0.3; if (v < 0.5) return;
  if ((grid.fairyGifts ?? []).filter(g => tick - g.at < GIFT_KEEPS).length < 6 && offerFrom(ctx, e)) o.GiftFairy = 0.75 + 0.65 * Math.min(1, v);
}

// ---- en palabras ----
const first = (w, o) => (o != null && w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'alguien');
export function fairyMindThought(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b?.fairy, j = b?.job?.type; if (!K || !w.has(e, 'Person')) return '';
  if (j === 'RingDance') return 'No puedo parar. No quiero parar.'; if (j === 'LongFairy') return 'Era acá. Si me quedo quiet' + (w.get(e, 'Sex')?.sex === 'F' ? 'a' : 'o') + ', capaz que vuelven.'; if (j === 'WatchFairy') return K.st === 'awe' ? 'Que nadie respire. Están ahí.' : 'No mires. Si las mirás, se enojan.'; if (j === 'GiftFairy') return 'Un poco para ellas, y que cuiden la casa.';
  const t = tick - K.at; if (b.asleep || t > 2 * TPD || hash(e, Math.floor(tick / 500), 6207) > (t < TPD / 2 ? 0.45 : 0.2)) return '';
  if (K.knotAt != null && tick - K.knotAt < TPD / 3) return K.believe ? 'Otra vez el pelo hecho un nudo. Fueron ellas.' : '¿Cómo dormí para amanecer con este pelo?';
  if (K.felt && hash(e, Math.floor(tick / 500), 6211) < 0.5) { if (K.left === 'long') return K.miss > 2 ? 'Ya no vienen. Tendría que dejar de esperarlas.' : 'Todo me parece gris desde que las vi.'; if (K.left === 'secret') return 'Esto no se cuenta. Si se cuenta, se va.'; if (K.jeers) return 'Que se rían. Ese árbol no lo toca nadie.'; }
  return { awe: K.ring ? 'Bailaban en ronda y no hacían ruido. Nadie me va a creer.' : 'Era así de chiquita. Y brillaba.', fear: 'Mejor no nombrarlas. Siempre están escuchando.', healed: 'Me dolía, y de golpe no me dolió más. Eso se agradece.', told: K.believe ? `${first(w, K.from)} las vio. Hoy dejo algo afuera, por si acaso.` : `¿Hadas? ${first(w, K.from)} tomó de más.`, knot: '' }[K.st] ?? '';
}
export function fairyMindText(w, e, tick) {
  const K = w.get(e, 'Brain')?.fairy; if (!K || !w.has(e, 'Person') || tick - K.at > LAST && !K.felt) return '';
  const L = [K.st === 'healed' ? 'Un hada le curó las heridas.' : K.n ? `Vio a las hadas ${K.n > 1 ? `${K.n} veces` : 'una vez'}.` : K.st === 'told' ? `${first(w, K.from)} le contó de las hadas y ${K.believe ? 'le cree' : 'no le cree'}.` : '', K.gifts ? `Les dejó comida ${K.gifts > 1 ? `${K.gifts} veces` : 'una vez'}.` : '', K.danced ? 'Bailó con ellas.' : '', K.left === 'long' ? 'Las extraña: algunas tardes vuelve al lugar donde las vio.' : K.left === 'secret' ? 'No se lo contó a nadie.' : K.left === 'wary' ? 'Les tiene miedo.' : '', K.jeers ? 'Lo contó y se le rieron.' : ''];
  return L.filter(Boolean).join(' ');
}
