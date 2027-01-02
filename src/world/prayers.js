// Los rezos y tu fama. Lo pidió el dueño (1 ene): ver qué te pide cada uno, decidir si respondés, y ser un dios benevolente o perverso según lo que hacés, sin un botón para elegirlo.
// · Pide el que cree en alguien y necesita algo de verdad: que llueva, comida, curarse, que se cure uno suyo, que no vuelva una fiera, o un poco de paz. El que no cree en nadie, si está muy mal, a veces
//   prueba igual: «si hay alguien ahí». Lo que le piden a otro dios no te lo piden a vos.
// · Cumplido o no, lo mira cada uno con lo que ve: si se le dio y cuándo. No saben si fuiste vos. El curioso puede pensar que fue casualidad.
// · Si no pasa nada, uno sigue confiando, otro cree que hizo algo mal, otro duda, otro se enoja y otro le reza a otro dios. Al que te quiere le cuesta más enojarse.
// · La fama es de cada pueblo: la suma de lo que piensa su gente (fe.view). El que no vio nada se forma una idea cuando otro se lo cuenta.
// De la vida real: el enojo con Dios es común, también entre creyentes, y es más fuerte en el que piensa que lo hizo a propósito o lo abandonó (Exline y otros, 2011, pubmed 21219078).
//   Cuánto pesa cada cosa lo decidimos nosotros.
// fe.pray = { k: a quién, for, who: por quién, beast: qué fiera, at, until, air: prueba sin creer, said: ya se arrodilló, hand: cuándo respondiste vos }   fe.prayed = { k, for, who, name, ok, how, at }
// village.holy = [{ at, t: qué te vieron hacer, v: bueno o malo, n: cuántos lo vieron }]     village.heard = { yes, no }: los que te pidieron y sintieron que los escuchaste, y los que no
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { roofOver } from './indoors.js';
import { aName, mindOf, perceives } from '../ai/mind.js';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { tieWord } from './life.js?v=912';
import { adultsOf } from './orders.js?v=912';
import { tally } from './brawl.js?v=912';
import { FARM, fieldOwner } from './farm.js';
import { BERRY_MAX } from './grid.js?v=912';
import { whisper } from './whisper.js?v=912';
import { offeringView } from './offerings.js?v=912';
import { zealTownRow } from './zealot.js?v=912';
import { patience, treatRows } from './devotion.js?v=912';
import { riteView } from './sacrifice.js?v=912';
import { blind, creed, fe, feOf, foldOf, godById, godsOf, nudge } from './faith.js?v=912';

const F = (w, e) => w.get(e, 'Sex')?.sex === 'F', vid = v => v?.id ?? 0, r3 = v => Math.round(v * 1000) / 1000, luck = (e, t, k) => (hash(e, t, k) - 0.5) * 0.3;
const first = (w, e) => nameOf(w, e).split(' ')[0], stress = (w, e) => w.get(e, 'Mood')?.stress ?? 0, live = (w, e) => e != null && w.has(e, 'Health') && !w.has(e, 'Carcass') && w.get(e, 'Health').hp > 0;
const see = (w, e, x) => { const q = fe(w, e); if (x < 0 && blind(w, e, 'you')) return; q.view = r3(clamp((q.view ?? 0) + x, -1, 1)); };
const TIE = { hijo: ['su hijo', 'su hija'], padre: ['su papá', 'su mamá'], pareja: ['su pareja', 'su pareja'], hermano: ['su hermano', 'su hermana'] };

// Lo que se pide. days: cuánto esperan una respuesta.   icon: dibujo   btn: lo que hacés si respondés
export const ASKS = {
  rain: { icon: 'water', days: 2, btn: 'Hacer que llueva', does: 'Llueve en todo el mundo hasta mañana a la mañana.' },
  food: { icon: 'fruit', days: 1.2, btn: 'Que madure la comida', does: 'Las matas de bayas y lo sembrado que tenga cerca maduran de golpe. La comida la tiene que juntar igual.' },
  sick: { icon: 'heal', days: 1.5, btn: 'Curar', does: 'Se le va la enfermedad de golpe.' },
  kin: { icon: 'heart', days: 1.5, btn: 'Curar', does: 'Se le va la enfermedad de golpe.' },
  beast: { icon: 'life:wolf', days: 0.7, btn: 'Espantarlo', does: 'El animal se va lejos del pueblo. No se lastima, y más adelante puede volver.' },
  peace: { icon: 'calm', days: 1, btn: 'Darle calma', does: 'Se le pasa la angustia. Lo que la causó sigue ahí.' },
};
// Qué pidió, en una frase: «que se cure su hijo Bruno».
export const askText = (w, q) => ({ rain: 'que llueva', food: 'comida', sick: 'curarse', peace: 'un poco de paz', beast: `que no vuelva ${beastName(q.beast)}` }[q.for] ?? `que se cure ${q.who != null && w.has(q.who, 'Person') ? `${TIE[q.tie]?.[F(w, q.who) ? 1 : 0] ?? 'alguien que quiere:'} ${first(w, q.who)}` : q.name ?? 'alguien que quiere'}`);
const met = (w, grid, e, P, tick) => (P.for === 'rain' ? grid.weather === 'rain' : P.for === 'food' ? w.get(e, 'Needs').hunger > 0.55 : P.for === 'sick' ? !w.has(e, 'Sick') : P.for === 'kin' ? live(w, P.who) && !w.has(P.who, 'Sick') : P.for === 'beast' ? (tick >= P.until || (P.hand != null && tick - P.hand > 500)) && !scares(w, e, P.beast, Math.max(P.hand ?? 0, P.at + 0.2 * TPD)) && !beastNear(w, e, P.beast, 14) : stress(w, e) < 0.4);

// La fiera que lo tiene con miedo: la última que vio y recuerda.
const FIERCE = new Set(['wolf', 'bear', 'lion', 'jaguar', 'caiman', 'boar', 'polar', 'gorilla', 'cobra', 'boa', 'dragon', 'elephant']);
const beastName = k => (k ? aName(k).replace(/^un /, 'el ').replace(/^una /, 'la ') : 'esa fiera');
const scares = (w, e, k, from) => (w.get(e, 'Brain').mem?.danger ?? []).filter(d => d.at > from && (k ? d.k === k : FIERCE.has(d.k))).sort((a, b) => b.at - a.at)[0] ?? null;
function beastNear(w, e, k, r) { const p = w.get(e, 'Position'); let best = null, d = r; for (const o of w.query('Species', 'Mover', 'Position', 'Health')) { if (w.get(o, 'Species').id !== k || w.has(o, 'Carcass')) continue; const q = w.get(o, 'Position'), x = Math.hypot(q.x - p.x, q.y - p.y); if (x < d) { d = x; best = o; } } return best; }

// Oír pasos no alcanza para saber si alguien está enfermo. Adentro se ven solo bajo el mismo techo.
function seesKin(w, e, o) {
  const b = w.get(e, 'Brain'), other = w.get(o, 'Brain');
  if (b.asleep || !other) return false;
  if (b.inside || other.inside) {
    const h = roofOver(w, e);
    return h != null && h === roofOver(w, o);
  }
  const p = w.get(e, 'Position'), q = w.get(o, 'Position');
  return !!p && !!q && perceives(w, e, o, Math.hypot(q.x - p.x, q.y - p.y), q, true) === 1;
}

// ---- pedir ----
const need = (w, grid, v, e, ill, tick) => {
  const n = w.get(e, 'Needs'), S = w.get(e, 'Sick'), D = scares(w, e, null, tick - 0.3 * TPD); let kin = null, far = 0;
  for (const o of ill) { if (o === e) continue; const t = tieWord(w, e, o), x = TIE[t] ? w.get(o, 'Sick').severity + (t === 'hijo' ? 0.3 : 0) : 0; if (x > far && seesKin(w, e, o)) { far = x; kin = { for: 'kin', who: o, tie: t, x: Math.min(1, 0.3 + x) }; } }
  const L = [kin, S && { for: 'sick', x: 0.25 + S.severity }, n.hunger < 0.4 && { for: 'food', x: 1 - n.hunger * 1.6 }, stress(w, e) > 0.55 && { for: 'peace', x: stress(w, e) * 0.8 }, D && { for: 'beast', beast: D.k, x: 0.25 + 0.3 * mindOf(w, e).nervous + 0.2 * D.w },
    (grid.dryDays ?? 0) >= 2 && grid.weather !== 'rain' && v.thirstyLand && ((w.get(e, 'Skills')?.farm ?? 0) > 0.05 || grid.dryDays > 5) && { for: 'rain', x: 0.3 + 0.08 * grid.dryDays }].filter(Boolean);
  return L.sort((a, b) => b.x - a.x)[0] ?? null;
};
function asks(w, grid, v, e, ill, tick) {
  const q = feOf(w, e); if (tick < (q?.askAt ?? 0)) return null; const N = need(w, grid, v, e, ill, tick); if (!N) return null;
  const c = creed(w, e), m = mindOf(w, e); let k = c.k, air = false;
  if (k) { if (c.c * 0.7 + 0.3 * m.nervous + 0.4 * N.x + luck(e, tick, 951) < 0.55) return null; }
  else { if (N.for === 'beast') N.x -= 0.1; if (N.x < 0.42 || 0.45 * N.x + 0.35 * m.nervous + 0.2 * (1 - m.curious) + luck(e, tick, 952) < 0.43) { fe(w, e).askAt = tick + TPD / 4; return null; } k = 'you'; air = true; }   // no cree en nadie, pero no sabe qué más hacer
  const P = fe(w, e).pray = { k, for: N.for, at: tick, until: tick + Math.round(ASKS[N.for].days * patience(w, e, k) * TPD) }; if (N.who != null) { P.who = N.who; P.tie = N.tie; P.name = first(w, N.who); } if (N.beast) P.beast = N.beast; if (air) P.air = true; tally(grid, 'pide:' + N.for); return P;
}

// ---- lo que pasó con lo que pidió ----
export function settlePrayer(w, grid, v, e, tick) {
  const q = feOf(w, e), P = q?.pray; if (!P) return; P.until ??= P.at + TPD;
  // La noticia de una muerte la trae farewell.js. Si no volvió a ver al familiar ni le avisaron,
  // se cumple el plazo sin inventar una respuesta ni cambiar la fe o la fama.
  const dead = P.for === 'kin' && w.get(e, 'Brain').dead?.includes(P.who) && !live(w, P.who);
  const unknown = P.for === 'kin' && !dead && !seesKin(w, e, P.who);
  const ok = !unknown && !dead && met(w, grid, e, P, tick);
  if (!ok && !dead && tick < P.until) return;
  const m = mindOf(w, e), you = P.k === 'you', c = q.d[P.k] ?? 0, view = q.view ?? 0; let how;
  if (unknown) how = 'unknown';
  else if (ok) {
    const quick = tick - P.at < 0.35 * TPD || (P.hand != null && tick - P.hand < 0.35 * TPD);   // de golpe, apenas lo pidió: cuesta más creer que fue de casualidad
    how = 0.5 * m.curious - 0.45 * c - (quick ? 0.3 : 0) + luck(e, tick, 953) > 0.12 ? 'chance' : 'heard';
    if (how === 'heard') { nudge(w, e, P.k, (quick ? 0.26 : 0.13) + (P.for === 'kin' ? 0.1 : 0)); if (you) see(w, e, quick ? 0.18 : 0.09); feel(w, e, 'alegria', you ? 'siente que alguien escuchó lo que pidió' : `cree que ${godById(P.k)?.name ?? 'su dios'} escuchó lo que pidió`, tick, 600); q.cold = 0; }
    else if (c > 0) nudge(w, e, P.k, 0.03);
  } else {
    const cold = q.cold = (q.cold ?? 0) + 1, other = you ? godsOf(vid(v)).concat(Object.keys(q.d).map(godById).filter(Boolean)).sort((a, b) => (q.d[b.id] ?? 0) - (q.d[a.id] ?? 0))[0] : null;
    const S = P.air ? { nobody: 1 } : blind(w, e, P.k) ? { keep: 1 } : { keep: 0.25 + 0.5 * c + 0.45 * Math.max(0, view) + 0.15 * m.social - 0.12 * cold - (dead ? 0.25 : 0) + luck(e, tick, 954), guilt: 0.1 + 0.6 * m.nervous + 0.25 * Math.max(0, -view) + luck(e, tick, 955), doubt: 0.2 + 0.5 * m.curious - 0.2 * c + 0.06 * cold + luck(e, tick, 956), anger: 0.05 + 0.55 * m.bold + (dead ? 0.35 : 0) - 0.3 * Math.max(0, view) + 0.06 * cold + luck(e, tick, 957), ...(other && { other: 0.1 + 0.6 * (q.d[other.id] ?? 0) + 0.25 * m.social + 0.08 * cold + luck(e, tick, 958) }) };
    how = Object.keys(S).reduce((a, b) => (S[b] > S[a] ? b : a));
    if (how === 'keep') nudge(w, e, P.k, 0.02); else if (how === 'guilt') { nudge(w, e, P.k, 0.03); if (you) see(w, e, -0.05); feel(w, e, 'tristeza', 'cree que no lo escucharon porque hizo algo mal', tick, 500); }
    else if (how === 'doubt') nudge(w, e, P.k, -0.12); else if (how === 'nobody') { if (c) nudge(w, e, 'you', -0.1); }
    else if (how === 'anger') { nudge(w, e, P.k, -0.18); if (you) see(w, e, dead ? -0.35 : -0.2); feel(w, e, 'enojo', dead ? `pidió por ${P.name} y nadie ayudó` : 'pidió ayuda y nadie contestó', tick, 600); }
    else { nudge(w, e, 'you', -0.15); nudge(w, e, other.id, 0.22); q.toGod = other.id; }
  }
  q.prayed = { k: P.k, for: P.for, who: P.who, tie: P.tie, name: P.name, beast: P.beast, ok, how, at: tick }; if (dead) q.prayed.dead = true; q.pray = null; q.askAt = tick + Math.round((0.5 + hash(e, tick, 959)) * TPD); tally(grid, `rezo:${how}`);
  if (you && !unknown) { const H = (v.heard ??= { yes: 0, no: 0 }); if (how === 'heard') H.yes++; else if (!ok) H.no++; }
}

// ---- responder ----
// Te pusiste a responderle a uno. cure: saca la enfermedad (main.js, el mismo Antídoto). Devuelve { ok, text, omen: qué ven los demás y dónde, rain }.
export function answerPrayer(w, grid, root, v, e, tick, { cure, rain }) {
  const P = feOf(w, e)?.pray; if (!P || P.k !== 'you' || !live(w, e)) return { ok: false, text: 'Eso ya no lo está pidiendo' }; const p = w.get(e, 'Position'), n = first(w, e);
  if (P.for === 'rain') { if (grid.weather !== 'rain') rain(); P.hand = tick; for (const o of adultsOf(w, v)) { const q = feOf(w, o)?.pray; if (q?.k === 'you' && q.for === 'rain') q.hand = tick; } return { ok: true, text: `Empieza a llover: lo que pidió ${n}` }; }
  if (P.for === 'food') { const c = ripen(grid, v, p); if (!c) return { ok: false, text: `Cerca de ${n} no hay matas ni nada sembrado que pueda madurar. Desde Terreno podés poner arbustos de bayas` }; P.hand = tick; return { ok: true, text: `Cerca de ${n} maduró la comida de golpe`, omen: 'ripe', x: c.x, y: c.y }; }
  if (P.for === 'beast') {
    const o = beastNear(w, e, P.beast, 40);
    if (o == null) { P.hand = tick; return { ok: true, text: `Cerca de ${n} ya no anda ${beastName(P.beast)}` }; }
    const q = w.get(o, 'Position'), [cx, cy] = v.center; let at = null, far = 0;
    for (let a = 0; a < 24; a++) for (const r of [26, 36]) { const x = Math.floor(q.x + Math.cos(a * 0.262) * r), y = Math.floor(q.y + Math.sin(a * 0.262) * r), d = Math.hypot(x - cx, y - cy); if (d > far && grid.inside(x, y) && grid.passable(x, y)) { far = d; at = [x, y]; } }
    if (!at) return { ok: false, text: `${beastName(P.beast)} no tiene adónde irse` };
    if (!whisper(w, grid, root, { e: o }, 'go', tick, at)) return { ok: false, text: 'No pudo oírte. Podés volver a intentarlo' };
    P.hand = tick;
    return { ok: true, text: `${beastName(P.beast)[0].toUpperCase()}${beastName(P.beast).slice(1)} se va lejos: lo que pidió ${n}`, omen: 'shoo', x: q.x, y: q.y };
  }
  if (P.for === 'peace') { const M = w.get(e, 'Mood'); if (M) { M.stress = Math.min(M.stress, 0.25); M.break = null; } P.hand = tick; return { ok: true, text: `${n} respira hondo: se le pasó la angustia`, omen: 'hush', x: p.x, y: p.y, who: e }; }
  const o = P.for === 'kin' ? P.who : e; if (!live(w, o) || !w.has(o, 'Sick')) return { ok: false, text: 'Ya no está enfermo' }; cure(o); if (w.has(o, 'Sick')) return { ok: false, text: 'A esa enfermedad no le hace nada' }; P.hand = tick;
  return { ok: true, text: o === e ? `${n} se curó de golpe` : `${first(w, o)} se curó de golpe: lo que pidió ${n}` };
}
// Madura lo que ya hay cerca: nunca aparece comida de la nada. Devuelve dónde, o null.
function ripen(grid, v, p) {
  const near = (i, r) => Math.hypot(i % grid.w - p.x, ((i / grid.w) | 0) - p.y) < r; let at = null, d = 1e9; const hit = i => { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, k = Math.hypot(x - p.x, y - p.y); if (k < d) { d = k; at = { x, y }; } };
  for (const i of grid.bushList) if (near(i, 16) && grid.berries[i] < BERRY_MAX - 1 && grid.grassMax(i) > 0 && !(grid.burnt?.[i] > 30) && !grid.map.rad?.[i]) { grid.berries[i] = BERRY_MAX; hit(i); }
  for (const i of grid.farmList) if (near(i, 24) && grid.farm[i] === FARM.SOWN && fieldOwner(grid, i) === vid(v)) { grid.farm[i] = FARM.RIPE; grid.growth[i] = 0; hit(i); }
  return at;
}

// ---- la fama ----
// Algo que hiciste y que ellos te atribuyen (faith.js, deed). n: cuántos del pueblo lo vieron así.
export function witnessed(v, text, good, n, tick) { const L = (v.holy ??= []), z = L.at(-1); if (z && z.t === text && tick - z.at < TPD / 2) { z.n = Math.max(z.n, n); z.at = tick; return; } L.push({ at: tick, t: text, v: good, n }); if (L.length > 10) L.shift(); }
export function fameOf(w, v) {
  const L = adultsOf(w, v), V = L.map(e => feOf(w, e)?.view ?? 0), all = L.length, good = V.filter(x => x > 0.12).length, bad = V.filter(x => x < -0.12).length, mean = all ? V.reduce((a, b) => a + b, 0) / all : 0;
  const k = !all || (good + bad) * 4 < all ? 'none' : Math.min(good, bad) * 4 >= all ? 'split' : mean > 0.3 ? 'loved' : mean > 0 ? 'good' : mean < -0.3 ? 'cruel' : 'feared'; return { k, mean, good, bad, all };
}
export const FAME = {
  none: ['think', 'Todavía no saben qué pensar de vos'], split: ['think', 'No se ponen de acuerdo: unos te quieren y otros te temen'], loved: ['heart', 'Para ellos sos un dios bueno: te quieren'], good: ['heart', 'Creen que sos más bueno que malo'],
  feared: ['tense', 'Te tienen desconfianza'], cruel: ['skull', 'Para ellos sos un dios perverso: te tienen miedo'],
};
// De charla en charla: el que te vio hacer algo cuenta cómo sos, y el otro se forma una idea. Le pesa más el que lo cuenta si confía en él, y menos si ya tiene la suya.
export function tellFame(w, e, o, trust, tick) {
  const q = feOf(w, e), x = q?.view ?? 0; if (Math.abs(x) < 0.2 || tick < (q.famed ?? 0) || lifeStage(w, e) === 'young') return null; const y = feOf(w, o)?.view ?? 0; if (Math.abs(x - y) < 0.15) return null;
  q.famed = tick + TPD / 3; see(w, o, (x - y) * 0.3 * trust * (1 - 0.5 * Math.abs(y)) * (1.2 - 0.5 * mindOf(w, o).curious)); return { t: 'fame', v: x > 0 ? 1 : -1 };
}

export function prayerSystem(w, grid, root, tick) {
  const news = []; if (!root || tick % 50 !== 30) return news; const turn = (tick / 50 | 0) % 8; let ill = null;
  for (const v of allVillages(root)) {
    if (!v.center) continue; if (turn === 0) v.thirstyLand = grid.farmList.some(i => grid.farm[i] === FARM.SOWN && fieldOwner(grid, i) === vid(v));
    ill ??= [...w.query('Sick', 'Person')].filter(e => live(w, e));
    for (const e of adultsOf(w, v)) {
      if (feOf(w, e)?.pray) { settlePrayer(w, grid, v, e, tick); continue; } if (e % 8 !== turn || w.get(e, 'Brain').asleep || w.get(e, 'Brain').mad?.z) continue;
      const P = asks(w, grid, v, e, ill, tick); if (P?.k === 'you' && tick - (v.prayNews ?? -1e9) > TPD / 2) { v.prayNews = tick; news.push({ v, e, text: `${nameOf(w, e)} te pide ${askText(w, P)}` }); }
    }
  }
  return news;
}

// ---- en palabras ----
const ago = (tick, at) => { const d = (tick - at) / TPD; return d < 0.15 ? 'recién' : d < 0.8 ? 'hace un rato' : d < 1.6 ? 'hace un día' : `hace ${Math.round(d)} días`; };
const left = (tick, P) => { const d = (P.until - tick) / TPD; return d < 0.35 ? 'ya casi no espera' : d < 0.9 ? 'espera una señal hoy' : 'todavía tiene paciencia'; };
const HOW = { unknown: 'todavía no tuvo noticias', heard: 'siente que lo escucharon', chance: 'se le dio, pero cree que fue casualidad', keep: 'no pasó nada, y sigue confiando', guilt: 'no pasó nada, y cree que hizo algo mal', doubt: 'no pasó nada, y ahora duda', anger: 'no pasó nada, y está con bronca', other: 'no pasó nada, y le empezó a rezar a otro dios', nobody: 'no pasó nada: cree que no hay nadie' };
const fix = (f, t) => (f ? t.replace(/\blo escuch/g, 'la escuch') : t);
export const prayedText = (w, e, q) => fix(F(w, e), HOW[q.how] ?? (q.ok ? HOW.heard : 'siente que nadie lo escuchó'));
// Los que te están pidiendo algo, primero el que menos puede esperar.
export const pleading = (w, v) => adultsOf(w, v).filter(e => feOf(w, e)?.pray?.k === 'you').sort((a, b) => (feOf(w, a).pray.until ?? 0) - (feOf(w, b).pray.until ?? 0));
// La ficha «Rezos» (ui/topic-card.js): { sum, asks, now, why, next }.
export function prayerTopic(w, grid, root, v, tick) {
  const G = adultsOf(w, v); if (!G.length) return null; const A = fameOf(w, v), L = pleading(w, v), now = [], why = [], next = [], gods = {}; let other = 0;
  for (const e of G) { const q = feOf(w, e)?.pray; if (q && q.k !== 'you') { other++; const g = godById(q.k)?.name; if (g) gods[g] = 1; } }
  const asks = L.map(e => { const P = feOf(w, e).pray, K = ASKS[P.for]; return { e, id: e, icon: P.for === 'beast' && P.beast ? `life:${P.beast}` : K.icon, title: `${nameOf(w, e)} pide ${askText(w, P)}`, sub: P.hand != null ? 'Ya respondiste: falta que lo note' : `Te lo pidió ${ago(tick, P.at)} · ${left(tick, P)}`, done: P.hand != null, btn: K.btn, does: K.does, kin: P.for === 'kin' ? P.who : null,
    note: P.air ? 'No cree en ningún dios. No sabe qué más hacer, y prueba por si alguien escucha.' : 'Cree en vos.', if: P.air ? 'Si se cumple, puede empezar a creer. Si no pasa nada, va a pensar que no hay nadie.' : 'Si se cumple, puede creer más en vos. Si no pasa nada, puede dudar, enojarse, culparse o seguir confiando: depende de cómo es.' }; });
  if (!asks.length) now.push(['calm', 'Ahora nadie te pide nada', '']); if (other) now.push(['star', `${other} ${other > 1 ? 'le piden' : 'le pide'} algo a ${Object.keys(gods).slice(0, 2).join(' y ') || 'otro dios'}`, 'A otros dioses:']);
  now.push([FAME[A.k][0], A.good || A.bad ? [A.good && `${A.good} de ${A.all} ${A.good > 1 ? 'te ven' : 'te ve'} con buenos ojos`, A.bad && `${A.bad} de ${A.all} ${A.bad > 1 ? 'te tienen' : 'te tiene'} miedo o bronca`].filter(Boolean).join(', y ') : 'nadie se hizo una idea', 'Tu fama:']); now.push(...zealTownRow(w, v), ...treatRows(w, v, tick));
  for (const z of (v.holy ?? []).slice(-4).reverse()) why.push([z.v > 0 ? 'heart' : z.v < 0 ? 'tense' : 'star', `${z.n} ${z.n > 1 ? 'creen que fuiste' : 'cree que fuiste'} vos`, `${z.t[0].toUpperCase()}${z.t.slice(1)}, ${ago(tick, z.at)}:`]);
  const was = G.filter(e => feOf(w, e)?.prayed?.k === 'you' && tick - feOf(w, e).prayed.at < 3 * TPD).sort((a, b) => feOf(w, b).prayed.at - feOf(w, a).prayed.at).slice(0, 4); for (const e of was) { const q = feOf(w, e).prayed; why.push([ASKS[q.for]?.icon ?? 'think', `${prayedText(w, e, q)}`, `${nameOf(w, e)} pidió ${askText(w, q)}:`]); }
  if (v.heard?.yes || v.heard?.no) why.push(['book', `${v.heard.yes} se ${v.heard.yes === 1 ? 'sintió escuchado' : 'sintieron escuchados'} y ${v.heard.no} no`, 'Desde el principio:']); if (!why.length) why.push(['think', 'Todavía no te vieron hacer nada', '']);
  next.push(['star', 'Bueno o malo no se elige: sale de lo que hacés. Cada uno lo ve a su manera y se lo cuenta a los demás', ''], ['think', 'También podés cumplir un pedido con los poderes de Divinidad, o no hacer nada', '']);
  return { sum: FAME[A.k][1], asks, now, why, next, want: offeringView(w, v, tick), rite: riteView(w, v, tick) };
}
// Lo que piensa el que acaba de pedir, o de recibir.
export function prayerThought(w, e, tick) {
  const q = feOf(w, e); if (!q) return null; const P = q.pray, Z = q.prayed;
  if (P && tick - P.at < 500) return P.air ? `Si hay alguien ahí arriba... ${P.for === 'kin' ? `que se cure ${P.name}` : P.for === 'food' ? 'necesito comida' : P.for === 'rain' ? 'que llueva' : P.for === 'sick' ? 'me quiero curar' : P.for === 'beast' ? `que no vuelva ${beastName(P.beast)}` : 'no doy más'}.` : null;
  if (!Z?.how || tick - Z.at > 600) return null; return { unknown: '¿Cómo estará?', heard: '¡Me escuchó!', chance: 'Qué suerte, justo cuando lo pedí.', keep: 'Por algo será. Yo sigo confiando.', guilt: '¿Qué habré hecho mal?', doubt: 'Pedí y no pasó nada. ¿Habrá alguien?', anger: 'Pedí ayuda y no le importó a nadie.', other: `Le voy a pedir a ${godById(q.toGod)?.name ?? 'otro dios'}.`, nobody: 'Lo sabía: ahí arriba no hay nadie.' }[Z.how];
}
