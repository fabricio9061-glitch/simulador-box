// Las noticias. Lo pidió el dueño (31 dic): que lo que pasa en un pueblo no lo sepan todos a la vez. Se entera el que estuvo ahí, y los demás cuando alguien se lo
// cuenta; algunos no se enteran nunca. Y sobre lo mismo, cada uno saca su conclusión.
// · En la gente de verdad más de la mitad de lo que se charla es sobre otras personas (Dunbar, 2004, doi.org/10.1037/1089-2680.8.2.100), y lo nuevo se cuenta mucho al
//   principio y deja de interesar en días. Por eso lo viejo casi no se cuenta, y el que anda solo se entera tarde o nunca.
// · Lo que cada uno sabe vive en su cabeza: Brain.hum.news = [{ id, k, t, at, got, from, fromN, saw, c, d, take, b }]
//     k: 'raid' (los atacaron), 'deal' (un trato), 'aid' (les trajeron comida), 'exile' (quien manda castigó a alguien) · t: en qué pueblo pasó
//     at: cuándo pasó · got: cuándo se enteró · saw: 1 si estuvo, 2 si solo oyó el grito · c: cuánto lo cree, de 0 a 1 · d: lo que sabe del asunto · take: cómo lo tomó
//   d es suyo: el que oyó el grito no sabe quién salió a pelear hasta que alguien se lo dice. Nunca leas la noticia de otro para decidir por este.
// · v.brew: el ataque que está pasando y quién ve qué. v.talk: lo que pasó de verdad, solo para la ficha y para el que extraña a alguien que echaron.
// Lo que cambia, siempre a través de esa persona: lo que quiere a quien guía o al que los defendió (social.js), cómo ve a los otros (life.js) y su costumbre (customs.js).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { mindOf } from '../ai/mind.js';
import { spite } from '../ai/own-way.js?v=816';
import { lifeStage } from '../entities/spawn.js';
import { nameOf } from './family.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalOf, realmId } from './realm.js?v=816';
import { relation } from './diplomacy.js';
import { rulerOf } from './peoples.js?v=816';
import { bond, opinion } from './social.js';
import { feel } from './feelings.js';
import { invaders } from './invaders.js?v=816';
import { exiledOne, lived, tieWord, viewOf, wary } from './life.js?v=816';
import { learnUse } from './customs.js?v=816';

const EYES = 13, MAX = 10, KEEP = 12 * TPD, BELIEVE = 0.3, EVERY = 60;
const HEAT = { raid: 1, exile: 1, aid: 0.7, deal: 0.45 };                  // cuánto da que hablar
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, id = v => v?.id ?? 0, cap = s => s[0].toUpperCase() + s.slice(1);
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', at = (w, e) => w.get(e, 'Position');
const gap = (w, a, b) => { const p = at(w, a), q = at(w, b); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 1e9; };
const byId = (root, t) => allVillages(root).find(v => id(v) === t) ?? null;
const tally = (grid, k) => { if (grid) { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; } };
const up = b => b && !b.asleep && !b.mad?.z;                                // despierto y en sus cabales
const alive = (w, e) => e != null && w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass');
const talks = (w, e) => { const a = w.get(e, 'Age'); return !a || a.ticks > 3 * TPD; };   // el bebé no cuenta ni entiende
export const newsOf = (w, e) => w.get(e, 'Brain')?.hum?.news ?? [];
const find = (w, e, n) => newsOf(w, e).find(q => q.id === n) ?? null;
// Cuánto le interesa todavía: lo de su pueblo más, y cada día que pasa menos.
const heat = (w, e, N, tick) => HEAT[N.k] * (N.t === townOf(w, e) ? 1 : 0.5) * Math.exp(-(tick - N.at) / (2.2 * TPD));

// ---- cómo lo toma cada uno ----
// Compiten varias maneras de tomárselo y gana la que más va con él. h: su propio modo, siempre el mismo ante la misma noticia.
function takeOf(w, e, N, root) {
  if (N.c < BELIEVE) return 'doubt'; if (N.t !== townOf(w, e)) return 'far';
  const d = N.d, m = mindOf(w, e), S = {}, op = o => (o != null && w.has(o, 'Person') ? opinion(w, e, o) : 0), h = k => 0.22 * hash(e, N.at, k.length * 31 + k.charCodeAt(0));
  if (N.k === 'raid') {
    const L = rulerOf(w, byId(root, N.t)); N.b = L ?? undefined;
    if (d.me) S.proud = 0.35 + 0.45 * m.bold;
    if (L != null && L !== e && w.has(L, 'Person')) S.blame = 0.18 + 0.2 * m.nervous + 0.15 * m.bold - 0.6 * op(L) + (d.boss === 'hid' ? 0.35 : d.boss === 'fought' ? -0.4 : 0) + 0.5 * wary(w, e, L, N.got).k;
    if (d.foe != null) S.foe = 0.22 + 0.4 * m.bold + 0.2 * spite(w, e) - 0.4 * viewOf(w, e, d.race ?? null, d.foe, N.got).k;
    if (d.hero != null && d.hero !== e) S.hero = 0.22 + 0.4 * m.social + 0.15 * m.curious + 0.35 * op(d.hero);
    S.fear = 0.12 + 0.6 * m.nervous + 0.25 * (1 - m.bold); S.calm = 0.2 + 0.3 * (1 - m.nervous) + 0.25 * (1 - m.active);
  } else if (N.k === 'deal') {
    const V = viewOf(w, e, d.race ?? null, d.foe, N.got).k; S.gain = 0.25 + 0.35 * m.social + 0.3 * m.curious + 0.4 * V; S.wary = 0.12 + 0.4 * m.nervous + 0.3 * (1 - m.social) - 0.4 * V; S.calm = 0.3 + 0.3 * (1 - m.curious);
  } else if (N.k === 'aid') {
    S.thanks = 0.35 + 0.5 * m.social; S.shame = 0.1 + 0.45 * m.bold + 0.35 * (1 - m.social) + 0.15 * spite(w, e);
  } else {
    if (d.who === e || d.by === e) return 'own';
    const love = op(d.who), like = op(d.by), out = d.how === 'spared' ? -0.5 : 0;
    S.unfair = 0.25 + 0.25 * m.social + 0.8 * love - 0.5 * like + (d.how === 'dead' ? 0.25 : 0) + (tieWord(w, e, d.who) ? 0.8 : 0) + out;
    S.fair = 0.15 - 0.8 * love + 0.6 * like + 0.2 * (1 - m.social) + (d.voted ? 0.3 : 0) - out;
    S.fear = 0.1 + 0.5 * m.nervous - 0.25 * m.bold + (d.how === 'dead' ? 0.2 : 0) + out; S.calm = 0.2 + 0.25 * (1 - m.active);
  }
  let best = 'calm', bs = -9; for (const k in S) { const s = S[k] + h(k); if (s > bs) { bs = s; best = k; } }
  return best;
}
// Lo que le deja. c: el que lo vio, entero; al que se lo contaron, según cuánto lo creyó.
const ARMS = { proud: 1.3, foe: 1.35, fear: 1.2, hero: 1, blame: 0.85, calm: 0.45 }, HOST = { foe: 1.6, fear: 1.2, proud: 0.7, hero: 0.7, blame: 0.7, calm: 0.3 };
function settle(w, e, N, tick) {
  const { take, c, d } = N, m = mindOf(w, e), M = w.get(e, 'Mood'), told = N.saw === 1 ? {} : { told: N.fromN?.split(' ')[0] }; if (take === 'doubt' || take === 'far') return;
  if (N.k === 'raid') {
    learnUse(w, e, 'raids', c, { arms: ARMS[take], host: HOST[take], trade: HOST[take] });
    if (take === 'blame') bond(w, e, N.b, -0.2 * c, false);
    else if (take === 'hero') bond(w, e, d.hero, 0.22 * c, false);
    else if (take === 'proud') feel(w, e, 'orgullo', 'defendió a los suyos', tick, TPD / 4);
    else if (take === 'foe') lived(w, e, { k: 'raid', who: null, tie: 'yo', by: null, name: d.place, town: d.foe, place: d.place, race: d.race ?? null, w: 0.55 * c, ...told }, tick);
    else if (take === 'fear' && M) { M.stress = Math.min(0.9, M.stress + 0.12 * c); feel(w, e, 'miedo', 'atacaron su pueblo', tick, 400); }
  } else if (N.k === 'deal') learnUse(w, e, 'deals', c, take === 'gain' ? { trade: 1.45 } : take === 'wary' ? { trade: -0.3, arms: -0.5, host: -1 } : { trade: 0.7 });
  else if (N.k === 'aid') {
    learnUse(w, e, 'aids', c, take === 'thanks' ? { host: 1.15 } : { host: 0.2, trade: 0.4 });
    if (take === 'thanks') lived(w, e, { k: 'aid', who: null, tie: 'yo', by: null, name: d.place, town: d.foe, place: d.place, race: d.race ?? null, w: 0.5 * c, ...told }, tick);
  } else {
    if ((d.how === 'dead' || d.how === 'gone' || d.how === 'fled')) exiledOne(w, e, { ...d, town: N.t }, tick, told.told);   // a los suyos no se les va (life.js)
    if (d.voted || take === 'own') return;                                // lo decidió el pueblo: nadie le echa la culpa a quien manda
    const k = d.how === 'dead' ? 1 : d.kind === 'kill' ? 0.6 : 0.4, love = opinion(w, e, d.who) + (tieWord(w, e, d.who) ? 0.3 : 0);
    if (w.has(d.by, 'Person')) bond(w, e, d.by, (take === 'fair' ? 0.05 : take === 'calm' ? -0.03 : take === 'fear' ? -0.08 : -(0.1 + Math.max(0, love) * 0.5)) * k * c, false);
    if (M) M.stress = Math.min(1, M.stress + (take === 'fear' ? 0.18 : take === 'unfair' ? 0.12 : 0.03) * k);
    ((w.get(e, 'Brain').hum ??= { y: {} }).tyranny = { who: d.name, by: d.by, how: d.how, at: tick, F: d.F });
  }
}
// Se entera. how: { saw } o { from: quién se lo contó, c: cuánto lo cree }. Devuelve si para él era nuevo.
export function hear(w, root, e, F, d, how, tick) {
  const b = w.get(e, 'Brain'); if (!b || !alive(w, e)) return false;
  const H = (b.hum ??= { y: {} }), L = (H.news ??= []), old = L.find(q => q.id === F.id), c = r2(clamp(how.c ?? 1, 0, 1));
  if (old) {                                                              // no lo creía, y se lo cuenta otro: empieza a creer
    if (old.take !== 'doubt' || how.from == null || how.from === old.from) return false;
    old.c = r2(1 - (1 - old.c) * (1 - c)); if (old.c < BELIEVE) { old.from = how.from; return false; }
    Object.assign(old, { d: { ...d }, from: how.from, fromN: nameOf(w, how.from), got: tick }); old.take = takeOf(w, e, old, root); settle(w, e, old, tick); return true;
  }
  const N = { id: F.id, k: F.k, t: F.t, at: F.at, got: tick, c, d: { ...d }, ...(how.saw && { saw: how.saw }), ...(how.from != null && { from: how.from, fromN: nameOf(w, how.from) }) };
  N.take = takeOf(w, e, N, root); L.push(N); settle(w, e, N, tick);
  if (L.length > MAX) L.splice(L.reduce((k, q, i) => (q !== N && heat(w, e, q, tick) < heat(w, e, L[k], tick) ? i : k), 0), 1);
  return true;
}

// ---- contarlo ----
// a le cuenta a o lo que más le interesa de lo que el otro no sabe. Devuelve la noticia, o null si no tenía nada para decirle.
export function tellNews(w, root, a, o, tick) {
  if (!alive(w, o) || !talks(w, a) || !talks(w, o)) return null;
  let N = null, best = 0.06; for (const q of newsOf(w, a)) { if (q.take === 'doubt' || (q.k === 'exile' && q.d.who === o)) continue; const s = heat(w, a, q, tick), K = s > best && find(w, o, q.id); if (s > best && (!K || (K.take === 'doubt' && K.from !== a))) { best = s; N = q; } }
  if (!N) return null;
  const c = N.c * clamp(0.62 + 0.6 * opinion(w, o, a) - 0.12 * mindOf(w, o).nervous + (tieWord(w, o, a) ? 0.15 : 0), 0.1, 0.95);
  const { me, ...d } = N.d; if (me && d.hero == null && N.k === 'raid') { d.hero = a; d.heroN = nameOf(w, a); d.heroF = fem(w, a); }   // «yo salí a pelear»
  return hear(w, root, o, N, d, { from: a, c }, tick) ? N : null;
}

// ---- lo que pasa ----
const near = (w, spots, r, also = []) => { const S = new Set(also.filter(e => alive(w, e))); for (const o of w.query('Person', 'Brain', 'Position')) { const b = w.get(o, 'Brain'); if (up(b) && !b.inside && spots.some(q => Math.hypot(q.x - at(w, o).x, q.y - at(w, o).y) < r)) S.add(o); } return S; };
const note = (v, F, d) => { (v.talk ??= []).push({ ...F, d }); if (v.talk.length > 5) v.talk.shift(); };
// Un trato entre dos reinos (trade.js): lo saben el que fue, el que atendió y los que estaban al lado.
export function newsDeal(w, root, v, u, e, host, tick) {
  for (const [a, b] of [[v, u], [u, v]]) {
    const F = { id: `t${id(a)}-${id(b)}-${tick}`, k: 'deal', t: id(a), at: tick }, d = { tp: factionOf(a).name, foe: id(b), place: factionOf(b).name, race: b.race ?? null, who: nameOf(w, e) };
    note(a, F, d); for (const o of near(w, [at(w, e)].filter(Boolean), 7, [e, host])) if (townOf(w, o) === id(a)) hear(w, root, o, F, d, { saw: 1 }, tick);
  }
}
// Alguien les trajo comida cuando pasaban hambre (envoy.js).
export function newsAid(w, root, v, u, e, host, tick) {
  const F = { id: `c${id(u)}-${tick}`, k: 'aid', t: id(u), at: tick }, d = { tp: factionOf(u).name, foe: id(v), place: factionOf(v).name, race: v.race ?? null, who: nameOf(w, e) };
  note(u, F, d); for (const o of near(w, [at(w, e)].filter(Boolean), 9, [e, host])) hear(w, root, o, F, d, { saw: 1 }, tick);
}
// Quien manda castigó a alguien, o quiso (orders.js). Si lo votaron, todos los que votaron ya lo saben.
export function newsExile(w, root, v, S, how, extra, tick) {
  const L = S.by, F = { id: `x${id(v)}-${S.at}-${S.who}`, k: 'exile', t: id(v), at: tick };
  const d = { tp: factionOf(v).name, who: S.who, name: S.name, F: S.fem ?? (w.has(S.who, 'Sex') && fem(w, S.who)), by: L, byN: w.has(L, 'Person') ? nameOf(w, L) : 'quien mandaba', byF: w.has(L, 'Sex') && fem(w, L), race: w.get(L, 'Person')?.race ?? null, how, kind: S.kind, ...(S.voted && { voted: 1 }) };
  note(v, F, d); const see = near(w, [S.who, S.doer].map(e => at(w, e)).filter(Boolean), EYES, [S.who, L, S.doer, ...extra]);
  if (S.voted) for (const o of w.query('Person', 'Home')) if (townOf(w, o) === id(v) && alive(w, o) && lifeStage(w, o) !== 'young') see.add(o);
  for (const o of see) hear(w, root, o, F, d, { saw: 1 }, tick);
}
// Un ataque dura un rato: mientras pasa, se anota qué ve cada uno; cuando termina, cada uno se queda con eso. El que dormía no vio nada.
const FIGHTS = new Set(['Defend', 'Repel', 'Stand', 'Succor', 'Brawl']), RUNS = new Set(['Flee', 'Hide', 'TakeCover', 'FleeFire']);
function watch(w, grid, root, v, folk, tick) {
  let B = v.brew; const hot = tick - (v.raidedAt ?? -1e9) < 300;
  if (!B) { if (!hot || tick - (v.brewed ?? -1e9) < TPD / 2) return; B = v.brew = { id: `r${id(v)}-${tick}`, at: tick, foe: null, seen: {}, me: {} }; }
  const L = invaders(w, grid, v, tick);
  if (L.length) {
    if (B.foe == null) { const t = townOf(w, L[0]), u = byId(root, t); if (u) Object.assign(B, { foe: t, place: factionOf(u).name, race: u.race ?? null }); }
    const R = rulerOf(w, v), J = e => w.get(e, 'Brain').job?.type, fighters = folk.filter(e => FIGHTS.has(J(e)) && L.some(x => gap(w, x, e) < 8));
    for (const e of fighters) B.me[e] = 1;
    for (const e of folk) {
      const b = w.get(e, 'Brain'), S = B.seen[e], hit = b.struck && L.includes(b.struck.by) && tick - b.struck.at < 60, n = b.inside ? 0 : L.filter(x => gap(w, x, e) < EYES).length;
      if (!up(b) && !hit) continue;
      if (!n && !hit) { if (!S && (b.alertUntil ?? 0) > tick) B.seen[e] = { s: 2 }; continue; }
      const q = S?.s === 1 ? S : (B.seen[e] = { s: 1, n: 0, h: {} }); q.n = Math.max(q.n, n, 1);
      for (const f of fighters) if (f !== e && gap(w, f, e) < 10) q.h[f] = (q.h[f] ?? 0) + 1;
      if (R != null && R !== e && gap(w, R, e) < EYES) { if (fighters.includes(R)) q.b = 'fought'; else if (RUNS.has(J(R)) && q.b !== 'fought') q.b = 'hid'; }
    }
  }
  if (hot) return;
  v.brew = null; v.brewed = tick; const F = { id: B.id, k: 'raid', t: id(v), at: B.at }, base = { tp: factionOf(v).name, foe: B.foe, place: B.place ?? 'otro pueblo', race: B.race ?? null }; note(v, F, base);
  for (const [k, q] of Object.entries(B.seen)) {
    const e = +k; if (!alive(w, e)) continue; if (q.s === 2) { hear(w, root, e, F, base, { saw: 2, c: 0.8 }, tick); continue; }
    const top = Object.entries(q.h).filter(([o]) => w.has(+o, 'Person')).sort((a, b) => b[1] - a[1])[0], h = top && +top[0];
    hear(w, root, e, F, { ...base, n: q.n, ...(B.me[k] && { me: 1 }), ...(h != null && { hero: h, heroN: nameOf(w, h), heroF: fem(w, h) }), ...(q.b && { boss: q.b }) }, { saw: 1 }, tick);
  }
}

// ---- cada paso ---- (main.js)
export function tidingsSystem(w, grid, root, rng, tick) {
  if (!root || tick % 20) return;
  const towns = allVillages(root), folk = [...w.query('Person', 'Health', 'Brain', 'Position', 'Home')].filter(e => !w.has(e, 'Carcass'));
  for (const v of towns) if (v.center && (v.brew || tick - (v.raidedAt ?? -1e9) < 300)) watch(w, grid, root, v, folk.filter(e => townOf(w, e) === id(v)), tick);
  if (tick % EVERY) return;
  const realm = {}; for (const v of towns) realm[id(v)] = v;
  const enemy = (a, b) => { const p = realm[townOf(w, a)], q = realm[townOf(w, b)]; return !!p && !!q && p !== q && realmId(p) !== realmId(q) && relation(capitalOf(root, p), realmId(q)).state === 'war'; };
  // De boca en boca: el que sabe algo se lo cuenta al que tiene al lado. El sociable cuenta y escucha más; al que casi no se da con nadie le llega tarde, o no le llega.
  const awake = folk.filter(e => up(w.get(e, 'Brain')));
  for (const a of awake) {
    const L = newsOf(w, a); if (!L.length) continue;
    for (let i = L.length - 1; i >= 0; i--) if (tick - L[i].at > KEEP) L.splice(i, 1);   // de lo viejo ya no se acuerda
    const hot = L.reduce((m, q) => (q.take === 'doubt' ? m : Math.max(m, heat(w, a, q, tick))), 0), ma = mindOf(w, a); if (hot < 0.06 || rng() > (0.12 + 0.5 * ma.social) * hot) continue;
    const p = at(w, a);
    for (const o of awake) {
      if (o === a) continue; const q = at(w, o); if (Math.abs(q.x - p.x) > 3 || Math.abs(q.y - p.y) > 3 || enemy(a, o) || opinion(w, a, o) < -0.35 || rng() > 0.35 + 0.6 * mindOf(w, o).social) continue;
      if (tellNews(w, root, a, o, tick)) { tally(grid, 'cuentaNoticia'); floatText(p.x, p.y - 1.2, '¿Te enteraste?', '#f4e6c8', 'people'); break; }
    }
  }
  // El que tenía cerca a alguien que echaron y pasó un día sin verlo se da cuenta solo.
  if (tick % 300 === 0) for (const v of towns) for (const F of v.talk ?? []) if (F.k === 'exile' && ['gone', 'fled', 'dead'].includes(F.d.how) && tick - F.at > TPD && tick - F.at < 1.5 * TPD) for (const e of folk) if (townOf(w, e) === F.t && !find(w, e, F.id) && w.has(F.d.who, 'Person') && tieWord(w, e, F.d.who)) hear(w, root, e, F, F.d, { c: 0.7 }, tick);
}

// ---- en palabras ----
const TAKE = {
  proud: () => 'Está orgulloso de haber salido a pelear', blame: (N, w) => (w.has(N.b, 'Person') ? `Cree que ${nameOf(w, N.b)} no los cuidó` : 'Cree que quien mandaba no los cuidó'), foe: N => `Les tomó bronca a los de ${N.d.place}`, hero: N => `Admira a ${N.d.heroN}, que les hizo frente`,
  fear: N => (N.k === 'raid' ? 'Tiene miedo de que vuelvan' : 'Piensa que mañana le puede tocar'), calm: N => (N.k === 'deal' ? 'Le da lo mismo' : 'Dice que ya pasó'), gain: () => 'Le parece que conviene tratar con ellos', wary: () => 'Cree que algo quieren', thanks: () => 'Está agradecido', shame: () => 'No le gusta deberle nada a nadie',
  unfair: () => 'Le parece injusto', fair: N => (N.d.how === 'spared' ? 'Le parece bien' : 'Cree que se lo buscó'), doubt: () => 'No termina de creerlo', far: () => 'Le suena lejos', own: () => '',
};
export function sayNews(N, mine = true) {
  const d = N.d, him = d.F ? 'la' : 'lo', town = mine ? 'el pueblo' : d.tp;
  if (N.k === 'raid') return `Gente de ${d.place} atacó ${town}`;
  if (N.k === 'deal') return `${mine ? 'Hicieron' : `En ${town} hicieron`} un trato con ${d.place}`;
  if (N.k === 'aid') return `${d.who}, de ${d.place}, trajo comida ${mine ? 'cuando pasaban hambre' : `a ${town}`}`;
  return { dead: `${d.byN} mandó matar a ${d.name}`, gone: `${d.voted ? 'El pueblo votó echar' : `${d.byN} echó`} a ${d.name}`, fled: `${d.name} se escapó antes de que ${him} agarraran`, spared: `${d.byN} perdonó a ${d.name}`, stopped: `Los vecinos no dejaron que ${d.byN} tocara a ${d.name}`, beaten: `${d.name} no se dejó ${d.kind === 'kill' ? 'matar' : 'echar'} por ${d.byN}` }[d.how] ?? `${d.byN} castigó a ${d.name}`;
}
const ICON = { raid: 'sword', deal: 'chest', aid: 'berry', exile: 'tense' };
const takeText = (w, e, N) => { const t = N.take === 'far' && N.saw === 1 ? '' : TAKE[N.take]?.(N, w) ?? ''; return fem(w, e) ? t.replace('orgulloso', 'orgullosa').replace('agradecido', 'agradecida') : t; };
// [[dibujo, qué sabe y cómo lo tomó, cómo se enteró]] de lo más nuevo a lo más viejo.
export const newsRows = (w, e) => newsOf(w, e).slice().sort((a, b) => b.at - a.at).slice(0, 5).map(N => {
  const t = takeText(w, e, N); return [ICON[N.k], `${cap(sayNews(N, N.t === townOf(w, e)))}, el día ${Math.floor(N.at / TPD) + 1}.${t ? ` ${t}` : ''}`, N.saw === 1 ? 'Estuvo ahí:' : N.saw === 2 ? 'Oyó el grito:' : N.fromN ? `Se lo contó ${N.fromN.split(' ')[0]}:` : 'Se dio cuenta:'];
});
export function newsThought(w, e, tick) {
  const N = newsOf(w, e).filter(q => tick - q.got < TPD / 3).sort((a, b) => b.got - a.got)[0]; if (!N || (Math.floor(tick / 300) + e) % 2) return '';
  const who = o => (w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'quien manda');
  return { proud: 'Salí a pelear por los míos. Lo haría de nuevo.', blame: `¿Y ${who(N.b)} dónde estaba cuando nos atacaron?`, foe: `Los de ${N.d.place} me las van a pagar.`, hero: `Si no fuera por ${N.d.heroN?.split(' ')[0]}, no sé qué pasaba.`, fear: N.k === 'raid' ? '¿Y si vuelven esta noche?' : 'Mejor no llamar la atención.', gain: `Nos conviene llevarnos bien con ${N.d.place}.`, wary: `Los de ${N.d.place} algo quieren. Nadie da nada porque sí.`, thanks: `Lo de ${N.d.place} no me lo olvido.`, shame: 'No necesitamos que nadie nos dé de comer.', unfair: `Lo que le hicieron a ${N.d.name?.split(' ')[0]} no está bien.`, fair: `${N.d.name?.split(' ')[0]} se lo buscó.`, doubt: `${N.fromN?.split(' ')[0]} cuenta cada cosa... No sé si creerle.` }[N.take] ?? '';
}
// Para la ficha del pueblo: de lo que pasó, cuántos se enteraron y qué piensan. folk: su gente.
const MANY = {
  proud: ['con orgullo de haber peleado', 'con orgullo de haber peleado'], blame: ['le echa la culpa a quien manda', 'le echan la culpa a quien manda'], foe: ['con bronca contra ellos', 'con bronca contra ellos'], hero: ['admira a quien los defendió', 'admiran a quien los defendió'],
  fear: ['con miedo', 'con miedo'], calm: ['no le da importancia', 'no le dan importancia'], gain: ['cree que conviene', 'creen que conviene'], wary: ['desconfía', 'desconfían'], thanks: ['agradece', 'agradecen'], shame: ['no quiere deberle nada a nadie', 'no quieren deberle nada a nadie'],
  unfair: ['cree que es injusto', 'creen que es injusto'], fair: ['cree que se lo buscó', 'creen que se lo buscó'], doubt: ['no lo cree', 'no lo creen'],
};
export function talkRows(w, v, folk, tick) {
  const out = (v.talk ?? []).filter(F => tick - F.at < 8 * TPD).reverse().map(F => {
    const N = {}; let n = 0; for (const e of folk) { const q = find(w, e, F.id); if (!q) continue; n++; if (MANY[q.take]) N[q.take] = (N[q.take] ?? 0) + 1; }
    const say = Object.entries(N).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${c} ${MANY[k][c > 1 ? 1 : 0]}`).join(', ');
    return [ICON[F.k], `${!n ? 'No se enteró nadie' : n >= folk.length ? 'Lo saben todos' : `Lo ${n === 1 ? 'sabe 1' : `saben ${n}`} de ${folk.length}`}${say ? `: ${say}` : ''}`, `${cap(sayNews(F))}, el día ${Math.floor(F.at / TPD) + 1}:`];
  });
  return out.length ? { sum: out[0][2].replace(/, el día.*/, ''), rows: out } : null;
}
