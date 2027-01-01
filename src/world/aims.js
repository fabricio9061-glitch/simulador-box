// Lo que cada uno quiere lograr en la vida: metas que duran días o años. Lo pidió el dueño (31 dic): «formar una familia, ser el mejor cazador, fundar un pueblo».
// · Nadie las reparte. Cada tanto cada adulto mira cómo es, qué sabe hacer y qué vivió (pull), y si algo le tira de verdad, lo toma como suyo. A muchos no les tira
//   nada, y viven al día. Al que perdió a alguien o echaron de su pueblo le tiran otras cosas que antes.
// · La meta no manda: empuja un poco lo que ya iba a hacer (scores), a quién mira para formar pareja (family.js) y las ganas de irse (settlers.js). Con hambre,
//   sueño o peligro, primero eso.
// · Se puede lograr, perder las ganas o cambiar. En la gente de verdad saber soltar lo que no sale, y agarrar otra cosa, es sano (Wrosch y otros, 2003,
//   pubmed.ncbi.nlm.nih.gov/15018681): acá el que pasa muchos días sin avanzar se desanima, y al paciente le cuesta más.
// Brain.hum.aim = { k, at, v: ganas de 0 a 1, step: cuándo avanzó, n: por dónde va, goal } · hum.aims = las que ya cerró · hum.prey = cuántos animales cazó
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { way } from '../ai/lived.js?v=881';
import { share } from '../ai/own-way.js?v=881';
import { raceOf } from '../data/races.js?v=881';
import { childrenOf, nameOf } from './family.js';
import { friendsOf, opinion } from './social.js';
import { skill } from './skills.js';
import { feel } from './feelings.js';
import { allVillages, factionOf } from './kingdoms.js';

const EVERY = 300, TAKE = 0.62, DROP = 0.24, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); };
const F = (w, e) => w.get(e, 'Sex')?.sex === 'F', townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, alive = (w, e) => e != null && w.has(e, 'Health');
export const aimOf = (w, e) => w.get(e, 'Brain')?.hum?.aim ?? null;
export const aimV = (w, e, k) => { const A = aimOf(w, e); return A?.k === k ? A.v : 0; };
const kidsGoal = e => 1 + Math.floor(hash(e, 5) * 3);                     // cuántos hijos sueña tener: uno, dos o tres
const HUNTS = { orc: 0.14, neander: 0.12, elf: -0.06, dwarf: -0.08, alien: -0.16 };   // la raza empuja, y a cada uno distinto (own-way.js)

// ---- qué le tira ----
export function pull(w, e, k, kids = childrenOf(w, e).length) {
  const m = mindOf(w, e), b = w.get(e, 'Brain'), old = lifeStage(w, e) === 'old', own = (hash(e, k.length * 13) - 0.5) * 0.35, H = b.hum;
  if (k === 'family') return old && !alive(w, w.get(e, 'Family')?.partner) ? 0 : 0.2 + 0.55 * m.social + 0.12 * (1 - m.curious) + 0.25 * way(b, 'group') + 0.15 * way(b, 'guard') - 0.25 * way(b, 'low') - 0.12 * kids - (old ? 0.4 : 0) + own;
  if (k === 'hunter') return 0.05 + 0.4 * m.bold + 0.25 * m.active + 0.55 * skill(w, e, 'hunt') + (HUNTS[raceOf(w, e)] ?? 0) * share(e) - (w.has(e, 'Pregnancy') ? 0.3 : 0) - 0.2 * way(b, 'wary') - (old ? 0.3 : 0) + own;
  if (!b.leave || w.has(e, 'Leader')) return 0;
  const cast = (H?.life ?? []).some(q => q.k === 'exiled' && !q.told);     // al que le echaron a alguien le gustaría un lugar con otras reglas
  return 0.05 + 0.35 * m.curious + 0.28 * m.bold + 0.6 * (b.leave.w ?? 0) + (cast ? 0.15 : 0) - (old ? 0.35 : 0) + own;
}
export const AIMS = ['family', 'hunter', 'town'];

function close(w, e, how, tick, text) {
  const H = w.get(e, 'Brain').hum, A = H.aim; if (!A) return;
  (H.aims ??= []).push({ k: A.k, how, at: tick, days: Math.max(1, Math.round((tick - A.at) / TPD)), text }); if (H.aims.length > 5) H.aims.shift();
  H.aim = null; H.aimAt = tick + TPD * (how === 'done' ? 1.5 : 2.5);       // un tiempo sin pensar en otra
  if (how === 'done') feel(w, e, 'orgullo', text, tick, TPD / 3);
}
const say = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };

// ---- por dónde va ----
const hunts = (w, e) => w.get(e, 'Brain')?.hum?.prey ?? 0;
export function rivalOf(w, e) {                                            // el que mejor caza de los demás de su pueblo
  let best = null, bs = -1; for (const o of w.query('Person', 'Health', 'Skills')) if (o !== e && townOf(w, o) === townOf(w, e) && lifeStage(w, o) !== 'young') { const s = skill(w, o, 'hunt'); if (s > bs) { bs = s; best = o; } }
  return best;
}
const topHunter = (w, e) => { const r = rivalOf(w, e), s = skill(w, e, 'hunt'); return s >= 0.45 && (r == null || s > skill(w, r, 'hunt')); };   // ya lo es: no se lo propone de nuevo hasta que otro lo pase
function progress(w, root, e, A, tick) {
  if (A.k === 'family') { const kids = childrenOf(w, e).length, n = (alive(w, w.get(e, 'Family')?.partner) ? 1 : 0) + kids * 2; return { n, done: kids >= A.goal && 'formó su familia' }; }
  if (A.k === 'hunter') { const r = rivalOf(w, e), s = skill(w, e, 'hunt'); return { n: hunts(w, e), done: hunts(w, e) - (A.from ?? 0) >= 3 && s >= 0.45 && r != null && s > skill(w, r, 'hunt') && 'es quien mejor caza del pueblo' }; }
  return { n: friendsOf(w, e).filter(o => (w.get(o, 'Brain')?.leave?.w ?? 0) > 0.2).length, done: false, gone: w.has(e, 'Leader') };
}
// Cada 300 pasos, y a cada uno le toca una vez por día.
export function aimSystem(w, root, tick) {
  if (!root || tick % EVERY !== 100) return;
  const slot = Math.floor(tick / EVERY) % (TPD / EVERY);
  for (const e of [...w.query('Person', 'Brain', 'Health', 'Genes')]) {
    if (e % (TPD / EVERY) !== slot || lifeStage(w, e) === 'young' || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'), H = (b.hum ??= { y: {} }), A = H.aim; if (b.mad || w.get(e, 'Mood')?.break) continue;
    if (!A) {
      if (tick < (H.aimAt ?? 0) || w.has(e, 'Grief')) continue;
      const kids = childrenOf(w, e).length, last = H.aims?.at(-1), L = AIMS.filter(k => !(k === 'family' && kids >= kidsGoal(e)) && !(k === 'hunter' && topHunter(w, e))).map(k => [pull(w, e, k, kids) - (last?.k === k && last.how === 'left' ? 0.2 : 0), k]).sort((a, c) => c[0] - a[0]);
      if (!(L[0]?.[0] > TAKE)) { H.aimAt = tick + TPD; continue; }
      H.aim = { k: L[0][1], at: tick, v: 0.5, step: tick, n: 0 }; const N = H.aim;
      if (N.k === 'family') N.goal = kidsGoal(e); if (N.k === 'hunter') N.from = hunts(w, e); N.n = progress(w, root, e, N, tick).n; continue;
    }
    const P = progress(w, root, e, A, tick), m = mindOf(w, e);
    if (P.done) { const t = P.done; close(w, e, 'done', tick, t); const v = allVillages(root).find(q => (q.id ?? 0) === townOf(w, e)); if (v && A.k === 'hunter') say(v, tick, `${nameOf(w, e)} se lo había propuesto y lo logró: ${t}`); continue; }
    if (P.gone) { close(w, e, 'other', tick, 'le tocó guiar el pueblo donde ya estaba'); continue; }
    if (P.n > A.n) { A.step = tick; A.v = clamp(A.v + 0.12, 0, 1); } A.n = P.n;
    A.v = Math.round(clamp(A.v + (pull(w, e, A.k) - A.v) * 0.15 - 0.012 * Math.min(15, (tick - A.step) / TPD) * (1.3 - m.active), 0, 1) * 1000) / 1000;
    if (A.v < DROP) close(w, e, 'left', tick, { family: 'no se le dio formar una familia', hunter: 'dejó de querer ser quien mejor caza', town: 'dejó de pensar en fundar un pueblo' }[A.k]);
  }
}
// Llegó y fundó el pueblo (settlers.js).
export function founded(w, e, place, tick) { if (aimOf(w, e)?.k === 'town') close(w, e, 'done', tick, `fundó ${place}`); }
export function hunted(w, e) { const b = w.get(e, 'Brain'); if (b && w.has(e, 'Person')) { const H = (b.hum ??= { y: {} }); H.prey = (H.prey ?? 0) + 1; } }

// ---- lo que empuja ---- (desde ai/utility.js) Solo lo que ya tenía ganas de hacer: no inventa ninguna.
export function aimScores(ctx, e, S) {
  const A = aimOf(ctx.w, e), n = ctx.w.get(e, 'Needs'); if (!A || !(n?.hunger > 0.35) || (n.thirst ?? 1) < 0.3) return;
  const up = (k, d) => { if (S[k] > 0.04 && S[k] < 0.6) S[k] = Math.min(0.6, S[k] * (1 + d * A.v)); };
  if (A.k === 'hunter') up('HuntGame', 0.45);
  else if (A.k === 'family') { const f = ctx.w.get(e, 'Family'), hut = ctx.w.get(e, 'Home')?.hut; if (f?.partner == null) up('Leisure', 0.3); else up('Mate', 0.4); if (hut == null) up('Build', 0.3); }
  else up('Leisure', 0.3);                                                 // para irse hace falta gente: la busca charlando
}
// A quién mira para formar pareja (family.js): dos que quieren una familia se buscan. El que tiene la cabeza en otra cosa espera a alguien que le guste.
export const seeks = (w, e) => aimV(w, e, 'family');
export const picky = (w, e, like, tick) => { const A = aimOf(w, e); return !!A && A.k !== 'family' && like < 0.1 && tick - A.at < 6 * TPD * (0.4 + A.v); };

// Charlando se lo cuenta a otro (ai/human-mind.js). Al que lo quiere, la idea del pueblo nuevo lo puede tentar; a otro no le mueve nada.
export function tellAim(w, e, o, trust, tick) {
  const A = aimOf(w, e), H = w.get(e, 'Brain').hum, L = w.get(o, 'Brain')?.leave;
  if (A?.k !== 'town' || !L || opinion(w, o, e) < 0.1 || tick < (H.pitchAt ?? 0)) return null;
  const m = mindOf(w, o); H.pitchAt = tick + TPD / 3; L.w = clamp(L.w + 0.09 * trust * (m.curious + m.bold - 0.7), 0, 1); return { t: 'aim', k: 'town' };
}

// ---- en palabras ----
const NAME = { family: 'Formar una familia', hunter: ['Ser el mejor cazador', 'Ser la mejor cazadora'], town: 'Fundar su propio pueblo' };
const nameA = (k, fem) => (Array.isArray(NAME[k]) ? NAME[k][fem ? 1 : 0] : NAME[k]), many = (n, a, b) => `${n} ${n === 1 ? a : b}`, first = (w, e) => nameOf(w, e).split(' ')[0];
// Para la ficha: { sum, rows: [[ícono, texto, cuándo]] }, o null si no tiene ni tuvo ninguna.
export function aimRows(w, e, tick) {
  const H = w.get(e, 'Brain')?.hum, A = H?.aim, fem = F(w, e), rows = []; if (!A && !H?.aims?.length) return null;
  if (A) {
    const f = w.get(e, 'Family'), kids = childrenOf(w, e).length, r = A.k === 'hunter' ? rivalOf(w, e) : null, s = skill(w, e, 'hunt');
    const how = A.k === 'family' ? (!alive(w, f?.partner) ? 'Todavía no encontró con quién' : kids ? `Tiene ${many(kids, 'hijo', 'hijos')} con vida y sueña con ${A.goal}` : `Está con ${first(w, f.partner)}. Sueña con ${many(A.goal, 'hijo', 'hijos')}`)
      : A.k === 'hunter' ? `${hunts(w, e) ? `Lleva ${many(hunts(w, e), 'presa', 'presas')}` : 'Todavía no cazó nada'}${r != null && skill(w, r, 'hunt') >= s && skill(w, r, 'hunt') > 0.05 ? `. Hoy caza mejor ${first(w, r)}` : ''}`
        : A.n ? `${many(A.n, 'amigo lo seguiría', 'amigos lo seguirían')}`.replace(/ lo /, fem ? ' la ' : ' lo ') : 'Todavía no encontró quién quiera ir';
    rows.push(['star', nameA(A.k, fem), `Desde el día ${Math.floor(A.at / TPD) + 1}:`], ['think', how, A.v > 0.6 ? 'Con muchas ganas:' : A.v > 0.38 ? 'Va de a poco:' : 'Se está desanimando:']);
  }
  for (const q of (H.aims ?? []).slice(-3).reverse()) rows.push([q.how === 'done' ? 'heart' : 'book', `${q.text[0].toUpperCase()}${q.text.slice(1)}`, `Día ${Math.floor(q.at / TPD) + 1}:`]);
  return { sum: A ? nameA(A.k, fem) : rows[0][1], rows };
}
export function aimThought(w, e, tick) {
  const A = aimOf(w, e); if (!A || (Math.floor(tick / 280) + e) % 7) return '';
  const f = w.get(e, 'Family')?.partner, r = A.k === 'hunter' ? rivalOf(w, e) : null;
  if (A.v < 0.36) return { family: 'Quizás lo de tener una familia no es para mí.', hunter: 'Por más que salgo a cazar, no mejoro.', town: '¿Y si me quedo acá, nomás?' }[A.k];
  return { family: alive(w, f) ? `Con ${first(w, f)} quiero una casa llena de chicos.` : 'Me gustaría encontrar a alguien y formar una familia.',
    hunter: r != null && skill(w, r, 'hunt') > skill(w, e, 'hunt') ? `Algún día voy a cazar mejor que ${first(w, r)}.` : 'Quiero que me conozcan por lo que cazo.', town: 'Un día voy a fundar un pueblo. Ya sé cómo lo haría.' }[A.k];
}
