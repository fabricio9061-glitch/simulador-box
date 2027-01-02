// Los sacrificios. Lo pidió el dueño (1 ene): «pedir sacrificios», «a quién lo deberían elegir ellos», «depende de qué tan devotos son», «deja a los chicos pero que penalice más». Quien juega solo lo pide.
// · Medio día para pensarlo. Cada grande acepta por fe, por miedo, o dice que no, que es lo más común. Si los que aceptan no son más que los otros, el pueblo se niega y le pierde miedo a su dios.
// · Si aceptan: se ofrece solo alguno muy devoto, o cada uno de los que aceptaron nombra a alguien. Nadie nombra a uno suyo. A un chico o a una embarazada, muy raro; a un bebé, nunca.
// · El elegido acepta, ruega o se escapa; a un chico se lo lleva su familia. Los que lo quieren lo esconden o se ponen adelante. Quien juega lo puede perdonar hasta el final.
// · Al atardecer, en el altar: se juntan, rezan, y se va en una luz. Nunca se muestra nada más. El cuerpo queda para que lo despidan (farewell.js).
// · Después: bronca con vos y con los que lo nombraron, miedo, y ganas de irse. Con un chico, el doble, y les pesa también a los que aceptaron.
// De la vida real: a las víctimas las elegían los que mandaban, y solían ser esclavos, cautivos o enfermos; servía para meter miedo (Watts y otros, 2016, en Smithsonian). En Grecia, al elegido muchas veces lo
//   echaban en lugar de matarlo (Wikipedia, «Pharmakos»). Los números son nuestros.
// village.rite = { at, phase: 'think' | 'wait' | 'walk', who, self, kid, name, mood: 'accept' | 'beg' | 'hide', votes: { quién: a quién }, by: los que lo esconden, tries, day }
// village.rited = lo último: { at, end, how: 'refused' | 'nobody' | 'fled' | 'hidden' | 'stopped' | 'spared' | 'done' | 'off', name, kid, self, yes, no }     village.rites = [cuándo murió alguien]
// fe.life = { at, how: 'faith' | 'fear' | 'no' }     fe.lost = { at, name, kid, k: cuánto le pesa }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=930';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { mindOf } from '../ai/mind.js';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { opinion, bond } from './social.js';
import { tieWord } from './life.js?v=930';
import { adultsOf } from './orders.js?v=930';
import { tally } from './brawl.js?v=930';
import { witnessed } from './prayers.js?v=930';
import { blind, fe, feOf, nudge } from './faith.js?v=930';
import { altarFor } from './worship.js?v=930';

const F = (w, e) => w.get(e, 'Sex')?.sex === 'F', first = (w, e) => nameOf(w, e).split(' ')[0], vid = v => v?.id ?? 0, luck = (e, t, k, x = 0.3) => (hash(e, t, k) - 0.5) * x;
const KIN = new Set(['pareja', 'hijo', 'padre', 'hermano']), kin = (w, e, o) => KIN.has(tieWord(w, e, o)), here = (w, e, v) => e != null && w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass') && w.get(e, 'Health').hp > 0 && (w.get(e, 'Home')?.village ?? 0) === vid(v);
const see = (w, e, x) => { const q = fe(w, e); if (x < 0 && blind(w, e, 'you')) return; q.view = Math.round(clamp((q.view ?? 0) + x, -1, 1) * 1000) / 1000; }, strain = (w, e, x) => { const M = w.get(e, 'Mood'); if (M) M.stress = clamp(M.stress + x, 0, 1); };
const mine = (w, e, v) => { const l = feOf(w, e)?.life; return v?.rite && l?.at === v.rite.at ? l : null; }, hears = (w, e) => { const q = feOf(w, e); return !!q && ((q.d.you ?? 0) >= 0.3 || ((q.view ?? 0) < -0.3 && (q.d.you ?? 0) > 0.08)); };
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); };
export const altarOf = (w, v) => { const a = altarFor(w, v, 'you'); return a != null && w.get(a, 'Structure').lv > 0 ? a : null; };
export const KID = SPECIES.human.adultDays * 0.35;   // con menos días que esto es un bebé: no lo nombra nadie

// ---- pedir ----
export function askLife(w, grid, v, tick) {
  if (!v?.center) return { ok: false, text: '' }; if (v.rite) return { ok: false, text: 'Todavía están con lo que les pediste' }; if (v.want) return { ok: false, text: 'Todavía están con la ofrenda que pediste' };
  const L = adultsOf(w, v), know = L.filter(e => hears(w, e)).length; if (!know) return { ok: false, text: 'Acá nadie cree en vos ni te tiene miedo: no se enteran de que pedís algo' };
  if (L.length < 4) return { ok: false, text: 'Son muy pocos: ni lo piensan' }; if (altarOf(w, v) == null) return { ok: false, text: 'Primero necesitan tener tu altar. Si les pedís una ofrenda, lo hacen' };
  v.rite = { at: tick, phase: 'think', day: 0 }; tally(grid, 'pedisVida'); log(v, tick, 'Los que creen en vos sintieron que pedías una vida'); return { ok: true, text: `${know} ${know > 1 ? 'sienten' : 'siente'} que pedís una vida` };
}
// Lo que piensa cada uno de eso.
export function weigh(w, grid, v, e, tick) {
  const R = v.rite, q = fe(w, e), m = mindOf(w, e), c = q.d.you ?? 0, view = q.view ?? 0, past = (v.rites ?? []).filter(t => tick - t < 8 * TPD).length;
  const faith = 0.85 * c + 0.3 * Math.max(0, view) + 0.1 * m.nervous, fear = 0.3 * c + 0.75 * Math.max(0, -view) + 0.35 * m.nervous - 0.3 * m.bold + 0.2 * (v.fear ?? 0);
  const no = 0.42 + 0.2 * m.bold + 0.18 * m.social + 0.1 * m.curious + 0.12 * past + (w.get(e, 'Person')?.temper === 'generoso' ? 0.1 : 0), yes = Math.max(faith, fear) + luck(e, R.at, 971);
  const l = q.life = { at: R.at, how: blind(w, e, 'you') ? 'faith' : yes > no ? (fear > faith ? 'fear' : 'faith') : 'no' }; tally(grid, 'vida:' + l.how); strain(w, e, l.how === 'faith' ? 0.04 : 0.12);
  if (l.how === 'no') { see(w, e, -0.12); if (c > 0) nudge(w, e, 'you', -0.05); feel(w, e, m.bold > m.nervous ? 'enojo' : 'miedo', 'su dios pidió una vida', tick, 600); } return l;
}
// A quién nombra uno: al que menos quiere. null: no se anima a nombrar a nadie.
function names(w, v, e, all, tick) {
  let best = null, bs = 0.12; for (const o of all) {
    if (o === e || kin(w, e, o)) continue; const kid = lifeStage(w, o) === 'young';
    const s = -opinion(w, e, o) * 0.8 + (w.has(o, 'Sick') ? 0.16 : 0) + (lifeStage(w, o) === 'old' ? 0.12 : 0) + (w.has(o, 'Leader') ? -0.3 : 0) + ((feOf(w, o)?.d.you ?? 0) < 0.1 ? 0.12 : 0) - (kid || w.has(o, 'Pregnancy') ? 0.55 : 0) + luck(e, o + tick, 972, 0.5); if (s > bs) { bs = s; best = o; }
  } return best;
}
function choose(w, grid, v, yes, tick) {
  const R = v.rite, all = [...w.query('Person', 'Health', 'Home', 'Age')].filter(o => here(w, o, v) && (lifeStage(w, o) !== 'young' || w.get(o, 'Age').ticks > KID * TPD)), soul = yes.filter(e => mine(w, e, v).how === 'faith' && !w.has(e, 'Pregnancy') && !all.some(o => lifeStage(w, o) === 'young' && tieWord(w, e, o) === 'hijo'))
    .map(e => [e, 0.9 * (feOf(w, e).d.you ?? 0) + 0.3 * Math.max(0, feOf(w, e).view ?? 0) + 0.15 * mindOf(w, e).bold + (lifeStage(w, e) === 'old' ? 0.2 : 0) + (blind(w, e, 'you') ? 0.15 : 0) + luck(e, tick, 973, 0.4)]).sort((a, b) => b[1] - a[1])[0];
  if (soul && soul[1] > 1.02) { R.who = soul[0]; R.self = true; }
  else { const N = {}; R.votes = {}; for (const e of yes) { const o = names(w, v, e, all, tick); if (o != null) { R.votes[e] = o; N[o] = (N[o] ?? 0) + 1; } } const top = Object.keys(N).sort((a, b) => N[b] - N[a] || a - b)[0]; if (top == null) return false; R.who = +top; }
  R.name = nameOf(w, R.who); R.kid = lifeStage(w, R.who) === 'young'; tally(grid, R.self ? 'vida:seOfrece' : R.kid ? 'vida:chico' : 'vida:elegido'); return true;
}
// El elegido y los suyos hacen lo que les sale. Devuelve cómo terminó, si ya terminó.
export function react(w, grid, v, tick) {
  const R = v.rite, e = R.who, L = adultsOf(w, v), m = mindOf(w, e), c = feOf(w, e)?.d.you ?? 0;
  if (R.self) { R.mood = 'accept'; feel(w, e, 'orgullo', 'se ofreció a su dios', tick, 900); }
  else { feel(w, e, 'miedo', 'lo eligieron para el sacrificio'.replace(/^lo/, F(w, e) ? 'la' : 'lo'), tick, 900); strain(w, e, 0.35); for (const [a, b] of Object.entries(R.votes)) if (b === e && w.has(+a, 'Person')) bond(w, e, +a, -0.35, false); }
  const near = L.filter(o => o !== e && (kin(w, o, e) || opinion(w, o, e) > 0.3)), stands = near.filter(o => { const z = mindOf(w, o), l = mine(w, o, v)?.how; return z.bold * 0.7 + (kin(w, o, e) ? 0.4 : 0) + opinion(w, o, e) * 0.35 + (R.kid ? 0.25 : 0) - (l === 'fear' ? 0.3 : l === 'faith' ? 0.45 : 0) - (R.self ? 0.35 : 0) + luck(o, tick, 974) > 0.72; });
  const yes = L.filter(o => o !== e && mine(w, o, v) && mine(w, o, v).how !== 'no');
  if (!R.self) {
    if (R.kid) { const mom = w.get(e, 'Family')?.mother, P = L.filter(o => tieWord(w, o, e) === 'hijo' && (o === mom || !L.includes(mom)) && (mine(w, o, v)?.how !== 'faith' || (feOf(w, o)?.d.you ?? 0) * 0.8 + luck(o, tick, 978) < 0.75)).sort((a, b) => (F(w, b) ? 1 : 0) - (F(w, a) ? 1 : 0))[0]; if (P != null && !v.trek) { (v.banish ??= []).push({ who: P, fled: true, by: null }); R.by = [P]; return 'fled'; } }
    else if (0.6 * m.bold + 0.35 * m.active - 0.35 * c + luck(e, tick, 975) > 0.36 && !v.trek) { (v.banish ??= []).push({ who: e, fled: true, by: null }); return 'fled'; }
  }
  if (stands.length >= 2 && stands.length * 2 >= yes.length) { R.by = stands; return 'stopped'; }
  if (!R.self) { const H = near.filter(o => mine(w, o, v)?.how !== 'faith').sort((a, b) => opinion(w, b, e) - opinion(w, a, e))[0]; R.mood = H != null && 0.5 + 0.4 * opinion(w, H, e) + (kin(w, H, e) ? 0.3 : 0) + luck(H, tick, 976, 0.5) > 0.72 ? 'hide' : 0.7 * c + 0.2 * m.nervous + luck(e, tick, 977) > 0.5 ? 'accept' : 'beg'; if (R.mood === 'hide') R.by = [H]; }
  R.phase = 'wait'; return null;
}

// ---- cómo termina ----
const END = {
  refused: () => 'Se negaron a darte una vida', nobody: () => 'Nadie se animó a nombrar a nadie: no te van a dar una vida', fled: R => (R.kid ? `${R.by?.[0] != null && R.parent ? R.parent : 'La familia'} se lleva lejos a ${R.name} antes que dejar que pase` : `${R.name} se escapa del pueblo para salvarse`), hidden: R => `Escondieron a ${R.name}, y nadie dice dónde`,
  stopped: R => `${R.guards} se pusieron adelante: nadie se lleva a ${R.name}`, spared: R => (R.name ? `Perdonaste a ${R.name}` : 'Ya no pedís una vida'), done: R => `${R.name} dio su vida por vos`, off: R => `Al final no pasó nada${R.name ? ` con ${R.name}` : ''}`,
};
function close(w, grid, v, how, tick) {
  const R = v.rite, L = adultsOf(w, v), G = L.map(e => [e, mine(w, e, v)]).filter(x => x[1]), yes = G.filter(x => x[1].how !== 'no').map(x => x[0]), e = R.who; tally(grid, 'vidaFin:' + how); v.rite = null;
  if (R.by?.length) { R.parent = w.has(R.by[0], 'Person') ? nameOf(w, R.by[0]) : null; R.guards = R.by.slice(0, 3).filter(o => w.has(o, 'Person')).map(o => first(w, o)).join(', ').replace(/, ([^,]*)$/, ' y $1'); }
  v.rited = { at: R.at, end: tick, how, name: R.name, kid: R.kid, self: R.self, yes: yes.length, no: G.length - yes.length, text: END[how](R) }; log(v, tick, v.rited.text);
  if (how === 'refused' || how === 'nobody' || how === 'stopped' || how === 'hidden') for (const [o, l] of G) { const q = fe(w, o); if (q.view < 0) q.view = Math.round(q.view * 700) / 1000; if (l.how !== 'faith') nudge(w, o, 'you', -0.08); strain(w, o, -0.08); }   // le dijeron que no a su dios, y siguen vivos
  const on = e != null && w.has(e, 'Person'), votes = Object.entries(R.votes ?? {}).filter(([, b]) => b === e).map(([a]) => +a).filter(a => w.has(a, 'Person'));
  if (how !== 'done' && on) for (const a of votes) for (const o of L) if (o !== a && kin(w, o, e)) bond(w, o, a, -0.25, false);
  return { v, e: on ? e : null, how, text: v.rited.text, R };
}
// Quien juega lo perdona, o se arrepiente de haberlo pedido.
export function spareLife(w, grid, v, tick) {
  const R = v?.rite; if (!R) return { ok: false, text: 'Eso ya pasó' }; const e = R.who, L = adultsOf(w, v), named = e != null && here(w, e, v), r = close(w, grid, v, 'spared', tick);
  for (const o of L) { if (!feOf(w, o)?.life || feOf(w, o).life.at !== R.at) continue; const dear = named && (o === e || kin(w, o, e) || opinion(w, o, e) > 0.35); see(w, o, named ? (dear ? 0.5 : 0.25) : 0.12); if (dear) nudge(w, o, 'you', 0.2); strain(w, o, dear ? -0.35 : -0.1); if (named) feel(w, o, 'alegria', o === e ? 'su dios le perdonó la vida' : `su dios perdonó a ${R.name}`, tick, 800); }
  if (named) witnessed(v, `el perdón a ${R.name}`, 1, L.length, tick); return { ok: true, text: r.text, named, e: named ? e : null };
}
// En el altar, cuando ya rezaron todos. La luz y el sonido los pone main.js.
export function giveLife(w, grid, v, tick) {
  const R = v.rite, e = R.who, L = adultsOf(w, v).filter(o => o !== e), k = R.kid ? 2 : 1, p = { ...w.get(e, 'Position') }, saw = L.map(o => [o, mine(w, o, v)?.how ?? 'no', kin(w, o, e), opinion(w, o, e)]), votes = Object.entries(R.votes ?? {}).filter(([, b]) => b === e).map(([a]) => +a);
  const r = close(w, grid, v, 'done', tick), h = w.get(e, 'Health'); h.hp = 0; h.cause = 'sacrificio'; (v.rites ??= []).push(tick); if (v.rites.length > 8) v.rites.shift(); v.fear = clamp((v.fear ?? 0) + 0.15 * k, 0, 1);
  for (const [o, how, near, op] of saw) {
    const dear = near ? 1 : Math.max(0, op), z = mindOf(w, o), pain = (0.12 + 0.55 * dear + (how === 'no' ? 0.18 : how === 'fear' ? 0.08 : R.kid ? 0.12 : -0.08)) * k * (R.self && how === 'faith' ? 0.6 : 1); see(w, o, -pain); strain(w, o, Math.min(0.5, 0.08 + pain * 0.6));
    if (dear > 0.35 || R.kid) { for (const a of votes) if (a !== o && w.has(a, 'Person')) bond(w, o, a, -0.3 * k * Math.max(0.3, dear), false); }
    if (dear > 0.35 && z.nervous < z.bold + 0.2) { nudge(w, o, 'you', -0.3 * k * dear); feel(w, o, 'enojo', `su dios se llevó a ${R.name}`, tick, 1200); } else if (how === 'faith' && !R.kid) { nudge(w, o, 'you', 0.05); feel(w, o, 'tristeza', `despidió a ${R.name} en el altar`, tick, 500); } else feel(w, o, how === 'faith' ? 'tristeza' : 'miedo', R.kid ? `era un chico: no se perdona lo de ${R.name}` : `no se olvida de lo de ${R.name}`, tick, 900);
    if (pain > 0.22) fe(w, o).lost = { at: tick, name: R.name, kid: R.kid || undefined, k: Math.round(Math.min(1, pain) * 100) / 100 };
  }
  witnessed(v, `la vida de ${R.name}`, -1, L.length, tick); return Object.assign(r, { x: p.x, y: p.y });
}
// Las ganas de irse que le quedaron (settlers.js, por worship.js).
export const scarred = (w, e, tick) => { const l = feOf(w, e)?.lost; return l && tick - l.at < 8 * TPD ? 0.35 * l.k * (1 - (tick - l.at) / (8 * TPD)) : 0; };

// ---- el paso del tiempo ----
export function riteSystem(w, grid, root, tick) {
  const news = []; if (!root || tick % 20 !== 15) return news; const h = hourOf(tick);
  for (const v of allVillages(root)) {
    const R = v.rite; if (!R) continue; const L = adultsOf(w, v), t = tick - R.at;
    if (v.evac || altarOf(w, v) == null || t > 3 * TPD || (R.who != null && !here(w, R.who, v))) { news.push(close(w, grid, v, 'off', tick)); continue; }
    if (R.phase === 'think') {
      const late = t > 0.3 * TPD; for (const e of L) if (e % 5 === (tick / 20 | 0) % 5 && !mine(w, e, v) && (hears(w, e) || late) && !w.get(e, 'Brain').asleep && !w.get(e, 'Brain').mad?.z) weigh(w, grid, v, e, tick);   // los que lo sintieron lo cuentan, y al rato lo sabe todo el pueblo
      if (t < 0.5 * TPD || h < 8 || h > 15) continue; const G = L.map(e => mine(w, e, v)).filter(Boolean), yes = L.filter(e => mine(w, e, v) && mine(w, e, v).how !== 'no'); if (G.length * 3 < L.length * 2 && t < 1.5 * TPD) continue;
      if (yes.length * 2 <= G.length) { news.push(close(w, grid, v, 'refused', tick)); continue; } if (!choose(w, grid, v, yes, tick)) { news.push(close(w, grid, v, 'nobody', tick)); continue; }
      const end = react(w, grid, v, tick); if (end) { news.push(close(w, grid, v, end, tick)); continue; }
      news.push({ v, e: R.who, chosen: true, text: R.self ? `${R.name} se ofreció para el sacrificio` : `Eligieron a ${R.name} para el sacrificio. Hasta el atardecer lo podés perdonar`.replace('lo podés', F(w, R.who) ? 'la podés' : 'lo podés') }); log(v, tick, news.at(-1).text.split('. ')[0]); continue;
    }
    if (R.phase === 'wait') { if (h < 17 || h > 20) continue; if (R.mood === 'hide') { if (hash(R.who, R.at, 978) < 0.6) { news.push(close(w, grid, v, 'hidden', tick)); continue; } R.mood = 'beg'; R.found = true; } R.phase = 'walk'; R.day++; R.since = tick; R.pray = 0; continue; }
    if (R.phase === 'walk') {
      const J = w.get(R.who, 'Brain').job; if (J?.type === 'Rite' && J.here) { R.pray += 20; if (R.pray >= 160) news.push(giveLife(w, grid, v, tick)); } else if (h > 21.5 || h < 12) { if (R.day >= 2) news.push(close(w, grid, v, 'off', tick)); else R.phase = 'wait'; }
    }
  }
  return news;
}
// ¿Va al altar? El elegido, los que aceptaron, y los que lo quieren, para despedirlo.
export function riteJob(w, v, e, tick) {
  const R = v.rite; if (!R || R.who == null) return null; if (R.mood === 'hide' && R.who === e) return 'hide'; if (R.phase !== 'walk') return null; if (R.who === e) return 'go'; const l = mine(w, e, v)?.how;
  return l === 'faith' || (l === 'fear' && e % 3) || kin(w, e, R.who) || opinion(w, e, R.who) > 0.45 ? 'go' : null;
}

// ---- en palabras ----
const names3 = (w, E) => `${E.slice(0, 3).map(e => first(w, e)).join(', ')}${E.length > 3 ? ` y ${E.length - 3} más` : ''}`;
// Para la ficha «Rezos»: cómo va, o lo último que pasó.
export function riteView(w, v, tick) {
  const R = v.rite, now = [], Z = v.rited; if (!R) return { now, was: Z && tick - Z.end < 6 * TPD ? ['skull', Z.text, 'La última vez que pediste una vida:'] : null };
  const G = adultsOf(w, v).map(e => [e, mine(w, e, v)?.how]), by = k => G.filter(x => x[1] === k).map(x => x[0]), put = (i, E, d) => E.length && now.push([i, names3(w, E), d]);
  if (R.who != null) {
    const f = F(w, R.who), votes = Object.values(R.votes ?? {}).filter(o => o === R.who).length; now.push(['star', R.self ? `${R.name}, porque quiso` : `${R.name}, ${votes > 1 ? `${f ? 'la' : 'lo'} nombraron ${votes}` : `${f ? 'la' : 'lo'} nombró uno`}`, R.self ? 'Se ofreció:' : 'Eligieron a:']);
    now.push(R.mood === 'accept' ? ['calm', 'lo acepta', 'Cómo está:'] : R.mood === 'hide' ? ['see', `${names3(w, R.by ?? [])} lo tiene escondido`.replace(' lo ', f ? ' la ' : ' lo '), 'Cómo está:'] : ['tense', R.found ? 'lo encontraron, y ruega que lo perdonen'.replace(/\blo /g, f ? 'la ' : 'lo ') : `ruega que ${f ? 'la' : 'lo'} perdonen`, 'Cómo está:']); now.push(['home', R.phase === 'walk' ? 'van para el altar' : 'al atardecer', 'Cuándo:']);
  } else now.push(['think', 'lo están pensando; contestan en medio día', 'Pediste una vida:']);
  put('heart', by('faith'), 'Aceptan por fe:'); put('tense', by('fear'), 'Aceptan por miedo:'); put('self', by('no'), 'No quieren:'); return { now, who: R.who ?? null, name: R.who != null ? first(w, R.who) : null, stop: true };
}
export function lifeRow(w, e, tick) {
  const q = feOf(w, e), l = q?.life, x = q?.lost; if (x && tick - x.at < 8 * TPD) return ['skull', `no se olvida de ${x.name}`, 'El sacrificio:']; if (!l || tick - l.at > 4 * TPD) return null;
  return [l.how === 'no' ? 'self' : l.how === 'fear' ? 'tense' : 'heart', l.how === 'no' ? 'dijo que no' : l.how === 'fear' ? 'aceptó por miedo' : 'aceptó por fe', 'Pediste una vida:'];
}
export function riteThought(w, v, e, tick) {
  const q = feOf(w, e), R = v?.rite, l = q?.life; if (R?.who === e) return R.self ? 'Lo hago por todos. No tengo miedo.' : R.mood === 'accept' ? 'Si tiene que ser así, que sea.' : R.mood === 'hide' ? 'Que no me encuentren. Por favor.' : 'No quiero. Alguien que me ayude.';
  if (q?.lost && tick - q.lost.at < 2 * TPD && tick % 900 < 350) return q.lost.kid ? 'Era un chico. ¿Cómo pudimos?' : `Extraño a ${q.lost.name.split(' ')[0]}. ¿Valió la pena?`;
  if (!R || l?.at !== R.at || tick % 900 > 400) return null; return l.how === 'no' ? 'Un dios que pide eso no es bueno.' : l.how === 'fear' ? 'Si no le damos lo que pide, ¿qué nos va a hacer?' : 'Si lo pide, será por algo.';
}
