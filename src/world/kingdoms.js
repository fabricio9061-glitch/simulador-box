import { foundVillage } from './village.js';

// Reinos: la aldea del jugador y 2 aldeas vecinas que crecen solas, cada una con su color, su estandarte y su territorio.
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

// Territorio: cada aldea domina un radio que crece con sus viviendas; donde se pisan, gana la más cercana (relativo al radio).
export const territoryRadius = v => Math.min(48, 10 + (v.huts?.length ?? 0) * 2);   // crece con cada vivienda
export function territorySystem(grid, village, tick, force = false) {
  if (!force && tick % 600) return;
  const W = grid.w, n = W * grid.h;
  if (!grid.terr) grid.terr = new Int8Array(n);
  const terr = grid.terr, best = new Float32Array(n).fill(2);
  terr.fill(-1);
  for (const v of allVillages(village)) {
    if (!v.center) continue;
    const [cx, cy] = v.center, R = territoryRadius(v), r = Math.ceil(R);
    for (let y = Math.max(0, cy - r); y <= Math.min(grid.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) {
      const d = Math.hypot(x - cx, y - cy) / R, i = y * W + x;
      if (d <= 1 && d < best[i] && grid.terrainPassable(x, y)) { best[i] = d; terr[i] = v.id ?? 0; }
    }
  }
  grid.terrVersion = (grid.terrVersion ?? 0) + 1;
  grid.terrColors = [];
  for (const v of allVillages(village)) grid.terrColors[v.id ?? 0] = factionOf(v).color;
}
// Colores y estandartes: se guardan en la estructura del almacén para que el dibujo no dependa de la aldea.
export function paintFactions(w, village) {
  for (const v of allVillages(village)) {
    const st = v.storage != null && w.get(v.storage, 'Structure');
    if (st) { st.color = factionOf(v).color; st.faction = factionOf(v).name; }
  }
}
export const ownerAt = (grid, i) => grid.terr?.[i] ?? -1;
