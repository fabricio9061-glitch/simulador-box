// Los bichos y el frío de la tierra nevada (frost.js). Un insecto no hace calor propio: su cuerpo queda a la temperatura de afuera. Qué se tomó
// de los de verdad:
// · Con unos 10 °C la mosca ya casi no vuela; más abajo se queda quieta, dura, y bajo cero se muere. Si la agarra el sol a tiempo, revive.
// · Las moscas no crían en la carne helada: los huevos no llegan a nada. A los demás insectos les pasa lo mismo.
// · Las abejas no salen con frío. Se apretujan alrededor de la reina, tiemblan para darse calor y viven de la miel guardada.
// Nada les prohíbe la nieve: el que siente frío busca el borde y se vuelve. El que no llega, se entumece y se cae.
import { gnat } from './being.js';
import { coldAt } from './frost.js';
import { remember } from '../ai/mind.js';
import { die } from './critter-mind.js';

const NUMBS = 380, DEAD = 1500, WARMS = 260;                              // ticks de frío hasta entumecerse, hasta morir, y cuánto tarda en sacárselo de encima
const DOWN = { mosquito: 'rest', fly: 'rest', spider: 'rest', dragonfly: 'rest', caterpillar: 'crawl', beetle: 'rest' }, FLIES = { mosquito: 0.045, fly: 0.06, dragonfly: 0.1, butterfly: 0.04, beetle: 0.05 };
export const COLD_TICK = 1 / DEAD;                                         // lo que sube b.cold por tick, quieto en la nieve
export const NUMB = NUMBS / DEAD;                                         // b.cold va de 0 a 1: desde acá no se puede mover
export const isNumb = b => (b.cold ?? 0) >= NUMB;
export const coldTile = (grid, x, y) => grid.inside(Math.floor(x), Math.floor(y)) && coldAt(grid, x, y);

// El lugar sin nieve más cercano que alcanza a sentir, o null.
export function warmNear(grid, b, r) {
  const X = Math.floor(b.x), Y = Math.floor(b.y); let best = null, bd = 1e9;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = X + dx, y = Y + dy, d = Math.hypot(dx, dy);
    if (d >= bd || d > r || !grid.inside(x, y) || coldAt(grid, x, y) || !grid.terrainPassable(x, y) || grid.lakeWet?.[y * grid.w + x]) continue;
    bd = d; best = [x + 0.5, y + 0.5];
  }
  return best;
}
// Cada tick, cada bicho suelto. true: el frío ya se ocupó de él y el paso normal de su especie no corre.
export function bugChill(grid, b, tick) {
  const here = b.s !== 'in' && coldTile(grid, b.x, b.y);
  if (!here) {
    if (!b.cold) return false;
    const was = isNumb(b); b.cold = Math.max(0, b.cold - 1 / WARMS * (was ? 0.5 : NUMB)); b.warm = null;
    if (!b.cold) b.cold = undefined;
    if (was) lieDown(b);
    return was;
  }
  b.cold = (b.cold ?? 0) + 1 / DEAD;
  if (b.cold >= 1) { die(b, 'frío'); return true; }
  if (isNumb(b)) { lieDown(b); return true; }
  if (b.k === 'bee' && b.sw) return false;
  if (b.k === 'bee') { if (b.s !== 'angry') b.s = 'back'; return false; }   // con frío, derecho al panal
  if ((b.k === 'hopper' || b.k === 'cricket') && b.s === 'sit' && (tick + Math.floor(b.x * 50)) % 70 === 0) {   // salta para donde no hay nieve
    const to = warmNear(grid, b, 8); if (!to) return false;
    const dx = to[0] - b.x, dy = to[1] - b.y, d = Math.hypot(dx, dy) || 1, r = Math.min(d, 1.6), tx = b.x + dx / d * r, ty = b.y + dy / d * r;
    if (grid.terrainPassable(Math.floor(tx), Math.floor(ty)) && !grid.lakeWet?.[Math.floor(ty) * grid.w + Math.floor(tx)]) { b.s = 'hop'; b.p = 0; b.fx = b.x; b.fy = b.y; b.tx = tx; b.ty = ty; b.dur = 6 + Math.floor(r * 3); b.hz = 0.25 + r * 0.15; b.face = Math.sign(dx) || 1; }
    return false;
  }
  if (b.k === 'beetle' && b.s === 'pupa') return false;                    // enterrada, no se puede ir
  const v = b.k === 'beetle' && b.young ? 0 : FLIES[b.k];
  if (!v || b.cold < 0.01) return false;
  if (b.warm === undefined || b.warm === null || (tick + Math.floor((b.ph ?? 0) * 100)) % 90 === 0) {   // siente el frío y se vuelve para donde no hay nieve
    if (!b.warm) remember(b, 'danger', b.x, b.y, tick, 0.6, 'frío');
    b.warm = warmNear(grid, b, 5) ?? false; b.f = -1; if (gnat(b)) b.home = b.perch = null;
  }
  if (!b.warm) { b.hd = (b.hd ?? (b.ph ?? 0)) + Math.sin(tick * 0.03 + (b.ph ?? 0)) * 0.05; }   // nieve por todos lados: da vueltas sin saber para dónde ir
  const to = b.warm || [b.x + Math.cos(b.hd) * 2, b.y + Math.sin(b.hd) * 2];
  const dx = to[0] - b.x, dy = to[1] - b.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, v * (1 - 0.75 * b.cold / NUMB));   // cada vez más lenta
  b.x += dx / d * k; b.y += dy / d * k; b.s = gnat(b) ? 'buzz' : 'fly';
  const z = 0.15 + 0.5 * (1 - b.cold / NUMB); b.z += Math.max(-0.03, Math.min(0.03, z - b.z));
  if (b.k === 'beetle') { b.tx = to[0]; b.ty = to[1]; b.goal = 'flee'; }
  if (b.k === 'butterfly') { b.tx = to[0]; b.ty = to[1]; b.alt ??= 0.6; b.ph = (b.ph ?? 0) + 0.3; }
  return true;
}
// Dura, en el suelo.
function lieDown(b) { if (b.s !== 'pupa') b.s = DOWN[b.k] ?? (b.k === 'ant' ? b.s : 'sit'); b.perch = null; if (b.k === 'hopper' || b.k === 'cricket') b.t = Math.max(b.t ?? 0, 40); b.z = Math.max(b.k === 'butterfly' ? 0.12 : 0.02, (b.z ?? 0) - 0.03); }

export const coldBug = b => (b.cross ? 'cruzando el mar: se va de la isla de hielo, donde no hay nada para comer' : isNumb(b) ? `${b.k === 'cricket' || b.k === 'hopper' || b.k === 'beetle' ? 'duro' : 'dura'} de frío en el suelo: si no se templa, se muere` : (b.cold ?? 0) > 0.01 ? 'con frío: cada vez vuela más lento y busca salir de la nieve' : null);
export const coldBugThought = b => (b.cross ? ((b.ve ?? 1) < 0.2 ? 'No doy más. Que aparezca la costa de una vez.' : 'Agua y más agua. Si dejo de aletear me enfrío: derecho a la costa.') : isNumb(b) ? 'No me puedo mover del frío…' : (b.cold ?? 0) > 0.01 ? (b.warm ? '¡Qué frío! Me vuelvo para donde no hay nieve.' : 'Hace mucho frío y hay nieve por todos lados. No sé para dónde ir.') : null);
