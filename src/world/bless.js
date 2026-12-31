// La bendición y la maldición (pestaña Divinidad): quien juega marca a uno, y le cambia la suerte y la salud hasta que lo marque al revés.
// Qué le pasa al marcado: se enferma menos (o más), los golpes lo agarran bien o mal parado, acierta y pesca más, y envejece mejor.
// La bendición no cura ninguna enfermedad (30 dic): sus heridas cierran antes, pero el que ya está enfermo sigue igual que cualquiera.
// Eso se decide en cada lugar con world/luck.js; acá va lo que vale para todos: el daño que recibe (luckSystem) y salvarse de milagro.
// Nadie sabe que hay una marca. Los demás se dan cuenta solos, mirando: cada vez que lo tienen a la vista suman lo que ven (omen), y mucho de golpe si
// lo ven salvarse de algo o pasarla mal. Cuando ya no les parece casualidad, cada uno decide según su carácter y lo que lo quiere:
//   del bendecido: 'follow' (lo sigue, a ver si se le pega), 'glad' (se alegra) o 'envy' (le da envidia)
//   del maldito:   'avoid' (lo esquiva), 'care' (le da pena y se queda) o 'calm' (no cree en esas cosas)
// La gente se lo cuenta en las charlas (tellLuck, desde ai/human-mind.js). Entre los animales pesa solo entre los de su especie, y las criaturas chicas
// y los insectos lo hacen a su manera: van a comer donde come el que anda bien, y se alejan de donde anda el que anda mal.
// omen: { [quién]: { k: cuánto está seguro (0 a 1), v: 1 o -1, st, at } }, en el Brain o en la criatura. Las tareas: ai/jobs/luck-jobs.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, remember, perceives, bestMemory } from '../ai/mind.js';
import { mindOfC, notices, attend, hasMind, dozing } from './critter-mind.js';
import { kindred } from '../data/cerdoli.js';
import { kin } from './brawl.js?v=766';
import { bond, opinion } from './social.js';
import { nameOf } from './family.js';
import { hourOf } from '../core/calendar.js?v=766';
import { luckOf, luckTime, escapes, ILL, SPENT } from './luck.js';
import { arrivals } from './carried.js';

const LOOK = 20, SEE = 7, SEE_C = 4.5, SURE = 0.5, LAST = 3 * TPD;          // cada cuánto se miran, hasta dónde, desde cuándo están seguros y cuánto les dura sin verlo
const SOFT = 0.45, HARD = 0.4;                                            // del golpe, lo que se ahorra el bendecido y lo que recibe de más el maldito

// ---- los marcados ----
const lists = new WeakMap();
function marked(w, grid) {
  let L = lists.get(grid);
  if (!L) {                                                                // partida recién abierta
    L = [];
    for (const e of w.query('Brain')) if (w.get(e, 'Brain').luck) L.push({ e });
    for (const c of [...grid.critters ?? [], ...grid.bugs ?? []]) if (c.luck) L.push({ c });
    lists.set(grid, L);
  }
  return L;
}
const holder = (w, o) => (o.e != null ? w.get(o.e, 'Brain') : o.c);
const alive = (w, o) => (o.e != null ? w.has(o.e, 'Brain') && w.has(o.e, 'Health') : !o.c.gone || !!o.c.inside);
const spot = (w, o) => (o.e != null ? w.get(o.e, 'Position') : o.c);
const idOf = (w, o) => (o.e != null ? w.get(o.e, 'Species')?.id : o.c.k);
const keyOf = o => o.e ?? o.c.e;
const hpOf = (w, o) => (o.e != null ? w.get(o.e, 'Health').hp : o.c.vh ?? 1);
export const enrollLuck = (w, grid, o) => { const L = marked(w, grid), k = keyOf(o); if (!L.some(q => keyOf(q) === k)) L.push(o.e != null ? { e: o.e } : { c: o.c }); };

// Quien juega lo marca. o: { e }, { c } o { b }, como en la mano; v: 1 o -1. Devuelve 'ok', 'ya' o 'libre' (tenía la marca contraria: se la saca).
export function bless(w, grid, o, v, tick) {
  if (o?.b) o = { c: o.b };
  if (!o || !alive(w, o) || (o.c && !hasMind(o.c))) return 'nada';
  const h = holder(w, o), p = spot(w, o); if (h.luck === v) return 'ya';
  const was = h.luck; if (was) { h.luck = 0; h.luckHp = h.luckAt = null; } else { h.luck = v; h.luckAt = tick; h.luckHp = hpOf(w, o); enrollLuck(w, grid, o); }
  for (let i = 0; i < 3; i++) burst(p.x + (i - 1) * 0.2, p.y - (p.z ?? 0) - 0.2 - i * 0.15, was || v > 0 ? 'grace' : 'gloom');
  if (o.c) o.c.look = { x: p.x, y: p.y - 2, until: tick + 50 };
  return was ? 'libre' : 'ok';
}

// ---- cada paso ----
// Va justo antes de las muertes (main.js). Devuelve { news } si hay algo que contar.
export function luckSystem(w, grid, tick) {
  luckTime(tick, TPD);
  for (const c of arrivals('luck', w)) enrollLuck(w, grid, { c });
  const L = marked(w, grid); if (!L.length) return null;
  const news = [], out = { news, saved: 0, fans: 0 }; let drop = false;
  for (const o of L) {
    if (!alive(w, o) || !holder(w, o).luck) { drop = true; continue; }
    if (o.c?.gone) continue;                                               // adentro de su nido
    body(w, o, tick, out);
    if ((tick + keyOf(o)) % LOOK === 0) seen(w, grid, o, tick, out);
  }
  if (drop) lists.set(grid, L.filter(o => alive(w, o) && holder(w, o).luck));
  return news.length || out.saved || out.fans ? out : null;
}
const nameIt = (w, o) => (o.e != null && w.has(o.e, 'Person') ? nameOf(w, o.e) : null);
// Los golpes, el fuego, las caídas, las enfermedades: todo lo que le saca vida.
function body(w, o, tick, out) {
  if (o.c?.luckSaves && o.c.luckSaves > (o.c.luckSeen ?? 0)) { o.c.luckSeen = o.c.luckSaves; out.saved++; }
  const h = holder(w, o), H = o.e != null ? w.get(o.e, 'Health') : null, top = H?.max ?? 1, cause = H?.cause ?? o.c?._H?.cause ?? o.c?.hitBy ?? null;
  let hp = hpOf(w, o); const lost = (h.luckHp ?? hp) - hp;
  if (lost > 1e-6 && !SPENT.has(cause) && cause !== 'balanza' && cause !== 'nave nodriza' && !(h.luck > 0 && ILL.has(cause))) {
    hp += h.luck > 0 ? lost * SOFT : -lost * HARD;
    if (lost > top * 0.08 && h.luck < 0) h.luckShow = tick;                 // un golpe fuerte: los demás lo ven
  }
  if (hp <= 0 && H && escapes(h, cause)) {
    hp = top * 0.18; H.cause = null; h.nextThink = tick;
    out.saved++; const n = nameIt(w, o); if (n) out.news.push(`${n} se salvó de milagro`);
  }
  if (H) H.hp = hp; else { o.c.vh = Math.max(0, hp); if (o.c.vh <= 0 && o.c._H) o.c._H.cause ??= cause; }   // (la muerte de las chicas la cierra critter-mind.js)
  h.luckHp = hpOf(w, o);
  if (hash(keyOf(o), tick >> 3, 77) < 0.012 && tick % 8 === 0) { const p = spot(w, o); if (!h.inside && !h.inDen) burst(p.x + (hash(tick, 1, 2) - 0.5) * 0.5, p.y - (p.z ?? 0) - 0.1, h.luck > 0 ? 'grace' : 'gloom'); }
}

// ---- los demás se dan cuenta ----
export const omenOf = (h, key, tick) => { const q = h?.omen?.[key]; return q && q.k >= SURE && tick - q.at < LAST ? q : null; };
function learn(h, key, v, d, tick) {
  const O = (h.omen ??= {}); let q = O[key];
  if (!q || q.v !== v || tick - q.at > LAST) q = O[key] = { k: 0, v, st: null, at: tick };
  q.k = Math.min(1, Math.round((q.k + d) * 1000) / 1000); q.at = tick;
  const ks = Object.keys(O); if (ks.length > 6) delete O[ks.reduce((a, b) => (O[b].at < O[a].at ? b : a))];
  return q;
}
function seen(w, grid, o, tick, out) {
  const M = holder(w, o), p = spot(w, o), key = keyOf(o), v = M.luck, show = tick - (M.luckShow ?? -1e9) < 60 ? 0.22 : 0;
  if (M.inside || M.inDen || M.inTavern || M.asleep) return;
  const rate = m => 0.007 * (0.6 + 0.8 * m.curious) + show;
  if (o.e != null) {
    const person = w.has(o.e, 'Person'), id = idOf(w, o); let sure = 0, fans = 0;
    for (const e of person ? w.query('Person', 'Brain', 'Position') : w.query('Species', 'Brain', 'Position')) {
      if (e === o.e || !w.has(e, 'Health') || (!person && !kindred(w.get(e, 'Species').id, id))) continue;
      const b = w.get(e, 'Brain'), q = w.get(e, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      const old = b.omen?.[key]; if (old?.v === v && old.st) { sure++; if (old.st === 'follow') fans++; }
      if (d > SEE || b.asleep || b.inside || lifeStage(w, e) === 'young' || !perceives(w, e, o.e, d, p)) continue;
      const O = learn(b, key, v, rate(mindOf(w, e)) * (person ? 2 : 1), tick);
      if (O.k >= SURE && !O.st) { O.st = person ? personFeels(w, e, o.e, v) : beastFeels(mindOf(w, e), v, e); sure++; }
    }
    if (person && sure >= 3 && M.luckTold !== v) { M.luckTold = v; out.news.push(v > 0 ? `Se corre la voz: a ${nameOf(w, o.e)} todo le sale bien` : `Se corre la voz: dicen que ${nameOf(w, o.e)} trae mala suerte`); }
    if (person && v > 0) out.fans = Math.max(out.fans, fans);
    return;
  }
  const c0 = o.c, night = false, food = bestMemory(c0, 'food', c0.x, c0.y, 30, tick);
  for (const c of BUGLIST.has(c0.k) ? grid.bugs ?? [] : grid.critters ?? []) {
    if (c === c0 || c.k !== c0.k || c.gone || c.away || !c.mi || Math.abs(c.x - c0.x) > SEE_C || Math.abs(c.y - c0.y) > SEE_C || dozing(c)) continue;
    const d = Math.hypot(c.x - c0.x, c.y - c0.y); if (d > SEE_C || !notices(w, c, { e: c0.e, x: c0.x, y: c0.y }, d, night)) continue;
    const O = learn(c, key, v, rate(mindOfC(c)) * 2, tick); if (O.k < SURE) continue;
    O.st ??= beastFeels(mindOfC(c), v, c.e ?? 0);
    if (tick < (O.next ?? 0) || (O.st !== 'follow' && O.st !== 'avoid')) continue;
    O.next = tick + 240; attend(c, c0.x, c0.y, tick, 50);                    // se queda mirándolo
    if (O.st === 'avoid') remember(c, 'danger', c0.x, c0.y, tick, 0.3); else if (food) remember(c, 'food', food.x, food.y, tick, 0.45);
  }
}
const BUGLIST = new Set(['bee', 'ant', 'termite', 'fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'maggot', 'wriggler', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm']);
function beastFeels(m, v, seed) {
  const j = (hash(seed, 7, 921) - 0.5) * 0.3;
  if (v > 0) return m.social * 0.6 + m.curious * 0.4 + j > 0.42 ? 'follow' : 'glad';
  return m.nervous * 0.55 + (1 - m.bold) * 0.45 + j > 0.45 ? 'avoid' : 'calm';
}
// Lo que decide cada persona, con lo que lo quiere y cómo es.
function personFeels(w, e, o, v) {
  const m = mindOf(w, e), like = opinion(w, e, o), mine = kin(w, e, o), j = (hash(e, o, 922) - 0.5) * 0.24;
  let st;
  if (v > 0) {
    st = !mine && (like < -0.2 || (m.social < 0.42 && m.bold > 0.5 && like < 0.2)) ? 'envy' : m.social * 0.45 + m.curious * 0.3 + like * 0.4 + j > 0.4 ? 'follow' : 'glad';
    bond(w, e, o, { envy: -0.2, follow: 0.25, glad: 0.1 }[st], false);
  } else {
    st = 0.5 + (m.nervous - 0.5) * 0.7 - (m.bold - 0.5) * 0.6 - like * 0.4 - (mine ? 0.5 : 0) + j > 0.45 ? 'avoid' : mine || like > 0.15 || m.social > 0.5 ? 'care' : 'calm';
    bond(w, e, o, { avoid: -0.2, care: 0.08, calm: 0 }[st], false);
  }
  w.get(e, 'Brain').luckSaid = o; return st;
}
// En una charla: el que ya se dio cuenta se lo cuenta al otro. Devuelve lo que le dijo, o null.
export function tellLuck(w, e, o, trust, tick) {
  const b = w.get(e, 'Brain'), ob = w.get(o, 'Brain'); if (!b.omen) return null;
  for (const [key, q] of Object.entries(b.omen)) {
    const who = +key; if (q.k < SURE || who === o || tick - q.at > LAST || !w.has(who, 'Person') || !w.has(who, 'Health')) continue;
    const his = ob.omen?.[key]; if (his?.v === q.v && his.k >= SURE) continue;
    const O = learn(ob, key, q.v, 0.35 * trust, tick); if (O.k >= SURE && !O.st) O.st = personFeels(w, o, who, q.v);
    return { t: 'luck', who, v: q.v };
  }
  return null;
}

// ---- las ganas ---- (ai/utility.js)
export function luckScores(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), cur = b.job?.type; if (!b.omen) return;
  if (b.asleep || b.inside || lifeStage(w, e) === 'young' || o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 || o.Protect > 0 || w.get(e, 'Livestock')?.led) return;
  if (cur === 'ShunLuck') { o.ShunLuck = 0.9; return; }
  if (cur === 'FollowLuck') { o.FollowLuck = w.has(e, 'Person') ? 0.58 : 0.45; return; }
  if ((tick + e) % 3 || tick < (b.luckBusy ?? 0)) return;
  const p = w.get(e, 'Position'), person = w.has(e, 'Person'), h = hourOf(tick), penned = w.get(e, 'Livestock')?.penned;
  let near = 4, bad = null, far = person ? 26 : 16, star = null;
  for (const key in b.omen) {
    const q = b.omen[key], who = +key; if (q.k < SURE || tick - q.at > LAST || !w.has(who, 'Health') || !w.has(who, 'Position') || w.get(who, 'Brain')?.inside) continue;
    const s = w.get(who, 'Position'), d = Math.hypot(s.x - p.x, s.y - p.y);
    if ((q.st === 'avoid' || q.st === 'envy') && d < (q.st === 'envy' ? 2 : near)) { near = d; bad = who; }
    if (q.st === 'follow' && d < far && (!person || (h >= 7.5 && h < 21))) { far = d; star = who; }
  }
  if (bad != null) { o.ShunLuck = 0.72; b.luckWho = bad; } else if (star != null && !penned) { o.FollowLuck = person ? 0.46 : 0.34; b.luckWho = star; }
}

// ---- en palabras ----
const first = n => n.split(' ')[0];
const some = (e, tick, k) => hash(e, Math.floor(tick / 500), 923) < k;
export function luckThought(w, x, tick, fem) {
  const h = typeof x === 'number' ? w.get(x, 'Brain') : x, person = typeof x === 'number' && w.has(x, 'Person'), key = typeof x === 'number' ? x : x.e; if (!h) return '';
  const j = h.job?.type, q = (j === 'ShunLuck' || j === 'FollowLuck') && h.luckWho != null ? h.omen?.[h.luckWho] : null;
  if (q) {
    const n = w.has(h.luckWho, 'Person') ? first(nameOf(w, h.luckWho)) : null;
    if (!n) return j === 'FollowLuck' ? 'A ese siempre le va bien: lo sigo, algo sabe.' : 'Al lado de ese siempre pasa algo malo: mejor me alejo.';
    return j === 'FollowLuck' ? `A ${n} todo le sale bien: ando cerca, a ver si se me pega.` : q.st === 'envy' ? `¿Por qué a ${n} todo le sale bien y a mí no?` : `Dicen que ${n} trae mala suerte: mejor me aparto.`;
  }
  if (person && h.luckSaid != null && some(key, tick, 0.35)) {
    const o = omenOf(h, h.luckSaid, tick), n = o && w.has(h.luckSaid, 'Person') ? first(nameOf(w, h.luckSaid)) : null;
    const t = n && { follow: `Lo de ${n} no es casualidad: tiene una estrella.`, glad: `Me alegra que a ${n} le vaya tan bien.`, envy: `Tanta suerte la de ${n}... algo raro hay.`, avoid: `Desde que pasa lo de ${n}, prefiero no cruzármelo.`, care: `Pobre ${n}: todo le sale mal. No pienso dejarlo solo.`, calm: `Dicen que ${n} trae mala suerte. Yo no creo en esas cosas.` }[o.st];
    if (t) return w.get(h.luckSaid, 'Sex')?.sex === 'F' ? t.replace('cruzármelo', 'cruzármela').replace('dejarlo solo', 'dejarla sola') : t;
  }
  if (h.luck && tick - (h.luckAt ?? tick) > TPD / 3 && some(key, tick + 250, 0.3)) {
    if (tick - (h.luckShow ?? -1e9) < TPD / 4) return h.luck > 0 ? 'No sé cómo me salvé de esa.' : 'Otra vez a mí. Siempre a mí.';
    return h.luck > 0 ? 'Últimamente todo me sale bien.' : person && around(w, key, tick).avoid.length > 1 ? 'Me doy cuenta de que me esquivan. ¿Qué hice?' : 'No me sale una bien.';
  }
  return '';
}
// Quiénes lo siguen y quiénes lo evitan ahora.
function around(w, key, tick) {
  const out = { follow: [], avoid: [], envy: [], care: [] };
  for (const e of w.query('Brain')) { const b = w.get(e, 'Brain'); if (b.omen) { const q = omenOf(b, key, tick); if (q && out[q.st]) out[q.st].push(e); } }
  return out;
}
// Para la ficha: [[dibujo, texto, etiqueta]].
export function luckRows(w, grid, x, tick) {
  const h = typeof x === 'number' ? w.get(x, 'Brain') : x, key = typeof x === 'number' ? x : x.e; if (!h?.luck) return [];
  const days = Math.floor((tick - (h.luckAt ?? tick)) / TPD), rows = [[h.luck > 0 ? 'star' : 'tense', h.luck > 0 ? 'se enferma poco, sus heridas cierran rápido y casi todo le sale bien. No le cura ninguna enfermedad' : 'se enferma más, se cura lento y casi nada le sale bien', h.luck > 0 ? 'Con la bendición:' : 'Con la maldición:']];
  rows.push(['info', days < 1 ? 'desde hoy' : days === 1 ? 'desde hace 1 día' : `desde hace ${days} días`, 'La lleva:']);
  if (h.luckSaves) rows.push(['heart', h.luckSaves === 1 ? '1 vez' : `${h.luckSaves} veces`, 'Se salvó de milagro:']);
  if (typeof x !== 'number') {
    let a = 0, b = 0; for (const c of [...grid.critters ?? [], ...grid.bugs ?? []]) if (c.omen && !c.gone) { const q = omenOf(c, key, tick); if (q?.st === 'follow') a++; else if (q?.st === 'avoid') b++; }
    if (a) rows.push(['pals', a === 1 ? 'uno de los suyos' : `${a} de los suyos`, 'Comen donde come:']); if (b) rows.push(['tense', b === 1 ? 'uno de los suyos' : `${b} de los suyos`, 'Lo evitan:']);
    return rows;
  }
  const A = around(w, key, tick), who = L => (w.has(L[0], 'Person') ? L.slice(0, 5).map(e => nameOf(w, e)).join(', ') + (L.length > 5 ? ` y ${L.length - 5} más` : '') : L.length === 1 ? 'uno de los suyos' : `${L.length} de los suyos`);
  for (const [k, ic, t] of [['follow', 'pals', 'Lo siguen:'], ['avoid', 'tense', 'Lo evitan:'], ['envy', 'tense', 'Le tienen envidia:'], ['care', 'heart', 'No le dan la espalda:']]) if (A[k].length) rows.push([ic, who(A[k]), t]);
  if (!A.follow.length && !A.avoid.length && !A.envy.length && !A.care.length) rows.push(['info', 'todavía nadie se dio cuenta', 'Los demás:']);
  return rows;
}
export { luckOf };
