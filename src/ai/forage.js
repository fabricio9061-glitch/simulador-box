// Lo que cada animal grande come de las plantas, además del pasto: bayas de las matas, fruta caída, fruta que todavía cuelga y hojas.
// Una sola tabla para todos. Lo que comen de verdad:
// · Elefante: ramas, hojas, corteza y todos los frutos que alcanza con la trompa, hasta los de cáscara dura (ielc.libguides.com/sdzg).
// · Ciervo y jabalí: son los que más fruta caída se llevan; el conejo le come la pulpa (PMC10914747).
// · Zorro: a fines del verano y en otoño casi siempre lleva fruta en la panza (PMC3024974).
// · Oso: bayas, frutas y nueces; se para en dos patas y baja las ramas. · Lobo: en verano, bayas; a los lobitos también se las llevan (wildlife.org).
// · Cabra: hojas y arbustos antes que pasto (Merck). · Vaca: pasto y, cuando escasea, hasta un tercio de hojas y arbustos (az1273).
// · Alce: ramitas (ai/moose.js) y bayas. · Suricata: bichos; la fruta, por el agua que tiene y cuando falta lo demás.
// · Hongos: el ciervo, el alce, el jabalí, el cerdo, el oso y los ratones (OSU Extension, «Who ate my mushroom?»); el conejo, a veces, y el gorila
//   (PMC9402283, ukfungusday.co.uk). La tortuga de tierra (Kinixys, J. Trop. Ecology) y el mono comen por su lado: world/tortoises.js y world/monkeys.js.
//   La vaca, la oveja y la cabra no: la vaca los evita si tiene otra cosa (ucanr.edu). Salen del suelo, así que los alcanza cualquiera que los coma.
// Nada sale de la nada: cada bocado se descuenta de la mata o del árbol, los mismos de los monos y los aldeanos (world/harvest.js).
import { plantOf, isFungus } from '../world/harvest.js';
import { FOODWEB } from '../data/foodweb.js';
import { GOOD_NAMES } from '../data/harvest.js';
import { dislike } from '../world/habitat.js';
import { SPECIES } from '../data/species.js';
import { dangerAt, bestMemory, forget } from './mind.js';
import { tileOf } from './senses.js';

const SOFT = ['apple', 'cherry', 'orange', 'banana', 'date', 'pitaya'], CACTUS = ['tuna', 'biznaga'], FUNGI = ['shroom'];
const set = (...a) => new Set(a.flat());
const LOW = ['apple', 'cherry', 'orange'];                               // frutales de ramas bajas; la palmera, el bananero y el cactus gigante quedan muy arriba
// bush: come bayas de la mata · fall: la fruta del suelo · high: la que cuelga, si llega (left: qué parte deja, porque está más arriba) ·
// give: cuánto lo llena cada fruta (al grande, poco) · take: cuánto muerde · leaf: ramonea árboles y matas · extra: cuánto las prefiere ·
// fungi: cuántos pasos de más camina por unos hongos antes que por una fruta (al ciervo le dan lo que al pasto le falta, sobre todo cuando está seco)
export const PLANT_FOOD = {
  bigfoot: { bush: true, fall: set(SOFT, 'walnut'), high: set(LOW), left: 0.2, give: 0.05, extra: 0.1 },
  gorilla: { bush: true, fall: set(SOFT, 'coconut', FUNGI), high: set(LOW), left: 0.3, give: 0.05, extra: 0.12 },
  elephant: { bush: true, fall: set(SOFT, CACTUS, 'walnut', 'coconut', 'baobab'), high: set(SOFT, CACTUS, 'walnut', 'coconut', 'baobab'), left: 0, give: 0.04, extra: 0.1 },
  moose: { fungi: 3, bush: true, fall: set(LOW, FUNGI), high: set(LOW), left: 0.3, give: 0.05 },
  unicorn: { bush: true, fall: set(SOFT), high: set(LOW), left: 0.4, give: 0.06, leaf: 'both' },
  cow: { bush: true, fall: set(SOFT, CACTUS), high: set(LOW, CACTUS), left: 0.5, give: 0.05, leaf: 'both' },
  sheep: { bush: true, fall: set(SOFT), give: 0.07, leaf: 'bush' },
  goat: { bush: true, fall: set(SOFT, CACTUS), high: set(LOW, CACTUS), left: 0.35, give: 0.07, leaf: 'both' },
  deer: { fungi: 5, bush: true, fall: set(SOFT, CACTUS, FUNGI), high: set(LOW, CACTUS), left: 0.5, give: 0.08, leaf: 'both' },
  boar: { fungi: 3, bush: true, fall: set(SOFT, CACTUS, 'walnut', FUNGI), give: 0.08 },
  pig: { fungi: 3, bush: true, fall: set(SOFT, CACTUS, 'walnut', FUNGI), give: 0.08 },
  cerdoli: { bush: true, fall: set(SOFT, CACTUS, 'walnut', FUNGI), give: 0.08 },
  rabbit: { bush: true, fall: set(SOFT, CACTUS, FUNGI), give: 0.08, take: 0.5, leaf: 'bush' },
  mouse: { bush: true, fall: set(SOFT, CACTUS, 'walnut', FUNGI), give: 0.08, take: 0.25 },
  chicken: { bush: true, fall: set(SOFT, CACTUS), give: 0.08, take: 0.5 },
  bear: { fungi: 2, bush: true, fall: set(SOFT, 'walnut', FUNGI), high: set(LOW, 'walnut'), left: 0, give: 0.08 },
  fox: { bush: true, fall: set(SOFT, CACTUS), give: 0.08 },
  wolf: { bush: true, fall: set(LOW), give: 0.05 },
  ratel: { bush: true, fall: set(SOFT, CACTUS), give: 0.08 },
  meerkat: { bush: true, fall: set(SOFT, CACTUS), give: 0.1, take: 0.5 },   // pesa menos de un kilo: media tuna le llena bastante
  squirrel: { fungi: 2, bush: true, fall: set(LOW, 'walnut', FUNGI), high: set('walnut', LOW), left: 0.1, give: 0.08, take: 0.34 },
  fairy: { bush: true, fall: set(SOFT), high: set(LOW), left: 0.2, give: 0.12, take: 0.5 },   // un bocado le alcanza (world/fairies.js)
  hedgehog: { bush: true, fall: set(SOFT), give: 0.06, take: 0.25 },
  dog: { bush: true, fall: set(LOW, 'banana'), give: 0.06 },
};
const JUICY = new Set(['apple', 'cherry', 'orange', 'pitaya', 'tuna']);   // la fruta jugosa también saca la sed
export const juicy = item => item == null || JUICY.has(item);

// Hasta dónde sale a buscar: de paso, lo que tiene a unos pasos; cuanta más hambre, más lejos.
export const fruitReach = (diet, hunger) => diet === 'grass' || diet === 'dig' ? (hunger < 0.3 ? 28 : hunger < 0.5 ? 20 : hunger < 0.65 ? 13 : 8) : hunger < 0.4 ? 32 : 26;
// Qué hay para él en la casilla i: { n: cuánto, from: de dónde sale, item, high } o null.
export function pickings(grid, id, i) {
  const F = PLANT_FOOD[id]; if (!F || grid.fire?.[i]) return null;
  if (grid.bush[i]) return F.bush && grid.berries[i] >= 1 ? { n: grid.berries[i], from: 'berries', item: null, high: false } : null;
  const p = plantOf(grid, i); if (!p || !(p.tree ? grid.tree[i] : p.drops)) return null;
  if (grid.fallen[i] >= 1 && F.fall.has(p.item)) return { n: grid.fallen[i], from: 'fallen', item: p.item, high: false };
  if (isFungus(p)) return F.fall.has(p.item) && grid.fruit[i] >= 1 ? { n: grid.fruit[i], from: 'fruit', item: p.item, high: false } : null;
  const up = grid.fruit[i] - p.max * (F.left ?? 0);
  return F.high?.has(p.item) && up >= 1 ? { n: up, from: 'fruit', item: p.item, high: true } : null;
}
// La mata o el árbol que más le conviene: cerca, cargado, sin malos recuerdos y sin meterse donde a su cuerpo le hace mal. -1 si no hay.
export function findFruit(grid, id, b, x, y, r, tick) {
  let best = -1, bd = r;
  const no = b.noFruit, treat = PLANT_FOOD[id]?.fungi ?? 0, look = i => {
    const tx = i % grid.w, ty = (i / grid.w) | 0, dx = tx - x, dy = ty - y;
    if (dx > bd || dx < -bd || dy > bd || dy < -bd || no && no.i === i && tick < no.until) return;
    let d = Math.hypot(dx, dy) - (treat && isFungus(plantOf(grid, i)) ? treat : 0); if (d >= bd) return;
    const f = pickings(grid, id, i); if (!f) return;
    d += Math.max(0, 3 - f.n) + 20 * dislike(grid, id, x, y, tx, ty, b.likes) + dangerAt(b, tx, ty, tick) * 6;
    if (d < bd) { bd = d; best = i; }
  };
  for (const i of grid.bushList) look(i);
  for (const i of grid.plantList ?? []) look(i);
  return best;
}
// Lo que ve, huele o recuerda este animal (se fija cada tanto: buscar cuesta). Devuelve la casilla o -1.
const seen = new WeakMap();
export function fruitFor(ctx, e, fresh = false) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, h = w.get(e, 'Needs').hunger, c = seen.get(b);
  if (!PLANT_FOOD[id]) return -1;
  const penned = w.get(e, 'Livestock')?.penned, r = penned ? 5 : fruitReach(SPECIES[id].diet, h), [x, y] = tileOf(w.get(e, 'Position'));
  if (!fresh && c && tick >= c.at && tick < c.until && r <= c.r && (c.i < 0 || pickings(grid, id, c.i))) return c.i;
  let i = findFruit(grid, id, b, x, y, r, tick);
  if (i < 0 && h < 0.5 && !penned) {                                     // a la vista no hay nada: el frutal o la mata donde comió otra vez
    const m = bestMemory({ mem: { food: (b.mem?.food ?? []).filter(q => q.k === 'bayas' || q.k === 'frutos' || q.k === 'hongos'), danger: b.mem?.danger } }, 'food', x, y, 45, tick);
    if (m && Math.hypot(m.x - x, m.y - y) > 4) { i = findFruit(grid, id, b, m.x, m.y, 5, tick); if (i < 0) forget(b, 'food', m.x, m.y); }   // (ya no queda nada ahí: se le va de la cabeza)
  }
  seen.set(b, { i, r, at: tick, until: tick + (i < 0 ? 90 : 50) });
  return i;
}
export const plantFood = item => item === 'shroom' ? 'hongos' : item ? 'frutos' : 'bayas';   // cómo se llama en la cadena alimentaria (data/foodweb.js)
export const fruitName = item => item ? GOOD_NAMES[item] : 'bayas';
// Un bocado de lo que hay en i. Devuelve cuánto lo llena, o 0 si ya no queda.
export function biteFruit(grid, id, i) {
  const f = pickings(grid, id, i), F = PLANT_FOOD[id]; if (!f) return 0;
  const k = F.take ?? 1; grid[f.from][i] = Math.max(0, grid[f.from][i] - k);
  return F.give;
}
// Para la ficha de los hongos: todos los que los comen, sacados de la misma tabla que «Qué come».
const EATERS = { tortoise: 'las tortugas de tierra', monkey: 'los monos', squirrel: 'las ardillas', cerdoli: 'los cerdolíes' };
export const fungiText = () => `Las setas se comen: las juntan los aldeanos, los orcos, los elfos, los aliens y los neandertales, y los enanos además las cultivan. De los animales, las comen ${list(Object.keys(FOODWEB).filter(id => id !== 'human' && FOODWEB[id].eats.includes('hongos')).map(id => MANY[id] ?? EATERS[id] ?? FOODWEB[id].name.toLowerCase()))}.`;
// Para la ficha del árbol: quiénes comen su fruta.
const MANY = { socavon: 'los socavones', encono: 'los enconos', raigon: 'los raigones', amasijo: 'los amasijos', engendro: 'los engendros', lobizon: 'los lobizones', aracne: 'las arañas mutadas', sobek: 'los cocodrilos mutados', atomo: 'los atomosaurios', bigfoot: 'los pie grandes', coloso: 'los colosos', gorilla: 'los gorilas', elephant: 'los elefantes', moose: 'los alces', unicorn: 'los unicornios', cow: 'las vacas', sheep: 'las ovejas', goat: 'las cabras', deer: 'los ciervos', boar: 'los jabalíes', pig: 'los cerdos', rabbit: 'los conejos', mouse: 'los ratones', chicken: 'las gallinas', bear: 'los osos', fox: 'los zorros' };
const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a.at(-1)}`;
export function eatersText(p) {
  const who = k => Object.keys(MANY).filter(id => PLANT_FOOD[id]?.[k]?.has(p.item)).map(id => MANY[id]), high = who('high'), low = who('fall');
  return `${high.length ? ` De las ramas la alcanzan ${list(high)}${['walnut', 'coconut', 'baobab'].includes(p.item) ? '' : ', y los monos se trepan a buscarla'}.` : ''}${low.length ? ` La que se cae la comen ${list(low)}.` : ''}`;
}
