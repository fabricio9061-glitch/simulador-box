// Lo que quien juega saca y pone con la mano desde Terreno, además de árboles y piedras (nature-tools.js): flores, plantas chicas, matas de bayas,
// hongos, nenúfares, algas (weeds.js), corales (corals.js), telarañas (spiders.js), nidos de aves (bird-homes.js), hormigueros, termiteros, panales, madrigueras y oseras.
// · Poner: aparece ya crecido o ya cavado donde se tocó, o en el lugar más cercano donde entre, con las mismas reglas que sigue la isla (herbFree, homeFits,
//   digScore, denRoom): cada planta en su tierra y nada encimado. Una madriguera o una osera puesta está vacía: la ocupa quien quiera, cuando la encuentre.
//   La madriguera es ancha, como la que deja un cerdo hormiguero: por eso la aprovechan varios (emptyHole en warren.js, pickDen en fox-den.js).
// · Sacar: se va la casa, no los que viven ahí. Primero salen todos, sin daño, y cada uno decide qué hace.
//   Las abejas y las hormigas quedan sueltas alrededor de su reina y buscan otro lugar (swarms.js). De las termitas salen la reina y el rey, que cavan otro si
//   encuentran tierra; las obreras y los soldados no viven sin termitero.
import { PLANTS } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { burst } from '../core/fx.js';
import { bindAnthill, bindHive, hiveSeen, hiveTree } from './insects.js';
import { disband } from './colony-members.js';
import { crown } from './swarms.js';
import { isTermite } from './savanna.js';
import { setHerb } from './harvest.js';
import { canHerb } from './no-overlap.js';
import { plantBush } from './in-the-way.js?v=939';
import { foundWarren, homeFits, nextBurrow, note, NAMES, residents } from './warren.js';
import { digScore, insideDen } from './bear-den.js';
import { lilyPads } from './lilies.js';
import { onCave } from './ground.js';
import { atRock } from './bare-rock.js';
import { icy } from './ice-isle.js';
import { B } from './biomes.js';
import { isTall } from './flower-room.js';
import { FLOWERS, bloomOf, canFlower, initFlowers } from './insects.js';
import { crowded, plantTall } from './sunflowers.js';
import { cutWeed, putWeed, weedRoom, weedShown, whyNoWeed } from './weeds.js';
import { coralsSeen, cutCoral, putCoral, whyNoCoral } from './corals.js?v=939';
import { cutWeb, putWeb, websSeen, whyNoWeb } from './spiders.js';
import { nestsSeen, putMud, putTwig, takeNest, twigRoom, whyNoNest } from './bird-homes.js';
import { stepAside, strip } from './raise-works.js?v=939';

const REACH = 2, HOME_REACH = { burrow: 12, den: 16 }, rnd = Math.random;
const herbOf = id => PLANTS.find(p => p?.herb && p.id === id);
const SHROOM = herbOf('shroom').herb, CACTI = new Set(['nopal', 'barrel'].map(id => herbOf(id).herb));
const TALL_HERB = new Set([herbOf('nopal').herb]);                         // sale de su casilla para arriba: se lo puede tocar en la punta

// ---- sacar ----
function dropFlower(grid, i) {
  grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1);
  if (grid.plantK?.[i]) { grid.plantK[i] = 0; grid.fruit[i] = 0; grid.plantV = -1; }   // el girasol
}
function dropHerb(grid, i) {
  const cactus = CACTI.has(grid.herb[i]); grid.herb[i] = 0; if (grid.fruit) grid.fruit[i] = 0; if (grid.plantK) grid.plantK[i] = 0; grid.plantV = -1;
  if (cactus) grid.cleared[i] = 2;                                         // con raíz: al pintar otro pedazo de terreno no vuelve a salir (growCacti, en harvest.js)
}
const TILE = {
  flower: { has: (grid, i) => grid.flower?.[i], tall: (grid, i) => isTall(grid.flower[i]), drop: dropFlower },
  shroom: { has: (grid, i) => grid.herb?.[i] === SHROOM, tall: () => false, drop: dropHerb },
  weed: { has: weedShown, tall: () => false, drop: cutWeed },
  herb: { has: (grid, i) => grid.herb?.[i] && grid.herb[i] !== SHROOM, tall: (grid, i) => TALL_HERB.has(grid.herb[i]), drop: dropHerb },
  bush: { has: (grid, i) => grid.bush?.[i], tall: () => false, drop: (grid, i) => strip(grid, i, grid.tickNow ?? 0) },
};
const reborn = (grid, i, what) => { if (grid.torn?.some(t => t.i === i && (what === 'bush') === !t.k)) { grid.torn = grid.torn.filter(t => t.i !== i || (what === 'bush') !== !t.k); return true; } return false; };   // la que rompió una ola y estaba por volver a nacer

// Las cosas que ocupan más de una casilla: dónde se ven, y a qué distancia cuenta como tocarlas.
const THING = {
  coral: coralsSeen, web: websSeen, nest: nestsSeen,
  ant: grid => (grid.anthills ?? []).filter(a => !a.dead && !isTermite(grid, a)).map(o => ({ o, at: [[o.x + 0.5, o.y + 0.55]], r: 0.95 })),
  mound: grid => (grid.anthills ?? []).filter(a => !a.dead && isTermite(grid, a)).map(o => ({ o, at: [[o.x + 0.5, o.y + 0.5], [o.x + 0.5, o.y - 0.5]], r: 1 })),
  hive: grid => (grid.hives ?? []).filter(h => !h.dead && !h.kept).map(o => ({ o, at: [hiveSeen(grid, o), [o.x + 0.5, o.y + 0.5]], r: 0.9 })),
  burrow: grid => (grid.burrows ?? []).filter(o => !o.gone).map(o => ({ o, at: [[o.x + 0.5, o.y + 0.4]], r: 1.2 })),
  den: grid => (grid.bearDens ?? []).filter(o => o.cave == null && !o.gone).map(o => ({ o, at: [[o.x + 0.5, o.y + 0.35]], r: 1.6 })),   // una cueva de piedra es de la montaña
  lily: grid => { const by = new Map((grid.critterState?.lily ?? []).map(o => [o, []])); for (const p of lilyPads(grid)) by.get(p.c)?.push([p.x, p.y]); return [...by].map(([o, at]) => ({ o, at: at.length ? at : [[o.x, o.y]], r: 0.55 })); },
};
// La planta alta también se puede señalar por la copa. Los nidos y las cuevas
// se buscan a partir del punto exacto del toque, no del centro de una casilla.
export function smallTile(grid, tx, ty, what) {
  const T = TILE[what];
  if (!T) return null;
  const i = ty * grid.w + tx, j = i + grid.w;
  return !(grid.inside(tx, ty) && T.has(grid, i)) && grid.inside(tx, ty + 1) && T.has(grid, j) && T.tall(grid, j) ? [tx, ty + 1] : [tx, ty];
}
export const smallRadius = r => r > 1 ? r - 0.2 : 0;

// (wx, wy): el punto tocado, en casillas. r: el pincel; con 1 saca solo lo que está bajo el dedo. Devuelve { n, say }: cuántos sacó y qué pasó con los de adentro.
export function clearSmall(w, grid, wx, wy, r, what, tick) {
  const out = { n: 0, say: '' }, T = TILE[what], tx = Math.floor(wx), ty = Math.floor(wy);
  if (T) {
    const at = (x, y) => (grid.inside(x, y) ? y * grid.w + x : -1), pull = i => {
      const back = i >= 0 && what !== 'weed' && reborn(grid, i, what); if (i < 0 || !T.has(grid, i)) return void (back && out.n++);
      T.drop(grid, i, tick); if (out.n++ < 12) burst(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.6, 'leaf');
    };
    if (r === 1) pull(at(...smallTile(grid, tx, ty, what)));
    else for (let y = ty - r + 1; y < ty + r; y++) for (let x = tx - r + 1; x < tx + r; x++) if (Math.hypot(x - tx, y - ty) <= r - 0.5) pull(at(x, y));
    return out;
  }
  let hit = THING[what](grid).map(t => ({ ...t, d: Math.min(...t.at.map(([x, y]) => Math.hypot(x - wx, y - wy))) })).filter(t => t.d < Math.max(t.r, smallRadius(r))).sort((a, b) => a.d - b.d);
  if (r === 1) hit = hit.slice(0, 1);
  for (const { o } of hit) {
    if (what === 'nest') { const q = takeNest(grid, w, rnd, o); out.say = q.say || out.say; if (q.ok) out.n++; continue; }
    out.say = GO[what](w, grid, o, tick) || out.say; out.n++;
    if (what !== 'lily' && what !== 'coral' && what !== 'web') for (let k = 0; k < 3; k++) burst(o.x + 0.2 + rnd() * 0.6, o.y + 0.3 + rnd() * 0.5, what === 'hive' ? 'leaf' : k % 2 ? 'dust' : 'soil');
  }
  if (hit.length) grid.dugAt = null;                                       // que se vuelva a mirar dónde hay casas cavadas (on-den.js)
  return out;
}

const several = (n, one, many) => (n === 1 ? one : many);
// La colonia sale entera y queda junto a su reina, sin nido: es un grupo como los que se sueltan desde Vida, con las mismas de antes.
function turnOut(grid, home, k, tick) {
  const bee = k === 'bee'; (bee ? bindHive : bindAnthill)(grid, home); crown(home);
  const crew = (home._m ?? []).filter(b => !(b._H?.hp <= 0) && (!b.gone || b.inside));
  const S = { id: (grid.swarmId = (grid.swarmId ?? 0) + 1), x: home.x + 0.5, y: home.y + 0.6, z: 0, born: tick, seen: tick, from: [home.x, home.y] };
  if (bee && hiveTree(grid, home.y * grid.w + home.x)) { S.x = home.x + 0.85; S.y = home.y + 1; S.z = 1.35; }   // las abejas se cuelgan de una rama de ahí mismo
  const seen = new Set(grid.bugs ??= []);
  for (const b of crew) {
    const was = b.inside;
    Object.assign(b, { sw: S, inside: false, pooled: false, gone: false, extra: false, s: was ? 'huddle' : 'home', carry: null, fav: null, tries: 0, tx: null, ty: null, legs: 0, show: 0, ph: b.ph ?? rnd() * 6, dir: b.dir ?? 1, p: 1, t: Math.floor(rnd() * 90) });
    b[bee ? 'hv' : 'a'] = null; b.way = undefined; b.via = null; b.sc = null;
    if (was) { b.x = S.x + (rnd() - 0.5) * 0.5; b.y = S.y + (rnd() - 0.5) * 0.3; b.z = bee ? S.z : 0; }
    if (!seen.has(b)) grid.bugs.push(b);
  }
  home._m = []; home.pool = []; home.dead = true;
  return crew.length;
}
function pairOut(grid, a, tick) {                                          // la reina y el rey de las termitas
  bindAnthill(grid, a);
  const live = (a._m ?? []).filter(b => !(b._H?.hp <= 0)), q = live.find(b => b.role === 'queen'), k = live.find(b => b.role === 'king'), pair = q && k ? [q, k] : [];
  a._m = live.filter(b => !pair.includes(b)); a.pool = (a.pool ?? []).filter(b => !pair.includes(b));
  pair.forEach((b, j) => {
    Object.assign(b, { role: 'alate', core: 0, a: null, s: 'court', inside: false, pooled: false, gone: false, x: a.x + 0.35 + j * 0.3, y: a.y + 0.6, z: 0, face: 1, ph: b.ph ?? rnd() * 6, t: 0, free: 1, out: 1, wings: false, digging: false, site: null, path: [], carry: null, hurry: null, mate: pair[1 - j], end: tick + TICKS_PER_DAY * 2 });
    if (!(grid.bugs ??= []).includes(b)) grid.bugs.push(b);
  });
  disband(grid, a, 'sin termitero'); a.dead = true;
  return pair.length === 2;
}
// Por dónde sale el de adentro: a un paso o dos de la boca, donde se pueda pisar.
function doorstep(grid, o) {
  for (let k = 0; k < 24; k++) { const a = Math.PI / 2 + (rnd() - 0.5) * (1.6 + k * 0.25), r = 1.3 + rnd() * 1.2, x = o.x + 0.5 + Math.cos(a) * r, y = o.y + 0.6 + Math.sin(a) * r; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.passable(Math.floor(x), Math.floor(y))) return [x, y]; }
  return [o.x + 0.5, o.y + 1.2];
}
function allOut(w, grid, o, bear, tick) {
  const R = bear ? null : residents(w, o.id, tick), inside = [...new Set(bear ? insideDen(w, o.id) : [...R.inside, ...R.kits])].filter(e => w.has(e, 'Health'));
  const home = bear ? [...w.query('Brain', 'Health')].filter(e => w.get(e, 'Brain').osera === o.id) : R.home;
  for (const e of home) {
    const b = w.get(e, 'Brain'); if (!b) continue;
    if (bear) { b.osera = null; b.denPlan = null; } else { if (b.warren === o.id) b.warren = null; b.moveOut = null; }
    b.home = null; b.nextThink = tick; if (/Dig|Hoard|Den|Nest|Larder|Visit|Bear/.test(b.job?.type ?? '')) b.job = null;   // iba o estaba en esa casa: que lo piense de nuevo
  }
  for (const e of inside) {
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position'); if (!b || !p) continue;
    Object.assign(b, { inDen: false, burrow: null, den: null, kit: false, asleep: false, job: null, nextThink: tick }); if (b.cub) { b.cub = false; b.outOnce = true; }
    [p.x, p.y] = doorstep(grid, o); if (w.has(e, 'Mover')) w.get(e, 'Mover').path = [];
  }
  return inside.length;
}
const GO = {
  coral(w, grid, o) { cutCoral(grid, o); return ''; },
  web(w, grid, q, tick) { return cutWeb(grid, q, tick); },
  ant(w, grid, a, tick) { const n = turnOut(grid, a, 'ant', tick); grid.anthills = grid.anthills.filter(o => o !== a); return n ? 'Las hormigas salieron con su reina: ahora buscan otro lugar para cavar' : ''; },
  mound(w, grid, a, tick) { const ok = pairOut(grid, a, tick); grid.anthills = grid.anthills.filter(o => o !== a); return ok ? 'Salieron la reina y el rey: si encuentran buena tierra, cavan otro. Las demás termitas no viven sin termitero' : 'Las termitas no viven sin su termitero'; },
  hive(w, grid, h, tick) { const n = turnOut(grid, h, 'bee', tick); grid.hives = grid.hives.filter(o => o !== h); return n ? 'Las abejas salieron con su reina: ahora buscan otro árbol' : ''; },
  burrow(w, grid, o, tick) { const n = allOut(w, grid, o, false, tick); grid.burrows.splice(grid.burrows.indexOf(o), 1); return n ? several(n, 'Salió el que estaba adentro: ahora decide adónde va', `Salieron los ${n} que estaban adentro: cada uno decide adónde va`) : ''; },
  den(w, grid, o, tick) { const n = allOut(w, grid, o, true, tick); grid.bearDens.splice(grid.bearDens.indexOf(o), 1); return n ? several(n, 'Salió el oso que estaba adentro: ahora decide adónde va', `Salieron los ${n} que estaban adentro: cada uno decide adónde va`) : ''; },
  lily(w, grid, c) { const l = grid.critterState.lily, k = l.indexOf(c); if (k >= 0) l.splice(k, 1); l.v = (l.v ?? 0) + 1; return ''; },
};

// ---- poner ----
const lilyRoom = (grid, i) => { const L = grid.lakes?.[grid.lakeId?.[i]]; return !!L && !L.sea && L.size >= 6 && !!grid.lakeWet[i] && grid.lakeRank[i] <= 3 && !(grid.critterState?.lily ?? []).some(c => Math.hypot(c.x - i % grid.w - 0.5, c.y - ((i / grid.w) | 0) - 0.5) < 1.9); };   // como las que nacen solas (lilies.js): agua baja y dulce
const clear = (grid, i) => !icy(grid, i) && !(grid.pen?.[i] >= 0) && !(grid.lakeId?.[i] >= 0);
const soft = (grid, x, y, a, b) => { for (let dy = -b; dy <= 1; dy++) for (let dx = -a; dx <= a; dx++) if (atRock(grid, x + dx, y + dy)) return false; return true; };   // pegada al paredón no: la roca se dibuja encima y no se vería
// Las matas y las plantas bajas no estorban: si quedan encima, noOverlap las corre al claro de al lado (lo llama main.js).
const bare = (grid, i, ok) => {
  const was = []; for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * grid.w + dx; if (grid.bush[j] || grid.herb[j]) { was.push([j, grid.bush[j], grid.herb[j]]); grid.bush[j] = grid.herb[j] = 0; } }
  const yes = ok(); for (const [j, b, h] of was) { grid.bush[j] = b; grid.herb[j] = h; } return yes;
};
const NOBODY = { get: () => ({}) };                                        // la osera no la cava ningún oso: vale la tierra, no los recuerdos de nadie
const ROOM = {
  weed: weedRoom, twig: twigRoom,
  bush: (grid, i) => clear(grid, i),                                       // lo demás lo mira plantBush
  lily: lilyRoom,
  burrow: (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return clear(grid, i) && !grid.farm[i] && soft(grid, x, y, 1, 1) && !onCave(grid, x, y, 1) && bare(grid, i, () => homeFits(grid, x, y, 'aardvark')) && !(grid.bearDens ?? []).some(o => Math.hypot(o.x - x, o.y - y) < 4); },
  den: (grid, i) => clear(grid, i) && soft(grid, i % grid.w, (i / grid.w) | 0, 2, 2) && bare(grid, i, () => digScore({ w: NOBODY, grid, tick: grid.tickNow ?? 0 }, -1, i % grid.w, (i / grid.w) | 0) > -1),
};
const roomOf = kind => ROOM[kind] ?? (P => (grid, i) => clear(grid, i) && P.land.includes(grid.map.bio[i]) && !grid.herb[i] && canHerb(grid, i, P.herb))(herbOf(kind));
const REEF = { staghorn: 0, tablecoral: 1, braincoral: 2, starcoral: 3 };   // las clases de CORAL, en corals.js
const MAKE = {
  weed(w, grid, i) { putWeed(grid, i); return true; },
  twig(w, grid, i, tick) { putTwig(grid, i, tick); return true; },
  bush(w, grid, i) { if (!plantBush(grid, i)) return false; grid.berries[i] = 3; return true; },
  lily(w, grid, i) {
    const cs = grid.critterState, id = cs.lilyId = (cs.lilyId ?? 0) + 1, max = 1.3 + rnd() * 1.3;
    (cs.lily ??= []).push({ id, i, x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.5, max, r: max * 0.75 }); cs.lily.v = (cs.lily.v ?? 0) + 1; return true;
  },
  burrow(w, grid, i, tick) { const o = foundWarren(grid, 'aardvark', i % grid.w, (i / grid.w) | 0, tick); o.hand = 1; note(o, tick, 'Apareció ya cavada'); return true; },
  den(w, grid, i, tick) {
    const l = (grid.bearDens ??= []); let id = tick; while (l.some(o => o.id === id)) id++;
    const o = { id, x: i % grid.w, y: (i / grid.w) | 0, name: NAMES[nextBurrow(grid) * 5 % NAMES.length], prog: 1, bed: 0, dmg: 0, owner: null, dug: tick, used: tick, root: !!grid.tree[i - 2 * grid.w], births: 0, hand: 1, log: [] };
    l.push(o); note(o, tick, 'Apareció ya cavada'); return true;
  },
};
const plant = P => (w, grid, i) => { setHerb(grid, i, P.herb); grid.fruit[i] = P.max * 0.7; if (grid.cleared[i] === 2) grid.cleared[i] = 1; return true; };
// Una flor elegida: la casilla tocada (o la más cercana donde entre) y, con un toque, algunas de al lado, como un manchón chico. Reemplaza a la flor baja de
// otra especie que hubiera ahí. Dónde crece cada una y que no quede encimada lo decide canFlower (insects.js), igual que con las que nacen solas.
const flowerOf = id => FLOWERS.findIndex(f => f?.id === id);
function putFlower(grid, tx, ty, k, exact) {
  if (!grid.flower) initFlowers(grid);
  const tall = isTall(k), fits = i => clear(grid, i) && grid.flower[i] !== k && !isTall(grid.flower[i]) && !(tall && crowded(grid, i)) && canFlower(grid, i, k);
  const set = i => { if (grid.flower[i]) dropFlower(grid, i); if (tall) plantTall(grid, i, k, 40); else { grid.flower[i] = k; grid.nectar[i] = 40; } grid.flowerCount = (grid.flowerCount ?? 0) + 1; burst(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.6, 'leaf'); };
  const near = (cx, cy, r) => { const l = [], R = Math.floor(r); for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (Math.hypot(dx, dy) <= r && grid.inside(cx + dx, cy + dy)) l.push([Math.hypot(dx, dy), (cy + dy) * grid.w + cx + dx]); return l.sort((a, b) => a[0] - b[0]).map(q => q[1]); };
  const at = near(tx, ty, exact ? 0 : REACH).find(fits) ?? -1; if (at < 0) return -1;
  set(at); if (!exact) for (const i of near(at % grid.w, (at / grid.w) | 0, tall ? 2 : 1.5)) if (rnd() < 0.6 && fits(i)) set(i);
  return at;
}
// Florecen por tandas (bloomOf): la que se puso puede estar todavía cerrada.
export const budding = (grid, kind) => { const k = flowerOf(kind); return k > 0 && bloomOf(grid, k) <= 0.5; };
// Devuelve la casilla donde quedó, o -1. exact: solo en la tocada (al arrastrar).
export function putSmall(w, grid, tx, ty, kind, tick, exact) {
  const fl = flowerOf(kind); if (fl > 0) return putFlower(grid, tx, ty, fl, exact);
  if (REEF[kind] != null) return putCoral(grid, tx, ty, REEF[kind], exact ? 1 : REACH, rnd, tick);
  if (kind === 'web') return putWeb(grid, tx, ty, 4, tick);
  if (kind === 'mud') { const s = putMud(grid, w, tx, ty); return s ? Math.floor(s.y) * grid.w + Math.floor(s.x) : -1; }
  const home = kind in HOME_REACH, reach = exact ? 0 : HOME_REACH[kind] ?? REACH, ok = roomOf(kind), make = MAKE[kind] ?? plant(herbOf(kind)), at = [];
  if (kind === 'lily' && !grid.critterState) return -1;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (Math.hypot(dx, dy) <= reach && grid.inside(tx + dx, ty + dy)) at.push([Math.hypot(dx, dy), (ty + dy) * grid.w + tx + dx]);
  for (const [, i] of at.sort((a, b) => a[0] - b[0])) {
    if (!ok(grid, i) || !make(w, grid, i, tick)) continue;
    if (home) { grid.dugAt = null; for (const j of [i, i - 1, i + 1]) { if (grid.flower?.[j]) dropFlower(grid, j); } stepAside(w, grid, i); }
    burst(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.6, home ? 'soil' : 'leaf'); return i;
  }
  return -1;
}

// ---- por qué no entró ----
const BUSHY = (grid, i) => [B.forest, B.meadow, B.cherry, B.jungle].includes(grid.map.bio[i]);   // SOIL, en in-the-way.js
const LAND = { poppy: 'en la pradera y la sabana', daisy: 'en la pradera, las colinas, el bosque y el cerezal', dandelion: 'en la pradera, la sabana y las colinas', lavender: 'en la sabana y las colinas', sunflower: 'en la pradera y la sabana', bluebell: 'en el bosque y el cerezal', heather: 'solo en las colinas', marigold: 'solo en el desierto', heliconia: 'solo en la selva', cotton: 'en la sabana y la pradera', chamomile: 'en la pradera, la sabana y el cerezal', mint: 'en el bosque, la pradera, las colinas y el cerezal', aloe: 'en la sabana, el desierto, la playa y la pradera', nopal: 'en el desierto y la sabana', barrel: 'solo en el desierto', shroom: 'en el bosque, el cerezal y la selva', bush: 'en el bosque, la pradera, el cerezal y la selva' };
const NAME = { poppy: 'La amapola', daisy: 'La margarita', dandelion: 'El diente de león', lavender: 'La lavanda', sunflower: 'El girasol', bluebell: 'La campanilla', heather: 'El brezo', marigold: 'La flor del desierto', heliconia: 'La heliconia', cotton: 'El algodón', chamomile: 'La manzanilla', mint: 'La menta', aloe: 'El aloe', nopal: 'El nopal', barrel: 'La biznaga', shroom: 'El hongo', bush: 'La mata de bayas' };
export function whyNotSmall(grid, i, kind) {
  const L = grid.lakes?.[grid.lakeId?.[i]], x = i % grid.w, y = (i / grid.w) | 0;
  if (kind === 'lily') return !L || L.sea ? 'Los nenúfares van en agua dulce: tocá un lago o una laguna' : L.size < 6 ? 'Este charco es muy chico para nenúfares' : (grid.critterState?.lily ?? []).some(c => Math.hypot(c.x - x - 0.5, c.y - y - 0.5) < 3) ? 'Ahí ya hay nenúfares' : 'Ahí el agua es muy honda: van cerca de la orilla';
  if (kind === 'weed') return whyNoWeed(grid, i);
  if (REEF[kind] != null) return whyNoCoral(grid, x, y);
  if (kind === 'twig' || kind === 'mud') return whyNoNest(grid, i, kind === 'mud');
  if (kind === 'web') return whyNoWeb(grid, x, y);
  if (L || !grid.terrainPassable(x, y)) return 'Ahí no va: tocá tierra firme';
  if (icy(grid, i)) return 'En la isla de hielo no hay tierra: tocá otro lugar';
  if (kind === 'burrow') return 'Ahí no entra una madriguera: hace falta tierra blanda y un claro, lejos de otra madriguera, del agua y de las casas';
  if (kind === 'den') return 'Ahí no entra una osera: hace falta tierra firme y un claro grande, lejos de otras oseras y madrigueras, de las cuevas y de las casas';
  const fl = flowerOf(kind);
  if (fl > 0 && FLOWERS[fl].biomes.includes(grid.map.bio[i])) return grid.flower?.[i] === fl ? 'Ahí ya hay de esa flor' : isTall(fl) ? 'Ahí no entra: el girasol necesita un claro, lejos de troncos, matas, casas y otros girasoles' : 'Ahí no entra: hace falta un lugar libre, sin nada pegado';
  const lands = fl > 0 ? FLOWERS[fl].biomes : kind === 'bush' ? null : herbOf(kind).land;
  if (lands ? !lands.includes(grid.map.bio[i]) : !BUSHY(grid, i)) return `${NAME[kind]} crece ${LAND[kind]}`;
  if (grid.herb?.[i] || grid.bush?.[i]) return 'Ahí ya hay una planta';
  return 'Ahí no entra: hace falta un lugar libre, sin nada pegado';
}
