// El tornado, y de qué se escapan todos cuando el cielo se enoja.
// Vive en grid.tornados (no se guarda: al abrir la partida ya pasó) y deambula medio minuto largo. A quien agarra lo levanta y
// lo hace girar (el vuelo y la caída son de powers.js: el estado «aloft»). A su paso arranca árboles, aplasta campos y flores
// y voltea lo que es de madera; la piedra aguanta. La aldea vuelve a trazar lo que perdió.
// gale: el tornado (o el lugar donde acaba de caer un rayo) más cercano; galeRun: las criaturas chicas se alejan de él. Los
// animales grandes y la gente usan su tarea de siempre para huir del fuego (hazardNear, en volcano.js).
import { anOf, isRace } from './race-remains.js';
import { RUBBLE, leaveRuin, stub } from './ruins.js?v=941';
import { BUILD, placePlan } from './build.js';
import { FARM } from './farm.js';
import { cutTree, isCactus } from './trees.js';
import { structures } from './fire.js';
import { burst } from '../core/fx.js';
import { tear } from './torn.js';

const GROW = 25, FADE = 45, MAX = 3;                                      // en ticks: lo que tarda en formarse y en deshacerse
const PULL = 3.4;                                                         // cuánto tira de lo bajo, en la medida de torn.js
export const CORE = 1.15;                                               // hasta dónde levanta (casillas)
const WOODEN = new Set([BUILD.FENCE, BUILD.GATE, BUILD.PALISADE, BUILD.TROUGH, BUILD.MANGER]);
// Qué tan fácil cae cada edificio en cada sacudida. Lo que no está acá aguanta: piedra, castillo, depósito, pozo y muelle.
const FRAIL = { leanto: 0.2, hut: 0.06, mill: 0.05, healer: 0.05, granary: 0.05, barracks: 0.04, apiary: 0.09, tavern: 0.04, lookout: 0.07, rack: 0.1, market: 0.09, guard: 0.07, shop: 0.05, pit: 0.07, smoker: 0.09, herbs: 0.05, spring: 0.04, dome: 0.05, scope: 0.04 };   // de guard en adelante, lo de otras razas
const NAME = { hut: 'una choza', leanto: 'un refugio de ramas', mill: 'el molino', healer: 'la casa de sanación', granary: 'el granero', barracks: 'el cuartel', apiary: 'el colmenar', tavern: 'la taberna', lookout: 'la torre de vigía', rack: 'el secadero', market: 'el puesto de mercado' };
const REBUILD = { hut: BUILD.HUT, mill: BUILD.MILL, healer: BUILD.HEALER, granary: BUILD.GRANARY, barracks: BUILD.BARRACKS, apiary: BUILD.APIARY, tavern: BUILD.TAVERN, lookout: BUILD.LOOKOUT, rack: BUILD.RACK, market: BUILD.MARKET };

// Con cuánta fuerza sopla ahora (0 a 1): crece al formarse y se deshace al final.
export const force = (T, tick) => Math.max(0, Math.min(1, (tick - T.born) / GROW, (T.until - tick) / FADE));

export function newTornado(grid, x, y, tick, rng = Math.random) {
  const list = grid.tornados ??= [];
  if (list.length >= MAX) list[0].until = Math.min(list[0].until, tick + FADE);   // ya hay demasiados: el más viejo se deshace
  const T = { id: `t${tick}-${Math.floor(rng() * 1e6)}`, x, y, lx: x, ly: y, a: rng() * Math.PI * 2, born: tick, until: tick + 330 + Math.floor(rng() * 140), hits: 0 };
  list.push(T);
  return T;
}

// Un paso de todos los tornados. Devuelve { news, destroyed } si pasó algo que contar.
export function tornadoTick(w, grid, rng, tick) {
  const list = grid.tornados;
  if (!list?.length) return null;
  const res = { news: [], destroyed: false };
  let sAt = null;
  for (const T of list) {
    const f = force(T, tick);
    T.lx = T.x; T.ly = T.y;
    T.a += (rng() - 0.5) * 0.3;
    if (T.x < 4 || T.y < 4 || T.x > grid.w - 4 || T.y > grid.h - 4) T.a = Math.atan2(grid.h / 2 - T.y, grid.w / 2 - T.x);   // en el borde del mapa, vuelve
    T.x += Math.cos(T.a) * 0.065 * f; T.y += Math.sin(T.a) * 0.05 * f;
    if (tick % 4 || f < 0.5) continue;
    sAt ??= structures(w, grid);
    ravage(w, grid, rng, tick, T, sAt, res);
  }
  if (list.some(T => tick >= T.until)) grid.tornados = list.filter(T => tick < T.until);
  return res.news.length || res.destroyed ? res : null;
}

// Lo que rompe a su paso.
function ravage(w, grid, rng, tick, T, sAt, res) {
  const shaken = new Set(), cx = Math.floor(T.x), cy = Math.floor(T.y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = cx + dx, y = cy + dy;
    if (!grid.inside(x, y) || Math.hypot(x + 0.5 - T.x, y + 0.5 - T.y) > CORE) continue;
    const i = y * grid.w + x;
    if (grid.tree[i] && rng() < 0.16) { const soft = isCactus(grid, i); cutTree(grid, i, tick); burst(x + 0.5, y, 'leaf'); burst(x + 0.5, y, soft ? 'leaf' : 'wood'); }
    if (grid.bush?.[i] && grid.berries[i] > 0 && rng() < 0.3) { grid.berries[i] = 0; burst(x + 0.5, y + 0.3, 'leaf'); }
    // Lo bajo aguanta más que un árbol: el viento pasa por arriba. Al que arranca lo tira hacia donde gira (de costado al centro).
    if (rng() < 0.12) { const ux = x + 0.5 - T.x, uy = y + 0.5 - T.y, r = Math.hypot(ux, uy) || 1; if (tear(grid, i, force(T, tick) * PULL, [-uy / r, ux / r], tick, rng, 'wind')) { burst(x + 0.5, y + 0.3, 'leaf'); burst(x + 0.5, y + 0.4, 'dust'); } }
    if (grid.flower?.[i] && rng() < 0.3) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
    if (grid.grass?.[i]) grid.grass[i] *= 0.93;
    if ((grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) && rng() < 0.4) { grid.farm[i] = FARM.ZONED; grid.growth[i] = 0; burst(x + 0.5, y + 0.4, 'grass'); }
    if (grid.built[i] === BUILD.BRIDGE && rng() < 0.2) { grid.built[i] = BUILD.NONE; grid.buildVersion++; burst(x + 0.5, y + 0.4, 'wood'); }
    if (WOODEN.has(grid.built[i]) && rng() < 0.3) {
      const k = grid.built[i];
      grid.built[i] = BUILD.NONE; grid.buildVersion++; stub(grid, i, k, 'wind', grid.tickNow ?? 0); if (!(grid.terr?.[i] < 0)) placePlan(grid, x, y, k, Math.max(0, grid.terr?.[i] ?? 0)); burst(x + 0.5, y + 0.4, 'wood');
    }
    const s = sAt.get(i);
    if (!s || shaken.has(s.e) || !w.has(s.e, 'Structure')) continue;
    shaken.add(s.e);
    if (s.st.hall || (s.st.horde ?? s.st.grove ?? s.st.spire) > 1 || s.stone || !(rng() < (s.st.kind === 'ruin' ? (s.st.wear < RUBBLE ? 0.09 : 0) : FRAIL[s.st.kind] ?? 0))) { if (rng() < 0.3) burst(x + 0.5, y, 'wood'); continue; }
    topple(w, grid, s, res);
  }
}
// Una casa de madera se viene abajo: los de adentro quedan a la intemperie y la aldea la vuelve a trazar.
function topple(w, grid, s, res) {
  const kind = s.st.kind, who = s.st.owners?.length ?? 0;
  for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.inside && (s.st.owners?.includes(e) || b.job?.tav === s.e)) { b.inside = false; b.inTavern = false; } }
  for (let k = 0; k < 4; k++) { burst(s.ax + Math.random(), s.ay - k * 0.5, 'wood'); burst(s.ax + Math.random(), s.ay - k * 0.4, 'dust'); }
  const i = s.ay * grid.w + s.ax, owner = Math.max(0, grid.terr?.[i] ?? 0);
  leaveRuin(w, grid, s.e, 'wind', grid.tickNow ?? 0); w.destroy(s.e); grid.blocked[i] = 0; grid.buildVersion++; res.destroyed = true;
  if (kind === 'ruin') return;
  if (isRace(s.st)) { res.news.push(`El tornado volteó ${anOf(s.st)}${who ? ` (${who === 1 ? 'una persona quedó' : `${who} personas quedaron`} sin techo)` : ''}`); return; }
  if (!s.st.shop && REBUILD[kind] != null) placePlan(grid, s.ax, s.ay, REBUILD[kind], s.st.village ?? owner);   // la tienda es de uno: si quiere, abre otra
  res.news.push(`El tornado volteó ${NAME[kind]}${who ? ` (${who === 1 ? 'una persona quedó' : `${who} personas quedaron`} sin techo)` : ''}`);
}

// ---- escapar ----
// El tornado (o el rayo o la explosión que recién hubo: grid.boom; o lo que está por caer del cielo: grid.falling) más cercano a menos
// de r casillas: { x, y, d, bolt, k } o null. Una explosión se oye de más lejos (b.r). k: 'explosión', 'meteorito' o 'cae'.
export function gale(grid, x, y, r) {
  let best = null, bd = r;
  for (const T of grid.tornados ?? []) { const d = Math.hypot(T.x - x, T.y - y); if (d < bd) { bd = d; best = T; } }
  const b = grid.boom;
  if (b && b.until > (grid.tickNow ?? 0)) { const d = Math.hypot(b.x - x, b.y - y); if (b.k === 'revivir' && d < 0.7) { /* es él el que volvió (revive.js) */ } else if (d < (best ? bd : b.r ?? r)) { bd = d; best = b; } }
  let fall = false;
  for (const f of grid.falling ?? []) {                                   // se lo ve venir: al rato ya saben dónde va a caer
    if ((grid.tickNow ?? 0) < f.hit - 16) continue;
    const d = Math.hypot(f.x - x, f.y - y); if (d < (best ? bd : 7)) { bd = d; best = f; fall = true; }
  }
  return best && { x: best.x, y: best.y, d: bd, bolt: !fall && best === b && !b.k, k: fall ? 'cae' : best === b ? b.k : null };
}
const SPD = { camazotz: 0.12, dragon: 0.12, polar: 0.1, seal: 0.025, leopard: 0.025, seaotter: 0.035, kraken: 0.05, axolotl: 0.008, octopus: 0.05, urchin: 0.005, clam: 0.003, penguin: 0.03, jaguar: 0.13, monkey: 0.11, sloth: 0.02, parrot: 0.11, toucan: 0.1, anteater: 0.07, frog: 0.08, scorpion: 0.045, chameleon: 0.03, lizard: 0.07, fairy: 0.1, squirrel: 0.085, hedgehog: 0.055, mole: 0.045, crab: 0.05, turtle: 0.03, tortoise: 0.022, caiman: 0.06, duck: 0.08, heron: 0.09, eagle: 0.12, owl: 0.11, vulture: 0.11, swallow: 0.15, bat: 0.12 };
const SWIMS = new Set(['kraken', 'duck', 'frog', 'caiman', 'turtle', 'heron', 'crab', 'seaotter', 'octopus', 'axolotl']);   // también escapan por el agua
const DIRS = Array.from({ length: 12 }, (_, k) => [Math.cos(k / 12 * Math.PI * 2), Math.sin(k / 12 * Math.PI * 2)]);
// Devuelve true si la criatura usó este paso en alejarse.
export function galeRun(grid, c, tick) {
  if ((!grid.tornados?.length && !grid.boom && !grid.falling?.length) || !SPD[c.k]) return false;
  if (c.s === 'hib' || c.s === 'hole' || c.s === 'under' || (c.k === 'octopus' && (c.s === 'den' || c.s === 'brood')) || c.deep || c.s === 'carried' || (c.young && c.mom && !c.mom.gone && c.k !== 'jaguar') || c.young && c.inNest) return false;   // escondidas, o a cuestas
  if (c.k === 'bat' && c.s === 'roost') return false;
  const g = gale(grid, c.x, c.y, c.galeRun > tick ? 6.5 : 5);
  if (!g) return false;
  const fly = (c.z ?? 0) > 0.6 && (c.k === 'dragon' || c.k === 'camazotz' || c.k === 'parrot' || c.k === 'toucan' || c.k === 'fairy' || c.k === 'eagle' || c.k === 'owl' || c.k === 'vulture' || c.k === 'swallow' || c.k === 'bat' || c.k === 'heron' || c.k === 'duck');
  if (fly && !/fly|soar|home|climb|hunt|down|leave/.test(c.s ?? '')) return false;   // posada en su árbol: se queda agarrada
  const v = SPD[c.k] * (g.d < 2 ? 1.3 : 1);
  let best = null, bs = -Infinity;
  for (const [dx, dy] of DIRS) {
    const tx = Math.floor(c.x + dx * 0.9), ty = Math.floor(c.y + dy * 0.9);
    if (!grid.inside(tx, ty)) continue;
    if (!fly && !grid.passable(tx, ty, false) && !(SWIMS.has(c.k) && grid.lakeWet?.[ty * grid.w + tx])) continue;
    const s = Math.hypot(c.x + dx * v - g.x, c.y + dy * v - g.y);
    if (s > bs) { bs = s; best = [dx, dy]; }
  }
  c.galeRun = tick + 30; c.pose = null;
  if (!c.look || c.look.until < tick + 10) c.look = { x: g.x, y: g.y, until: tick + 40 };   // lo mira mientras escapa
  if (c.scareAt == null || tick - c.scareAt > 60) { c.scareAt = tick; c.scareK = 'scare'; }
  if (!best) return true;
  c.x += best[0] * v; c.y += best[1] * v; c.hx = best[0]; c.hy = best[1];
  if (Math.abs(best[0]) > 0.2) c.face = best[0] > 0 ? 1 : -1;
  if (!fly && (c.z ?? 0) > 0.05) c.z = Math.max(0, c.z - 0.12);           // baja del árbol
  if (!fly) { c.tx = c.x; c.ty = c.y; }
  return true;
}
