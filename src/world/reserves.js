// Las reservas de grasa de las criaturas chicas (o.fat, de 0 a 1). Los animales grandes llevan la suya en Needs.fat (animal-life.js) y la ballena, en whales.js.
// · Engorda el que come de más: lo que no le entra en la panza y, con la panza llena, un poco de lo que tiene adentro.
// · Con hambre pone la mitad del gasto de su grasa, así que igual sale a buscar comida; con la panza vacía vive solo de ella. Cuando se le termina, se debilita.
// · El frío le quema grasa antes que comida (body-heat.js) y la madre da la leche de ahí (milk).
// STORE: cuántas panzas entran en las reservas llenas. Quién está sale de la vida real; los números son nuestros.
//   Oso polar: meses sin comer, y la leche sale de su grasa (pubs.usgs.gov/publication/70255630). Tiburón: el aceite del hígado (ncbi.nlm.nih.gov/pmc/articles/PMC3730586).
//   Aves: la grasa es lo que gastan primero al ayunar (doi.org/10.1007/978-3-642-29056-5_11). Reptiles y anfibios, en la cola o en cuerpos grasos; el topo de nariz estrellada, en la cola.
// Afuera a propósito: la nutria marina no tiene capa de grasa y vive de comer todo el día (snexplores.org, «How sea otters stay warm without blubber»);
// la ardilla roja vive de lo que entierra; el perezoso, el oso hormiguero, el mono, el loro y el tucán, que comen fruta de a poco todo el día, andan siempre flacos; los bichos, cangrejos, pulpos y corales no juntan grasa así.
// Una especie nueva que engorde va acá y nada más: el cuadrito de la ficha sale solo.
const STORE = { polar: 0.6, seal: 0.45, leopard: 0.45, penguin: 0.5, orca: 0.3, shark: 0.5, turtle: 0.5, caiman: 0.5, tortoise: 0.5, frog: 0.4, axolotl: 0.3, lizard: 0.35, chameleon: 0.25,
  hedgehog: 0.8, mole: 0.3, bat: 0.5, duck: 0.6, eagle: 0.3, vulture: 0.35, owl: 0.3, heron: 0.25, swallow: 0.2, jaguar: 0.25, pfish: 0.35, dragon: 0.5 };
const LOW = 0.45, FULL = 0.85, EMPTY = 0.12, GAIN = 0.0022, WEIGH = 0.0003, KEEP = 0.85, SPARE = 0.35;   // desde qué hambre la usa; desde cuándo guarda; con cuánta panza queda; cuánto guarda por paso; lo que queda de lo que guarda la panza llena, y de un atracón (lo demás no lo aprovecha); cuánto cuesta cargarla
export const stores = k => STORE[k] > 0;
export const hasFatTile = o => stores(o.k) || o.k === 'whale';
const laying = o => o.k === 'turtle' && o.sex === 'F' && !o.young;        // la tortuga marina junta la suya para los huevos (ai/shore-mind.js)
export function fatOf(o) {                                                // la primera vez, la que traía: cada uno la suya
  if (o.fat == null && stores(o.k) && !laying(o)) o.fat = o.young ? 0.25 : 0.35 + ((o.ph ?? 0.5) * 7 % 1) * 0.35;
  return o.fat ?? 0.5;
}
// Paga un gasto (en panzas) con su grasa. Devuelve lo que no alcanzó a pagar.
export function burnFat(o, amt) {
  const S = STORE[o.k]; if (!S || !(amt > 0)) return amt;
  const use = Math.min(amt, fatOf(o) * S);
  if (use > 0 && o.fat != null) o.fat = Math.max(0, o.fat - use / S);
  return o.fat == null ? amt : amt - use;
}
// Lo que comió de más (en panzas) queda como grasa.
export function saveFat(o, extra) { if (extra > 0 && stores(o.k) && !laying(o)) { const f = fatOf(o); o.fat = Math.min(1, f + extra * SPARE * 2 * (1 - f) / STORE[o.k]); } }
// Un paso de vitals.js: con cuánta panza queda después de gastar «burn».
export function live(o, burn) {
  const f = o.vf, S = STORE[o.k];
  if (!S) return f - burn;
  const fat = fatOf(o);
  if (!laying(o) && fat > 0.3) o.fat = fat - WEIGH * fat;                  // el cuerpo gordo gasta más: nadie engorda sin fin
  if (f > FULL && !laying(o)) { const add = GAIN * (1 - fat); o.fat += add; return f - burn - add * S / KEEP; }
  if (f < EMPTY) return f - burnFat(o, burn);
  return f < LOW && !laying(o) ? f - burn * 0.5 - burnFat(o, burn * 0.5) : f - burn;
}
// La leche: sale de la grasa de la madre, y de su panza cuando ya no tiene. canMilk: si todavía tiene de dónde (floor: con cuánta panza deja de dar la que está flaca).
export const canMilk = (m, floor) => (m.vf ?? 1) > floor || stores(m.k) && fatOf(m) > 0.08;
export function milk(m, cost) { const left = (m.fat ?? 0) > 0.05 || m.fat == null ? burnFat(m, cost) : cost; if (left > 0) m.vf = Math.max(0, (m.vf ?? 1) - left); }
// Cuánta carne y grasa deja un animal grande según lo que tenía guardado (v939): flaco, tres cuartos; normal, lo de siempre; bien gordo, casi la mitad más. Sirve también con el cuerpo: las reservas quedan en su alma (world/soul.js).
export const plumpOf = (w, e) => { const n = w.get(e, 'Needs') ?? w.get(e, 'Carcass')?.soul?.has?.Needs; return n ? 0.72 + 0.7 * Math.max(0, Math.min(1, n.fat ?? 0.4)) : 1; };
// Lo mismo en los animales grandes (n: sus Needs; las reservas llenas valen 0,8 de panza, como en animal-life.js). floor: con cuánta panza queda como poco.
export function giveMilk(n, cost, floor = 0) {
  if ((n.fat ?? 0) > 0.05) n.fat = Math.max(0, n.fat - cost / 0.8); else n.hunger = Math.max(Math.min(n.hunger, floor), n.hunger - cost);
}
