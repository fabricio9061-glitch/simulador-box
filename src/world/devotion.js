// Cómo te tratan según lo que piensan de vos. Lo pidió el dueño (1 ene), después de los rezos, las ofrendas y los sacrificios: «yo podria ser un dios benevolente o un dios perverso».
// · El que te quiere (fe.view arriba de 0) espera más cuando te reza, y a veces arma una fiesta para agradecerte algo que hiciste.
// · El que te tiene miedo deja lo que está haciendo para cumplirte, y va a tu fiesta aunque no quiera. De noche piensa qué hace con eso: agachar la cabeza, buscar otro dios que lo cuide,
//   irse adonde no lo veas, dejar de creer o aguantar. Lo decide cada uno según cómo es y lo que tiene: nadie está obligado, y dos del mismo pueblo pueden hacer lo contrario.
// De la vida real: el que cree en un dios que castiga hace menos trampa que el que cree en uno que perdona (Shariff y Norenzayan, 2011, «Mean Gods Make Good People»); obedecer no es querer.
//   Cuánto pesa cada cosa lo decidimos nosotros.
// fe.dread = { at, k: bow | other | away | quit | bear, to: qué dios }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=914';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { tally } from './brawl.js?v=914';
import { adultsOf } from './orders.js?v=914';
import { creed, fe, feOf, godById, godsOf, nudge } from './faith.js?v=914';

const FEAR = -0.25, LOVE = 0.25, AWAY = 4 * TPD;
const viewOf = (w, e) => feOf(w, e)?.view ?? 0, log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); };
// Te tiene miedo de verdad: cree que existís y que sos cruel.
export const dreads = (w, e) => viewOf(w, e) < FEAR && (feOf(w, e).d.you ?? 0) > 0.12;
export const adores = (w, e) => viewOf(w, e) > LOVE && creed(w, e).k === 'you';
// Cuánto más espera una respuesta el que te quiere (prayers.js).
export const patience = (w, e, k) => (k === 'you' ? 1 + 0.8 * Math.max(0, viewOf(w, e)) : 1);

// ---- la fiesta (worship.js) ----
// Algo bueno que te vieron hacer hace poco: por eso te hacen una fiesta. Si la mayoría te teme, la hacen para que no te enojes.
export function feastReason(w, v, L, tick) {
  const z = (v.holy ?? []).filter(h => h.v > 0 && tick - h.at < 2.5 * TPD).at(-1), love = L.filter(e => adores(w, e)).length, dread = L.filter(e => dreads(w, e)).length;
  return dread * 2 > L.length ? { why: 'que no te enojes con ellos', dread: true } : z && love * 2 >= L.length ? { why: `agradecerte ${z.t}`, love: true } : null;
}
export const feastPull = (w, e, k) => (k !== 'you' ? 0 : dreads(w, e) ? 0.35 * mindOf(w, e).nervous - 0.25 * mindOf(w, e).bold : 0.3 * viewOf(w, e));

// ---- qué hace con el miedo ----
function ponder(w, grid, v, e, tick) {
  const q = fe(w, e), m = mindOf(w, e), you = q.d.you ?? 0, x = -q.view, luck = k => (hash(e, tick, k) - 0.5) * 0.36, near = w.get(e, 'Family')?.partner != null ? 0.1 : 0;
  const G = [...new Set([...godsOf(v.id ?? 0), ...Object.keys(q.d).filter(k => k !== 'you').map(godById).filter(Boolean)])].sort((a, b) => (q.d[b.id] ?? 0) - (q.d[a.id] ?? 0) || a.id - b.id), g = G[0];
  const S = {
    bow: 0.15 + 0.6 * m.nervous + 0.3 * you - 0.25 * m.bold + luck(981), bear: 0.42 + 0.1 * m.social + luck(982),
    other: (g ? 0.22 + 0.5 * (q.d[g.id] ?? 0) : 0.2) + 0.25 * m.curious + 0.3 * x - 0.2 * you + luck(983),
    away: 0.02 + 0.35 * x + 0.25 * m.active + 0.15 * m.bold - near + luck(984), quit: 0.05 + 0.5 * m.bold + 0.2 * m.curious + 0.15 * x - 0.35 * you + luck(985),
  };
  const k = Object.keys(S).reduce((a, b) => (S[b] > S[a] ? b : a)); q.dread = { at: tick, k }; tally(grid, 'miedo:' + k);
  if (k === 'bow') { nudge(w, e, 'you', 0.06); const M = w.get(e, 'Mood'); if (M) M.stress = Math.min(1, M.stress + 0.08); feel(w, e, 'miedo', 'no quiere que su dios se enoje', tick, 500); }
  else if (k === 'other') {
    nudge(w, e, 'you', -0.18);
    if (g) { const was = creed(w, e).k; nudge(w, e, g.id, 0.3); q.dread.to = g.id; if (was === 'you' && creed(w, e).k === String(g.id)) log(v, tick, `${nameOf(w, e)} dejó de creer en vos y ahora cree en ${g.name}`); }
    else { const d = m.nervous > 0.5 ? 'heal' : 'love', W = q.w ??= {}; W[d] = Math.min(1, (W[d] ?? 0) + 0.45); }   // todavía no conoce a ninguno: se imagina quién lo cuide (faith.js, imagine)
  } else if (k === 'quit') { nudge(w, e, 'you', -0.25); feel(w, e, 'enojo', 'no quiere saber más nada con un dios así', tick, 500); }
  else if (k === 'away') feel(w, e, 'miedo', 'piensa en irse adonde su dios no lo mire', tick, 500);
}
// Ganas de irse del pueblo (settlers.js).
export const flees = (w, e, tick) => { const q = feOf(w, e)?.dread; return q?.k === 'away' && tick - q.at < AWAY && dreads(w, e) ? 0.2 : 0; };

export function devotionSystem(w, grid, root, tick) {
  const h = hourOf(tick), day = Math.floor(tick / TPD); if (h < 20 || h > 23) return;
  for (const v of allVillages(root)) {
    if (!v.center || v.dreadDay === day) continue; v.dreadDay = day;
    for (const e of adultsOf(w, v)) if (!w.get(e, 'Brain').mad?.z && dreads(w, e) && tick - (feOf(w, e).dread?.at ?? -1e9) > 1.5 * TPD) ponder(w, grid, v, e, tick);
  }
}

// ---- en palabras ----
const SAY = { bow: 'te cumple para que no te enojes', bear: 'aguanta y no dice nada', away: 'piensa en irse lejos de tu mirada', quit: 'no quiere saber más nada con vos' };
const saying = q => (q.k === 'other' ? (godById(q.to) ? `le pide a ${godById(q.to).name} que lo cuide` : 'busca otro dios que lo cuide') : SAY[q.k]);
export const dreadRow = (w, e, tick) => { const q = feOf(w, e)?.dread; return q && tick - q.at < 2.5 * TPD ? ['tense', w.get(e, 'Sex')?.sex === 'F' ? saying(q).replace('lo cuide', 'la cuide') : saying(q), 'Te tiene miedo:'] : null; };
// Para la ficha «Rezos»: cuántos hacen cada cosa.
export function treatRows(w, v, tick) {
  const L = adultsOf(w, v), N = {}, out = [], love = L.filter(e => adores(w, e)).length, n = (k, a, b) => N[k] && out.push(['tense', `${N[k]} ${N[k] > 1 ? b : a}`, '']);
  for (const e of L) { const q = feOf(w, e)?.dread; if (q && tick - q.at < 2.5 * TPD) N[q.k] = (N[q.k] ?? 0) + 1; }
  if (love) out.push(['heart', `${love} ${love > 1 ? 'te esperan' : 'te espera'} con más paciencia, y ${love > 1 ? 'pueden' : 'puede'} hacerte una fiesta`, 'Por cariño:']);
  n('bow', 'te cumple por miedo', 'te cumplen por miedo'); n('other', 'busca otro dios', 'buscan otro dios'); n('away', 'piensa en irse del pueblo', 'piensan en irse del pueblo'); n('quit', 'dejó de seguirte', 'dejaron de seguirte'); n('bear', 'aguanta callado', 'aguantan callados');
  return out;
}
export function dreadThought(w, e, tick) {
  const q = feOf(w, e)?.dread; if (!q || tick - q.at > TPD || tick % 1100 > 300 || !dreads(w, e)) return null;
  return { bow: 'Que no se enoje conmigo.', bear: 'Mejor no digo nada.', other: godById(q.to) ? `${godById(q.to).name} sí me va a cuidar.` : 'Tiene que haber otro dios, uno bueno.', away: '¿Habrá un lugar donde no me vea?', quit: 'No le debo nada.' }[q.k];
}
