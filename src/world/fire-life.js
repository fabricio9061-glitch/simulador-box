// El fuego y las criaturas chicas (patos, ranas, monos, jaguares, cocodrilos, cangrejos, tortugas, oso hormiguero, aves en
// el suelo o en un árbol) y los insectos. Antes el incendio solo quemaba a los animales grandes y a la gente.
// - fireRun: la criatura que ve llamas cerca (a 4 casillas) deja lo que hacía y se aleja, mirando el fuego. Las que
//   nadan se meten al agua; las demás buscan tierra que no arda.
// - burnCritters: la que queda en una casilla en llamas (o en el árbol que arde) se quema; al lado, un poco. Se muere
//   si se le acaba la salud, con causa "fuego", como cualquier otra muerte. Los insectos que caminan se queman; los que
//   vuelan se van volando.
import { die } from './critter-mind.js';
import { singe } from './sear.js';
import { burst } from '../core/fx.js';

const WATER_OK = new Set(['kraken', 'duck', 'frog', 'caiman', 'turtle', 'heron', 'crab', 'seaotter', 'octopus', 'axolotl']);   // escapan metiéndose al agua
const SWIMMERS = new Set(['pfish', 'tadpole', 'fish', 'shark', 'orca', 'ring', 'stranded', 'urchin', 'clam', 'coral']); // viven en el agua: no les llega
const SPD = { polar: 0.1, seal: 0.025, leopard: 0.025, seaotter: 0.035, axolotl: 0.008, octopus: 0.012, urchin: 0.005, clam: 0.003, penguin: 0.03, jaguar: 0.13, monkey: 0.11, sloth: 0.02, parrot: 0.1, toucan: 0.09, anteater: 0.07, frog: 0.08, scorpion: 0.045, chameleon: 0.035, lizard: 0.075, fairy: 0.1, squirrel: 0.09, hedgehog: 0.055, mole: 0.045, crab: 0.05, turtle: 0.03, tortoise: 0.022, caiman: 0.06, duck: 0.08, heron: 0.08 };
const DIRS = Array.from({ length: 12 }, (_, k) => [Math.cos(k / 12 * Math.PI * 2), Math.sin(k / 12 * Math.PI * 2)]);

function nearestFlame(grid, x, y, r) {
  let best = -1, bd = r;
  for (const i of grid.fireList) { const d = Math.hypot(i % grid.w + 0.5 - x, ((i / grid.w) | 0) + 0.5 - y); if (d < bd) { bd = d; best = i; } }
  return [best, bd];
}
const wet = (grid, x, y) => !grid.passable(Math.floor(x), Math.floor(y));
const flying = c => (c.z ?? 0) > 1.2 && !c.perch && !/tree|perch|roost|nest|brood|sleep/.test(c.s ?? '');

// Devuelve true si la criatura está escapando del fuego (y entonces no hace lo de siempre en este paso).
export function fireRun(grid, c, tick) {
  if (!grid.fireList?.length || SWIMMERS.has(c.k) || c.k === 'bat' || c.k === 'dragon' || c.deep || flying(c)) return false;   // (al dragón el fuego no le hace nada)
  if (wet(grid, c.x, c.y)) return false;                                 // ya está en el agua: a salvo
  const [f, d] = nearestFlame(grid, c.x, c.y, c.fireRun > tick ? 6.5 : 4);
  if (f < 0) return false;
  const fx = f % grid.w + 0.5, fy = ((f / grid.w) | 0) + 0.5, spd = (SPD[c.k] ?? 0.08) * (d < 1.5 ? 1.4 : 1);
  let best = null, bs = -Infinity;
  for (const [dx, dy] of DIRS) {                                         // el paso que más lo aleja de las llamas
    const nx = c.x + dx * spd, ny = c.y + dy * spd, tx = Math.floor(c.x + dx * 0.9), ty = Math.floor(c.y + dy * 0.9);
    if (!grid.inside(tx, ty) || grid.fire?.[ty * grid.w + tx]) continue;
    const water = wet(grid, tx + 0.5, ty + 0.5);
    if (water && !WATER_OK.has(c.k)) continue;
    const s = Math.hypot(nx - fx, ny - fy) + (water ? 1.5 : 0);
    if (s > bs) { bs = s; best = [nx, ny, dx]; }
  }
  c.fireRun = tick + 60;
  if (!c.look || c.look.until < tick + 10) c.look = { x: fx, y: fy, until: tick + 40 };   // lo mira mientras escapa
  if (!best) return true;                                                // rodeado: se queda duro
  c.x = best[0]; c.y = best[1]; if (Math.abs(best[2]) > 0.2) c.face = best[2] > 0 ? 1 : -1;
  if ((c.z ?? 0) > 0.3 && !flying(c)) c.z = Math.max(0, c.z - 0.15);   // baja del árbol que se prende
  c.tx = c.x; c.ty = c.y;
  return true;
}

// Quemaduras de las criaturas y los insectos. burning = casillas en llamas en este paso. Devuelve cuántas murieron.
export function burnCritters(grid, burning, tick) {
  let dead = 0;
  const hit = (x, y) => {
    const i = Math.floor(y) * grid.w + Math.floor(x);
    if (burning.has(i) || burning.has(i - grid.w)) return 0.07;          // en la casilla o en el árbol que arde encima
    for (const j of [i + 1, i - 1, i + grid.w]) if (burning.has(j)) return 0.012;
    return 0;
  };
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || c.aloft || c.k === 'dragon' || (c.k === 'tortoise' && c.s === 'hib') || SWIMMERS.has(c.k) || flying(c) || wet(grid, c.x, c.y)) continue;   // la tortuga enterrada pasa el fuego bajo tierra
    let dmg = hit(c.x, c.y);
    if (c.eggs && burning.has(Math.floor(c.ny ?? c.y) * grid.w + Math.floor(c.nx ?? c.x))) {   // el nido con huevos se quema
      if (c.k === 'duck' && c.nx != null) c.lost = { at: tick, x: Math.round(c.nx * 10) / 10, y: Math.round(c.ny * 10) / 10, stage: c.hatch > c.laid ? Math.round(Math.min(1, (tick - c.laid) / (c.hatch - c.laid)) * 100) / 100 : 0, by: 'fuego' };   // la pata pone de nuevo en otro lado
      c.eggs = 0;
    }
    if (!dmg) continue;
    if (c.young) dmg *= 1.6;
    c.vh = Math.max(0, (c.vh ?? 1) - dmg); c.scorch = tick + 40;
    if (dmg > 0.03) singe(c, tick, 0.25);                                // se le prende el pelo o las plumas (se ve)
    if (c.vh <= 0) { die(c, 'fuego'); dead++; }
  }
  for (const b of grid.bugs ?? []) {
    if (b.gone || (b.z ?? 0) > 0.8) continue;                            // los que vuelan se van volando
    const i = Math.floor(b.y) * grid.w + Math.floor(b.x);
    if (burning.has(i)) { die(b, 'fuego'); dead++; burst(b.x, b.y, 'ember'); burst(b.x, b.y, 'sootlet'); }
  }
  return dead;
}
