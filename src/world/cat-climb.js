// Cómo trepa y baja un gran felino (jaguares y sus cachorros), paso a paso y siempre agarrado al tronco:
// · Para subir: camina hasta el pie del árbol ('go'), se agazapa midiendo el salto ('set'), salta y se prende con las garras
//   ('jump'), sube a tirones, abrazado al tronco: las manos agarran más arriba y las patas de atrás empujan ('up'), y arriba
//   pasa el cuerpo a la rama ('on').
// · Para bajar: retrocede por la rama hasta el tronco ('off'), baja de cola, sujetándose, con pasos más cortos ('back'), y
//   cuando está cerca del suelo se da vuelta y salta ('leap'); cae flexionando las patas ('land').
// Todo en números sueltos, así se guarda con la partida: o.ct el árbol, o.cf de qué lado del tronco va (mira hacia ahí), o.cp la
// etapa, o.cn cuánto lleva en ella, o.cz la altura de la rama. El cuerpo (render/bodies.js) lee la etapa y se acomoda.
import { strong, reachOf } from './boughs.js';
import { treeAt } from './trees.js';
import { treeJitter } from './insects.js';
import { groundVia } from './ground-path.js';
import { burst } from '../core/fx.js';

export const LIMB_Z = 1.05;                                              // la rama donde descansa (casillas del suelo)
const GRIP = 0.05, FOOT = 0.62, PERCH = 0.24;                            // del centro del tronco: a la corteza, a donde toma impulso y a donde se echa
const JUMP_Z = 0.36, LEAP_Z = 0.46;
const PULL = [0.075, 0.06, 0.035, 0.012, 0, 0], EASE = [0.045, 0.055, 0.035, 0.01, 0, 0];   // cada tirón: fuerza, y un respiro agarrado
const smooth = k => k * k * (3 - 2 * k);

// Un árbol que aguanta a un felino: ni palmera, ni bananero, ni arbusto, y que no se esté quemando.
export const catTree = strong;
const limbZ = (grid, i) => (treeAt(grid, i)?.[0] === 'ceiba' ? 1.75 : LIMB_Z);   // la ceiba empieza a ramificar más arriba
export function trunkOf(grid, i) { const x = i % grid.w, y = (i / grid.w) | 0; return [x + 0.5 + treeJitter(x, y), y + 0.98]; }
// El árbol en cuyo tronco o ramas está (x, y).
export function treeUnder(grid, x, y) {
  let best = -1, bd = 1.1;
  const ty = Math.floor(y - 0.5);
  for (const dy of [0, 1]) for (let dx = -1; dx <= 1; dx++) {
    const tx = Math.floor(x) + dx, i = (ty + dy) * grid.w + tx;
    if (!grid.inside(tx, ty + dy) || !catTree(grid, i)) continue;
    const t = trunkOf(grid, i), d = Math.hypot(t[0] - x, t[1] - y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
export const climbing = o => o.cp != null;
export function letGo(o) { o.ct = o.cp = null; o.via = null; o.z = 0; }
const stage = (o, p) => { o.cp = p; o.cn = 0; o.x0 = o.x; o.y0 = o.y; o.z0 = o.z; };
const okFoot = (grid, x, y) => grid.inside(Math.floor(x), Math.floor(y)) && grid.passable(Math.floor(x), Math.floor(y), false);

// Empieza a subir al árbol i. face: de qué lado (1: desde la izquierda, mirando a la derecha); si no, el que le queda más cerca.
export function startClimb(grid, o, i, z = null, face = null) {
  if (i < 0 || !catTree(grid, i)) return false;
  const [tx, ty] = trunkOf(grid, i), near = o.x <= tx ? 1 : -1;
  for (const f of face ? [face] : [near, -near]) {
    if (!okFoot(grid, tx - f * FOOT, ty)) continue;
    const via = groundVia(grid, o.x, o.y, tx - f * FOOT, ty, 1500);
    if (!via) continue;
    o.ct = i; o.cf = f; o.cz = z ?? limbZ(grid, i); o.via = via; o.s = 'climb'; stage(o, 'go');
    return true;
  }
  return false;
}
// Empieza a bajar. Si no se sabe en qué árbol está (una partida vieja), busca el tronco más cercano.
export function startDown(grid, o) {
  if (o.ct == null || !catTree(grid, o.ct)) { const i = treeUnder(grid, o.x, o.y); o.ct = i < 0 ? null : i; }
  o.s = 'down'; o.via = null;
  if (o.ct != null) { const [tx] = trunkOf(grid, o.ct); o.cf ??= o.x < tx ? 1 : -1; stage(o, 'off'); } else { o.cf ??= o.face ?? 1; stage(o, 'leap'); }
}

// Un paso (cada tick). Devuelve 'up' cuando ya está sobre la rama, 'ground' cuando está de nuevo en el suelo, o null.
export function climbStep(grid, o, v = 0.025) {
  if (o.ct != null && o.cp !== 'leap' && o.cp !== 'land' && !catTree(grid, o.ct)) {   // lo talaron o se prende fuego
    if (o.z < 0.1) { letGo(o); return 'ground'; }
    o.ct = null; o.s = 'down'; stage(o, 'leap');
  }
  const f = o.cf ?? 1, [tx, ty] = o.ct != null ? trunkOf(grid, o.ct) : [o.x, o.y], n = ++o.cn;
  switch (o.cp) {
    case 'go': {
      const [x, y] = o.via?.length ? o.via[0] : [tx - f * FOOT, ty], dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
      if (n > 700) { letGo(o); return 'ground'; }
      if (d <= v) { o.x = x; o.y = y; if (o.via?.length) o.via.shift(); else { o.face = f; stage(o, 'set'); } return null; }
      o.x += dx / d * v; o.y += dy / d * v;
      if (Math.abs(dx) > 0.02) o.face = dx > 0 ? 1 : -1;
      return null;
    }
    case 'set': o.face = f; if (n >= 9) stage(o, 'jump'); return null;
    case 'jump': {                                                       // el salto al tronco: rápido al salir, y se prende
      const k = Math.min(1, n / 4);
      o.x = o.x0 + (tx - f * GRIP - o.x0) * smooth(k); o.y = o.y0 + (ty - o.y0) * k; o.z = Math.min(JUMP_Z, o.cz) * Math.sin(k * Math.PI / 2);
      if (k >= 1) { burst(o.x + f * 0.1, o.y - o.z - 0.2, 'dust'); stage(o, 'up'); }
      return null;
    }
    case 'up':
      o.x = tx - f * GRIP; o.y = ty; o.z = Math.min(o.cz, o.z + PULL[(n - 1) % PULL.length]);
      if (o.z >= o.cz - 0.12) stage(o, 'on');
      return null;
    case 'on': {                                                         // pasa el pecho sobre la rama y sube las patas de atrás
      const k = Math.min(1, n / 10);
      o.x = o.x0 + (tx + f * (o.ct != null ? reachOf(grid, o.ct, PERCH) : PERCH) - o.x0) * smooth(k); o.y = ty; o.z = o.z0 + (o.cz - o.z0) * Math.sin(k * Math.PI / 2);
      if (k < 1) return null;
      o.cp = null; return 'up';
    }
    case 'off': {
      const k = Math.min(1, n / 12);
      o.face = f; o.x = o.x0 + (tx - f * GRIP - o.x0) * smooth(k); o.y = o.y0 + (ty - o.y0) * k; o.z = Math.max(0, o.z0 - 0.12 * smooth(k));
      if (k >= 1) stage(o, 'back');
      return null;
    }
    case 'back':
      o.face = f; o.x = tx - f * GRIP; o.z = Math.max(0, o.z - EASE[(n - 1) % EASE.length]);
      if (o.z <= LEAP_Z) stage(o, 'leap');
      return null;
    case 'leap': {                                                       // se da vuelta en el aire y cae lejos del tronco
      const T = 5 + Math.round(o.z0 * 2), k = Math.min(1, n / T);
      if (n === 1) { o.face = -f; o.lx = okFoot(grid, o.x0 - f * 0.75, o.y0 + 0.08) ? o.x0 - f * 0.75 : o.x0; }
      o.x = o.x0 + (o.lx - o.x0) * k; o.y = o.y0 + 0.08 * k; o.z = Math.max(0, o.z0 * (1 - k * k) + 0.1 * Math.sin(k * Math.PI));
      if (k >= 1) { o.z = 0; burst(o.x, o.y, 'dust'); stage(o, 'land'); }
      return null;
    }
    case 'land': if (n >= 6) { letGo(o); return 'ground'; } return null;
  }
  letGo(o); return 'ground';
}
