// El que volvió de la muerte (lo trae quien juega: world/revive.js) y lo que les pasa a los demás cuando lo ven. Nadie se entera por arte de magia:
// lo tiene que ver, o se lo tienen que contar en una charla (tellRisen, desde ai/human-mind.js). El que ni sabía que había muerto no nota nada.
// La gente decide según lo que lo quiere, su carácter y cómo murió:
//   'joy' (corre a abrazarlo; se le termina el duelo), 'fear' (no se le acerca por un día, y después se le pasa),
//   'awe' (cree que es una señal: va a verlo y se queda mirándolo) o 'doubt' (desconfía y lo mira de lejos: el rival, y el que se quedó con su lugar)
// Los animales de su especie: 'near' (se arrima a olerlo), 'shy' (se aparta) o 'calm'. Las criaturas chicas lo miran, y la nerviosa se asusta.
// reborn: { at, gone, cause, tomb, who, hugs } en el Brain o en la criatura que volvió.
// risen:  { [quién]: { st, at, how, done } } en los demás. Las tareas: ai/jobs/risen-jobs.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { mindOf, perceives } from '../ai/mind.js';
import { mindOfC, notices, attend, scared, dozing } from './critter-mind.js';
import { kindred } from '../data/cerdoli.js';
import { feel } from './feelings.js';
import { bond, opinion } from './social.js';
import { nameOf } from './family.js';

const LOOK = 10, SEE = 7, SEE_C = 4.5, LAST = 4 * TPD, FRESH = TPD / 2;     // cada cuánto se miran, hasta dónde, cuánto dura la novedad y (a los animales) cuánto les llama la atención
const KIN = new Set(['pareja', 'hijo', 'padre', 'hermano']);

const lists = new WeakMap();
function risen(w, grid) {
  let L = lists.get(grid);
  if (!L) {                                                                // partida recién abierta
    L = [];
    for (const e of w.query('Brain')) if (w.get(e, 'Brain').reborn) L.push({ e });
    for (const c of grid.critters ?? []) if (c.reborn) L.push({ c });
    lists.set(grid, L);
  }
  return L;
}
const holder = (w, o) => (o.e != null ? w.get(o.e, 'Brain') : o.c);
export const backOf = (w, x) => (typeof x === 'number' ? w.get(x, 'Brain') : x)?.reborn ?? null;
// Acaba de volver: los que estaban ahí lo vieron levantarse.
export function rose(w, grid, o, tick) {
  const L = risen(w, grid).filter(q => (o.e != null ? q.e !== o.e : q.c !== o.c)); L.push(o); lists.set(grid, L);
  if (o.e == null || !w.has(o.e, 'Person')) return;
  const p = w.get(o.e, 'Position');
  for (const e of w.query('Person', 'Brain', 'Health', 'Position')) {
    const q = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (e === o.e || b.asleep || b.inside) continue;
    if (Math.hypot(q.x - p.x, q.y - p.y) < SEE) { delete b.risen?.[o.e]; feelsPerson(w, grid, e, o.e, tick, 'lo vio levantarse'); }
  }
}

// ---- cada paso ----
// Devuelve { news, hugs } si pasó algo que contar.
export function risenSystem(w, grid, tick) {
  if (tick % LOOK) return null;
  const L = risen(w, grid); if (!L.length) return null;
  const out = { news: [], hugs: 0 }; let drop = false;
  for (const o of L) {
    const h = holder(w, o), B = h?.reborn;
    if (!B || (o.e != null ? !w.has(o.e, 'Health') : o.c.gone) || tick - B.at > LAST) { drop = true; continue; }
    if (B.hugs && !B.told) { B.told = 1; out.hugs++; }
    if ((o.e != null ? w.get(o.e, 'Mover')?.aloft : h.aloft) || h.inside || h.inDen) continue;
    if (o.c) critters(w, grid, o.c, tick); else if (w.has(o.e, 'Person')) people(w, grid, o.e, h, tick, out); else beasts(w, o.e, B, tick);
  }
  if (drop) lists.set(grid, L.filter(o => { const h = holder(w, o); return h?.reborn && (o.e != null ? w.has(o.e, 'Health') : !o.c.gone) && tick - h.reborn.at <= LAST; }));
  return out.news.length || out.hugs ? out : null;
}
const spot = (w, e) => w.get(e, 'Position');
const knew = (b, e) => !!b.dead?.includes(e);
function people(w, grid, e, h, tick, out) {
  const p = spot(w, e); let n = 0;
  for (const o of w.query('Person', 'Brain', 'Position')) {
    if (o === e || !w.has(o, 'Health')) continue;
    const b = w.get(o, 'Brain'), R = b.risen?.[e];
    if (R) {
      n++;
      if (R.st === 'fear' && tick - R.at > TPD * (0.6 + mindOf(w, o).nervous)) { const W = h.reborn.who; R.st = KIN.has(W?.ties?.[o]?.[0]) ? 'joy' : 'calm'; R.at = tick; delete R.done; }   // se le pasó el miedo
      continue;
    }
    if (!knew(b, e) || b.asleep || b.inside) continue;
    const q = spot(w, o), d = Math.hypot(q.x - p.x, q.y - p.y); if (d > SEE || !perceives(w, o, e, d, p)) continue;
    feelsPerson(w, grid, o, e, tick, 'lo vio vivo'); n++;
  }
  if (n >= 3 && !h.reborn.news) { h.reborn.news = 1; const f = w.get(e, 'Sex')?.sex === 'F'; out.news.push(f ? `Se corre la voz: ${nameOf(w, e)} estaba muerta y volvió` : `Se corre la voz: ${nameOf(w, e)} estaba muerto y volvió`); }
}
// Cómo lo toma una persona. how: cómo se enteró.
function feelsPerson(w, grid, e, o, tick, how) {
  const b = w.get(e, 'Brain'), B = w.get(o, 'Brain').reborn, W = B?.who, m = mindOf(w, e), M = w.get(e, 'Mood'), [rel] = W?.ties?.[e] ?? [null], like = opinion(w, e, o), kin = KIN.has(rel), name = nameOf(w, o), ruler = W?.rank && w.has(e, 'Leader') && !w.has(o, 'Leader');
  const S = {
    joy: (kin ? 1 : rel === 'amigo' ? 0.75 : 0.15 + 0.4 * Math.max(0, like)) + 0.25 * m.social,
    fear: 0.22 + 0.75 * m.nervous - 0.45 * m.bold + (B?.tomb ? 0.12 : 0) + (B?.gone > TPD ? 0.1 : 0) + (kin ? 0.1 : 0),
    awe: 0.05 + 0.45 * m.curious + 0.3 * hash(e, o, 931) + (W?.rank ? 0.1 : 0),
    doubt: ruler ? 1.1 : (rel === 'rival' ? 0.85 : 0.2) + 0.3 * m.bold - 0.3 * Math.max(0, like),
  };
  const top = Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a)), st = S[top] < 0.4 ? 'calm' : top;   // calm: se encoge de hombros
  (b.risen ??= {})[o] = { st, at: tick, how, ...(ruler ? { ruler: 1 } : {}) };
  const ks = Object.keys(b.risen); if (ks.length > 6) delete b.risen[ks.reduce((x, y) => (b.risen[y].at < b.risen[x].at ? y : x))];
  // ya no hay a quién llorar
  if (b.dead) b.dead = b.dead.filter(x => x !== o);
  if (b.saw?.e === o) b.saw = null;
  if (w.get(e, 'Grief')?.of === name) w.remove(e, 'Grief');
  if (M) { if (M.lostFriend === o) { M.lostFriend = null; M.lostSince = null; } M.stress = Math.max(0, Math.min(0.95, M.stress + { joy: -0.35, fear: 0.18, awe: -0.05, doubt: 0.08, calm: 0 }[st])); }
  bond(w, e, o, { joy: 0.25, fear: -0.12, awe: 0.12, doubt: -0.12, calm: 0.02 }[st], false);
  if (st !== 'calm') feel(w, e, ...{ joy: ['alegria', `volvió ${name}`], fear: ['miedo', `vio volver a ${name} de la muerte`], awe: ['curioso', `${name} volvió de la muerte`], doubt: [ruler ? 'miedo' : 'curioso', ruler ? `volvió ${name}, que tenía su lugar` : `no entiende cómo volvió ${name}`] }[st], tick, 500);
  b.risenSaid = st === 'calm' ? null : o; b.nextThink = Math.min(b.nextThink ?? tick, tick + 3);
  const E = (grid.eth ??= {}); E['volvio_' + st] = (E['volvio_' + st] ?? 0) + 1;
}
// En una charla: el que ya lo sabe se lo cuenta al que todavía lo llora. Devuelve lo que le dijo, o null.
export function tellRisen(w, grid, e, o, tick) {
  const b = w.get(e, 'Brain'), ob = w.get(o, 'Brain'); if (!b.risen) return null;
  for (const [k, R] of Object.entries(b.risen)) {
    const who = +k; if (who === o || tick - R.at > LAST || ob.risen?.[who] || !knew(ob, who) || !w.has(who, 'Person') || !w.has(who, 'Health')) continue;
    feelsPerson(w, grid, o, who, tick, `se lo contó ${nameOf(w, e)}`);
    return { t: 'back', who };
  }
  return null;
}
function beasts(w, e, B, tick) {
  if (tick - B.at > FRESH) return;
  const p = spot(w, e), id = w.get(e, 'Species').id, f = w.get(e, 'Family');
  for (const o of w.query('Species', 'Brain', 'Position')) {
    if (o === e || !w.has(o, 'Health') || w.has(o, 'Person') || !kindred(w.get(o, 'Species').id, id)) continue;
    const b = w.get(o, 'Brain'), q = spot(w, o), d = Math.hypot(q.x - p.x, q.y - p.y); if (b.risen?.[e] || b.asleep || d > SEE || !perceives(w, o, e, d, p)) continue;
    const m = mindOf(w, o), g = w.get(o, 'Family'), own = f?.mother === o || g?.mother === e || (f?.mother != null && f.mother === g?.mother), j = (hash(o, e, 932) - 0.5) * 0.2;
    const st = own || m.curious * 0.5 + m.social * 0.5 + j > 0.5 ? 'near' : m.nervous - m.bold * 0.5 + j > 0.3 ? 'shy' : 'calm';
    b.risen = { [e]: { st, at: tick } };
  }
}
function critters(w, grid, c0, tick) {
  if (tick - c0.reborn.at > FRESH) return;
  for (const c of grid.critters ?? []) {
    if (c === c0 || c.k !== c0.k || c.gone || c.away || !c.mi || c.risen === c0.e || Math.abs(c.x - c0.x) > SEE_C || Math.abs(c.y - c0.y) > SEE_C || dozing(c)) continue;
    const d = Math.hypot(c.x - c0.x, c.y - c0.y); if (d > SEE_C || !notices(w, c, { e: c0.e, x: c0.x, y: c0.y }, d, false)) continue;
    const m = mindOfC(c); c.risen = c0.e; c.risenAt = tick;
    if (m.nervous - m.bold * 0.5 > 0.35) scared(c, c0.x, c0.y, tick, null, 0.3); else { attend(c, c0.x, c0.y, tick, 90); c0.reborn.met = (c0.reborn.met ?? 0) + 1; }
  }
}
// Lo abrazaron, o lo olieron (jobs).
export function met(w, e, o, tick) {
  const b = w.get(e, 'Brain'), R = b.risen?.[o], B = w.get(o, 'Brain')?.reborn, n = w.get(o, 'Needs'), mine = w.get(e, 'Needs'); if (R) { R.done = 1; }
  for (const x of [n, mine]) if (x?.social != null) x.social = Math.min(1, x.social + 0.3);
  if (B) { if (w.has(e, 'Person')) { if (R?.st === 'joy') B.hugs = (B.hugs ?? 0) + 1; } else B.met = (B.met ?? 0) + 1; }
  if (w.has(e, 'Person') && R?.st === 'joy') { bond(w, e, o, 0.15); const p = spot(w, e), q = spot(w, o), M = w.get(o, 'Mood'); burst((p.x + q.x) / 2, p.y - 0.9, 'heart'); if (M) M.stress = Math.max(0, M.stress - 0.15); }
  const u = w.get(o, 'Brain'); if (u && w.has(o, 'Person') && !u.asleep) { const pp = spot(w, o); if (!w.get(o, 'Mover').path.length) pp.face = spot(w, e).x > pp.x ? 1 : -1; }
}

// ---- las ganas ---- (ai/utility.js)
// El que volvió: primero se queda parado, sin entender. Después, si es una persona, va a buscar a los suyos.
function wakes(w, e, b, o, tick, cur) {
  const B = b.reborn, t = tick - B.at; if (o.Flee > 0 || o.FleeFire > 0) return;
  if (t < 90 || cur === 'Dazed') { o.Dazed = 2.9; return; }
  const kin = B.who && t < TPD / 2 ? kinNow(w, e, B) : null;
  if (kin == null) { B.done = 1; return; }
  o.SeekKin = cur === 'SeekKin' ? 1.55 : 1.5;
}
export const kinNow = (w, e, B) => { let best = null, bd = 60; const p = spot(w, e); for (const k in B.who.ties) { if (!KIN.has(B.who.ties[k][0]) || !w.has(+k, 'Health') || w.get(+k, 'Brain')?.inside) continue; const q = spot(w, +k), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = +k; } } return best; };
export function risenScores(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), cur = b.job?.type; if (b.reborn && !b.reborn.done) wakes(w, e, b, o, tick, cur); if (!b.risen) return;
  if (b.asleep || b.inside || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.Protect > 0 || w.get(e, 'Livestock')?.led) return;
  if (cur === 'MeetRisen') { o.MeetRisen = 1.42; return; } if (cur === 'ShunRisen') { o.ShunRisen = 0.95; return; } if (cur === 'GazeRisen') { o.GazeRisen = 0.8; return; }
  if (tick < (b.risenBusy ?? 0)) return;
  const p = spot(w, e), person = w.has(e, 'Person'), n = w.get(e, 'Needs'), worn = n.hunger < 0.15 || (n.thirst ?? 1) < 0.12;
  for (const k in b.risen) {
    const R = b.risen[k], who = +k; if (tick - R.at > LAST || !w.has(who, 'Health') || w.get(who, 'Brain')?.inside) continue;
    const q = spot(w, who), d = Math.hypot(q.x - p.x, q.y - p.y);
    if ((R.st === 'fear' || R.st === 'shy') && d < 4.5) { o.ShunRisen = 0.85; b.risenWho = who; return; }
    if (R.done || worn) continue;
    if (R.st === 'joy' && d < 60) { o.MeetRisen = 1.35; b.risenWho = who; return; }
    if (R.st === 'near' && d < 10) { o.MeetRisen = 0.75; b.risenWho = who; return; }
    if ((R.st === 'awe' || R.st === 'doubt') && d < (R.how === 'lo vio levantarse' || R.how === 'lo vio vivo' ? 14 : 40)) { o.GazeRisen = 0.72; b.risenWho = who; return; }
  }
}

// ---- en palabras ----
const first = n => n.split(' ')[0];
const some = (e, tick, k) => hash(e, Math.floor(tick / 500), 933) < k;
export function risenThought(w, x, tick, fem) {
  const h = typeof x === 'number' ? w.get(x, 'Brain') : x, key = typeof x === 'number' ? x : x.e, person = typeof x === 'number' && w.has(x, 'Person'); if (!h) return '';
  const j = h.job?.type, B = h.reborn;
  if (j === 'SeekKin') return '¿Dónde están los míos? Tienen que saber que estoy bien.';
  if (j === 'MeetRisen' || j === 'ShunRisen' || j === 'GazeRisen') {
    const R = h.risen?.[h.risenWho], o = h.risenWho; if (!person) return j === 'MeetRisen' ? 'Estaba quieto y frío. ¿Es él? Huele a él.' : 'Ese no respiraba. No me acerco.';
    const n = first(nameOf(w, o)), f = w.get(o, 'Sex')?.sex === 'F';
    if (R) return j === 'MeetRisen' ? (f ? `¡${n}! ¡Estás viva!` : `¡${n}! ¡Estás vivo!`) : j === 'ShunRisen' ? `Yo vi a ${n} sin vida. Eso no puede ser.` : R.ruler ? `Volvió ${n}. ¿Y si ahora quiere su lugar?` : R.st === 'doubt' ? `¿De verdad es ${n}? Mejor miro desde acá.` : `${n} volvió. Alguien allá arriba nos escucha.`;
  }
  if (B && !h.asleep) {
    const t = tick - B.at;
    if (!person) return t < TPD / 8 ? 'Estaba todo oscuro y quieto. Ahora respiro otra vez.' : t < TPD && some(key, tick, 0.4) ? 'Me acuerdo de ese lugar. No vuelvo.' : '';
    if (t < TPD / 10) return B.tomb ? 'Me desperté bajo la tierra. ¿Cuánto tiempo pasó?' : 'Estaba todo oscuro... y de golpe, una luz.';
    if (t < 2 * TPD && some(key, tick, 0.4)) {
      const away = [...w.query('Person', 'Brain')].filter(e => w.get(e, 'Brain').risen?.[key]?.st === 'fear').length;
      return away > 1 && some(key, tick + 250, 0.5) ? (fem ? '¿Por qué se alejan? Soy la misma de siempre.' : '¿Por qué se alejan? Soy el mismo de siempre.') : B.hugs ? 'Pensé que no los iba a ver nunca más.' : 'Todavía me acuerdo de cómo se apagó todo.';
    }
  }
  if (person && h.risenSaid != null && some(key, tick + 100, 0.35)) {
    const R = h.risen?.[h.risenSaid]; if (!R || tick - R.at > 2 * TPD || !w.has(h.risenSaid, 'Person')) return '';
    const n = first(nameOf(w, h.risenSaid)), f = w.get(h.risenSaid, 'Sex')?.sex === 'F';
    return { joy: `Todavía no lo puedo creer: ${n} está acá.`, fear: `¿Y si lo que volvió no es ${n}?`, awe: `Si ${n} volvió, la muerte no es el final.`, doubt: R.ruler ? `Mientras ${n} ande por acá, no duermo tranquilo.` : `Nadie vuelve de ahí. Algo raro hay con ${n}.`, calm: f ? `${n} es la misma de siempre. Me asusté por nada.` : `${n} es el mismo de siempre. Me asusté por nada.` }[R.st] ?? '';
  }
  return '';
}
// Para la ficha del que volvió: [[dibujo, texto, etiqueta]].
export function risenRows(w, x, tick, howText, fem) {
  const B = backOf(w, x), key = typeof x === 'number' ? x : x.e; if (!B) return [];
  const ago = t => { const d = Math.round(t / TPD); return d < 1 ? 'menos de un día' : d === 1 ? '1 día' : `${d} días`; }, rows = [['skull', B.who ? howText(B.cause, fem) : B.cause === 'otra' ? 'no se sabe' : B.cause, 'Cómo murió:'], ['info', ago(B.gone), B.tomb ? 'Estuvo enterrado:' : 'Estuvo sin vida:']];
  if (!B.who) { if (B.met) rows.push(['pals', B.met === 1 ? 'uno de los suyos' : `${B.met} de los suyos`, 'Se arrimaron a verlo:']); return rows; }
  const by = { joy: [], fear: [], awe: [], doubt: [] };
  for (const e of w.query('Person', 'Brain')) { const R = w.get(e, 'Brain').risen?.[key]; if (R && by[R.st] && w.has(e, 'Health')) by[R.st].push(e); }
  const who = L => L.slice(0, 5).map(e => nameOf(w, e)).join(', ') + (L.length > 5 ? ` y ${L.length - 5} más` : '');
  for (const [k, ic, t] of [['joy', 'heart', 'Se alegran de que haya vuelto:'], ['fear', 'tense', 'Le tienen miedo:'], ['awe', 'star', 'Creen que es una señal:'], ['doubt', 'think', 'Desconfían:']]) if (by[k].length) rows.push([ic, who(by[k]), t]);
  if (rows.length === 2) rows.push(['info', 'todavía nadie lo vio', 'Los demás:']);
  return rows;
}
