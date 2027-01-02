// La caja del pueblo: quién hace las monedas, qué parte queda para quien gobierna, los impuestos y en qué se gastan. Lo pidió el dueño (31 dic): «quien hace las monedas el estado no es mejor [...]?»
// y «Construye una economía solidad investiga todo». Aprobó esta etapa el mismo día.
// · Primero las monedas las hace cualquiera que tenga metal (coinage.js). Una noche quienes gobiernan proponen hacerlas ellos y cobrar impuestos, y solo queda si a más de la mitad le conviene (backs).
// · Desde ahí hay un acuñador por pueblo (v.minter), que lo es porque quiere. El que tiene metal se lo deja, si le parece bien, y le vuelve hecho monedas menos una parte (cut).
// · Cada mañana cada uno pone una parte de las monedas que tiene por encima de lo que se perdona (free). Algunos las esconden, y a veces los descubren.
// · Lo juntado va a la caja, que paga a soldados, sanadores y constructores (wages, en economy.js) y ayuda al que no tiene nada (aid). Una parte puede quedar para quien manda (keep): depende de cómo es
//   y de cómo se gobierna. Cada dos días lo vuelven a pensar: con la caja llena o la gente enojada bajan los impuestos, si quien manda escucha.
// Las monedas nunca se crean ni se pierden acá: solo cambian de dueño.
// De la vida real: en la Edad Media los comerciantes llevaban su metal a la casa de moneda y casi todos los príncipes se quedaban con una parte (economics.utoronto.ca/public/workingPapers/tecipa-355.pdf).
//   Pisístrato, tirano de Atenas, cobraba entre el 5 y el 10 % de la cosecha y con eso les prestaba a los campesinos pobres (en.wikipedia.org/wiki/Pisistratus). Los números los decidimos nosotros.
// cap.coin.law = { at, yes, of, tax, cut, keep, free, key: con qué gobierno se pensó, n: cuántas veces cambió } · cap.lawNo: cuándo no quisieron
// v.minter: quién las hace en ese pueblo · v.levy = { day, got, out: lo que fue para quien manda, dodge: cuántos no pagaron, aid }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { skill } from './skills.js';
import { nameOf } from './family.js';
import { opinion, bond } from './social.js';
import { feel } from './feelings.js';
import { deciders, freeWay, headIn, voiceOf } from './polity.js?v=920';
import { usesCoins } from './coinage.js?v=920';
import { acct, capOf, cash, coins, foodOf, freeIn, give, live, log, mine, note, nudge } from './economy.js?v=920';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), grown = (w, e) => lifeStage(w, e) !== 'young', temper = (w, e) => w.get(e, 'Person')?.temper;
const works = (w, L) => L.filter(e => w.has(e, 'Soldier') || w.has(e, 'Healer') || w.get(e, 'Brain').task === 'builder').length;
const lawOf = v => { const cap = capOf(v); return usesCoins(cap) ? cap.coin.law ?? null : null; };
// Lo que piensa de los que mandan: el promedio de los que deciden. El que manda está conforme consigo.
const likes = (w, e, J) => J.reduce((n, o) => n + (o === e ? 0.6 : opinion(w, e, o)), 0) / Math.max(1, J.length);

// ¿Esconde lo suyo? Vale para el tributo y para los impuestos. rate: con impuestos altos se anima más gente.
export const evades = (w, v, e, R, rate = 0.25) => { const m = mindOf(w, e); return 0.45 * opinion(w, e, R) + 0.4 * m.nervous + 0.2 * m.social + 0.3 * (v.fear ?? 0) + 0.35 < 0.55 * m.bold + (rate - 0.25) * 0.8; };

// ---- las reglas ----
// Cuánto pone el que decide: cómo es, a cuántos hay que pagarles, cómo viene la caja y cuánto escucha a los que se quejan.
function terms(w, v, L, box) {
  const J = deciders(w, v).filter(e => live(w, e)), H = headIn(v), D = J.length ? J : L, k = v.polity?.k, own = !freeWay(k), jobs = works(w, L), sour = L.filter(e => likes(w, e, D) < -0.1).length / L.length, avg = f => D.reduce((n, e) => n + f(e), 0) / D.length;
  const greed = e => (temper(w, e) === 'tirano' ? 1 : temper(w, e) === 'generoso' ? 0 : 0.3 + 0.3 * (1 - mindOf(w, e).social)), hear = e => (temper(w, e) === 'tirano' ? 0.2 : 1), need = Math.min(0.05, 0.015 * jobs) - (box > L.length * 1.5 ? 0.05 : 0);
  const r = v => Math.round(v * 100) / 100, g = avg(greed), one = H != null && live(w, H) ? greed(H) : g;
  return { tax: r(clamp(0.04 + 0.16 * g + need - 0.08 * avg(e => hear(e) * sour), 0, 0.3)), cut: r(clamp(0.08 + 0.26 * g - 0.08 * avg(e => hear(e) * sour), 0, 0.4)), free: Math.round(4 - 4 * (own ? g : g * 0.4)),
    keep: r(k === 'rich' ? 0.5 : own ? 0.75 * one : one > 0.8 ? 0.15 : 0), key: `${k}:${own && k !== 'rich' ? H : ''}` };
}
// ¿Le conviene a este? Monedas parejas y gente paga para cuidar y curar, contra lo que le van a sacar. El asustado también dice que sí.
const backs = (w, v, e, J, T, L) => { const m = mindOf(w, e), poor = cash(v, e) <= T.free; return 0.3 + 0.18 * m.social + m.nervous * (0.16 + 0.3 * (v.fear ?? 0) + (J.length === 1 && temper(w, J[0]) === 'tirano' ? 0.2 : 0)) + 0.35 * likes(w, e, J) - 0.18 * m.bold + (works(w, L) ? 0.08 : 0) + (poor ? 0.06 : -0.8 * T.tax) - 0.4 * T.cut - 0.2 * T.keep + 0.24 * (hash(e, v.coin.at, 838) - 0.5) + (J.length < L.length && J.includes(e) ? 0.25 : 0) > 0.36; };
// Una vez por noche, en la capital. L: los grandes de todo el reino.
export function mintLaw(w, cap, L, tick) {
  if (!usesCoins(cap) || !cap.coin.made || L.length < 4) return; const store = w.get(cap.storage, 'Inventory'), box = freeIn(cap, store, 'coin'), T = terms(w, cap, L, box), J = deciders(w, cap).filter(e => live(w, e)), P = cap.coin.law, who = voiceOf(cap) === 'El líder' && headIn(cap) != null && live(w, headIn(cap)) ? nameOf(w, headIn(cap)) : voiceOf(cap);
  if (!P) {
    if (!J.length || !cap.polity || tick - cap.coin.at < TPD * 0.8 || tick - (cap.lawNo ?? -1e9) < 3 * TPD) return; let yes = L.filter(e => backs(w, cap, e, J, T, L)).length;
    if (yes * 2 <= L.length) { for (const k of ['tax', 'cut', 'keep']) T[k] = Math.round(T[k] * 50) / 100; yes = L.filter(e => backs(w, cap, e, J, T, L)).length; }   // si no quieren, ofrece cobrar la mitad (más adelante puede subirlos)
    if (yes * 2 <= L.length) { cap.lawNo = tick; return log(cap, tick, `${who} quiso hacer las monedas y cobrar impuestos, pero solo les convenció a ${yes} de ${L.length}: cada uno sigue haciendo las suyas`, true); }
    cap.coin.law = { at: tick, yes, of: L.length, ...T, n: 0 }; log(cap, tick, `Desde hoy las monedas las hace el pueblo, no cada uno: lo propuso ${who} y les pareció bien a ${yes} de ${L.length}. ${taxText(T)}`, true); return findMinter(w, cap, L.filter(e => (w.get(e, 'Home')?.village ?? 0) === (cap.id ?? 0)), J, tick);
  }
  if (tick - P.at < 2 * TPD && P.key === T.key) return; const up = T.tax - P.tax, was = P.key; P.at = tick; P.key = T.key; P.keep = T.keep; P.free = T.free; P.cut = T.cut;
  if (Math.abs(up) < 0.02 && was === T.key) return; P.tax = T.tax; P.n++;
  if (Math.abs(up) >= 0.02) { log(cap, tick, `${who} ${up > 0 ? 'subió' : 'bajó'} los impuestos. ${taxText(P)}`, true); for (const e of L) if (!J.includes(e) && cash(cap, e) > P.free) for (const o of J) bond(w, e, o, up > 0 ? -0.05 - 0.05 * mindOf(w, e).bold : 0.04, false); }
}
const per = x => (x < 0.03 ? 'casi nada' : `${Math.max(1, Math.round(x * 100))} de cada 100`);
const taxText = T => (T.tax < 0.01 ? 'Por ahora no cobran impuestos' : `Cada mañana ponen ${per(T.tax)}${T.free ? `, y al que tiene ${T.free} o menos no le cobran` : ''}`);

// ---- el acuñador ----
// Se lo piden al que mejor se da maña y mejor los quiere; el que no quiere, dice que no. Si nadie quiere, esperan.
function findMinter(w, v, L, J, tick) {
  if (L.includes(v.minter) && live(w, v.minter) && lifeStage(w, v.minter) !== 'young') return; const old = v.minter; v.minter = null;
  const will = e => 0.3 + 0.25 * mindOf(w, e).active + 0.3 * likes(w, e, J) + 0.2 * skill(w, e, 'build') + 0.1 * hash(e, Math.floor(tick / TPD), 839) - (w.has(e, 'Soldier') || w.has(e, 'Healer') ? 0.2 : 0) - (J.includes(e) ? 0.25 : 0);   // el que gobierna prefiere que lo haga otro
  const e = L.filter(o => will(o) > 0.42).sort((a, b) => will(b) - will(a))[0]; if (e == null) return;
  v.minter = e; feel(w, e, 'orgullo', 'le confiaron las monedas del pueblo', tick, TPD / 4); log(v, tick, `${nameOf(w, e)} aceptó hacer las monedas del pueblo${old != null ? ', en lugar de quien las hacía' : ''}`);
}
// Quién le deja su metal para que se lo haga monedas: el que más tiene, si la parte que le sacan le parece bien. Sin reglas del pueblo, nadie: cada uno hace las suyas.
export function brings(w, v, e, k) {
  const P = lawOf(v); if (!P || v.minter !== e) return null; let b = null;
  for (const s in v.own ?? {}) { const o = +s; if (o === e || !(mine(v, o, k) > 0) || (b != null && mine(v, o, k) <= mine(v, b, k)) || !live(w, o)) continue; if (0.5 + 0.4 * opinion(w, o, e) + 0.15 * mindOf(w, o).social - 1.3 * P.cut > 0.25) b = o; }
  return b;
}
// Reparte n monedas recién hechas con metal de src: una parte para el pueblo, unas pocas para el que las hizo y el resto para el dueño del metal. Ya están en el almacén; lo que no se anota es de la caja.
export function mintShare(w, v, src, e, n, pieces, tick) {
  const P = lawOf(v), cut = P ? Math.min(n - pieces, Math.round(n * P.cut)) : 0, fee = src !== e ? pieces : 0, rest = n - cut - fee; if (fee) give(v, e, 'coin', fee); give(v, src, 'coin', rest);
  if (cut) { give(v, src, 'coin', cut); toState(w, v, P, src, cut); } if (src !== e) { note(w, src, tick, 'mint', e, coins(rest)); bond(w, src, e, 0.02, false); }
}
// De uno a la caja. Lo de quien manda se separa ahí mismo, entero de a una moneda.
function toState(w, v, P, e, n) {
  give(v, e, 'coin', -n); const H = headIn(v), R = P.key.startsWith('rich') ? (v.polity?.seats ?? []).filter(o => live(w, o) && w.get(o, 'Home')?.village === w.get(e, 'Home')?.village) : H != null && live(w, H) ? [H] : []; if (!R.length || !P.keep) return 0;
  v.keepRest = (v.keepRest ?? 0) + n * P.keep; const q = Math.min(n, Math.floor(v.keepRest)); v.keepRest -= q; for (let i = 0; i < q; i++) give(v, R[i % R.length], 'coin', 1); return q;
}

// ---- cada mañana ---- (la llama econSystem justo antes de pagar)
export function levy(w, v, L, store, tick) {
  const P = lawOf(v); if (!P) { v.minter = null; return; }
  const cap = capOf(v), J = deciders(w, cap).filter(e => live(w, e)), G = L.filter(e => grown(w, e)), H = headIn(v), day = Math.floor(tick / TPD), T = { day, got: 0, out: 0, dodge: 0, aid: 0 }; findMinter(w, v, G, J, tick);
  for (const e of G) {
    if (e === H && !freeWay(cap.polity?.k)) continue;                     // un rey no se cobra a sí mismo; uno votado, sí
    const A = acct(v, e), over = cash(v, e) - P.free; if (over <= 0 || !P.tax) continue; const due = over * P.tax + (A.levy ?? 0), n = Math.min(over, Math.max(0, Math.round(due))), R = H ?? J[0];
    if (R != null && e !== R && evades(w, v, e, R, P.tax + 0.15)) {
      T.dodge++; if (hash(e, day, 840) > 0.3) { A.levy = 0; continue; }     // esconde las monedas, y casi siempre no se nota
      const q = Math.min(cash(v, e), Math.ceil(over * P.tax * 2)); T.out += toState(w, v, P, e, q); T.got += q; A.levy = 0; bond(w, R, e, -0.06, false); bond(w, e, R, -0.05, false); note(w, e, tick, 'dodge', R, coins(q)); nudge(w, e, 'market', -0.02); continue;
    }
    A.levy = Math.round((due - n) * 1000) / 1000; if (!n) continue; T.out += toState(w, v, P, e, n); T.got += n; note(w, e, tick, 'levy', null, coins(n));
    if (R != null && e !== R && P.tax > 0.12) bond(w, e, R, -0.02 - 0.03 * mindOf(w, e).bold, false);
  }
  // Con lo que sobra en la caja, ayudan al que no tiene ni comida ni monedas. Lo hace un consejo o un votado; un rey, según cómo es.
  const D = J.length ? J : G, kind = D.reduce((n, e) => n + mindOf(w, e).social + (temper(w, e) === 'generoso' ? 0.4 : temper(w, e) === 'tirano' ? -0.5 : 0), 0) / Math.max(1, D.length); let left = freeIn(v, store, 'coin') - works(w, G);
  if (kind > 0.4) for (const e of G) { if (left < 2) break; if (foodOf(v, e) > 0 || cash(v, e) > 0 || acct(v, e).c > 0) continue; give(v, e, 'coin', 2); left -= 2; T.aid++; note(w, e, tick, 'aid', null, coins(2)); if (H != null && H !== e) bond(w, e, H, 0.06, false); }
  v.levy = T;
}

// ---- en palabras ----
export function taxRows(w, v, cap, tick) {
  const C = cap.coin; if (!C) return []; const P = lawOf(v); if (!P) return C.made ? [['coin', 'cada uno que tenga metal', 'Las hace:']] : [];
  const T = v.levy, H = headIn(v), rows = [['plan', v.minter != null && live(w, v.minter) ? nameOf(w, v.minter) : 'todavía nadie: falta quien quiera', 'Las hace:'], ['scroll', P.tax < 0.01 ? 'no cobran' : `${per(P.tax)} por día${P.free ? `; al que tiene ${P.free} o menos, nada` : ''}`, 'Impuestos:'], ['chest', `${per(P.cut)} de las nuevas`, 'Se queda el pueblo:']];
  if (P.keep) rows.push(['crown', P.key.startsWith('rich') ? 'los que gobiernan se quedan con la mitad' : `${H != null && live(w, H) ? nameOf(w, H) : 'quien manda'} se queda con ${per(P.keep)}`, 'De lo que juntan:']);
  if (T && tick - T.day * TPD < 2 * TPD) rows.push(['chest', [T.got ? `juntaron ${coins(T.got)}` : 'no juntaron nada', T.dodge && `${T.dodge} ${T.dodge === 1 ? 'escondió lo suyo' : 'escondieron lo suyo'}`, T.aid && `ayudaron a ${T.aid}`].filter(Boolean).join(', '), 'La última vez:']);
  return rows;
}
