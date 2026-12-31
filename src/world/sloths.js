// Perezosos: viven colgados cabeza abajo en los árboles de la selva. Cómo son los de verdad, y qué se tomó de ahí:
// · Comen hojas, que alimentan poco y tardan días en digerirse: por eso gastan poquísimo y hacen todo despacio. El agua la sacan
//   de las hojas, casi no bajan a tomar. En el pelo les crecen algas, y ese verde los esconde del águila.
// · Bajan del árbol más o menos una vez por semana, a hacer caca al pie del tronco. En el suelo apenas se arrastran: es cuando
//   más los cazan el jaguar y los demás.
// · Nadan bien, mejor de lo que caminan. Andan solos. La hembra tiene una cría, que viaja abrazada a su panza casi un año.
import { sleeps } from '../ai/sleep.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { farFrom, rateAt, trail } from './habitat.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=827';
import { B } from './biomes.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { EAT_TREE, monkeyTree, treeNear, trunkAt, routeBranch, trek, browseTree } from './monkeys.js';
import { jungleTrees, ENOUGH } from './jungle-birds.js';
import { die, scared, mindOfC } from './critter-mind.js';
import { treeAt } from './trees.js';
import { decide } from '../ai/critter-brain.js';
import { ready, letsGo, adultAt, kin, taste, snap } from '../ai/growing.js';
import { dangerAt } from '../ai/mind.js';

const DAY = TICKS_PER_DAY;
const ARMS = 0.009, CRAWL = 0.006, NEXT = 1.9;                           // por las ramas, por el suelo, y hasta qué árbol llega estirando los brazos
export const newSloth = (sex, x, y, rng, extra = {}) => (being({ k: 'sloth', x, y, z: 0, s: 'hang', t: 60 + Math.floor(rng() * 200), face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, tree: -1, ...extra }));
const slothTree = (grid, i) => i >= grid.w * 3 && monkeyTree(grid, i) && treeAt(grid, i)?.[0] !== 'banana';   // el bananero es una hierba: no lo aguanta
const taken = (grid, i, o) => onesOf(grid, 'sloth').some(c => c !== o && c.k === 'sloth' && !c.gone && !c.mom && (c.tree === i || c.goal === i));

// El árbol para mudarse: el más cercano con hojas para hoy, sin otro perezoso y sin malos recuerdos.
function nextTree(grid, rng, o, r, tick) {
  let best = -1, bs = 1e9; const cx = Math.floor(o.x), cy = Math.floor(o.y);
  const left = homesick(grid, o) ? farFrom(grid, 'sloth', o.x, o.y + (o.z > 0.3 ? 1 : 0)) : Infinity, away = left < Infinity;   // afuera de la selva: de árbol en árbol, siempre para el lado de la selva (habitat.js)
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, y = cy + dy, i = y * grid.w + x;
    if (!grid.inside(x, y) || i === o.tree || !slothTree(grid, i) || taken(grid, i, o) || (away && farFrom(grid, 'sloth', x, y + 1) > left - 1)) continue;
    const [tx, ty] = trunkAt(grid, i), d = Math.hypot(tx - o.x, ty - o.y), used = grid.browse?.m.get(i) ?? 0;
    const s = d + (d > NEXT ? 4 : 0) + used * 6 + dangerAt(o, x, y, tick) * 5 + (grid.map.bio[i] === B.jungle ? 0 : 3) + rng() + (o.lure ? Math.hypot(tx - o.lure.x, ty - o.lure.y) * 1.5 : 0) + (away ? Math.min(400, farFrom(grid, 'sloth', x, y + 1)) * 3 : 0);
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
// Está en un lugar que no es la selva, y no tan hambriento como para que le dé igual en qué árbol comer.
const homesick = (grid, o) => rateAt(grid, 'sloth', o.x, o.y) !== 'home' && (o.vf ?? 1) > 0.3;
// Sin árboles para ese lado, cruza por el suelo, un tramo por vez: es lento, pero llega.
function crawl(grid, o) {
  const t = homesick(grid, o) ? trail(grid, 'sloth', o.x, o.y, 5) : null; if (!t?.length) return false;
  const [x, y] = t[t.length - 1];
  o.via = t.slice(0, -1).map(([a, b]) => [a + 0.5, b + 0.6, 0]); o.tx = x + 0.5; o.ty = y + 0.6; o.tz = 0; o.goal = null; o.tree = -1; o.s = 'move';
  return true;
}
function goTo(grid, o, i) {
  if (i < 0 || !routeBranch(grid, o, i, 0, NEXT)) return false;
  o.goal = i; o.s = 'move'; return true;
}
export function slothStep(w, grid, rng, o, tick, env) {
  if ((tick + (o.e ?? 0)) % LIFE === 0) lifeStep(grid, rng, o, tick, env);
  if (o.young && o.mom) {                                                // la cría, abrazada a la panza de la madre
    const m = o.mom;
    if (m.gone) { o.mom = null; if (tick - (o.born ?? tick) < YEAR * 0.5) { die(o, 'huérfano'); return; } o.young = false; o.s = 'hang'; o.tree = m.tree; }
    else { o.face = m.face; o.x = m.x; o.y = m.y + 0.01; o.z = m.z; o.s = m.s === 'sleep' ? 'sleep' : 'ride'; fed(o, 0.001); return; }
  }
  if (o.z < 0.05 && ((o.s === 'move' && (o.vs ?? 1) < 0.08) || (o.s === 'sleep' && --o.t > 0 && (o.vs ?? 1) < 0.6))) {   // no da más: se duerme ahí mismo, en el suelo, y después sigue
    if (o.s === 'move') { o.s = 'sleep'; o.t = 1500; o.via = null; o.goal = null; o.tree = -1; }
    return;
  }
  if (o.s === 'move' || o.s === 'down') {
    if (trek(grid, o, o.z > 0.05 ? ARMS / (o.climb ? 0.6 : 1) : o.goal == null && o.s === 'move' ? CRAWL * 1.8 : CRAWL)) {
      if (o.s === 'down') { o.s = 'poo'; o.t = 260; o.face = o.climbSide ?? o.face; return; }
      if (o.goal == null) { o.s = 'lost'; o.t = 30; return; }
      o.s = 'hang'; o.tree = o.goal; o.goal = null; o.via = null; o.t = 60 + Math.floor(rng() * 120); return;
    }
    if (o.stuck || (o.goal != null && !slothTree(grid, o.goal))) { o.via = null; o.force = 40; const i = nextTree(grid, rng, o, 9, tick); if (!goTo(grid, o, i)) { o.s = 'lost'; o.t = 200; } }
    return;
  }
  if (o.s === 'poo') {                                                   // el momento más peligroso de su semana
    if (--o.t > 0) return;
    o.pooAt = tick + Math.floor((5.5 + rng() * 2) * DAY);
    if (homesick(grid, o)) { o.s = 'lost'; o.t = 1; return; }
    if (!goTo(grid, o, slothTree(grid, o.tree) ? o.tree : nextTree(grid, rng, o, 9, tick))) { o.s = 'lost'; o.t = 100; }
    return;
  }
  if (o.s === 'lost' || o.z < 0.3 || !slothTree(grid, o.tree)) {         // está en el suelo, o le talaron el árbol: se arrastra al más cercano
    if (o.s === 'lost' && --o.t > 0) return;
    if (o.z > 0 && !slothTree(grid, o.tree)) o.z = Math.max(0, o.z - 0.04);
    if (o.z > 0) return;
    o.via = null;
    if (goTo(grid, o, nextTree(grid, rng, o, 4, tick)) || crawl(grid, o)) return;
    for (const r of [9, 18]) if (goTo(grid, o, nextTree(grid, rng, o, r, tick))) return;
    const far = treeNear(grid, rng, o.x, o.y, 40);
    if (!(far >= 0 && slothTree(grid, far) && goTo(grid, o, far))) { o.s = 'lost'; o.t = 400; }
    return;
  }
  if (o.s === 'eat') {
    if (tick % 40 === 0) { if (browseTree(grid, o.tree, tick)) { fed(o, 0.03); o.fr = 'leaf'; } else { o.bare = tick + DAY / 2; o.t = 1; } }
    if (--o.t > 0) return;
    o.fr = null; o.s = 'hang'; o.t = 80 + Math.floor(rng() * 160); return;
  }
  if (o.s === 'sleep') {
    if (--o.t > 0) return;
    o.s = 'hang'; o.t = 40;
  }
  if (--o.t > 0) return;
  o.pooAt ??= tick + Math.floor(rng() * 6 * DAY);
  const away = homesick(grid, o), none = away && nextTree(grid, rng, o, 6, tick) < 0;   // ningún árbol para el lado de la selva: baja y cruza
  if ((none || tick >= o.pooAt) && !env.night && dangerAt(o, o.x, o.y, tick) < 0.8 && !o.mv) {   // le toca bajar (si ahí no lo asustaron)
    const [x, y] = trunkAt(grid, o.tree), side = o.x >= x ? 1 : -1;
    const at = [[side * 0.3, 0.16], [-side * 0.3, 0.16], [0, 0.12]].find(([dx, dy]) => grid.passable(Math.floor(x + dx), Math.floor(y + dy), false));
    if (at) { o.via = [[x, y + 0.04, o.z], [x, y + 0.04, 0]]; o.tx = x + at[0]; o.ty = y + at[1]; o.tz = 0; o.s = 'down'; o.goal = null; return; }
  }
  const bare = tick < (o.bare ?? 0), lure = o.lure && Math.hypot(o.lure.x - o.x, o.lure.y - o.y) > 1.5, move = bare || lure || (away && (o.ve ?? 1) > 0.3) || (o.vf ?? 1) < 0.35;
  const calls = o.sex === 'F' && (env.night || env.hour < 9) && willing(grid, o, tick, env);
  const want = decide(o, tick, rng, { can: [...(bare ? [] : ['Eat']), 'Rest', 'Sleep', ...(move ? ['Explore'] : []), 'Groom', ...(calls ? ['Call'] : [])], food: bare ? 0 : EAT_TREE, extra: { ...(calls ? { Call: 0.35 + mindOfC(o).bold * 0.2 } : {}), Sleep: sleeps(o.s === 'sleep', o.vs ?? 1, true) ? 0.42 + (1 - (o.vs ?? 1)) * 0.6 + (env.hour > 9 && env.hour < 16 ? 0.12 : 0) : 0, ...(move ? { Explore: 0.5 + (1 - (o.vf ?? 1)) + (lure ? 0.15 : 0) } : {}) } });
  if (want === 'Eat') { o.s = 'eat'; o.t = 200 + Math.floor(rng() * 300); return; }
  if (want === 'Sleep') { o.s = 'sleep'; o.t = 500 + Math.floor(rng() * 700); return; }
  if (want === 'Call') { scream(grid, o, tick); o.s = 'hang'; o.t = 200; return; }
  if (want === 'Explore') for (const r of away ? [6] : [5]) if (goTo(grid, o, nextTree(grid, rng, o, r, tick))) return;
  o.s = 'hang'; o.t = 150 + Math.floor(rng() * 250); o.groomAt = want === 'Groom' ? tick + o.t : 0;   // se rasca, despacito
}
// Un susto: no sabe correr. Arriba se queda duro (el pelo verde lo tapa); en el suelo sigue hacia el tronco.
export function slothScare(grid, rng, o, from, tick) {
  if (o.mom) return;
  scared(o, from.x, from.y, tick, from.k ?? null, 0.5);
  if (o.s === 'poo') o.t = 1;
  else if (o.z > 0.3 && o.s !== 'move' && o.s !== 'down') { o.s = 'hang'; o.t = 300; }
}

// ---- lo suyo, cada uno a su tiempo (ai/growing.js) ----
// La hembra que está lista grita desde su árbol, de noche o al amanecer; el macho que la oye va, árbol por árbol, y ella se queda con el primero que
// llega y no le disgusta (en.wikipedia.org/wiki/Bradypus_variegatus). Cuando la cría ya se arregla, la que se va es la madre: le deja el árbol.
const LIFE = 40, EAR = 45, tell = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const willing = (grid, f, tick, env) => ready(f, tick, env.year, sloths(grid).length / slothRoom(grid), { years: 1.8, from: 0.1, to: 0.85 }) && !sloths(grid).some(c => c.mom === f);
const sloths = grid => onesOf(grid, 'sloth').filter(c => c.k === 'sloth' && !c.gone);
function lifeStep(grid, rng, o, tick, env) {
  if (o.mom) {
    const m = o.mom; if (m.s !== 'hang' || m.z < 0.3 || !slothTree(grid, m.tree) || !letsGo(o, tick, 0.8)) return;
    const i = nextTree(grid, rng, m, 5, tick); if (i < 0 || !goTo(grid, m, i)) return;
    Object.assign(o, { mom: null, young: false, x: m.x, y: m.y, z: m.z, tree: m.tree, s: 'hang', t: 100 }); tell(grid, 'perezosoSuelto');
    env.news?.('Una perezosa le dejó su árbol a la cría, que ya se arregla sola, y se mudó a otro'); return;
  }
  if (o.young) { if (letsGo(o, tick, 0.8)) o.young = false; return; }
  if (o.lure && tick - o.lure.at > 1.5 * DAY) o.lure = null;
  if (o.sex !== 'F') return;
  if (o.preg) { if (tick - o.preg > 1.2 * DAY && o.s === 'hang' && o.z > 0.3) { o.preg = undefined; labor(o, tick); tell(grid, 'perezosaPare'); } return; }
  if (o.z < 0.3 || !willing(grid, o, tick, env)) return;
  for (const m of sloths(grid)) if (m.sex === 'M' && adultAt(m, tick, 1.5) && !kin(o, m) && m.z > 0.3 && Math.hypot(m.x - o.x, m.y - o.y) < 2.6 && taste(o, m) > 0.45 - (tick - (o.callAt ?? tick)) / DAY * 0.15) {
    o.mate = m; o.preg = tick; o.bredYear = env.year; o.callAt = undefined; m.lure = null; tell(grid, 'perezosaElige'); return;
  }
}
// Un grito desde la rama: lo oyen los machos que anden a menos de unas cuadras.
function scream(grid, o, tick) {
  o.callAt ??= tick; tell(grid, 'perezosaGrita');
  for (const m of sloths(grid)) if (m.sex === 'M' && !m.mom && adultAt(m, tick, 1.5) && Math.hypot(m.x - o.x, m.y - o.y) < EAR && (m.vf ?? 1) > 0.35 && !kin(o, m)) m.lure = { x: Math.round(o.x), y: Math.round(o.y), at: tick };
}
// Una vez por día: si falta uno de los dos, llega otro.
export const slothRoom = grid => Math.max(4, Math.min(12, Math.round(jungleTrees(grid).length / 20)));
onBirth('sloth', (grid, rng, f, tick) => { const c = newSloth(rng() < 0.5 ? 'M' : 'F', f.x, f.y, rng, { z: f.z, young: true, mom: f, born: tick, vf: 0.8, s: 'ride', tree: f.tree, par: [snap(f), snap(f.mate?.mi ? f.mate : f)] }); grid.critters.push(c); return c; },
  (grid, rng, f, tick, env) => { f.mate = null; env.news?.('Nació un perezoso: viaja abrazado a la panza de su madre'); });
export function slothDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'sloth' && !c.gone); let news = null;
  // falta uno de los dos: llega otro, despacito, por entre los árboles del borde de la selva
  const wood = jungleTrees(grid), grown = all.filter(c => !c.young), F = grown.some(c => c.sex === 'F'), M = grown.some(c => c.sex === 'M');
  if ((!F || !M) && wood.length >= ENOUGH && tick - (cs.slothIn ?? -1e9) > 5 * DAY) {
    cs.slothIn = tick;
    for (const sex of !F && !M ? ['M', 'F'] : [F ? 'M' : 'F']) putIn(grid, rng, list, tick, sex, wood);
    news ??= !F && !M ? 'Aparecieron perezosos en la selva' : 'Apareció otro perezoso en la selva';
  }
  return news;
}
function putIn(grid, rng, list, tick, sex, wood) {
  for (let k = 0; k < 60; k++) {
    const i = wood[Math.floor(rng() * wood.length)]; if (!slothTree(grid, i) || taken(grid, i, null)) continue;
    const o = newSloth(sex, 0, 0, rng, { tree: i, born: tick - Math.floor((2 + rng() * 5) * YEAR) });
    const [x, y] = trunkAt(grid, i); o.x = x; o.y = y + 0.04; o.z = 0; if (!routeBranch(grid, o, i, 0, NEXT)) continue;
    o.x = o.tx; o.y = o.ty; o.z = o.tz; o.via = null; list.push(o); return true;
  }
  return false;
}
export function initSloths(grid, rng, list, tick) {
  const wood = jungleTrees(grid); if (wood.length < ENOUGH) return;
  for (const sex of ['F', 'M', 'F', 'M']) putIn(grid, rng, list, tick, sex, wood);
}
export function releaseSloth(grid, x, y, rng, tick) {
  const near = onesOf(grid, 'sloth').filter(c => c.k === 'sloth' && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newSloth(sex, x + 0.5, y + 0.5, rng, { s: 'lost', t: 20, vf: 0.75, born: tick - Math.floor(3 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una perezosa' : 'un perezoso'}: va, muy despacio, hacia el árbol más cercano`;
}

// ---- la ficha ----
export function slothDoing(c) {
  return { hang: c.groomAt ? 'rascándose despacito, colgado de una rama' : 'colgado de una rama, quieto', sleep: 'durmiendo colgado de una rama', eat: 'masticando hojas, muy despacio', down: 'bajando del árbol: le toca hacer caca, una vez por semana', poo: 'haciendo caca al pie del árbol',
    move: c.z > 0.3 ? (c.climb ? 'trepando por el tronco, de a un brazo' : 'pasando de una rama a otra, muy despacio') : 'arrastrándose por el suelo hacia un árbol', ride: 'abrazado a la panza de su madre', lost: 'en el suelo, buscando un árbol' }[c.s] ?? 'en su árbol';
}
export function slothInfo(grid, c) {
  return `<strong>${c.young ? 'Cría de perezoso' : c.sex === 'F' ? 'Perezosa' : 'Perezoso'}</strong>${c.young ? 'Con su madre' : 'En la selva'} · ${c.swim ? 'nadando hacia la orilla: nada mejor de lo que camina' : slothDoing(c)} · Come hojas, que alimentan poco: por eso duerme mucho y hace todo despacio. En el pelo le crecen algas que lo esconden entre las ramas. Solo baja del árbol una vez por semana, y ahí es cuando más lo caza el jaguar. Arriba lo busca el águila. La hembra tiene una cría por año`;
}
