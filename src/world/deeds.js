// Lo que hace quien juega con sus propias manos, para los logros (core/achievements.js): a quién salvó, a quién juntó con quién, qué hizo con
// sus poderes y qué tierra armó. Lo pidió el dueño: un logro se gana haciendo algo, no dejando pasar el tiempo.
//
// Cómo funciona: al levantar a un ser se le saca una foto de lo que le pasaba (se quemaba, lo perseguían, se helaba) y al soltarlo se mira si
// quedó mejor. Lo que tarda en verse (que tome agua, que quede preñada, que una familia lo adopte) queda en una lista corta de esperas, que se
// mira cada tanto y se vence; la que puede llevar días se guarda con la partida. Acá solo se mira el mundo: nada cambia.
import { TICKS_PER_DAY } from '../core/time.js';
import { did, has, most } from '../core/achievements.js?v=747';
import { CAUSE, eats } from '../data/foodweb.js';
import { isSnake } from '../data/snake-kinds.js?v=747';
import { lifeStage } from '../entities/spawn.js';
import { B, FIRST_LAND } from './biomes.js';
import { tileAt, wetAt } from './anywhere.js';
import { drinkableNear, lakeAt } from './lakes.js';
import { stallOf } from './stall.js?v=747';
import { freezing } from './cold-blood.js';
import { coldAt } from './frost.js';
import { icyAt } from './ice-sea.js';
import { isleAt } from './ice-isle.js';
import { ownerAt, allVillages } from './kingdoms.js';

const FIERCE = new Set(['lion', 'bear', 'caiman', 'shark', 'orca']);      // los cinco que hay que animarse a agarrar
const PROWL = new Set([...FIERCE, 'camazotz', 'dragon', 'wolf', 'jaguar', 'polar']);            // los que asustan a un pueblo
const MEMORY = TICKS_PER_DAY;                                             // cuánto se acuerda de lo que le pasaba a alguien que se sigue moviendo con la mano

let waits = [], before = new Map(), lifts = new Map(), gusts = new WeakSet(), chart = null, made = null;
// Otro mundo, u otra partida: nada de lo anterior vale.
export function forget() { waits = []; before = new Map(); lifts = new Map(); chart = made = null; }

// ---- mirar a un ser ----
const bodyOf = o => o.c ?? o.b;
const keyOf = o => (o.e != null ? o.e : bodyOf(o));
const kindOf = (w, o) => (o.e != null ? w.get(o.e, 'Species')?.id : bodyOf(o).k);
const alive = (w, o) => (o.e != null ? w.has(o.e, 'Health') : !bodyOf(o).gone);
const spotOf = (w, o) => (o.e != null ? w.get(o.e, 'Position') : bodyOf(o));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const burning = (w, o, tick) => (o.e != null ? w.has(o.e, 'OnFire') || w.get(o.e, 'Health')?.aflame > tick : bodyOf(o).aflame > tick);
const inSea = (grid, p) => { const i = tileAt(grid, p.x, p.y); return i >= 0 && wetAt(grid, i) && !!lakeAt(grid, i)?.sea; };
// La madre, si es una cría y ella sigue viva: { x, y }.
function momOf(w, o) {
  if (o.c) return o.c.young && o.c.mom && !o.c.mom.gone ? o.c.mom : null;
  if (o.e == null || !w.has(o.e, 'Age') || lifeStage(w, o.e) !== 'young') return null;
  const m = w.get(o.e, 'Family')?.mother;
  return m != null && w.has(m, 'Health') ? w.get(m, 'Position') : null;
}
// Lo que está cazando alguien: ¿es este?
const after = (p, o) => !!p && p.kind !== 'carrion' && (o.e != null ? [p, p.e, p.q].includes(o.e) : [p, p.c, p.e, p.q].some(q => q != null && (q === bodyOf(o) || q === bodyOf(o).e)));
// Los que lo vienen cazando ahora.
function huntersOf(w, grid, o) {
  const out = [];
  for (const e of w.query('Brain', 'Health')) { const j = w.get(e, 'Brain').job; if (j?.type === 'Hunt' && j.target != null && after(j.target, o)) out.push({ e }); }
  for (const c of grid.critters ?? []) if (!c.gone && !c.aloft && (after(c.prey, o) || (o.e != null && c.preyE === o.e))) out.push({ c });
  return out;
}
// A quién caza este ahora, si caza a alguien vivo: { e } o { c }.
function quarry(w, o) {
  const j = o.e != null ? w.get(o.e, 'Brain')?.job : null, p = j ? (j.type === 'Hunt' ? j.target : null) : o.c?.prey ?? o.c?.preyE;
  if (p == null || p.kind === 'carrion') return null;
  const c = p.c ?? (typeof p === 'object' && p.k ? p : null), e = typeof p === 'number' ? p : p.e ?? p.q;
  return c && !c.gone ? { c } : e != null && w.has(e, 'Health') ? { e } : null;
}
const fighting = (w, e) => { const j = w.get(e, 'Brain')?.job; return j?.type === 'Brawl' && j.phase === 'fight' && w.has(j.foe, 'Health') ? j.foe : null; };

// ---- la mano ----
export function lifted({ world: w, grid, tick }, o) {
  const id = kindOf(w, o), p = spotOf(w, o), key = keyOf(o), was = before.get(key), k = isSnake(id) ? 'snake' : id;
  did('mano'); did('alza_' + k);
  const n = (lifts.get(key) ?? 0) + 1; lifts.set(key, n); most('mismo', n);
  if (o.e != null && w.get(o.e, 'Leader')?.rank === 'king') did('rey');
  const now = { fire: burning(w, o, tick), hunters: huntersOf(w, grid, o), foe: id === 'human' ? fighting(w, o.e) : null };   // lo que le hace otro: vale siempre
  if (was && tick - was.at < MEMORY) { Object.assign(was, now, { at: tick }); return; }   // lo sigue moviendo: de lo demás vale lo que le pasaba la primera vez, no lo que le hizo la mano
  const c = o.c, mom = momOf(w, o), needs = o.e != null ? w.get(o.e, 'Needs') : null, i = tileAt(grid, p.x, p.y);
  before.set(key, {
    at: tick, x: p.x, y: p.y, ...now,
    dry: !!c && c.s === 'beached', flop: c?.k === 'pfish' && c.s === 'flop',
    chill: freezing(o.e != null ? w.get(o.e, 'Brain') : c), lost: !!mom && gap(mom, p) >= 8,
    parched: needs?.thirst < 0.25 && id !== 'human' ? needs.thirst : null,
    swims: id === 'human' && w.get(o.e, 'Mover').swim > 0,
    town: PROWL.has(id) && ownerAt(grid, i) >= 0, stray: (id === 'dog' || id === 'cat') && !w.has(o.e, 'Pet'), cherry: c?.on === 'cherry',
  });
}

// La suelta en (p.x, p.y). Lo que se ve enseguida se anota ya; lo demás queda esperando.
export function dropped(G, o) {
  const { world: w, grid, village, stats, tick } = G, key = keyOf(o), s = before.get(key);
  if (!s || !alive(w, o)) return;
  const id = kindOf(w, o), p = spotOf(w, o), i = tileAt(grid, p.x, p.y), wet = wetAt(grid, i), towns = allVillages(village).filter(v => v.center);
  const done = (what, ...flags) => { did(what); for (const f of flags) s[f] = null; };
  const wait = (what, ticks, ok, also) => waits.push({ what, until: tick + ticks, ok, also });
  s.at = tick;
  // salvar
  if (s.fire && burning(w, o, tick) && wet) done('llamas', 'fire');
  if (s.dry && inSea(grid, p)) done('varados', 'dry');
  if (s.flop && wet) done('pez', 'flop');
  if (s.swims && !wet) done('salvavidas', 'swims');
  if (s.chill && !coldAt(grid, p.x, p.y) && !icyAt(grid, p.x, p.y)) done('hielito', 'chill');
  if (s.lost) { const m = momOf(w, o); if (m && gap(m, p) <= 2.5) done('perdido', 'lost'); }
  if (s.hunters.length) { const left = s.hunters.filter(h => alive(w, h)); if (left.length && left.every(h => gap(spotOf(w, h), p) >= 12)) { done('zafo'); s.hunters = []; } }
  if (s.foe != null && w.has(s.foe, 'Health') && gap(w.get(s.foe, 'Position'), p) >= 6) done('pelea', 'foe');
  if (s.town && ownerAt(grid, i) < 0 && towns.every(v => Math.hypot(v.center[0] - p.x, v.center[1] - p.y) >= 25)) done('lejos', 'town');
  if (s.parched != null && !wet && drinkableNear(grid, Math.floor(p.x), Math.floor(p.y))) wait('sed', 900, () => alive(w, o) && w.get(o.e, 'Needs').thirst > s.parched + 0.25);
  const T = id === 'human' ? w.get(o.e, 'Brain')?.trade : null, to = T && T.phase === 'visit' ? towns.find(v => (v.id ?? 0) === T.to) : null, stall = to ? stallOf(w, to) : null;
  if (stall != null && gap(w.get(stall, 'Position'), p) < 4 && Math.hypot(p.x - s.x, p.y - s.y) > 10) did('mercadomano');
  // travesuras
  if (id === 'penguin' && !wet && grid.map.bio[i] === B.desert) did('calor');
  if (id === 'elephant' && isleAt(grid, p.x, p.y)) did('elefhielo');
  if (id === 'caiman' && towns.some(v => Math.hypot(v.center[0] - p.x, v.center[1] - p.y) < 5)) did('cocopueblo');
  if (id === 'fox') for (const e of w.query('Species', 'Health')) if (w.get(e, 'Species').id === 'chicken' && gap(w.get(e, 'Position'), p) < 2.5) { did('gallinero'); break; }
  if (id === 'chameleon' && !s.cherry && !wet && grid.map.bio[i] === B.cherry) wait('rosa', TICKS_PER_DAY, () => alive(w, o) && o.c.on === 'cherry');
  if (s.stray && ownerAt(grid, i) >= 0) later(stats, { what: 'amigo', e: o.e });
  meal(G, o, id, p, wait);
  if (o.e != null) couple(G, o, id, p);
}
// Lo que tarda días (que una familia se encariñe, que una pareja se junte) va con la partida: stats.feats.later = [{ what, e, he?, until? }].
function later(stats, q) { const L = ((stats.feats ??= {}).later ??= []); if (!L.some(o => o.what === q.what && o.e === q.e && o.he === q.he)) L.push(q); if (L.length > 40) L.shift(); }
const eaten = (stats, id, by) => Object.entries(stats.deathsOf?.[id] ?? {}).reduce((n, [cause, k]) => n + (CAUSE[cause] === by ? k : 0), 0);
// Lo dejó al lado de alguien que se lo come: ¿se lo comió ese?
function meal({ world: w, grid, stats }, o, id, p, wait) {
  if (id === 'human' || has('domicilio')) return;
  const near = new Set();
  for (const e of w.query('Species', 'Health')) { const k = w.get(e, 'Species').id; if (e !== o.e && k !== id && eats(k, id) && gap(w.get(e, 'Position'), p) < 5) near.add(k); }
  for (const c of grid.critters ?? []) if (!c.gone && c !== o.c && c.k !== id && eats(c.k, id) && gap(c, p) < 5) near.add(c.k);
  for (const by of near) { const n = eaten(stats, id, by); wait('domicilio', 900, () => !alive(w, o) && eaten(stats, id, by) > n, () => alive(w, o)); }
}
// Macho y hembra que estaban lejos: ¿ella quedó preñada de él? Con un jabalí y un cerdo, lo que viene es un cerdolí.
const MIX = { pig: 'boar', boar: 'pig' };
function couple({ world: w, stats, tick }, o, id, p) {
  const s = before.get(o.e), sex = w.get(o.e, 'Sex')?.sex;
  if (id === 'human' || !sex || lifeStage(w, o.e) !== 'adult') return;
  for (const e of w.query('Species', 'Sex', 'Health')) {
    const k = w.get(e, 'Species').id; if (e === o.e || (k !== id && k !== MIX[id]) || w.get(e, 'Sex').sex === sex || lifeStage(w, e) !== 'adult') continue;
    const q = w.get(e, 'Position'), she = sex === 'F' ? o.e : e, he = sex === 'F' ? e : o.e;
    if (gap(q, p) > 5 || Math.hypot(q.x - s.x, q.y - s.y) < 10 || w.has(she, 'Pregnancy')) continue;
    later(stats, { what: k === id ? 'celestina' : 'cruza', e: she, he, until: tick + TICKS_PER_DAY * 10 });
  }
}

// ---- los poderes ----
// Antes de que caiga el rayo: a quién le va a dar mientras cazaba, y a quién cazaba.
export function boltAim({ world: w, grid }, x, y) {
  const at = { x, y }, out = [], look = o => { if (gap(spotOf(w, o), at) < 1.9) { const q = quarry(w, o); if (q && gap(spotOf(w, q), at) > 1.9) out.push([o, q]); } };
  for (const e of w.query('Brain', 'Health', 'Position')) look({ e });
  for (const c of grid.critters ?? []) if (!c.gone) look({ c });
  return out;
}
export function boltFell({ world: w }, aim) { if (aim.some(([, q]) => alive(w, q))) did('rayocaza'); }
// Los tornados que andan por el mundo los soltó quien juega. T.took: a quiénes levantó (powers.js).
function gustLook(w, T) {
  if (!T.took) return;
  most('vuelo', T.took.size);
  if (gusts.has(T)) return;
  for (const o of T.took) if (typeof o === 'number' && (w.get(o, 'Species')?.id === 'cow')) { gusts.add(T); did('vaca'); return; }
}

// ---- hacer mundo ----
// La tierra que había al apoyar el pincel (chart) y la que ya sacó del agua quien juega en trazos anteriores (made). Con eso se sabe si lo que
// quedó es una isla nueva, un puente o una laguna, aunque la arme de a varios trazos.
export function strokeStart(map) { chart = has('islita') && has('puente') && has('oasis') ? null : { bio: map.bio.slice() }; }
// Las casillas pegadas a start que cumplen ok, como una lista.
function patch(map, start, ok) {
  const seen = new Uint8Array(map.bio.length), list = [start]; seen[start] = 1;
  for (let k = 0; k < list.length; k++) {
    const i = list[k], x = i % map.W;
    for (const j of [x ? i - 1 : -1, x < map.W - 1 ? i + 1 : -1, i - map.W, i + map.W]) if (j >= 0 && j < seen.length && !seen[j] && ok(j)) { seen[j] = 1; list.push(j); }
  }
  return list;
}
// La casilla más cercana a i que cumple ok, hasta 6 casillas; -1 si no hay.
function near(map, i, ok) {
  const X = i % map.W, Y = (i / map.W) | 0; let best = -1, bd = 7;
  for (let y = Math.max(0, Y - 6); y <= Math.min(map.H - 1, Y + 6); y++) for (let x = Math.max(0, X - 6); x <= Math.min(map.W - 1, X + 6); x++) { const d = Math.hypot(x - X, y - Y); if (d < bd && ok(y * map.W + x)) { bd = d; best = y * map.W + x; } }
  return best;
}
// Después de cada pincelada, con el mapa ya al día. i: la última casilla que tocó.
export function shaped({ grid }, brush, i) {
  const { map } = grid;
  if (!chart || chart.bio.length !== map.bio.length || i == null) return;
  if (brush === 'lower' && !has('oasis') && chart.bio[i] === B.desert && wetAt(grid, i) && lakeAt(grid, i) && !lakeAt(grid, i).sea) did('oasis');
  if ((brush !== 'raise' && brush !== 'iceisle') || (has('islita') && has('puente'))) return;
  if (map.bio[i] < FIRST_LAND) i = near(map, i, j => map.bio[j] >= FIRST_LAND && chart.bio[j] < FIRST_LAND);   // el dedo terminó en el agua: la tierra que salió al lado
  if (i < 0) return;
  if (made?.length !== map.bio.length) made = new Uint8Array(map.bio.length);
  const land = patch(map, i, j => map.bio[j] >= FIRST_LAND), was = j => chart.bio[j] >= FIRST_LAND;
  for (const j of land) if (!was(j)) made[j] = 1;
  const wild = j => was(j) && !made[j];
  if (land.length >= 12 && !land.some(wild)) { did('islita'); return; }
  if (!has('puente') && (joined(map, land, was) || joined(map, land, wild))) did('puente');
}
// ¿Quedaron juntas, en esta tierra, dos o más que antes estaban separadas?
function joined(map, land, old) {
  const known = new Uint8Array(map.bio.length); let big = 0;
  for (const j of land) if (old(j) && !known[j]) { const part = patch(map, j, old); for (const q of part) known[q] = 1; if (part.length >= 12) big++; }
  return big >= 2;
}
// Un pueblo que nace porque quien juega puso ahí al primero. Se cuentan por mundo (van con la partida).
export function founded(stats) { const F = (stats.feats ??= {}); F.founded = (F.founded ?? 0) + 1; most('reinos', F.founded); }

// ---- cada tanto ----
// Devuelve true si pasó algo de lo que se esperaba.
export function deedsTick({ world: w, grid, stats, tick }) {
  for (const T of grid.tornados ?? []) gustLook(w, T);
  let any = false; const F = stats.feats;
  if (F?.later?.length) F.later = F.later.filter(q => {
    if (q.he != null ? w.get(q.e, 'Pregnancy')?.fatherId === q.he : w.has(q.e, 'Pet')) { did(q.what); any = true; return false; }
    return w.has(q.e, 'Health') && (q.he == null || w.has(q.he, 'Health')) && !(tick > q.until);
  });
  waits = waits.filter(q => {
    if (q.ok()) { did(q.what); any = true; return false; }
    return tick < q.until && (!q.also || q.also());
  });
  return any;
}
