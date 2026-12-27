import { GOOD_VALUE, GOOD_FOOD_LIST } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { temperOf } from './society.js?v=454';
import { goalTask } from './goals.js';
import { ITEM_NAMES } from './build.js';

// Mercaderes ambulantes: cada tantos días llega uno con su carreta y se queda medio día junto al almacén.
// Trae cosas que la isla no da fácil (hierro, hachas, picos, semillas) y algo de comida. El líder negocia:
// ve qué le falta a la aldea (comida guardada, leña, piedra para la meta, herramientas) y ofrece lo que sobra.
// Cada cosa tiene un valor que sube si escasea. El mercader pide un margen; el líder regatea según su carácter:
// el justo pide un precio razonable, el generoso paga lo que le piden, el tirano aprieta (y a veces el mercader se va
// ofendido y tarda más en volver). Cada trato bueno mejora la confianza y el margen baja la próxima vez.
const VALUE = { honey: 2.2, wood: 1, stone: 1.2, berries: 0.6, wheat: 0.8, bread: 1.6, fish: 1, meat: 1.5, wool: 2, milk: 1, egg: 0.8, hide: 2, fat: 1.2, feather: 0.4, bones: 0.5, coat: 7, knife: 3, cord: 1.2, bow: 6, arrow: 0.6, net: 5, rod: 2.5, basket: 3.5, pot: 2.5, brick: 1, iron: 4, gold: 6, obsidian: 3.5, coal: 1.8, axe: 9, pick: 9, ihoe: 9, hoe: 3, bhoe: 2.5, whoe: 1.5, saxe: 3, spick: 3, seeds: 0.5, ...GOOD_VALUE };
const WARES = ['iron', 'axe', 'pick', 'ihoe', 'seeds', 'wheat', 'fish', 'stone', 'wool'];
const FOOD = ['bread', 'wheat', 'berries', 'fish', 'meat', 'milk', 'egg', 'honey', ...GOOD_FOOD_LIST];
const keepOf = (k, people) => (FOOD.includes(k) ? people * 4 : k === 'wood' || k === 'stone' ? 20 : 6);
const name = k => ITEM_NAMES[k] ?? k;
const ONE = { axe: 'un hacha', pick: 'un pico', ihoe: 'una azada de hierro', hoe: 'una azada de piedra', bhoe: 'una azada de hueso', whoe: 'una azada de madera', saxe: 'un hacha de piedra', spick: 'un pico de piedra', egg: 'un huevo' }, MANY = { axe: 'hachas', pick: 'picos', ihoe: 'azadas de hierro', hoe: 'azadas de piedra', bhoe: 'azadas de hueso', whoe: 'azadas de madera', saxe: 'hachas de piedra', spick: 'picos de piedra' };
const amount = (n, k) => (n === 1 && ONE[k] ? ONE[k] : MANY[k] ? `${n} ${MANY[k]}` : `${n} de ${name(k)}`);

function wantsOf(w, v, inv, people) {
  const out = [], plan = v.plan, gt = goalTask(v);
  if (plan && plan.foodGap > 0) out.push(['wheat', Math.min(20, plan.foodGap)], ['fish', Math.min(12, plan.foodGap)]);
  if (plan && plan.woodGap > 0) out.push(['wood', Math.min(15, plan.woodGap)]);
  if (gt === 'miner') out.push(['stone', 12]);
  if (v.smithy == null && countOf(inv, 'axe') < 1) out.push(['axe', 1]);
  if (v.smithy == null && countOf(inv, 'pick') + countOf(inv, 'spick') < 1) out.push(['pick', 1]);
  if (v.smithy == null && v.toTill && countOf(inv, 'ihoe') < 1) out.push(['ihoe', 1]);
  if (v.smithy != null && countOf(inv, 'iron') < 6) out.push(['iron', 6]);
  if (countOf(inv, 'seeds') < 4) out.push(['seeds', 8]);
  return out;
}

export function merchantSystem(w, v, rng, tick) {
  if (!v?.center || v.storage == null || tick % 300) return null;
  const st = w.get(v.storage, 'Structure'), inv = w.get(v.storage, 'Inventory');
  if (!st || st.kind === 'stash' || !inv) return null;
  let people = 0; for (const e of w.query('Person', 'Health')) people++;
  const day = Math.floor(tick / TICKS_PER_DAY) + 1;
  if (v.merchant && tick >= v.merchant.until) { v.merchant = null; return null; }   // se fue
  if (v.merchant) return null;
  if (people < 6 || tick < (v.merchantNext ?? 5 * TICKS_PER_DAY)) return null;
  v.merchantNext = tick + Math.round((5 + rng() * 4) * TICKS_PER_DAY);
  // llega
  const stock = {};
  for (let k = 0; k < 4; k++) { const it = WARES[Math.floor(rng() * WARES.length)]; stock[it] = (stock[it] ?? 0) + (VALUE[it] >= 4 ? 1 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 10)); }
  v.merchant = { until: tick + TICKS_PER_DAY / 2, stock };
  st.merchantUntil = v.merchant.until;                             // para dibujar la carreta junto al almacén
  const lines = [`Llegó un mercader con ${Object.entries(stock).map(([k, n]) => amount(n, k)).join(', ')}`];
  // ¿qué nos falta que él tenga?
  const want = wantsOf(w, v, inv, people).find(([k]) => stock[k] > 0);
  if (!want) { lines.push('No había nada que la aldea necesitara: siguió viaje'); v.merchant.until = tick + 200; st.merchantUntil = v.merchant.until; return lines; }
  const [item, n0] = want, qty = Math.min(n0, stock[item]);
  // lo que sobra para pagar, de lo más abundante a lo menos
  const offer = [];
  let budget = 0;
  const trust = v.merchantTrust ?? 0, margin = Math.max(1.05, 1.35 - trust * 0.1);
  const leader = v.leader != null && w.has(v.leader, 'Person') ? v.leader : null, temper = leader != null ? temperOf(w, leader) : 'justo';
  const lesson = v.haggleLesson ?? 0;                                // si un mercader se fue ofendido, aprende a apretar menos
  const haggle = Math.min(1, (temper === 'tirano' ? 0.7 : temper === 'generoso' ? 1 : 0.88) + lesson);
  const scarce = k => 1 + Math.max(0, 1 - countOf(inv, k) / Math.max(1, keepOf(k, people)));   // lo que escasea vale más
  const price = VALUE[item] * qty * scarce(item) * margin, ask = price * haggle;
  if (temper === 'tirano' && rng() < Math.max(0, 0.4 - lesson * 2)) {   // aprieta demasiado
    v.haggleLesson = Math.min(0.15, lesson + 0.08);
    v.merchantTrust = Math.max(-3, trust - 1); v.merchantNext += 3 * TICKS_PER_DAY; v.merchant.until = tick + 200; st.merchantUntil = v.merchant.until;
    lines.push(`El líder quiso pagar muy poco por ${amount(qty, item)}: el mercader se fue ofendido`);
    return lines;
  }
  const goods = Object.keys(inv.items).filter(k => VALUE[k] && k !== item && countOf(inv, k) > keepOf(k, people)).sort((a, b) => (countOf(inv, b) - keepOf(b, people)) * VALUE[b] - (countOf(inv, a) - keepOf(a, people)) * VALUE[a]);
  for (const k of goods) {
    if (budget >= ask) break;
    const spare = countOf(inv, k) - keepOf(k, people), n = Math.min(spare, Math.ceil((ask - budget) / VALUE[k]));
    if (n <= 0) continue;
    offer.push([k, n]); budget += n * VALUE[k];
  }
  if (budget < ask) { lines.push(`No alcanzó lo que sobraba para pagar ${amount(qty, item)}`); v.merchant.until = tick + 300; st.merchantUntil = v.merchant.until; return lines; }
  for (const [k, n] of offer) inv.items[k] -= n;
  inv.items[item] = countOf(inv, item) + qty; stock[item] -= qty;
  v.merchantTrust = Math.min(3, trust + (temper === 'tirano' ? 0 : 1));
  const how = temper === 'tirano' ? ' (el líder regateó fuerte)' : temper === 'generoso' ? ' (el líder pagó sin regatear)' : haggle < 1 ? ' (regatearon un poco)' : '';
  lines.push(`El líder cambió ${offer.map(([k, n]) => amount(n, k)).join(' y ')} por ${amount(qty, item)}${how}`);
  return lines;
}
