// Dónde está de verdad cada fuego de un pueblo: el fogón de la plaza, la fogata del campamento y la del castillo, el hogar de los neandertales y el asador y el
// ahumadero de los orcos. Es la ronda de piedras tal como se dibuja; world/solid.js toma de acá su huella. Si se corre el dibujo de uno, se corre acá.
// Nadie queda echado encima: ni gente, ni animales, ni un cuerpo (1 ene). El que se echa pregunta con overFire; al que ya quedó lo saca world/off-fire.js o
// ai/dry-bed.js. La pira de un entierro no está en la lista: ahí el cuerpo va a propósito.
import { fireAside, fireSpot } from './camp-fire.js';

const AT = {                                                              // [corrido en x, en y, medio ancho, medio alto], en casillas
  plaza: [0, 0, 0.85, 0.42], camp: [-1.25, 0.52, 0.7, 0.36], hall: [0, -0.28, 0.66, 0.32], hearth: [0, 0.57, 0.78, 0.36], pit: [0, 0.6, 0.78, 0.34], smoker: [0, 0.66, 0.75, 0.22],
};
// El fuego de un edificio, o null. p: su Position.
export function ringOf(grid, st, p) {
  if (st.loose || st.cave != null || st.kind === 'work' || st.kind === 'ruin') return null;
  const k = st.folk === 'neander' ? (st.hearth ? 'hearth' : null) : st.folk === 'orc' ? (st.kind === 'pit' || st.kind === 'smoker' ? st.kind : null) : st.folk || st.alien ? null : st.kind === 'plaza' ? 'plaza' : st.kind === 'camp' ? (fireAside(st) ? 'hall' : 'camp') : null;
  if (!k) return null;
  const [dx, dy, rx, ry] = AT[k], [x, y] = k === 'hall' ? fireSpot(grid, p, st) : [p.x, p.y];
  if (k === 'hall') st.fireAt = [x, y];
  return { k, x: x + dx, y: y + dy, rx, ry };
}
// Todos, y cuáles pueden tocar a quien esté en cada casilla. Se rearma cuando cambia una construcción, y cada tanto por las dudas.
const REACH = 3, FRESH = 10;                                              // casillas alrededor (un elefante echado llega de lejos) y pasos que vale la lista
export function fireRings(grid, w) {
  const now = grid.tickNow ?? 0, n = grid.buildVersion ?? 0, C = grid._rings;
  if (C && C.w === w && C.n === n && now >= C.at && now - C.at < FRESH) return C;
  const list = [], near = new Map();
  for (const e of w.query('Structure', 'Position')) { const r = ringOf(grid, w.get(e, 'Structure'), w.get(e, 'Position')); if (r) list.push(r); }
  for (const r of list) for (let y = Math.floor(r.y) - REACH; y <= Math.floor(r.y) + REACH; y++) for (let x = Math.floor(r.x) - REACH; x <= Math.floor(r.x) + REACH; x++) { const i = y * grid.w + x, l = near.get(i); if (l) l.push(r); else near.set(i, [r]); }
  Object.defineProperty(grid, '_rings', { value: { w, n, at: now, list, near }, writable: true, configurable: true, enumerable: false });
  return grid._rings;
}
// Un cuerpo echado, con los pies en (x, y) y medio largo half, ocupa desde ahí hacia arriba lo que tiene de alto.
const tall = half => 0.3 + half * 0.5, FLAME = 0.9, WIDE = 0.45;          // hasta dónde suben las llamas y su medio ancho: echado justo detrás, parece metido adentro
function onRing(r, x, y, half) {
  const gx = Math.max(0, Math.abs(x - r.x) - half), h = tall(half), top = y - h, gy = Math.max(0, top - r.y, r.y - y);
  return (gx / r.rx) ** 2 + (gy / r.ry) ** 2 < 1 || (gx < WIDE && y > r.y - FLAME && top < r.y);
}
export function overFire(grid, w, x, y, half) {
  const L = fireRings(grid, w).near.get(Math.floor(y) * grid.w + Math.floor(x));
  if (L) for (const r of L) if (onRing(r, x, y, half)) return r;
  return null;
}
// Los lugares libres más cercanos a los costados, adelante y atrás de ese fuego, del más cerca al más lejos: [x, y] de los pies.
export function besideFire(r, x, y, half) {
  const g = 0.06, side = r.rx + half + g;
  return [[r.x - side, y], [r.x + side, y], [x, r.y + r.ry + tall(half) + g], [x, r.y - FLAME - g]].sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
}
