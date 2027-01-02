import { finishSteps } from '../core/slices.js';
import { voiceOf } from './polity.js?v=954';
import { FARM, fieldOwner } from './farm.js';
import { BUILD, placePlan } from './build.js';
import { isRaw } from '../data/meats.js';
import { GOOD_SPOIL, GOOD_NAMES, WHALER_COST } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { canHut, hutSite } from './housing.js';
import { KEPT } from './kept.js?v=954';
import { countOf, put, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { dockSite, fishes } from './fishing.js';
import { iceRecipe } from './ice-folk.js?v=954';
import { wantedHoe } from './hoe.js';
import { wantsBasket } from './basket.js?v=954';
import { wantedGear, wantedRod } from './bow.js?v=954';
import { wantedPottery, potsKeep, breakPots } from './pottery.js';
import { wantsRack } from './drying.js?v=954';
import { wantsMarket, stallOf } from './stall.js?v=954';
import { bridgePlan } from './bridge.js?v=954';
import { wantsTower } from './lookout.js?v=954';
import { commonsWant, tavernOf, drinksIn } from './commons.js';

// Talleres: el molino hace pan con trigo; la prensa, aceite con aceitunas o semillas de girasol; la herrería hace hachas, picos y espadas.
export const WORKSHOPS = {
  [BUILD.MILL]: { kind: 'mill', name: 'Molino', key: 'mill' },
  [BUILD.SMITHY]: { kind: 'smithy', name: 'Herrería', key: 'smithy' },
  [BUILD.HEALER]: { kind: 'healer', name: 'Casa de sanación', key: 'healer', list: 'healers' },
  [BUILD.PRESS]: { kind: 'press', name: 'Prensa de aceite', key: 'press' },
  [BUILD.LOOKOUT]: { kind: 'lookout', name: 'Torre de vigía', key: 'lookout' },
  [BUILD.RACK]: { kind: 'rack', name: 'Secadero', key: 'rack' },
  [BUILD.MARKET]: { kind: 'market', name: 'Puesto de mercado', key: 'stall' },   // (village.market es otra cosa: lo que se sabe de los demás pueblos)
  [BUILD.GRANARY]: { kind: 'granary', name: 'Granero', key: 'granary' },
  // Lugares comunes (los arma commons.js; acá están para contar como "un taller a la vez").
  [BUILD.APIARY]: { kind: 'apiary', name: 'Colmenar', key: 'apiary', commons: true },
  [BUILD.PLAZA]: { kind: 'plaza', name: 'Plaza', key: 'plaza', commons: true },
  [BUILD.TAVERN]: { kind: 'tavern', name: 'Taberna', key: 'tavern', commons: true },
};
export const RECIPES = {
  bread: { at: 'mill', label: 'Moliendo trigo', cost: { wheat: 3 }, out: { bread: 2 }, ticks: 120 },
  oil: { at: 'press', label: 'Prensando aceitunas para hacer aceite', cost: { olive: 4 }, out: { oil: 2 }, ticks: 140 },
  sunoil: { at: 'press', label: 'Prensando semillas de girasol para hacer aceite', cost: { sunseed: 5 }, out: { oil: 2 }, ticks: 140 },
  axe: { at: 'smithy', label: 'Forjando un hacha', cost: { iron: 1, wood: 1 }, out: { axe: 1 }, ticks: 160 },
  pick: { at: 'smithy', label: 'Forjando un pico', cost: { iron: 1, wood: 1 }, out: { pick: 1 }, ticks: 160 },
  oaxe: { at: 'storage', label: 'Tallando un hacha de obsidiana', cost: { obsidian: 1, wood: 1 }, out: { axe: 1 }, ticks: 140 },   // sin herrería: filo de vidrio volcánico
  opick: { at: 'storage', label: 'Tallando un pico de obsidiana', cost: { obsidian: 1, wood: 1 }, out: { pick: 1 }, ticks: 140 },
  spick: { at: 'storage', label: 'Haciendo un pico: una piedra dura con punta, atada a un palo', cost: { stone: 1, wood: 1 }, out: { spick: 1 }, ticks: 130 },   // el de todos los días, antes de tener herrería (v454)
  saxe: { at: 'storage', label: 'Haciendo un hacha: una piedra afilada atada a un palo', cost: { stone: 1, wood: 1 }, out: { saxe: 1 }, ticks: 130 },
  hoe: { at: 'storage', label: 'Haciendo una azada: una piedra afilada atada a un palo', cost: { wood: 1, stone: 1 }, out: { hoe: 1 }, ticks: 120 },   // para arar
  bhoe: { at: 'storage', label: 'Haciendo una azada con un omóplato y un palo', cost: { wood: 1, bones: 1 }, out: { bhoe: 1 }, ticks: 110 },
  whoe: { at: 'storage', label: 'Haciendo una azada de madera endurecida al fuego', cost: { wood: 2 }, out: { whoe: 1 }, ticks: 100 },
  ihoe: { at: 'smithy', label: 'Forjando una azada de hierro', cost: { iron: 1, wood: 1 }, out: { ihoe: 1 }, ticks: 160 },
  // En la isla de hielo (ice-folk.js), con lo que hay: huesos, cuero y algún tronco que trae el mar.
  ispear: { at: 'storage', label: 'Haciendo una lanza con un tronco que trajo el mar', cost: { wood: 1 }, out: { spear: 1 }, ticks: 120 },
  iknife: { at: 'storage', label: 'Afilando un hueso para cortar nieve y cuero', cost: { bones: 1 }, out: { knife: 1 }, ticks: 80 },
  wrod: { at: 'storage', label: 'Haciendo una caña con una astilla de tronco y un hilo de su ropa', cost: { wood: 1 }, out: { rod: 1 }, ticks: 100 },
  irod: { at: 'storage', label: 'Haciendo un anzuelo de hueso con un hilo de cuero', cost: { bones: 1, hide: 1 }, out: { rod: 1 }, ticks: 100 },
  lamp: { at: 'storage', label: 'Ahuecando una piedra para hacer una lámpara de grasa', cost: { stone: 1 }, out: { lamp: 1 }, ticks: 170, into: true },
  blamp: { at: 'storage', label: 'Ahuecando un hueso grande para hacer una lámpara de grasa', cost: { bones: 2 }, out: { lamp: 1 }, ticks: 150, into: true },
  spear: { at: 'storage', label: 'Tallando una lanza con punta de piedra', cost: { wood: 1, stone: 1 }, out: { spear: 1 }, ticks: 110 },   // para cazar
  bspear: { at: 'storage', label: 'Tallando una lanza con punta de hueso', cost: { wood: 1, bones: 1 }, out: { spear: 1 }, ticks: 100 },
  basket: { at: 'storage', label: 'Tejiendo una cesta con ramas finas', cost: { wood: 3 }, out: { basket: 1 }, ticks: 150, into: true },   // para cargar el doble (world/basket.js); queda en el almacén, a mano del que la pidió
  // Cuchillo, cuerda, arco, flechas y red (para qué sirve cada uno: world/bow.js).
  knife: { at: 'storage', label: 'Tallando un cuchillo de piedra', cost: { wood: 1, stone: 1 }, out: { knife: 1 }, ticks: 90 },
  bknife: { at: 'storage', label: 'Afilando un cuchillo de hueso', cost: { wood: 1, bones: 1 }, out: { knife: 1 }, ticks: 80 },
  oknife: { at: 'storage', label: 'Tallando un cuchillo de obsidiana', cost: { wood: 1, obsidian: 1 }, out: { knife: 1 }, ticks: 90 },
  cord: { at: 'storage', label: 'Hilando algodón para hacer cuerda', cost: { cotton: 2 }, out: { cord: 2 }, ticks: 110 },
  hcord: { at: 'storage', label: 'Trenzando tiras de cuero para hacer cuerda', cost: { hide: 1 }, out: { cord: 2 }, ticks: 110 },
  bcord: { at: 'storage', label: 'Trenzando corteza para hacer cuerda', cost: { wood: 2 }, out: { cord: 1 }, ticks: 140 },
  bow: { at: 'storage', label: 'Haciendo un arco', cost: { wood: 1, cord: 1 }, out: { bow: 1 }, ticks: 150 },
  arrows: { at: 'storage', label: 'Haciendo flechas con punta de piedra y plumas', cost: { wood: 1, feather: 1, stone: 1 }, out: { arrow: 6 }, ticks: 130 },
  barrows: { at: 'storage', label: 'Haciendo flechas con punta de hueso y plumas', cost: { wood: 1, feather: 1, bones: 1 }, out: { arrow: 6 }, ticks: 120 },
  oarrows: { at: 'storage', label: 'Haciendo flechas con punta de obsidiana y plumas', cost: { wood: 1, feather: 1, obsidian: 1 }, out: { arrow: 6 }, ticks: 130 },
  warrows: { at: 'storage', label: 'Haciendo flechas de madera endurecida al fuego', cost: { wood: 2, feather: 1 }, out: { arrow: 5 }, ticks: 110 },
  rod: { at: 'storage', label: 'Haciendo una caña de pescar: un palo y un hilo', cost: { wood: 1, cord: 1 }, out: { rod: 1 }, ticks: 100 },
  net: { at: 'storage', label: 'Tejiendo una red de pesca', cost: { cord: 3 }, out: { net: 1 }, ticks: 170 },
  // Abrigos para el frío: se cosen con aguja de hueso. El de plumón (cuero relleno de plumas) es el más caliente.
  coat: { at: 'storage', label: 'Cosiendo un abrigo de cuero con aguja de hueso', cost: { hide: 2, bones: 1 }, out: { coat: 1 }, ticks: 160 },
  dcoat: { at: 'storage', label: 'Cosiendo un abrigo de plumón (cuero y plumas)', cost: { hide: 1, feather: 4, bones: 1 }, out: { coat: 1 }, ticks: 180 },
  wcoat: { at: 'storage', label: 'Tejiendo un abrigo de lana', cost: { wool: 3, bones: 1 }, out: { coat: 1 }, ticks: 180 },
  ccoat: { at: 'storage', label: 'Tejiendo un abrigo de algodón', cost: { cotton: 5, bones: 1 }, out: { coat: 1 }, ticks: 180 },
  wspear: { at: 'storage', label: 'Haciendo una lanza de madera endurecida al fuego', cost: { wood: 2 }, out: { spear: 1 }, ticks: 90 },
  raft: { at: 'dock', label: 'Armando una balsa', cost: { wood: 6 }, boat: 'raft', ticks: 200 },
  boat: { at: 'dock', label: 'Construyendo un bote de pesca', cost: { wood: 12, wool: 2 }, boat: 'boat', ticks: 400 },
  cargo: { at: 'port', label: 'Construyendo un barco de carga', cost: { wood: 14 }, boat: 'cargo', ticks: 600 },
  whaler: { at: 'port', label: 'Construyendo un barco ballenero', cost: WHALER_COST, boat: 'whaler', ticks: 1100 },   // solo una civilización muy avanzada (world/whaling.js)
  whaleoil: { at: 'storage', label: 'Derritiendo grasa de ballena en una olla para sacar aceite', cost: { blubber: 3, wood: 1 }, out: { oil: 3 }, ticks: 170 },
  // Barro cocido (world/pottery.js): se modela, se seca y se cuece. Queda en el almacén.
  rawpot: { at: 'storage', label: 'Modelando una vasija de barro', cost: { clay: 3 }, out: { rawpot: 1 }, ticks: 170, into: true },
  rawbrick: { at: 'storage', label: 'Moldeando ladrillos de barro', cost: { clay: 4 }, out: { rawbrick: 4 }, ticks: 150, into: true },
  pot: { at: 'storage', label: 'Cociendo vasijas en una fogata tapada con leña', cost: { rawpot: 2, wood: 2 }, out: { pot: 2 }, ticks: 220, into: true },
  brick: { at: 'storage', label: 'Cociendo ladrillos en una fogata tapada con leña', cost: { rawbrick: 4, wood: 2 }, out: { brick: 4 }, ticks: 220, into: true },
  // En la taberna: la bebida queda en sus barricas (into), no va al almacén.
  mead: { at: 'tavern', label: 'Haciendo hidromiel en la taberna', cost: { honey: 3 }, out: { mead: 4 }, ticks: 180, into: true },
  beer: { at: 'tavern', label: 'Haciendo cerveza en la taberna', cost: { wheat: 6 }, out: { beer: 4 }, ticks: 180, into: true },
};
export const TOOL_FOR = { wood: 'axe', stone: 'pick', iron: 'pick', gold: 'pick', obsidian: 'pick' };
export const TOOL_USES = 15;            // golpes antes de romperse
export const TOOL_SPEED = 0.55;         // con herramienta se tarda poco más de la mitad
// Herramientas de piedra: se rompen antes y pican más despacio que las de hierro u obsidiana. En la mano son lo mismo (Tool.kind).
const STONE_TOOL = { pick: 'spick', axe: 'saxe' }, STONE_USES = 8, STONE_SPEED = 0.75;
export const hasTool = (w, e, kind) => w.get(e, 'Tool')?.kind === kind;
export const toolSpeed = (w, e, kind) => { const t = w.get(e, 'Tool'); return t?.kind !== kind ? 1 : t.stone ? STONE_SPEED : TOOL_SPEED; };
export const toolsIn = (store, kind) => countOf(store, kind) + countOf(store, STONE_TOOL[kind]);
// Agarra con qué trabajar de donde está parado: la buena primero, y si no hay, la de piedra. Hay que haber llegado hasta ahí
// (ai/jobs/tool-trip.js). Lo que tenía en la mano queda guardado en back; las usadas recuerdan lo que les queda (v.toolWear).
export function takeTool(w, e, from, kind, v, back = from) {
  if (!from || hasTool(w, e, kind)) return false;
  const item = [kind, STONE_TOOL[kind]].find(k => countOf(from, k) > 0);
  if (!item || !take(from, item, 1)) return false;
  const old = w.get(e, 'Tool'), stone = item !== kind;
  if (old && back) {
    const k = old.stone ? STONE_TOOL[old.kind] : old.kind; put(back, k, 1);
    if (v && old.uses < (old.stone ? STONE_USES : TOOL_USES)) ((v.toolWear ??= {})[k] ??= []).push(old.uses);
  }
  const uses = v?.toolWear?.[item]?.pop() ?? (stone ? STONE_USES : TOOL_USES);
  w.add(e, 'Tool', stone ? { kind, uses, stone: true } : { kind, uses });
  return true;
}
export function toolText(w, e) {
  const t = w.get(e, 'Tool');
  return t ? `Tiene un ${t.kind === 'axe' ? 'hacha' : 'pico'}${t.stone ? ' de piedra' : ''} (${t.uses} ${t.uses === 1 ? 'uso' : 'usos'})` : '';
}
export function wearTool(w, e, kind) { const t = w.get(e, 'Tool'); if (t?.kind === kind && --t.uses <= 0) w.remove(e, 'Tool'); }

export function makeWorkshop(w, grid, village, x, y, buildKind) {
  const def = WORKSHOPS[buildKind], b = w.create();
  w.add(b, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(b, 'Structure', { kind: def.kind, name: def.name, owners: [], beds: 0, village: village?.id ?? 0 });
  grid.blocked[y * grid.w + x] = 1;
  village[def.key] = b;
  if (def.list) (village[def.list] ??= []).push(b);
  return b;
}

const has = (w, e) => e != null && w.has(e, 'Structure');
export const breadGoal = people => people * 3;                                // hasta cuánto pan guardan: unos tres días de comida; más, el trigo aguanta mejor en grano

// ¿Ya hay alguien con el pan? Se hornea de a uno: entre tres se llevaban todo el trigo y quedaban encimados en la puerta del molino.
const baking = (w, v) => [...w.query('Person', 'Brain', 'Home')].some(e => { const j = w.get(e, 'Brain').job; return j?.type === 'Craft' && j.recipe === 'bread' && j.paid && !j.done && (w.get(e, 'Home').village ?? 0) === (v.id ?? 0); });
// Qué receta conviene hacer ahora (o null): pan si falta comida buena, herramientas hasta tener una cada dos adultos.
export function wantedRecipe(w, village, store, adults) {
  if (!store) return null;
  if (village.ice) return iceRecipe(w, village, store, adults);           // en la isla de hielo se hace otra cosa
  if (w.get(village.storage, 'Structure')?.kind === 'stash') return null;   // recién llegados: la madera es para el campamento, no para cañas ni lanzas (v454)
  const O = village.order;                                             // lo que otro pueblo encargó se aparta: no se gasta en el taller (royal-needs.js)
  if (O && countOf(store, O.item) > 0) store = { ...store, items: { ...store.items, [O.item]: Math.max(0, countOf(store, O.item) - 8) } };
  const hoe = wantedHoe(w, village, store, adults, has(w, village.smithy));   // sin azada no se ara
  if (hoe) return hoe;
  if (has(w, village.mill) && countOf(store, 'wheat') >= 6 && countOf(store, 'bread') < breadGoal(adults) && !baking(w, village)) return 'bread';
  if (has(w, village.press) && countOf(store, 'oil') < 6 + adults * 2) {   // siempre queda algo sin prensar, para plantar y sembrar
    if (countOf(store, 'olive') >= 7) return 'oil';
    if (countOf(store, 'sunseed') >= 9) return 'sunoil';
  }
  if (countOf(store, 'blubber') >= 3 && countOf(store, 'wood') >= 3 && countOf(store, 'oil') < 40 + adults * 4) return 'whaleoil';   // antes de que se ponga rancia
  if (village.wantWhaler && ![...w.query('Person', 'Brain')].some(e => w.get(e, 'Brain').job?.recipe === 'whaler' && (w.get(e, 'Home')?.village ?? 0) === (village.id ?? 0)) && has(w, village.port) && Object.entries(WHALER_COST).every(([k, n]) => countOf(store, k) >= n)) return 'whaler';
  const tav = tavernOf(w, village);
  if (tav != null && drinksIn(w, tav) < Math.max(8, adults)) {      // taberna: hidromiel si sobra miel, cerveza si sobra trigo
    if (countOf(store, 'honey') >= 6) return 'mead';
    if (countOf(store, 'wheat') >= 24 && (!has(w, village.mill) || countOf(store, 'bread') >= adults)) return 'beer';
  }
  if (has(w, village.dock)) {                                         // barcos: una balsa, y un bote de pesca (con vela de lana) por muelle
    let rafts = 0, boats = 0, cargo = 0;
    for (const b of w.query('Boat')) {
      const bt = w.get(b, 'Boat');
      if ((bt.village ?? 0) !== (village.id ?? 0)) continue;                // cada aldea cuenta sus barcos
      if (bt.kind === 'raft') rafts++; else if (bt.kind === 'cargo') cargo++; else if (fishes(bt.kind)) boats++;
    }
    if (!rafts && countOf(store, 'wood') >= 6) return 'raft';
    if (boats < (village.docks?.length ?? 1) && countOf(store, 'wood') >= 12 && countOf(store, 'wool') >= 2) return 'boat';
    if (!cargo && has(w, village.port) && village.seaTrade && countOf(store, 'wood') >= 18) return 'cargo';   // barco de carga si hay con quién comerciar por mar
  }
  const rod = wantedRod(w, village, store, adults);                      // sin caña no se pesca
  if (rod) return rod;
  let spears = countOf(store, 'spear');                                  // lanzas de caza: una cada cuatro adultos
  for (const e of w.query('Person', 'Home')) {                          // las que tienen en la mano, las que llevan y las que están tallando
    if ((w.get(e, 'Home').village ?? 0) !== (village.id ?? 0)) continue;
    if (w.has(e, 'Spear')) spears++;
    spears += countOf(w.get(e, 'Inventory'), 'spear');
    const j = w.get(e, 'Brain')?.job; if (j?.type === 'Craft' && (j.recipe === 'spear' || j.recipe === 'wspear')) spears++;
  }
  if (spears < Math.max(1, Math.ceil(adults / 4))) {
    if (countOf(store, 'bones') >= 1 && countOf(store, 'wood') >= 2) return 'bspear';
    if (countOf(store, 'stone') >= 2 && countOf(store, 'wood') >= 2) return 'spear';
    if (countOf(store, 'wood') >= 6) return 'wspear';
  }
  const T = toolCount(w, village, store);                               // la primera hacha y el primer pico van antes que el resto: con eso rinde todo lo demás
  const first = tool => (T[tool] < 1 ? toolRecipe(w, village, store, tool) : null), one = first('axe') ?? first('pick');
  if (one) return one;
  if (wantsBasket(w, village, store)) return 'basket';                  // la pide el que ya no puede cargar más
  const gear = wantedGear(w, village, store, adults);                   // cuchillo, cuerda, arco, flechas, red
  if (gear) return gear;
  const clay = wantedPottery(village, store);                            // vasijas para la comida y ladrillos para las casas
  if (clay) return clay;
  let coats = countOf(store, 'coat');                                    // un abrigo por persona para el frío
  for (const e of w.query('Person', 'Home')) if ((w.get(e, 'Home').village ?? 0) === (village.id ?? 0)) {
    if (w.has(e, 'Coat')) coats++;
    coats += countOf(w.get(e, 'Inventory'), 'coat');
    const j = w.get(e, 'Brain')?.job; if (j?.type === 'Craft' && /coat$/.test(j.recipe ?? '')) coats++;
  }
  if (coats < adults + 2 && countOf(store, 'bones') >= 1) {
    if (countOf(store, 'hide') >= 1 && countOf(store, 'feather') >= 4) return 'dcoat';
    if (countOf(store, 'hide') >= 2) return 'coat';
    if (countOf(store, 'wool') >= 5) return 'wcoat';                    // (la lana también hace falta para las velas)
    if (countOf(store, 'cotton') >= 8) return 'ccoat';
  }
  if (T.axe < Math.ceil(adults / 3)) { const r = toolRecipe(w, village, store, 'axe'); if (r) return r; }
  if (T.pick < Math.ceil(adults / 4)) return toolRecipe(w, village, store, 'pick');
  return null;
}
// Hachas y picos de la aldea: los guardados, los que alguien tiene en la mano o lleva, y los que se están haciendo.
function toolCount(w, village, store) {
  const n = { axe: toolsIn(store, 'axe'), pick: toolsIn(store, 'pick') };
  for (const e of w.query('Person', 'Home')) {
    if ((w.get(e, 'Home').village ?? 0) !== (village.id ?? 0)) continue;
    const t = w.get(e, 'Tool')?.kind, inv = w.get(e, 'Inventory'), j = w.get(e, 'Brain')?.job, making = j?.type === 'Craft' ? Object.keys(RECIPES[j.recipe]?.out ?? {})[0] : null;
    for (const k of ['axe', 'pick']) n[k] += (t === k ? 1 : 0) + toolsIn(inv, k) + (making === k || making === STONE_TOOL[k] ? 1 : 0);
  }
  return n;
}
// Con qué se hace: de hierro si hay herrería, de obsidiana si hay, y si no, de piedra (con la primera choza ya levantada).
function toolRecipe(w, village, store, tool) {
  if (countOf(store, 'wood') < 2) return null;
  if (has(w, village.smithy) && countOf(store, 'iron') >= 1) return tool;   // sin hierro no se forja (antes pedía piedra y el taller quedaba trabado)
  if (countOf(store, 'obsidian') >= 1) return `o${tool}`;
  return village.huts?.length && countOf(store, 'stone') >= 2 ? `s${tool}` : null;
}

// Aldea fundada: el líder traza molino y herrería cuando la aldea está lista. Desde cero, lo hace el jugador.
export function workshopSystem(w, grid, village, tick) {
  if (!village || village.auto === false || tick % 600) return;
  const store = w.get(village.storage, 'Inventory');
  let adults = 0; for (const e of w.query('Person', 'Health')) if (lifeStage(w, e) !== 'young') adults++;
  const pending = k => grid.planList.some(i => grid.plan[i] === k && grid.planOwner[i] === (village.id ?? 0));
  let own = 0; for (const e of w.query('Person', 'Home')) if ((w.get(e, 'Home').village ?? 0) === (village.id ?? 0) && lifeStage(w, e) !== 'young') own++;   // los de este pueblo: con los de toda la isla nunca parecía sobrar nada
  const rack = !pending(BUILD.RACK) && (village.rooted || village.huts.length >= 3 || !pending(BUILD.HUT)) && wantsRack(w, village, store, own);
  if (!village.rooted && !rack) return;                              // primero, casas y campo (housing.js). El secadero no espera al campo, pero tampoco le saca madera a las tres primeras casas
  if (!rack && !has(w, village.dock) && !pending(BUILD.DOCK) && village.huts.length >= 3) {      // muelle para pescar
    const s = dockSite(grid, village.center);
    if (s && placePlan(grid, s[0], s[1], BUILD.DOCK, village.id ?? 0)) { (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${voiceOf(village)} ordenó construir un muelle` }); return; }
  }
  if (!rack && has(w, village.dock) && !has(w, village.port) && !village.noPort && !pending(BUILD.DOCK) && village.huts.length >= 4 && countOf(store, 'wood') >= 16) {   // puerto en la costa para comerciar por mar
    const s = dockSite(grid, village.center, 34, true);
    if (!s) village.noPort = true;                                    // tierra adentro: no hay costa cerca
    else if (placePlan(grid, s[0], s[1], BUILD.DOCK, village.id ?? 0)) { (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${voiceOf(village)} ordenó construir un puerto en la costa` }); return; }
  }
  if (!rack && bridgePlan(w, grid, village, tick, store)) return;   // el puente se lleva la misma madera, y puede esperar a que cuelguen la pesca
  const tower = !has(w, village.lookout) && !pending(BUILD.LOOKOUT) && wantsTower(village, tick) && countOf(store, 'wood') >= 10;   // con el susto fresco va antes que nada; si no, cuando no hay otra cosa que hacer
  const want = tower && village.threatUntil > tick ? BUILD.LOOKOUT : rack ? BUILD.RACK : !has(w, village.mill) && !pending(BUILD.MILL) && village.huts.length >= 3 && !(village.millAt && stillCrops(grid, village.millAt)) && grainComing(grid, village, store) ? BUILD.MILL
    : stallOf(w, village) == null && !pending(BUILD.MARKET) && countOf(store, 'wood') >= 12 && wantsMarket(village) ? BUILD.MARKET   // barato, y los que comercian ya lo están necesitando
    : !has(w, village.smithy) && !pending(BUILD.SMITHY) && adults >= 8 && countOf(store, 'stone') >= 15 ? BUILD.SMITHY
    : !has(w, village.healer) && !pending(BUILD.HEALER) && (village.huts.length >= 4 || (village.huts.length >= 2 && [...w.query('Sick')].length > 0)) ? BUILD.HEALER
    : !has(w, village.granary) && !pending(BUILD.GRANARY) && village.huts.length >= 5 && (village.spoiled ?? 0) >= 10 ? BUILD.GRANARY
    : !has(w, village.press) && !pending(BUILD.PRESS) && village.huts.length >= 3 && countOf(store, 'olive') + countOf(store, 'sunseed') >= 6 && countOf(store, 'stone') >= 6 ? BUILD.PRESS : tower ? BUILD.LOOKOUT : 0;   // granero cuando ya se perdió comida
  if (want !== BUILD.RACK && want !== BUILD.MILL && grid.planList.some(i => WORKSHOPS[grid.plan[i]] && grid.planOwner[i] === (village.id ?? 0))) return;   // un taller a la vez (las chozas pendientes no lo frenan; al secadero, que es chico, y al molino, que es el pan de todos, no los frena nada: una torre sin madera lo tuvo un día y medio esperando)
  const kept = want === BUILD.MILL ? freeMill(grid, village) : null, common = want ? null : commonsWant(w, grid, village, store, adults, pending);   // plaza con fogón, colmenar y taberna
  const site = common ? common[1] : kept ?? (want ? hutSite(grid, village, WORKSHOPS[want].kind) : null), kind = common ? common[0] : want;
  if (!site || !placePlan(grid, site[0], site[1], kind, village.id ?? 0)) return;
  if (site.why) (village.whys ??= {})[site[1] * grid.w + site[0]] = site.why;
  (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${voiceOf(village)} ordenó construir ${{ [BUILD.MILL]: 'un molino', [BUILD.SMITHY]: 'una herrería', [BUILD.HEALER]: 'una casa de sanación', [BUILD.GRANARY]: 'un granero para que no se eche a perder la comida', [BUILD.PRESS]: 'una prensa para hacer aceite', [BUILD.LOOKOUT]: 'una torre de vigía', [BUILD.MARKET]: 'un puesto de mercado para los que vienen a comerciar', [BUILD.PLAZA]: 'una plaza con un fogón para juntarse a la noche', [BUILD.APIARY]: 'un colmenar para tener miel', [BUILD.TAVERN]: 'una taberna', [BUILD.RACK]: 'un secadero para que duren el pescado y la carne' }[kind]}${site.why ? `, ${site.why}` : ''}` });
}

// El lugar del molino, guardado desde que hay campo (kept.js). Se busca de nuevo si algo lo arruinó, y se suelta cuando la obra empieza o si el pueblo ya tiene uno.
const MILL_TOWN = 20;
export function keepMill(...args) { return finishSteps(keepMill.parts(...args)); }
keepMill.parts = function* (w, grid, village, tick, people) {
  const id = village.id ?? 0, kept = grid.kept ?? [], L = kept.filter(k => k.v !== id); let at = village.millAt ?? null; grid.kept = L;   // suelto el mío para poder mirar si todavía entra
  if (has(w, village.mill) || grid.planList.some(i => grid.plan[i] === BUILD.MILL && grid.planOwner[i] === id)) at = null;
  else if (at && tick % 600 === 0 && !unplowed(grid, id, at, () => canHut(grid, ...at))) at = null;
  if (!at && !has(w, village.mill) && people >= MILL_TOWN && village.fields?.length && tick % 300 === 0 && !grid.planList.some(i => grid.plan[i] === BUILD.MILL && grid.planOwner[i] === id)) {
    // Si soltó una reserva o levantó el campo para probar, terminar antes de volver a dibujar.
    const first = L.length === kept.length ? yield* hutSite.parts(grid, village, 'mill') : hutSite(grid, village, 'mill');
    const s = first ?? (tick % 900 === 0 ? unplowed(grid, id, null, () => hutSite(grid, village, 'mill')) : null);
    if (s) at = [s[0], s[1]];
  }
  if (at) clearPlot(grid, id, at);
  village.millAt = at; if (at) grid.kept = [...L, { v: id, x: at[0], y: at[1] }];
}
// El pueblo creció y no queda un claro: le ceden al molino un pedazo de su propio campo. Ahí no se siembra más; lo que recién brotó se saca, y lo que está por madurar se espera
// y se cosecha. Había pueblos con 130 de trigo guardado y sin molino hasta el final (v898).
const inPlot = (grid, at, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return x >= at[0] + KEPT[0] - 1 && x <= at[0] + KEPT[1] + 1 && y >= at[1] + KEPT[2] - 1 && y <= at[1] + KEPT[3] + 1; };
function unplowed(grid, id, near, look) {                                // mira el terreno como si el campo del pueblo no estuviera (near: solo el que está ahí)
  const own = grid.farmList.filter(i => grid.farm[i] && fieldOwner(grid, i) === id && (!near || inPlot(grid, near, i))), was = own.map(i => grid.farm[i]);
  for (const i of own) grid.farm[i] = FARM.NONE; grid.takenAt = null;
  const out = look(); own.forEach((i, k) => { grid.farm[i] = was[k]; }); grid.takenAt = null; return out;
}
function clearPlot(grid, id, at) {
  const gone = new Set(grid.farmList.filter(i => inPlot(grid, at, i) && fieldOwner(grid, i) === id && (grid.farm[i] === FARM.ZONED || grid.farm[i] === FARM.TILLED || (grid.farm[i] === FARM.SOWN && grid.growth[i] < 0.5))));
  if (!gone.size) return; for (const i of gone) { grid.farm[i] = FARM.NONE; grid.growth[i] = 0; grid.maker[i] = 0; } grid.farmList = grid.farmList.filter(i => !gone.has(i));
}
const stillCrops = (grid, at) => grid.farmList.some(i => grid.farm[i] >= FARM.SOWN && inPlot(grid, at, i));
function freeMill(grid, village) {
  const at = village.millAt; if (!at) return null;
  grid.kept = (grid.kept ?? []).filter(k => k.v !== (village.id ?? 0)); village.millAt = null;
  if (!canHut(grid, ...at) || [-1, 0, 1].some(a => [-1, 0, 1].some(b => grid.street?.[(at[1] + a) * grid.w + at[0] + b] === 2))) return null;   // le pasó un sendero por encima: buscan otro
  const s = [...at]; s.why = 'al lado del campo, donde ya le habían guardado el lugar'; return s;
}

// ¿Vale la pena un molino? Con trigo guardado, o con el trigal por madurar: si esperan a tener veinte juntos en el almacén, un pueblo grande se lo come en grano antes
// y el molino no llega nunca. Molido y horneado rinde una cuarta parte más.
function grainComing(grid, village, store) {
  if (countOf(store, 'wheat') >= 20) return true;
  let n = 0; for (const i of grid.farmList) if (!grid.crop[i] && (grid.farm[i] === FARM.RIPE || (grid.farm[i] === FARM.SOWN && grid.growth[i] > 0.3)) && fieldOwner(grid, i) === (village.id ?? 0)) n++;
  return n >= 20;                                                        // pedía uno por persona, y a un pueblo de cincuenta con huerta no le llegaba nunca (v898)
}

// Comida que se echa a perder: una vez por día se pierde una parte de lo guardado en el almacén.
// El pescado, la carne y la leche duran poco; las bayas y los huevos algo más; el trigo, las semillas y el pan casi nada.
// Con granero (fresco, seco y sin ratones) se pierde mucho menos.
export const SPOIL = { fish: 0.2, meat: 0.15, milk: 0.25, berries: 0.07, egg: 0.1, bread: 0.03, ...GOOD_SPOIL };
const SPOIL_NAME = { fish: 'pescado', meat: 'carne', milk: 'leche', berries: 'bayas', egg: 'huevos', bread: 'pan', ...GOOD_NAMES };
export function spoilSystem(w, village, tick) {
  if (!village || tick % TICKS_PER_DAY || village.storage == null) return null;
  const inv = w.get(village.storage, 'Inventory'); if (!inv) return null;
  const keep = (village.ice ? 0.12 : has(w, village.granary) ? 0.3 : 1) * potsKeep(inv), acc = (village.spoilAcc ??= {}), lost = [];
  for (const [item, rate] of Object.entries(SPOIL)) {
    const n = inv.items[item] ?? 0; if (!n) continue;
    acc[item] = (acc[item] ?? 0) + n * rate * keep;
    const k = Math.min(n, Math.floor(acc[item])); acc[item] -= k;
    if (k > 0) { inv.items[item] = n - k; lost.push(`${k} de ${SPOIL_NAME[item]}`); village.spoiled = (village.spoiled ?? 0) + k; if (item === 'fish' || isRaw(item)) village.spoiledRaw = (village.spoiledRaw ?? 0) + k; }
  }
  breakPots(inv);
  const total = lost.reduce((a, t) => a + parseInt(t, 10), 0);
  return total >= 6 ? `Se echaron a perder ${lost.join(', ')} en el almacén` : null;
}
