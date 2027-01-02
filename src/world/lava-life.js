// La lava y las criaturas que no andan con Mover (oso hormiguero, monos, jaguares, patos, ranas, cocodrilos, cangrejos,
// tortugas, aves) y los insectos. Antes la lava solo quemaba a los animales grandes y a la gente: un oso hormiguero podía
// quedarse a vivir en la punta del volcán en plena erupción.
// - lavaRun: quien ve la lava cerca deja lo que hacía y busca por dónde irse, rodeándola; si está parado sobre el cono, baja
//   (también con el volcán dormido: ahí no se vive). Las aves levantan vuelo. Los del agua ya están a salvo.
// - lavaBurns: pisar la lava mata casi enseguida; pegado a ella, o en la punta del cono durante la erupción, el calor quema.
//   Los cuerpos y los hormigueros que tapa la lava también se pierden. Los animales grandes: burnBeings, en volcano.js.
import { die } from './critter-mind.js';
import { FIRST_LAND } from './biomes.js';
import { burst } from '../core/fx.js';
import { singe } from './sear.js';
import { letGo } from './cat-climb.js';
import { perchOf } from './critters.js';
import { cliffPerch } from './vultures.js';

const WATER_OK = new Set(['kraken', 'duck', 'frog', 'caiman', 'turtle', 'heron', 'crab', 'seaotter', 'octopus', 'axolotl']);
const SWIMMERS = new Set(['pfish', 'tadpole', 'fish', 'shark', 'ring', 'stranded', 'krill', 'whale', 'orca', 'urchin', 'clam', 'coral']);   // no caminan: fuera del agua solo coletean
const BIRDS = new Set(['camazotz', 'dragon', 'parrot', 'fairy', 'toucan', 'owl', 'eagle', 'vulture', 'heron', 'swallow']);
const SPD = { camazotz: 0.08, polar: 0.1, seal: 0.025, leopard: 0.025, seaotter: 0.035, kraken: 0.03, axolotl: 0.008, octopus: 0.012, urchin: 0.005, clam: 0.003, penguin: 0.03, duck: 0.08, heron: 0.08, jaguar: 0.13, monkey: 0.11, sloth: 0.02, parrot: 0.09, toucan: 0.08, anteater: 0.07, frog: 0.08, scorpion: 0.05, chameleon: 0.03, lizard: 0.07, fairy: 0.1, squirrel: 0.09, hedgehog: 0.06, mole: 0.05, crab: 0.05, turtle: 0.03, tortoise: 0.022, caiman: 0.06 };
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const HOT = 0.02, REACH = 260;

const at = (grid, x, y) => (grid.inside(Math.floor(x), Math.floor(y)) ? Math.floor(y) * grid.w + Math.floor(x) : -1);
const inWater = (grid, i) => ((grid.lakeId?.[i] ?? -1) >= 0 ? !!grid.lakeWet?.[i] : grid.map.bio[i] < FIRST_LAND);
const flying = c => c.k === 'bat' || c.k === 'camazotz' || (c.k === 'duck' && c.s === 'fly') || (c.k === 'heron' && c.s === 'fly') || ((c.z ?? 0) > 1.2 && BIRDS.has(c.k) && !/tree|perch|roost|nest|brood|sleep/.test(c.s ?? ''));
const chick = c => c.young && (c.nest != null && c.nest !== false || c.inNest) && BIRDS.has(c.k);   // todavía no vuela
const erupting = grid => !!grid.volcanoes?.some(v => v.state === 'erupting');
// Distancia de (x, y) a la lava más cercana (hasta r).
function lavaDist(grid, x, y, r) {
  let bd = r;
  const cx = Math.floor(x), cy = Math.floor(y), R = Math.ceil(r);
  for (let ty = Math.max(0, cy - R); ty <= Math.min(grid.h - 1, cy + R); ty++) for (let tx = Math.max(0, cx - R); tx <= Math.min(grid.w - 1, cx + R); tx++)
    if (grid.lava[ty * grid.w + tx] > HOT) bd = Math.min(bd, Math.hypot(tx + 0.5 - x, ty + 0.5 - y));
  return bd;
}
// La punta de un volcán que está echando lava: el calor quema aunque no se la pise.
export const craterHeat = (grid, x, y) => (grid.volcanoes ?? []).some(v => v.state === 'erupting' && Math.hypot(v.x + 0.5 - x, v.y + 0.5 - y) < 2.6);

// Por dónde salir: recorre las casillas alrededor sin cruzar lava, fuego ni agua (salvo quien nada) hasta la primera a salvo.
// Si no hay ninguna, la más alejada de la lava. Lista de casillas, o null si está rodeado.
function wayOut(grid, c, from, r) {
  const W = grid.w, prev = new Map([[from, -1]]), q = [from];
  let best = -1, bs = lavaDist(grid, c.x, c.y, r + 2) + 0.5;
  for (let k = 0; k < q.length && k < REACH; k++) {
    const i = q[k], x = i % W, y = (i / W) | 0, water = inWater(grid, i);
    if (i !== from) {
      const d = lavaDist(grid, x + 0.5, y + 0.5, r + 2), cone = grid.cone?.[i] === 1;
      if (water || (d > r + 0.5 && !cone)) { best = i; break; }
      if (!cone && d > bs) { bs = d; best = i; }
    }
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy, j = ny * W + nx;
      if (!grid.inside(nx, ny) || prev.has(j) || grid.lava[j] > HOT || grid.fire?.[j]) continue;
      if (inWater(grid, j) ? !WATER_OK.has(c.k) : grid.cone?.[j] !== 1 && !grid.passable(nx, ny, false)) continue;
      if (dx && dy && (grid.lava[y * W + nx] > HOT || grid.lava[j - dx] > HOT)) continue;   // no roza la lava en diagonal
      prev.set(j, i); q.push(j);
    }
  }
  if (best < 0) return null;
  const path = [];
  for (let i = best; i !== from; i = prev.get(i)) path.push(i);
  return path.reverse();
}

// Devuelve true si la criatura está escapando (y entonces no hace lo de siempre en este paso).
export function lavaRun(grid, c, tick) {
  if (!grid.volcanoes?.length && !grid.lavaList?.length) return false;
  if (SWIMMERS.has(c.k) || c.k === 'bat' || (c.young && c.mom && !c.mom.gone && c.z > 0.2) || chick(c) || c.s === 'hib' || c.s === 'carried') return false;
  const i = at(grid, c.x, c.y);
  if (i < 0 || (inWater(grid, i) && (c.z ?? 0) < 0.3)) return false;
  const bird = BIRDS.has(c.k) && (c.k !== 'heron' || (c.z ?? 0) > 0.5), cone = grid.cone?.[i] === 1, r = bird ? 2.5 : erupting(grid) ? 4 : 1.6;
  const away = c.lavaRun > tick;                                         // ya venía corriendo: no para apenas se aleja un paso
  if (flying(c) && !away) return false;
  const near = grid.lavaList?.length ? lavaDist(grid, c.x, c.y, away ? r + 1 : r) < (away ? r + 1 : r) : false;
  if (!near && !cone) { if (away) calm(grid, c); return false; }
  if (!away) start(c);
  c.lavaRun = tick + 40; c.pose = null;
  if (bird) return flyOff(grid, c, r);
  if ((c.z ?? 0) > 0) c.z = Math.max(0, c.z - 0.12);                      // baja del árbol
  if (!c.lavaWay?.length || tick >= (c.lavaAt ?? 0)) { c.lavaWay = wayOut(grid, c, i, r); c.lavaAt = tick + 15; }   // la lava avanza: vuelve a mirar
  if (!c.lavaWay?.length) { if (grid.lava[i] > HOT) c.out = 1; return true; }   // rodeado: se queda duro (si ya la está pisando, la cruza como pueda: anywhere.js)
  const g = c.lavaWay[0], tx = g % grid.w + 0.5, ty = ((g / grid.w) | 0) + 0.5, dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, SPD[c.k] ?? 0.08);
  c.x += dx / d * v; c.y += dy / d * v; c.hx = dx / d; c.hy = dy / d;
  if (Math.abs(dx) > 0.1) c.face = dx > 0 ? 1 : -1;
  if (d - v < 0.12) c.lavaWay.shift();
  c.tx = c.x; c.ty = c.y;
  return true;
}
function start(c) {
  if (BIRDS.has(c.k)) return;
  if (c.cp != null) letGo(c);                                             // el jaguar se suelta del tronco
  c.via = null; c.prey = null; c.hill = null; c.climb = false; c.t = 0;
  const s = { monkey: 'forage', sloth: 'lost', parrot: 'fly', toucan: 'fly', frog: 'sit', anteater: 'walk', jaguar: 'walk', polar: 'walk', seal: 'back', leopard: 'back', seaotter: 'land', axolotl: 'land', octopus: 'land', penguin: 'stand', tortoise: 'walk', scorpion: 'walk', chameleon: 'walk', lizard: 'walk', fairy: 'fly', squirrel: 'sit', hedgehog: 'walk', mole: 'walk', crab: 'walk' }[c.k];
  if (s) c.s = s;                                                         // se despierta y larga lo que hacía
}
function calm(grid, c) {
  c.lavaRun = 0; c.lavaWay = null;
  if (BIRDS.has(c.k) && (c.z ?? 0) > 0.5 && c.home >= 0) { [c.tx, c.ty, c.tz] = (c.k === 'vulture' || c.k === 'dragon' ? cliffPerch : perchOf)(grid, c.home, c.sex === 'F'); c.s = 'home'; }   // el ave vuelve a su nido (si el árbol se perdió, busca otro)
  else if (c.k === 'swallow') c.s = 'home';
}
// Las aves: arriba y lejos de la lava.
function flyOff(grid, c, r) {
  let ax = 0, ay = 0;
  const cx = Math.floor(c.x), cy = Math.floor(c.y), R = Math.ceil(r + 1);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const j = at(grid, cx + dx, cy + dy);
    if (j < 0 || !(grid.lava[j] > HOT)) continue;
    const ex = c.x - (cx + dx + 0.5), ey = c.y - (cy + dy + 0.5), d = Math.hypot(ex, ey) || 0.1;
    ax += ex / d / d; ay += ey / d / d;
  }
  const d = Math.hypot(ax, ay), v = grid.cone?.[at(grid, c.x, c.y)] === 1 && grid.volcanoes?.find(v => Math.hypot(v.x - c.x, v.y - c.y) < 10);
  if (v) { ax = c.x < v.x + 0.5 ? -1 : 1; ay = 0; }                       // sobre el cono: derecho hacia el costado más cercano
  else if (d < 1e-3) { ax = c.face ?? 1; ay = 0; } else { ax /= d; ay /= d; }
  c.x = Math.max(1, Math.min(grid.w - 1, c.x + ax * 0.11)); c.y = Math.max(1, Math.min(grid.h - 1, c.y + ay * 0.11));
  c.z = Math.min(2.4, (c.z ?? 0) + 0.12); c.hx = ax; c.hy = ay;
  if (Math.abs(ax) > 0.2) c.face = ax > 0 ? 1 : -1;
  return true;
}

// Quemaduras, cada vez que avanza la lava (cada 6 ticks).
export function lavaBurns(w, grid, tick) {
  const { lava, w: W } = grid;
  const heat = (x, y) => {
    const i = at(grid, x, y);
    if (i < 0) return 0;
    if (lava[i] > HOT) return 0.25;
    if (craterHeat(grid, x, y)) return 0.05;
    for (const [dx, dy] of N8) { const j = at(grid, x + dx, y + dy); if (j >= 0 && lava[j] > 0.3) return 0.01; }
    return 0;
  };
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || c.aloft || c.k === 'ring' || c.k === 'fish' || flying(c)) continue;
    const i = at(grid, c.x, c.y);
    if (i < 0 || inWater(grid, i)) continue;
    if (c.k === 'stranded' && c.dead) { if (lava[i] > HOT) { c.gone = true; burst(c.x, c.y, 'smoke'); } continue; }   // un cuerpo sobre la lava se quema
    const under = c.s === 'hib';                                         // enterrada: solo la mata la lava que le pasa por encima
    if (c.eggs && c.nx != null) { const n = at(grid, c.nx, c.ny); if (n >= 0 && lava[n] > HOT) c.eggs = 0; }
    let dmg = under && !(lava[i] > HOT) ? 0 : heat(c.x, c.y);
    if (!dmg) continue;
    if (c.young) dmg *= 1.6;
    c.vh = Math.max(0, (c.vh ?? 1) - dmg); c.scorch = tick + 40;
    if (dmg >= 0.05) singe(c, tick, dmg >= 0.25 ? 0.3 : 0.12);           // se prende y se va chamuscando (se ve)
    if (c.vh <= 0) { die(c, 'lava'); burst(c.x, c.y, 'smoke'); }
  }
  for (const b of grid.bugs ?? []) {
    if (b.gone || (b.z ?? 0) > 0.8) continue;                            // los que vuelan se van volando
    const i = at(grid, b.x, b.y);
    if (i >= 0 && lava[i] > HOT) { die(b, 'lava'); burst(b.x, b.y, 'ember'); burst(b.x, b.y, 'sootlet'); }
  }
  for (const a of grid.anthills ?? []) if (!a.dead && lava[a.y * W + a.x] > HOT) a.dead = true;
  if (w) for (const e of [...w.query('Carcass', 'Position')]) {          // un cuerpo sobre la lava se quema: no queda flotando
    const p = w.get(e, 'Position'), i = at(grid, p.x, p.y), k = w.get(e, 'Carcass');
    if (i >= 0 && lava[i] > HOT && k.rotAt > tick + 60) { k.rotAt = tick + 60; k.aflame = tick + 60; burst(p.x, p.y, 'soot'); }
  }
}
