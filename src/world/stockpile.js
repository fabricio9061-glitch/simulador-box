import { FARM } from './farm.js';
import { onCave, onRock } from './ground.js';

// Zonas de acopio: el jugador las marca y los aldeanos dejan ahí lo que juntan en vez de caminar hasta el almacén.
// Lo que se deja cuenta como parte del almacén de la aldea (un solo inventario); la pila solo muestra lo guardado.
export function canPile(grid, x, y) {
  if (!grid.inside(x, y) || !grid.terrainPassable(x, y) || onCave(grid, x, y) || onRock(grid, x, y)) return false;
  const i = y * grid.w + x;
  return !grid.blocked[i] && !grid.ore?.[i] && !grid.built[i] && !grid.plan[i] && grid.farm[i] === FARM.NONE;
}

export function makePile(w, grid, village, x, y) {
  const e = w.create();
  w.add(e, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'pile', name: 'Zona de acopio', owners: [], beds: 0 });
  grid.blocked[y * grid.w + x] = 1; grid.buildVersion++;
  (village.piles ??= []).push(e);
  return e;
}

export function removePileAt(w, grid, village, x, y) {
  const list = village?.piles ?? [];
  for (const e of list) {
    const p = w.get(e, 'Position');
    if (!p || Math.floor(p.x) !== x || Math.floor(p.y) !== y) continue;
    w.destroy(e); grid.blocked[y * grid.w + x] = 0; grid.buildVersion++;
    village.piles = list.filter(o => o !== e);
    return true;
  }
  return false;
}

// Dónde dejar la carga: el almacén o la zona de acopio más cercana a (x, y).
export function dropPoint(w, village, storage, x, y) {
  let best = storage, bd = Infinity;
  for (const e of [storage, ...(village?.piles ?? [])]) {
    const p = e != null && w.get(e, 'Position');
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
