import { dangerAt } from './danger.js';
import { B } from './biomes.js';
import { FARM } from './farm.js';
import { GOOD_NAMES } from '../data/harvest.js';
import { cutTree, inOrchard, leaveGap } from './trees.js';
import { ROAD } from './roads.js';
import { onCave, onRock } from './ground.js';
import { canQuarry } from './quarry.js?v=949';

// Construcciones de una casilla: cercas, muros y puertas.
// Un plano (plan) espera materiales; cuando los tiene, un aldeano lo construye.
export const BUILD = { NONE: 0, FENCE: 1, WALL: 2, GATE: 3, HUT: 4, BARRACKS: 5, MILL: 6, SMITHY: 7, DOCK: 8, HEALER: 9, ROAD: 10, PALISADE: 11, GRANARY: 12, APIARY: 13, PLAZA: 14, TAVERN: 15, PRESS: 16, LOOKOUT: 17, BRIDGE: 18, RACK: 20, MARKET: 19, CASTLE: 21, TROUGH: 22, MANGER: 23 };   // (22 y 23: el bebedero y el comedero del corral, world/troughs.js)
// Obras grandes (3x3, la plaza o el muelle) que pasan a ser edificios; el camino de piedra no.
// Las casillas empedradas de una plaza terminada quedan marcadas con PLAZA en built (se camina por encima).
export const bigKind = k => (k >= BUILD.HUT && k <= BUILD.HEALER) || (k >= BUILD.GRANARY && k <= BUILD.LOOKOUT) || k === BUILD.RACK || k === BUILD.MARKET || k === BUILD.CASTLE;
export const KINDS = {
  [BUILD.FENCE]: { name: 'Cerca', art: 'una', item: 'wood', need: 1, ticks: 30 },
  [BUILD.WALL]: { name: 'Muro', art: 'un', item: 'stone', need: 2, ticks: 60 },
  [BUILD.GATE]: { name: 'Puerta', art: 'una', item: 'wood', need: 2, ticks: 40 },
  [BUILD.HUT]: { name: 'Choza', art: 'una', item: 'wood', need: 6, ticks: 240 },
  [BUILD.BARRACKS]: { name: 'Cuartel', art: 'un', item: 'wood', need: 10, ticks: 360 },
  [BUILD.MILL]: { name: 'Molino', art: 'un', item: 'wood', need: 12, ticks: 400 },
  [BUILD.SMITHY]: { name: 'Herrería', art: 'una', item: 'stone', need: 10, ticks: 450 },
  [BUILD.DOCK]: { name: 'Muelle', art: 'un', item: 'wood', need: 8, ticks: 300 },
  [BUILD.HEALER]: { name: 'Casa de sanación', art: 'una', item: 'wood', need: 10, ticks: 360 },
  [BUILD.PALISADE]: { name: 'Empalizada', art: 'una', item: 'wood', need: 1, ticks: 35 },
  [BUILD.GRANARY]: { name: 'Granero', art: 'un', item: 'wood', need: 14, ticks: 380 },
  [BUILD.ROAD]: { name: 'Camino de piedra', art: 'un', item: 'stone', need: 1, ticks: 25 },
  [BUILD.APIARY]: { name: 'Colmenar', art: 'un', item: 'wood', need: 6, ticks: 260 },
  [BUILD.PLAZA]: { name: 'Plaza con fogón', art: 'una', item: 'stone', need: 8, ticks: 320 },
  [BUILD.TAVERN]: { name: 'Taberna', art: 'una', item: 'wood', need: 14, ticks: 420 },
  [BUILD.PRESS]: { name: 'Prensa de aceite', art: 'una', item: 'stone', need: 10, ticks: 380 },
  [BUILD.LOOKOUT]: { name: 'Torre de vigía', art: 'una', item: 'wood', need: 10, ticks: 380 },
  [BUILD.RACK]: { name: 'Secadero', art: 'un', item: 'wood', need: 5, ticks: 200 },
  [BUILD.MARKET]: { name: 'Puesto de mercado', art: 'un', item: 'wood', need: 8, ticks: 300 },
  [BUILD.TROUGH]: { name: 'Bebedero', art: 'un', item: 'wood', need: 3, ticks: 90 },
  [BUILD.MANGER]: { name: 'Comedero', art: 'un', item: 'wood', need: 3, ticks: 90 },
  [BUILD.CASTLE]: { name: 'Castillo', art: 'un', item: 'stone', need: 30, ticks: 900 },   // la casa de quien guía (castle.js)
  [BUILD.BRIDGE]: { name: 'Puente', art: 'un', item: 'wood', need: 2, ticks: 90 },   // por casilla de agua (bridge.js)
};
export const ITEM_NAMES = { uhorn: 'cuernos de unicornio', honey: 'miel', berries: 'bayas', wheat: 'trigo', seeds: 'semillas', wood: 'madera', stone: 'piedra', milk: 'leche', meat: 'carne', hide: 'cuero', bones: 'huesos', wool: 'lana', egg: 'huevos', bread: 'pan', axe: 'hachas', pick: 'picos', saxe: 'hachas de piedra', spick: 'picos de piedra', fish: 'pescado', iron: 'hierro', gold: 'oro', coin: 'monedas', obsidian: 'obsidiana', clay: 'barro', rawpot: 'vasijas secándose', pot: 'vasijas', rawbrick: 'ladrillos secándose', brick: 'ladrillos', coal: 'carbón', mead: 'hidromiel', beer: 'cerveza', spear: 'lanzas', knife: 'cuchillos', cord: 'cuerda', bow: 'arcos', arrow: 'flechas', net: 'redes', rod: 'cañas de pescar', basket: 'cestas', hoe: 'azadas de piedra', bhoe: 'azadas de hueso', whoe: 'azadas de madera', ihoe: 'azadas de hierro', fat: 'grasa', feather: 'plumas', coat: 'abrigos', lamp: 'lámparas de grasa', ...GOOD_NAMES };

// Recursos naturales. El árbol talado rebrota; la piedra y los minerales salen de rocas, vetas y sierra que se ven, y no vuelven (quarry.js).
export const RESOURCES = {
  wood: { amount: 4, ticks: 50, label: 'Talando árboles' },
  stone: { ore: 1, amount: 2, ticks: 70, label: 'Picando piedra' },
  iron: { ore: 2, amount: 2, ticks: 100, label: 'Picando hierro' },
  gold: { ore: 3, amount: 1, ticks: 120, label: 'Buscando oro' },
  obsidian: { ore: 4, amount: 1, ticks: 90, label: 'Picando obsidiana' },
  coal: { ore: 5, amount: 2, ticks: 110, label: 'Sacando carbón' },   // solo desde una mina (coal-mine.js)
};

export function initBuild(grid) {
  const n = grid.w * grid.h;
  grid.built = new Uint8Array(n);         // construcción terminada
  grid.plan = new Uint8Array(n);          // plano pendiente
  grid.planHave = new Uint8Array(n);      // materiales ya entregados al plano
  grid.planList = [];
  grid.planReserved = new Map();          // casilla -> aldeano que la construye
  grid.planOwner = new Uint8Array(n);     // qué aldea trazó el plano (0 = la del jugador)
  grid.usedUntil = new Float32Array(n);   // tick en que vuelve a haber madera o piedra
  grid.buildVersion = 0;                  // cambia cada vez que se levanta o derriba algo (corrales)
  grid.pens = []; grid.ranch = { hungry: [], hay: [], milkable: [], shearable: [], eggs: [], chickens: 0, cull: [], room: false };
}

// Bloquea el paso: cercas y muros siempre; puertas solo a quien no sabe abrirlas.
export const blocks = (grid, i, gates) => {
  const b = grid.built[i];
  return b === BUILD.FENCE || b === BUILD.WALL || b === BUILD.PALISADE || (b === BUILD.GATE && !gates);
};

// La vista previa consulta las mismas condiciones que el plano, sin reservar ni reemplazar nada.
export function planObstacle(grid, x, y, kind) {
  if (!grid.inside(x, y)) return 'outside';
  const i = y * grid.w + x;
  if (kind === BUILD.BRIDGE) {
    if (!waterTile(grid, x, y)) return 'land';
  } else {
    if (!grid.terrainPassable(x, y)) return grid.map.bio[i] < B.beach ? 'water' : 'terrain';
    if (grid.built[i] === BUILD.BRIDGE) return 'bridge';
    if (onCave(grid, x, y)) return 'cave';
    if (kind !== BUILD.ROAD && onRock(grid, x, y)) return 'rock';
  }
  if (grid.blocked[i]) return 'building';
  if (grid.farm[i] !== FARM.NONE) return 'farm';
  if (grid.built[i] === kind || (kind === BUILD.ROAD && grid.road[i] === ROAD.STONE)) return 'placed';
  if (grid.plan[i] === kind) return 'planned';
  return null;
}

export function placePlan(grid, x, y, kind, owner = 0) {
  if (planObstacle(grid, x, y, kind)) return false;
  const i = y * grid.w + x;
  const upgrade = grid.built[i] === BUILD.PALISADE && kind === BUILD.WALL;    // la empalizada sigue en pie hasta que esté el muro
  if (grid.built[i] && !upgrade) { grid.built[i] = BUILD.NONE; grid.buildVersion++; }   // reemplazar: se derriba lo anterior
  if (!grid.plan[i]) grid.planList.push(i);
  else grid.planReserved.delete(i);                                  // otro plano en su lugar
  grid.plan[i] = kind; grid.planHave[i] = 0; grid.planOwner[i] = owner;
  return true;
}

// El puente que pasa por la casilla i (bridge.js): va sobre el agua, y se saca entero.
const waterTile = (grid, x, y) => grid.inside(x, y) && grid.map.bio[y * grid.w + x] < B.beach;
export function bridgeOf(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0;
  return (grid.bridges ?? []).find(b => { const k = (x - b.x) * b.dx + (y - b.y) * b.dy; return k >= 1 && k <= b.n && b.x + b.dx * k === x && b.y + b.dy * k === y; }) ?? null;
}

// Quita planos, construcciones y zonas de granja de una casilla.
export function demolish(grid, x, y) {
  if (!grid.inside(x, y)) return;
  const i = y * grid.w + x, br = grid.built[i] === BUILD.BRIDGE || grid.plan[i] === BUILD.BRIDGE ? bridgeOf(grid, i) : null;
  if (br) { grid.bridges = grid.bridges.filter(b => b !== br); for (let k = 1; k <= br.n; k++) demolish(grid, br.x + br.dx * k, br.y + br.dy * k); return; }
  if (grid.built[i]) { grid.built[i] = BUILD.NONE; grid.buildVersion++; }
  if (grid.road[i] === ROAD.STONE) { grid.road[i] = ROAD.NONE; grid.wear[i] = 0; }
  if (grid.plan[i]) { grid.plan[i] = 0; grid.planList.splice(grid.planList.indexOf(i), 1); grid.planReserved.delete(i); }
  if (grid.farm[i]) { grid.farm[i] = FARM.NONE; grid.farmList.splice(grid.farmList.indexOf(i), 1); grid.farmReserved.delete(i); }
}

export function finishPlan(grid, i) {
  if (grid.maker) grid.maker[i] = grid.planOwner[i] + 1;                       // da tierra a quien lo hizo (claimLand, townplan.js)
  if (grid.plan[i] === BUILD.ROAD) { grid.road[i] = ROAD.STONE; grid.wear[i] = 0; grid.grass[i] = 0; }   // el camino no ocupa la casilla
  else {
    grid.built[i] = grid.plan[i]; grid.buildVersion++;
    if (bigKind(grid.plan[i])) (grid.newHuts ??= []).push(i);   // la aldea la convierte en vivienda
  }
  if (cutTree(grid, i, 0)) leaveGap(grid, i, grid.tickNow ?? 0);                     // la obra ocupa la casilla: el árbol se tala
  grid.plan[i] = 0; grid.planHave[i] = 0;
  const k = grid.planList.indexOf(i);
  if (k >= 0) grid.planList.splice(k, 1);
  grid.planReserved.delete(i);
}

// Planos que quedaron bajo el agua o sobre roca se pierden.
export function buildSystem(grid, tick) {
  if (tick % 50) return;
  for (let k = grid.planList.length - 1; k >= 0; k--) {
    const i = grid.planList[k];
    if (grid.plan[i] === BUILD.BRIDGE) { if (!bridgeOf(grid, i) || !waterTile(grid, i % grid.w, (i / grid.w) | 0)) { grid.plan[i] = 0; grid.planList.splice(k, 1); grid.planReserved.delete(i); } continue; }
    if (!grid.terrainPassable(i % grid.w, (i / grid.w) | 0) || (grid.plan[i] !== BUILD.ROAD && onRock(grid, i % grid.w, (i / grid.w) | 0))) demolish(grid, i % grid.w, (i / grid.w) | 0);
  }
  for (let i = 0; i < grid.built.length; i++) if (grid.built[i] && grid.built[i] !== BUILD.BRIDGE && !grid.terrainPassable(i % grid.w, (i / grid.w) | 0)) { grid.built[i] = 0; grid.buildVersion++; }
}

// Material que todavía piden los planos.
export function demand(grid, item, village = null) {
  let n = 0, vid = village?.id ?? 0;
  for (const i of grid.planList) { const k = KINDS[grid.plan[i]]; if (k.item === item && grid.planOwner[i] === vid) n += k.need - grid.planHave[i]; }
  return n + (village?.upgradeNeed?.[item] ?? 0);                     // más lo que pide la mejora de una casa
}

// Casilla con madera o piedra disponible más cercana.
// ¿Hay un edificio a 2 casillas? (un árbol ahí es peligro de incendio para la casa)
function nearHouse(grid, x, y) {
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!(dx || dy) || !grid.inside(tx, ty)) continue;
    const j = ty * grid.w + tx, k = grid.built[j] || grid.plan[j];
    if (grid.blocked[j] && !grid.tree[j] && grid.terrainPassable(tx, ty)) return true;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && (k === BUILD.PALISADE || k === BUILD.WALL)) return true;   // franja limpia junto a la muralla: para ver quién viene y que nadie trepe
  }
  return false;
}
export function findResource(grid, item, x, y, tick, maxDist = 45, bar = null) {   // bar: cuánto le cuesta ir a esa casilla por ser de otro reino (claims.js)
  const res = RESOURCES[item], r = maxDist;
  const fruit = item === 'wood' ? grid.plantK : null;                // los frutales dan todos los años: a esos no se los tala si hay otro
  const hives = item === 'wood' && grid.hives?.length ? new Set(grid.hives.map(h => h.y * grid.w + h.x)) : null;   // los árboles con panal, mejor no
  let best = -1, bd = Infinity;
  for (let ty = Math.max(0, y - r); ty <= Math.min(grid.h - 1, y + r); ty++) {
    for (let tx = Math.max(0, x - r); tx <= Math.min(grid.w - 1, x + r); tx++) {
      const i = ty * grid.w + tx;
      const ore = res.ore && grid.ore?.[i] === res.ore;              // yacimiento: roca suelta, hierro u oro
      const ok = item === 'wood' ? grid.tree[i] : ore || item === 'stone';   // madera: solo donde hay un árbol en pie
      if (!ok || grid.usedUntil[i] > tick || grid.built[i] || grid.plan[i]) continue;
      let d = Math.hypot(tx - x, ty - y) - (ore ? 6 : 0) + dangerAt(grid, tx, ty, tick);   // las rocas sueltas quedan a mano; donde hubo lobos, mejor no
      if (item === 'wood' && nearHouse(grid, tx, ty)) d -= 8;          // cortafuegos: primero los árboles pegados a las casas
      if (hives?.has(i)) d += 30;
      if (fruit?.[i]) { if (inOrchard(grid, i)) continue; d += 30; }
      if (bar && d < bd) { const far = bar(i); if (far) d += far; }
      if (d < bd && (ore || item === 'wood' || canQuarry(grid, i))) { bd = d; best = i; }   // sin rocas sueltas a mano, la sierra: solo donde le queda piedra
    }
  }
  return best;
}

// Ya no se usa: la piedra no vuelve. Queda para que un villager-jobs.js de la v303 guardado en el navegador no rompa la carga (se puede borrar en unas versiones).
export const regrowTicks = () => 14400;
