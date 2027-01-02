import { isBeing, newBrain, newHealth, newMover, newNeeds, whileSaving } from '../world/being.js';
import { Store } from './ecs.js';
import { restBrain } from '../world/soul.js';
import { lakeLevels, restoreLevels } from '../world/lakes.js';
import { packCritters, unpackCritters } from '../world/critter-life.js';
import { packMounds, packHives, packLoose } from '../world/termites.js';
import { packSwarms } from '../world/swarms.js';
import { YEAR_DAYS } from './calendar.js?v=950';
import { changeYear } from './year-change.js?v=950';
import { packBugs, unpackBugs } from '../world/insect-life.js';
// Guardar y cargar partida: todo el estado en un objeto JSON (los arreglos numéricos van en base64).
// SAVE_FORMAT es el formato del archivo, NO la versión del juego: no se toca al numerar una versión. Si se cambia, dejan de abrir todas las partidas
// guardadas (pasó en la v489 y en la v535, por un script que cambiaba todos los números). Si un día cambia de verdad, el viejo se queda en READS.
export const SAVE_FORMAT = 489;
const READS = new Set([SAVE_FORMAT, 1, 533, 535]);                       // 1: hasta la v488; 535: de la v535 a la v539. Es siempre el mismo formato

const TYPES = { Float32Array, Uint8Array, Uint16Array, Int16Array, Int32Array, Uint32Array };
function packArray(a) {
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { $t: a.constructor.name, b64: btoa(s) };
}
function unpackArray({ $t, b64 }) {
  const s = atob(b64), bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return new TYPES[$t](bytes.buffer);
}

// Lo que se guarda de la cuadrícula; lo demás (reservas, corrales) se recalcula al cargar.
const GRID_ARRAYS = ['grass', 'berries', 'bush', 'blocked', 'farm', 'growth', 'built', 'plan', 'planHave', 'usedUntil', 'tree', 'treeCutUntil', 'cleared', 'planted', 'fish', 'wear', 'road', 'ore', 'oreLeft', 'quarry', 'lava', 'lavaHeat', 'basalt', 'ash', 'fertile', 'quench', 'flower', 'nectar', 'burnt', 'snag', 'fruit', 'fallen', 'herb', 'crop', 'pollen', 'maker', 'planOwner'];
const GRID_LISTS = ['laid', 'bushList', 'farmList', 'planList', 'oreList', 'lavaList', 'volcanoes', 'caves', 'hives', 'anthills', 'burrows', 'bearDens', 'swallowNests', 'rubs', 'claws', 'sowNests', 'apeNests', 'bigSteps', 'bigVisit', 'filled', 'sunned', 'tidied', 'coalMines', 'coalLaid', 'bushRoom', 'swept', 'craters', 'cracks', 'clayPits', 'rills', 'stubs', 'torn', 'deserted', 'lastTown', 'lore', 'ghosts', 'looseTermites', 'webs', 'weedHand', 'bareNests', 'looseSwarms', 'plague', 'zombies', 'tox', 'byHand', 'naveLog', 'wrecks', 'bridges', 'snares', 'wrapped', 'rootKnots', 'nutCaches', 'fairyRings', 'fairyGifts', 'fairyLuck', 'dragonGifts', 'hungFungi', 'troughs'];
const WEATHER = ['weather', 'hot', 'sun', 'dryDays', 'storm'];
// Al reabrir el mundo vuelve a decidir, pero sigue en el mismo instante. A diferencia de
// revivir o mutar, conserva el susto, la alarma, la bronca y lo que acababa de ver u oír.
function saveBrain(b) {
  const out = restBrain(b);
  // Al abrir vuelve a elegir su tarea. Conserva el objetivo, sin dar por hecho lo que estaba intentando.
  if (b.plan) out.plan = { ...b.plan, steps: [...b.plan.steps], on: false, base: undefined };
  for (const k of ['shook', 'alarm', 'ire', 'aware', 'retreat', 'call']) if (b[k] != null) out[k] = b[k];
  if (b.job?.type === 'Craft' && b.job.paid && !b.job.done) out.took = { st: b.job.st, n: b.job.paid, whose: b.job.whose };   // lo que había sacado del almacén para el taller: al abrir vuelve a su lugar (se perdía)
  return out;
}
// Datos de cada entidad que dependen de la tarea en curso: se vacían y la IA vuelve a decidir.
// En el aire, solo sigue colgado el que lleva el dragón (world/dragon.js); los demás, al abrir, ya están en el suelo.
const TRANSIENT = { Brain: saveBrain, Mover: m => ({ path: [], run: false, ...(m.aloft?.by === 'dragon' || m.aloft?.by === 'camazotz' ? { aloft: { ...m.aloft } } : null) }),
  Boat: b => ({ ...b, crew: null, hands: null, trip: null, path: [], moving: false }), Sick: s => ({ ...s, doctor: null }) };

const SHAPES = { Brain: newBrain, Mover: newMover, Health: newHealth, Needs: newNeeds };
export function serialize({ params, map, grid, world, clock, stats, village }) {
  const stores = {}, critters = world.stores.get('Critter') ?? new Map();
  for (const [name, store] of world.stores) {
    if (name === 'Critter') continue;                                   // las criaturas chicas se guardan con su cuerpo (critters), con su vida y su mente
    const fix = TRANSIENT[name];
    stores[name] = [...store].filter(([id]) => !critters.has(id)).map(([id, data]) => [id, fix ? fix(data) : data]);
  }
  return {
    v: SAVE_FORMAT, savedAt: new Date().toISOString(), params, tick: clock.tick, yearDays: YEAR_DAYS,
    map: { W: map.W, H: map.H, seed: map.seed, elev: packArray(map.elev), moist: packArray(map.moist), volcanoes: grid.volcanoes ?? map.volcanoes ?? [], groves: map.groves ?? [], painted: map.painted && packArray(map.painted), rad: map.rad && packArray(map.rad), radDays: map.radDays && packArray(map.radDays), wild: map.wild && packArray(map.wild) },
    grid: Object.fromEntries([...GRID_ARRAYS.filter(k => grid[k]).map(k => [k, packArray(grid[k])]), ...WEATHER.map(k => [k, grid[k]]),
      ...GRID_LISTS.map(k => [k, k === 'anthills' ? packMounds(grid) : k === 'looseTermites' ? packLoose(grid) : k === 'hives' ? packHives(grid) : k === 'looseSwarms' ? packSwarms(grid) : grid[k]])]),
    world: { nextId: world.nextId, stores }, lakes: lakeLevels(grid), critters: packCritters(grid), bugs: packBugs(grid),   // patos, ranas, búhos... con sus parejas y crías
    stats, village: village && { ...village },   // chozas, centro, líder, aprobación y noticias
  };
}

// Hasta la v215 algunos animales tenían nombres regionales. En una partida vieja quedan en los recuerdos, los gustos,
// las causas de muerte y la crónica: al cargarla pasan al nombre de ahora (en claves y en textos).
const OLD_NAMES = [[/yacarecit/gi, 'cocodrilit'], [/yaguaretés/gi, 'jaguares'], [/yaguareté/gi, 'jaguar'], [/yacaré/gi, 'cocodrilo'], [/mojarra/gi, 'carpa'], [/tararira/gi, 'trucha'],
  [/jurel/gi, 'caballa'], [/garza mora/gi, 'garza'], [/garzas moras/gi, 'garzas']];
const renameText = s => OLD_NAMES.reduce((t, [re, to]) => t.replace(re, m => (m[0] === m[0].toLowerCase() ? to : to[0].toUpperCase() + to.slice(1))), s);
function renameOld(v) {
  if (typeof v === 'string') return v.length > 2000 ? v : renameText(v);   // los largos son arreglos numéricos en base64
  if (Array.isArray(v)) return v.map(renameOld);
  if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [renameText(k), k === 'name' || k === 'b64' ? x : renameOld(x)]));
  return v;
}

// Devuelve las piezas para que main.js arme el juego: map (sin clasificar), un aplicador para la cuadrícula y el mundo.
export function deserialize(save, World) {
  if (!READS.has(save?.v)) throw new Error('Archivo de partida no válido o de otra versión');
  // Los nombres regionales son anteriores al formato 489 y al cambio de calendario.
  // No reescribir nombres propios, textos ni datos binarios de mundos modernos.
  if (save.v === 1 && save.yearDays == null) save = renameOld(save);
  save = changeYear(save);
  const map = { W: save.map.W, H: save.map.H, seed: save.map.seed, elev: unpackArray(save.map.elev), moist: unpackArray(save.map.moist), volcanoes: save.map.volcanoes ?? [], groves: save.map.groves ?? [], painted: save.map.painted ? unpackArray(save.map.painted) : null, rad: save.map.rad ? unpackArray(save.map.rad) : null, radDays: save.map.radDays ? unpackArray(save.map.radDays) : null, wild: save.map.wild ? unpackArray(save.map.wild) : null,
    bio: new Uint8Array(save.map.W * save.map.H), stats: null };
  const world = new World();
  world.nextId = save.world.nextId;
  for (const [name, rows] of Object.entries(save.world.stores)) world.stores.set(name, new Store(SHAPES[name] ? rows.map(([id, d]) => [id, SHAPES[name](d)]) : rows));   // todos con la misma forma (being.js)
  for (const [id, p] of [...world.stores.get('Position') ?? []]) if (p.x == null || p.y == null) for (const s of world.stores.values()) s.delete(id);   // los restos de una golondrina que se perdió persiguiendo una mosca sin lugar (hasta la v816)
  for (const inv of world.stores.get('Inventory')?.values() ?? []) inv.cap ??= Infinity;   // JSON no guarda Infinity (queda null): sin esto el almacén no aceptaba nada más después de cargar
  for (const [e, b] of save.world.stores.Brain ?? []) if (b?.took) {
    const { st, n, whose } = b.took, inv = world.get(st, 'Inventory'), B = world.get(e, 'Brain'); delete B.took; if (!inv) continue;
    for (const k in n) inv.items[k] = (inv.items[k] ?? 0) + n[k];
    const v = whose && [save.village, ...(save.village?.rivals ?? []), ...(save.village?.colonies ?? [])].find(t => t?.storage === st); if (v?.own) for (const o in whose) if (v.own[o]) v.own[o].g.wheat = (v.own[o].g.wheat ?? 0) + whose[o];
  }
  const applyGrid = grid => {
    for (const k of GRID_ARRAYS) if (save.grid[k]) grid[k] = unpackArray(save.grid[k]);   // partidas viejas: sin peces
    for (const k of GRID_LISTS) if (save.grid[k]) grid[k] = save.grid[k];
    for (const k of WEATHER) if (save.grid[k] !== undefined) grid[k] = save.grid[k];   // también false, 0 y una tormenta ya terminada
    grid.buildVersion = (grid.buildVersion ?? 0) + 1; grid.treeVersion = (grid.treeVersion ?? 0) + 1;
    restoreLevels(grid, save.lakes);
    if (save.critters) unpackCritters(grid, save.critters);            // partidas viejas: el mundo vuelve a arrancar con algunas
    if (save.bugs) unpackBugs(grid, save.bugs);                        // saltamontes, mariposas, huevos y moscas
    grid.farmReserved.clear(); grid.planReserved.clear(); grid.tamers = 0;
  };
  return { params: save.params, tick: save.tick, map, world, applyGrid, stats: save.stats, village: save.village };
}

// La partida en texto. Si algo del mundo quedó apuntando a un animal vivo que a su vez apunta de vuelta (una pareja), JSON no
// puede escribirlo y se perdía el guardado entero, sin aviso (v434). Se saca solo ese dato y se guarda todo lo demás.
export const toText = data => whileSaving(() => write(data));
function write(data) {
  try { return JSON.stringify(data); } catch (err) {
    if (!(err instanceof TypeError)) throw err;
    const cut = loops(data);
    console.warn('Guardado: se sacaron vueltas en', [...cut.values()].flatMap(m => [...m.values()]).slice(0, 5));
    return JSON.stringify(data, function (k, v) { return cut.get(this)?.has(k) ? undefined : v; });
  }
}
// Los datos que cierran una vuelta: Map(objeto -> Map(clave -> camino)). Pasa una sola vez por cada objeto.
function loops(root) {
  const open = new Set(), done = new Set(), cut = new Map();
  const walk = (o, path) => {
    open.add(o);
    for (const k of Object.keys(o)) {
      const v = isBeing(o[k]) ? o[k].toJSON() : o[k];
      if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || done.has(v)) continue;
      if (open.has(v)) (cut.get(o) ?? cut.set(o, new Map()).get(o)).set(k, `${path}.${k}`);
      else walk(v, `${path}.${k}`);
    }
    open.delete(o); done.add(o);
  };
  walk(root, '');
  return cut;
}

// Guardado en el navegador (solo para quien juega en este navegador). Puede fallar: modo privado, sin espacio.
export const KEYS = { manual: 'simuladorbox.partida', auto: 'simuladorbox.auto' };
export function store(key, data) {
  try { localStorage.setItem(key, toText(data)); return true; } catch { return false; }
}
export function fetchSaved(key) {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch { return null; }
}
