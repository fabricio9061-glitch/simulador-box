// De dónde sale el dibujo de lo que construye cada raza, para romperlo (ruins.js): sus puntos con el material puesto, recortados a lo que ocupan,
// y en qué punto pisa. Una raza nueva suma acá su línea y ya tiene sus ruinas; si además se quema, no hay que dibujar nada más.
import { Art, bare } from './build-kit.js?v=791';
import { isCivic } from '../data/race-town.js?v=791';
import { dwarfArt } from './dwarf-camp.js?v=791';
import { orcArt } from './orc-camp.js?v=791';
import { elfArt } from './elf-grove.js?v=791';
import { alienArt } from './alien-camp.js?v=791';
import { neanderArt } from './neander-camp.js?v=791';
import { townArt } from './race-town.js?v=791';

const is = (L, ...of) => of.includes(L.of);
const deep = L => L.deep || is(L, 'deep1', 'city');
export const flatLook = L => L.kind === 'ring' || L.kind === 'glade' || is(L, 'ring', 'glade') || !!deep(L);   // al ras del suelo o cavado: no tiene paredes que se caigan
// Con qué se dibuja, el punto donde pisa y cuánto más abajo del medio de la casilla va: lo mismo que en cada draw*.
function home(L) {
  if (isCivic(L)) return [townArt, 63, 140, 0.35];
  if (L.folk === 'neander') return [neanderArt, 59, 66, 0.35];
  if (L.folk === 'orc') return L.horde || is(L, 'horde1', 'horde') ? [orcArt, 135, 168, 0.35] : [orcArt, 87, 88, flatLook(L) ? 0 : 0.35];
  if (L.folk === 'elf') return L.grove || is(L, 'grove1', 'sacred') ? [elfArt, 131, 192, 0.35] : [elfArt, 87, 136, flatLook(L) ? 0 : 0.35];
  if (L.folk === 'dwarf') return deep(L) ? [dwarfArt, 117, 146, 0.45] : [dwarfArt, 55, 66, 0.35];
  return L.spire || is(L, 'spire1', 'skycity') ? [alienArt, 131, 192, 0.35] : [alienArt, 49, 66, 0.35];
}
const PAD = 5;
// { a, ax, ay, dy }: los puntos recortados (con un poco de aire para los yuyos y los cascotes) y dónde pisa, ya en ese recorte.
export function raceShape(L) {
  const [art, cx, cy, dy] = home(L), a = bare(() => art(L)); let x0 = a.w, x1 = 0, y0 = a.h, y1 = 0;
  for (let i = 0; i < a.r.length; i++) if (a.r[i]) { const x = i % a.w, y = (i / a.w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = x1 - x0 + 1 + PAD * 2, h = y1 - y0 + 1 + PAD * 2, b = new Art(w, h);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * a.w + x, j = (y - y0 + PAD) * w + x - x0 + PAD; b.r[j] = a.r[i]; b.t[j] = a.t[i]; b.top[j] = a.top[i]; }
  return { a: b, ax: cx - x0 + PAD, ay: cy - y0 + PAD, dy };
}
