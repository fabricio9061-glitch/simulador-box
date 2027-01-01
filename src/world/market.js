// Cuánto vale cada cosa y cómo se ponen de acuerdo dos personas de pueblos distintos. No hay moneda: se cambia una cosa por otra.
// · Cada pueblo valora distinto. Lo que le falta vale hasta dos veces y media su precio común (VALUE); lo que le sobra, menos de la mitad;
//   lo que no sabe usar, casi nada. Así, el de la isla de hielo da grasa y cuero, que tiene de más, y se lleva madera, que allá no crece.
// · Se cambia de a una cosa: el que viene da lo que el otro más quiere y elige lo que a él más le sirve. A medida que uno junta de algo, lo
//   quiere menos. Se termina cuando ya no hay nada que les convenga a los dos: nadie sale perdiendo.
// · Nadie entrega lo que necesita: la comida de unos días y la reserva de cada cosa no se tocan.
import { GOOD_ONE, GOOD_VALUE, GOOD_FOOD_LIST } from '../data/harvest.js';
import { ITEM_NAMES } from './build.js';
import { DRY_MEATS, RAW_MEATS } from '../data/meats.js';

export const VALUE = { uhorn: 30, honey: 2.2, wood: 1, stone: 1.2, berries: 0.6, wheat: 0.8, bread: 1.6, fish: 1, meat: 1.5, wool: 2, milk: 1, egg: 0.8, hide: 2, fat: 1.2, feather: 0.4, bones: 0.5, coat: 7, knife: 3, cord: 1.2, bow: 6, arrow: 0.6, net: 5, rod: 2.5, basket: 3.5, pot: 2.5, brick: 1, iron: 4, gold: 6, obsidian: 3.5, coal: 1.8, axe: 9, pick: 9, ihoe: 9, hoe: 3, bhoe: 2.5, whoe: 1.5, saxe: 3, spick: 3, seeds: 0.5, spear: 3, ...GOOD_VALUE };
export const FOOD = ['bread', 'wheat', 'berries', 'fish', 'meat', 'milk', 'egg', 'honey', 'fat', ...GOOD_FOOD_LIST];
const IS_FOOD = new Set(FOOD), GOODS = Object.keys(VALUE);
// Lo que cada raza no acepta ni regalado, y lo que quiere tener guardado además de comida. Lo que no está en su lista le sobra. (Decidido por nosotros.)
const FLESH = [...RAW_MEATS, ...DRY_MEATS, 'fish', 'dfish', 'fat', 'blubber', 'hide', 'bones', 'coat', 'uhorn'];
const NEVER = { elf: new Set([...FLESH, 'axe', 'saxe', 'coal']), alien: new Set([...FLESH, 'axe', 'saxe', 'spear', 'bow', 'arrow']) };   // los elfos no usan nada de un animal muerto ni un hacha; los aliens no matan ni cargan armas
export const refuses = (T, k) => !!NEVER[T.race]?.has(k);
const KEEP = {
  orc: (one, T) => ({ wood: 14, hide: 12, bones: 8, spear: one, iron: 4, stone: 4, knife: one, saxe: 1, axe: one, pot: 3, cord: 2, coat: 2, basket: 2, chamomile: 3, aloe: 2 }),   // toldos, lanzas y con qué curarse
  dwarf: (one, T) => ({ stone: 24, wood: 24, iron: 10, coal: 10, gold: 6, obsidian: 2, pick: one, spick: 1, axe: 1, hide: 3, wool: 4, pot: 3, basket: 2, chamomile: 2, oil: 4 }),   // la madera de los puntales y la comida de arriba es lo que les falta
  elf: (one, T) => ({ chamomile: 8, mint: 8, aloe: 6, seeds: 10, cotton: 8, wool: 4, pot: 3, basket: 3, gold: 1, feather: 2 }),
  alien: (one, T) => ({ obsidian: 4, gold: 4, iron: 2, pot: 2, basket: 2, wool: 2, cotton: 3, chamomile: 2, mint: 2, seeds: 4, feather: 3, rod: 1, net: 1 }),   // de todo un poco: lo quieren para estudiarlo
};
export const PARTNERS = 3;                                                 // con cuántos cambios dos reinos son socios (trade.js)
const has = (w, e) => e != null && w.has(e, 'Structure');
const n = (T, k) => T.items[k] ?? 0;
export const foodOf = T => FOOD.reduce((a, k) => a + (refuses(T, k) ? 0 : n(T, k)), 0);

// Un pueblo visto por el que comercia: qué tiene, cuánta gente come de ahí y qué sabe usar. items es una copia: probar un trato no toca el almacén.
export function townView(w, v, people, items = w.get(v.storage, 'Inventory')?.items ?? {}) {
  return { items: { ...items }, people: Math.max(1, people), ice: !!v.ice, race: v.race ?? null, smithy: has(w, v.smithy), mill: has(w, v.mill), press: has(w, v.press), homes: v.huts?.length ?? 0 };
}
// Cuánto quiere tener guardado de cada cosa. Es lo que no se entrega, y la medida de si falta o sobra.
export function wish(T, k) {
  const p = T.people, one = Math.max(1, Math.ceil(p / 5));
  if (refuses(T, k)) return 0;
  if (IS_FOOD.has(k)) return p * 4;
  if (k === 'uhorn') return 1;                                             // raro y valioso: todos quieren uno
  if (T.race) return KEEP[T.race]?.(one, T)[k] ?? 0;
  if (T.ice) return { wood: 14, stone: 5, hide: 4, bones: 4, blubber: 4 + T.homes * 5, coat: 2, cord: 2, knife: one, spear: one, basket: 2, axe: 1, saxe: 1, rod: 1, chamomile: 3, mint: 3, aloe: 2, cotton: 2, wool: 2, feather: 2 }[k] ?? 0;   // allá no hay qué arar, ni vetas, ni herrería
  return { wood: 24, stone: 20, iron: T.smithy ? 8 : 3, gold: T.homes >= 4 ? 4 : 1, obsidian: 3, coal: T.smithy ? 6 : 2, hide: 6, bones: 5, feather: 5, wool: 5, cotton: 5, coat: Math.ceil(p / 3), cord: 3, pot: 4, brick: 6, axe: one, pick: one, saxe: 1, spick: 1, knife: one,
    spear: one, basket: 2, bow: 2, arrow: 6, net: 1, rod: 2, ihoe: 1, hoe: 1, seeds: 12, vseeds: 10, oil: 6, blubber: 6, olive: T.press ? 8 : 2, sunseed: T.press ? 9 : 3, chamomile: 4, mint: 4, aloe: 3 }[k] ?? 0;
}
const LEAST = 0.3;                                                         // por mucho que sobre, algo vale: costó juntarlo
// Lo que vale una más de esa cosa en este pueblo, ahora.
export function worth(T, k) {
  if (refuses(T, k)) return 0;
  const want = wish(T, k); if (!want) return VALUE[k] * 0.15;
  if (IS_FOOD.has(k)) return VALUE[k] * Math.max(LEAST, 2.5 / (1 + 1.5 * foodOf(T) / want)) * (n(T, k) ? 1 : 1.15);   // lo que nunca hay se paga un poco más: cansa comer siempre lo mismo
  return VALUE[k] * Math.max(LEAST, 2.5 / (1 + 1.5 * n(T, k) / want));
}
// Cuánto se puede dar sin quedarse corto. tight: el otro vino a buscar justo eso, y lo ayudan con parte de la reserva.
export const spare = (T, k, tight = 1) => Math.max(0, Math.floor(IS_FOOD.has(k) && !refuses(T, k) ? Math.min(n(T, k), foodOf(T) - wish(T, k) * tight) : n(T, k) - wish(T, k) * tight));

const best = (list, f) => { let b = null, s = 0; for (const k of list) { const q = f(k); if (q > s) { s = q; b = k; } } return b; };
const MARGIN = 1.12;                                                       // con menos diferencia que esta no vale la pena cambiarlo
export const count = bag => Object.values(bag).reduce((a, b) => a + b, 0);
const add = (bag, k, d = 1) => { bag[k] = (bag[k] ?? 0) + d; if (bag[k] <= 0) delete bag[k]; };

// A.sell o B.sell: cuánto hay para vender de cada cosa, si cada una tiene dueño (ventures.js); sin eso, todo lo que sobre.
// Qué carga en el fardo. Si sabe cómo está el otro pueblo (B), lo que allá vale más que acá; si no lo sabe, lo que más le sobra, un poco de cada cosa.
export function pack(A, B, cap) {
  const T = { ...A, items: { ...A.items } }, U = B && { ...B, items: { ...B.items } }, bag = {};
  while (count(bag) < cap) {
    const full = Object.keys(bag).length >= 3;                             // hasta tres clases de cosas
    const k = best(GOODS, k => (spare(T, k) < 1 || (A.sell && (A.sell[k] ?? 0) - (bag[k] ?? 0) < 1) || (full && !bag[k]) ? 0 : U ? (worth(U, k) > worth(T, k) * MARGIN ? worth(U, k) - worth(T, k) : 0) : (bag[k] ?? 0) * 3 >= cap ? 0 : VALUE[k] * Math.min(3, n(T, k) / Math.max(1, wish(T, k)))));
    if (!k) break;
    add(bag, k); add(T.items, k, -1); if (U) add(U.items, k);
  }
  return bag;
}
// El regateo. A trae bag; B tiene su almacén. room: cuánto entra de vuelta. want: lo que vino a buscar. gift: entre pueblos de un mismo reino no se
// cobra. tilt: quién regatea mejor (más de 1, el que viene). Devuelve { give, get, gain: lo que ganó A, gainB }, sin mover nada de verdad.
export function bargain(A, B, bag, room, { want = null, gift = false, tilt = 1 } = {}) {
  const T = { ...A, items: { ...A.items } }, U = { ...B, items: { ...B.items } }, left = { ...bag }, give = {}, get = {}; let credit = 0, gain = 0, gainB = 0;
  const mine = k => worth(T, k) * (k === want ? 2.5 : 1), price = k => Math.sqrt(mine(k) * worth(U, k));
  const hand = () => { const k = best(Object.keys(left), k => (worth(U, k) > worth(T, k) * MARGIN || gift ? worth(U, k) / worth(T, k) : 0)); if (!k) return false; credit += price(k) * tilt; gain -= worth(T, k); gainB += worth(U, k); add(left, k, -1); add(give, k); add(U.items, k); return true; };
  const pick = (most = Infinity) => best(GOODS, k => (give[k] || bag[k] || spare(U, k, k === want ? 0.4 : 1) < 1 || (B.sell && (B.sell[k] ?? 0) - (get[k] ?? 0) < 1) || mine(k) < worth(U, k) * MARGIN || (!gift && price(k) > most) ? 0 : (mine(k) - worth(U, k)) * (k === want ? 4 : 1)));   // como entra poco, lo que más vale la pena por bulto
  if (gift) while (hand());                                                // a los suyos les deja todo, y se lleva lo que les sobre
  for (let turn = 0; turn < 90 && count(get) < room; turn++) {
    let k = pick(); if (!k) break;
    if (!gift && credit < price(k)) { if (hand()) continue; k = pick(credit); if (!k) break; }   // ya dio todo: con lo que le queda a favor, algo más barato
    const p = price(k);
    if (!gift) credit -= p;
    gain += worth(T, k); gainB -= worth(U, k); add(get, k); add(T.items, k); add(U.items, k, -1);
  }
  for (const k of Object.keys(give)) while (!gift && give[k] && credit >= price(k)) { credit -= price(k); add(give, k, -1); add(U.items, k, -1); }   // lo que dio de más y no alcanzó a cobrar, vuelve al fardo
  if (!gift && (!count(get) || ((gain <= 0 || gainB <= 0) && !get[want]))) return { give: {}, get: {}, gain: 0, gainB: 0 };   // si uno de los dos sale perdiendo, no hay trato
  return { give, get, gain, gainB };
}
// «6 de madera, 3 lanzas y un hacha»
const ONE = { uhorn: 'un cuerno de unicornio', axe: 'un hacha', pick: 'un pico', saxe: 'un hacha de piedra', spick: 'un pico de piedra', hoe: 'una azada de piedra', bhoe: 'una azada de hueso', whoe: 'una azada de madera', ihoe: 'una azada de hierro', spear: 'una lanza', knife: 'un cuchillo', bow: 'un arco', net: 'una red', rod: 'una caña de pescar', basket: 'una cesta', coat: 'un abrigo', pot: 'una vasija', egg: 'un huevo' };
const MASS = new Set([...RAW_MEATS, ...DRY_MEATS, 'oil', 'blubber', 'cotton', 'chamomile', 'mint', 'honey', 'wheat', 'wood', 'stone', 'milk', 'hide', 'wool', 'bread', 'fish', 'iron', 'gold', 'obsidian', 'coal', 'cord', 'fat']);   // lo que no se cuenta por unidad: «6 de madera», pero «6 lanzas»
export const some = (k, q) => (q === 1 && ONE[k] ? ONE[k] : MASS.has(k) ? `${q} de ${k === 'blubber' ? 'grasa de foca o ballena' : ITEM_NAMES[k]}` : `${q} ${q === 1 && GOOD_ONE[k] ? GOOD_ONE[k] : ITEM_NAMES[k] ?? k}`);
export const bundle = bag => { const L = Object.entries(bag).filter(([, q]) => q > 0).map(([k, q]) => some(k, q)); return L.length > 1 ? `${L.slice(0, -1).join(', ')} y ${L.at(-1)}` : L[0] ?? 'nada'; };
