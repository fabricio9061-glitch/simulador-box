// A quién le debe un favor, de quién es amigo y a quién no le perdona, uno por uno.
//
// ai/learning.js guarda lo que cada uno piensa de una clase de animal («los lobos»). Esto es de ESE lobo. Nadie se lo escribe desde afuera: sale de lo que le pasó.
//   · Amistad (p): de andar juntos muchas veces. Con algunos se da y con otros no, según cómo son los dos. Solo en los que de verdad hacen amigos (PAL).
//   · Favor (f): alguien le pegó al que lo estaba atacando, lo soltó, lo curó o lo dio vuelta cuando estaba patas para arriba. Puede ser de otra especie, o una persona.
//   · Rencor (g): ese, de otra especie, lo lastimó, o atacó a alguien que quiere. (Con los de su especie está la jerarquía, ai/rank.js; con la gente, folk, en ai/temper.js.)
// Con eso decide: busca a su amigo donde lo vio por última vez, pasta y pasea a su lado, no se pelea con él, sale a defenderlo y lo extraña si muere; al que le hizo un favor no le
// teme, no lo caza, y puede devolvérselo; al que lo lastimó le escapa desde más lejos o se le planta, según su carácter, y el cazador deja en paz a la presa que lo lastimó.
//
// La gente también: a ESE jabalí que la corneó, o a ESE perro que le sacó un lobo de encima, los reconoce (entre personas está Bonds, world/social.js). Al que se la debe no lo
// caza ni lo corre, y puede salir a defenderlo; al que la lastimó, uno lo va a buscar y otro le escapa, según su carácter.
//
// Se guarda en Brain.eth.kith (la gente, en Brain.hum.kith) o en c.kith (criaturas): { [quién]: { k: especie, p, f, g, at, x, y, seen, ev: [[qué, x, y, cuándo]...] } }. Lo que pasó, dónde y cuándo quedan en ev.
//
// Lo que se sabe de los de verdad: las vacas y los cerdos tienen compañeros preferidos; los monos, los elefantes y las ballenas eligen a los de edad parecida; en los lobos y las orcas los
// que tienen amigos aguantan mejor el hambre; las gallinas no hacen amigas (Universidad de Bristol, 2013). Las ratas y los monos capuchinos devuelven favores, y más que llevar la cuenta
// guardan una impresión del otro. Las orcas de una misma familia también eligen: a las de su sexo y edad parecida, y las jóvenes y las hembras son las que más se tocan
// (sciencedaily.com/releases/2021/06/210616191525.htm); entre las jorobadas, las hembras de edad parecida que no están criando vuelven a juntarse hasta seis años
// (link.springer.com/article/10.1007/s00265-010-0970-8); los loros se arriman de a poco, y con los días terminan hombro con hombro (uc.edu/news/articles/2025/11/parakeets-test-waters-of-new-relationships.html).
// Un perro y un gato de la misma casa, o los animales de un mismo corral, también se encariñan.
import { spoilEase } from './at-ease.js';
import { keeperNear } from './ethology.js';
import { goThrough } from './lived.js?v=933';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';
import { kindred } from '../data/cerdoli.js';
import { lifeStage } from '../entities/spawn.js';
import { isBeing } from '../world/being.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { mindOf, aName, perceives, tickNow } from './mind.js';
import { foreign } from './pride.js';

// Cuánto se apega cada especie. Las que no están no hacen amigos (la gallina, el ciervo, el alce, el oso, el zorro, los reptiles...), pero sí recuerdan favores y daños.
export const PAL = { elephant: 1, gorilla: 0.8, lion: 0.9, wolf: 0.8, cow: 0.9, pig: 0.7, cerdoli: 0.55, boar: 0.45, goat: 0.7, sheep: 0.6, meerkat: 0.6, dog: 0.9, cat: 0.5, parrot: 0.9, orca: 0.9, whale: 0.4 };
const FREE = { parrot: 3, orca: 3.6, whale: 9 };                                // los que no tienen Brain: a qué distancia andan juntos
const LONG = { orca: 40, whale: 40, human: 40, elephant: 40, gorilla: 20, monkey: 16, dog: 20, parrot: 16 };   // en días, lo que le dura (los demás, 10)
const DAY = TICKS_PER_DAY, MAX = 10, EVERY = 120, CLOSE = 3.2;
export const FOND = 0.35, SORE = 0.3;                                     // desde cuánto lo quiere, y desde cuánto no se lo perdona

const isE = x => typeof x === 'number', isP = (w, x) => isE(x) && w.has(x, 'Person');
const holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x), idOf = (w, x) => (isE(x) ? w.get(x, 'Species')?.id : x.k), at = (w, x) => (isE(x) ? w.get(x, 'Position') : x);
const keyOf = x => (isE(x) ? x : x.e), byKey = (w, k) => (w.has(k, 'Critter') ? w.get(k, 'Critter') : k);
const alive = (w, x) => x != null && (isE(x) ? w.has(x, 'Health') && w.has(x, 'Position') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone && !x.away);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), r2 = v => Math.round(v * 1000) / 1000, clamp = v => Math.max(0, Math.min(1, v));
const tally = (grid, k) => { if (!grid) return; const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const eats = (hunter, prey) => !!FOODWEB[hunter]?.eats.includes(prey);
const young = (w, x) => (isE(x) ? lifeStage(w, x) === 'young' : !!x.young);
let G = null, W = null;                                                             // el terreno, para contar lo que va pasando, y el mundo

const bag = H => (!H ? null : isBeing(H) ? H.kith : H.eth?.kith ?? H.hum?.kith);
const fade = (r, tick) => Math.exp(-Math.max(0, tick - r.at) / ((LONG[r.me] ?? 10) * DAY));
const lickPal = (H, key) => (isBeing(H) ? 0 : H.eth?.pals?.[key]?.v ?? 0);   // las lamidas de las vacas (ai/ethology.js) también son amistad
export function grudge(H, key, tick) { const r = bag(H)?.[key]; return r?.g ? r.g * fade(r, tick) : 0; }
export function favor(H, key, tick) { const r = bag(H)?.[key]; return r?.f ? r.f * fade(r, tick) : 0; }
export function fond(H, key, tick) { const r = bag(H)?.[key]; return Math.max(r?.p ? r.p * fade(r, tick) : 0, lickPal(H, key)); }
// Cuánto lo quiere, por amigo o por lo que hizo por él. El daño que le haya hecho después, resta.
export const liking = (H, key, tick) => { if (!bag(H)?.[key] && !lickPal(H, key)) return 0; return Math.max(fond(H, key, tick), 0.9 * favor(H, key, tick)) * (1 - grudge(H, key, tick)); };
export const hasFoe = (H, tick) => { const B = bag(H); if (B) for (const k in B) if (B[k].g > SORE && grudge(H, k, tick) > SORE) return true; return false; };

function touch(w, x, o, d, tick, what) {
  const H = holder(w, x), k = keyOf(o); if (!H || k == null) return null;
  const own = isBeing(H) ? H : isP(w, x) ? (H.hum ??= { y: {} }) : (H.eth ??= {}), B = (own.kith ??= {});
  const r = (B[k] ??= { k: idOf(w, o), me: idOf(w, x), p: 0, f: 0, g: 0, at: tick }), z = fade(r, tick), q = at(w, o);
  r.p = r2(clamp(r.p * z + (d.p ?? 0))); r.f = r2(clamp(r.f * z + (d.f ?? 0))); r.g = r2(clamp(r.g * z + (d.g ?? 0))); r.at = tick;
  if (q) { r.x = Math.floor(q.x); r.y = Math.floor(q.y); r.seen = tick; }
  if (what && q) { const E = (r.ev ??= []), last = E[E.length - 1]; if (last?.[0] === what && tick - last[3] < 400) last[3] = tick; else { E.push([what, r.x, r.y, tick]); if (E.length > 4) E.shift(); } }
  const ks = Object.keys(B); if (ks.length > MAX) { let low = null, s = Infinity; for (const q2 of ks) { if (+q2 === k) continue; const c = B[q2], v = Math.max(c.p, c.f * 1.2, c.g * 1.2) * fade(c, tick); if (v < s) { s = v; low = q2; } } if (low != null) delete B[low]; }
  return r;
}
const family = (w, a, b) => { if (!isE(a) || !isE(b)) return !isE(a) && !isE(b) && (a.mom === b || b.mom === a || a.mate === b); const f = w.get(a, 'Family'), g = w.get(b, 'Family'); return f?.mother === b || f?.father === b || f?.partner === b || g?.mother === a || g?.father === a; };

// Alguien hizo algo por él.
export function owes(w, x, by, v, tick, what) {
  if (!alive(w, x) || isP(w, x) && isP(w, by) || x === by || isE(x) && isE(by) && family(w, x, by) || !isE(x) && x.mom === by) return;
  if (touch(w, x, by, { f: v, g: -0.5 * v }, tick, what)) { tally(G, `favor:${idOf(w, x)}<${idOf(w, by)}`); if (isP(w, x)) OWED.add(keyOf(by)); }
}

// ---- los golpes ---- (lo llaman struck, ai/struck.js, y hurtBeast, ai/temper.js)
const OWED = new Set();                                                   // los animales a los que alguna persona les debe algo (ai/stand.js: si los atacan, puede salir a defenderlos)
export const owedByFolk = k => OWED.has(k);
const HITS = new Map();                                                   // a quién le pegó cada uno recién: { v, at }
export function harmed(w, tick, x, by, frac) {
  if (x == null || by == null || x === by || keyOf(x) == null || keyOf(by) == null) return;
  const kx = keyOf(x), kb = keyOf(by), was = HITS.get(kb); if (was && was.v === kx && was.at === tick) return;   // (el mismo golpe, avisado dos veces)
  if (HITS.size > 400) for (const [k, h] of HITS) if (tick - h.at > 300 || h.at > tick) HITS.delete(k);
  HITS.set(kb, { v: kx, at: tick });
  const id = idOf(w, x), bid = idOf(w, by), same = kindred(id, bid);
  if (isE(x)) spoilEase(w.get(x, 'Brain'), kb, tick, 0);                   // lo lastimó: de la costumbre no queda nada (ai/at-ease.js)
  const j = isP(w, x) ? w.get(x, 'Brain').job : null, asked = j && (j.type === 'HuntGame' && j.prey === kb || w.get(x, 'Brain').quarry?.e === kb) ? 0.4 : 1;   // lo estaba cazando él: el otro se defendió
  if (alive(w, x) && !isP(w, by) && !same) { if (touch(w, x, by, { g: asked * Math.min(0.6, 0.25 + frac * 1.5), p: -0.4, f: -0.5 }, tick, 'golpe')) tally(G, `rencor:${id}<${bid}`); }
  else if (same && !isP(w, x) && bag(holder(w, x))?.[kb]) touch(w, x, by, { p: -0.12 }, tick);
  // ¿Y el que recibió el golpe a quién estaba atacando? Ese se salvó, o al menos no está solo.
  const h = HITS.get(kx); if (!h || h.v === kb || tick - h.at > 240 || tick < h.at) return;
  const V = byKey(w, h.v); if (!alive(w, V) || isP(w, V) && isP(w, by) || eats(bid, idOf(w, V)) || gap(at(w, V), at(w, x)) > 12) return;
  const last = bag(holder(w, V))?.[kb]?.ev?.at(-1); if (last?.[0] === 'defensa' && tick - last[3] < 400) return;   // el mismo favor
  owes(w, V, by, 0.45, tick, 'defensa');
  const mom = young(w, V) ? (isE(V) ? w.get(V, 'Family')?.mother : V.mom) : null;
  if (mom != null && mom !== by && alive(w, mom) && gap(at(w, mom), at(w, x)) < 12) owes(w, mom, by, 0.5, tick, 'cría');
  const dad = mom != null && isP(w, V) ? w.get(V, 'Family')?.father : null; if (dad != null && alive(w, dad) && gap(at(w, dad), at(w, x)) < 12) owes(w, dad, by, 0.5, tick, 'cría');
}

// ---- lo que pesa en lo que decide ----
// Cuánto le importa que ataquen a ese (ai/witness.js, tieOf). [cuánto, si es por un favor]
export function stake(w, o, v, tick = tickNow()) {
  const H = holder(w, o), k = keyOf(v); if (!H || k == null) return [0, false];
  const m = isE(o) ? mindOf(w, o) : mindOfC(o), sore = 1 - grudge(H, k, tick), f = 0.75 * favor(H, k, tick) * sore;
  const p = 0.85 * (fond(H, k, tick) || (o.pals?.[v.uid] ?? 0)) * sore, s = Math.max(f, p) * (0.6 + 0.5 * m.social);
  return s > 0.12 ? [Math.min(0.85, s), f > p] : [0, false];
}
// Vio que atacaban, o mataban, a alguien que le importa: no se lo perdona a ese.
export function resents(w, o, x, tie, dead, tick) { if (tie >= 0.25 && !isP(w, x) && !kindred(idOf(w, o), idOf(w, x))) touch(w, o, x, { g: tie * (dead ? 0.7 : 0.3) }, tick, dead ? 'mató' : 'atacó'); }
// Salió a defender al que le había hecho un favor: ya no le debe tanto.
export function paid(w, o, v, tick) {
  const r = bag(holder(w, o))?.[keyOf(v)], last = r?.ev?.at(-1); if (!r?.f || last?.[0] === 'devolvió' && tick - last[3] < 400) return;
  touch(w, o, v, { f: -0.25, p: 0.08 }, tick, 'devolvió'); tally(G, `devuelveFavor:${idOf(w, o)}>${idOf(w, v)}`);
}
// Uno que ya lo lastimó. Que le escape o se le plante depende de cuánto miedo le da (fear: ai/temper.js).
export const knownFoe = (w, e, o, tick) => { const b = w.get(e, 'Brain'); return !!bag(b)?.[o] && !young(w, o) && grudge(b, o, tick) > SORE; };
// El cazador y ESA presa: a la que quiere, o a la que lo lastimó feo, la deja (muerto de hambre, no elige).
export function spares(H, key, tick, starving) { return !!bag(H)?.[key] && (liking(H, key, tick) > FOND || !starving && grudge(H, key, tick) > 0.55); }
// La persona que sale a cazar: al que lo lastimó, el valiente lo elige primero; al miedoso no lo tienta.
export const foeDraw = (H, key, tick, bold) => 5 * grudge(H, key, tick) * (bold - 0.45);
export const foeCost = (H, key, tick) => 1 + 2.5 * grudge(H, key, tick);
// Dos amigos no se miden por un lugar en el pasto.
export const friends = (w, a, b, tick) => liking(w.get(a, 'Brain'), b, tick) > 0.4 && liking(w.get(b, 'Brain'), a, tick) > 0.4;

// Su mejor amigo vivo: { e, v, r }. Lo que sabe de dónde está es lo que ve ahora o el último lugar donde lo vio.
export function bestPal(w, e, tick) {
  const b = w.get(e, 'Brain'), B = b?.eth?.kith; if (!B) return null; let best = null;
  for (const k in B) { if (!(B[k].p > FOND) || !PAL[B[k].k]) continue; const v = fond(b, k, tick) * (1 - grudge(b, k, tick)); if (v > FOND && v > (best?.v ?? 0) && alive(w, +k)) best = { e: +k, v, r: B[k] }; }
  return best;
}
export function palPlace(w, e, tick) {
  const K = keeperNear(w, e); if (K) return K;                            // el del corral, a quien le da de comer
  const P = bestPal(w, e, tick); if (!P) return null; const p = w.get(e, 'Position'), q = w.get(P.e, 'Position'), d = gap(p, q), hid = w.get(P.e, 'Brain')?.inDen;
  if (!hid && (d < 4 || perceives(w, e, P.e, d, q))) { P.r.x = Math.floor(q.x); P.r.y = Math.floor(q.y); P.r.seen = tick; return { ...P, x: q.x, y: q.y, now: true }; }
  return P.r.x == null || tick - (P.r.seen ?? 0) > 1.5 * DAY ? null : { ...P, x: P.r.x + 0.5, y: P.r.y + 0.5, now: false };
}
// Cuánto le gusta ese lugar por estar al lado de su amigo.
export const palPull = (P, x, y) => { if (!P) return 0; const d = Math.hypot(P.x - x - 0.5, P.y - y - 0.5); return d < 1 ? 0 : 0.3 * P.v * Math.max(0, 1 - d / 9); };

// ---- cada tanto: con quién anda ---- (systems/ai.js)
export function kithTick(w, grid, tick) {
  const opened = W !== w; G = grid; W = w; if (opened || tick % EVERY !== 60) return;   // recién abierta la partida, las criaturas chicas todavía no entraron al mundo: parecerían muertas
  OWED.clear(); const by = new Map(), add = (k, e) => { const l = by.get(k); if (l) l.push(e); else by.set(k, [e]); };
  for (const e of w.query('Species', 'Position', 'Brain', 'Health')) {
    const id = w.get(e, 'Species').id; if (w.has(e, 'Carcass')) continue; const b = w.get(e, 'Brain');
    if (b.eth?.kith) gone(w, e, b, tick);
    if (b.hum?.kith) people(w, b);
    if (!PAL[id] || b.mad || b.aware || b.inDen || w.get(e, 'Mover')?.aloft) continue;
    add(w.get(e, 'Livestock')?.penned ? 'corral' : id === 'dog' || id === 'cat' ? 'casa' : id === 'pig' || id === 'boar' || id === 'cerdoli' ? 'chancho' : id, e);
  }
  for (const k in FREE) small(w, grid, k, tick);
  for (const L of by.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], c = L[j], p = w.get(a, 'Position'), q = w.get(c, 'Position'); if (Math.abs(p.x - q.x) > CLOSE || Math.abs(p.y - q.y) > CLOSE || foreign(w, a, c) || family(w, a, c)) continue;
    const s = clicks(w, a, c); if (s > 0) { closer(w, a, c, s, tick); closer(w, c, a, s, tick); }
  }
}
// ---- loros, orcas y ballenas ----
function small(w, grid, k, tick) {
  const L = onesOf(grid, k).filter(c => c.k === k && !c.gone && !c.away && !c.egg && !c.nest);
  for (const c of L) if (c.kith) for (const q in c.kith) {
    const o = byKey(w, +q); if (alive(w, o) || o?.away) continue; const r = c.kith[q], v = fond(c, q, tick);
    if (v > FOND && r.x != null && Math.hypot(c.x - r.x, c.y - r.y) < 16 && tick - r.seen < 0.35 * DAY) { if (c.vt) c.vt.stress = Math.min(1, (c.vt.stress ?? 0) + 0.4 * v); tally(grid, `extraña:${k}`); goThrough(w, c, 'pal', tick, v); }
    delete c.kith[q];
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (gap(a, b) > FREE[k] || a.mate === b || a.mom === b || b.mom === a || a.court === b || b.court === a || a.s === 'beached' || b.s === 'beached') continue;
    const s = clicksC(a, b, L); if (s > 0) { nearer(w, grid, a, b, s, tick); nearer(w, grid, b, a, s, tick); }
  }
}
const oldOf = c => (c.agemax ? clamp((c.age ?? 0) / c.agemax) : 0.4);
function clicksC(a, b, L) {
  const m = mindOfC(a), n = mindOfC(b), A = oldOf(a), B = oldOf(b), same = a.sex === b.sex, sea = a.k !== 'parrot';
  if (a.k === 'whale' && (!same || a.young || b.young || L.some(c => c.young && (c.mom === a || c.mom === b)))) return 0;   // el macho y la hembra se separan enseguida; la que cría anda sola con su cría
  return hash(Math.min(a.e ?? 0, b.e ?? 0), Math.max(a.e ?? 0, b.e ?? 0), 313) - 0.6 * Math.abs(A - B) - 0.35 * (Math.abs(m.bold - n.bold) + Math.abs(m.social - n.social)) + 0.25 * (m.social + n.social - 1) + (sea && same ? 0.15 : 0) - (a.k === 'orca' ? 0.2 * (A + B) : 0) - 0.3;
}
function nearer(w, grid, c, o, s, tick) {
  const now = fond(c, o.e, tick), m = mindOfC(c); let n = 0; for (const q in c.kith) if (+q !== o.e && c.kith[q].p > 0.4) n++;
  const r = touch(w, c, o, { p: 0.07 * PAL[c.k] * Math.min(0.6, s) * (0.5 + m.social) * (n >= 3 && now < 0.4 ? 0.1 : 1) * (1 - now * 0.6) }, tick); if (!r) return;
  if (now <= FOND && fond(c, o.e, tick) > FOND && !r.ev?.some(q => q[0] === 'amigos')) { (r.ev ??= []).push(['amigos', r.x, r.y, tick]); tally(grid, `amigos:${c.k}+${o.k}`); }
  if (now > FOND && c.vt?.stress) c.vt.stress = Math.max(0, c.vt.stress - 0.03 * now);
}
// A quién de los suyos prefiere tener al lado: { c, v } o null.
export function favourite(c, others, tick) { if (!c.kith) return null; let best = null; for (const o of others) { if (o === c || o.gone || !c.kith[o.e]) continue; const v = fond(c, o.e, tick) * (1 - grudge(c, o.e, tick)); if (v > FOND && v > (best?.v ?? 0)) best = { c: o, v }; } return best; }
// La gente: a los que murieron ya no hace falta reconocerlos.
function people(w, b) { const B = b.hum.kith; for (const k in B) if (!alive(w, byKey(w, +k))) delete B[k]; else if (B[k].f > 0.2) OWED.add(+k); }
// Si se caen bien: algo que no se explica, y lo parecidos que son en edad y en carácter.
export function clicks(w, a, c) {
  const m = mindOf(w, a), n = mindOf(w, c), A = w.get(a, 'Age'), C = w.get(c, 'Age'), old = Math.abs((A?.ticks ?? 0) / (A?.max || 1) - (C?.ticks ?? 0) / (C?.max || 1)), f = w.get(a, 'Family')?.mother;
  const s = hash(Math.min(a, c), Math.max(a, c), 311) + (f != null && f === w.get(c, 'Family')?.mother ? 0.2 : 0) - 0.5 * old - 0.35 * (Math.abs(m.bold - n.bold) + Math.abs(m.social - n.social)) + 0.25 * (m.social + n.social - 1) - 0.35;
  return kindred(w.get(a, 'Species').id, w.get(c, 'Species').id) ? s : s * 0.5;
}
function closer(w, e, o, s, tick) {
  const b = w.get(e, 'Brain'), B = b.eth?.kith, m = mindOf(w, e), now = fond(b, o, tick); let n = 0; for (const k in B) if (+k !== o && B[k].p > 0.4) n++;
  const nap = b.asleep || w.get(o, 'Brain').asleep ? 0.4 : 1;
  touch(w, e, o, { p: 0.07 * PAL[w.get(e, 'Species').id] * Math.min(0.6, s) * (0.5 + m.social) * nap * (n >= 3 && now < 0.4 ? 0.1 : 1) * (1 - now * 0.6) }, tick);   // amigos de verdad, unos pocos
  if (now <= FOND && fond(b, o, tick) > FOND) { const E = B?.[o] ?? b.eth.kith[o]; if (!E.ev?.some(q => q[0] === 'amigos')) { (E.ev ??= []).push(['amigos', E.x, E.y, tick]); tally(G, `amigos:${w.get(e, 'Species').id}+${w.get(o, 'Species').id}`); } }
  if (now > FOND) { const v = w.get(e, 'Vital'), n2 = w.get(e, 'Needs'); if (v?.stress) v.stress = Math.max(0, v.stress - 0.03 * now); if (n2?.social != null) n2.social = Math.min(1, n2.social + 0.03 * now); }   // al lado de su amigo está más tranquilo
}
// El amigo que murió: si estaba cerca, o lo tenía visto hace un rato, lo extraña. Si no se enteró, un día deja de buscarlo.
function gone(w, e, b, tick) {
  const B = b.eth.kith;
  for (const k in B) {
    const o = byKey(w, +k); if (alive(w, o)) continue; const r = B[k], v = fond(b, k, tick), p = w.get(e, 'Position');
    if (v > FOND && r.x != null && tick - r.seen < 0.35 * DAY && Math.hypot(p.x - r.x, p.y - r.y) < 14) mourn(w, e, +k, tick); else delete B[k];
  }
}
export function mourn(w, e, k, tick) {
  const b = w.get(e, 'Brain'), r = b?.eth?.kith?.[k]; if (!r) return; const v = fond(b, k, tick); if (v <= FOND) return;
  const S = w.get(e, 'Vital'); if (S) { S.stress = Math.min(1, (S.stress ?? 0) + 0.4 * v); S.why = 'murió alguien que quería'; }
  const n = w.get(e, 'Needs'); if (n?.social != null) n.social = Math.max(0, n.social - 0.35 * v);
  b.eth.miss = { k: r.k, x: r.x, y: r.y, at: tick, v: r2(v) }; delete b.eth.kith[k]; tally(G, `extraña:${idOf(w, e)}`); goThrough(w, e, 'pal', tick, v);
}

// ---- ir a buscarlo ----
export function kithScores(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'); const penned = !!w.get(e, 'Livestock')?.penned; if (penned ? !b.eth?.faces : !b.eth?.kith) return; if (b.aware || b.inDen || young(w, e)) return;
  const n = w.get(e, 'Needs'); if (b.job?.type === 'SeekPal') { o.SeekPal = n.hunger > 0.35 && (n.thirst ?? 1) > 0.35 ? 0.5 : 0; return; }
  if (tick < (b.eth.seekAt ?? 0) || ctx.clock?.isNight && !SPECIES[w.get(e, 'Species').id].nocturnal || n.hunger < 0.5 || (n.thirst ?? 1) < 0.5 || n.energy < 0.3) return;
  b.eth.seekAt = tick + 60; const P = penned ? keeperNear(w, e) : palPlace(w, e, tick); if (!P) return; const p = w.get(e, 'Position'), d = Math.hypot(P.x - p.x, P.y - p.y);
  if (penned) { if (d > 2.6) { o.SeekPal = 0.1 + 0.3 * P.v * (0.5 + mindOf(w, e).social); b.eth.seekAt = 0; } return; }   // en el corral: se le arrima al que lo cuida, si anda adentro
  if (d > 5 && d < 34) { o.SeekPal = 0.24 + 0.32 * P.v * (0.6 + 0.8 * mindOf(w, e).social); if (o.SeekPal > 0) b.eth.seekAt = 0; }
}
const word = (w, o) => { if (w.has(o, 'Person')) return 'quien le da de comer'; const f = w.get(o, 'Sex')?.sex === 'F'; return f ? 'su amiga' : 'su amigo'; };
export const kithJobs = goTo => ({
  SeekPal: {
    label: 'Va a buscar a su amigo',
    start(ctx, e, job) {
      const { w, tick } = ctx, P = palPlace(w, e, tick); job.pal = P?.e; job.now = !!P?.now; job.t = 0; if (!P) { job.ok = false; return; }
      job.ok = goTo(ctx, e, Math.floor(P.x), Math.floor(P.y), { adjacent: true, maxNodes: 1500 });
      job.label = job.now ? `Va con ${word(w, P.e)}` : `Busca a ${word(w, P.e)} donde ${w.get(P.e, 'Sex')?.sex === 'F' ? 'la' : 'lo'} vio por última vez`; if (job.ok) tally(ctx.grid, job.now ? 'vaConSuAmigo' : 'buscaASuAmigo');
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, M = w.get(e, 'Mover'), E = w.get(e, 'Brain').eth; if (!job.ok || job.pal == null || ++job.t > 900) return 'DONE';
      if (!alive(w, job.pal)) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.pal, 'Position'), d = gap(p, q);
      if (d < 2.6) { M.path.length = 0; return 'DONE'; }
      if (job.t % 40 === 0) { const P = palPlace(w, e, tick); if (P?.now && P.e === job.pal) { if (!job.now) { job.now = true; tally(ctx.grid, 'encuentraASuAmigo'); } job.label = `Va con ${word(w, P.e)}`; goTo(ctx, e, Math.floor(P.x), Math.floor(P.y), { adjacent: true, maxNodes: 1500 }); } }
      if (M.path.length) return 'RUNNING';
      if (!job.now) { const r = E.kith?.[job.pal]; if (r) r.x = undefined; job.lost = true; tally(ctx.grid, 'noEncuentraASuAmigo'); }   // ahí ya no está: no sabe dónde anda
      return 'DONE';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); if (b?.eth) { b.eth.seekAt = ctx.tick + (job.lost ? 0.3 * DAY : 260); if (job.lost) b.eth.lost = { e: job.pal, at: ctx.tick }; } },
  },
});

// ---- lo que piensa y lo que dice la ficha ----
const g = (f, m, h) => (f ? h : m), low = s => s.charAt(0).toLowerCase() + s.slice(1);
const femX = (w, x) => (isE(x) ? w.get(x, 'Sex')?.sex : x.sex) === 'F';
const who = (w, o) => { if (isP(w, o)) return w.get(o, 'Person').name; const id = idOf(w, o), f = femX(w, o), own = SPECIES[id]?.names?.[f ? 'F' : 'M']; return own && !/ (hembra|macho)$/.test(own) ? `${f ? 'una' : 'un'} ${own.toLowerCase()}` : aName(id); };
export function kithThought(w, x, tick) {
  w ??= W; if (!w) return null;
  const H = holder(w, x), E = isBeing(H) ? null : H?.eth, fem = w && femX(w, x); if (!H) return null;
  if (!isBeing(H) && H.job?.type === 'SeekPal' && H.job.pal != null && w.has(H.job.pal, 'Sex')) { const f = femX(w, H.job.pal); return H.job.now ? `Ahí está mi ${g(f, 'amigo', 'amiga')}. Voy con ${g(f, 'él', 'ella')}.` : `¿Dónde se metió mi ${g(f, 'amigo', 'amiga')}? La última vez ${g(f, 'lo', 'la')} vi por acá.`; }
  const a = H.aware; if (a && tick < a.until && grudge(H, a.e, tick) > SORE && alive(w, a.e)) { const f = /^una/.test(aName(a.k)); return `Es ${g(f, 'ese', 'esa')} ${aName(a.k).replace(/^una? /, '')} otra vez. No me olvido de lo que me hizo.`; }
  if (E?.miss && tick - E.miss.at < DAY) return `Me falta ${aName(E.miss.k)} que andaba siempre conmigo.`;
  if (E?.lost && tick - E.lost.at < 500 && w.has(E.lost.e, 'Sex')) return `Mi ${g(femX(w, E.lost.e), 'amigo', 'amiga')} ya no está donde ${g(femX(w, E.lost.e), 'lo', 'la')} dejé. No sé por dónde anda.`;
  if (isBeing(H) && FREE[H.k] && H.kith && (Math.floor(tick / 240) + (H.e ?? 0)) % 4 === 0) for (const k in H.kith) { const o = byKey(w, +k); if (fond(H, k, tick) > FOND && alive(w, o) && gap(H, o) < FREE[H.k]) return `Al lado de mi ${g(femX(w, o), 'amigo', 'amiga')} ando ${g(fem, 'tranquilo', 'tranquila')}.`; }
  const B = bag(H); if (B) for (const k in B) { const v = B[k].ev?.at(-1); if (v && tick - v[3] < 400 && (v[0] === 'defensa' || v[0] === 'cría' || v[0] === 'soltó' || v[0] === 'curó' || v[0] === 'dio vuelta')) { const o = byKey(w, +k); if (alive(w, o)) return `${low(who(w, o)) === who(w, o) ? who(w, o).replace(/^u/, 'U') : who(w, o)} me ayudó. De eso no me olvido.`; } }
  return null;
}
const WHY = { defensa: ['lo defendió', 'la defendió'], cría: ['defendió a su cría', 'defendió a su cría'], soltó: ['lo soltó', 'la soltó'], curó: ['lo curó', 'la curó'], 'dio vuelta': ['lo dio vuelta', 'la dio vuelta'] };
const HURT = { golpe: ['lo lastimó', 'la lastimó'], atacó: ['atacó a uno de los suyos', 'atacó a uno de los suyos'], mató: ['mató a uno de los suyos', 'mató a uno de los suyos'] };
const ago = d => (d < 1 ? 'hoy' : d < 2 ? 'hace un día' : `hace ${Math.floor(d)} días`);
const reason = (r, T, fem, tick) => { const v = [...(r.ev ?? [])].reverse().find(q => T[q[0]]); return v ? `, que ${T[v[0]][+fem]} ${ago((tick - v[3]) / DAY)}` : ''; };
// Sus amigos, a quién le debe un favor y a quién no perdona.
export function kithText(w, x, tick) {
  const H = holder(w, x), B = { ...bag(H) }, fem = femX(w, x), pals = [], good = [], bad = [], out = []; if (!isBeing(H)) for (const k in H?.eth?.pals ?? {}) B[k] ??= { k: null };
  for (const k in B) {
    const o = byKey(w, +k); if (!alive(w, o) || x.mate === o) continue; const p = fond(H, k, tick), f = favor(H, k, tick), bad1 = grudge(H, k, tick);
    if (bad1 > SORE) bad.push([bad1, o, B[k]]); else if (p > FOND) pals.push([p, o, k]); if (f > 0.2 && bad1 <= SORE) good.push([f, o, B[k]]);
  }
  for (const l of [pals, good, bad]) l.sort((a, b) => b[0] - a[0]);
  if (pals.length) {
    const [, o, k] = pals[0], f = femX(w, o), n = H.eth?.pals?.[k]?.n, d = gap(at(w, o), at(w, x));
    out.push(`Su mejor ${g(/^una /.test(who(w, o)) || isP(w, o) && f, 'amigo', 'amiga')} es ${who(w, o)}: está ${d < 3 ? 'a su lado' : d < 40 ? `a ${Math.round(d)} casillas` : 'lejos'}${n ? ` y se lamieron ${n === 1 ? 'una vez' : `${n} veces`}` : ''}.`);
    if (pals.length > 1) out.push(`Tiene ${pals.length === 2 ? 'otra amistad' : `otras ${pals.length - 1} amistades`} en el grupo.`);
  }
  for (const [, o, r] of good.slice(0, 2)) out.push(`Le debe un favor a ${who(w, o)}${reason(r, WHY, fem, tick)}.`);
  for (const [, o, r] of bad.slice(0, 2)) out.push(`No le perdona a ${who(w, o)}${reason(r, HURT, fem, tick)}: si ${/^una/.test(who(w, o)) ? 'la' : 'lo'} ve, ${g(fem, 'lo', 'la')} reconoce.`);
  if (bad.length > 2) out.push(`Y a ${bad.length - 2} más.`);
  const M = isBeing(H) ? null : H.eth?.miss; if (M && tick - M.at < 2 * DAY) out.push(`Perdió a ${aName(M.k)} que quería.`);
  return out.join(' ');
}
