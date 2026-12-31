// La sangre fría de los reptiles: camaleones, lagartijas, serpientes, tortugas de tierra, tortugas marinas y cocodrilos. Su calor (warm, de 0 a 1; en la criatura
// o, si es una serpiente, en su Brain) no lo hacen ellos: va de a poco hacia el del lugar donde están. Lo pidió el dueño: con frío andan más
// lento, cazan menos y buscan el sol, y si se quedan en la nieve pueden morir. Cómo es de verdad, y qué se tomó de ahí:
// · Cuanto más grande, más tarda en calentarse y en enfriarse: a un camaleón le alcanza un rato, a un cocodrilo le lleva medio día (KIND).
// · Con frío se camina y se nada mucho más lento, pero el ataque casi no cambia: la lengua del camaleón y el mordisco de una víbora salen
//   igual (Anderson y Deban 2010; Whitford y otros 2020). Por eso pace() no toca los golpes, solo el andar.
// · Con frío el cuerpo gasta menos: aguantan más sin comer (thrift).
// · El agua guarda el calor de noche: el cocodrilo la usa para no enfriarse (en la helada de Florida de 2010 se salvaron los que volvieron al agua).
// · A la tortuga marina el agua helada la deja dura: no puede nadar y flota a la deriva. Si llega a agua templada, se recupera (NOAA).
// Fuera de la nieve y del mar helado nadie baja de 0,2: una noche común los deja lentos, pero no mata. Debajo de NUMB se están helando (chill).
import { hourOf } from '../core/calendar.js?v=849';
import { TICKS_PER_DAY } from '../core/time.js';
import { isSnake } from '../data/snake-kinds.js?v=849';
import { B } from './biomes.js';
import { coldAt } from './frost.js';
import { icyAt } from './ice-sea.js';
import { shelterAt } from './animal-life.js';
import { die } from './critter-mind.js';

const STEP = 10;
export const COLD = 0.35, NUMB = 0.15;                                   // debajo de COLD busca el sol; debajo de NUMB se está helando
// rate: cuánto se acerca al calor del lugar en cada paso. freeze: cuántos ticks aguanta helado.
const KIND = {
  chameleon: { rate: 0.03, freeze: 700 }, lizard: { rate: 0.05, freeze: 500 }, snake: { rate: 0.02, freeze: 900 }, tortoise: { rate: 0.014, freeze: 1500 },
  turtle: { rate: 0.01, freeze: 1.5 * TICKS_PER_DAY }, caiman: { rate: 0.008, freeze: 1.2 * TICKS_PER_DAY },
  aracne: { rate: 0.006, freeze: 3 * TICKS_PER_DAY }, sobek: { rate: 0.004, freeze: 3 * TICKS_PER_DAY }, atomo: { rate: 0.004, freeze: 3 * TICKS_PER_DAY },                       // la lagartija mutada: tan grande que casi no pierde el calor
};
const NIGHT = { [B.jungle]: 0.5, [B.desert]: 0.45, [B.savanna]: 0.4, [B.beach]: 0.4 };   // el calor que le queda al suelo de noche

export const coldBlooded = id => isSnake(id) || id in KIND;
export const warmOf = o => o?.warm ?? 0.6;
export const isCold = o => warmOf(o) < COLD;
export const freezing = o => (o?.chill ?? 0) > 0;
// Cuánto anda, contra lo normal: tibio (0,6) es 1; helado, menos de la mitad.
export const pace = o => 0.35 + 0.65 * Math.min(1, warmOf(o) / 0.6);
// Cuánto gasta su cuerpo, contra lo normal.
export const thrift = o => Math.min(1, 0.4 + warmOf(o));
export const sunUp = (hour, wet) => !wet && hour >= 6.6 && hour < 18.5;

// Cuántas copas de árbol le hacen sombra a esa casilla (los árboles de más abajo tapan lo que hay detrás).
export const canopy = (grid, i) => { let n = 0; for (let b = 1; b <= 3; b++) for (let a = -1; a <= 1; a++) if (grid.tree[i + b * grid.w + a]) n += a ? 0.6 : 1; return n; };

// El calor de un lugar. how: 'water', 'den' (abajo de la tierra), 'sand' (enterrada con los ojos afuera), 'shade' o nada (a cielo abierto).
export function heatAt(grid, x, y, hour, wet, how = null) {
  const sun = sunUp(hour, wet), day = hour >= 6.6 && hour < 18.5, i = Math.floor(y) * grid.w + Math.floor(x);
  if (how === 'water') return grid.lakes?.[grid.lakeId?.[i]]?.sea ? (icyAt(grid, x, y) ? 0.1 : 0.7) : coldAt(grid, x, y) || grid.map.painted?.[i] === B.frost ? 0.1 : sun ? 0.65 : 0.5;
  if (coldAt(grid, x, y)) return how === 'den' ? 0.2 : sun ? 0.3 : 0.05;
  if (how === 'den') return 0.5;
  if (sun) return how === 'sand' ? 0.85 : how === 'shade' ? 0.7 : 1;
  if (day) return 0.42;                                                  // nublado y con lluvia: andan, pero despacio
  return Math.max(0.2, (NIGHT[grid.map.bio[i]] ?? 0.3) - (wet ? 0.1 : 0));
}
// Parado en el borde de la nieve: la casilla sin nieve más cercana, hasta r (el viaje largo a su bioma es de habitat.js). null si no está en la nieve.
export function offSnow(grid, x, y, r = 6) {
  if (!coldAt(grid, x, y)) return null;
  const X = Math.floor(x), Y = Math.floor(y); let best = null, bd = r + 1;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    const d = Math.hypot(a, b); if (d >= bd || !grid.passable(X + a, Y + b, false) || coldAt(grid, X + a, Y + b) || grid.lakeWet?.[(Y + b) * grid.w + X + a]) continue;
    bd = d; best = [X + a + 0.5, Y + b + 0.6];
  }
  return best;
}
// Un paso de su calor. Devuelve true si se heló.
function drift(o, kind, to, quick) {
  const K = KIND[kind], small = Math.min(2.5, 1 / Math.sqrt(Math.max(0.1, o.young ? Math.min(0.4, o.sz ?? 0.3) : 1)));
  o.warm = Math.round((warmOf(o) + (to - warmOf(o)) * Math.min(0.1, K.rate * small * (quick ? 2 : 1))) * 1e4) / 1e4;
  if (o.warm < NUMB) return (o.chill = (o.chill ?? 0) + STEP) > K.freeze;
  if (o.chill) o.chill = Math.max(0, o.chill - 2 * STEP) || null;
  return false;
}
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };

export function coldBloodSystem(w, grid, tick) {
  if (tick % STEP) return;
  const hour = hourOf(tick), wet = grid.weather === 'rain';
  for (const o of grid.critters ?? []) {
    if (!KIND[o.k] || o.gone || o.away || o.aloft || o.inMouth || o.s === 'carried' || (o.k === 'turtle' && o.young)) continue;
    const i = Math.floor(o.y) * grid.w + Math.floor(o.x);
    const how = grid.lakeWet?.[i] ? 'water' : o.k === 'chameleon' ? (o.at >= 0 && canopy(grid, o.at) > 1 ? 'shade' : null) : o.k === 'lizard' ? (o.s === 'den' ? (coldAt(grid, o.x, o.y) ? 'den' : 'shade') : o.z > 0.3 ? null : shelterAt(grid, Math.floor(o.x), Math.floor(o.y)) >= 0.6 && o.s !== 'bask' ? 'shade' : null) : shelterAt(grid, Math.floor(o.x), Math.floor(o.y)) >= 0.6 ? 'shade' : null;
    if (drift(o, o.k, heatAt(grid, o.x, o.y, hour, wet, how), o.s === 'bask')) { die(o, 'frío'); count(grid, `helado_${o.k}`); }
  }
  for (const e of w.query('Brain', 'Species', 'Position', 'Health')) {
    const id = w.get(e, 'Species').id; if (!isSnake(id) && !(id in KIND) || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), h = w.get(e, 'Health');
    const how = w.get(e, 'Mover')?.swim ? 'water' : b.inDen ? 'den' : b.buried ? 'sand' : b.perched != null || shelterAt(grid, Math.floor(p.x), Math.floor(p.y)) >= 0.6 ? 'shade' : null;
    if (drift(b, id in KIND ? id : 'snake', heatAt(grid, p.x, p.y, hour, wet, how), b.job?.type === 'Bask' && b.job.down || b.job?.type === 'AtomSun' || b.job?.type === 'SobekSun' && b.job.lie) && h.hp > 0) { h.hp = 0; h.cause = 'frío'; count(grid, `helado_${isSnake(id) ? 'snake' : id}`); }
  }
}

// ---- en palabras ----
export const heatWord = (v, ga) => v < NUMB ? ga('Helado', 'Helada') : v < COLD ? 'Con frío' : v < 0.75 ? ga('Tibio', 'Tibia') : 'Bien caliente';
export const HEAT_MEANS = 'el calor de su cuerpo. Es de sangre fría: se lo da el sol y se le va de noche, con lluvia o en la nieve. Con frío anda lento y caza menos; si se hiela, se muere.';
export const heatTile = (o, ga) => ['warm', 'Calor', warmOf(o), isCold(o) ? '#7ab0ff' : '#f2a65a', v => heatWord(v, ga), `${Math.round(4 + 36 * warmOf(o))}°`];   // en grados, como los demás
export const heatTag = o => freezing(o) ? 'Se está helando: puede morir' : isCold(o) ? 'Con frío: anda lento' : '';
export const heatSay = o => freezing(o) ? 'No siento el cuerpo. Tengo que salir de este frío o no la cuento.' : 'Con este frío no me responde el cuerpo. Necesito sol.';
