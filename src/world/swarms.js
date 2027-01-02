// Abejas y hormigas sueltas: una reina con sus obreras, sin nido. Nadie les dice adónde ir. Las más curiosas salen a explorar; la que
// encuentra un buen lugar vuelve y lo cuenta (la abeja baila, más rato cuanto más le gustó; la hormiga lleva a una compañera a verlo). La que
// se entera va y lo mira por su cuenta. Cuando varias eligieron el mismo lugar se va todo el grupo, y ahí hacen el panal o el hormiguero.
// · Abejas: el enjambre cuelga de una rama alrededor de la reina y aguanta unos tres días con la miel que trae en la panza
//   (en.wikipedia.org/wiki/Swarming_(honey_bee)).
// · Hormigas: primero llegan las exploradoras y, cuando son varias, trasladan a las demás y a la reina (pratt.lab.asu.edu).
// · Sin la reina no hay nido posible: la abeja busca otro panal que la acepte; a la hormiga no la acepta nadie.
// b.sw es lo que comparte el grupo: { id, x, y (dónde está parado), z, born, to (el lugar elegido), dig, from (de dónde las sacó quien juega: nature-small.js) }.
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { mindOfC } from './critter-mind.js';
import { packCarried } from './carried.js';
import { antSpot, clearing } from './spacing.js';
import { lineDry } from './ground-path.js';
import { coldTile, warmNear } from './bug-cold.js';
import { enter } from './colony-members.js';
import { flowersAround, hiveTree, hiveMouth, newHive, newAnthill, bindHive, bindAnthill } from './insects.js';

const DAY = TICKS_PER_DAY, rnd = Math.random;
const HONEY_DAYS = 3, QUORUM = 3, DIG = 260;
const REACH = { ant: 12, bee: 34 }, V = { ant: 0.026, bee: 0.1 };
// La reina de las abejas vive uno o dos años (PMC2527632); la de las hormigas, muchos más.
const reign = k => Math.round((k === 'bee' ? 9 + rnd() * 8 : 60 + rnd() * 40) * DAY);
const isQueen = b => b.role === 'queen';
const crewOf = (grid, S) => grid.bugs.filter(b => b.sw === S && !b.gone);
const queenOf = crew => crew.find(isQueen);

// La reina de cada nido: si no hay ninguna, crían una de las más jóvenes. No sale nunca, y vive años.
export function crown(home) {
  const m = home._m; if (!m?.length || m.some(b => isQueen(b) && !(b._H?.hp <= 0))) return;
  const b = m.filter(o => o.inside).sort((p, q) => (q.born ?? 0) - (p.born ?? 0))[0]; if (!b) return;
  b.role = 'queen'; b.core = 1; b.agemax = (b.age ?? 0) + reign(b.k);
}

// ---- soltarlas ----
export function releaseSwarm(grid, k, x, y, tick) {
  const land = dryNear(grid, x, y, 10);
  if (!land) return k === 'bee' ? 'Ahí es todo agua: soltá las abejas más cerca de la tierra' : 'Ahí es todo agua: soltá las hormigas en tierra';
  [x, y] = land;
  const S = { id: (grid.swarmId = (grid.swarmId ?? 0) + 1), x: x + 0.5, y: y + 0.6, z: 0, born: tick };
  if (k === 'bee') perchOn(grid, S);
  for (let n = 0; n < 11; n++) {
    const q = n === 0, b = { k, sex: 'F', s: 'huddle', sw: S, x: x + 0.5 + (rnd() - 0.5) * 0.8, y: y + 0.6 + (rnd() - 0.5) * 0.5, z: k === 'bee' ? 0.8 : 0, ph: rnd() * 6, t: Math.floor(rnd() * 60), dir: 1, p: 1, born: tick, extra: false };
    if (q) Object.assign(b, { role: 'queen', core: 1, agemax: reign(k) });
    (grid.bugs ??= []).push(b);
  }
  return k === 'bee' ? 'Un enjambre: la reina y sus obreras. Se cuelgan de una rama y las exploradoras salen a buscar un árbol para el panal'
    : 'Una reina hormiga con sus obreras, sin nido. Las exploradoras buscan tierra buena y, cuando varias eligen el mismo lugar, se mudan todas';
}
// La tierra firme más cercana: soltadas sobre el agua, van a la orilla.
function dryNear(grid, x, y, r) {
  let bd = 1e9, best = null;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const X = x + dx, Y = y + dy, d = Math.hypot(dx, dy);
    if (d < bd && d <= r && grid.inside(X, Y) && grid.terrainPassable(X, Y) && !grid.lakeWet?.[Y * grid.w + X]) { bd = d; best = [X, Y]; }
  }
  return best;
}
// El enjambre se cuelga del árbol más cercano; si no hay, queda sobre el pasto.
function perchOn(grid, S) {
  let bd = 7, at = null; const cx = Math.floor(S.x), cy = Math.floor(S.y);
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const d = Math.hypot(dx, dy); if (d < bd && grid.inside(cx + dx, cy + dy) && grid.tree[(cy + dy) * grid.w + cx + dx]) { bd = d; at = [cx + dx, cy + dy]; } }
  if (at) { S.x = at[0] + 0.85; S.y = at[1] + 1; S.z = 1.35; } else S.z = 0.15;
}

// ---- cómo es un lugar, para esta ----
const taken = (list, x, y, r) => (list ?? []).some(o => !o.dead && Math.hypot(o.x - x, o.y - y) < r);
const fits = (grid, k, x, y) => grid.inside(x, y) && !coldTile(grid, x, y) && (k === 'bee' ? hiveTree(grid, y * grid.w + x) && !taken(grid.hives, x, y, 6) : antSpot(grid, x, y) && clearing(grid, x, y) && !taken(grid.anthills, x, y, 6));
function likes(grid, b, x, y) {                                           // de 0 a 1: flores para la abeja, pasto con semillas para la hormiga, y un poco el gusto de cada una
  let v = 0;
  if (b.k === 'bee') v = Math.min(1, flowersAround(grid, x, y, 5) / 12);
  else { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.inside(x + dx, y + dy)) v += grid.grass[(y + dy) * grid.w + x + dx] ?? 0; v = Math.min(1, v / 26); }
  return Math.max(0.05, Math.min(1, v * 0.8 + 0.1 + (rnd() - 0.5) * 0.25));
}
const doorOf = (grid, k, p) => (k === 'bee' ? hiveMouth(grid, p) : [p.x + 0.5, p.y + 0.55, 0]);
function step(b, x, y, z, v) {
  const dx = x - b.x, dy = y - b.y, dz = z - (b.z ?? 0), d = Math.hypot(dx, dy, dz);
  if (Math.abs(dx) > 0.004) { b.dir = dx > 0 ? 1 : -1; b.face = b.dir; }
  if (d <= v) { b.x = x; b.y = y; b.z = z; return true; }
  b.x += dx / d * v; b.y += dy / d * v; b.z = (b.z ?? 0) + dz / d * v; return false;
}
const walkable = (grid, k, x0, y0, x, y) => (k === 'bee' ? grid.inside(Math.floor(x), Math.floor(y)) : lineDry(grid, x0, y0, x, y));

// ---- cada tick ----
export function swarmStep(grid, rng, b, tick, active) {
  const S = b.sw, k = b.k, v = V[k];
  if (isQueen(b)) S.seen = tick;
  else if (tick - (S.seen ?? tick) > 100) { orphan(grid, rng, b, tick); return; }   // la reina ya no está
  if (isQueen(b) && tick % 100 === 0 && coldTile(grid, S.x, S.y)) { const to = warmNear(grid, b, 14); if (to) { S.x = to[0]; S.y = to[1]; S.z = 0; if (k === 'bee') perchOn(grid, S); if (coldTile(grid, S.x, S.y)) { S.x = to[0]; S.y = to[1]; S.z = 0.15; } } }   // en la nieve no se quedan
  if (S.to) { moveOut(grid, b, S, tick); return; }
  if (!active && b.s !== 'huddle') b.s = 'home';                          // de noche o con lluvia, todas juntas
  switch (b.s) {
    case 'look': {                                                        // explora: de un punto a otro, mirando
      if (b.tx != null && !step(b, b.tx, b.ty, k === 'bee' ? 0.7 : 0, v)) return;
      const cx = Math.floor(b.x), cy = Math.floor(b.y), R = k === 'bee' ? 4 : 2;
      let best = null;
      for (let q = 0; q < 14; q++) {
        const x = cx + Math.round((rng() * 2 - 1) * R), y = cy + Math.round((rng() * 2 - 1) * R);
        if (!fits(grid, k, x, y) || (k === 'ant' && !lineDry(grid, S.x, S.y, x + 0.5, y + 0.55))) continue;
        if (S.from && (b.tries ?? 0) < 4 && Math.hypot(x - S.from[0], y - S.from[1]) < 5) continue;   // de ahí las sacaron: vuelven solo si no hay otro lugar
        const u = likes(grid, b, x, y); if (!best || u > best.u) best = { x, y, u };
      }
      if (best && best.u > 0.3 - 0.08 * (b.tries ?? 0)) { b.fav = best; b.tries = 0; b.s = 'check'; return; }   // cuanto más busca, menos exige
      if (--b.legs <= 0) { b.tries = (b.tries ?? 0) + 1; b.s = 'home'; return; }
      b.hd = (b.hd ?? rng() * 6.283) + (rng() - 0.5) * 1.6; b.tx = b.ty = null;
      for (let q = 0; q < 6 && b.tx == null; q++) {
        const r = k === 'bee' ? 4 + rng() * 6 : 1 + rng() * 2, x = b.x + Math.cos(b.hd) * r, y = b.y + Math.sin(b.hd) * r;
        if (Math.hypot(x - S.x, y - S.y) < REACH[k] * (1 + 0.4 * (b.tries ?? 0)) && walkable(grid, k, b.x, b.y, x, y)) { b.tx = x; b.ty = y; } else b.hd += 1.3;
      }
      if (b.tx == null) { b.tx = b.x; b.ty = b.y; }
      return;
    }
    case 'check': {                                                       // va hasta el lugar y lo recorre
      const f = b.fav; if (!f || !fits(grid, k, f.x, f.y)) { b.fav = null; b.s = 'home'; return; }
      const [x, y, z] = doorOf(grid, k, f);
      if (!step(b, x, y, z, v)) return;
      b.s = 'at'; b.t = 120 + Math.floor(rng() * 160); return;
    }
    case 'at': {
      const f = b.fav; if (!f) { b.s = 'home'; return; }
      const [x, y, z] = doorOf(grid, k, f);
      if (b.t % 14 === 0) { b.ox = (rng() - 0.5) * 0.7; b.oy = (rng() - 0.5) * 0.4; }
      step(b, x + (b.ox ?? 0), y + (b.oy ?? 0), z, v * 0.4);
      if (b.t % 10 === 0) {                                                // ¿cuántas hay acá? Si ya son varias, está decidido
        const crew = crewOf(grid, S), here = crew.filter(o => o.s === 'at' && o.fav && Math.hypot(o.fav.x - f.x, o.fav.y - f.y) < 1.5).length;
        if (here >= Math.min(QUORUM, crew.length - 1)) { S.to = { x: f.x, y: f.y }; S.dig = 0; S.pick = here; return; }
      }
      if (--b.t <= 0) { if (rng() < 0.15 + f.u) b.s = 'tell'; else { b.fav = null; b.s = 'home'; } }
      return;
    }
    case 'tell': {                                                        // vuelve a contarlo: más rato y con más ganas cuanto más le gustó
      if (!b.show) { if (step(b, S.x + (b.ox ?? 0) * 0.4, S.y + (b.oy ?? 0) * 0.3, S.z, v)) { b.show = Math.round(60 + 220 * (b.fav?.u ?? 0)); b.cx = b.x; b.cy = b.y; } return; }
      const a = tick * 0.16 + b.ph; b.x = b.cx + Math.sin(a) * 0.14; b.y = b.cy + Math.sin(a * 2) * 0.05; b.dir = b.face = Math.cos(a) > 0 ? 1 : -1;
      if (b.fav && b.show % 20 === 0) for (const o of crewOf(grid, S)) {
        if (o === b || isQueen(o) || o.s !== 'huddle' || Math.hypot(o.x - b.x, o.y - b.y) > 1.2 || rng() > b.fav.u * (0.25 + 0.35 * (mindOfC(o).social ?? 0.5))) continue;
        o.fav = { ...b.fav, u: likes(grid, o, b.fav.x, b.fav.y) }; o.s = 'check'; o.told = tick; if (k === 'ant') { b.show = 1; b.led = tick; } break;   // la hormiga lleva a una sola
      }
      if (--b.show <= 0) { b.show = 0; b.s = b.fav && rng() < 0.75 ? 'check' : 'home'; }
      return;
    }
    case 'home': if (step(b, S.x + Math.cos(b.ph) * 0.18, S.y + Math.sin(b.ph) * 0.1, S.z + (k === 'bee' ? Math.sin(b.ph * 3) * 0.14 : 0), v)) { b.s = 'huddle'; b.t = 40 + Math.floor(rng() * 200); } return;
    case 'huddle': {
      const near = Math.hypot(b.x - S.x, b.y - S.y, (b.z ?? 0) - S.z);
      if (near > 0.45) { b.s = 'home'; return; }
      if (k === 'ant' && !isQueen(b) && b.t % 30 === 0) { b.ox = (rng() - 0.5) * 0.7; b.oy = (rng() - 0.5) * 0.45; }
      if (k === 'ant' && b.ox != null) step(b, S.x + b.ox * 0.5, S.y + b.oy * 0.5, 0, 0.006);
      if (--b.t > 0) return;
      b.t = 60 + Math.floor(rng() * 160);
      if (active && !isQueen(b) && rng() < 0.12 + 0.6 * mindOfC(b).curious ** 2) { b.s = 'look'; b.legs = 7 + Math.floor(rng() * 7); b.tx = null; b.hd = rng() * 6.283; }
      return;
    }
    default: b.s = 'home';                                                // la levantaron, tuvo frío o descansó: vuelve con las suyas
  }
}
// Se van todas. Adelante, las que conocen el camino; la reina, en el medio.
function moveOut(grid, b, S, tick) {
  const k = b.k, f = S.to;
  if (!fits(grid, k, f.x, f.y)) { S.to = null; b.fav = null; return; }     // en el camino lo ocupó otro, lo talaron o se inundó
  const [x, y, z] = doorOf(grid, k, f), a = b.ph;
  b.s = 'move';
  const lead = isQueen(b) ? 0.7 : 0.85 + (b.ph % 1) * 0.3;
  const there = step(b, x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.12, z, V[k] * lead);
  if (!isQueen(b)) return;
  S.x = b.x; S.y = b.y; S.z = b.z;
  if (!there) return;
  const crew = crewOf(grid, S), here = crew.filter(o => Math.hypot(o.x - x, o.y - y) < 0.7);
  if (here.length < crew.length * 0.8 && (S.wait = (S.wait ?? 0) + 1) < 500) return;   // esperan a las que vienen atrás
  if (k === 'ant' && ++S.dig < DIG) return;                               // cavan entre todas
  settleDown(grid, S, crew, tick);
}
function settleDown(grid, S, crew, tick) {
  const k = crew[0].k, bee = k === 'bee', home = bee ? newHive(grid, S.to.x, S.to.y, rnd, 0, 1) : newAnthill(grid, S.to.x, S.to.y, 0, 2, 'ant');
  (bee ? bindHive : bindAnthill)(grid, home); home.founded = tick;
  for (const b of crew) { b.sw = b.fav = null; b[bee ? 'hv' : 'a'] = home; b.s = bee ? 'in' : 'walk'; b.p = 0; b.t = 60; b.x = home.x + 0.5; b.y = home.y + 0.55; b.z = 0; enter(home, b); }
  (grid.eth ??= {}).enjambreElige = (grid.eth.enjambreElige ?? 0) + 1;
  grid.swarmNews = bee ? `Las abejas eligieron árbol entre todas y armaron el ${home.name}` : `Las hormigas eligieron el lugar entre todas y cavaron el ${home.name}`;
}
// Se quedó sin reina.
function orphan(grid, rng, b, tick) {
  if (b.k === 'bee') {
    if (!b.goal || b.goal.dead) { let bd = 40; b.goal = null; for (const h of grid.hives ?? []) { const d = Math.hypot(h.x - b.x, h.y - b.y); if (!h.dead && h._m && d < bd) { bd = d; b.goal = h; } } }
    if (b.goal) { b.s = 'join'; const [x, y, z] = hiveMouth(grid, b.goal); if (step(b, x, y, z, V.bee)) { const h = b.goal; b.goal = b.sw = b.fav = null; b.hv = h; b.s = 'in'; b.t = 60; enter(h, b); } return; }
  }
  b.s = 'alone';
  if (b.tx == null || step(b, b.tx, b.ty, b.k === 'bee' ? 0.5 : 0, V[b.k] * 0.6)) { const a = rng() * 6.283, r = b.k === 'bee' ? 3 : 1, x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r; if (walkable(grid, b.k, b.x, b.y, x, y)) { b.tx = x; b.ty = y; } }
}
// Mientras le dura lo que trajo en la panza (vitals.js).
export const swarmFed = (b, tick) => { b.full = tick - b.sw.born < (b.k === 'bee' ? HONEY_DAYS : 5) * DAY; };

// ---- guardar ----
const KEEP = ['e', 'k', 'role', 'sex', 'core', 'born', 'agemax', 'age', 'mi', 'vf', 'vh', 've', 'vw', 'fam', 'x', 'y', 'z', 'tries', 'fav', 'toll'];
export const packSwarms = grid => (grid.looseSwarms ?? []).concat((grid.bugs ?? []).filter(b => b.sw && !b.gone).map(b => { const o = { sw: { ...b.sw } }; for (const q of KEEP) if (b[q] != null) o[q] = b[q]; if (b.mem) o.mem = JSON.parse(JSON.stringify(b.mem)); return packCarried(b, o); }));
export function unpackSwarms(grid) {
  if (!grid.looseSwarms) return;
  const by = new Map();
  for (const o of grid.looseSwarms) { const S = by.get(o.sw.id) ?? by.set(o.sw.id, o.sw).get(o.sw.id); grid.swarmId = Math.max(grid.swarmId ?? 0, S.id); (grid.bugs ??= []).push(being({ ...o, sw: S, s: 'home', t: 60, ph: rnd() * 6, dir: 1, p: 1 })); }
  grid.looseSwarms = null;
}

// ---- en palabras ----
const DOING = {
  bee: { huddle: 'colgada en el racimo, con las demás', look: 'explorando: busca un árbol para el panal', check: 'yendo a mirar un árbol', at: 'revisando un árbol por dentro y por fuera', tell: 'bailando para contarles a las otras el árbol que encontró', home: 'volviendo al racimo', move: '¡el enjambre se muda al árbol que eligieron!', join: 'sin reina: vuela a un panal que la acepte', alone: 'sola, sin reina ni panal' },
  ant: { huddle: 'al lado de la reina, con las demás', look: 'explorando: busca buena tierra para cavar', check: 'yendo a mirar un lugar', at: 'revisando si la tierra es buena', tell: 'buscando a una compañera para llevarla al lugar que encontró', home: 'volviendo con las demás', move: 'mudándose con todas al lugar que eligieron', alone: 'sola, sin reina ni hormiguero' },
};
export function swarmInfo(b) {
  const bee = b.k === 'bee', q = isQueen(b), doing = q && b.s !== 'move' ? bee ? 'en el medio del racimo, bien cuidada' : 'quieta, rodeada por sus obreras' : b.s === 'move' && !bee && b.sw.dig ? 'cavando el hormiguero entre todas' : DOING[b.k][b.s] ?? 'descansando';
  return `<strong>${q ? bee ? 'Abeja reina' : 'Hormiga reina' : bee ? 'Abeja obrera' : 'Hormiga obrera'}</strong>${doing} · ${q ? bee ? 'Es la madre de todas. Si se muere, el enjambre se deshace' : 'Es la madre de todas. Sin ella no hay hormiguero' : bee ? 'Todavía no tienen panal: la miel que trajeron les alcanza unos tres días' : 'Todavía no tienen hormiguero: cuando varias eligen el mismo lugar, se mudan'}`;
}
export function swarmThought(b) {
  const bee = b.k === 'bee';
  if (isQueen(b)) return b.s === 'move' ? 'Me llevan ellas: ya eligieron.' : 'Ellas buscan. Yo espero acá.';
  return { look: bee ? '¿Habrá un árbol bueno, con flores cerca?' : '¿Será buena esta tierra?', check: b.told ? 'Me contaron de un lugar: voy a verlo yo.' : 'Ese lugar me gusta: lo miro de cerca.', at: (b.fav?.u ?? 0) > 0.6 ? 'Este me encanta.' : 'No está mal...', tell: bee ? 'Bailo para que vayan a verlo.' : 'Vení, seguime: te lo muestro.', move: '¡Ya está decidido, vamos!', join: 'Sin reina no somos nada. Pido lugar en otro panal.', alone: 'Me quedé sola.' }[b.s] ?? 'Nos quedamos juntas, cuidando a la reina.';
}
