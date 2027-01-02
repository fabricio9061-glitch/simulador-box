import { holdPose, posed } from './pose.js?v=949';
import { airborne, airOf } from '../world/bird-haul.js';
import { overFire } from '../world/fire-ring.js';
import { recall } from './rig-kit.js?v=949';
import { RACE_ARMS } from '../data/race-arms.js?v=949';
import { lancer } from '../world/armed.js';
import { applyWrithe, fitOf, paintedH, writheAt } from './writhe.js?v=949';
import { stature } from '../world/mutagen.js?v=949';
import { woundOf } from '../world/bite-wound.js';
import { crossing } from '../ai/doorway.js?v=949';
import { drawDoor } from './doorways.js?v=949';
import { RECIPES } from '../world/workshops.js?v=949';
import { toxLook, zombieLook } from '../world/mad.js';
import { halfX } from '../world/frenzy.js';
import { mindOf } from '../ai/mind.js';
import { bladeOf, gripBy, gripOn } from '../world/clinch.js?v=949';
import { pickFolk } from './gestures.js?v=949';
import { biteOf, fed } from './zombie-acts.js?v=949';
import { behind, flush, hanging, overlay, start } from './embrace.js?v=949';
import { PIP } from '../world/hatching.js';
import { sinkIn, openShell, drawHatch } from './hatch-art.js?v=949';
import { laden } from '../world/motherhood.js?v=949';
import { emerging, wetCoat, wetness, wetGround, drawSwaddled } from './birth-art.js?v=949';
import { hourOf } from '../core/calendar.js?v=949';
import { SHIELD } from '../world/shield.js';
import { MOLTS, coatColor } from '../world/winter-coat.js';
import { B } from '../world/biomes.js';
import { drawAlien } from './alien-camp.js?v=949';
import { drawPack, drawRise } from './race-start.js?v=949';
import { drawLean } from './lean-to.js?v=949';
import { drawNeander } from './neander-camp.js?v=949';
import { drawOrc } from './orc-camp.js?v=949';
import { DESK, FLOOR, RAIL, STAND, drawTownArt } from './race-town.js?v=949';
import { isCivic } from '../data/race-town.js?v=949';
import { drawElf } from './elf-grove.js?v=949';
import { drawDwarf } from './dwarf-camp.js?v=949';
import { drawIgloo, drawCache, drawTow, drawUmiak, umiakRock } from './ice-camp.js?v=949';
import { drawBonds } from './bonds.js?v=949';
import { rideOf, drawOar, holdOar, againOar } from './rowing.js?v=949';
import { iceSeen } from './ice-isle.js?v=949';
import { markOf, marked } from './marks.js?v=949';
import { wetAt as inWater } from '../world/anywhere.js';
import { SWING } from '../world/brawl.js?v=949';
import { STRIKE } from '../world/melee.js?v=949';
import { vnoise, bayer } from './noise.js';
import { spreadOut } from './spread.js';
import { halfLong } from '../world/bodies-apart.js';
import { drawCave } from './caves.js?v=949';
import { drawMine } from './mine.js?v=949';
import { fareOf, farFare } from './mouthful.js?v=949';
import { drawOtter } from './otter-art.js?v=949';
import { drawBearDen } from './bear-den.js?v=949';
import { fruitLevel } from '../world/harvest.js';
import { settings } from '../core/settings.js?v=949';
import { drawBorders } from './borders.js?v=949';
import { drawBridges } from './bridge.js?v=949';
import { drawWallPiece, GROUND } from './walls.js?v=949';
import { handOn } from '../world/gate-swing.js?v=949';
import { drawFields, cropItems, drawCrop } from './farms.js?v=949';
import { TICKS_PER_DAY } from '../core/time.js';
import { drawHoneyDrip } from './insects.js?v=949';
import { TILE } from './terrain-render.js?v=949';
import { drawSnares, drawSilkShots, drawCocoon, drawStrands } from './snares.js?v=949';
import { KINDS, bigKind } from '../world/build.js';
import { SPECIES } from '../data/species.js';
import { isSnake } from '../data/snake-kinds.js?v=949';
import { lifeStage } from '../entities/spawn.js';
import { tallOf, hurtOn } from './other.js?v=949';
import { kidSize } from '../data/kid-size.js';
import { particles, burst, beams } from '../core/fx.js';
import { animalFrame, hasAnimalHD, ANIMAL_W, ANIMAL_H } from './hd-animals.js';
import { animalRig, walkPhase, rigSweep } from './rig.js?v=949';
import { beastBody, beastFrame, bodyState as beastState, hasBody, hipOf, mouthAt, swimCut } from './beasts.js?v=949';
import { dart, ease, fadeRows, lift, ripples, strikeWash, wadeRows } from './wade.js?v=949';
import { snakeShadow } from './snake-body.js?v=949';
import { bodyState } from '../ai/vitality.js';
import { drawAtomic } from './atomic-breath.js?v=949';
import { panting, shivering } from '../ai/herd.js';
import { foliage, isBare, treeFrame, shadowFrame, stumpFrame, stumpSize, saplingFrame, youngFrame, snagFrame, fallenSnagFrame, fallenCactusFrame, berryBushFrame, burntBushFrame, tornBushFrame, burningBush, burningTree, half, VARIANTS } from './plants.js?v=949';
import { GOOD_COLOR } from '../data/harvest.js';
import { CROWDED, humanCrowd, humanFar, humanRig, startCrowd } from './rig-human.js?v=949';
import { dressed } from './realm-cloth.js?v=949';
import { drawFlag } from './flags.js?v=949';
import { drawWreck } from './mothership.js?v=949';
import { pxOval, HD_Z, BODY, BODY_FAR } from './hd.js';
import { drawGrip, drawRootGround } from './roots.js?v=949';
import { drawFurrows, drawMound } from './burrow-art.js?v=949';
import { bearerOf, heldBy, heldLook } from '../world/carry.js?v=949';
import { framed, skin } from './build-kit.js?v=949';
import { layFlat } from '../world/race-remains.js';
import { hallFrame, buildingFrame, houseFrame, CHIMNEY, SMITHY_CHIMNEY, TAVERN_CHIMNEY, LOOKOUT_AT, STALL_AT } from './houses.js?v=949';
import { heads } from '../world/farewell.js';
import { altarFrame, shrineView, templeFrame } from './shrine.js?v=949';
import { godById } from '../world/faith.js?v=949';
import { leftKeys } from '../world/neander-rites.js?v=949';
import { curledFrame, shroudFrame, graveFrame, pyreFrame, pyreFire, tombFrame } from './tombs.js?v=949';

import { drawPot, drawSkiff, drawRope, drawHeat } from './whaling-art.js?v=949';
import { pierFrame, boatArt, campFrame, cartFrame, wareFrame, stallWares, plazaFrame, firePitFrame, wellFrame, bonfire, pileFrame, pileGround } from './yard.js?v=949';
import { potsFrame } from './pots.js?v=949';
import { houseLook } from '../world/pottery.js';
import { raceSoot, ruinFrame, ruinPier, ruinPlaza, sootedFrame, stubFrame } from './ruins.js?v=949';
import { stubLeft } from '../world/ruins.js?v=949';
import { growStage, treeAt, ROT_TICKS, SAPLING_TICKS } from '../world/trees.js';
import { pierOf } from '../world/fishing.js';
import { cartSide, fireAside, fireSpot } from '../world/camp-fire.js';
import { BUSH_CHAR, BUSH_SPROUT } from '../world/fire.js';
import { blazes, climb, spent } from '../world/burn-up.js?v=949';
import { hash } from '../core/rng.js';
import { drawDead, deadFrame, heapFrame, bloody } from './dead.js?v=949';
import { tallItems, drawTall } from './flowers.js?v=949';
import { termiteItems, drawTermite } from './termites.js';
import { webItems, drawWeb } from './spiders.js?v=949';
import { tornState } from '../world/torn.js';
import { burntStage, stumpLook } from '../world/cactus-fire.js?v=949';
import { cactusItems, drawCactus } from './herbs.js?v=949';
import { oreItems, drawOres, oreHides, oreTouches, underOre } from './ores.js?v=949';
import { charred, flamesBehind, flamesFront, burnSmoke } from './burning.js?v=949';
import { searNow } from '../world/sear.js';
import { markItems, drawMark } from './landmarks.js?v=949';
import { lookOf, coldAt } from '../world/frost.js';
import { scrapsNow, scrapCar } from '../world/remains.js';
import { roofOver, mineOver, indoors } from '../world/indoors.js';
import * as CRITTERS from './critters.js?v=949';
import { owns, COVER } from './pointed.js?v=949';
import { hungOn, stageOf } from '../world/drying.js?v=949';
import { RACK_AT, pieceFrame } from './rack.js?v=949';
import { boothed, keeperIn, onCounter } from '../world/stall.js?v=949';
import { lookoutAt } from '../world/lookout.js?v=949';
import { hasTorch, drawTorch, towerLit } from './torch.js?v=949';
import { drawBanner } from './banner.js?v=949';
import { crownArt } from '../world/polity.js?v=949';
import { treeGuests, drawGuests } from './in-trees.js?v=949';
import { spriteFrame, outlined, SPRITE_W, SPRITE_H } from './sprites.js';

const INK = 'rgba(11,17,34,0.8)', PICK = '#f2c94c';

// El plano de la casilla, o 0 si están escondidos (Ver → Planos): ahí se sigue viendo lo que ya estaba en pie, como la
// empalizada que espera su muro.
// Con los planos a la vista, también: sigue en pie hasta que esté el muro o el portón, y dibujarla transparente parecía que la habían sacado.
const planSeen = (grid, i) => (settings.plans && !(grid.built[i] === 11 && (grid.plan[i] === 2 || grid.plan[i] === 3)) ? grid.plan[i] : 0);
const TICKS_HALF_DAY = TICKS_PER_DAY / 2;
// El plano se ve como el edificio terminado, transparente (el muelle y la plaza tienen su propio dibujo).
const PLAN_ART = { 5: 'barracks', 6: 'mill', 7: 'smithy', 9: 'healer', 12: 'granary', 13: 'apiary', 15: 'tavern', 16: 'press', 17: 'lookout', 20: 'rack', 19: 'market', 21: 'castle' };
// Una construcción con su borde (dorado si está elegida); de lejos, el mismo dibujo a la mitad.
const ablaze = (w, grid, st) => (grid?.fireList?.length ? blazes(w, grid).list.some(b => b.st === st) : false);   // ¿se está quemando ahora?
const build = (art, z, picked) => { const c = framed(art, picked); return z < HD_Z && !picked ? half(c) : c; };
let snowy = 0;                                                                // ¿lo que se está dibujando está en la tierra nevada? 1: con nieve en el techo
const PIXEL = TILE / 8;
const WADE = new Map();                                                    // los que están en el agua: cuánto se hundieron ya (wade.js)
// Dónde se dibujó cada ser corrido de su casilla (para que al tocarlo se elija el que se ve).
export let drawnAt = new Map();
// Dónde va ahora un animal grande, un aldeano o un barco, entre un paso del mundo y el siguiente (relay.js). was: dónde estaba al dibujarlo.
export function bodyNow(w, e, alpha, was = false) {
  const p = was && drawnAt.get(e); if (p) return [p.rx, p.ry];
  const q = w.get(e, 'Position'), m = w.get(e, 'Mover'); if (!q) return null;
  if (m?.lx != null && alpha < 1 && w.has(e, 'Species')) { const dx = q.x - m.lx, dy = q.y - m.ly; if (dx * dx + dy * dy < 2) return [m.lx + dx * alpha, m.ly + dy * alpha]; }
  return [q.x, q.y];
}
const BUILDINGS = new Set(['barracks', 'smithy', 'mill', 'healer', 'storage', 'granary', 'apiary', 'tavern', 'press', 'lookout', 'rack', 'market']);
// Copia achicada píxel a píxel (vecino más cercano), para dibujar crías y animales chicos con el mismo tamaño de píxel.
const shrunk = new WeakMap();
function pixelScale(src, f) {
  let byF = shrunk.get(src);
  if (!byF) shrunk.set(src, byF = new Map());
  let c = byF.get(f);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.max(1, Math.round(src.width * f)); c.height = Math.max(1, Math.round(src.height * f));
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height);
    byF.set(f, c);
  }
  return c;
}     // un píxel del sprite mide 1/8 de casilla: el animal ocupa unas 2 casillas

// Las boas que están en un árbol: [quién, x, y de los pies, altura, ya acomodada en su rama]. Van entre la rama y las hojas (in-trees.js).
const NONE = new Map();
function boasUp(w, list, posOf) {
  const out = [];
  for (const e of list) {
    if (typeof e === 'object' || w.get(e, 'Species')?.id !== 'boa' || w.has(e, 'Carcass') || w.get(e, 'Mover')?.aloft) continue;
    const b = w.get(e, 'Brain'), z = b?.job?.pz; if (b?.job?.type === 'Perch' && z > 0.6) { const q = posOf(e); out.push([e, q.x, q.y + 0.35, z, b.perched != null]); }
  }
  return out;
}

// El corrimiento de los quietos (spread.js) se aplica de a poco: el que se acuesta junto a otros se acomoda a su lado y el
// que se levanta y camina vuelve a su lugar sin saltar.
const settled = new Map();
let settleSweep = 0;
function settle(e, off, tMs) {
  const [du, dv] = off ?? [0, 0];
  let s = settled.get(e);
  if (!s) { if (!du && !dv) return [0, 0]; settled.set(e, s = [du, dv, tMs]); return [du, dv]; }
  const k = Math.min(1, Math.max(0, tMs - s[2]) / 1000 * 5);
  s[2] = tMs; s[0] += (du - s[0]) * k; s[1] += (dv - s[1]) * k;
  if (!du && !dv && Math.abs(s[0]) + Math.abs(s[1]) < 0.01) { settled.delete(e); return [0, 0]; }
  if (tMs > settleSweep) { settleSweep = tMs + 3000; for (const [k2, v] of settled) if (tMs - v[2] > 3000) settled.delete(k2); }
  return [s[0], s[1]];
}

// Lo que está clavado en su lugar y se ordena con los que andan: árboles, muros, cultivos, matas, piedras, cactus, telas. Son cientos y casi nunca
// cambian: la lista, ya ordenada, sirve para varios cuadros. Se rehace unas cinco veces por segundo o cuando la vista se corre una casilla, y por eso
// se arma con una casilla de más a cada lado.
let planted = { key: '', at: 0, grid: null, list: [] };
function plantedNear(grid, cam, vw, vh, timeMs) {
  const T = TILE * cam.z, key = `${Math.floor(cam.x / T)}|${Math.floor(cam.y / T)}|${cam.z}|${vw}|${vh}`;
  if (planted.grid === grid && planted.key === key && timeMs - planted.at < 200 && timeMs >= planted.at) return planted.list;
  const list = [], c = { ...cam, x: cam.x + T, y: cam.y + T }, w = vw + 2 * T, h = vh + 2 * T;
  for (const i of grid.bushList) if (grid.grassMax(i) !== 0) { const x = i % grid.w, y = (i / grid.w) | 0; if (cam.x + x * T > -3 * T && cam.y + y * T > -3 * T && cam.x + x * T < vw + 3 * T && cam.y + y * T < vh + 3 * T) list.push({ bush: i, x, y: y + BUSH_FOOT }); }
  treeItems(grid, c, w, h, list); wallItems(grid, c, w, h, list); if (grid.farmList) cropItems(grid, c, w, h, list);
  tallItems(grid, c, w, h, list); oreItems(grid, c, w, h, list); markItems(grid, c, w, h, list); termiteItems(grid, c, w, h, list); webItems(grid, c, w, h, list); cactusItems(grid, c, w, h, list);
  list.sort((a, b) => a.y - b.y);
  planted = { key, at: timeMs, grid, list };
  return list;
}
let apart = { at: 0, w: null, map: new Map() };                               // el corrimiento de los quietos (spread.js): diez veces por segundo alcanza, settle() lo suaviza

// Los que se pintan con el punto más fino (el doble): con el de todos, tan chicos, quedaban un manchón.
const FINE = { mouse: 2 };
// Dibuja cada animal con su animación: caminar (patas alternan), parpadeo, acostado al dormir, cadáver.
// alpha: cuánto pasó del tick actual al siguiente (0..1), para dibujar a cada uno entre donde estaba y donde está.
// entityParts es lo mismo en pedazos: cada yield es un lugar donde el dibujo puede seguir en el cuadro que viene (relay.js).
export function drawEntities(...a) { for (const it = entityParts(...a); !it.next().done;); }
export function* entityParts(ctx, w, cam, selected, timeMs, grid, alpha = 1) {
  ctx.imageSmoothingEnabled = false; poseFps = cam.z >= 5 ? 24 : 15;
  rigSweep(timeMs);
  const pit = mineOver(w, grid, selected); if (pit) picked = { k: 'mina', o: pit };   // el elegido está adentro: se marca la mina o el edificio, y a él no se lo dibuja
  selected = roofOver(w, selected) ?? selected;
  const dpr = ctx.getTransform().a || 1, vw = ctx.canvas.width / dpr, vh = ctx.canvas.height / dpr;   // en píxeles de la página, como la cámara
  if (grid?.terr) drawBorders(ctx, grid, cam, vw, vh);
  if (grid?.farmList) drawFields(ctx, grid, cam, vw, vh, cam.z >= HD_Z, timeMs);
  for (const e of w.query('Position', 'Structure')) if (w.get(e, 'Structure').kind === 'plaza') { owns('e', e, true); drawPlaza(ctx, cam, w.get(e, 'Position'), e === selected, vw, vh); }   // plazas: empedrado al ras del suelo
  for (const e of w.query('Position', 'Structure')) { const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (st.folk === 'orc' && !st.loose && (st.kind === 'ring' || st.of === 'ring')) { owns('e', e, true); drawOrc(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, null, e === selected, timeMs, null, p); } else if (st.folk === 'elf' && (st.kind === 'glade' || st.of === 'glade')) { owns('e', e, true); drawElf(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, null, e === selected, timeMs); } }   // el círculo de los orcos: adentro se pelea
  for (const e of w.query('Position', 'Structure')) { const st = w.get(e, 'Structure'); owns('e', e, true); if (st.look && layFlat(st.look)) raceRemains(ctx, cam, w.get(e, 'Position'), st, e === selected); else if (st.kind === 'ruin' && st.was === 'plaza') drawPlaza(ctx, cam, w.get(e, 'Position'), e === selected, vw, vh, ruinPlaza(st.wear)); else if (st.kind === 'ruin' && st.was === 'dock') drawPier(ctx, cam, grid, w.get(e, 'Position'), e === selected, vw, vh, st); }
  owns(null);
  if (grid?.stubs?.length) drawStubs(ctx, cam, grid, vw, vh);
  if (grid?.built) drawBuilds(ctx, grid, cam, vw, vh);
  for (const e of w.query('Position', 'Structure')) if (w.get(e, 'Structure').kind === 'dock') { owns('e', e, true); drawPier(ctx, cam, grid, w.get(e, 'Position'), e === selected, vw, vh); }   // muelles: al ras del agua, debajo de todo
  owns(null);
  if (grid?.snares?.length) drawSnares(ctx, w, cam, grid, vw, vh, timeMs);    // las telas de Aracne, al ras del suelo
  if (grid?.dead) drawGraves(ctx, w, cam, grid, vw, vh);                      // la tumba abierta, al ras del suelo
  yield; const near = grid && cam.z >= HD_Z, fixed = near ? plantedNear(grid, cam, vw, vh, timeMs) : [];   // de cerca, árboles, matas, trigo y piedras se ordenan con todo lo demás
  if (grid && !near && picked?.k === 'bush' && grid.bushList.includes(picked.i)) drawBush(ctx, cam, grid, picked.i, timeMs, vw, vh);   // de lejos ya están en la capa de árboles (plants-far.js): solo el elegido
  for (const egg of w.query('Egg', 'Position')) {                            // nidos con huevos: pixel art del tamaño de las gallinas
    const p = w.get(egg, 'Position'), g = w.get(egg, 'Egg');
    const sx = cam.x + p.x * TILE * cam.z, sy = cam.y + p.y * TILE * cam.z, S = TILE * cam.z / 16 * BODY;
    if (sx < -20 || sy < -20 || sx > vw + 20 || sy > vh + 20) continue;
    const cracked = g.fertile && grid?.tickNow && g.hatchAt - grid.tickNow < TICKS_HALF_DAY;   // a punto de nacer: grieta
    if (g.pip <= grid.tickNow) { const now = grid.tickNow + (alpha < 1 ? alpha : 0), soft = isSnake(g.species); if (!soft) ctx.drawImage(eggSprite(cracked, false), 0, 3, 7, 2, Math.round(sx - 3.5 * S), Math.round(sy), Math.ceil(7 * S), Math.ceil(2 * S)); drawHatch(ctx, soft ? 'snake' : 'chicken', ['crack', Math.min(1, (now - g.pip) / PIP)], sx, sy + (soft ? 1 : 0.5) * S, S, timeMs, egg * 0.618, null); continue; }   // se está rajando (hatch-art.js)
    ctx.drawImage(eggSprite(cracked, isSnake(g.species), g.bad), Math.round(sx - 3.5 * S), Math.round(sy - 3 * S), Math.ceil(7 * S), Math.ceil(5 * S));
  }
  if (grid?.rootRuns?.length || grid?.rootKnots?.length) drawRootGround(ctx, grid, cam, vw, vh, alpha);   // las raíces del Raigón (roots.js)
  if (grid?.furrows) drawFurrows(ctx, grid, cam, vw, vh);                     // lo que levanta el que viaja por abajo de la tierra (burrow-art.js)
  for (const s of grid?.scraps ?? []) {                                      // las sobras que le tiraron a un perro o a un gato (ai/pets.js): un hueso o una cabeza de pescado
    const sx = cam.x + s.x * TILE * cam.z, sy = cam.y + s.y * TILE * cam.z, u = Math.max(1, Math.round(TILE * cam.z / 16 * BODY));
    if (sx < -20 || sy < -20 || sx > vw + 20 || sy > vh + 20) continue;
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.scale(u, u); drawScrap(ctx, s.k === 'tuna' ? 'fish' : s.k); ctx.restore();
  }
  yield; const T = TILE * cam.z, room = 180 + 4 * T, inView = e => {                // lejos de la pantalla ni se ordena ni se acomoda (el que está en el aire, siempre)
    const q = w.get(e, 'Position'), x = cam.x + q.x * T, y = cam.y + q.y * T;
    return (x > -room && x < vw + room && y > -room && y < vh + room) || !!w.get(e, 'Mover')?.aloft;
  };
  const beams = [];                                                       // los alientos atómicos: van encima de todos
  const list = [...[...w.query('Position', 'Species')].filter(inView), ...w.query('Position', 'Structure'), ...w.query('Position', 'Boat')];
  for (const e of w.query('Carcass', 'Position')) { const car = w.get(e, 'Carcass'); if (car.crit) { const q = w.get(e, 'Position'), p = airborne(car, grid?.tickNow) ? car.pull : null, a = grid.midStep ? 0 : alpha; list.push({ dead: car.crit, car, e, x: p ? p.x + (q.x - p.x) * a : q.x, y: p ? p.y + (q.y - p.y) * a : q.y, face: q.face ?? 1, up: p ? airOf(car, grid.tickNow, a) : 0 }); } }   // el cuerpo de las criaturas chicas (world/remains.js)
  for (const s of scrapsNow(grid, grid?.tickNow ?? 0)) list.push({ dead: s, car: scrapCar(s, grid.tickNow ?? 0), e: null, x: s.x, y: s.y, face: s.face });
  const denIn = new Map();                                                    // quiénes están en cada osera (no se dibujan)
  for (const e of w.query('Brain')) { const b = w.get(e, 'Brain'); if (b.inDen && b.den != null) { const d = denIn.get(b.den) ?? { zz: 0, dig: 0 }; b.asleep ? d.zz++ : b.job?.type === 'BearDig' && d.dig++; denIn.set(b.den, d); } }
  if (cam.z >= HD_Z) for (const o of grid?.bearDens ?? []) if (o.cave == null) list.push({ osera: o, x: o.x, y: o.y + 0.2 });
  (grid?.caves ?? []).forEach((c, k) => list.push({ cave: k, x: c.x, y: c.y + 0.8 }));              // de cerca, los árboles se ordenan con todo lo demás
  for (const o of grid?.wrecks ?? []) list.push({ wreck: o, x: o.x, y: o.y });   // los restos de la nave nodriza
  if (grid?.coalMines?.length) {                                              // las minas, y en cuáles hay alguien trabajando
    const busyIn = new Set(); for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.inside && b.job?.type === 'MineCoal') busyIn.add(b.job.mine); }
    for (const m of grid.coalMines) list.push({ mina: m, lit: busyIn.has(m.id), x: m.x, y: m.y + 0.8 });
  }
  // Quietos en la misma casilla (una manada durmiendo, gallinas echadas juntas): uno al lado del otro, no encimados.
  const spread = apart.w !== w || timeMs < apart.at || timeMs - apart.at > 100, still = [];
  if (spread) for (const e of list) {
    if (typeof e === 'object' || !w.has(e, 'Species') || w.has(e, 'Structure')) continue;
    const b = w.get(e, 'Brain'); if (b?.inDen || (b?.inside && indoors(w, grid, e)) || (b?.job?.booth != null && boothed(w, e))) continue;
    if (w.get(e, 'Mover')?.path.length || w.has(e, 'Carcass') || gripBy(e) || gripOn(e) || b?.job?.squeeze || b?.hold?.grip != null || b?.job?.near || b?.job?.seat || b?.job?.type === 'Contest' || (b?.nb?.egg && !b.nb.up)) continue;   // (el que come se queda pegado a su comida, y el cuerpo, donde cayó)
    still.push(e);
  }
  const bodyW = e => halfLong(w, e) * 2;
  const bodySize = e => { const k = bodyW(e) * 1.2; return [k, Math.max(0.22, k * 0.36)]; };   // (spreadOut deja que se tapen un poco: 0.8)
  if (spread) apart = { at: timeMs, w, map: spreadOut(still, e => { const q = w.get(e, 'Position'); return [q.x, q.y]; }, bodySize, e => e) };
  if (spread) for (const [e, [du, dv]] of apart.map) { const q = w.get(e, 'Position'), h = halfLong(w, e); if (overFire(grid, w, q.x + du, q.y + dv + 0.35, h) && !overFire(grid, w, q.x, q.y + 0.35, h)) apart.map.delete(e); }   // acomodarse no lo pone sobre el fuego
  const shifted = apart.map; yield;
  // Dónde se dibuja cada uno: entre su lugar del tick anterior y el de ahora (el mundo avanza 10 veces por segundo y la pantalla
  // 60: así se mueven parejo, sin saltitos), más el corrimiento de los que están quietos juntos, que se acomodan de a poco.
  const drawPos = new Map();
  for (const e of list) {
    if (typeof e === 'object' || !w.has(e, 'Species')) continue;
    const q = w.get(e, 'Position'), m = w.get(e, 'Mover');
    let x = q.x, y = q.y;
    if (m?.lx != null && alpha < 1) { const dx = q.x - m.lx, dy = q.y - m.ly; if (dx * dx + dy * dy < 2) { x = m.lx + dx * alpha; y = m.ly + dy * alpha; } }
    const pull = !m && alpha < 1 ? w.get(e, 'Carcass')?.pull : null;         // un cuerpo que alguien arrastra (croc-haul.js): parejo, como el que lo lleva
    if (pull && pull.at === grid?.tickNow) { if (grid.midStep) { x = pull.x; y = pull.y; } else { x = pull.x + (q.x - pull.x) * alpha; y = pull.y + (q.y - pull.y) * alpha; } }
    const [du, dv] = settle(e, shifted.get(e), timeMs);
    const door = crossing(w, w.get(e, 'Brain'), (grid?.tickNow ?? 0) + (alpha < 1 ? alpha : 0), x + du, y + dv);   // el que cruza una puerta se mete en el dibujo de la casa
    drawPos.set(e, { ...q, x: door?.x ?? x + du, y: door?.y ?? y + dv, rx: x, ry: y, ...(door && { sill: door.u, seen: door.a }) });   // (los de afuera de la pantalla no llegan hasta acá)
  }
  const posOf = e => drawPos.get(e) ?? w.get(e, 'Position'), born = new Map(), nowF = (grid?.tickNow ?? 0) + (alpha < 1 ? alpha : 0);
  for (const [e, q] of drawPos) {                                             // las que están naciendo salen de atrás de su madre, y el bebé va en sus brazos (birth-art.js)
    const b = w.get(e, 'Brain'); if (!b?.nb && b?.job?.type !== 'InArms') continue;
    const it = b.job?.type === 'InArms' && w.has(b.job.mom, 'Position') ? { mom: b.job.mom, arms: true, ...posOf(b.job.mom) } : emerging(w, e, posOf, nowF);
    if (it) { born.set(e, it); q.x = it.x; q.y = it.y; }
  }
  drawnAt = drawPos;
  const foeOf = (e, j, x, f = 1) => otherOf(w, j?.foe ?? j?.target ?? j?.prey ?? j?.cub ?? w.get(e, 'Brain')?.fight?.by, e, x, f);   // a cuántos puntos del dibujo está con quien pelea o a quien agarra (lion-acts.js)
  if (near) {
    for (const c of grid.critters ?? []) if (CRITTERS.sortedNear(grid, c, cam, vw, vh)) list.push({ critter: c, x: c.x, y: c.y - 0.15 });
  }
  let riding = NONE; CRITTERS.hosted.clear(); if (near) riding = treeGuests(grid, cam, vw, vh, fixed, list, boasUp(w, list, posOf));   // los nidos y los que están en los árboles, cada uno con el suyo
  yield; const FOOT = 0.2;                                                            // se ordena por los pies (dibujados 0.35 más abajo), contra el pie de cada cosa menos 0.15
  const front = new Map();                                                     // el que junta de un árbol o una mata se ve entero, delante de la copa: si no, no se ve qué hace
  for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain').canoe; if (b != null && w.has(b, 'Position')) front.set(e, w.get(b, 'Position').y + 0.01); }   // en el bote de cuero, sentado adentro
  for (const b of w.query('Boat')) for (const e of w.get(b, 'Boat').hands ?? []) if (w.has(e, 'Position')) front.set(e, w.get(b, 'Position').y + 0.01);   // la tripulación del ballenero, sobre la cubierta
  if (grid && cam.z >= HD_Z) for (const e of list) {
    const j = typeof e !== 'object' && w.has(e, 'Person') && !w.get(e, 'Mover')?.path.length ? w.get(e, 'Brain')?.job : null; if (!pluckAct(j)) continue;
    const row = j.hv ? Math.floor(j.hv.y) : ((j.type === 'Forage' ? j.bush : j.tile) / grid.w) | 0; front.set(e, row + 0.87);
  }
  for (const e of w.query('Brain')) { const S = w.get(e, 'Brain').silk; if (S && !(S.wrap >= 1) && !(S.until < grid.tickNow) && drawPos.has(e)) { const q = posOf(e); list.push({ silk: S, of: e, x: q.x, y: Math.max(front.get(e) ?? 0, q.y + FOOT) + 0.002, at: q }); } }   // la seda pegada, encima de cada uno
  for (const c of grid?.critters ?? []) if (c.silk && !c.gone && near) list.push({ silk: c.silk, of: c, x: c.x, y: c.y + 0.02, at: c });
  const yOf = e => (typeof e === 'object' ? e.y : born.has(e) ? yOf(born.get(e).mom) + (born.get(e).arms ? 0.001 : -0.001) : riding.has(e) ? riding.get(e).y : Math.max(front.get(e) ?? 0, posOf(e).y + (w.has(e, 'Species') ? w.get(e, 'Mover')?.aloft ? 3 : FOOT : 0)));   // en el aire: delante de todo lo que tiene al lado
  const crowded = !near && drawPos.size > CROWDED; if (crowded) startCrowd();
  let decks = !!grid?.bridges?.length;                                         // los puentes: después del que nada por abajo y antes que todo lo demás
  const under = e => { if (typeof e === 'object' || !w.get(e, 'Mover')?.swim || w.get(e, 'Mover').aloft) return false; const q = w.get(e, 'Position'); return grid.built[Math.floor(q.y) * grid.w + Math.floor(q.x)] === 18; };
  const row = new Map(); for (const e of list) row.set(e, decks && under(e) ? -1 : yOf(e));
  for (const e of list) if (drawPos.get(e)?.sill) { const h = w.get(e, 'Brain').sill.h; if (row.has(h)) row.set(e, Math.max(row.get(e), row.get(h) + 0.01)); }   // el que cruza la puerta (o sube la escalera del árbol) va siempre delante de la casa
  behind(list, row, performance.now());                                       // el que abraza a otro, justo detrás de él (embrace.js)
  list.sort((a, b) => row.get(a) - row.get(b));                               // los de abajo tapan a los de arriba
  // Quién está detrás de una copa, de una mata o de una piedra: se vuelve medio transparente para que se lo vea (no lo "pisa").
  // Solo por animales y aldeanos: una mata detrás de la copa no cuenta, si no el árbol queda transparente para siempre.
  // Por cada uno: x, y, su lugar en el orden de dibujo (null: no aclara las matas ni las piedras, porque está trepado o en su cueva) y su medio ancho.
  hidden.clear(); yield;
  if (grid && cam.z >= HD_Z) {
    const addH = (x, y, ord, wide = 0.3) => { const k = Math.floor(x) + Math.floor(y) * 4096; let a = hidden.get(k); if (!a) hidden.set(k, a = []); a.push(x, y, ord, wide); };
    for (const e of list) if (typeof e !== 'object' && w.has(e, 'Species') && !w.has(e, 'Structure') && !w.get(e, 'Brain')?.inDen && !indoors(w, grid, e)) { const q = posOf(e); addH(q.x, Math.max(q.y, front.get(e) ?? 0), row.get(e), bodyW(e)); }
    // Lo que está en su nido o en una rama se dibuja delante de la copa: no la aclara. Tampoco un murciélago guardado, que no se ve.
    const hx0 = -cam.x / T - 8, hx1 = (vw - cam.x) / T + 8, hy0 = -cam.y / T - 8, hy1 = (vh - cam.y) / T + 8;   // con lugar de sobra: lo que está lejos de la pantalla no puede quedar detrás de nada que se vea
    for (const c of grid.critters ?? []) if (c.x > hx0 && c.x < hx1 && c.y > hy0 && c.y < hy1 && !c.gone && c.k !== 'ring' && c.k !== 'pfish' && c.k !== 'tadpole' && !CRITTERS.isAir(c) && (c.z ?? 0) < 0.6) addH(c.x, c.y, CRITTERS.sortedCritter(grid, c) ? c.y - 0.15 : c.z > 0.12 || c.climb || c.cp != null || c.s === 'roost' || c.s === 'hib' || c.s === 'hole' ? null : -1);   // -1: se dibuja antes que todo, siempre queda debajo
  }
  for (const e of fixed) if (e.ore != null) {                // primero el suelo de abajo: así se lo ve detrás de la piedra y no parado encima
    const who = behindOre(e); e.fa = fadeTo(`o${e.ore}`, who ? 0.5 : 1, timeMs);
    if (e.fa < 1 && who !== 'flat') underOre(ctx, cam, e.ore, coldAt(grid, e.ore % grid.w, e.ore / grid.w), Math.min(1, (1 - e.fa) * 2));
  }
  const cssW = vw, cssH = vh, moving = list.length; let drawn = null; start(ctx);
  for (let a = 0, b = 0; a < moving || b < fixed.length;) {                    // las dos listas ya están ordenadas: se van tomando de una o de la otra
    if (((a + b) & 3) === 0) yield;
    const e = b >= fixed.length || (a < moving && row.get(list[a]) <= fixed[b].y) ? list[a++] : fixed[b++];
    flush(drawn); drawn = e;                                                  // los brazos que rodean al que se acaba de dibujar
    if (decks && row.get(e) !== -1) { decks = false; owns(null); drawBridges(ctx, cam, grid, picked?.k === 'puente' ? picked.o : null, vw, vh); }
    if (typeof e !== 'object' && !w.has(e, 'Position')) continue;              // dejó de estar mientras se armaba el dibujo
    if (typeof e !== 'object') owns('e', e); else if (e.dead && e.e != null) owns('e', e.e); else if (e.plant) owns(COVER); else if (e.termite) owns('anthill', e.termite); else owns(e.dead || e.host || e.web || e.critter ? null : COVER);   // de quién es lo que sigue (pointed.js)
    if (e.plant) { drawTree(ctx, cam, e, timeMs, grid, vw, vh); continue; }      // lo que más hay: primero, sin preguntar todo lo demás
    if (e.silk?.root) { drawGrip(ctx, w, e.of, e.at, cam, e.silk, timeMs, e.silk.by != null && w.has(e.silk.by, 'Position') ? posOf(e.silk.by) : null); continue; }
    if (e.silk) { drawStrands(ctx, w, e.of, e.at, cam, e.silk, timeMs); continue; }
    if (e.host) { if (e.host.put) drawGuests(ctx, grid, cam, vw, vh, e, timeMs, e.host.put, e.host.lean); continue; }
    if (typeof e === 'object') { if (e.ore != null) { drawOres(ctx, grid, cam, timeMs, vw, vh, e.ore, e.fa ?? 1); continue; } if (e.cactus != null) { drawCactus(ctx, grid, cam, e.cactus, timeMs, picked?.k === 'herb' && picked.i === e.cactus, fadeTo(-1 - e.cactus, behindBush(e.x, Math.floor(e.cactus / grid.w), e.top) ? 0.42 : 1, timeMs)); continue; } if (e.termite) { drawTermite(ctx, cam, e.termite, picked?.k === 'anthill' && picked.o === e.termite, timeMs, grid, picked?.k === 'bug' ? picked.o : null); continue; } if (e.web) { drawWeb(ctx, cam, grid, e.web, timeMs, picked); continue; } if (e.mojon) { drawMark(ctx, cam, e, grid.terrColors?.[e.mojon.v] ?? '#d23a4a', coldAt(grid, e.x, e.y), picked?.k === 'mojon' && picked.o === e.mojon.m, timeMs); continue; } if (e.critter) { CRITTERS.drawCritters(ctx, grid, cam, vw, vh, timeMs, 0, 'ground', null, e.critter); continue; } if (e.dead) { deadCritter(ctx, cam, e, selected, timeMs, grid, cssW, cssH); continue; } if (e.bush != null) { drawBush(ctx, cam, grid, e.bush, timeMs, vw, vh); continue; } if (e.tall != null) { drawTall(ctx, grid, cam, e.tall, timeMs, picked?.k === 'herb' && picked.i === e.tall); continue; } if (e.wall != null) { const t = TILE * cam.z; drawWallPiece(ctx, grid, e.wall, e.kind, cam.x + (e.wall % grid.w) * t, cam.y + ((e.wall / grid.w) | 0) * t, t, coldAt(grid, e.wall % grid.w, e.wall / grid.w) ? 1 : 0); continue; } if (e.wreck) drawWreck(ctx, cam, TILE, e.wreck, grid.tickNow ?? 0, picked?.k === 'wreck' && picked.o === e.wreck); else if (e.mina) drawMine(ctx, cam, grid, e.mina, e.lit, picked?.k === 'mina' && picked.o === e.mina); else if (e.osera) drawBearDen(ctx, cam, grid, e.osera, denIn.get(e.osera.id), timeMs, picked?.k === 'osera' && picked.o === e.osera); else if (e.cave != null) drawCave(ctx, cam, grid, e, picked?.k === 'cave' && picked.i === e.cave, denIn.get(`c${e.cave}`), timeMs); else if (e.crop != null || e.scare != null) drawCrop(ctx, cam, grid, e, timeMs); else drawTree(ctx, cam, e, timeMs, grid); continue; }
    if (w.get(e, 'Brain')?.inDen && w.get(e, 'Brain').job?.phase === 'go' && SPECIES[w.get(e, 'Species')?.id]?.mutant) { drawMound(ctx, cam, posOf(e), stature(w.get(e, 'Brain'), grid?.tickNow ?? 0), timeMs, w.get(e, 'Brain').asleep); continue; }   // va por abajo: se ve el montículo
    if (w.get(e, 'Brain')?.inDen) continue;                                   // durmiendo dentro de la osera o la madriguera
    const p = posOf(e), st = w.get(e, 'Structure'), boat = w.get(e, 'Boat'); snowy = st && grid && coldAt(grid, p.x, p.y) ? 1 : 0;
    if (boat?.kind === 'umiak') { const t = TILE * cam.z; drawUmiak(ctx, cam.x + p.x * t, cam.y + p.y * t, t, boat, p.face ?? 1, timeMs, e === selected, false, grid?.terrColors?.[boat.village ?? 0]); continue; }
    if (boat) { drawBoat(ctx, cam, p, boat, timeMs, e === selected, grid?.terrColors?.[boat.village ?? 0] ?? '#d23a4a'); if (boat.trip && grid) drawRope(ctx, grid, cam, p, boat, e); if (boat.trip?.fire > (grid?.tickNow ?? 0) - 60) drawHeat(ctx, cam.x + (p.x - 0.55 * p.face) * TILE * cam.z, cam.y + (p.y - 1.1) * TILE * cam.z, TILE * cam.z / 16, timeMs); continue; }
    skin.on = (st?.folk || st?.alien) && st.char > 0.03 && !st.loose ? raceSoot(st, ablaze(w, grid, st)) : null;   // chamuscada (ruins.js)
    if ((st?.folk || st?.alien) && !st.loose && isCivic(st)) { drawTown(ctx, w, e, st, grid, cam, p, timeMs, selected); skin.on = null; continue; }
    if (st?.cave != null) { skin.on = null; continue; }                     // viven en una cueva: la dibuja caves.js
    if (st?.folk === 'neander') { drawNeander(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, w.get(e, 'Inventory'), e === selected, timeMs); skin.on = null; continue; }
    if (st?.folk === 'orc') { if (st.loose || (st.kind !== 'ring' && st.of !== 'ring')) drawOrc(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, w.get(e, 'Inventory'), e === selected, timeMs, st.drag != null ? w.get(st.drag, 'Position') : null, p); skin.on = null; continue; }
    if (st?.folk === 'elf') { if (st.kind !== 'glade' && st.of !== 'glade') drawElf(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, w.get(e, 'Inventory'), e === selected, timeMs); skin.on = null; continue; }
    if (st?.folk === 'dwarf') { drawDwarf(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, w.get(e, 'Inventory'), e === selected, timeMs, grid?.tickNow ?? 0, st.shown ?? 0); drawDoor(ctx, w, e, grid, cam); skin.on = null; continue; }
    if (st?.alien) { drawAlien(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, w.get(e, 'Inventory'), e === selected, timeMs, grid?.tickNow ?? 0); skin.on = null; continue; }
    skin.on = null;
    if (st?.igloo || st?.kind === 'igloo') { drawIgloo(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, e === selected); continue; }
    if (st?.kind === 'stash' && iceSeen(grid.map, Math.floor(p.x), Math.floor(p.y))) { drawCache(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, w.get(e, 'Inventory'), e === selected); continue; }
    if (st?.kind === 'leanto') { drawLean(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st, e === selected, snowy, grid?.tickNow ?? 0, st.who.filter(o => roofOver(w, o) === e).length, e); continue; }
    if (st?.kind === 'pile') { drawPile(ctx, cam, p, storeOf(w), e === selected); continue; }
    if (st?.kind === 'ruin') {                                                // abandonado, quemado o destruido (ruins.js)
      if (st.was === 'dock') continue;                                        // al ras del agua: ya se dibujó
      if (st.look) { if (!layFlat(st.look)) raceRemains(ctx, cam, p, st, e === selected); continue; }
      const S = TILE * cam.z / 16, r = ruinFrame(st, snowy), foot = st.was === 'hall' ? 1.2 : st.was === 'well' ? 0.5 : 0.9, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + foot) * TILE * cam.z;
      if (r.shade && st.wear < 0.7) { const q = r.w / 64; ctx.fillStyle = `rgba(0,0,0,${st.how === 'old' ? 0.2 : 0.12})`; ctx.beginPath(); ctx.moveTo(cx - 26 * S * q, by - 4 * S); ctx.lineTo(cx + 28 * S * q, by - 4 * S); ctx.lineTo(cx + 34 * S * q, by + 3 * S); ctx.lineTo(cx - 20 * S * q, by + 3 * S); ctx.fill(); }
      ctx.drawImage(build(r.c, cam.z, e === selected), cx - (r.w / 2 + 1) * S, by - (r.foot + 1) * S, (r.w + 2) * S, (r.h + 2) * S);
      continue;
    }
    if (st?.kind === 'plaza') {                                               // el fogón en el medio de la plaza
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, cy = cam.y + p.y * TILE * cam.z, f = Math.floor(timeMs / 140) % 4;
      ctx.drawImage(build(firePitFrame(!!st.lit, f), cam.z, e === selected), cx - 17 * S, cy - 25 * S, 34 * S, 34 * S);
      if (st.lit && timeMs - (fireAt.get(e) ?? 0) > 240) { fireAt.set(e, timeMs); burst(p.x, p.y - 0.9, Math.random() < 0.55 ? 'ember' : 'smoke'); }
      continue;
    }
    if (st?.kind === 'well') {                                                // pozo: brocal de piedra con techito
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.5) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      pxOval(ctx, cx + 2 * S, by - 0.5 * S, 10 * S, 2.6 * S, S);
      ctx.drawImage(build(wellFrame(snowy), cam.z, e === selected), cx - 10 * S, by - 26 * S, 20 * S, 26 * S);
      continue;
    }
    if (st?.kind === 'stash') { if (!st.pack) drawPile(ctx, cam, p, w.get(e, 'Inventory'), e === selected); else drawPack(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st.pack, st.rise, e === selected); if (st.rise) drawRise(ctx, cam.x + p.x * TILE * cam.z, cam.y + p.y * TILE * cam.z, TILE * cam.z, st.rise, e === selected); continue; }   // modo Dios: lugar de reunión antes del campamento, o la primera obra de otra raza
    if (st?.hall) {                                                           // castillo: la casa de quien guía (castle.js), o el centro de una partida de antes de la v920
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 1.2) * TILE * cam.z;   // misma escala de píxel que todo
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.moveTo(cx - 44 * S, by - 6 * S); ctx.lineTo(cx + 46 * S, by - 6 * S); ctx.lineTo(cx + 56 * S, by + 5 * S); ctx.lineTo(cx - 34 * S, by + 5 * S); ctx.fill();
      ctx.drawImage(build(hallFrame(st.color, snowy), cam.z, e === selected), cx - 48 * S, by - 92 * S, 96 * S, 96 * S); drawDoor(ctx, w, e, grid, cam);
      { const x0 = cx - 48 * S, y0 = by - 92 * S, tt = timeMs / 1000;           // las banderas flamean
        drawFlag(ctx, x0 + 53 * S, y0 + 2 * S, S, st.color ?? '#e0843a', tt, 9, 6, e % 7);
        for (const [tx, k] of [[14, 1], [82, 2]]) drawFlag(ctx, x0 + (tx + 2) * S, y0 + 16 * S, S, st.color ?? '#e0843a', tt, 5, 3, e % 7 + k, null); }
      if (st.merchantUntil > (grid?.tickNow ?? 0)) drawCart(ctx, cam, st, p, S, snowy);   // mercader de visita
      sideFire(ctx, st, p, grid, cam, S, timeMs, e);
      continue;
    }
    if (st?.kind === 'camp' && !st.level) {                                   // campamento: carpa, fogata y provisiones en un solo dibujo
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.9) * TILE * cam.z, f = Math.floor(timeMs / 140) % 4;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      pxOval(ctx, cx, by - 2 * S, 30 * S, 5 * S, S);
      ctx.drawImage(build(st.char > 0.03 ? sootedFrame(st, st.char, ablaze(w, grid, st), null, snowy, f) : campFrame(f, snowy, !(st.wet > (grid?.tickNow ?? 0))), cam.z, e === selected), cx - 32 * S, by - 46 * S, 64 * S, 48 * S);
      drawPots(ctx, cam, w.get(e, 'Inventory'), cx + 4 * S, by - 10 * S, S, snowy);
      if (st.color && !(st.char > 0.3)) drawPennant(ctx, cx + 6 * S, by - 40 * S, S * 0.9, st.color, timeMs);
      if (st.merchantUntil > (grid?.tickNow ?? 0)) drawCart(ctx, cam, st, p, S, snowy);   // mercader de visita
      if (timeMs - (fireAt.get(e) ?? 0) > 260) { fireAt.set(e, timeMs); burst(p.x - 1.25, p.y - 1.4, Math.random() < 0.6 ? 'ember' : 'smoke'); }
      continue;
    }
    if (st?.kind === 'hut' || st?.kind === 'camp') {        // casa grande 64x64 (el campamento que creció es una más: choza, cabaña o casa de piedra)
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.9) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.moveTo(cx - 26 * S, by - 4 * S); ctx.lineTo(cx + 28 * S, by - 4 * S); ctx.lineTo(cx + 36 * S, by + 4 * S); ctx.lineTo(cx - 18 * S, by + 4 * S); ctx.fill();
      ctx.drawImage(build(st.char > 0.03 ? sootedFrame(st, st.char, ablaze(w, grid, st), null, snowy) : houseFrame(houseLook(st), snowy), cam.z, e === selected), cx - 33 * S, by - 62 * S, 66 * S, 66 * S);
      drawDoor(ctx, w, e, grid, cam);
      const ch = CHIMNEY[houseLook(st)], hour = hourOf(grid?.tickNow ?? 0);
      if (st.kind === 'camp') {                                                // lo de todos: las vasijas al pie, el banderín y la fogata al costado
        drawPots(ctx, cam, w.get(e, 'Inventory'), cx - 25 * S, by - 9 * S, S, snowy);
        if (!(st.char > 0.3)) drawPennant(ctx, cx + 15 * S, by - 46 * S, S * 0.9, st.color ?? grid?.terrColors?.[st.village ?? 0] ?? '#d23a4a', timeMs);
        sideFire(ctx, st, p, grid, cam, S, timeMs, e);
        if (st.merchantUntil > (grid?.tickNow ?? 0)) drawCart(ctx, cam, st, p, S, snowy);
      }
      if (ch && (st.owners?.length || st.kind === 'camp') && (st.lit || (hour >= 6 && hour < 7.5) || (hour >= 18 && hour < 21)) && timeMs - (fireAt.get(e) ?? 0) > 450) {   // humo: hogar prendido o cocinando
        fireAt.set(e, timeMs);
        burst(p.x + (-33 + ch[0] * 66 / 64) / 16, p.y + 0.9 + (-62 + ch[1] * 66 / 64) / 16, 'smoke');
      }
      continue;
    }
    if (st && BUILDINGS.has(st.kind)) {                                      // cuartel, herrería, molino, sanación, almacén: 64x64 como las casas
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.9) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.moveTo(cx - 28 * S, by - 4 * S); ctx.lineTo(cx + 30 * S, by - 4 * S); ctx.lineTo(cx + 38 * S, by + 4 * S); ctx.lineTo(cx - 20 * S, by + 4 * S); ctx.fill();
      const spin = st.kind === 'mill' ? Math.floor(timeMs / 180) % 4 : 0;   // las aspas del molino giran con el viento
      const dye = st.color ?? grid?.terrColors?.[st.village ?? 0] ?? '#d23a4a';
      ctx.drawImage(build(st.char > 0.03 ? sootedFrame(st, st.char, ablaze(w, grid, st), dye, snowy) : buildingFrame(st.kind, dye, spin, snowy), cam.z, e === selected), cx - 33 * S, by - 62 * S, 66 * S, 66 * S);
      drawDoor(ctx, w, e, grid, cam);
      if (st.kind === 'rack') drawHung(ctx, st, cx, by, S, timeMs);
      if (st.kind === 'market' && !(st.char > 0.3)) drawStall(ctx, w, e, grid, cam, cx, by, S, timeMs, selected);
      if (st.kind === 'lookout') drawLookout(ctx, w, e, grid, cam, cx, by, S, timeMs, selected);
      if (st.kind === 'smithy' && timeMs - (fireAt.get(e) ?? 0) > 520) {       // humo de la fragua
        const hour = hourOf(grid?.tickNow ?? 0);
        if (hour >= 7 && hour < 19) { fireAt.set(e, timeMs); burst(p.x + (-33 + SMITHY_CHIMNEY[0] * 66 / 64) / 16, p.y + 0.9 + (-62 + SMITHY_CHIMNEY[1] * 66 / 64) / 16, 'smoke'); }
      }
      if (st.kind === 'tavern' && timeMs - (fireAt.get(e) ?? 0) > 480) {       // la chimenea de la taberna: de noche, y todo el día en la tierra nevada
        const hour = hourOf(grid?.tickNow ?? 0);
        if (hour >= 17 || hour < 1 || snowy) { fireAt.set(e, timeMs); burst(p.x + (-33 + TAVERN_CHIMNEY[0] * 66 / 64) / 16, p.y + 0.9 + (-62 + TAVERN_CHIMNEY[1] * 66 / 64) / 16, 'smoke'); }
      }
      if (st.kind === 'storage') drawPots(ctx, cam, w.get(e, 'Inventory'), cx - 25 * S, by - 9 * S, S, snowy);
      if (st.color && !(st.char > 0.3) && st.kind === 'storage') drawPennant(ctx, cx + 30 * S, by - 4 * S, PIXEL * cam.z * 0.9, st.color, timeMs);
      if ((st.kind === 'storage' || st.kind === 'market') && st.merchantUntil > (grid?.tickNow ?? 0)) drawCart(ctx, cam, st, p, S, snowy);
      continue;
    }
    if (st?.kind === 'dock') continue;                                       // el muelle ya se dibujó al ras del agua
    if (st?.kind === 'shrine') {                                              // el altar (world/worship.js)
      const o = shrineView(st, st.god === 'you' ? 'you' : godById(st.god)?.dom ?? 'sky'), f = (timeMs / 260 | 0) & 1, big = st.lv > 2, S = TILE * cam.z / (big ? 16 : 32), cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.5) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; pxOval(ctx, cx + 2 * S, by - S, (big ? 23 : st.lv ? 27 : 8 + 18 * (st.parts ?? 0)) * S, (big ? 3 : 4) * S, S);
      ctx.drawImage(build(big ? templeFrame(o, f, snowy) : altarFrame(o, f, snowy), cam.z, e === selected), cx - (big ? 27 : 33) * S, by - (big ? 54 : 69) * S, (big ? 54 : 66) * S, (big ? 58 : 74) * S);
      continue;
    }
    if (st) {                                                                 // el memorial de alguien
      const S = TILE * cam.z / 32, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.5) * TILE * cam.z;   // con el punto fino de la gente (medio punto de los edificios): la lápida le llega al pecho a quien la visita (v428)
      const king = heads(st) && !st.nea, n = king ? 42 : 26, img = tombFrame({ rite: st.rite ?? 'bury', rank: king && !st.nea ? 'king' : null, nea: st.nea, gifts: st.nea ? leftKeys(st) : '', color: grid?.terrColors?.[st.village ?? 0], seed: e % 10, beast: st.beast ? 1 : 0, flowers: st.beast ? st.flowers ?? 0 : 1, horn: st.horn, fresh: st.day != null && (grid?.tickNow ?? 0) / TICKS_PER_DAY < st.day + 3 }, snowy);
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; pxOval(ctx, cx + 2 * S, by - S, (king ? 19 : 10) * S, (king ? 3 : 2) * S, S);
      ctx.drawImage(build(img, cam.z, e === selected), cx - n / 2 * S, by - (king ? 38 : 24) * S, n * S, n * S);
      continue;
    }
    if (indoors(w, grid, e) || (w.get(e, 'Brain')?.job?.booth != null && boothed(w, e))) continue;                                       // adentro de un edificio o de la mina: no se lo ve, tampoco si está elegido
    const species = w.get(e, 'Species').id, sex = w.get(e, 'Sex')?.sex ?? 'F';
    const g = w.get(e, 'Genes'), carcass = w.get(e, 'Carcass'), brain = w.get(e, 'Brain'), hung = cam.z < HD_Z || carcass?.wrap || carcass?.hid ? null : hanging(e, performance.now()), mover = hung && !carcass ? { ...w.get(e, 'Mover'), path: [], aloft: UP } : w.get(e, 'Mover');   // hung: otro lo tiene en la boca o en el puño (embrace.js)
    const kid = carcass?.small, young = kid > 0 || (w.has(e, 'Age') && lifeStage(w, e) === 'young');   // (small: el cuerpo de una cría, del tamaño que tenía)
    const hd = (species === 'human' || hasAnimalHD(species)) && cam.z >= HD_Z;   // de cerca: aldeano 32x32, animales 32x24
    // Un píxel del sprite mide siempre lo mismo: medio píxel del arte de los edificios (así un aldeano tiene el alto de una puerta
    // y una vaca el largo de un cuarto de casa). Crías y especies chicas se achican en el dibujo, no en el píxel.
    const shrink = (!young ? 1 : kid ?? kidSize(species, w.get(e, 'Age').ticks)) * (SPECIES[species].scale ?? 1) * (sex === 'F' && !young ? SPECIES[species].fem ?? 1 : 1) * stature(brain, grid?.tickNow ?? 0), scale = PIXEL * cam.z * (hd ? 0.5 * BODY : BODY_FAR);
    const phase = (e * 977) % 3000;                                           // cada animal con su propio ritmo
    const air = mover?.aloft, high = air ? (air.lz + (air.z - air.lz) * Math.min(1, alpha)) * TILE * cam.z : brain?.held != null ? 0.2 * TILE * cam.z : 0;   // un cachorro cuelga de la boca de la madre (world/fox-move.js); a otros lo levantaron (world/powers.js): su sombra queda en el suelo
    if (hung) p.x += ((hung.x - cam.x) / (TILE * cam.z) - p.x) * hung.k;
    const ride = species === 'human' && !carcass && !air ? rideOf(w, e, brain, timeMs) : null, up = riding.get(e), cx = cam.x + (p.x + (ride?.dx ?? 0) / 32 * (p.face ?? 1)) * TILE * cam.z + (up?.it.lean?.(up.row()) ?? 0), floor = cam.y + p.y * TILE * cam.z + 0.35 * TILE * cam.z; let by = floor - high, grip = null; const mid = !hung ? 0 : carcass ? 4 * scale : tallOf(w, e, halfX(w, e) * 32) * scale / 2, slack = !hung ? 0 : hung.a * hung.k * (hung.face === ((w.get(e, 'Position').face ?? 1) < 0 ? -1 : 1) ? 1 : -1) - (carcass && hung.a > 1 ? 2.4 * hung.k * (hung.face === ((w.get(e, 'Position').face ?? 1) < 0 ? -1 : 1) ? 1 : -1) : 0); if (hung) by += (hung.y + (carcass ? 2 : hung.dy) * scale + mid - by) * hung.k;   // colgado del medio del cuerpo
    if (cx < -100 || cx > cssW + 100 || by < -60 || by > cssH + (SPECIES[species].mutant ? 420 : 160)) continue;   // fuera de la pantalla: no se dibuja (ni se anima)
    const bo = born.get(e);
    if (bo?.arms) {
      const mb = w.get(bo.mom, 'Brain'), mp = w.get(bo.mom, 'Position'), L = dressed(w, e, g ?? { color: '#999999' }, grid);
      const sink = mb?.asleep ? 0 : WADE.get(bo.mom)?.sink ?? 0, swim = sink > 10;   // baja con ella en el agua; si ya no hace pie, lo lleva en la espalda, arriba del agua
      if (!mb?.canoe) drawSwaddled(ctx, cx, by + sink * scale * (hd ? 1 : 0.5), scale * (hd ? 1 : 2) * 0.9, { skin: L.skin ?? '#d9a27a', hair: L.hair ?? '#4a3020', face: mp.face ?? 1, back: mp.dir === 'up' && w.get(bo.mom, 'Mover')?.path.length > 0, lying: !!mb?.asleep, seed: e, picked: e === selected, ms: timeMs, swim });
      continue;
    }
    if (ride && brain.canoe != null && w.get(brain.canoe, 'Boat')?.kind === 'umiak') by += umiakRock(w.get(brain.canoe, 'Boat'), timeMs) * TILE * cam.z / 32;   // se mece con el bote
    if (brain?.silk?.wrap >= 1 || carcass?.silk) { drawCocoon(ctx, w, e, p, cam, timeMs, e === selected); continue; }   // envuelto por Aracne
    if (brain?.borne && bearerOf(w, e) != null) continue;                      // va en brazos: lo dibuja el cuerpo del que lo lleva (in-arms.js)
    const damp = wetness(w, e, nowF);
    if (carcass?.wrap && carcass.fare?.by != null && w.get(carcass.fare.by, 'Brain')?.job?.arms) continue;   // va en brazos del que lo lleva: lo dibuja su cuerpo (rig-human.js, fallen)
    if (carcass?.wrap) {                                                       // envuelto, sobre unas ramas o en la pira
      const S = TILE * cam.z / 16, f = carcass.fare, lit = carcass.aflame > (grid?.tickNow ?? 0), burn = f?.kind === 'burn' && (f.phase === 'dig' || f.phase === 'call' || f.phase === 'bye'), up = burn ? 7 * S * Math.min(1, (f.dug ?? 0) * 1.4) : 0;
      if (burn) ctx.drawImage(build(pyreFrame(f.dug ?? 0), cam.z), cx - 20 * S, by - 30 * S, 40 * S, 36 * S);
      const king = !!carcass.who && heads(carcass.who), img = framed(f?.nea || carcass.nea ? curledFrame(dressed(w, e, g ?? { color: '#999999' }, grid), !!carcass.who?.young) : shroudFrame(king ? grid?.terrColors?.[carcass.town ?? 0] ?? '#d23a4a' : null, !!carcass.who?.young, !burn && !(f?.phase === 'bye' && f.kind === 'bury')), e === selected);
      if (!(f?.fill > 0.35)) { ctx.save(); ctx.translate(cx, by - up); if ((w.get(e, 'Position').face ?? 1) < 0) ctx.scale(-1, 1); ctx.drawImage(img, -20 * scale, -15 * scale, 40 * scale, 17 * scale); ctx.restore(); }
      if (lit) { ctx.drawImage(pyreFire(Math.floor(timeMs / 120) % 4), cx - 19 * S, by - 34 * S, 38 * S, 38 * S); if (timeMs - (fireAt.get(e) ?? 0) > 160) { fireAt.set(e, timeMs); burst(p.x + Math.random() - 0.5, p.y - 1.2, Math.random() < 0.5 ? 'ember' : 'smoke'); } }
      continue;
    }
    const lifted = carcass && airborne(carcass, grid?.tickNow) ? airOf(carcass, grid.tickNow, grid.midStep ? 0 : alpha) : 0;   // lo lleva un ave (world/bird-haul.js)
    if (carcass && species !== 'human') {                                     // muerto: su cuerpo tirado, entero o comido, tapado si lo taparon (dead.js)
      const face0 = w.get(e, 'Position').face ?? 1;
      if (hung) { ctx.save(); ctx.translate(cx, by - mid); ctx.rotate(slack * face0); ctx.translate(-cx, mid - by); }
      drawDead(ctx, { hung: !!hung, species, sex, young, shrink, color: MOLTS.has(species) ? coatColor(w, e, g?.color) : brain?.eth?.silver === false ? `${g?.color}~b` : g?.color, seed: (e * 0.6180339) % 1, car: carcass, tick: grid?.tickNow ?? 0, pick: e === selected, at: p }, cx, by - lifted * TILE * cam.z, TILE * cam.z / 16 * BODY * (hd ? 1 : 1.15), face0, !lifted && wetAt(grid, p.x, p.y), timeMs, pxOval); if (hung) ctx.restore();
      continue;
    }
    const p0 = w.get(e, 'Position'), rx = p.rx ?? p.x, ry = p.ry ?? p.y, look = species === 'human' ? dressed(w, e, g ?? { color: '#999999' }, grid) : MOLTS.has(species) && g ? { ...g, color: coatColor(w, e, g.color) } : g && brain?.eth?.silver === false ? { ...g, color: `${g.color}~b` } : g ?? { color: '#999999' };
    const rigged = hd && species !== 'human' && !carcass;                    // de cerca, los animales vivos tienen cuerpo procedural (rig.js)
    const fit = carcass || !brain?.tox || air ? null : fitOf(brain, (grid?.tickNow ?? 0) + (grid?.tickAlpha ?? 0));   // enfermo por el Mutágeno: le dio un ataque y se retuerce (writhe.js)
    let pose = 'stand', blink = false, bob = 0, frame = 0;
    if (carcass) pose = 'dead'; else if (fit) pose = 'lie';
    else if (brain?.asleep || brain?.job?.type === 'Loaf' || brain?.job?.type === 'Convalesce' || (brain?.resting && !brain.job?.sit && !rigged && !mover?.path.length) || (brain?.job?.type === 'Brood' && !mover?.path.length)) pose = 'lie';
    else if (mover?.path.length && !rigged) {
      const f = Math.floor(walkPhase(e, rx, ry, timeMs, shrink, species === 'human' ? 16 : 12) * 4) % 4;   // ciclo: A, quieto, B, quieto (según lo que avanzó: los pies no resbalan)
      pose = f === 0 ? 'stepA' : f === 2 ? 'stepB' : 'stand';
      bob = hd && species === 'human' ? 0 : f % 2 ? 0 : -1; frame = f === 0 ? 1 : f === 2 ? 3 : 0;
    } else blink = (timeMs + phase) % 3200 < 140;                             // parpadeo
    const washed = !!mover?.washed && !!grid?.wave && !carcass && !air; let swims = !carcass && !air && !mover?.ashore && (species === 'human' ? washed || (mover?.swim > 1 || brain?.over != null) && brain?.canoe == null && !brain?.job?.aboard : !!mover?.swim && hasBody(species));   // lo agarró el agua, o ya no hace pie: nada con el lomo y la cabeza afuera
    if (brain?.sw && swims) { drawOtter(ctx, brain, { x: cx, y: floor, rx, ry, U: TILE * cam.z, p: PIXEL * cam.z * 0.5 * BODY * shrink * 0.95, ms: timeMs, color: look.color, pick: e === selected, run: brain.job?.phase === 'chase', ill: w.get(e, 'Vital')?.ill }); continue; }   // la nutria nadando, desde arriba
    const blow = swims ? blowTime(brain, species, (grid?.tickNow ?? 0) + (grid?.tickAlpha ?? 0)) : null;   // pegando mientras nada (wade.js)
    let sunk = 0;                                                         // cuántos puntos del cuerpo quedan bajo el agua (wade.js)
    if (!carcass && !air && !bo && grid) {
      const human = species === 'human'; let full = human ? (young ? 9 : 13) : hasBody(species) ? swimCut(species, shrink) : 0; const dry = brain?.perched != null || brain?.held != null || brain?.buried || brain?.nb?.egg || brain?.canoe != null || brain?.over != null || brain?.job?.aboard || brain?.job?.pz > 0;
      if (full && brain?.eth?.dive) full = Math.round(full * (1 + 0.68 * brain.eth.dive));   // hundido, con solo los ojos afuera (ai/sobek.js)
      let want = swims ? full : dry ? 0 : wadeRows(grid, rx, ry + 0.35, Math.floor(p.y) * grid.w + Math.floor(p.x), true, !!(mover?.ford || mover?.ashore));
      if (!swims && !human && full && want > hipOf(species, shrink) * 0.85) swims = true;   // el chico no hace pie: flota y nada
      want = Math.min(want, full, pose === 'lie' ? 3 : 99);
      let m = WADE.get(e); if (want && !m) WADE.set(e, m = {});
      if (m) { sunk = ease(m, want, timeMs); if (blow != null) sunk -= lift(blow) * (species === 'human' ? 5 : 1.5 * shrink); else if (swims && species === 'human' && brain?.job?.act === 'guard') sunk -= 1.5; sunk = Math.max(1, Math.round(sunk)); if (!m.sink) WADE.delete(e); }
      by += sunk * scale * (hd ? 1 : 0.5);
    }
    let sc = scale, drop = 0, shade = null;                                   // sc: lo que mide un punto del lienzo (las serpientes se pintan con el punto más fino); drop: cuántos sobresalen por debajo de los pies
    let img, dw, dh, iw, ih;                                                  // dw, dh: medida del animal; iw, ih: del lienzo que se dibuja
    const wear = species === 'human' ? unburden(outfit(w, e, brain, grid), w, e, brain, grid) : null;           // lo que lleva puesto o cargado: casco, corona, fardo, pasto, la caza
    if (hd && species === 'human' && (pose === 'lie' || pose === 'dead')) {   // aldeano acostado (dormido o muerto): el mismo cuerpo nuevo, acostado
      img = humanRig(p0, { x: rx, y: ry, t: timeMs / 1000, look, sex, young, old: lifeStage(w, e) === 'old', lie: pose === 'dead' ? 'dead' : fit ? 'writhe' : 'sleep', pick: e === selected, seed: (e * 0.6180339) % 1, fps: 30 });
      dw = 32 * scale; dh = 16 * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else if (hd && species === 'human' && !carcass) {                   // aldeano de cerca: cuerpo procedural (rig-human.js)
      img = villagerRig(w, e, p0, rx, ry, look, sex, young, mover, brain, timeMs, grid, e === selected || (wear.hold && heldBy(w, e) === selected), wear, ride); grip = img.grip;
      dw = 32 * scale; dh = 32 * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else if (rigged) {
      const fine = FINE[species] ?? 1;                                      // el ratón, tan chico, se pinta con el punto más fino: con el de todos era un manchón
      img = hasBody(species)                                               // cuerpo físico (body.js, beasts.js): pies que pisan, cola con inercia
        ? beastBody(e, { fit, species, color: look.color, sex, young, shrink: shrink * fine, x: rx * fine, y: ry * fine, run: !!mover?.run, wet: swims, brain, mover, mind: g?.mind, t: timeMs, pick: e === selected, face: p0.face ?? 1, vital: weather(w, e, grid, brain), fps: cam.z >= 5 ? 24 : 15, alpha, foe: foeOf(e, brain?.job, rx, fine), prey: brain?.mad?.z ? preyOf(w, brain, rx) : null, hurt: hurtOn(w, e, p0.face, (grid?.tickNow ?? 0) + (grid?.tickAlpha ?? 0)) })
        : animalRig(e, { species, sex, look, young, shrink, x: rx, y: ry, run: !!mover?.run, brain, mover, mind: g?.mind, t: timeMs, ink: e === selected ? PICK : INK });
      dw = Math.round(ANIMAL_W * shrink) * scale; dh = Math.round(ANIMAL_H * shrink) * scale;
      if (fine > 1) sc = scale / fine; else if (img.k) { sc = scale / img.k; drop = img.drop; if (!brain?.buried && !(brain?.perched != null)) shade = snakeShadow(img); }
      iw = (img.width - 2) * sc; ih = (img.height - 2) * sc;                  // con margen para la cabeza estirada y la cola
    } else if (species !== 'human' && hasBody(species)) {                 // de lejos: el mismo cuerpo, a la mitad
      const fr = beastFrame(species, { color: look.color, sex, young, shrink, pose: swims ? (species === 'atomo' || species === 'sobek' || species === 'aracne' || species === 'lobizon' || species === 'engendro' || species === 'socavon' || species === 'encono' || species === 'raigon' || species === 'amasijo' ? 'swim' : 'stand') : pose, q: (e * 0.6180339) % 1, pick: e === selected, zed: !!brain?.mad?.z && !carcass });
      img = half(fr.k ? half(fr) : fr);
      if (fr.raw) img.raw ??= half(fr.k ? half(fr.raw) : fr.raw);
      dw = 16 * shrink * scale; dh = 12 * shrink * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else if (species === 'human') {                                     // de lejos: el mismo aldeano, a la mitad
      const sat = ride && ride.how !== 'stand' ? { ride: { ...ride, u: Math.round((ride.u ?? 0) * 12) / 12 } } : null;   // sentado en un bote
      const some = crowded && !sat && !ride && e !== selected && !wear.flag && !wear.load && !wear.hold && !wear.bag && !wear.tied && !wear.crown && !wear.shroud;   // de a miles, los que no llevan nada raro comparten dibujos
      img = some ? humanCrowd(p0, look, sex, { young, old: lifeStage(w, e) === 'old', seed: (e * 0.6180339) % 1, pose, dir: pose === 'stand' || !mover?.path.length ? 'down' : farDir(p0, mover), ...wear }) : humanFar(look, sex, { young, old: lifeStage(w, e) === 'old', seed: (e * 0.6180339) % 1, pose, dir: pose === 'stand' || !mover?.path.length ? 'down' : farDir(p0, mover), pick: e === selected, ...wear, ...sat, ...(ride ? { dir: 'side', pose: 'stand' } : null) }); grip = img.grip;
      dw = 16 * scale; dh = 13 * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else {
      const img0 = hd ? animalFrame(species, sex, look, pose, blink, young) : spriteFrame(species, sex, look, pose, blink);
      const im = shrink === 1 ? img0 : pixelScale(img0, shrink);
      dw = iw = im.width * scale; dh = ih = im.height * scale;
      img = outlined(im, e === selected ? PICK : INK);
    }
    const pole = img.pole;                                                    // dónde agarra el estandarte
    const fore = !carcass && !sunk ? img.front : null;                        // el brazo que pasa por delante del que tiene agarrado (embrace.js)
    p.face = p0.face;
    const u = hd ? scale * 2 : scale, headTop = hd ? by - dh + 3 * scale : by - dh;   // medida para casco y corona
    if (damp > 0 && !air && !sunk) wetGround(ctx, pxOval, bo ? cam.x + bo.line * TILE * cam.z : cx, floor + scale * 0.6, dw * (bo ? 0.34 : 0.46), scale, damp);
    const far = bo ? 0.01 : air ? Math.max(0.45, 1 - air.z * 0.22) : 1;                   // más alto, sombra más chica
    ctx.fillStyle = 'rgba(0,0,0,0.25)';                                       // sombra, corrida hacia el sureste (la víbora enterrada y la boa en su rama no hacen)
    if (sunk) { /* en el agua no hay sombra ni anillo: están las ondas */ }
    else if (isSnake(species) && !carcass && hd) { if (shade) { ctx.save(); ctx.translate(cx, floor + drop * sc); if (p.face < 0) ctx.scale(-1, 1); ctx.globalAlpha = 0.25; ctx.drawImage(shade, -iw / 2 - sc, -ih - sc, iw + 2 * sc, ih + 2 * sc); ctx.restore(); } }   // la suya, con su misma forma
    else if (!ride && !brain?.buried && !(brain?.perched != null)) pxOval(ctx, cx + scale, floor + scale * 0.6, dw * 0.38 * far, dh * 0.1 * far, scale);
    const home = species === 'human' && !carcass && w.get(e, 'Home');
    if (home && !air && !sunk && !p.sill && !ride && brain?.canoe == null && grid?.terrColors && cam.z > 0.9) {                          // anillo con el color de su reino a los pies
      ctx.fillStyle = grid.terrColors[home.village ?? 0]; ctx.globalAlpha = 0.9;
      pxOval(ctx, cx, by + scale * 0.3, dw * 0.3, dh * 0.08, hd ? scale * 2 : scale, false); ctx.globalAlpha = 1;
    }
    if (carcass && bloody(carcass)) { ctx.fillStyle = 'rgba(122,32,26,0.55)'; pxOval(ctx, cx, by, dw * 0.3, dh * 0.08, scale); }
    // Quemándose: las llamas de atrás, el cuerpo chamuscado y, después, las de adelante (burning.js).
    const nowT = grid?.tickNow ?? 0, H = carcass ? null : w.get(e, 'Health'), burnt = carcass ? (BURNT.has(carcass.cause) ? 1 : 0) : searNow(H, nowT), lit = (carcass ?? H)?.aflame > nowT && !wetAt(grid, p.x, p.y);
    if (species === 'human' && brain?.job?.spread && brain.job.stall == null && !carcass) {              // el comerciante, con su manta tendida delante (ai/jobs/trade-jobs.js)
      const kinds = Object.entries(brain.trade?.bag ?? {}).filter(([, q]) => q > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k), S = TILE * cam.z / 16 * BODY;   // con el punto de las personas
      if (kinds.length) ctx.drawImage(build(wareFrame(kinds.slice(0, 3), grid?.terrColors?.[home?.village ?? 0] ?? '#a8463c'), cam.z), Math.round(cx - 20 * S), Math.round(by + S), 40 * S, 18 * S);
    }
    const lying = pose === 'lie' || pose === 'dead', fw = species === 'human' ? (lying ? 22 : 11) * (young ? 0.7 : 1) : dw / scale * 0.72, fh = species === 'human' ? (lying ? 8 : 21) * (young ? 0.7 : 1) : dh / scale * 0.62;
    const fitH = fit && species !== 'human' && !isSnake(species) ? paintedH(brain, img, img.height - drop - 1) : 0;
    const bit = carcass || !brain?.zbit || brain.mad?.z ? 0 : woundOf(brain, nowT);   // la mordida abierta de un zombie (world/bite-wound.js)
    if (bit) img = marked(img, { bit }, brain, (e * 0.6180339) % 1);
    const rot = carcass ? null : zombieLook(brain);                          // infectado o zombie (world/zombie.js)
    if (rot && !look.z) { const mk = markOf(species, g?.mut, H?.scar, rot); if (mk) img = marked(img, mk, H, (e * 0.6180339) % 1); }
    const tox = rot || carcass || species === 'human' ? null : toxLook(brain, w.get(e, 'Vital')?.ill);   // las manchas del Mutágeno (en la gente: el color de la piel y el pelo, en dressed)
    if (!rot && !carcass && species === 'human' && w.get(e, 'Sick')?.kind === 'peste') { const mk = markOf(species, null, 0, { k: 'peste', sev: w.get(e, 'Sick').severity }); if (mk) img = marked(img, mk, H, (e * 0.6180339) % 1); }
    if (!rot && !carcass && species !== 'human' && (g?.mut || H?.scar || H?.dose > 0 || tox?.k === 'peste' || tox?.k === 'mutageno')) { const mk = markOf(species, g?.mut, H?.scar, tox); if (mk) img = marked(img, mk, H, (e * 0.6180339) % 1); }   // secuelas de la radiación
    if (damp > 0) img = wetCoat(img, damp);
    if (burnt) img = charred(img, burnt, (e * 0.6180339) % 1);
    const banner = (x, pole, H) => drawBanner(ctx, e, { face: p.face, dir: mover?.path.length || hd ? p0.dir : 'down' }, x, by, scale, hd ? 1 : 0.5, timeMs, grid?.terrColors?.[home?.village ?? 0] ?? '#d23a4a', !!mover?.path.length, pole, H);
    if (wear?.flag && !carcass && !air && !sunk) banner(cx, pole);   // el estandarte del enviado: detrás del cuerpo, en su mano
    if (lit) { flamesBehind(ctx, cx, by, fw, fh, scale, timeMs, e % 97); burnSmoke(H ?? carcass, p.x, p.y, fw * scale / (TILE * cam.z), timeMs); }
    if (brain?.captive && !carcass) drawBonds(ctx, w, cam, p, brain.captive, cx, by, scale);
    if (species === 'human' && brain?.job?.type === 'SealHunt' && (brain.job.phase === 'drag' || brain.job.reel) && w.has(brain.job.body, 'Position')) { const q = w.get(brain.job.body, 'Position'); drawTow(ctx, cx, by - 0.42 * TILE * cam.z, cam.x + q.x * TILE * cam.z, cam.y + q.y * TILE * cam.z, scale); }   // la soga con que arrastra la foca
    const nb = brain?.nb, eg = nb?.egg && nowF < nb.at + nb.out ? Math.max(0, (nowF - nb.at) / nb.out) : null, eS = TILE * cam.z / 16 * BODY;   // saliendo del huevo
    ctx.save();
    if (eg != null) ctx.translate(0, sinkIn(ctx, nb.egg, eg, cx, by, eS));
    if (bo) { const X = Math.round(cam.x + bo.line * TILE * cam.z), W = dw * 3; ctx.beginPath(); ctx.rect(bo.side > 0 ? X : X - W, by - W * 2, W, W * 3); ctx.clip(); }   // lo que todavía está adentro no se ve
    if (brain?.job?.sink > 0 && !carcass) { ctx.beginPath(); ctx.rect(cx - iw, by - ih * 2, iw * 2, ih * 2 + 2 * scale); ctx.clip(); ctx.translate(0, brain.job.sink * dh * 0.66); }   // metiéndose en la tierra, o saliendo
    ctx.translate(cx, by - ih - (bo?.lift ?? 0) * TILE * cam.z + drop * sc + bob * scale - (carcass ? 0 : (brain?.job?.pz ?? 0) * TILE * cam.z));   // (en el aire: el salto del zorro y los del conejo)
    if (p.face < 0) ctx.scale(-1, 1);
    if (blow != null) ctx.translate(Math.round(dart(blow) * (species === 'human' ? 4 : 2.5 * shrink)) * scale, 0);   // se le tira encima
    if (bo?.tip) { ctx.translate(0, ih * 0.7); ctx.rotate(bo.tip); ctx.translate(0, -ih * 0.7); }   // la de la elefanta sale de punta para abajo
    if (hung) { ctx.translate(0, ih - mid); ctx.rotate(slack); ctx.translate(0, mid - ih); }
    else if (air) { const a = air.by === 'mano' ? Math.sin(timeMs / 230 + e) * 0.07 : air.by ? Math.sin(air.ang * 1.3) * 0.6 : 0; ctx.translate(0, ih * 0.4); ctx.rotate(a); ctx.translate(0, -ih * 0.4); }   // se hamaca en la mano y da vueltas en el tornado
    if (brain?.job?.roll != null && !carcass) { const c = Math.cos((brain.job.roll + alpha) * 0.42), m = hipOf(species, shrink) * (hd ? 1 : 0.5) * scale; ctx.translate(0, ih - m); ctx.scale(1, Math.sign(c || 1) * Math.max(0.35, Math.abs(c))); ctx.translate(0, m - ih); }   // el giro de la muerte: da vueltas sobre sí mismo
    if (fit && !sunk) { const W = writheAt(fit, timeMs / 1000, (e * 0.6180339) % 1), flat = !fitH; if (flat) { W.sy = 1; W.rot *= 0.5; W.dy *= 0.7; } ctx.translate(0, ih); applyWrithe(ctx, W, flat ? (species === 'human' ? 8 * scale : 0) : fitH * sc, scale); ctx.translate(0, -ih); }
    ctx.globalAlpha = carcass ? (carcass.how === 'water' && carcass.hid ? 0.45 : carcass.how === 'buried' && (carcass.hid ?? 0) > 0.6 ? 0 : 1) : p.seen ?? 1;   // enterrado no se ve; en el agua, apenas
    if (sunk) {                                                             // hasta la superficie se lo ve entero; de ahí para abajo, apagado
      const row = Math.max(1, img.height - drop - Math.max(1, Math.round(sunk * (hd ? 1 : 0.5) * scale / sc)) - 1);
      ctx.drawImage(img, 0, 0, img.width, row, -iw / 2 - sc, -sc, img.width * sc, row * sc); fadeRows(ctx, img, row, -iw / 2 - sc, -sc, sc);
      if (isSnake(species)) { const u = Math.round(img.width * 0.8); ctx.drawImage(img, u, row, img.width - u, img.height - row, -iw / 2 - sc + u * sc, -sc + row * sc, (img.width - u) * sc, (img.height - row) * sc); }   // la serpiente nada con la cabeza afuera
    } else { const a = [-iw / 2 - sc, -sc, iw + 2 * sc, ih + 2 * sc]; ctx.drawImage(img, ...a); if (fore) overlay(ctx, e, img, fore, a, performance.now()); }
    ctx.restore();
    if (brain?.job?.beam && species === 'atomo' && !carcass && hd) {        // el aliento atómico sale de la boca, y va encima de lo que toca
      const B = beastState(e), h = B.head, a = B.ha ?? 0, m = 5.2 * shrink, X = cx + p.face * (h[0] + Math.cos(a) * m) * sc, Y = by + (h[1] + Math.sin(a) * m + 2) * sc, j = brain.job.beam, t = TILE * cam.z;
      beams.push(() => drawAtomic(ctx, X, Y, cam.x + j.x * t, cam.y + (j.y - (j.n && brain.job.sky ? 0 : 0.5)) * t, sc, Math.min(1, (j.t + alpha) / j.n), timeMs, !!brain.job.sky));
    }
    if (sunk) ripples(ctx, cx, floor, dw * (species === 'human' ? 0.2 : isSnake(species) ? 0.42 : 0.34), scale, timeMs, e % 7, swims || !!mover?.path.length);
    if (sunk && blow != null && hd) { const k = species === 'human' ? 0.8 : Math.max(0.6, Math.min(1.8, dw / scale / 30)); strikeWash(ctx, cx + p.face * dw * (species === 'human' ? 0.24 : 0.4), floor, p.face, scale, blow, (e * 7 + (brain?.job?.next ?? 0)) % 97, k); }
    if (eg != null) openShell(ctx, nb.egg, eg, cx, by, eS, e * 0.618);
    if (!hd && (species === 'otter' || species === 'bear') && !carcass && !sunk) { const f = fareOf(brain); if (f) { const m = mouthAt(species, shrink); farFare(ctx, f, cx + p.face * (m[0] - 2.5) * scale / 2, by - m[1] * scale / 2, p.face, scale); } }   // de lejos, lo que pescó; de cerca lo pinta su cuerpo (mouthful.js)
    if (species === 'human' && !carcass && !air && !sunk && brain?.envoy && brain.canoe != null && !brain.asleep && !brain.inside) banner(ride ? cx - (p.face ?? 1) * 24 * scale * (hd ? 1 : 0.5) : cx, null, 31);   // en el barco, clavado en la popa
    if (species === 'human' && !carcass && !air && w.has(e, 'Soldier') && hasTorch(w, e, grid?.tickNow ?? 0)) drawTorch(ctx, e, { x: rx, y: ry, face: p.face, dir: mover?.path.length || hd ? p0.dir : 'down' }, cx, by, scale, hd ? 1 : 0.5, timeMs, brain?.job?.act === 'shake');
    if (lit) flamesFront(ctx, cx, by, fw, fh, scale, timeMs, e % 97);
    if (carcass?.hid > 0.05 && carcass.how !== 'water') {                 // tapado con tierra, ramas u hojas (ai/larder.js): el montón, por el medio del cuerpo
      const f = heapFrame(carcass.how ?? 'soil', carcass.hid, 24, 9, (e * 0.6180339) % 1), q = TILE * cam.z / 16 * BODY;
      ctx.drawImage(f.img, Math.round(cx - (f.ax + 1) * q), Math.round(by - f.ay * q), Math.ceil(f.img.width * q), Math.ceil(f.img.height * q));
    }
    if (ride && brain.job?.type === 'FishBoat') { const b = brain.job.boat, q = w.get(b, 'Position'); if (q && w.get(b, 'Boat').kind === 'boat') drawBoat(ctx, cam, q, w.get(b, 'Boat'), timeMs, b === selected, grid?.terrColors?.[w.get(b, 'Boat').village ?? 0] ?? '#d23a4a', true); }   // el costado, por delante de sus piernas
    if (species === 'human' && brain?.canoe != null && !carcass) { const q = w.get(brain.canoe, 'Position'), t = TILE * cam.z; if (q && w.get(brain.canoe, 'Boat').kind === 'cargo') drawBoat(ctx, cam, q, w.get(brain.canoe, 'Boat'), timeMs, brain.canoe === selected, grid?.terrColors?.[w.get(brain.canoe, 'Boat').village ?? 0] ?? '#d23a4a', true); else if (q) { drawUmiak(ctx, cam.x + q.x * t, cam.y + q.y * t, t, w.get(brain.canoe, 'Boat'), q.face ?? 1, timeMs, false, true, grid?.terrColors?.[w.get(brain.canoe, 'Boat').village ?? 0]); if (brain.job?.body != null && w.has(brain.job.body, 'Position')) { const z = w.get(brain.job.body, 'Position'); drawTow(ctx, cam.x + (q.x - 0.7 * (q.face ?? 1)) * t, cam.y + q.y * t, cam.x + z.x * t, cam.y + z.y * t, scale); } } }
    if (brain?.job?.type === 'WhaleHunt' && brain.job.aboard && !carcass) {   // de la borda para abajo no se los ve; si van y vienen del muelle, en el bote chico
      const b = brain.job.ship, bp = w.get(b, 'Position');
      if (brain.job.row) drawSkiff(ctx, cx, by, TILE * cam.z / 16); else if (bp) drawBoat(ctx, cam, bp, w.get(b, 'Boat'), timeMs, b === selected, grid?.terrColors?.[w.get(b, 'Boat').village ?? 0] ?? '#d23a4a', true);
    }
    const fishAt = brain?.job && (brain.job.type === 'FishShore' && brain.job.phase === 'cast' ? brain.job.water : (brain.job.type === 'FishBoat' || (brain.job.type === 'Umiak' && ride)) && brain.job.phase === 'fish' && !brain.job.vsShark ? brain.job.spot : null);
    if (fishAt && !carcass) (w.has(e, 'Net') && brain.job.type === 'FishShore' ? drawNet : drawLine)(ctx, cam, ride ? cx + (p.face ?? 1) * 6 * scale : cx, by - dh * (ride ? 0.28 : 0.7), p, ride ? [p.x - 0.5 + (p.face ?? 1) * 1.7, p.y - 0.1] : fishAt, scale, timeMs + phase);   // desde un bote, el corcho cae afuera, adelante
    if (brain?.march && brain.canoe != null) againOar(ctx, brain.canoe, timeMs);   // los remos de los otros, que el costado recién pintado tapó
    if (grip) { const args = [grip, cx, by, hd ? scale : scale / 2, p.face, ride.water, !hd]; drawOar(ctx, ...args); if (brain.canoe != null) holdOar(brain.canoe, timeMs, args); } else if (ride && brain.trade?.lead != null) againOar(ctx, brain.canoe, timeMs);   // el remo, en sus manos y por fuera del bote
    if (brain?.job?.type === 'Craft' && brain.job.recipe === 'whaleoil' && !carcass && !w.get(e, 'Mover')?.path.length) drawPot(ctx, cx + (p.face < 0 ? -1 : 1) * 9 * TILE * cam.z / 32, by, TILE * cam.z / 32, timeMs);
    if (w.has(e, 'Livestock') && !carcass && pose !== 'lie') {              // cencerro del ganado de la aldea
      const bx = cx + (p.face < 0 ? -1 : 1) * dw * 0.22, byy = by - dh * 0.42;
      ctx.fillStyle = '#5e3d22'; ctx.fillRect(bx - scale, byy - scale, scale * 2, scale * 0.8);
      ctx.fillStyle = '#f2c94c'; ctx.fillRect(bx - scale * 0.7, byy - scale * 0.2, scale * 1.4, scale * 1.4);
    }
  }
  flush(drawn); for (const f of beams) f(); if (grid?.silkShots?.length) drawSilkShots(ctx, cam, grid, timeMs, alpha);
  if (decks) drawBridges(ctx, cam, grid, picked?.k === 'puente' ? picked.o : null, vw, vh);
  owns(null);
}

// Plaza: el empedrado redondo (5x5 casillas) al ras del suelo; elegida, con un borde dorado.
function drawPlaza(ctx, cam, p, picked, vw, vh, art = plazaFrame()) {
  const t = TILE * cam.z, x = cam.x + (Math.floor(p.x) - 2) * t, y = cam.y + (Math.floor(p.y) - 2) * t;
  if (x > vw || y > vh || x + 5 * t < 0 || y + 5 * t < 0) return;
  ctx.drawImage(cam.z < HD_Z ? half(art) : art, x, y, 5 * t, 5 * t);
  if (picked) { ctx.strokeStyle = PICK; ctx.lineWidth = Math.max(1, cam.z * 0.8); ctx.beginPath(); ctx.arc(x + 2.5 * t, y + 2.5 * t, 2.42 * t, 0, Math.PI * 2); ctx.stroke(); }
}
// Fogata animada: llamas de 4 cuadros, chispas y humo.
// Las tumbas a medio cavar: donde las están haciendo (world/farewell.js).
function drawGraves(ctx, w, cam, grid, vw, vh) {
  for (const e of grid.dead) {
    const f = w.get(e, 'Carcass')?.fare; if (f?.kind !== 'bury' || !f.site || !(f.dug > 0)) continue;
    const S = TILE * cam.z / 16, x = cam.x + (f.site[0] + 0.5) * TILE * cam.z, y = cam.y + (f.site[1] + 1) * TILE * cam.z;
    if (x < -40 * S || y < -20 * S || x > vw + 40 * S || y > vh + 20 * S) continue;
    ctx.drawImage(graveFrame(f.dug, f.fill ?? 0), Math.round(x - 11 * S), Math.round(y - 15 * S), 30 * S, 18 * S);
  }
}
const BURNT = new Set(['lava', 'fuego', 'explosión', 'meteorito', 'rayo']);                               // de qué murió el que queda carbonizado
const fireAt = new Map();
function drawFire(ctx, fx, fy, x, bottom, S, t, e) {                          // fx, fy: el lugar de la fogata en el mapa, de donde salen las chispas y el humo
  const f = Math.floor(t / 140) % 4;
  ctx.drawImage(build(bonfire(f), S * 16 / TILE), x - 17 * S, bottom - 32 * S, 34 * S, 34 * S);
  if (t - (fireAt.get(e) ?? 0) > 260) { fireAt.set(e, t); burst(fx, fy - 0.95, Math.random() < 0.6 ? 'ember' : 'smoke'); }
}
// Huevo en su nidito de paja (7x5): cáscara crema con sombra a la derecha y contorno oscuro, como el resto del arte.
const SCRAP = { meat: ['.w...w.', 'wmmwwwo', '.o...o.'], fish: ['..b....', 'bebo.o.', 'bbwwwwb', '.b.o.ob'], bread: ['..tt...', '.ttTt..', '.TTTb.t'] }, SCRAP_C = { t: '#d9a45c', T: '#b87a3a', w: '#f1ead8', o: '#c8bca0', m: '#b8584a', b: '#8aa0b0', e: '#1d1712' };
function drawScrap(ctx, kind) {
  ctx.fillStyle = 'rgba(30,25,20,0.25)'; ctx.fillRect(-3, 2, 7, 1);
  (SCRAP[kind] ?? SCRAP.meat).forEach((r, y) => { for (let x = 0; x < r.length; x++) if (SCRAP_C[r[x]]) { ctx.fillStyle = SCRAP_C[r[x]]; ctx.fillRect(x - 3, y - 2, 1, 1); } });
}
const eggMemo = new Map();
function eggSprite(cracked, soft = false, bad = null) {                                // soft: los de serpiente, alargados, de cáscara blanda y sin nido, medio tapados de tierra
  const key = `${cracked}${soft}${bad}`; if (eggMemo.has(key)) return eggMemo.get(key);
  const rows = soft ? ['.......', '.wwwww.', 'kwwwwhk', '.khhhk.', '..kkk..'] : ['..kkk..', '.kwwhk.', '.kwwhk.', 'bbkkkbb', '.BbBbB.'], C = { k: '#3a2a1a', w: '#f4ecd8', h: '#d2c4a4', b: '#d8b060', B: '#a07a30', c: '#6e5a48' };
  if (cracked) { if (soft) rows[2] = 'kwwcwhk'; else rows[1] = '.kwchk.'; }
  if (bad) { Object.assign(C, bad === 'broken' ? { y: '#f2bc3a', Y: '#d8922a' } : { w: '#8a8f70', h: '#5c624a', c: '#343a30' }); if (soft) rows[bad === 'broken' ? 1 : 2] = bad === 'broken' ? '.wyYyw.' : 'kwcwwhk'; else if (bad === 'broken') { rows[0] = '.......'; rows[1] = '.kyYyk.'; } else rows[1] = '.kcwhk.'; }   // no va a nacer (world/egg-fate.js)
  const c = document.createElement('canvas'); c.width = 7; c.height = 5; const x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (C[ch]) { x.fillStyle = C[ch]; x.fillRect(i, j, 1, 1); } }));
  eggMemo.set(key, c);
  return c;
}
// Árboles visibles (más una franja, porque son altos), tocones y brotes, como elementos a ordenar por altura.
// De cerca, cercas, puertas, empalizadas y murallas terminadas se ordenan con todo lo demás.
function wallItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 3);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, k = grid.built[i];
    if (!planSeen(grid, i) && GROUND[k]) list.push({ wall: i, kind: k, x: tx, y: ty + GROUND[k] / 16 });
  }
}
function treeItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z, now = grid.tickNow ?? 0, parched = (grid.dryDays ?? 0) >= 4, leavesOf = (kind, x, y) => (parched && kind[0] === 'saguaro' ? '-' : '') + foliage(kind[1], lookOf(grid.map.bio[y * grid.w + x]), hash(x, y, (grid.map.seed ?? 0) + 5)), hives = new Map((grid.hives ?? []).map(h => [h.y * grid.w + h.x, h]));
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 2), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 2), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 4);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx;
    if (grid.tree[i]) { const k = treeAt(grid, i), burn = grid.fire?.[i]; if (k) list.push({ plant: true, x: tx, y: ty + 0.85, much: burn ? 0 : fruitLevel(grid, i), hv: hives.get(i), k: [k[0], leavesOf(k, tx, ty)], at: burn ? i : null }); continue; }   // hv: panal colgado   // at: arde, y el fuego le va subiendo
    const until = grid.treeCutUntil[i];
    if (!until || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i]) continue;
    const kind = treeAt(grid, i); if (!kind) continue;
    const left = until - now;
    const snag = grid.snag?.[i], stage = snag && burntStage(grid, i, left), sag = kind[0] === 'saguaro';
    if (stage === 'gone') continue;                                           // un cactus quemado que ya se deshizo
    if (stage === 'up') { list.push({ plant: true, x: tx, y: ty + 0.85, snag, sag, hot: (grid.burnt?.[i] ?? 0) > 57 }); continue; }   // árbol quemado, en pie
    if (stage === 'down') {                                      // ya se cayó: tronco en el suelo, la base sola, o se hizo ceniza
      const v = Math.floor(hash(tx, ty, 61) * 5);
      if (v < 3 || sag) list.push({ plant: true, x: tx, y: ty + 0.62 + hash(tx, ty, 63) * 0.3, stump: 'fallen', sag, v, flip: hash(tx, ty, 62) < 0.5 });
      continue;
    }
    if (left > SAPLING_TICKS && left <= ROT_TICKS) continue;                  // el tocón ya se pudrió y todavía no brota
    if (left > SAPLING_TICKS) list.push({ plant: true, x: tx, y: ty + 0.8, stump: 'stump', v: stumpLook(kind[0], tx, ty, left), shape: kind[0], snow: grid.map.bio[i] === B.frost });
    else list.push({ plant: true, x: tx, y: ty + 0.8, stump: 'sapling', shape: kind[0], leaves: leavesOf(kind, tx, ty), v: growStage(left) });   // brote, arbolito y árbol joven
  }
}
// Viento: la copa se mece en franjas (arriba más, el tronco quieto), cada árbol con su propio ritmo; las ráfagas
// pasan como una ola por el bosque (la fase depende de la posición). De lejos se dibuja entero, no se nota.
function swayOf(S, it, timeMs, stiff) {
  if (S < 1.2) return 0;
  const t = (timeMs ?? 0) / 1000, hx = it.sway ??= hash(it.x, it.y | 0, 41);
  const gust = 0.55 + 0.45 * Math.sin(t * 0.37 + it.x * 0.21 + it.y * 0.07);
  const sway = Math.sin(t * (1.3 + hx * 0.5) + hx * 6.28 + it.x * 0.35);
  return Math.max(-2, Math.min(2, Math.round(sway * gust * stiff * (0.9 + hx * 0.6) * 1.7)));
}
const liftAt = (r, H) => Math.pow(Math.max(0, 1 - (r + 0.5) / H / 0.78), 1.4);   // cuánto se corre cada fila
export function swayDraw(ctx, img, x, y, w, h, S, it, timeMs, stiff = 1) {
  const k = swayOf(S, it, timeMs, stiff);
  if (!k) { ctx.drawImage(img, x, y, w, h); return; }
  const f = swayFrame(img, k), u = w / img.width;                   // la copa corrida k texeles arriba, nada en el tronco
  ctx.drawImage(f, x - 2 * u, y, w + 4 * u, h);
}
// Cuadro ya corrido (se arma una vez por árbol y desplazamiento): cada fila se corre según su altura, en texeles enteros.
const swayCache = new WeakMap();
function swayFrame(img, k) {
  let m = swayCache.get(img);
  if (!m) swayCache.set(img, m = new Map());
  let c = m.get(k);
  if (c) return c;
  const W = img.width, H = img.height;
  c = document.createElement('canvas'); c.width = W + 4; c.height = H;
  const x = c.getContext('2d');
  for (let r = 0; r < H; r++) {
    const lift = liftAt(r, H);
    x.drawImage(img, 0, r, W, 1, 2 + Math.round(k * lift), r, W, 1);
  }
  m.set(k, c);
  return c;
}
const hidden = new Map(), fades = new Map(), BUSH_FOOT = 0.75;                 // BUSH_FOOT: a qué altura de su casilla se ordena una mata
// Lo elegido que no es un animal (árbol, tocón, panal, cueva): se dibuja con el borde amarillo, como los animales.
let picked = null;
export function setPicked(t) { picked = t ?? null; }
const treePicked = (grid, it) => picked && ((picked.k === 'tree' && picked.i === Math.floor(it.y) * grid.w + it.x) || (picked.k === 'hive' && it.hv && picked.o === it.hv));
function behindCanopy(it, cx) {                                 // ¿hay algún animal debajo de la copa, detrás del tronco?
  if (it.hides !== undefined) return it.hides;                              // (se mira cada vez que se rehace la lista de árboles: después se aclara de a poco)
  const base = it.y + 0.15, big = it.k?.[0] === 'ceiba', up = big ? 3.5 : 2.6, half = big ? 1.4 : 0.95;
  for (let ty = Math.floor(base - up); ty <= Math.floor(it.y); ty++) for (let tx = Math.floor(cx - half); tx <= Math.floor(cx + half); tx++) {
    const a = hidden.get(tx + ty * 4096); if (!a) continue;
    for (let i = 0; i < a.length; i += 4) if (a[i + 1] < it.y - 0.05 && a[i + 1] > base - up && Math.abs(a[i] - cx) < (a[i + 1] > base - 0.75 ? 0.2 + a[i + 3] / 2 : half)) return it.hides = true;   // al pie, solo lo tapa el tronco
  }
  return it.hides = false;
}
function behindBush(x, y, top = y - 0.35) {                                       // ¿hay algún animal o aldeano tapado por la mata de la casilla (x, y)?
  for (let ty = y - 1; ty <= y + 1; ty++) for (let tx = x - 2; tx <= x + 2; tx++) {
    const a = hidden.get(tx + ty * 4096); if (!a) continue;
    for (let i = 0; i < a.length; i += 4) if (a[i + 2] != null && a[i + 2] < y + BUSH_FOOT && a[i + 1] > top && a[i + 1] < y + 0.95 && Math.abs(a[i] - x - 0.5) < 0.5 + a[i + 3]) return true;
  }
  return false;
}
// ¿Hay algún animal o aldeano tapado por esta piedra o este mineral? 'flat': hay uno a ras del suelo, que ya está dibujado.
function behindOre(it) {
  const y0 = Math.floor(it.y); let who = null;
  for (let ty = y0 - 2; ty <= y0 + 1; ty++) for (let tx = it.x - 2; tx <= it.x + 2; tx++) {
    const a = hidden.get(tx + ty * 4096); if (!a) continue;
    // a[i + 2] es el orden de dibujo, 0,15 más arriba de los pies; los de -1 (a ras del suelo) pisan en su y
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 2] == null) continue;
      if (a[i + 2] < 0) { if (oreTouches(it.ore, a[i], a[i + 1], 0.2 + a[i + 3] / 2)) return 'flat'; }   // aunque lo tape otro: el suelo de abajo lo borraría
      else if (a[i + 2] < it.y && oreHides(it.ore, a[i], a[i + 2] + 0.15, 0.1 + a[i + 3] / 2)) who = 'up';
    }
  }
  return who;
}
const canopyAlpha = (it, cx, timeMs) => fadeTo(it.x * 4096 + it.y, behindCanopy(it, cx) ? 0.42 : 1, timeMs);
function fadeTo(key, want, timeMs) {                              // se aclara y se vuelve a cerrar de a poco
  if (!settings.seeThrough) want = 1;                             // apagado en Ver («Transparencia»): nada se aclara, quien pasa por detrás queda tapado
  let f = fades.get(key);
  if (!f) { if (want === 1) return 1; fades.set(key, f = { a: 1, t: timeMs }); }
  const k = 1 - Math.exp(-Math.max(0, Math.min(200, timeMs - f.t)) / 120);
  f.a += (want - f.a) * k; f.t = timeMs;
  if (want === 1 && f.a > 0.98) { fades.delete(key); return 1; }
  return f.a;
}
function drawBush(ctx, cam, grid, i, timeMs, vw, vh) {
    if (grid.grassMax(i) === 0) return;
    const sx = cam.x + ((i % grid.w) + 0.5) * TILE * cam.z, sy = cam.y + (((i / grid.w) | 0) + 0.85) * TILE * cam.z;
    const m = 10 + 2 * TILE * cam.z;
    if (sx < -m || sy < -m || sx > vw + m || sy > vh + m) return;
    const n = Math.floor(grid.berries[i]), burnt = grid.map.rad?.[i] ? BUSH_CHAR + 1 : grid.burnt?.[i] ?? 0, isPicked = picked?.k === 'bush' && picked.i === i;
    if (burnt > BUSH_CHAR) {                                                  // quemado: ramitas negras (rebrota a la semana)
      const img = burntBushFrame(burnt <= BUSH_SPROUT, isPicked); standing(ctx, cam.z >= HD_Z * 0.8 ? img : half(img), sx, sy, TILE * cam.z / 16, cam.z >= HD_Z * 0.8 ? 1 : 2); return;
    }
    const u = TILE * cam.z / 16, x = i % grid.w, y = (i / grid.w) | 0, bv = Math.floor(hash(x, y, 91) * 3), look = lookOf(grid.map.bio[i]), img = grid.fire?.[i] ? burningBush(n, look, bv, climb(spent(grid, i)), isPicked) : tornState(grid, i) ? tornBushFrame(tornState(grid, i) === 'mend', look, bv, isPicked) : berryBushFrame(n, look, bv, isPicked);
    if (cam.z >= HD_Z * 0.8) {
      const fa = cam.z >= HD_Z ? fadeTo(-1 - i, behindBush(x, y) ? 0.42 : 1, timeMs) : 1;
      if (fa < 1) ctx.globalAlpha = fa;
      swayDraw(ctx, img, sx - 17 * u, sy - 22 * u, 34 * u, 26 * u, u, { x, y }, timeMs, 0.45);
      if (fa < 1) ctx.globalAlpha = 1;
    } else standing(ctx, half(img), sx, sy, u, 2);
}
// Pega un dibujo con el pie en (x, y). k: píxeles de arte por cada píxel del dibujo (2 en los de lejos).
function standing(ctx, img, x, y, S, k = 1) { ctx.drawImage(img, x - img.width / 2 * S * k, y + 4 * S - img.height * S * k, img.width * S * k, img.height * S * k); }
function drawTree(ctx, cam, it, timeMs, grid, vw = 1e9, vh = 1e9) {
  const pick = !!(grid && treePicked(grid, it));
  const S = TILE * cam.z / 16, jit = (it.jit ??= hash(it.x, it.y | 0, 77) - 0.5) * 5 * S;
  const cx = cam.x + (it.x + 0.5) * TILE * cam.z + jit, bottom = cam.y + (it.y + 0.15) * TILE * cam.z;
  const put = (img, k = S) => ctx.drawImage(img, cx - img.width / 2 * k, bottom + 2 * k - img.height * k, img.width * k, img.height * k);
  if (it.stump) {
    const img = it.stump === 'stump' ? stumpFrame(it.shape, it.snow, pick, it.v) : it.stump === 'fallen' ? (it.sag ? fallenCactusFrame(it.v % 2, pick) : fallenSnagFrame(it.v, pick)) : it.v > 1 ? youngFrame(it.shape, it.leaves, Math.floor(hash(it.x, it.y | 0, 91) * VARIANTS), pick) : saplingFrame(it.shape, it.leaves, it.v, pick);
    if (it.flip) { ctx.save(); ctx.translate(2 * cx, 0); ctx.scale(-1, 1); put(img); ctx.restore(); return; }
    put(img, it.stump === 'stump' ? S * stumpSize(it.shape) : S); return;
  }
  if (it.snag && it.sag) { put(treeFrame('saguaro', it.hot ? 'ember' : 'char', Math.floor(hash(it.x, it.y | 0, 91) * VARIANTS), false, pick)); return; }
  if (it.snag) { put(snagFrame(it.snag === 1, Math.floor(hash(it.x, it.y | 0, 91) * 3), it.hot, pick)); return; }
  const [shape, leaves] = it.k, shade = it.shade ??= shadowFrame(shape, isBare(leaves));
  const img = it.at != null && grid.fire[it.at] ? burningTree(shape, leaves, Math.floor(hash(it.x, it.y | 0, 91) * VARIANTS), !!it.hv, climb(spent(grid, it.at)), grid.fireTop?.has(it.at), pick) : it.pick === pick ? it.img : (it.pick = pick, it.img = treeFrame(shape, leaves, Math.floor(hash(it.x, it.y | 0, 91) * VARIANTS), !!it.hv, pick, it.much)), w = img.width * S;
  const seen = cx + w > 0 && cx - w < vw && bottom + 12 * S > 0 && bottom - (img.height + 4) * S < vh;   // fuera de la pantalla, solo se lleva la cuenta de si está aclarado
  if (seen) ctx.drawImage(shade, cx + (4 - shade.width / 2) * S, bottom - (1.5 + shade.height / 2) * S, shade.width * S, shade.height * S);
  const at = grid ? Math.floor(it.y) * grid.w + it.x : -1;
  if (grid?.lava?.[at] > 0.02 && grid.fire?.[at]) {                          // metido en la lava: se le quema el pie y se va hundiendo
    const left = grid.fire[at] - (grid.tickNow ?? 0) % 10, d = Math.round(Math.max(0, 1 - Math.max(0, left) / 60) * (img.height - 6));
    if (d) { ctx.drawImage(img, 0, 0, img.width, img.height - d, cx - w / 2, bottom - (img.height - 2 - d) * S, w, (img.height - d) * S); return; }
  }
  const fa = canopyAlpha(it, it.x + 0.5 + jit / (TILE * cam.z), timeMs);
  if (fa < 1 && seen) ctx.globalAlpha = fa;
  const stiff = shape === 'saguaro' ? 0 : shape === 'pine' ? 0.6 : 1, crown = o => swayDraw(ctx, o, cx - w / 2, bottom - (img.height - 2) * S, w, img.height * S, S, it, timeMs, stiff);
  if (seen) crown(img);
  it.put = crown; it.fa = fa; it.lean = row => Math.round(swayOf(S, it, timeMs, stiff) * liftAt(row, img.height)) * S;   // lo que vive en él se mece igual (in-trees.js)
  if (!seen) return;
  if (fa < 1) ctx.globalAlpha = 1;
  const wide = shape === 'acacia' ? 1.2 : 1;                                 // el ancho con que HIVE_AT mide la boca del panal
  if (it.hv) drawHoneyDrip(ctx, it.hv, shape, cx - 17 * S * wide, bottom - 48 * S, S * wide * 34 / 32, S * 50 / 48, timeMs);
}
// Aldeano de cerca: lo que necesita su cuerpo procedural (hacia dónde va, qué hace, cómo está, qué mira, el terreno).
// Lo que lleva puesto o cargado, dibujado con su cuerpo (rig-human.js).
// Con un bebé en brazos no lleva armas ni la cesta grande: una bolsita al costado, y solo si tiene algo adentro (world/motherhood.js).
function unburden(o, w, e, brain, grid) {
  if (!laden(w, e, grid?.tickNow ?? 0)) return o;
  const g = o.bag ? bagOf({}, w.get(e, 'Inventory')?.items, false) : null;
  return { ...o, arms: null, sword: false, lance: false, shield: 0, helm: false, bag: g ? { ...g, n: 1 } : null };
}
function outfit(w, e, brain, grid) {
  const sol = w.get(e, 'Soldier'), job = brain?.job, inv = w.get(e, 'Inventory')?.items;
  const lain = job?.type === 'Bury' && job.arms ? w.get(job.dead, 'Carcass') : null, who = job?.arms ? heldBy(w, e) : null, hold = who != null ? heldLook(w, who, dressed(w, who, w.get(who, 'Genes') ?? { color: '#999999' }, grid), (who * 0.6180339) % 1) : null, load = hold ? 'person' : job?.type === 'Offer' && job.load ? (job.load === 'flowers' ? 'posy' : 'alms:' + job.load) : lain ? 'dead' : brain?.loaded ? 'pack' : job?.slab || (inv?.stone > 0 && !brain?.inside && ['Mine', 'Haul', 'Mason'].includes(job?.type) && w.get(e, 'Person')?.race === 'dwarf' && w.get(e, 'Mover')?.path.length) ? 'slab' : job?.orb ? 'orb' : job?.clay > 0 ? 'melt' : (job?.type === 'Caravan' && job.phase !== 'load' && !job.spread) || (job?.type === 'Envoy' && brain.envoy && Object.keys(brain.envoy.gift).length) ? 'pack' : job?.water > 0 && job.type === 'WaterHerd' ? 'bucket' : job?.type === 'Fodder' && job.phase === 'carry' ? (job.grain ? 'sheaf' : 'grass') : job?.type === 'Craft' && job.recipe === 'bread' && w.get(e, 'Mover')?.path.length && (job.phase === 'bring' || (job.phase === 'grind' && job.lots > 2)) ? (job.phase === 'bring' ? 'alms:bread' : 'sheaf') : (job?.type === 'Haul' || (job?.type === 'Farm' && w.get(e, 'Mover')?.path.length)) && inv?.wheat >= 10 ? 'sheaf' : job?.type === 'Iglu' && (job.phase === 'carry' || job.phase === 'lay') ? 'snow' : (job?.type === 'HuntGame' || job?.type === 'Flense' || job?.type === 'UnloadShip') && job.phase === 'home' ? 'game' : null;
  const RA = RACE_ARMS[sol?.weapon], away = brain?.asleep || brain?.inside || job?.type === 'HuntGame' || job?.type === 'Sleep' || job?.type === 'Rest';   // el arma de su raza: la deja para dormir, y caza con lanza
  if (brain?.captive) return { flag: false, arms: null, hold: null, bag: null, helm: false, crown: 0, sword: false, lance: false, shield: 0, load: null, bones: false, feather: false, shroud: null, tied: !brain.asleep };   // preso: sin armas y con las manos atadas
  return { flag: !!brain?.envoy && brain.canoe == null && brain.envoy.phase !== 'load' && brain.envoy.phase !== 'build' && !brain.asleep && !brain.inside, arms: w.get(e, 'Arms')?.kind ?? (away ? null : RA?.kind ?? null), hold, bag: load ? null : bagOf(job, inv, w.has(e, 'Basket')), helm: !!sol && !w.get(e, 'Person')?.race, crown: crownArt(w, e), sword: !!sol?.weapon && sol.weapon !== 'lanza' && !RA, lance: sol?.weapon === 'lanza' || (sol?.weapon === 'lanzaorca' && !away), shield: sol?.shield > 0 ? (sol.shield > SHIELD.lasts * 0.35 ? 1 : 2) : brain?.gear?.k === 'escudo' && !brain.asleep ? (brain.gear.left > 38 ? 1 : 2) : 0, load, bones: load === 'game' && (inv?.bones ?? 0) > 0, feather: load === 'game' && (inv?.feather ?? 0) > 0, shroud: lain ? [heads(lain.who) ? grid?.terrColors?.[lain.town ?? 0] ?? '#d23a4a' : '#a68a5c', lain.who.young ? 1 : 0, ...(lain.fare?.nea ? ['hide'] : [])] : null };
}
// La bolsa de juntar: se ve mientras cosecha y mientras lleve fruta, bayas u hojas encima, llena según cuánto tenga.
const GATHERED = ['berries', ...Object.keys(GOOD_COLOR).filter(k => k !== 'oil')];
function bagOf(job, inv, basket) {
  if (job?.type === 'Manure') return job.phase === 'spread' ? { item: 'walnut', n: 3 } : null;   // la bolsa con bosta: del color de las nueces
  if (basket) {                                                            // la cesta (world/basket.js) se ve siempre, con lo que más tenga adentro
    let item = '', most = 0, all = 0;
    for (const k in inv ?? {}) if (inv[k] > 0) { all += inv[k]; if (inv[k] > most) { most = inv[k]; item = k; } }
    const bunch = item === 'banana' && most >= 3;
    return { basket: true, bunch, item: bunch ? '' : item, n: bunch ? 0 : Math.min(3, Math.ceil(all / 5)) };
  }
  let item = null, n = 0;
  if (inv) for (const k of GATHERED) if ((inv[k] ?? 0) > n) { n = inv[k]; item = k; }
  if (item === 'banana' && n >= 3) return { item, n: 3, bunch: true };      // el cacho entero va al hombro
  if (item && n >= 1) return { item, n: n < 3 ? 1 : n < 6 ? 2 : 3 };
  return pluckAct(job) && job.item !== 'banana' && job.type !== 'Honey' && job.act !== 'branch' ? { item: job.item ?? 'berries', n: 0 } : null;
}
// La carreta del mercader, donde paró (world/camp-fire.js).
function drawCart(ctx, cam, st, p, S, snowy) { const [X, Y] = st.cart ?? cartSide(st, p), T = TILE * cam.z; ctx.drawImage(build(cartFrame(snowy), cam.z), cam.x + X * T, cam.y + Y * T - 30 * S, 40 * S, 32 * S); }
// Las vasijas y los ladrillos que hay guardados, al pie del edificio (render/pots.js).
// La fogata de un campamento con techo de verdad (o del castillo viejo del centro): al costado, en tierra firme.
function sideFire(ctx, st, p, grid, cam, S, timeMs, e) {
  if (!fireAside(st) || st.wet > (grid?.tickNow ?? 0)) return;
  const [fx, fy] = fireSpot(grid, p, st); drawFire(ctx, fx, fy, cam.x + fx * TILE * cam.z, cam.y + fy * TILE * cam.z, S * 0.9, timeMs, e);
}
function drawPots(ctx, cam, inv, x, y, S, snowy) {
  const I = inv?.items; if (!I || !(I.pot || I.rawpot || I.brick)) return;
  ctx.drawImage(build(potsFrame(I.pot ?? 0, I.rawpot ?? 0, I.brick ?? 0, snowy), cam.z), x, y, 26 * S, 14 * S);
}
// Cómo se junta cada cosa: estirándose hasta la rama, a la altura de las manos, agachado, con una vara, o cortando el tallo.
const HOW = { coconut: 'pole', baobab: 'pole', date: 'pole', pitaya: 'pole', banana: 'hack', sunseed: 'pluck', tuna: 'pluck', cotton: 'stoop', chamomile: 'stoop', mint: 'stoop', aloe: 'stoop', biznaga: 'stoop', shroom: 'stoop' };
function pluckAct(job) {
  if (job?.type === 'PickFruit') return job.next ? HOW[job.item] ?? 'reach' : null;
  if (job?.type === 'Dry') return job.phase === 'work' ? 'reach' : null;
  if (job?.type === 'Forage') return job.next ? 'pluck' : null;
  if (job?.act === 'branch') return 'hack';                               // corta una rama para la caña
  if (job?.type === 'Honey') return !job.t ? null : job.t < 50 ? 'smoke' : job.hv.kept ? 'pluck' : 'reach';
  return null;
}
// El que está en la torre de vigía o subiendo por la escalera (world/lookout.js). Arriba se lo ve de la baranda para arriba.
// Lo que cuelga en el secadero: cada pieza en su lugar, con el viento que la mueve apenas (rack.js).
function drawHung(ctx, st, cx, by, S, ms) {
  for (const p of [...hungOn(st)].sort((a, b) => a.s - b.s)) {
    const at = RACK_AT[p.s]; if (!at) continue;
    const img = pieceFrame(p.k, stageOf(p), Math.sin(ms / 640 + p.s * 0.9 + cx * 0) > 0.55 ? 1 : 0);
    ctx.drawImage(img, cx + (at[0] - 34) * S, by + (at[1] - 63) * S, img.width * S, img.height * S);
  }
}
function drawLookout(ctx, w, t, grid, cam, cx, by, S, ms, selected) {
  const e = lookoutAt(w, t), b = e != null && w.get(e, 'Brain'), j = b?.job; if (!j || !b.inside) return;
  const q = w.get(t, 'Position'), L = LOOKOUT_AT, u = 66 / 64 * S, X = cx - 33 * S + (L.x + 0.5) * u, up = j.up >= 1, foot = by - 62 * S + (L.base + (L.foot - L.base) * j.up) * u;
  drawBehind(ctx, w, e, grid, cam, X, foot, up ? by - 62 * S + L.rail * u : null, q.x, q.y - j.up * 2, S, ms, selected);
  if (up && towerLit(grid?.tickNow ?? 0)) drawTorch(ctx, e, { dir: 'down', face: 1, x: q.x, y: q.y - 2 }, X + 5 * S, foot, S * (cam.z >= HD_Z ? BODY : BODY * 2), 1, ms, false);
}
// Lo que hay sobre el mostrador del puesto de mercado, lo que trajo el que vino a comerciar y el que atiende, atrás (world/stall.js).
function drawStall(ctx, w, t, grid, cam, cx, by, S, ms, selected) {
  const e = keeperIn(w, t), u = 66 / 64 * S, L = STALL_AT, Y = by - 62 * S, q = w.get(t, 'Position'), has = bag => Object.keys(bag ?? {}).filter(k => bag[k] > 0);
  if (e != null) drawBehind(ctx, w, e, grid, cam, cx - 33 * S + (L.x + 0.5) * u, Y + L.foot * u, Y + L.rail * u, q.x, q.y, S, ms, selected);
  let guest = null; const h = e != null ? w.get(e, 'Brain').host?.e : null, T = h != null && w.get(h, 'Brain')?.job?.spread ? w.get(h, 'Brain').trade : null; if (T) guest = has(T.bag)[0] ?? null;
  const L1 = has(onCounter(w, t)), kinds = [L1[0] ?? null, L1[1] ?? null, guest ?? L1[2] ?? null, guest ? L1[2] ?? null : L1[3] ?? null];
  if (kinds.some(Boolean)) ctx.drawImage(build(stallWares(kinds), cam.z), cx - 33 * S, Y, 66 * S, 66 * S);
}
// La torre, la defensa, el taller y el mercado de las otras razas (race-town.js), con quien los esté usando: el que sube o mira, el que atiende y lo que ofrece.
function drawTown(ctx, w, t, st, grid, cam, p, ms, selected) {
  const T = TILE * cam.z, S = T / 16, [x, y0, u] = drawTownArt(ctx, cam.x + p.x * T, cam.y + p.y * T, T, st, t === selected, ms, grid?.tickNow ?? 0);
  if (st.kind === 'lookout') {
    const e = lookoutAt(w, t), b = e != null && w.get(e, 'Brain'), j = b?.job; if (!j || !b.inside) return;
    const up = j.up >= 1, foot = y0 + (10 - (10 + FLOOR) * j.up) * u; drawBehind(ctx, w, e, grid, cam, x, foot, up ? y0 - RAIL * u : null, p.x, p.y - j.up * 2, S, ms, selected);
    if (up && towerLit(grid?.tickNow ?? 0)) drawTorch(ctx, e, { dir: 'down', face: 1, x: p.x, y: p.y - 2 }, x + 5 * S, foot, S * (cam.z >= HD_Z ? BODY : BODY * 2), 1, ms, false);
  } else if (st.kind === 'market') {
    const e = keeperIn(w, t), items = onCounter(w, t), L = Object.keys(items).filter(k => items[k] > 0); if (e != null) drawBehind(ctx, w, e, grid, cam, x, y0 - STAND * u, y0 - DESK * u, p.x, p.y, S, ms, selected);
    if (L.length) ctx.drawImage(build(stallWares([L[0], L[1] ?? null, L[2] ?? null, L[3] ?? null]), cam.z), x - 27 * S, cam.y + (p.y + 0.9) * T - 62 * S, 66 * S, 66 * S);
  }
}
// Alguien parado atrás de algo que lo tapa de la cintura para abajo: una baranda, un mostrador. X, foot: dónde apoya los pies; rail: hasta dónde se lo ve (null: entero).
function drawBehind(ctx, w, e, grid, cam, X, foot, rail, rx, ry, S, ms, selected) {
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), sex = w.get(e, 'Sex')?.sex ?? 'F', look = dressed(w, e, w.get(e, 'Genes') ?? { color: '#999999' }, grid), wear = unburden(outfit(w, e, b, grid), w, e, b, grid), near = cam.z >= HD_Z;
  const img = near ? villagerRig(w, e, p, rx, ry, look, sex, false, w.get(e, 'Mover'), b, ms, grid, e === selected, wear) : humanFar(look, sex, { seed: (e * 0.6180339) % 1, pose: 'stand', dir: p.dir ?? 'down', ...wear });
  const s = near ? S * BODY : S * BODY * 2, hh = img.height * s;
  const top = foot - hh + (near ? 2 : 1) * s, cut = rail != null ? Math.min(img.height, Math.floor((rail - top) / s)) : img.height;
  if (cut <= 0) return;
  const flip = p.dir === 'side' && p.face < 0;
  ctx.save(); if (flip) { ctx.translate(2 * X, 0); ctx.scale(-1, 1); }
  ctx.drawImage(img, 0, 0, img.width, cut, X - img.width * s / 2, top, img.width * s, cut * s); ctx.restore();
}
// En qué momento del golpe va, en ticks (0: cuando llega). null: no está pegando. Las piñas y las armas cuentan desde que arrancan (brawl.js, melee.js); los animales, desde que llegan.
function blowTime(brain, species, T) {
  if (!brain) return null;
  const j = brain.job, f = brain.fight, us = species === 'human' ? [T - (brain.swing ?? -99) - SWING * 0.5, T - (brain.strike ?? -99) - STRIKE * 0.62] : [T - (j?.hitAt ?? -99), j?.type === 'Arena' ? -99 : T - (j?.next ?? j?.nextBite ?? 1e9), f?.role === 'def' ? T - f.at : -99];
  let best = null; for (const u of us) if (u > -7 && u < 8 && (best == null || Math.abs(u) < Math.abs(best))) best = u;
  return best;
}
// El otro, para el que le pega o lo agarra (gestures.js): a cuántos puntos del dibujo está, su medio largo, su alto y si es de los suyos. id: el número de cualquiera, grande, chico o persona.
const UP = { z: 0, lz: 0, by: 'boca', ang: 0 };
function otherOf(w, o, e, x, f = 1) {
  if (o != null && typeof o === 'object') o = o.e; if (o == null || typeof o !== 'number') return null;
  const c = w.get(o, 'Critter'), q = c ?? w.get(o, 'Position'); if (!q || (!c && !w.has(o, 'Species'))) return null; const half = halfX(w, c ?? o) * 32;
  return { d: Math.abs(q.x - x) * 32 * f, side: Math.abs(q.x - x) > 0.05 ? Math.sign(q.x - x) : 0, id: o, half: half * f, tall: tallOf(w, o, half) * f, kin: !c && w.get(o, 'Species').id === w.get(e, 'Species')?.id };
}
// A quién muerde el zombie (o a quién acaba de morder): a cuántos puntos del dibujo está, su medio largo y su alto.
function preyOf(w, brain, x) {
  const M = brain.mad, id = M.foe ?? M.last; if (id == null) return null;
  const c = w.get(id, 'Critter'), q = c ?? w.get(id, 'Position'); if (!q) return null; const half = halfX(w, c ?? id) * 32;
  return { d: Math.abs(q.x - x) * 32, half, kin: false, tall: tallOf(w, id, half) };
}
function undeadOf(w, brain, x, T, going) {
  const M = brain.mad, F = preyOf(w, brain, x);
  return { u: biteOf(brain, T, going), foe: M.foe != null && (F?.d ?? 99) < 80, gap: F ? F.d - F.half : 12, tall: F?.tall ?? 21, low: F ? Math.max(0, Math.min(1, 1 - F.tall / 18)) : 0, ate: fed(M), rise: (T - M.rise) / 14 };
}
let poseFps = 24;                                                           // cuántas posturas por segundo, según lo cerca que se mire (como los animales)
function villagerRig(w, e, p, rx, ry, look, sex, young, mover, brain, timeMs, grid, picked, wear, ride = null) {
  const next = mover?.path[0];
  if (next) {
    const dx = next[0] + 0.5 - p.x, dy = next[1] + 0.5 - p.y;
    if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) { p.dir = Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy > 0 ? 'down' : 'up') : 'side'; if (Math.abs(dx) > 0.02) p.face = dx > 0 ? 1 : -1; }
  }
  const job = brain?.job, W = grid?.w;
  const act = brain?.visit ? (next ? null : brain.visit.act ?? null) : job?.type === 'HuntGame' ? job.act ?? null : job?.type === 'Fodder' ? (job.phase === 'cut' ? toolAct(w, e, 'chop') : next ? null : job.act ?? null) : !next && job ? workAct(w, e, job) : null;   // cazando: lanzazo o cuchillo
  let hold = null, doing = act, workAt = null;                                       // workAt: en qué punto del gesto va, cuando lo marca la simulación y no el reloj
  const tk = (grid?.tickNow ?? 0) + (grid?.tickAlpha ?? 0), sw = brain?.swing, B = w.get(e, 'Bruise');
  if (sw != null && tk >= sw && tk - sw < SWING) { doing = 'punch'; workAt = (tk - sw) / SWING;
    const F = GRAPPLES.has(job?.type) ? otherOf(w, job.foe ?? job.target ?? brain.repel?.foe, e, rx) : null, way = F ? pickFolk(sw + e * 7, F.tall, mindOf(w, e)) : null; if (F?.side && !next) p.face = F.side; if (way && way !== 'punch') hold = { way, u: tk - sw - SWING / 2, pre: SWING / 2, end: SWING / 2, gap: F.d - F.half, tall: F.tall, half: F.half, of: way === 'grab' ? F.id : null };
    if (job?.type === 'Breakdown' && bladeOf(w, e) === 'knife') { doing = 'stab'; workAt = Math.min(0.99, workAt * 1.4); hold = null; } }   // tiró una piña (world/brawl.js); fuera de sí, con el cuchillo si tiene
  else if (doing && ARMED(doing) && (FIGHTS.has(job?.type) || job?.ward)) { const u = tk - (brain.strike ?? -99); workAt = u >= 0 && u < STRIKE ? u / STRIKE : 0; }   // con un arma: el golpe se ve justo cuando le llega (world/melee.js); mientras tanto, listo
  else if (job?.type === 'Brawl' && !next) doing = job.phase === 'fight' ? 'guard' : job.act ?? null;
  else if (job?.type === 'PartFight' || job?.type === 'Shoot' || job?.type === 'ShootShip' || job?.type === 'ShootBird') doing = next ? null : job.act ?? null;
  const tow = towOf(w, job); if (tow && !brain.visit) { hold = { way: job.reel ? 'tug' : 'haul', u: tk, pre: 9, end: 9, gap: 0, tall: 21 }; if (job.reel) doing = null; else if (!next || Math.abs(next[0] + 0.5 - p.x) < 0.25) hold = null; }   // tira de una soga
  if (!next && job?.act === 'twine') { doing = 'twine'; p.dir = 'side'; }  // trenza el hilo
  if (doing === 'pat' || job?.type === 'PetShoo') p.dir = 'side';
  if (doing === 'bow') workAt = Math.min(0.99, Math.max(0, tk - job.aimAt) / 12.5);          // 0,8: la suelta
  const hand = !brain?.visit && !mover?.aloft && handOn(grid, e);          // abre o cierra una puerta: la empuja con la mano (world/gate-swing.js)
  if (hand && !hold) { const { D, up } = hand; doing = null; hold = { way: 'shove', u: D.shut ? (1 - D.k) * 8 - 4 : D.k * 8 - 4, pre: 9, end: 7, gap: 2, tall: 12 }; p.dir = 'side'; p.face = up ? Math.sign((hand.i % W) + 0.47 - p.x) || 1 : D.shut ? -1 : 1; }
  const picks = !next && pluckAct(job);
  if (picks) {                                                             // el gesto va con cada fruta que sale; a mucha velocidad, con el reloj
    doing = picks; p.dir = 'side';
    if (job.hv) p.face = Math.sign(job.hv.x + 0.5 - p.x) || p.face;
    if (job.per && picks !== 'hack' && (grid?.speed ?? 1) <= 3) workAt = Math.min(0.999, Math.max(0, 1 - (job.next - tk) / job.per));
  }
  const slap = brain?.swat, su = slap ? tk - slap.at : -1;                // una mosca o un mosquito (world/swat.js)
  if (su >= 0 && su < 10 && hold == null && !ride && !(sw != null && tk >= sw && tk - sw < SWING) && !(tk - (brain.strike ?? -99) < STRIKE) && !(wear.load && wear.load !== 'pack' && wear.load !== 'game') && !wear.flag && !wear.tied) {
    doing = slap.how; workAt = su / 10; if (!next) { p.dir = 'side'; if (slap.side) p.face = slap.side; }
  }
  const G1 = gripBy(e), G2 = G1 ? null : gripOn(e); if ((G1 || G2) && !ride && !brain?.asleep) {   // sujeta a uno con una mano, o lo tienen sujetado (world/clinch.js)
    const O = otherOf(w, G1 ? G1.who : G2.by, e, rx), q = w.get(G1 ? G1.who : G2.by, 'Critter') ?? w.get(G1 ? G1.who : G2.by, 'Position'), arm = G1 ? G1.blade : weaponIn(w, e, job, wear), hits = tk - (brain?.strike ?? -99), late = arm && hits >= 0 && hits < 12 && !(sw > brain.strike), u = late ? hits - 7 : sw != null && tk >= sw && tk - sw < SWING ? tk - sw - SWING / 2 : 99, half = late ? 7 : SWING / 2;
    if (O && q) { p.dir = 'side'; if (G1 && !next && Math.abs(q.x - rx) > 0.05) p.face = q.x > rx ? 1 : -1; doing = null; hold = { way: G1 ? 'clinch' : 'caught', back: G2?.back, u, arm, blade: G2?.blade, pre: half, end: late ? 5 : SWING / 2, gap: O.d - O.half, tall: O.tall, half: O.half, of: G1 ? G1.who : null, t: tk, n: late ? brain.strike : sw ?? 0, front: (q.x - rx) * (p.face ?? 1) >= 0 ? 1 : -1 }; }
  }
  const spear = !job?.lance && (wear.lance || (w.get(e, 'Spear')?.uses ?? 0) > 0 || (job?.type === 'HuntGame' && lancer(w, e)));
  const hurt = mover?.aloft || ride || brain?.asleep ? null : hurtOn(w, e, p.face, tk);   // le acaban de pegar
  if (act && job?.tile >= 0 && W && job.type !== 'Brawl') p.face = Math.sign((job.tile % W) + 0.5 - p.x) || p.face;   // trabajando: de costado, mirando a la obra
  const face = p.face ?? 1, a = brain?.aware, tick = grid?.tickNow ?? 0;
  let lookAt = null;
  if (a && tick < a.until) lookAt = { dx: (a.x - rx) * face, dy: a.y - ry };                // lo que le llamó la atención
  if (lookAt && !act && p.dir === 'side' && lookAt.dx < -0.4 && !next) lookAt = { dx: lookAt.dx, dy: lookAt.dy };
  const n = w.get(e, 'Needs'), mood = w.get(e, 'Mood');
  const tired = n?.energy != null ? Math.max(0, Math.min(1, (0.45 - n.energy) / 0.3)) : 0;
  const E = grid?.map?.elev;
  let slope = 0;
  if (E && (p.dir === 'side' || act)) {
    const Wd = grid.w, yy = Math.min(grid.h - 1, Math.max(0, Math.floor(ry)));
    const at = x => { x = Math.min(Wd - 1.001, Math.max(0, x - 0.5)); const i = Math.floor(x), f = x - i; return E[yy * Wd + i] * (1 - f) + E[yy * Wd + Math.min(Wd - 1, i + 1)] * f; };
    slope = (at(rx + 0.6) - at(rx - 0.6)) / 1.2 * 5.5 * face;
  }
  // A quién le toca postura nueva lo reparte pose.js, igual que con los animales. El que pega, sujeta o recibe un golpe no espera: cada momento del gesto (who) la pide ya.
  const was = recall(p), who = `${picked}|${p.dir}|${doing}|${workAt == null ? '' : Math.floor(workAt * 8)}|${hold ? hold.way + Math.floor(hold.u) : ''}|${hurt ? Math.floor(tk) : ''}|${!!mover?.aloft}|${!!ride}`;
  if (was && holdPose(was, timeMs / 1000, poseFps, who)) return was.held;
  const img = humanRig(p, { hurt: hurt && { ...hurt, own: sw != null && tk - sw < SWING ? tk - sw - SWING / 2 : tk - (brain?.strike ?? -99) < STRIKE ? tk - brain.strike - STRIKE * 0.62 : null }, ride, x: rx, y: ry, t: timeMs / 1000, look, sex, dir: mover?.aloft ? 'down' : p.dir ?? 'down', gesture: mover?.aloft ? null : hold, held: !!mover?.aloft, act: mover?.aloft ? null : doing, workAt, bruise: !!B, woven: doing === 'weave' ? Math.max(0, Math.min(3, Math.floor((1 - job.left / 150) * 4))) : doing === 'mold' || doing === 'moldbrick' ? Math.max(0, Math.min(1, 1 - job.left / 160)) : null, reel: (!!B && tk >= B.at && tk - B.at < 6) || (brain?.reel != null && tk >= brain.reel && tk - brain.reel < 5), pluck: picks ? { item: job.item ?? (job.hv ? 'honey' : 'berries'), got: job.got > 0, ate: !!job.ate } : null, bow: w.has(e, 'Bow'), block: brain?.guard != null && tk >= brain.guard && tk - brain.guard < 8, run: !!mover?.run, young, old: lifeStage(w, e) === 'old',
    tired, tense: mood?.stress ?? 0, lookAt, slope, pick: picked, seed: (e * 0.6180339) % 1, fps: 30, spear: spear && !wear.load, sneak: !!mover?.sneak && !mover?.run, zombie: brain?.mad?.z ? undeadOf(w, brain, rx, tk, !!next) : null, crawl: mover?.crawl && !brain?.job?.act ? (brain?.job?.peek ? 'peek' : 'go') : null, ...wear });
  return posed(recall(p), img);
}
// Aldeano 32x32: mira hacia donde camina (4 direcciones) y anima el trabajo (talar, picar, martillar).
// Lo que tiene en la mano de verdad: sin hacha ni pico golpea con una piedra, y al arar se ve su azada.
const toolAct = (w, e, act) => { const k = w.get(e, 'Tool')?.kind; return act === 'chop' ? (k === 'axe' ? 'chop' : 'rock') : k === 'pick' ? 'pick' : 'rock'; };
const AT = ['mill', 'press', 'tavern'], CARVED = /knife|spear|rod|lamp|oaxe|opick|arrow|bow|hoe/;   // lo que se talla, se hace con el cuchillo
const CLAY_ACT = { rawpot: 'mold', rawbrick: 'moldbrick', pot: 'kiln', brick: 'kiln' };   // barro cocido (world/pottery.js)
const ORC_ACTS = new Set(['ClockTurn', 'Unbind', 'BuildShelter', 'PaintCave', 'Knap', 'HearthCook', 'FireNight', 'NeaCare', 'FirstWork', 'Unpack', 'GuideBranch', 'Nurture', 'HealBeast', 'Resprout', 'OwnTree', 'MoonDance', 'Pitch', 'Whittle', 'Roast', 'SmokeMeat', 'WarDrum', 'Duel', 'WatchDuel', 'Decamp']);
// Contra una persona o un animal, sin arma de soldado: el que tiene cuchillo y no lleva un hacha, con el cuchillo.
const closeAct = (w, e) => (bladeOf(w, e) === 'knife' && w.get(e, 'Tool')?.kind !== 'axe' ? 'stab' : toolAct(w, e, 'chop'));
// Qué tiene en la mano el que está sujetado: pelea con eso igual. En una discusión a golpes, nada. null: las manos vacías.
function weaponIn(w, e, job, wear) {
  if (job?.type === 'Brawl' || wear.load) return null; if (wear.arms) return wear.arms; if (wear.sword) return 'sword';
  if (wear.lance || (w.get(e, 'Spear')?.uses ?? 0) > 0) return 'spear'; const b = w.get(e, 'Brain'); if (!((b?.strike ?? -1) > (b?.swing ?? -1))) return null;   // la herramienta o el cuchillo, si ya pegó con eso
  return bladeOf(w, e) && w.get(e, 'Tool')?.kind !== 'axe' ? 'knife' : w.get(e, 'Tool')?.kind === 'axe' ? 'axe' : null;
}
function workAct(w, e, job) {
  if (job.type === 'Craft' && job.recipe === 'basket') return 'weave';
  if (job.type === 'Craft' && CLAY_ACT[job.recipe]) return CLAY_ACT[job.recipe];
  if (job.type === 'DigClay') return job.phase !== 'dig' ? null : w.has(e, 'Hoe') ? 'hoe-' + w.get(e, 'Hoe').kind : 'pat';
  if (job.type === 'Craft') return job.phase === 'fetch' ? null : job.recipe === 'whaleoil' || (AT.includes(RECIPES[job.recipe]?.at)) ? RECIPES[job.recipe].at === 'mill' ? 'sift' : 'stir' : /cord|net|coat/.test(job.recipe) ? 'twine' : CARVED.test(job.recipe) ? 'knife' : 'hammer';
  if (job.type === 'Train' || job.type === 'ArmUp' || job.type === 'TreatPatient' || job.type === 'Honey' || job.type === 'DrinkWater' || job.type === 'Bathe' || job.type === 'WaterHerd') return job.act ?? null;
  if (job.type === 'Mint' || job.type === 'OpenShop' || job.type === 'ShopKeep' || job.type === 'ShopVisit' || job.type === 'Flense' || job.type === 'WhaleHunt' || job.type === 'Meld' || job.type === 'Scan' || job.type === 'TendDome' || job.type === 'Ring' || job.type === 'CradleCare' || job.type === 'GazeAlien' || ORC_ACTS.has(job.type) || job.type === 'TeachLore' || job.type === 'Caravan' || job.type === 'Envoy' || job.type === 'Receive' || job.type === 'Mason' || job.type === 'Cellar' || job.type === 'Smith' || job.type === 'Forgesong' || job.type === 'Carve' || job.type === 'Iglu' || job.type === 'SealHunt' || job.type === 'Driftwood' || job.type === 'SkinBoat' || job.type === 'Umiak' || job.type === 'FishBoat') return job.act ?? null;
  if (job.type === 'LeanTo') return job.act ?? null;
  if (job.type === 'Manure') return job.act ?? null;                       // se agacha a juntar la bosta y a desparramarla
  if (job.type === 'Farm') return job.work === 'till' && job.phase !== 'fetch' && w.has(e, 'Hoe') ? 'hoe-' + w.get(e, 'Hoe').kind : null;
  if (job.type === 'PetPat' || job.type === 'PetAdopt' || job.type === 'PetFeed') return job.pat || job.food ? 'pat' : null;   // con un perro o un gato (ai/jobs/pet-jobs.js)
  if (job.type === 'PetShoo') return job.wave ? 'shake' : null;
  if (job.type === 'Lookout') return job.up >= 1 ? job.act ?? null : null;   // hace señas desde la torre
  if (job.type === 'Watch') return job.act ?? null;                       // le grita y le hace señas al animal que quiere entrar (world/watch.js)
  if (job.type === 'Mourn') return 'grieve';
  if (job.type === 'Leisure' || job.type === 'Council' || job.type === 'MakeUp' || job.type === 'Pray' || job.type === 'Offer' || job.type === 'Rite' || job.type === 'Feast' || job.type === 'RaiseAltar' || job.type === 'Topple' || job.type === 'Command' || job.type === 'Punish') return job.act ?? null;
  if (job.type === 'LendHand' || job.type === 'Mend') return job.hit ? 'hammer' : null;
  if (job.type === 'EatDead' || job.type === 'DarkDeed' || job.type === 'TurnIn' || job.type === 'CoverFor' || job.type === 'SeeDead' || job.type === 'Bury' || job.type === 'Farewell') return job.act ?? null;
  if (FOUGHT.has(job.type)) { const RA = RACE_ARMS[w.get(e, 'Soldier')?.weapon]; if (RA) return job.act === 'bow' || job.act === 'crank' || job.act === 'beam' ? job.act : job.a === 0 ? 'guard' : job.act === true || job.act === 'fight' || (job.act && job.type !== 'March') ? (RA.beam ? 'guard' : RA.act) : job.act || null; }   // un guerrero de otra raza, con su arma
  if (job.type === 'Defend' || job.type === 'Succor' || job.type === 'Raid') { const arm = w.get(e, 'Soldier')?.weapon; return !job.act ? null : arm === 'lanza' ? 'thrust' : arm === 'espada' ? 'slash' : bladeOf(w, e) === 'knife' ? closeAct(w, e) : 'guard'; }   // peleando de verdad, no parado al lado
  if (job.type === 'March' && job.act !== 'fight') return job.act ?? null;
  if (job.type === 'Stand' || job.type === 'Repel' || job.type === 'March' || job.type === 'GrudgeHunt' || job.type === 'TrophyHunt') return job.a === 0 ? 'guard' : !job.act ? null : w.get(e, 'Soldier')?.weapon === 'lanza' || (w.get(e, 'Spear')?.uses ?? 0) > 0 && !w.get(e, 'Soldier')?.weapon ? 'thrust' : w.get(e, 'Soldier')?.weapon === 'espada' ? 'slash' : closeAct(w, e);   // contra un animal, con lo que tenga (ai/stand.js)
  if (job.type === 'TrackBigfoot') return job.act ?? null;                // se agacha a mirar una huella (ai/jobs/bigfoot-jobs.js)
  if (job.type === 'MeetRisen' || job.type === 'GazeRisen') return job.act ?? null;   // con el que volvió de la muerte (world/risen.js)
  if (job.type === 'Arena') return job.act ?? null;                       // el simulador de peleas (world/arena.js)
  if (job.type === 'Breakdown' || job.type === 'Frenzy') return !job.lands ? null : job.type === 'Frenzy' && bladeOf(w, e) && w.get(e, 'Brain').strike > (w.get(e, 'Brain').swing ?? -1) ? (bladeOf(w, e) === 'sword' ? 'slash' : 'stab') : 'guard';
  if (job.type === 'FillDen') return job.act ?? (job.phase === 'fill' || job.phase === 'noise' ? (w.has(e, 'Hoe') ? 'hoe-' + w.get(e, 'Hoe').kind : 'rock') : null);
  if (job.type === 'Uproot') return job.phase === 'dig' ? toolAct(w, e, 'chop') : null;
  if (job.type === 'Woodland') return job.phase === 'dig' ? toolAct(w, e, 'chop') : job.act ?? null;
  if (job.type === 'MineCoal') return job.phase === 'dig' ? toolAct(w, e, 'pick') : null;
  const act = MINES.has(job.type) ? 'pick' : ACT[job.type] ?? null;
  return act === 'chop' || act === 'pick' ? toolAct(w, e, act) : act;
}
const FOUGHT = new Set(['Defend', 'Succor', 'Stand', 'Repel', 'March', 'GrudgeHunt', 'TrophyHunt']);
const FIGHTS = new Set(['Frenzy', 'TrophyHunt', 'March', 'Arena', 'Defend', 'Succor', 'Raid', 'Stand', 'Repel', 'HuntGame', 'FillDen']), ARMED = act => act === 'stab' || act === 'thrust' || act === 'slash' || act === 'chop' || act === 'rock' || act === 'pick' || act === 'club' || act === 'maul' || act === 'blades' || act === 'glaive';
// De qué está tirando con una soga: la foca (ai/jobs/ice-jobs.js) o su carga de la mudanza (ai/jobs/orc-jobs.js). null: de nada.
const towOf = (w, job) => (job?.type === 'SealHunt' && (job.phase === 'drag' || job.reel) ? job.body : job?.type === 'Decamp' && (job.st === 'drag' || job.st === 'set' && !job.act) ? job.on : null) ?? null;
const GRAPPLES = new Set(['Brawl', 'March', 'Duel', 'Arena', 'Stand', 'Repel', 'Breakdown', 'Frenzy', 'GrudgeHunt', 'TrophyHunt', 'Defend', 'Succor']);   // a manos limpias, además de la piña empuja y agarra (gestures.js)
const MINES = new Set(['Mine', 'MineIron', 'MineGold', 'MineObsidian']);   // (MineCoal: adentro no se ve; golpea solo mientras abren la boca)
const ACT = { Chop: 'chop', Mine: 'pick', Build: 'hammer', Upgrade: 'hammer', Craft: 'hammer' };
// Hacia dónde mira un aldeano visto de lejos, según a dónde camina.
function farDir(p, mover) {
  const n = mover?.path[0]; if (!n) return p.dir ?? 'down';
  const dx = n[0] + 0.5 - p.x, dy = n[1] + 0.5 - p.y;
  if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) { p.dir = Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy > 0 ? 'down' : 'up') : 'side'; if (Math.abs(dx) > 0.02) p.face = dx > 0 ? 1 : -1; }
  return p.dir ?? 'down';
}
// Inventario del almacén de la aldea (las zonas de acopio muestran lo que hay guardado).
function storeOf(w) {
  for (const e of w.query('Structure', 'Inventory')) { const k = w.get(e, 'Structure').kind; if (k === 'storage' || k === 'camp') return w.get(e, 'Inventory'); }
  return null;
}
// Zona de acopio: tierra marcada con esquinas y pilas de troncos, piedras y bolsas según lo guardado.
function drawPile(ctx, cam, p, inv, picked) {
  const S = TILE * cam.z / 16, n = k => inv?.items?.[k] ?? 0;
  const art = pileFrame(Math.min(3, Math.ceil(n('wood') / 8)), Math.min(3, Math.ceil(n('stone') / 6)), Math.min(2, Math.ceil((n('wheat') + n('seeds')) / 15)));
  const x = cam.x + p.x * TILE * cam.z - 11 * S, y = cam.y + (p.y + 0.5) * TILE * cam.z - 21 * S;
  if (picked) ctx.drawImage(framed(pileGround(), true), x, y, 22 * S, 22 * S); else ctx.drawImage(pileGround(), x + S, y + S, 20 * S, 20 * S);
  ctx.drawImage(build(art, cam.z, false), x, y, 22 * S, 22 * S);
}
// Muelle: la pasarela entra al agua hacia donde está el mar (o el lago), con sus pilotes y su sombra.
// Lo que quedó de una construcción de otra raza (ruins.js): a su propia escala, 32 puntos por casilla.
function raceRemains(ctx, cam, p, st, picked) {
  const T = TILE * cam.z, r = ruinFrame(st), S = T / r.px, f = framed(r.c, picked), x = cam.x + p.x * T, y = cam.y + (p.y + r.dy) * T;
  if (r.shade && st.wear < 0.7) { ctx.fillStyle = `rgba(40,46,92,${st.how === 'old' ? 0.22 : 0.14})`; ctx.beginPath(); ctx.ellipse(x + 6 * S, y + 9 * S, r.w * 0.44 * S, r.w * 0.13 * S, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.drawImage(f, x - (r.ax + 1) * S, y - (r.foot + 1) * S, f.width * S, f.height * S);
}
function drawPier(ctx, cam, grid, p, picked, vw, vh, ruin = null) {
  const x = Math.floor(p.x), y = Math.floor(p.y), pr = grid && pierOf(grid, x, y);
  const whole = pierFrame(pr?.dir ?? 'S', pr?.len ?? 1), art = ruin ? ruinPier(whole, `${pr?.dir ?? 'S'}|${pr?.len ?? 1}`, ruin) : whole, S = TILE * cam.z / 16;
  const cx = cam.x + (x + 0.5) * TILE * cam.z, cy = cam.y + (y + 0.5) * TILE * cam.z, ox = cx - art.ax * S, oy = cy - art.ay * S;
  if (ox > vw || oy > vh || ox + art.c.width * S < 0 || oy + art.c.height * S < 0) return;
  ctx.drawImage(art.u, ox, oy, art.c.width * S, art.c.height * S);                        // sombra sobre el agua y espuma en los pilotes
  ctx.drawImage(build(art.c, cam.z, picked), ox - S, oy - S, (art.c.width + 2) * S, (art.c.height + 2) * S);
}
// Barco: balsa, bote de pesca o barco de carga; se mece, deja una estela mientras navega y lleva el color de su aldea.
// (nearSide: del bote abierto, solo lo que queda del borde para abajo: ni el mástil ni el interior)
const SIDES = new Map();
function nearSide(art, z, picked) {
  const c = build(art.c, z, picked), old = SIDES.get(c); if (old) return old; if (SIDES.size > 40) SIDES.clear();
  const o = document.createElement('canvas'), g = o.getContext('2d'), k = c.width / (art.c.width + 2); o.width = c.width; o.height = c.height; g.drawImage(c, 0, 0);
  for (let x = 0; x < art.c.width + 2; x++) g.clearRect(x * k, 0, k, (art.rim(x - 1) + 1) * k);
  SIDES.set(c, o); return o;
}
function drawBoat(ctx, cam, p, boat, timeMs, picked, color, hull = false) {
  const S = TILE * cam.z / 16, art = boatArt(boat.kind, color), cx = cam.x + p.x * TILE * cam.z, wy = cam.y + (p.y + 0.3) * TILE * cam.z;
  const rock = Math.round(Math.sin(timeMs / 420 + p.x * 3) * 0.6) * S, len = art.c.width;
  ctx.fillStyle = 'rgba(10,28,46,0.3)';                                          // sombra del casco en el agua
  pxOval(ctx, cx, wy + 1.5 * S, len * 0.4 * S, 2.2 * S, S);
  if (boat.moving) {                                                             // estela en V detrás del barco
    ctx.fillStyle = '#f4f8ff';
    const back = -p.face, tail = cx + back * art.ax * 0.85 * S;
    for (let k = 0; k < 5; k++) {
      const d = k * 2.6 + ((timeMs / 120) % 2.6), spread = 0.8 + k * 0.9;
      ctx.globalAlpha = 0.8 - k * 0.15;
      ctx.fillRect(tail + back * d * S - S, wy - spread * S, 2 * S, S);
      ctx.fillRect(tail + back * d * S - S, wy + spread * S, 2 * S, S);
    }
    ctx.globalAlpha = 1;
  }
  ctx.save(); if (boat.sink) { ctx.beginPath(); ctx.rect(cx - len * S, wy - 80 * S, len * 2 * S, 81 * S); ctx.clip(); }   // el Kraken lo está hundiendo (world/kraken.js): baja y se tuerce, y el agua lo tapa
  ctx.translate(Math.round(cx), Math.round(wy + rock + (boat.sink ?? 0) * 34 * S)); if (boat.sink) ctx.rotate(boat.sink * 0.5);
  if (p.face < 0) ctx.scale(-1, 1);
  if (boat.sway > 0) ctx.rotate(Math.sin(timeMs / 95) * 0.13 * boat.sway);       // lo chocó un tiburón (world/shark-boat.js)
  if (hull) {                                                                    // solo el costado, por delante de los que van a bordo
    const c = art.rim ? nearSide(art, cam.z, picked) : build(art.c, cam.z, picked), k = c.width / (art.c.width + 2), y0 = art.ay - 10;
    ctx.drawImage(c, 0, (y0 + 1) * k, c.width, c.height - (y0 + 1) * k, (-art.ax - 1) * S, -10 * S, (art.c.width + 2) * S, (art.c.height + 1 - y0) * S); ctx.restore(); return;
  }
  ctx.drawImage(build(art.c, cam.z, picked), (-art.ax - 1) * S, (-art.ay - 1) * S, (art.c.width + 2) * S, (art.c.height + 2) * S);
  ctx.fillStyle = 'rgba(230,242,252,0.7)';                                       // la línea de flotación, con espuma que va y viene
  const ph = Math.floor(timeMs / 300) % 3;
  for (let k = -art.ax + 3 + ph; k < len - art.ax - 4; k += 3) ctx.fillRect(k * S, -0.5 * S, 2 * S, S);
  ctx.restore();
}
// Caña de pescar: línea desde el aldeano hasta el agua, con un corcho que sube y baja.
function drawLine(ctx, cam, hx, hy, p, [wx, wy], scale, t) {
  const tx = cam.x + (wx + 0.5) * TILE * cam.z, ty = cam.y + (wy + 0.55) * TILE * cam.z + Math.sin(t / 260) * scale * 0.6;
  const rx = hx + Math.sign(tx - hx || 1) * 4 * scale, ry = hy - 5 * scale;
  ctx.strokeStyle = '#5e3d22'; ctx.lineWidth = Math.max(1, scale * 0.8);
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(rx, ry); ctx.stroke();                     // caña
  ctx.strokeStyle = 'rgba(240,240,240,0.8)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo((rx + tx) / 2, Math.max(ry, ty) + 4 * scale, tx, ty); ctx.stroke();   // hilo
  ctx.fillStyle = '#d23a4a'; ctx.fillRect(tx - scale, ty - scale, 2 * scale, 1.2 * scale);    // corcho
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(tx - scale, ty + 0.2 * scale, 2 * scale, 0.8 * scale);
}
// Red de pesca: la soga desde las manos y la red abierta en el agua, con sus nudos y corchos.
function drawNet(ctx, cam, hx, hy, p, [wx, wy], scale, t) {
  const S = scale, tx = cam.x + (wx + 0.5) * TILE * cam.z, ty = cam.y + (wy + 0.6) * TILE * cam.z, q = v => Math.round(v / S) * S, drift = Math.round(Math.sin(t / 500));
  const sx = hx + Math.sign(tx - hx || 1) * 4 * S, sy = hy - S;
  ctx.fillStyle = '#d8c49a';
  for (let k = 0; k <= 12; k++) { const u = k / 12; ctx.fillRect(q(sx + (tx - sx) * u), q(sy + (ty - sy) * u + Math.sin(Math.PI * u) * 2 * S), S, S); }
  for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) {
    const r = (i / 6.4) ** 2 + (j / 3.4) ** 2; if (r > 1) continue;
    const rim = r > 0.74, x = q(tx) + (i + (j & 1 ? drift : 0)) * S, y = q(ty) + j * S;
    if (rim) { ctx.fillStyle = (i + j) % 4 === 0 ? '#c8503e' : '#e6dcc4'; ctx.fillRect(x, y, S, S); } else if ((i + j) % 2 === 0 && (i - j) % 4 !== 2) { ctx.fillStyle = 'rgba(230,220,196,0.7)'; ctx.fillRect(x, y, S, S); }
  }
}
// Partículas: saltan, caen con gravedad (o flotan si son hojas o polvo) y se apagan.
const HOT = ['#fff0a8', '#ffd35a', '#ffa62e', '#f27018', '#cf3f12', '#8c2212', '#4a2420'];
// Bocanada de humo de radio r (en puntos de arte): borde con lóbulos, más clara arriba a la izquierda y deshilachada abajo.
const puffs = new Map();
function puffImage(color, r, v) {
  const key = `${color}|${r}|${v}`;
  let c = puffs.get(key);
  if (c) return c;
  if (puffs.size > 600) puffs.clear();
  const [R, G, B, A] = color.match(/[\d.]+/g).map(Number), n = r * 2 + 3, at = 7 + v * 13;
  c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), img = x.createImageData(n, n), d = img.data;
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const dx = px - r - 1, dy = py - r - 1, a = Math.atan2(dy, dx), q = Math.hypot(dx, dy) / r;
    const edge = 0.72 + vnoise(Math.cos(a) * 1.8 + at, Math.sin(a) * 1.8 + at, 91) * 0.36, e = q / edge;
    if (e > 1 || (e > 0.8 && bayer(px, py) + 0.5 < (e - 0.8) * 4)) continue;
    const lit = -(dx + dy * 1.4) / r * 0.5 + (vnoise(px / r * 2.4 + at, py / r * 2.4, 92) - 0.5) * 1.2, k = lit > 0.35 ? 1.18 : lit < -0.4 ? 0.8 : 1, o = (py * n + px) * 4;
    d[o] = Math.min(255, R * k); d[o + 1] = Math.min(255, G * k); d[o + 2] = Math.min(255, B * k); d[o + 3] = (A ?? 1) * 255;
  }
  x.putImageData(img, 0, 0);
  puffs.set(key, c);
  return c;
}
export function drawParticles(ctx, cam, now) {
  const t = TILE * cam.z, px = Math.max(1, cam.z * 0.9);
  for (let k = particles.length - 1; k >= 0; k--) {
    const q = particles[k], age = now - q.born;
    if (age >= q.life) { particles.splice(k, 1); continue; }
    const s = age / 1000, g = q.g ?? (q.drift ? 0.6 : 5), slow = q.drift || q.g != null ? 0.4 : 1;
    const x = cam.x + (q.x + q.vx * s * slow) * t, y = cam.y + (q.y + q.vy * s + g * s * s) * t, sz = px * (q.size ?? 1) * (q.g < 0 ? 1 + s : 1);
    if (q.hot) {                                                        // gota de lava: sale casi blanca y se enfría en el aire
      const u = t / 16, k = age / q.life, n = k < 0.5 ? 3 : 2;
      ctx.globalAlpha = 1; ctx.fillStyle = HOT[Math.min(HOT.length - 1, Math.floor(k * HOT.length + (q.vx > 0 ? 0.6 : 0)))];
      ctx.fillRect(Math.round(x / u) * u, Math.round(y / u) * u, n * u, n * u);
      continue;
    }
    ctx.globalAlpha = 1 - age / q.life;
    if (q.g < 0 && q.size >= 2) {                                       // humo y vapor: bocanadas redondas, no cuadrados
      const u = t / 16 * (q.size > 4 ? 2 : 1), im = puffImage(q.color, Math.max(2, Math.min(22, Math.round(sz / u / 2))), q.vx > 0.25 ? 2 : q.vx > -0.25 ? 1 : 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, Math.round(x / u - im.width / 2) * u, Math.round(y / u - im.height / 2) * u, im.width * u, im.height * u);
      continue;
    }
    ctx.fillStyle = q.color; ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
  }
  ctx.globalAlpha = 1;
}
// Estandarte ondeando en 3 cuadros, con el color del reino.
function drawPennant(ctx, x, y, s, color, timeMs) {
  const f = Math.floor(timeMs / 220) % 3;
  ctx.fillStyle = '#3a2616'; ctx.fillRect(x - 0.5 * s, y - 14 * s, s, 14 * s);
  ctx.fillStyle = '#f2c94c'; ctx.fillRect(x - 0.8 * s, y - 15 * s, 1.6 * s, 1.2 * s);
  const wave = [[0, 0, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1]][f];
  for (let k = 0; k < 4; k++) { ctx.fillStyle = k === 3 ? 'rgba(0,0,0,0.25)' : color; ctx.fillRect(x + 0.5 * s + k * 2 * s, y - 13.5 * s + wave[k] * s, 2 * s, 5 * s); }
  ctx.fillStyle = color; for (let k = 0; k < 3; k++) ctx.fillRect(x + 0.5 * s + k * 2 * s, y - 13.5 * s + wave[k] * s, 2 * s, 5 * s);
}

// Casillas de granja: zona marcada, tierra arada con surcos, brotes que crecen y trigo dorado.
// Cercas, muros y puertas (se unen con sus vecinas) y los planos aún sin terminar, transparentes.
// Lo que queda de una cerca, una empalizada o una muralla que se cayó.
function drawStubs(ctx, cam, grid, vw, vh) {
  const t = TILE * cam.z;
  for (const s of grid.stubs) {
    const x = cam.x + (s.i % grid.w) * t, y = cam.y + ((s.i / grid.w) | 0) * t; if (x > vw || y > vh || x + t < 0 || y + t < 0) continue;
    const c = framed(stubFrame(s, stubLeft(s, grid.tickNow ?? 0)), false); ctx.drawImage(cam.z < HD_Z ? half(c) : c, x - t / 16, y - t / 16, t * 18 / 16, t * 18 / 16);
  }
}
function drawBuilds(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, u = t / 6;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 3);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, plan = planSeen(grid, i), kind = plan || grid.built[i];
    if (!kind || (!plan && kind === 14)) continue;                           // el empedrado de la plaza ya se dibujó
    const x = cam.x + tx * t, y = cam.y + ty * t;
    if (GROUND[kind]) {                                       // de cerca, las terminadas se ordenan con los demás
      if (!plan && cam.z >= HD_Z) continue;
      ctx.globalAlpha = plan ? 0.45 : 1; drawWallPiece(ctx, grid, i, kind, x, y, t, coldAt(grid, tx, ty) ? 1 : 0); ctx.globalAlpha = 1;
      if (plan) { ctx.strokeStyle = 'rgba(242,201,76,0.8)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(x + 0.5, y + 0.5, t - 1, t - 1); ctx.setLineDash([]); }
      continue;
    }
    ctx.globalAlpha = plan ? 0.45 : 1;
    if (kind === 10) {                                        // plano de camino de piedra: adoquines transparentes y borde punteado
      ctx.fillStyle = grid.planHave[i] ? '#a9a092' : '#77706a'; ctx.fillRect(x + u * 0.5, y + u * 0.5, t - u, t - u);
      ctx.globalAlpha = 1; ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(1, cam.z * 0.6); ctx.setLineDash([3, 3]);
      ctx.strokeRect(x + 1, y + 1, t - 2, t - 2); ctx.setLineDash([]);
      continue;
    }
    if (bigKind(kind)) {                                      // choza o cuartel en obra: armazón que se llena con la madera entregada
      const dock = kind === 8, cx = x + t / 2;
      const k = plan ? grid.planHave[i] / KINDS[kind].need : 1;
      ctx.globalAlpha = 0.3 + 0.5 * k;
      const S = t / 16;
      if (dock) { const pr = pierOf(grid, tx, ty), art = pierFrame(pr?.dir ?? 'S', pr?.len ?? 1); ctx.drawImage(art.c, x + t / 2 - art.ax * S, y + t / 2 - art.ay * S, art.c.width * S, art.c.height * S); }   // la pasarela, a medio hacer
      else if (kind === 14) { ctx.drawImage(plazaFrame(), x - 2 * t, y - 2 * t, 5 * t, 5 * t); ctx.drawImage(firePitFrame(false), x + t / 2 - 17 * S, y + t / 2 - 25 * S, 34 * S, 34 * S); }   // plaza: el empedrado y el fogón
      else if (kind === 21) ctx.drawImage(build(hallFrame(grid.terrColors?.[grid.planOwner[i]] ?? undefined), cam.z), cx - 48 * S, y + 1.2 * t + t / 2 - 92 * S, 96 * S, 96 * S);
      else { const art = kind === 4 ? houseFrame(1) : buildingFrame(PLAN_ART[kind] ?? 'storage', grid.terrColors?.[grid.planOwner[i]] ?? '#d23a4a'); ctx.drawImage(build(art, cam.z), cx - 33 * S, y + 0.9 * t + t / 2 - 62 * S, 66 * S, 66 * S); }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(1, cam.z); ctx.setLineDash([4, 3]);
      if (dock) ctx.strokeRect(x + 1, y + 1, t - 2, t - 2);
      else if (kind === 14) { ctx.beginPath(); ctx.arc(x + t / 2, y + t / 2, 2.4 * t, 0, Math.PI * 2); ctx.stroke(); }
      else if (kind === 21) ctx.strokeRect(x - 2 * t + 1, y - t + 1, 5 * t - 2, 3 * t - 2);
      else ctx.strokeRect(x - t + 1, y - t + 1, 3 * t - 2, 3 * t - 2);
      ctx.setLineDash([]);
      continue;
    }
    ctx.globalAlpha = 1;
  }
}

// Rayo de luz del modo Dios: baja del cielo en 250 ms, brilla y se apaga en ~1,8 s; deja un anillo que se abre en el suelo.
export function drawBeams(ctx, cam, now, vh) {
  const t = TILE * cam.z;
  for (let k = beams.length - 1; k >= 0; k--) {
    const b = beams[k], age = (now - b.born) / (b.big ? 2600 : 1800);
    if (age >= 1) { beams.splice(k, 1); continue; }
    const x = cam.x + b.x * t, y = cam.y + b.y * t, drop = Math.min(1, age * 7), fade = age < 0.15 ? 1 : 1 - (age - 0.15) / 0.85;
    const wd = Math.max(10, t * (b.big ? 3.2 : 2)) * (1 + 0.15 * Math.sin(now / 60));
    const top = y - (y + 40) * drop;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x - wd / 2, 0, x + wd / 2, 0);
    g.addColorStop(0, 'rgba(127,227,255,0)'); g.addColorStop(0.3, `rgba(245,196,81,${0.35 * fade})`);
    g.addColorStop(0.5, `rgba(255,250,230,${0.9 * fade})`); g.addColorStop(0.7, `rgba(245,196,81,${0.35 * fade})`); g.addColorStop(1, 'rgba(127,227,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - wd / 2, top, wd, y - top);
    const r = t * (0.6 + age * (b.big ? 6 : 3.5));                          // anillo en el suelo
    ctx.strokeStyle = `rgba(255,236,170,${0.8 * fade})`; ctx.lineWidth = Math.max(1.5, t * 0.25);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    const glow = ctx.createRadialGradient(x, y, 0, x, y, wd * 1.4);
    glow.addColorStop(0, `rgba(255,246,214,${0.7 * fade})`); glow.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - wd * 1.4, y - wd * 1.4, wd * 2.8, wd * 2.8);
    ctx.restore();
  }
}

// Lo que el cuerpo del animal muestra por dentro (enfermo, rengo, viejo) y por fuera (jadea de calor, tiembla de frío, embarrado).
function weather(w, e, grid, brain) {
  const v = bodyState(w, e);
  if (!grid) return v;
  const tick = grid.tickNow ?? 0, hour = hourOf(tick);
  const pant = !brain?.asleep && panting(w, e, grid, hour), cold = shivering(w, e, grid), mud = (brain?.mudUntil ?? 0) > tick;
  return pant || cold || mud ? { ...(v ?? {}), pant, cold, mud } : v;
}

// ¿Está en el agua? (el cuerpo flota)
const wetAt = (grid, x, y) => !!grid && inWater(grid, Math.floor(y) * grid.w + Math.floor(x));   // lago, río o mar
// El cuerpo de una criatura chica (pato, mono, jaguar...): del mismo tamaño que tenía viva.
function deadCritter(ctx, cam, it, selected, timeMs, grid, vw, vh) {
  const t = TILE * cam.z, x = cam.x + it.x * t, y = cam.y + it.y * t, L = it.dead;
  if (x < -80 || x > vw + 80 || y < -60 || y > vh + 80) return;
  const S = t / 16 * BODY * (cam.z < HD_Z * 0.8 ? 1.4 : 1) * (CRITTERS.SIZE?.[L.k] ?? 1);
  drawDead(ctx, { k: L.k, shrink: deadFrame.shrink?.(L), sex: L.sex, young: L.young, nest: L.nest, sz: L.sz, sp: L.sp, seed: L.seed ?? 0.5, car: it.car, tick: grid?.tickNow ?? 0, pick: it.e != null && it.e === selected, at: it }, x, y - (it.up ?? 0) * t, S * (deadFrame.size?.(L) ?? 1), it.face, !it.up && wetAt(grid, it.x, it.y), timeMs, pxOval);
}
