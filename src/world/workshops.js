import { BUILD, placePlan, bigKind } from './build.js';
import { hutSite } from './housing.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { dockSite } from './fishing.js';

// Talleres: el molino hace pan con trigo; la herrería hace hachas, picos y espadas.
export const WORKSHOPS = {
  [BUILD.MILL]: { kind: 'mill', name: 'Molino', key: 'mill' },
  [BUILD.SMITHY]: { kind: 'smithy', name: 'Herrería', key: 'smithy' },
  [BUILD.HEALER]: { kind: 'healer', name: 'Casa de sanación', key: 'healer', list: 'healers' },
};
export const RECIPES = {
  bread: { at: 'mill', label: 'Moliendo trigo', cost: { wheat: 3 }, out: { bread: 2 }, ticks: 120 },
  axe: { at: 'smithy', label: 'Forjando un hacha', cost: { iron: 1, wood: 1 }, out: { axe: 1 }, ticks: 160 },
  pick: { at: 'smithy', label: 'Forjando un pico', cost: { iron: 1, wood: 1 }, out: { pick: 1 }, ticks: 160 },
  raft: { at: 'dock', label: 'Armando una balsa', cost: { wood: 6 }, boat: 'raft', ticks: 200 },
  boat: { at: 'dock', label: 'Construyendo un bote de pesca', cost: { wood: 12, wool: 2 }, boat: 'boat', ticks: 400 },
  cargo: { at: 'port', label: 'Construyendo un barco de carga', cost: { wood: 14 }, boat: 'cargo', ticks: 600 },
};
export const TOOL_FOR = { wood: 'axe', stone: 'pick', iron: 'pick', gold: 'pick' };
export const TOOL_USES = 15;            // golpes antes de romperse
export const TOOL_SPEED = 0.55;         // con herramienta se tarda poco más de la mitad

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

// Qué receta conviene hacer ahora (o null): pan si falta comida buena, herramientas hasta tener una cada dos adultos.
export function wantedRecipe(w, village, store, adults) {
  if (!store) return null;
  if (has(w, village.mill) && countOf(store, 'wheat') >= 6 && countOf(store, 'bread') < adults * 3) return 'bread';
  if (has(w, village.dock)) {                                         // barcos: una balsa, y un bote de pesca (con vela de lana) por muelle
    let rafts = 0, boats = 0, cargo = 0;
    for (const b of w.query('Boat')) {
      const bt = w.get(b, 'Boat');
      if ((bt.village ?? 0) !== (village.id ?? 0)) continue;                // cada aldea cuenta sus barcos
      if (bt.kind === 'raft') rafts++; else if (bt.kind === 'cargo') cargo++; else boats++;
    }
    if (!rafts && countOf(store, 'wood') >= 6) return 'raft';
    if (boats < (village.docks?.length ?? 1) && countOf(store, 'wood') >= 12 && countOf(store, 'wool') >= 2) return 'boat';
    if (!cargo && has(w, village.port) && village.seaTrade && countOf(store, 'wood') >= 18) return 'cargo';   // barco de carga si hay con quién comerciar por mar
  }
  if (has(w, village.smithy) && countOf(store, 'stone') >= 4 && countOf(store, 'wood') >= 2) {
    if (countOf(store, 'axe') < Math.ceil(adults / 3)) return 'axe';
    if (countOf(store, 'pick') < Math.ceil(adults / 4)) return 'pick';
  }
  return null;
}

// Aldea fundada: el líder traza molino y herrería cuando la aldea está lista. Desde cero, lo hace el jugador.
export function workshopSystem(w, grid, village, tick) {
  if (!village || village.auto === false || tick % 600) return;
  const store = w.get(village.storage, 'Inventory');
  let adults = 0; for (const e of w.query('Person', 'Health')) if (lifeStage(w, e) !== 'young') adults++;
  const pending = k => grid.planList.some(i => grid.plan[i] === k && grid.planOwner[i] === (village.id ?? 0));
  if (!has(w, village.dock) && !pending(BUILD.DOCK) && village.huts.length >= 3) {      // muelle para pescar
    const s = dockSite(grid, village.center);
    if (s && placePlan(grid, s[0], s[1], BUILD.DOCK, village.id ?? 0)) { (village.log ??= []).push({ day: Math.floor(tick / 2400) + 1, text: 'El líder ordenó construir un muelle' }); return; }
  }
  if (has(w, village.dock) && !has(w, village.port) && !village.noPort && !pending(BUILD.DOCK) && village.huts.length >= 4 && countOf(store, 'wood') >= 16) {   // puerto en la costa para comerciar por mar
    const s = dockSite(grid, village.center, 34, true);
    if (!s) village.noPort = true;                                    // tierra adentro: no hay costa cerca
    else if (placePlan(grid, s[0], s[1], BUILD.DOCK, village.id ?? 0)) { (village.log ??= []).push({ day: Math.floor(tick / 2400) + 1, text: 'El líder ordenó construir un puerto en la costa' }); return; }
  }
  const want = !has(w, village.mill) && !pending(BUILD.MILL) && village.huts.length >= 3 && countOf(store, 'wheat') >= 20 ? BUILD.MILL
    : !has(w, village.smithy) && !pending(BUILD.SMITHY) && adults >= 8 && countOf(store, 'stone') >= 15 ? BUILD.SMITHY
    : !has(w, village.healer) && !pending(BUILD.HEALER) && (village.huts.length >= 4 || [...w.query('Sick')].length > 0) ? BUILD.HEALER : 0;
  if (!want || grid.planList.some(i => bigKind(grid.plan[i]) && grid.planOwner[i] === (village.id ?? 0))) return;
  const site = hutSite(grid, village.center);
  if (site && placePlan(grid, site[0], site[1], want, village.id ?? 0)) (village.log ??= []).push({ day: Math.floor(tick / 2400) + 1, text: `El líder ordenó construir ${{ [BUILD.MILL]: 'un molino', [BUILD.SMITHY]: 'una herrería', [BUILD.HEALER]: 'una casa de sanación' }[want]}` });
}
