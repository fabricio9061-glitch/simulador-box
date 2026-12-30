// Rendido: cualquier bicho (y criatura chica) que se queda sin energía deja de hacer lo suyo y se posa en el suelo a
// descansar hasta recuperarse. Mientras tanto está quieto y a la vista: la gallina, el pato o la rana que pasa cerca lo
// puede atrapar (insects.js: reactions y bugToPeck).
import { gnat } from './being.js';
const DOWN = { mosquito: 'rest', fly: 'rest', dragonfly: 'rest', butterfly: 'sit', hopper: 'sit', cricket: 'sit', beetle: 'rest' };   // cómo se ve posado cada uno
const TIRED_AT = 0.05, RESTED_AT = 0.45;
const land = (grid, x, y) => grid.inside(Math.floor(x), Math.floor(y)) && !grid.lakeWet?.[Math.floor(y) * grid.w + Math.floor(x)] && (grid.terrainPassable?.(Math.floor(x), Math.floor(y)) ?? true);
// Devuelve true si está rendido (y ya se ocupó de él): el paso normal de su especie no corre.
export function tiredRest(o, grid) {
  if (o.ve == null || o.gone) return false;
  if (!o.tired) { if (o.ve >= TIRED_AT || o.s === 'in' || o.s === 'hib') return false; o.tired = true; o.tx = o.ty = undefined; }
  else if (o.ve >= RESTED_AT) { o.tired = false; return false; }
  if (DOWN[o.k]) o.s = gnat(o) && !land(grid, o.x, o.y) ? 'buzz' : DOWN[o.k];
  if (!land(grid, o.x, o.y)) {                                           // sobre el agua no se puede posar: aletea como puede hasta la orilla
    if (o.lx == null || !land(grid, o.lx, o.ly)) {
      o.lx = null;
      for (let r = 1; r <= 4 && o.lx == null; r++) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r; if (land(grid, x, y)) { o.lx = x; o.ly = y; break; } }
    }
    if (o.lx != null) { const dx = o.lx - o.x, dy = o.ly - o.y, d = Math.hypot(dx, dy) || 1; o.x += dx / d * Math.min(d, 0.03); o.y += dy / d * Math.min(d, 0.03); }
    if (gnat(o)) o.z = Math.max(0, (o.z ?? 0) - 0.006);              // y cada vez más bajo: si no llega, cae al agua (fly-water.js)
    return true;
  }
  o.lx = null;
  if (o.z != null && o.z > 0.02) o.z = Math.max(0.02, o.z - 0.03);       // baja despacio hasta el suelo
  return true;
}
