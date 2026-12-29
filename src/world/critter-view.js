// Las criaturas chicas (patos, ranas, búhos, peces del lago, monos...) viven en el mundo, como los animales grandes:
// cada una es una entidad con sus componentes Critter y Wild desde el momento en que nace o llega. grid.critters ya no es
// una lista aparte: es una vista del mundo, en el orden en que fueron naciendo. Lo que se agrega con push (una cría,
// una bandada que llega) entra al mundo en ese momento; lo que muere o se va, sale del mundo.
let W = null, view = null, store = null;

// Cada criatura que entra: su número de entidad (el que traía de la partida guardada, si está libre) y su cuerpo.
function enter(c) {
  if (c.e == null || c.e >= W.nextId || [...W.stores.values()].some(m => m.has(c.e))) c.e = W.create();
  W.add(c.e, 'Critter', c); W.add(c.e, 'Wild', c);                    // Wild: de las criaturas chicas (los insectos no)
  store = W.stores.get('Wild');
}
function makeView() {
  const v = store ? [...store.values()] : [];
  v.push = (...cs) => { for (const c of cs) enter(c); return Array.prototype.push.apply(v, cs); };
  return v;
}
function get() { return view ??= makeView(); }
function set(list) {                                                   // cargar una partida: el mundo vuelve a tener estas
  if (store) for (const id of [...store.keys()]) W.destroy(id);
  view = null; store = W.stores.get('Wild');
  for (const c of list ?? []) enter(c);
}
// Ata la grilla al mundo (al empezar, al cargar o al crear un mundo nuevo). Si la grilla ya tenía criaturas sueltas
// (de una partida vieja recién cargada), entran al mundo.
export function bindCritters(grid, w) {
  if (grid._cw === w && W === w) return;
  const loose = grid._tied ? get() : grid._loose;                        // las del mundo anterior pasan al nuevo
  W = w; store = w.stores.get('Wild'); view = null;
  grid._cw = w; grid._tied = true; grid._loose = undefined;           // (_cw no alcanza: al abrir una partida main.js lo pone antes de atarla)
  if (Array.isArray(loose)) set(loose);
}
// Lo que contesta grid.critters (world/grid.js): sueltas hasta que se ata, y después la vista del mundo.
export const crittersOf = grid => (grid._tied ? get() : grid._loose);
export const putCritters = (grid, list) => { if (grid._tied) set(list); else grid._loose = list; };
// Las que se murieron o se fueron (volaron al sur, volvieron a la cueva) salen del mundo.
export function sweepCritters(release) {
  if (!view?.some(c => c.gone)) return;
  for (const c of view) if (c.gone) { release(c); if (store?.get(c.e) === c) W.destroy(c.e); }
  view = null;
}
