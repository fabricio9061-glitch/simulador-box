// La cesta de ramas finas: sin ella un aldeano carga lo que le entra en las manos y en la bolsa (HANDS); con ella, el doble.
// · La idea sale de cada uno: al que vuelve seguido sin poder cargar más (brain.full) le dan ganas de tener una, y recién ahí se teje.
// · Se teje en el almacén, con madera. Se gasta con los viajes en que hizo falta de verdad y al final se desfonda.
// · Basket { uses }. Lo que cambia es Inventory.cap, así todas las tareas lo respetan sin saber de cestas.
import { countOf, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { tally } from './brawl.js?v=353';

export const HANDS = 8, BASKET = 16, BASKET_USES = 30, FED_UP = 2;       // FED_UP: cuántas veces tiene que quedarse corto
export const needsBasket = (w, e) => !w.has(e, 'Basket') && (w.get(e, 'Brain')?.full ?? 0) >= FED_UP;

export function wear(w, e) {                                             // se la cuelga
  const inv = w.get(e, 'Inventory'), b = w.get(e, 'Brain'); if (!inv) return;
  w.add(e, 'Basket', { uses: BASKET_USES }); inv.cap = BASKET; if (b) delete b.full;
}
// Ya descargó (n: cuánto traía). Con más de lo que entra en las manos, la cesta trabajó; si se rompe, vuelve a cargar poco.
export function unloaded(w, e, n, store, grid) {
  const k = w.get(e, 'Basket'), b = w.get(e, 'Brain');
  if (!k && n >= HANDS && lifeStage(w, e) !== 'young') b.full = Math.min(9, (b.full ?? 0) + 1);   // vino hasta el tope: se quedó corto
  if (k && n > HANDS && --k.uses <= 0) { w.remove(e, 'Basket'); w.get(e, 'Inventory').cap = HANDS; b.full = FED_UP; tally(grid, 'cestasRotas'); }
  grabBasket(w, e, store, grid);
}
// Agarra una de las que hay guardadas (también cuando pasa por el almacén a comer).
export function grabBasket(w, e, store, grid) {
  if (needsBasket(w, e) && take(store, 'basket', 1)) { wear(w, e); tally(grid, 'cestas'); }
}
// El que la tejió se la queda si también la quería.
export function keepBasket(w, e, item, grid) {
  if (item !== 'basket' || !needsBasket(w, e)) return false;
  wear(w, e); tally(grid, 'cestas'); return true;
}
// ¿Hay que tejer? Una por cada uno del pueblo que la necesita, contando las guardadas, las que traen y las que se están tejiendo.
export function wantsBasket(w, village, store) {
  if (countOf(store, 'wood') < 5) return false;                           // con poca leña, primero el campamento
  if (countOf(store, 'basket') >= 2) return false;                        // ya hay esperando a que las agarren
  let need = 0, have = countOf(store, 'basket');
  for (const e of w.query('Person', 'Home')) {
    if ((w.get(e, 'Home').village ?? 0) !== (village.id ?? 0)) continue;
    if (needsBasket(w, e)) need++;
    have += countOf(w.get(e, 'Inventory'), 'basket');
    const j = w.get(e, 'Brain')?.job; if (j?.type === 'Craft' && j.recipe === 'basket') have++;
  }
  return need > have;
}
export function basketText(w, e) {
  const k = w.get(e, 'Basket');
  return k ? `Lleva una cesta: carga hasta ${BASKET} cosas en vez de ${HANDS}${k.uses < 8 ? ', pero ya está por romperse' : ''}` : '';
}
export function basketThought(w, e) {
  const j = w.get(e, 'Brain').job;
  if (j?.type === 'Craft' && j.recipe === 'basket') return needsBasket(w, e) ? 'Una vara por arriba, otra por abajo... con esto voy a traer el doble.' : 'Una vara por arriba, otra por abajo... a alguien le va a venir bien.';
  return j?.type === 'Haul' && needsBasket(w, e) ? 'No me entra nada más. Con una cesta haría la mitad de los viajes.' : null;
}
