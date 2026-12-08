// Ciclos de vida de las criaturas chicas. Nadie aparece de la nada: el mundo arranca con algunas (initCritters) y después
// solo nacen de sus padres. Las ranas ponen huevos en primavera y los renacuajos salen ranitas en verano (las que caben
// en la orilla). Búhos, águilas y buitres viven en pareja, crían pichones si comieron bien y en otoño los jóvenes se van
// a buscar su propio territorio (si no hay lugar, andan errantes y les cuesta más comer). Los tiburones tienen crías, el
// oso hormiguero carga la suya en el lomo, las golondrinas crían en los aleros y cada cueva tiene su colonia de
// murciélagos, que crece en verano, pasa hambre si faltan insectos y pierde algunos en el invierno. También mueren de viejos.
// Este módulo también guarda y carga las criaturas con la partida (packCritters / unpackCritters).
import { packDrink } from './drinking.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS } from './seasons.js';
import { hash } from '../core/rng.js';
import { fed } from './vitals.js';
import {
  clamp, coastOf, duckLake, frogLake, duckCap, waterNear, ringOf, waterBeside, pointIn, perchOf, owlHome, eagleHome,
  spawnDucks, liveHills, newAnteater, colony,
} from './critters.js';
import { cliffHome, cliffPerch } from './vultures.js';
import { die } from './critter-mind.js';

export const YEAR = SEASON_DAYS * 4 * TICKS_PER_DAY;
export const newCritterState = () => ({
  init: false, year: -1, said: {}, batOut: {}, trees: 0, treesAt: -1e9, flocks: [],
  south: [],          // patos que pasan el invierno en el sur: { sex, L (su lago) }
  seaFish: 0.85,      // peces del mar (0 a 1): de eso viven los tiburones
  tad: {},            // renacuajos por lago
  arrived: {}, departed: {}, bred: {}, told: {},
});
export function countTrees(grid, tick, cs) {
  if (cs.init && tick - cs.treesAt < TICKS_PER_DAY) return;
  let n = 0; for (let i = 0; i < grid.tree.length; i++) if (grid.tree[i]) n++;
  cs.trees = n; cs.treesAt = tick;
}
// La colonia de cada cueva (empieza con 4 a 10 y después cambia sola).
export const batsOf = (c, k) => (c.bats ??= colony(c, k));
export const BAT_MAX = 30;
// Los pichones y las crías comen de lo que cazan los padres.
export function feedYoung(grid, p, n) {
  for (const c of grid.critters ?? []) if (c.young && !c.gone && c.k === p.k && (c.mom === p || (c.nest && c.home === p.home))) fed(c, n);
}
export const hasNestlings = (grid, p) => (grid.critters ?? []).some(c => c.young && c.nest && !c.gone && c.k === p.k && c.home === p.home);
const homeXY = (grid, i) => [i % grid.w, (i / grid.w) | 0];
const homeDist = (grid, a, b) => Math.hypot(a % grid.w - b % grid.w, ((a / grid.w) | 0) - ((b / grid.w) | 0));

// ---- territorios ----
// Distancia mínima entre nidos de la misma especie: el búho y el águila defienden su zona; los buitres anidan en colonia.
const SPACE = { owl: 22, eagle: 30, vulture: 2 };
export function freeHome(grid, rng, kind, near = null) {
  const homes = (grid.critters ?? []).filter(c => c.k === kind && !c.gone && !c.floater && !c.young && c.home != null).map(c => c.home);
  for (let k = 0; k < 24; k++) {
    let i;
    if (kind === 'owl') i = near && k < 16 ? owlHome(grid, rng, near[0], near[1], 26) : owlHome(grid, rng, grid.w / 2, grid.h / 2, Math.max(grid.w, grid.h) / 2);
    else if (kind === 'eagle') i = eagleHome(grid, rng, new Set(homes));
    else i = cliffHome(grid, rng, near && k < 16 ? near : null);
    if (i >= 0 && !homes.some(h => homeDist(grid, h, i) < SPACE[kind])) return i;
  }
  return -1;
}
// Un ave de presa nueva (búho, águila o buitre) en su nido.
export function raptor(kind, home, sex, grid, rng, born, extra = {}) {
  const [x, y, z] = kind === 'vulture' ? cliffPerch(grid, home, sex === 'F') : perchOf(grid, home, sex === 'F');
  const o = { k: kind, home, x, y, z, s: kind === 'owl' ? 'roost' : 'nest', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex, born };
  if (kind === 'owl') Object.assign(o, { lag: rng() * 0.6, hootAt: 0 });
  else Object.assign(o, { cx: x, cy: y, a: rng() * 6, fed: 0, day: -1 });
  return Object.assign(o, extra);
}
function pairAt(grid, rng, list, kind, home, born) {
  const m = raptor(kind, home, 'M', grid, rng, born()), f = raptor(kind, home, 'F', grid, rng, born());
  m.mate = f; f.mate = m;
  list.push(m, f);
  return [m, f];
}
export const newFrog = (L, x, y, sex, rng, extra = {}) => ({ k: 'frog', L: L.id, x, y, z: 0, s: 'sit', t: 30 + Math.floor(rng() * 150), face: 1, sex, voice: sex === 'M', ph: rng() * 6, ...extra });
export const newShark = (L, x, y, sex, rng, extra = {}) => ({ k: 'shark', L: L.id, x, y, z: 0, s: 'swim', t: 0, face: 1, ph: rng() * 6, tx: x, ty: y, hx: 1, hy: 0, fedAt: -1e9, sex, ...extra });
// Cuántas ranas caben en la orilla de un lago (las demás ranitas no prosperan o se van a otra laguna).
const frogRoom = (grid, L) => clamp(Math.round(ringOf(grid, L).tiles.length / 6), 2, 16);

// ---- el mundo arranca con algunas ----
export function initCritters(grid, rng, list, tick, env, cs) {
  const { season, sd } = env, ducksHere = season <= 1 || (season === 2 && sd < 3);
  const adult = () => tick - Math.floor(rng() * 2 * YEAR);               // adultos de distintas edades
  for (const L of grid.lakes) {
    if (duckLake(L)) {                                                    // patos: en el lago, o en el sur si es invierno
      const n = duckCap(L);
      if (ducksHere) spawnDucks(grid, rng, list, L, n);
      else for (let k = 0; k < n; k++) cs.south.push({ sex: k % 2 ? 'F' : 'M', L: L.id });
    }
    if (frogLake(L)) {                                                    // ranas en la orilla (en invierno, en el barro)
      const ring = ringOf(grid, L).tiles, n = clamp(Math.round(ring.length / 7), 2, 12);
      for (let k = 0; k < n && ring.length; k++) {
        const [x, y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng), w = waterBeside(grid, x, y);
        if (w) list.push(newFrog(L, x, y, k % 2 ? 'F' : 'M', rng, { s: season === 3 ? 'hib' : 'sit', face: w[0] >= x ? 1 : -1 }));
      }
    }
  }
  const owlPairs = cs.trees >= 60 ? clamp(Math.round(cs.trees / 600), 1, 4) : 0;
  for (let k = 0; k < owlPairs; k++) { const h = freeHome(grid, rng, 'owl'); if (h >= 0) pairAt(grid, rng, list, 'owl', h, adult); }
  const eaglePairs = cs.trees >= 80 ? clamp(Math.round(grid.w * grid.h / 18000), 1, 2) : 0;
  for (let k = 0; k < eaglePairs; k++) { const h = freeHome(grid, rng, 'eagle'); if (h >= 0) pairAt(grid, rng, list, 'eagle', h, adult); }
  let rock = 0; for (let i = 0; i < grid.map.bio.length; i++) if (grid.map.bio[i] === 8) rock++;   // montaña: ahí anidan los buitres
  const vulturePairs = rock >= 40 ? clamp(Math.round(rock / 500), 1, 3) : 0;
  let colonyAt = null;
  for (let k = 0; k < vulturePairs; k++) { const h = freeHome(grid, rng, 'vulture', colonyAt); if (h >= 0) { pairAt(grid, rng, list, 'vulture', h, adult); colonyAt ??= homeXY(grid, h); } }
  // las golondrinas llegan del sur en primavera (swallows.js)
  const sea = grid.lakes.find(L => L.sea);
  if (sea) {
    const coast = coastOf(grid, sea).tiles;
    const pairs = coast.length < 60 ? 0 : clamp(Math.round(coast.length / 1800), 1, 2);
    for (let k = 0; k < pairs; k++) {
      const i = coast[Math.floor(rng() * coast.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
      for (const sex of ['M', 'F']) { const p = waterNear(grid, sea, x, y, 4, rng) ?? [x, y]; list.push(newShark(sea, p[0], p[1], sex, rng, { born: adult() })); }
    }
  }
  const hills = liveHills(grid);
  if (hills.length >= 6) {                                                // una pareja de osos hormigueros
    const a = hills[Math.floor(rng() * hills.length)];
    for (const sex of ['M', 'F']) for (let k = 0; k < 20; k++) {
      const x = a.x + Math.round((rng() - 0.5) * 16), y = a.y + Math.round((rng() - 0.5) * 16);
      if (grid.inside(x, y) && grid.passable(x, y) && !grid.built[y * grid.w + x]) { list.push(newAnteater(grid, rng, x + 0.5, y + 0.6, { sex, born: adult() })); break; }
    }
  }
  (grid.caves ?? []).forEach((c, k) => batsOf(c, k));
}

// ---- una vez por día: crías, pichones, renacuajos, territorios y vejez ----
export function lifeDay(w, grid, rng, list, tick, env, cs) {
  const news = [
    frogDay(grid, rng, list, tick, env, cs),
    raptorDay(grid, rng, list, tick, env, cs, 'owl'),
    raptorDay(grid, rng, list, tick, env, cs, 'eagle'),
    raptorDay(grid, rng, list, tick, env, cs, 'vulture'),
    sharkDay(grid, rng, list, tick, env, cs),
    anteaterDay(grid, rng, list, tick, env),
  ].filter(Boolean);
  return news[0] ?? null;
}

// Ranas: despiertan en primavera (algunas no sobreviven al invierno), ponen huevos en el agua, los renacuajos crecen
// (los peces y los patos se comen muchos) y en verano salen ranitas; las que no caben en la orilla buscan otra laguna.
function frogDay(grid, rng, list, tick, env, cs) {
  const { season, sd } = env, byLake = new Map(), ducks = new Map();
  for (const c of list) {
    if (c.gone) continue;
    if (c.k === 'frog') { const l = byLake.get(c.L); if (l) l.push(c); else byLake.set(c.L, [c]); }
    else if (c.k === 'duck' && !c.flock) ducks.set(c.L, (ducks.get(c.L) ?? 0) + 1);
  }
  let news = null;
  for (const L of grid.lakes) {
    if (L.sea) continue;
    const frogs = byLake.get(L.id) ?? [];
    if (season === 0 && sd === 0 && !cs.bred['fw' + L.id]) {
      cs.bred['fw' + L.id] = true;
      for (const f of frogs) {
        if (f.s === 'hib' && rng() < 0.12) { die(f, 'frío'); continue; }   // el invierno se llevó a algunas
        if (f.young) f.young = false;                                      // las ranitas del verano pasado ya son grandes
      }
    }
    if (season === 0 && sd >= 1 && sd <= 3 && !cs.bred['f' + L.id] && frogLake(L)) {
      const adults = frogs.filter(f => !f.gone && !f.young && f.s !== 'hib');
      const moms = adults.filter(f => f.sex === 'F' && (f.vf ?? 0.6) > 0.3);
      if (moms.length && adults.some(f => f.sex === 'M')) {
        cs.bred['f' + L.id] = true;
        cs.tad[L.id] = (cs.tad[L.id] ?? 0) + moms.reduce(n => n + 25 + Math.floor(rng() * 30), 0);
        const spots = ((cs.spawn ??= {})[L.id] = []), ring = ringOf(grid, L).tiles;   // dónde quedó cada puesta: se ve en el agua
        for (const m of moms) {
          let at = waterBeside(grid, m.x, m.y);
          for (let k = 0; !at && k < 6 && ring.length; k++) { const [x, y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng); at = waterBeside(grid, x, y); }
          if (at) spots.push({ x: at[0] + (rng() - 0.5) * 0.4, y: at[1] + (rng() - 0.5) * 0.3, at: tick });
        }
        news ??= `Las ranas del ${L.name} pusieron sus huevos en el agua: pronto habrá renacuajos`;
      }
    }
    let tad = cs.tad[L.id] ?? 0;
    if (tad <= 0) continue;
    if (!frogLake(L)) { cs.tad[L.id] = 0; if (cs.spawn) delete cs.spawn[L.id]; continue; }                   // se secó la laguna: no sobrevive ninguno
    tad = Math.floor(tad * (0.95 - Math.min(0.1, (L.fish ?? 0) / 150)) - (ducks.get(L.id) ?? 0) * 0.15);   // peces y patos
    if (season === 1 && sd >= 2 && tad > 0) {                           // metamorfosis: salen del agua
      const here = frogs.filter(f => !f.gone).length, room = frogRoom(grid, L) - here;
      let n = Math.round(tad * 0.15), placed = 0, moved = 0;
      const ring = ringOf(grid, L).tiles;
      for (let k = 0; k < Math.min(n, Math.max(0, room)) && ring.length; k++) {
        const [x, y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng), w = waterBeside(grid, x, y);
        if (w) { list.push(newFrog(L, x, y, rng() < 0.5 ? 'M' : 'F', rng, { young: true, face: w[0] >= x ? 1 : -1, vf: 0.6 })); placed++; }
      }
      n -= placed;
      const near = n > 0 ? nearPond(grid, L, list) : null;              // las que sobran cruzan a una laguna con lugar
      if (near) {
        const r2 = ringOf(grid, near).tiles;
        for (let k = 0; k < Math.min(3, n) && r2.length; k++) {
          const [x, y] = pointIn(grid, r2[Math.floor(rng() * r2.length)], rng), w = waterBeside(grid, x, y);
          if (w) { list.push(newFrog(near, x, y, rng() < 0.5 ? 'M' : 'F', rng, { young: true, face: w[0] >= x ? 1 : -1, vf: 0.6 })); moved++; }
        }
      }
      if (placed || moved) news ??= `${placed + moved === 1 ? 'Salió 1 ranita' : `Salieron ${placed + moved} ranitas`} del ${L.name}${moved ? ` (${moved} se fueron saltando al ${near.name})` : ''}`;
      tad = 0;
    }
    cs.tad[L.id] = Math.max(0, tad);
    if (tad <= 0 && cs.spawn) delete cs.spawn[L.id];                    // ya no quedan renacuajos
  }
  return news;
}
function nearPond(grid, from, list) {
  const [fx, fy] = homeXY(grid, from.tiles[0]);
  let best = null, bd = 40;
  for (const L of grid.lakes) {
    if (L === from || !frogLake(L)) continue;
    const n = list.filter(f => f.k === 'frog' && !f.gone && f.L === L.id).length;
    if (n >= frogRoom(grid, L)) continue;
    const [x, y] = homeXY(grid, L.tiles[0]), d = Math.hypot(x - fx, y - fy);
    if (d < bd) { bd = d; best = L; }
  }
  return best;
}

// Búhos, águilas y buitres: forman pareja, crían en primavera si comieron bien, los pichones dejan el nido en verano
// y en otoño los jóvenes se van a buscar su propio territorio.
const RAPTOR = {
  owl: { lay: 1, fledge: [1, 2], leave: [2, 3], max: 3, minFood: 0.35 },
  eagle: { lay: 2, fledge: [1, 3], leave: [2, 3], max: 2, minFood: 0.45 },
  vulture: { lay: 2, fledge: [1, 4], leave: [2, 4], max: 1, minFood: 0.45 },
};
const CHICKS = {
  owl: n => `Nacieron ${n === 1 ? 'un pichón' : `${n} pichones`} de búho en el hueco de un árbol: los padres les traen ratones de noche`,
  eagle: n => `Nació ${n === 1 ? 'un aguilucho' : `${n} aguiluchos`} en el nido de las águilas`,
  vulture: () => 'Nació un pichón de buitre en el risco',
};
const YOUNG_LEAVE = {
  owl: 'Los búhos jóvenes dejaron a sus padres y salieron a buscar su propio territorio',
  eagle: 'El águila joven dejó el nido de sus padres: busca su propio territorio',
  vulture: 'El buitre joven ya vuela solo con la colonia',
};
function raptorDay(grid, rng, list, tick, env, cs, kind) {
  const R = RAPTOR[kind], { season, sd } = env, birds = list.filter(c => c.k === kind && !c.gone);
  if (!birds.length) return null;
  let news = null;
  for (const b of birds) if (b.mate && (b.mate.gone || b.mate.mate !== b)) b.mate = null;
  const singles = birds.filter(b => !b.young && !b.mate);                // los solos buscan pareja del otro sexo
  for (const a of singles) {
    if (a.mate) continue;
    let best = null, bd = kind === 'vulture' ? 90 : 60;
    for (const b of singles) if (b !== a && !b.mate && b.sex !== a.sex) { const d = homeDist(grid, a.home, b.home); if (d < bd) { bd = d; best = b; } }
    if (!best) continue;
    const stay = a.floater && !best.floater ? best : best.floater && !a.floater ? a : a.sex === 'M' ? a : best, go = stay === a ? best : a;
    a.mate = best; best.mate = a; go.home = stay.home; go.floater = false; stay.floater = false;
    news ??= kind === 'owl' ? 'Dos búhos formaron pareja: van a compartir el árbol' : kind === 'eagle' ? 'Dos águilas formaron pareja y arreglan su nido' : null;
  }
  for (const b of birds) if (b.floater && !b.mate && !b.young) {        // los errantes siguen buscando un lugar libre
    const h = freeHome(grid, rng, kind, homeXY(grid, b.home));
    if (h >= 0) { b.home = h; b.floater = false; }
  }
  if (season === 0 && sd === R.lay) for (const f of birds) {
    if (f.sex !== 'F' || f.young || !f.mate || f.floater || f.bredYear === env.year) continue;
    f.bredYear = env.year;
    const food = ((f.vf ?? 0.6) + (f.mate.vf ?? 0.6)) / 2;
    if (food < R.minFood) continue;                                     // con hambre, este año no crían
    const n = Math.max(1, Math.min(R.max, 1 + (food > 0.65 ? 1 : 0) + (food > 0.85 && rng() < 0.5 ? 1 : 0)));
    for (let k = 0; k < n; k++) list.push(raptor(kind, f.home, rng() < 0.5 ? 'M' : 'F', grid, rng, tick, { young: true, nest: true, vf: 0.85 }));
    news ??= CHICKS[kind](n);
  }
  if (season === R.fledge[0] && sd >= R.fledge[1]) for (const c of birds) if (c.young && c.nest) c.nest = false;   // ya vuelan
  if (season === R.leave[0] && sd >= R.leave[1]) for (const c of birds) if (c.young && !c.nest) {
    c.young = false;
    const h = freeHome(grid, rng, kind, homeXY(grid, c.home));
    if (h >= 0) c.home = h; else c.floater = true;                      // sin lugar libre: anda errante
    news ??= YOUNG_LEAVE[kind];
  }
  if (kind === 'owl') for (const c of birds) {                          // el águila a veces se lleva un pichón de búho
    if (!c.young || !c.nest || rng() > 0.02) continue;
    if (!list.some(e => e.k === 'eagle' && !e.gone && !e.young && homeDist(grid, e.home, c.home) < 25)) continue;
    die(c, 'águila'); news ??= 'Un águila se llevó un pichón de búho del nido';
  }
  return news;
}

// Tiburones: los peces del mar se reponen de a poco (si hay muchos tiburones, escasean y pasan hambre);
// en primavera, cada hembra bien comida tiene una o dos crías si hay un macho.
function sharkDay(grid, rng, list, tick, env, cs) {
  const f0 = cs.seaFish ?? 0.85;
  cs.seaFish = clamp(f0 + 0.15 * f0 * (1 - f0) + 0.004, 0, 1);
  const sharks = list.filter(c => c.k === 'shark' && !c.gone);
  if (!sharks.length) return null;
  if (env.season === 0 && env.sd === 0) for (const c of sharks) if (c.young && tick - (c.born ?? 0) > YEAR * 0.75) c.young = false;
  if (env.season !== 0 || env.sd !== 2 || !sharks.some(c => c.sex === 'M' && !c.young)) return null;
  let born = 0;
  for (const f of sharks) {
    if (f.sex !== 'F' || f.young || f.bredYear === env.year) continue;
    f.bredYear = env.year;
    if ((f.vf ?? 0.6) < 0.55 || rng() < 0.5) continue;                 // los tiburones crían despacio: no todos los años
    const L = grid.lakes[f.L];
    for (let k = 0, n = 1 + (rng() < 0.5 ? 1 : 0); k < n && L; k++) {
      const p = waterNear(grid, L, f.x, f.y, 3, rng) ?? [f.x, f.y];
      list.push(newShark(L, p[0], p[1], rng() < 0.5 ? 'M' : 'F', rng, { young: true, born: tick, vf: 0.8 })); born++;
    }
  }
  return born ? `Nacieron ${born} tiburoncitos cerca de la costa` : null;
}

// Oso hormiguero: una cría por año, que viaja montada en el lomo de la madre hasta el otoño.
function anteaterDay(grid, rng, list, tick, env) {
  const all = list.filter(c => c.k === 'anteater' && !c.gone);
  if (!all.length) return null;
  let news = null;
  if (env.season === 2 && env.sd >= 3) for (const c of all) if (c.young && c.mom) {
    c.young = false; c.mom = null; c.z = 0; c.s = 'walk'; c.t = 0; c.born ??= tick;
    news ??= 'La cría del oso hormiguero ya es grande: se bajó del lomo de su madre y se fue por su cuenta';
  }
  if (env.season === 0 && env.sd === 3) for (const f of all) {
    if (f.sex !== 'F' || f.young || f.bredYear === env.year) continue;
    f.bredYear = env.year;
    if ((f.vf ?? 0.6) < 0.45 || all.some(c => c.mom === f)) continue;
    if (!all.some(m => m.sex === 'M' && !m.young && Math.hypot(m.x - f.x, m.y - f.y) < 90)) continue;
    list.push(newAnteater(grid, rng, f.x, f.y, { young: true, mom: f, sex: rng() < 0.5 ? 'M' : 'F', born: tick, vf: 0.8, z: 0.42 }));
    news ??= 'Nació un osito hormiguero: viaja montado en el lomo de su madre';
  }
  return news;
}

// ---- murciélagos: la colonia de cada cueva, al amanecer ----
// Comen lo que atraparon a la vista y los insectos nocturnos que hay (polillas, mosquitos: se estiman con los grillos,
// saltamontes y moscas del mapa). Si faltan, algunos se mueren; en verano nace una cría por hembra; en invierno hibernan
// sin comer y al despertar faltan algunos (más si llegaron flacos).
export function batDay(grid, rng, env, cs) {
  const caves = grid.caves ?? [];
  if (!caves.length) return null;
  const { season, sd } = env;
  let bugs = 0;
  for (const b of grid.bugs ?? []) if (b.k === 'cricket' || b.k === 'hopper' || b.k === 'fly' || b.k === 'butterfly') bugs++;
  bugs += (grid.bugState?.flies ?? 0) * 0.5;
  const supply = season === 3 ? 0 : Math.min(1.3, bugs / Math.max(30, grid.w * grid.h / 160));
  let news = null;
  caves.forEach((c, k) => {
    let n = batsOf(c, k);
    if (season === 0 && !cs.bred['bw' + k]) {
      cs.bred['bw' + k] = true;
      const lost = Math.min(n, Math.round(n * (0.06 + 0.3 * (1 - (c.fat ?? 0.7)))));
      n = c.bats = n - lost;
      if (lost >= 2) news ??= `En la ${c.name ?? 'cueva'} murieron ${lost} murciélagos durante el invierno`;
    }
    if (n <= 0 || season === 3) { c.food = 0; return; }
    const ratio = (c.food ?? 0) / Math.max(1, Math.min(12, n)) * 0.5 + supply;
    c.fat = (c.fat ?? 0.7) * 0.75 + Math.min(1, ratio) * 0.25;
    if (ratio < 0.55) {
      c.bats = Math.max(0, n - Math.max(1, Math.round(n * (0.55 - ratio) * 0.35)));
      if (c.bats === 0) news ??= `Se murió la colonia de murciélagos de la ${c.name ?? 'cueva'}: no había insectos`;
    }
    if (season === 1 && sd >= 1 && !cs.bred['b' + k] && c.bats > 1) {
      cs.bred['b' + k] = true;
      const pups = Math.max(0, Math.min(Math.round(c.bats / 2 * (0.3 + 0.6 * c.fat)), BAT_MAX - c.bats));
      c.bats += pups;
      if (pups >= 2) news ??= `Nacieron ${pups} murcielaguitos en la ${c.name ?? 'cueva'}`;
    }
    c.food = 0;
  });
  if (season === 1 && !cs.bred.bmove) {                                  // de una cueva llena se mudan algunos a una vacía
    const full = caves.find(c => (c.bats ?? 0) >= 18), empty = caves.find(c => (c.bats ?? 0) === 0);
    if (full && empty && Math.hypot(full.x - empty.x, full.y - empty.y) < 70) {
      cs.bred.bmove = true; full.bats -= 4; empty.bats = 4; empty.fat = full.fat;
      news ??= `Unos murciélagos de la ${full.name ?? 'cueva'} se mudaron a la ${empty.name ?? 'cueva vacía'}`;
    }
  }
  return news;
}

// ---- guardar y cargar ----
// Lo que apunta a otra criatura (la madre, el de adelante en la fila, la pareja) se guarda como índice; lo que apunta a
// cosas que cambian (la presa, el hormiguero) no se guarda y la criatura vuelve a decidir. Las bandadas en vuelo
// se guardan ya llegadas (o ya en el sur), y los murciélagos que andan afuera vuelven a su colonia.
const DROP = new Set(['flock', 'prey', 'preyE', 'hill', 'last', 'skip', 'lick', 'rx', 'ry', 'rz', 'eyes', 'meal', 'slot', 'ox', 'oy', 'oz', '_lx', '_ly', '_lz', '_mt']);
const REFS = ['mom', 'lead', 'mate'];
export function packCritters(grid) {
  const cs = grid.critterState;
  if (!cs) return null;
  const all = (grid.critters ?? []).filter(c => !c.gone);
  const south = [...(cs.south ?? [])];
  let swSouth = cs.swSouth ?? 0;
  const keep = [];
  for (const c of all) {
    if (c.k === 'ring' || c.k === 'fish' || c.k === 'bat') continue;
    if (c.k === 'duck' && c.flock?.mode === 'out') { south.push({ sex: c.sex ?? 'F', L: c.home ?? c.L }); continue; }
    if (c.k === 'swallow' && c.s === 'leave') { swSouth++; continue; }
    keep.push(c);
  }
  const idx = new Map(keep.map((c, i) => [c, i]));
  const list = keep.map(c => {
    const o = {};
    for (const [k, v] of Object.entries(c)) {
      if (DROP.has(k)) continue;
      if (REFS.includes(k)) { if (v && idx.has(v)) o[k] = idx.get(v); continue; }
      if (v === null || typeof v !== 'object' || (Array.isArray(v) && v.every(n => typeof n === 'number'))) o[k] = v;
    }
    if (c.flock) { o.s = 'idle'; o.x = c.flock.tx + (c.slot ?? 0) * 0.3; o.y = c.flock.ty; o.z = 0; o.L = c.flock.L; o.t = 30; }   // ya se posaron
    if (c.k === 'anteater' && c.s === 'dig') { o.s = 'walk'; o.t = 0; }
    if (c.k === 'shark' && c.s === 'hunt') o.s = 'swim';
    if (c.k === 'monkey' && c.via?.length) { o.s = c.z > 0.3 ? 'tree' : 'forage'; o.t = 0; if (c.z <= 0.3) o.z = 0; }   // en camino: el camino no se guarda, lo vuelve a buscar
    if (c.mem) o.mem = JSON.parse(JSON.stringify(c.mem));                // lo que recuerda (peligros, comida, agua)
    packDrink(c, o);
    return o;
  });
  const keepCs = ['year', 'seaFish', 'tad', 'arrived', 'departed', 'bred', 'told', 'lostSouth', 'trees', 'swInit', 'shoreInit', 'crabLarvae', 'turtleNests', 'turtleYouth', 'spawn', 'troops', 'troopNext', 'jaguarInit'];
  return { v: 1, list, cs: { ...Object.fromEntries(keepCs.map(k => [k, cs[k]])), south, swSouth } };
}
export function unpackCritters(grid, data) {
  if (!data?.list) return;
  const list = data.list.map(o => ({ ...o }));
  for (const c of list) for (const k of REFS) if (typeof c[k] === 'number') c[k] = list[c[k]] ?? null;
  for (const c of list) if (!c.sex && c.k !== 'ring' && c.k !== 'fish') c.sex = Math.random() < 0.5 ? 'M' : 'F';   // partidas viejas: todos con sexo
  grid.critters = list;
  grid.critterState = { ...newCritterState(), ...data.cs, init: true, treesAt: -1e9, said: {}, batOut: {}, flocks: [] };
}
