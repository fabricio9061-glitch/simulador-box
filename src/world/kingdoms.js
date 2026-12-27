import { TICKS_PER_DAY } from '../core/time.js';
import { foundVillage } from './village.js';
import { claimLand, buildingsOf } from './townplan.js';

// Las aldeas: la primera del jugador y las demás, cada una con su nombre, su estandarte y su territorio. De qué reino es cada una: realm.js.
// Cada aldeano pertenece a una aldea (Home.village). Los sistemas de aldea ven solo a su gente (scoped),
// y los trabajos se filtran por aldea: cada una construye sus planos y cultiva los campos de su territorio.
export const FACTIONS = [
  { name: 'Valdoro', color: '#c4473d' },
  { name: 'Pinoalto', color: '#3d7bd9' },
  { name: 'Rocanegra', color: '#8a4fd0' },
];
export const vidOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
export const allVillages = v => (v ? [v, ...(v.rivals ?? [])] : []);
export const villageById = (v, id) => allVillages(v).find(x => (x.id ?? 0) === id) ?? v;
export const factionOf = v => v?.faction ?? FACTIONS[v?.id ?? 0] ?? FACTIONS[0];

// Una vista del mundo en la que query() solo devuelve a la gente de una aldea (los animales y edificios pasan igual).
const views = new WeakMap();
export function scoped(w, vid) {
  let byId = views.get(w);
  if (!byId) views.set(w, byId = new Map());
  let s = byId.get(vid);
  if (!s) {
    s = Object.create(w);
    s.create = () => w.create();
    s.real = w;
    s.query = function* (...names) {
      const H = w.stores.get('Home');
      for (const e of w.query(...names)) { const h = H?.get(e); if (!h || (h.village ?? 0) === vid) yield e; }
    };
    byId.set(vid, s);
  }
  return s;
}

// Funda las aldeas vecinas lejos de la del jugador (y entre ellas).
export function foundRivals(w, grid, rng, village, count = 2) {
  village.id = 0; village.rivals = [];
  const centers = [village.center];
  for (let k = 1; k <= count; k++) {
    const v = foundVillage(w, grid, rng, false, { id: k, avoid: centers, minDist: 38 });
    if (!v) continue;
    centers.push(v.center); village.rivals.push(v);
  }
  return village.rivals;
}

// Territorio: lo que se camina desde el centro, más cuantas más viviendas; se detiene en ríos y montañas (claimLand, townplan.js).
export const territoryRadius = v => Math.min(48, 12 + (v.huts?.length ?? 0) * 1.6);   // crece con cada vivienda
const standing = (grid, v) => {                                        // lo que ya está en pie: cuando se termina una obra o un tramo de muralla, la frontera se rehace
  const ring = v.wallTiles ?? [], up = ring.reduce((n, i) => n + (grid.built[i] ? 1 : 0), 0);
  return `${(grid.pens ?? []).map(p => p.gate)}/${buildingsOf(grid, v).filter(b => b[3] != null).map(b => b[0] + '.' + b[1])}/${ring.length ? Math.floor(up / ring.length * 10) : 0}`;
};
// Un número que cambia si se levanta, se cae o se corre de lugar una construcción.
const placed = grid => { let k = 0; for (const e of grid._cw.query('Structure', 'Position')) { const p = grid._cw.get(e, 'Position'); k = (k + 7919 * (Math.floor(p.y) * grid.w + Math.floor(p.x) + 1)) % 1e9; } return k; };
export function territorySystem(grid, village, tick, force = false, redo = false) {      // redo: aunque la clave sea la misma (una casa nueva del otro lado, encroach.js)
  let up = grid.terrUp ?? 0;
  if (tick % 10 === 0 && grid._cw) up = placed(grid);
  if (!force && tick % 600 && grid.terrPens === grid.pens && up === (grid.terrUp ?? up)) return;      // apenas se cierra (o se rompe) un corral o se termina un edificio, sin esperar (ranch.js arma otra lista)
  grid.terrPens = grid.pens; grid.terrUp = up;
  const towns = allVillages(village), key = towns.map(v => `${v.id ?? 0}:${v.center}:${territoryRadius(v)}:${v.wallMask?.length ?? 0}:${standing(grid, v)}:${v.realm ?? ''}:${factionOf(v).color}`).join('|') + `|${grid.map.version ?? 0}|${Math.floor(tick / TICKS_PER_DAY)}`;
  if (grid.terr && grid.terrKey === key && !redo) return;                      // no cambió nada: la cuenta es larga
  grid.terrKey = key;
  const terr = claimLand(grid, towns, territoryRadius), old = grid.terr;
  grid.terr = terr;
  if (old) for (const i of grid.farmList) {                             // campos sembrados que cambian de reino: el que los pierde se ofende (claims.js)
    const a = old[i], b = terr[i], R = grid.terrRealm ?? [];
    if (a >= 0 && b >= 0 && a !== b && grid.farm[i] >= 3 && grid.maker?.[i] !== b + 1 && (R[a] ?? a) !== (R[b] ?? b)) { const k = `${a}>${b}`, L = (grid.fieldsLost ??= {}); L[k] = (L[k] ?? 0) + 1; }
  }
  if (old) for (const [i, b] of grid.madeAt ?? []) {                    // algo que hicieron en suelo ajeno: esa tierra cambió de manos
    const a = old[i], R = grid.terrRealm ?? [];
    if (a >= 0 && a !== b && terr[i] === b && (R[a] ?? a) !== (R[b] ?? b)) { const k = `${a}>${b}`, L = (grid.landLost ??= {}); L[k] = (L[k] ?? 0) + 1; }
  }
  if (!old || terr.some((o, i) => o !== old[i])) grid.terrVersion = (grid.terrVersion ?? 0) + 1;
  grid.terrColors = []; grid.terrRealm = [];                            // terrRealm: de qué reino es cada pueblo
  for (const v of allVillages(village)) { grid.terrColors[v.id ?? 0] = factionOf(v).color; grid.terrRealm[v.id ?? 0] = v.realm ?? v.id ?? 0; }
}
// Colores y estandartes: se guardan en la estructura del almacén para que el dibujo no dependa de la aldea.
export function paintFactions(w, village) {
  for (const v of allVillages(village)) {
    const st = v.storage != null && w.get(v.storage, 'Structure');
    if (st) { st.color = factionOf(v).color; st.faction = factionOf(v).name; }
  }
}
export const ownerAt = (grid, i) => grid.terr?.[i] ?? -1;
