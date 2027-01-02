// Lo que quien juega le propone a un pueblo desde las fichas de Civilizaciones (ui/topic-card.js). Cada uno lo piensa y contesta; decide el pueblo y puede decir que no.
// Regla del dueño (1 ene): nada se cambia a la fuerza, y una propuesta sola no cambia el sistema de gobierno. Por eso acá nunca se llama a `settle` ni a `change`:
//   gobierno y economía: el que dice que sí queda con un poco más de ganas (leanTo), y lo resuelven ellos en sus noches de siempre, con las reglas de polity.js (v861) y economy.js.
//   creencias: cada uno decide por sí mismo. Una fiesta sale solo si después alguien la quiere hacer.    noticias: le cree o no a la voz, y cada uno decide si se calla.
//   jefe de los soldados: votan los soldados, y el propuesto tiene que querer.
//   v.offer = { t: tema, k: qué, x: noticia o persona, name, at, until, n: cuántas antes, who: { persona: { yes, why, think, wait, out } }, told, yes, all, res }   v.offers = las anteriores
// El gobierno y la economía se le proponen a la capital: contesta la gente de todo el reino. El modelo son los pedidos (plea.js).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { clamp } from '../core/math.js';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { opinion } from './social.js';
import { allVillages } from './kingdoms.js';
import { capitalOf, townsOf } from './realm.js?v=947';
import { rulerOf } from './peoples.js?v=947';
import { adultsOf } from './orders.js?v=947';
import { humOf, tally } from './brawl.js?v=947';
import { rulesWill } from './own-call.js?v=947';
import { madOf } from './mad.js';
import { faithOf } from './whisper.js?v=947';
import { BUSY } from './plea.js?v=947';
import { freeWay, ideaOf, leanTo, WAYS } from './polity.js?v=947';
import { FORMS, formOf, ideaOf as econIdea, leanTo as econLean, owned } from './economy.js?v=947';
import { creed, feOf, fe, nudge, tolerance } from './faith.js?v=947';
import { altars, feastSoon, flock } from './worship.js?v=947';
import { askHush, newsView, tellTruth } from './tidings.js?v=947';
import { captainOf, nameCaptain, soldiersOf } from './discipline.js?v=947';

const DECIDE = 0.7 * TPD, SOLDIERS = 3, first = (w, e) => nameOf(w, e).split(' ')[0], REALM = new Set(['gov', 'econ']);
const FAITHS = {
  you: { icon: 'star', say: 'Crean en mí', note: 'Cada uno decide en qué cree. Al que ya tiene su dios le cuesta más, y al que no confía en la voz también.' },
  respect: { icon: 'pals', say: 'Respeten a todos', note: 'El que acepta, por unos días se pelea menos con el que cree distinto.' },
  feast: { icon: 'bread', say: 'Hagan una fiesta', note: 'Si la mayoría quiere, la hacen una de estas tardes: hace falta que alguien la organice, comida de sobra y que no llueva.' },
};
const RACE_CHIEF = { orc: 'Los orcos eligen a su jefe por las hazañas: no se vota', dwarf: 'Los enanos juran seguir a uno de los suyos: no escuchan propuestas de afuera', elf: 'Los elfos lo hablan entre ellos hasta que nadie se opone', alien: 'Los aliens se turnan: no se vota', neander: 'Los neandertales siguen a quien más caza trae: no se vota' };
const home = (root, v, t) => (REALM.has(t) ? capitalOf(root, v) : v);
const folkFor = (w, root, v, t) => (REALM.has(t) ? townsOf(root, v.id ?? 0).flatMap(o => adultsOf(w, o)) : t === 'chief' ? soldiersOf(w, v) : adultsOf(w, v));

// Primero lo que más le gusta a esa gente.
const byTaste = (L, list, f) => { const S = L.map(f), n = k => S.reduce((a, s) => a + s[k], 0); list.sort((a, b) => n(b.k) - n(a.k)); };
// Qué se le puede proponer a ese pueblo sobre ese tema: { list: [{ k, x, icon, say, note }], none: por qué no hay nada }.
export function offersFor(w, root, v0, t, x = null, folk = []) {
  const v = home(root, v0, t), L = folkFor(w, root, v, t), list = []; let none = '';
  if (!v.center) return { list, none: 'Todavía no armaron su campamento: primero dejalos instalarse' };
  if (t === 'gov') {
    const now = v.polity?.k, gods = {}; for (const e of L) { const k = creed(w, e).k; if (k) gods[k] = (gods[k] ?? 0) + 1; } const one = Math.max(0, ...Object.values(gods)) * 2 > L.length;
    for (const k in WAYS) if (k !== now && (k !== 'god' || one) && (k !== 'rich' || owned(v)) && (k !== 'parl' || now === 'crown')) list.push({ k, icon: WAYS[k].icon, say: WAYS[k].name, note: `${WAYS[k].how}. ${now ? 'Con tu propuesta sola no cambia: a los que les guste les van a quedar más ganas, y si son muchos y les dura varias noches, lo cambian ellos' : 'Todavía no eligieron: lo que les propongas lo pueden tener en cuenta cuando lo hablen'}.` });
    byTaste(L, list, e => ideaOf(w, e, v, L.length).s);
  } else if (t === 'econ') {
    if (!v.polity) none = 'Primero tienen que decidir quién los guía'; else for (const k in FORMS) if (k !== formOf(v) || !v.econ) list.push({ k, icon: FORMS[k].icon, say: FORMS[k].name, note: `${FORMS[k].how}. A los que les guste les van a quedar más ganas. Lo resuelven ellos, cuando se juntan a la noche.` }); byTaste(L, list, e => econIdea(w, e, v).s);
  } else if (t === 'faith') {
    for (const k in FAITHS) if (k !== 'feast' || altars(w).some(a => (w.get(a, 'Structure').village ?? 0) === (v.id ?? 0) && w.get(a, 'Structure').lv > 0)) list.push({ k, ...FAITHS[k] });
  } else if (t === 'news') {
    const F = (v.talk ?? []).find(q => String(q.id) === String(x)); if (F) { const q = newsView(w, F, folk); if (q.made != null || q.wrong || (q.out.length && !F.d.no)) list.push({ k: 'truth', x: F.id, icon: 'see', say: 'Contarles la verdad', note: 'El que confía en la voz se entera de lo que pasó de verdad. El que no, sigue creyendo lo suyo.' }); if (q.knows && q.out.length) list.push({ k: 'hush', x: F.id, icon: 'calm', say: 'Que no la repitan', note: 'El que acepta no se la cuenta a nadie más.' }); }
  } else if (v.race) none = RACE_CHIEF[v.race] ?? ''; else {
    const C = captainOf(w, v), R = rulerOf(w, v), can = L.filter(e => e !== C && e !== R); if (L.length < SOLDIERS) none = `Hacen falta ${SOLDIERS} soldados para elegir a uno`; else if (!can.length) none = 'No hay otro soldado para proponer';
    else for (const e of can.slice(0, 8)) list.push({ k: 'chief', x: e, icon: 'sword', say: nameOf(w, e), note: `Lo votan los soldados y hace falta más de la mitad. ${first(w, e)} también tiene que querer.${C != null ? ` Si gana, ${first(w, C)} deja de mandar.` : ''}` });
  }
  return { list, none };
}

// ---- proponerlo ----
export function propose(w, grid, root, v0, t, k, x, tick, folk) {
  const v = home(root, v0, t), O = offersFor(w, root, v0, t, x, folk).list.find(q => q.k === k && String(q.x ?? '') === String(x ?? '')); if (!O) return { ok: false, text: 'Eso ya no se puede proponer' };
  if (v.offer && !v.offer.told) return { ok: false, text: 'Todavía están pensando lo último que les propusiste' };
  if (v.offer) keep(v); const n = (v.offers ?? []).filter(q => q.t === t && tick - q.at < 3 * TPD).length;
  v.offer = { t, k, x: O.x ?? null, say: O.say, at: tick, until: tick + DECIDE, n, who: {} }; for (const e of folkFor(w, root, v, t)) hear(w, v, e, tick); tally(grid, 'propuesta'); return { ok: true, text: '' };
}
function keep(v) { const P = v.offer; (v.offers ??= []).push({ t: P.t, say: P.say, at: P.at, yes: P.yes, all: P.all }); if (v.offers.length > 8) v.offers.shift(); v.offer = null; }
function hear(w, v, e, tick) { const b = w.get(e, 'Brain'); v.offer.who[e] = b.trade || b.envoy || v.caravan?.trader === e ? { out: 'está de viaje' } : { yes: null, think: tick + 60 + Math.floor((hash(e, tick, 941) + 1 - mindOf(w, e).bold) * 220) }; }

// Lo piensa: si le gusta a él, cuánto cree en la voz, quién se lo toma cómo, y cuántas veces les propusieron cosas.
export function judge(w, root, v, P, e, tick) {
  const b = w.get(e, 'Brain'), m = mindOf(w, e), faith = faithOf(w, { e }), no = [], yes = [], n = w.get(e, 'Needs'); let s = 0.5 + (faith - 0.5) * 0.45 + (hash(e, Math.floor(P.at / 100), 942) - 0.5) * 0.16;
  const add = (d, why) => { s += d; (d > 0 ? yes : no).push([Math.abs(d), why]); };
  if (madOf(b, tick) || w.get(e, 'Mood')?.break) add(-9, 'está pasando un mal momento'); if (n.hunger < 0.25) add(-0.15, 'tiene hambre y no está para eso'); if (P.n > 1) add(-0.1 * (P.n - 1), 'ya les propusieron demasiadas cosas');
  if (v.race) add(-0.08, 'los suyos no hacen caso a voces de afuera');
  if (P.t === 'gov') {
    const N = Object.keys(P.who).length, I = ideaOf(w, e, v, N), now = v.polity?.k, g = I.s[P.k] - (now ? I.s[now] : I.s[I.k]); add(g > 0 ? 0.1 + g : g * 0.55, g > 0 ? 'le gusta más que lo que tienen' : now ? I.k === now ? 'prefiere seguir como están' : `preferiría ${WAYS[I.k].want}` : `prefiere ${WAYS[I.k].want}`);
    if (now && !freeWay(now) && rulerOf(w, v) === e) add(-0.35, 'no quiere dejar de mandar');
  } else if (P.t === 'econ') {
    const I = econIdea(w, e, v), now = v.econ?.k, g = I.s[P.k] - (now ? I.s[now] : I.s[I.k]); add(g > 0 ? 0.1 + g : g * 0.8, g > 0 ? 'le conviene más' : now && I.k === now ? 'prefiere seguir como están' : `preferiría ${FORMS[I.k].want}`);
  } else if (P.t === 'faith') {
    const C = creed(w, e), view = feOf(w, e)?.view ?? 0;
    if (P.k === 'you') { if (C.k === 'you') add(0.5, 'ya cree en vos'); else if (C.k) add(-0.15 - 0.4 * C.c, 'tiene su dios y no lo cambia'); else add(0.02 + 0.35 * view, view > -0.05 ? 'le impresionó escuchar la voz' : 'no cree sin haber visto nada'); if (view < -0.15) add(view * 0.5, 'te tiene miedo'); }
    else if (P.k === 'respect') { const T = tolerance(w, e) - 0.35; add(T, T > 0 ? 'cree que cada uno puede pensar lo suyo' : 'no aguanta a los que creen distinto'); }
    else { add((m.social - 0.4) * 0.7, m.social > 0.4 ? 'tiene ganas de juntarse' : 'no le gustan las fiestas'); if (!C.k) add(-0.12, 'no le reza a nadie'); if (v.lowFood === 2) add(-0.4, 'falta comida'); }
  } else if (P.t === 'news') {
    const F = (v.talk ?? []).find(q => q.id === P.x), q = F && newsView(w, F, [e]); if (P.k === 'truth') { if (F?.d.made === e) add(-0.6, 'lo inventó y no lo va a reconocer'); else add((faith - 0.38) * 0.6, faith > 0.38 ? 'le cree a la voz' : 'no le cree a la voz'); }
    else { add(-(m.social - 0.45) * 0.6, m.social > 0.45 ? 'no se puede quedar callado' : 'no es de andar contando'); if (F.d.who === e || F.d.wth === e) add(0.3, 'prefiere que no se hable de eso'); }
  } else {
    const C = captainOf(w, v), X = +P.x; if (X === e) { const r = (rulesWill(w, e) - 0.42) * 2; add(r > 0 ? 0.3 + r : r - 0.2, r > 0 ? 'tiene ganas de mandar' : 'no quiere mandar a nadie'); }
    else { const a = opinion(w, e, X), c = C == null || C === X ? 0 : C === e ? 0.5 : opinion(w, e, C) + 0.06, g = a - c; s += (mindOf(w, X).bold - 0.45) * 0.25; add(C === e ? -0.35 : g * 0.9, C === e ? 'no quiere dejar de mandar' : g > 0 ? a > 0.1 ? `aprecia a ${first(w, X)}` : `le parece bien ${first(w, X)}` : C != null && C !== X ? `prefiere a ${first(w, C)}` : `no confía en ${first(w, X)}`); }
  }
  let pull = 0, big = 0, pal = null; for (const [o, q] of Object.entries(P.who)) if (+o !== e && q.yes != null) { const d = opinion(w, e, +o) * (q.yes ? 0.1 : -0.1); pull += d; if (opinion(w, e, +o) > 0.2 && Math.abs(d) > Math.abs(big)) { big = d; pal = +o; } }
  pull = clamp(pull, -0.15, 0.15); if (Math.abs(pull) > 0.04 && pal != null && big * pull > 0) add(pull, `piensa igual que ${first(w, pal)}`); else s += pull;
  if (faith > 0.6) yes.push([(faith - 0.5) * 0.45, 'confía en la voz']); else if (faith < 0.4) no.push([(0.5 - faith) * 0.45, 'desconfía de la voz']);
  const top = L => L.sort((a, c) => c[0] - a[0])[0]?.[1]; return s > 0.5 ? { yes: true, s, why: top(yes) ?? 'le pareció bien' } : { yes: false, s, why: top(no) ?? 'no le convence' };
}
// Lo que le queda al que dijo que sí. Al que dijo que no, nada.
function moved(w, root, v, P, e, tick) {
  if (P.t === 'gov') leanTo(w, e, P.k); else if (P.t === 'econ') econLean(w, e, P.k); else if (P.k === 'you') nudge(w, e, 'you', 0.25); else if (P.k === 'respect') fe(w, e).calm = tick + 5 * TPD;
  else if (P.k === 'truth') tellTruth(w, root, v, P.x, e, tick); else if (P.k === 'hush') askHush(w, P.x, e);
}
const votes = P => { const L = Object.values(P.who).filter(q => q.out == null); return { all: L.length, yes: L.filter(q => q.yes).length, no: L.filter(q => q.yes === false).length }; };
function finish(w, root, v, P, tick) {
  const { yes: n, all } = votes(P), most = n * 2 > all;
  if (P.t === 'gov') return !n ? 'Siguen como están' : v.polity ? 'No cambia por eso solo: a los que les gustó les quedaron más ganas. Si llegan a ser muchos y les dura varias noches, lo cambian ellos' : 'Lo van a tener en cuenta cuando se junten a elegir';
  if (P.t === 'econ') return !n ? 'Siguen como están' : 'Lo resuelven ellos cuando se juntan a la noche';
  if (P.k === 'you') return n ? `${n === 1 ? 'Una persona cree' : `${n} creen`} un poco más en vos` : 'Cada uno sigue creyendo en lo suyo';
  if (P.k === 'respect') return n ? 'Por unos días van a discutir menos por lo que creen' : 'Todo sigue igual';
  if (P.k === 'feast') return most ? feastSoon(w, v, tick) ? 'La hacen una de estas tardes, si alguien la organiza y hay comida' : 'Quieren, pero les falta juntar más gente que crea en lo mismo' : 'No hay fiesta: no quiso la mayoría';
  if (P.k === 'truth') return n ? 'Los que te creyeron ya saben lo que pasó' : 'Nadie te creyó';
  if (P.k === 'hush') return n ? 'Los que aceptaron no se lo cuentan a nadie más' : 'Van a seguir contándolo';
  const X = +P.x, C = captainOf(w, v); if (!w.has(X, 'Soldier') || rulerOf(w, v) === X) return `${P.say} ya no puede`; if (!P.who[X]?.yes) return `${P.say} no quiere mandar a los soldados`;
  if (soldiersOf(w, v).length < SOLDIERS) return 'Ya no quedan soldados suficientes para elegir a uno'; if (C === X) return `${P.say} ya manda: lo eligieron los propios soldados mientras tanto`; if (!most) return C != null ? `Los soldados se quedan con ${nameOf(w, C)}` : 'No juntó los votos'; nameCaptain(w, v, X, tick); return `Desde hoy manda ${P.say}`;
}

// Cada 10 pasos. Devuelve lo que hay para contar: [{ v, text }].
export function offerSystem(w, grid, root, tick) {
  const out = []; if (tick % 10 !== 5 || !root) return out;
  for (const v of allVillages(root)) {
    const P = v.offer; if (!P) continue; if (P.told) { if (tick - P.told > 1.5 * TPD) keep(v); continue; }
    const L = folkFor(w, root, v, P.t), here = new Set(L); for (const e in P.who) if (!here.has(+e)) delete P.who[e]; if (!L.length) { v.offer = null; continue; }
    for (const e of L) {
      if (!P.who[e]) hear(w, v, e, tick); const q = P.who[e], b = w.get(e, 'Brain'); if (q.out != null || q.yes != null || tick < q.think) continue;
      const wait = b.asleep || b.inside ? 'sleep' : BUSY.has(b.job?.type) || w.get(e, 'Mover')?.aloft || b.canoe != null ? 'busy' : null; if (wait) { q.wait = wait; continue; } delete q.wait;
      if (P.k === 'hush' && !newsView(w, (v.talk ?? []).find(f => f.id === P.x) ?? { id: P.x, d: {}, k: 'x' }, [e]).knows) { q.out = 'no sabe de qué le hablan'; continue; }
      const A = judge(w, root, v, P, e, tick); q.yes = A.yes; q.why = A.why; humOf(b).offer = { t: P.t, say: P.say, at: tick, yes: A.yes, why: A.why }; if (A.yes) moved(w, root, v, P, e, tick);
    }
    const V = votes(P); if (V.yes + V.no < V.all && tick < P.until) continue;
    for (const q of Object.values(P.who)) if (q.out == null && q.yes == null) q.out = 'no llegó a contestar';
    const T = votes(P); P.told = tick; P.yes = T.yes; P.all = T.all; P.res = finish(w, root, v, P, tick);
    out.push({ v, text: `Les propusiste «${P.say}»: ${!T.yes ? 'nadie quiso' : T.yes === T.all ? 'todos dijeron que sí' : `${T.yes} de ${T.all} ${T.yes > 1 ? 'dijeron' : 'dijo'} que sí`}. ${P.res}` });
  }
  return out;
}

// ---- en palabras ----
// Cómo va la propuesta de ese tema, en renglones: { say, text, tone, rows }.
export function offerView(w, root, v0, t) {
  const v = home(root, v0, t), P = v.offer, past = (v.offers ?? []).filter(q => q.t === t).slice(-4).reverse().map(q => ['scroll', q.yes ? `${q.yes} de ${q.all} ${q.yes > 1 ? 'dijeron' : 'dijo'} que sí` : 'nadie quiso', `Día ${Math.floor(q.at / TPD) + 1}, ${q.say}:`]), other = P && P.t !== t && !P.told ? P.say : null; if (!P || P.t !== t) return { past, other };
  const V = votes(P), by = { yes: {}, no: {} }, wait = [], out = {}; for (const [e, q] of Object.entries(P.who)) { const n = nameOf(w, +e); if (q.out != null) (out[q.out] ??= []).push(n); else if (q.yes == null) wait.push([n, q.wait]); else (by[q.yes ? 'yes' : 'no'][q.why] ??= []).push(n); }
  const names = L => (L.length > 4 ? `${L.slice(0, 3).join(', ')} y ${L.length - 3} más` : L.join(', ').replace(/, ([^,]*)$/, (q, z) => ` ${/^h?[ií]/i.test(z) ? 'e' : 'y'} ${z}`)), sorted = B => Object.entries(B).sort((a, b) => b[1].length - a[1].length), rows = [];
  for (const [why, L] of sorted(by.yes)) rows.push(['heart', names(L), `Sí, ${why}:`]); for (const [why, L] of sorted(by.no)) rows.push(['tense', names(L), `No, ${why}:`]);
  for (const [k, text] of [['sleep', 'Duerme, lo piensa al despertar:'], ['busy', 'En un apuro, lo piensa después:'], [undefined, 'Lo está pensando:']]) { const L = wait.filter(q => q[1] === k).map(q => q[0]); if (L.length) rows.push(['think', names(L), L.length > 1 ? text.replace('Duerme, lo piensa', 'Duermen, lo piensan').replace('lo piensa después', 'lo piensan después').replace('Lo está', 'Lo están') : text]); }
  for (const why in out) rows.push(['shield', names(out[why]), `${why[0].toUpperCase()}${why.slice(1)}:`]);
  return { say: P.say, busy: !P.told, tone: !P.told ? 'think' : P.yes * 2 > P.all ? 'yes' : 'no', text: P.told ? `${P.yes ? `${P.yes} de ${P.all} ${P.yes > 1 ? 'dijeron' : 'dijo'} que sí` : 'Nadie quiso'}. ${P.res}` : V.yes + V.no ? `Lo están pensando: ${V.yes} que sí y ${V.no} que no` : 'Escucharon la voz y lo están pensando', rows, past };
}
export const offerThought = (w, e, tick) => { const P = w.get(e, 'Brain').hum?.offer; return P && tick - P.at < 0.15 * TPD ? `Una voz nos propuso «${P.say}». ${P.yes ? 'A mí me parece bien.' : 'A mí no me convence.'}` : ''; };
export const offerText = (w, e, tick) => { const P = w.get(e, 'Brain')?.hum?.offer; return P && tick - P.at < 2 * TPD ? `La voz les propuso «${P.say}» y dijo que ${P.yes ? 'sí' : 'no'}: ${P.why}.` : ''; };
