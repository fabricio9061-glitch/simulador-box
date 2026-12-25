import { vnoise, bayer } from './noise.js';
import { spreadOut } from './spread.js';
import { drawCave } from './caves.js?v=241';
import { drawBearDen } from './bear-den.js';
import { drawRoadsHD } from './roads.js';
import { drawWallPiece, GROUND } from './walls.js';
import { drawFields, cropItems, drawCrop } from './farms.js?v=244';
import { TICKS_PER_DAY } from '../core/time.js';
import { wellFrame } from './well.js';
import { drawHoneyDrip } from './insects.js?v=247';
import { TILE } from './terrain-render.js';
import { KINDS, bigKind } from '../world/build.js';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { floaters, particles, burst, beams } from '../core/fx.js';
import { animalFrame, hasAnimalHD, ANIMAL_W, ANIMAL_H } from './hd-animals.js';
import { animalRig, walkPhase, rigSweep } from './rig.js?v=247';
import { beastBody, beastFrame, hasBody, swimCut } from './beasts.js?v=247';
import { bodyState } from '../ai/vitality.js';
import { panting, shivering } from '../ai/herd.js';
import { foliage, treeFrame, shadowFrame, stumpFrame, saplingFrame, snagFrame, fallenSnagFrame, berryBushFrame, burntBushFrame, half, VARIANTS } from './plants.js?v=243';
import { humanRig } from './rig-human.js?v=247';
import { drawFlag } from './flags.js';
import { pxOval, HD_Z, BODY, BODY_FAR, CHIMNEY, villagerFrame, houseFrame, fireFrame } from './hd.js';
import { hallFrame, buildingFrame, pierFrame, boatArt, campFrame, cartFrame, plazaFrame, firePitFrame, SMITHY_CHIMNEY, TAVERN_CHIMNEY } from './buildings.js';
import { treeAt, ROT_TICKS, SAPLING_TICKS } from '../world/trees.js';
import { pierOf } from '../world/fishing.js';
import { fireSpot } from '../world/camp-fire.js';
import { BUSH_CHAR, BUSH_SPROUT } from '../world/fire.js';
import { hash } from '../core/rng.js';
import { drawDead, heapFrame } from './dead.js?v=247';
import { stoneChunk, oreItems, drawOres } from './ores.js?v=248';
import { snowCover } from '../world/seasons.js';
import { scrapsNow, scrapCar } from '../world/remains.js';
import * as CRITTERS from './critters.js?v=248';
import { spriteFrame, structureFrame, outlined, SPRITE_W, SPRITE_H } from './sprites.js';

const INK = 'rgba(11,17,34,0.8)', PICK = '#f2c94c';

const HUT_ART = { 1: 'hut', 2: 'house', 3: 'stonehouse' };
const TICKS_HALF_DAY = TICKS_PER_DAY / 2;
const PLAN_ART = { 4: 'hut', 5: 'barracks', 6: 'mill', 7: 'smithy', 8: 'dock', 9: 'healer', 12: 'storage', 13: 'hut', 14: 'camp', 15: 'house' };
// De cerca, el plano se ve como el edificio terminado, transparente (el muelle y la plaza tienen su propio dibujo).
const PLAN_HD = { 5: 'barracks', 6: 'mill', 7: 'smithy', 9: 'healer', 12: 'granary', 13: 'apiary', 15: 'tavern' };
const PIXEL = TILE / 8;
// Dónde se dibujó cada ser corrido de su casilla (para que al tocarlo se elija el que se ve).
export let drawnAt = new Map();
const BUILDINGS = new Set(['barracks', 'smithy', 'mill', 'healer', 'storage', 'granary', 'apiary', 'tavern']);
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

// Dibuja cada animal con su animación: caminar (patas alternan), parpadeo, acostado al dormir, cadáver.
// alpha: cuánto pasó del tick actual al siguiente (0..1), para dibujar a cada uno entre donde estaba y donde está.
export function drawEntities(ctx, w, cam, selected, timeMs, grid, alpha = 1) {
  ctx.imageSmoothingEnabled = false;
  rigSweep(timeMs);
  const dpr = ctx.getTransform().a || 1, vw = ctx.canvas.width / dpr, vh = ctx.canvas.height / dpr;   // en píxeles de la página, como la cámara
  if (grid?.terr) drawTerritory(ctx, grid, cam, vw, vh);
  if (grid?.road) { if (cam.z >= HD_Z * 0.8) drawRoadsHD(ctx, grid, cam, vw, vh); else drawRoads(ctx, grid, cam, vw, vh); }
  if (grid?.farmList) drawFields(ctx, grid, cam, vw, vh, cam.z >= HD_Z, timeMs);
  for (const e of w.query('Position', 'Structure')) if (w.get(e, 'Structure').kind === 'plaza') drawPlaza(ctx, cam, w.get(e, 'Position'), e === selected, vw, vh);   // plazas: empedrado al ras del suelo
  if (grid?.built) drawBuilds(ctx, grid, cam, vw, vh);
  for (const e of w.query('Position', 'Structure')) if (w.get(e, 'Structure').kind === 'dock') drawPier(ctx, cam, grid, w.get(e, 'Position'), e === selected, vw, vh);   // muelles: al ras del agua, debajo de todo
  const sortBush = grid && cam.z >= HD_Z, bushItems = [];                                     // de cerca, los arbustos se ordenan con los árboles (no quedan debajo)
  if (grid) for (const i of grid.bushList) {                                  // arbustos de bayas
    if (grid.grassMax(i) === 0) continue;
    if (sortBush) { bushItems.push({ bush: i, x: i % grid.w, y: ((i / grid.w) | 0) + 0.75 }); continue; }
    if (picked?.k === 'bush' && picked.i === i) drawBush(ctx, cam, grid, i, timeMs, vw, vh);   // de lejos ya están en la capa de árboles (plants-far.js): solo el elegido
  }
  for (const egg of w.query('Egg', 'Position')) {                            // nidos con huevos: pixel art del tamaño de las gallinas
    const p = w.get(egg, 'Position'), g = w.get(egg, 'Egg');
    const sx = cam.x + p.x * TILE * cam.z, sy = cam.y + p.y * TILE * cam.z, S = TILE * cam.z / 16 * BODY;
    if (sx < -20 || sy < -20 || sx > vw + 20 || sy > vh + 20) continue;
    const cracked = g.fertile && grid?.tickNow && g.hatchAt - grid.tickNow < TICKS_HALF_DAY;   // a punto de nacer: grieta
    ctx.drawImage(eggSprite(cracked), Math.round(sx - 3.5 * S), Math.round(sy - 3 * S), Math.ceil(7 * S), Math.ceil(5 * S));
  }
  const list = [...w.query('Position', 'Species'), ...w.query('Position', 'Structure'), ...w.query('Position', 'Boat')];
  list.push(...bushItems);
  for (const e of w.query('Carcass', 'Position')) { const car = w.get(e, 'Carcass'); if (car.crit) { const q = w.get(e, 'Position'); list.push({ dead: car.crit, car, e, x: q.x, y: q.y, face: q.face ?? 1 }); } }   // el cuerpo de las criaturas chicas (world/remains.js)
  for (const s of scrapsNow(grid, grid?.tickNow ?? 0)) list.push({ dead: s, car: scrapCar(s, grid.tickNow ?? 0), e: null, x: s.x, y: s.y, face: s.face });
  if (grid && cam.z >= HD_Z) { treeItems(grid, cam, vw, vh, list); wallItems(grid, cam, vw, vh, list); if (grid.farmList) cropItems(grid, cam, vw, vh, list); }   // de cerca, árboles y trigo se ordenan con todo lo demás
  const denIn = new Map();                                                    // quiénes están en cada osera (no se dibujan)
  for (const e of w.query('Brain')) { const b = w.get(e, 'Brain'); if (b.inDen && b.den != null) { const d = denIn.get(b.den) ?? { zz: 0, dig: 0 }; b.asleep ? d.zz++ : b.job?.type === 'BearDig' && d.dig++; denIn.set(b.den, d); } }
  if (cam.z >= HD_Z) for (const o of grid?.bearDens ?? []) if (o.cave == null) list.push({ osera: o, x: o.x, y: o.y + 0.2 });
  (grid?.caves ?? []).forEach((c, k) => list.push({ cave: k, x: c.x, y: c.y + 0.8 }));              // de cerca, los árboles se ordenan con todo lo demás
  // Quietos en la misma casilla (una manada durmiendo, gallinas echadas juntas): uno al lado del otro, no encimados.
  const still = [];
  for (const e of list) {
    if (typeof e === 'object' || !w.has(e, 'Species') || w.has(e, 'Structure')) continue;
    const b = w.get(e, 'Brain'); if (b?.inDen || b?.inside) continue;
    if (w.get(e, 'Mover')?.path.length || w.has(e, 'Carcass') || b?.job?.near || b?.job?.seat) continue;   // (el que come se queda pegado a su comida, y el cuerpo, donde cayó)
    still.push(e);
  }
  const bodyW = e => { const id = w.get(e, 'Species').id, young = w.has(e, 'Age') && lifeStage(w, e) === 'young'; return id === 'human' ? 0.42 : Math.max(0.3, 0.62 * (young ? 0.65 : 1) * (SPECIES[id]?.scale ?? 1)); };
  const shifted = spreadOut(still, e => { const q = w.get(e, 'Position'); return [q.x, q.y]; }, e => { const k = bodyW(e); return [k, Math.max(0.22, k * 0.45)]; }, e => e);
  // Dónde se dibuja cada uno: entre su lugar del tick anterior y el de ahora (el mundo avanza 10 veces por segundo y la pantalla
  // 60: así se mueven parejo, sin saltitos), más el corrimiento de los que están quietos juntos, que se acomodan de a poco.
  const drawPos = new Map();
  for (const e of list) {
    if (typeof e === 'object' || !w.has(e, 'Species')) continue;
    const q = w.get(e, 'Position'), m = w.get(e, 'Mover');
    let x = q.x, y = q.y;
    if (m?.lx != null && alpha < 1) { const dx = q.x - m.lx, dy = q.y - m.ly; if (dx * dx + dy * dy < 2) { x = m.lx + dx * alpha; y = m.ly + dy * alpha; } }
    const [du, dv] = settle(e, shifted.get(e), timeMs);
    drawPos.set(e, { ...q, x: x + du, y: y + dv, rx: x, ry: y });
  }
  drawnAt = drawPos;
  const posOf = e => drawPos.get(e) ?? w.get(e, 'Position');
  if (grid && cam.z >= HD_Z) {
    oreItems(grid, cam, vw, vh, list);
    for (const c of grid.critters ?? []) if (CRITTERS.sortedCritter(grid, c)) list.push({ critter: c, x: c.x, y: c.y - 0.15 });
  }
  const FOOT = 0.2;                                                            // se ordena por los pies (dibujados 0.35 más abajo), contra el pie de cada cosa menos 0.15
  const yOf = e => (typeof e === 'object' ? e.y : posOf(e).y + (w.has(e, 'Species') ? FOOT : 0));
  list.sort((a, b) => yOf(a) - yOf(b));                                       // los de abajo tapan a los de arriba
  // Quién está detrás de una copa: el árbol se vuelve medio transparente para que se lo vea (no lo "pisa").
  hidden.clear();
  if (grid && cam.z >= HD_Z) {
    const addH = (x, y) => { const k = Math.floor(x) + Math.floor(y) * 4096; let a = hidden.get(k); if (!a) hidden.set(k, a = []); a.push(x, y); };
    for (const e of list) if (typeof e !== 'object' && w.has(e, 'Species') && !w.has(e, 'Structure') && !w.get(e, 'Brain')?.inDen) { const q = posOf(e); addH(q.x, q.y); }
    for (const e of list) if (typeof e === 'object' && e.bush != null) addH(e.x + 0.5, e.y - 0.3);   // los arbustos también se ven
    for (const c of grid.critters ?? []) if (!c.gone && (c.z ?? 0) < 0.6 && c.k !== 'ring' && c.k !== 'pfish' && c.k !== 'tadpole') addH(c.x, c.y);
  }
  const cssW = vw, cssH = vh;
  for (const e of list) {
    if (typeof e === 'object') { if (e.ore != null) { drawOres(ctx, grid, cam, timeMs, vw, vh, snowCover(grid.tickNow ?? 0), e.ore); continue; } if (e.critter) { CRITTERS.drawCritters(ctx, grid, cam, vw, vh, timeMs, 0, 'ground', null, e.critter); continue; } if (e.dead) { deadCritter(ctx, cam, e, selected, timeMs, grid, cssW, cssH); continue; } if (e.bush != null) { drawBush(ctx, cam, grid, e.bush, timeMs, vw, vh); continue; } if (e.wall != null) { const t = TILE * cam.z; drawWallPiece(ctx, grid, e.wall, e.kind, cam.x + (e.wall % grid.w) * t, cam.y + ((e.wall / grid.w) | 0) * t, t); continue; } if (e.osera) drawBearDen(ctx, cam, grid, e.osera, denIn.get(e.osera.id), timeMs, picked?.k === 'osera' && picked.o === e.osera); else if (e.cave != null) drawCave(ctx, cam, grid, e, picked?.k === 'cave' && picked.i === e.cave, denIn.get(`c${e.cave}`), timeMs); else if (e.crop != null || e.scare != null) drawCrop(ctx, cam, grid, e, timeMs, outlined, INK); else drawTree(ctx, cam, e, timeMs, grid); continue; }
    if (w.get(e, 'Brain')?.inDen) continue;                                   // durmiendo dentro de la osera o la madriguera
    const p = posOf(e), st = w.get(e, 'Structure'), boat = w.get(e, 'Boat');
    if (boat) { drawBoat(ctx, cam, p, boat, timeMs, e === selected, grid?.terrColors?.[boat.village ?? 0] ?? '#d23a4a'); continue; }
    if (st?.kind === 'pile') { drawPile(ctx, cam, p, storeOf(w), e === selected); continue; }
    if (st?.kind === 'plaza') {                                               // el fogón en el medio de la plaza
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, cy = cam.y + p.y * TILE * cam.z, f = Math.floor(timeMs / 140) % 4;
      ctx.drawImage(outlined(firePitFrame(!!st.lit, f), e === selected ? PICK : INK), cx - 17 * S, cy - 25 * S, 34 * S, 34 * S);
      if (st.lit && timeMs - (fireAt.get(e) ?? 0) > 240) { fireAt.set(e, timeMs); burst(p.x, p.y - 0.9, Math.random() < 0.55 ? 'ember' : 'smoke'); }
      continue;
    }
    if (st?.kind === 'well') {                                                // pozo: brocal de piedra con techito
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.5) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      pxOval(ctx, cx + 2 * S, by - 0.5 * S, 10 * S, 2.6 * S, S);
      ctx.drawImage(outlined(wellFrame(), e === selected ? PICK : INK), cx - 10 * S, by - 26 * S, 20 * S, 26 * S);
      continue;
    }
    if (st?.kind === 'stash') { drawPile(ctx, cam, p, w.get(e, 'Inventory'), e === selected); continue; }   // modo Dios: lugar de reunión antes del campamento
    if (st?.hall) {                                                           // ayuntamiento: castillo en el centro de la aldea
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 1.2) * TILE * cam.z;   // misma escala de píxel que todo
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.moveTo(cx - 44 * S, by - 6 * S); ctx.lineTo(cx + 46 * S, by - 6 * S); ctx.lineTo(cx + 56 * S, by + 5 * S); ctx.lineTo(cx - 34 * S, by + 5 * S); ctx.fill();
      ctx.drawImage(outlined(hallFrame(st.color), e === selected ? PICK : INK), cx - 48 * S, by - 92 * S, 96 * S, 96 * S);
      { const x0 = cx - 48 * S, y0 = by - 92 * S, tt = timeMs / 1000;           // las banderas flamean
        drawFlag(ctx, x0 + 53 * S, y0 + 2 * S, S, st.color ?? '#e0843a', tt, 9, 6, e % 7);
        for (const [tx, k] of [[14, 1], [82, 2]]) drawFlag(ctx, x0 + (tx + 2) * S, y0 + 16 * S, S, st.color ?? '#e0843a', tt, 5, 3, e % 7 + k, null); }
      if (st.merchantUntil > (grid?.tickNow ?? 0)) ctx.drawImage(outlined(cartFrame(), INK), cx + 44 * S, by - 30 * S, 40 * S, 32 * S);   // mercader de visita
      if (st.kind === 'camp') {                                              // la fogata va al costado del castillo, en tierra firme
        const [fx, fy] = fireSpot(grid, p);
        drawFire(ctx, p, cam.x + fx * TILE * cam.z, cam.y + fy * TILE * cam.z, S * 0.9, timeMs, e);
      }
      continue;
    }
    if (st?.kind === 'camp' && !st.hall) {                                   // campamento: carpa, fogata y provisiones en un solo dibujo
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.9) * TILE * cam.z, f = Math.floor(timeMs / 140) % 4;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      pxOval(ctx, cx, by - 2 * S, 30 * S, 5 * S, S);
      ctx.drawImage(outlined(campFrame(f), e === selected ? PICK : INK), cx - 32 * S, by - 46 * S, 64 * S, 48 * S);
      if (st.color) drawPennant(ctx, cx + 6 * S, by - 40 * S, S * 0.9, st.color, timeMs);
      if (st.merchantUntil > (grid?.tickNow ?? 0)) ctx.drawImage(outlined(cartFrame(), INK), cx + 30 * S, by - 30 * S, 40 * S, 32 * S);   // mercader de visita
      if (timeMs - (fireAt.get(e) ?? 0) > 260) { fireAt.set(e, timeMs); burst(p.x - 1.25, p.y - 1.4, Math.random() < 0.6 ? 'ember' : 'smoke'); }
      continue;
    }
    if (st?.kind === 'hut' && cam.z >= HD_Z) {                               // casa grande 64x64
      const S = TILE * cam.z / 16, cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.9) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.moveTo(cx - 26 * S, by - 4 * S); ctx.lineTo(cx + 28 * S, by - 4 * S); ctx.lineTo(cx + 36 * S, by + 4 * S); ctx.lineTo(cx - 18 * S, by + 4 * S); ctx.fill();
      ctx.drawImage(outlined(houseFrame(st.level ?? 1), e === selected ? PICK : INK), cx - 33 * S, by - 62 * S, 66 * S, 66 * S);
      const ch = CHIMNEY[st.level ?? 1], hour = ((grid?.tickNow ?? 0) % TICKS_PER_DAY) / TICKS_PER_DAY * 24;
      if (ch && st.owners?.length && (st.lit || (hour >= 6 && hour < 7.5) || (hour >= 18 && hour < 21)) && timeMs - (fireAt.get(e) ?? 0) > 450) {   // humo: hogar prendido o cocinando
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
      ctx.drawImage(outlined(buildingFrame(st.kind, st.color ?? grid?.terrColors?.[st.village ?? 0] ?? '#d23a4a', spin), e === selected ? PICK : INK), cx - 33 * S, by - 62 * S, 66 * S, 66 * S);
      if (st.kind === 'smithy' && timeMs - (fireAt.get(e) ?? 0) > 520) {       // humo de la fragua
        const hour = ((grid?.tickNow ?? 0) % TICKS_PER_DAY) / TICKS_PER_DAY * 24;
        if (hour >= 7 && hour < 19) { fireAt.set(e, timeMs); burst(p.x + (-33 + SMITHY_CHIMNEY[0] * 66 / 64) / 16, p.y + 0.9 + (-62 + SMITHY_CHIMNEY[1] * 66 / 64) / 16, 'smoke'); }
      }
      if (st.kind === 'tavern' && timeMs - (fireAt.get(e) ?? 0) > 480) {       // la chimenea de la taberna: de noche y en invierno
        const hour = ((grid?.tickNow ?? 0) % TICKS_PER_DAY) / TICKS_PER_DAY * 24;
        if (hour >= 17 || hour < 1 || (grid?.season ?? 0) === 3) { fireAt.set(e, timeMs); burst(p.x + (-33 + TAVERN_CHIMNEY[0] * 66 / 64) / 16, p.y + 0.9 + (-62 + TAVERN_CHIMNEY[1] * 66 / 64) / 16, 'smoke'); }
      }
      if (st.color && st.kind === 'storage') drawPennant(ctx, cx + 30 * S, by - 4 * S, PIXEL * cam.z * 0.9, st.color, timeMs);
      if (st.kind === 'storage' && st.merchantUntil > (grid?.tickNow ?? 0)) ctx.drawImage(outlined(cartFrame(), INK), cx + 34 * S, by - 30 * S, 40 * S, 32 * S);
      continue;
    }
    if (st?.kind === 'dock') continue;                                       // el muelle ya se dibujó al ras del agua
    if (st) {                                                                 // choza o almacén
      const s = PIXEL * cam.z * (st.kind === 'dock' ? 1.1 : st.kind === 'memorial' ? 1.2 : 1.6), img = outlined(structureFrame(st.kind === 'hut' ? HUT_ART[st.level ?? 1] : st.kind), e === selected ? PICK : INK);
      const cx = cam.x + p.x * TILE * cam.z, by = cam.y + (p.y + 0.5) * TILE * cam.z;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';                                     // sombra hacia el sureste
      ctx.beginPath();
      ctx.moveTo(cx - 6 * s, by - 2 * s); ctx.lineTo(cx + 7 * s, by - 2 * s); ctx.lineTo(cx + 10 * s, by + 1.5 * s); ctx.lineTo(cx - 3 * s, by + 1.5 * s);
      ctx.fill();
      ctx.drawImage(img, cx - 9 * s, by - 11 * s, 18 * s, 14 * s);
      if (st.color && (st.kind === 'storage' || st.kind === 'camp')) drawPennant(ctx, cx + 8 * s, by - 2 * s, s * 0.9, st.color, timeMs);
      if (st.kind === 'camp') drawFire(ctx, p, cx - 4.5 * s, by - 1.2 * s, s * 13 / 32, timeMs, e);
      continue;
    }
    if (w.get(e, 'Brain')?.inside && e !== selected) continue;              // durmiendo dentro de su casa
    const species = w.get(e, 'Species').id, sex = w.get(e, 'Sex')?.sex ?? 'F';
    const g = w.get(e, 'Genes'), carcass = w.get(e, 'Carcass'), brain = w.get(e, 'Brain'), mover = w.get(e, 'Mover');
    const young = w.has(e, 'Age') && lifeStage(w, e) === 'young';
    const hd = (species === 'human' || hasAnimalHD(species)) && cam.z >= HD_Z;   // de cerca: aldeano 32x32, animales 32x24
    // Un píxel del sprite mide siempre lo mismo: medio píxel del arte de los edificios (así un aldeano tiene el alto de una puerta
    // y una vaca el largo de un cuarto de casa). Crías y especies chicas se achican en el dibujo, no en el píxel.
    const shrink = (young ? 0.65 : 1) * (SPECIES[species].scale ?? 1), scale = PIXEL * cam.z * (hd ? 0.5 * BODY : BODY_FAR);
    const phase = (e * 977) % 3000;                                           // cada animal con su propio ritmo
    const cx = cam.x + p.x * TILE * cam.z, by = cam.y + p.y * TILE * cam.z + 0.35 * TILE * cam.z;
    if (cx < -100 || cx > cssW + 100 || by < -60 || by > cssH + 160) continue;   // fuera de la pantalla: no se dibuja (ni se anima)
    if (carcass && species !== 'human') {                                     // muerto: su cuerpo tirado, entero o comido, tapado si lo taparon (dead.js)
      const face0 = w.get(e, 'Position').face ?? 1;
      drawDead(ctx, { species, sex, young, shrink, color: g?.color, seed: (e * 0.6180339) % 1, car: carcass, tick: grid?.tickNow ?? 0, pick: e === selected }, cx, by, TILE * cam.z / 16 * BODY * (hd ? 1 : 1.15), face0, wetAt(grid, p.x, p.y), timeMs, pxOval);
      continue;
    }
    const p0 = w.get(e, 'Position'), rx = p.rx ?? p.x, ry = p.ry ?? p.y, look = g ?? { color: '#999999' };
    const rigged = hd && species !== 'human' && !carcass;                    // de cerca, los animales vivos tienen cuerpo procedural (rig.js)
    let pose = 'stand', blink = false, bob = 0, frame = 0;
    if (carcass) pose = 'dead';
    else if (brain?.asleep || brain?.job?.type === 'Loaf' || brain?.job?.type === 'Convalesce' || (brain?.resting && !rigged && !mover?.path.length) || (brain?.job?.type === 'Brood' && !mover?.path.length)) pose = 'lie';
    else if (mover?.path.length && !rigged) {
      const f = Math.floor(walkPhase(e, rx, ry, timeMs, shrink, species === 'human' ? 16 : 12) * 4) % 4;   // ciclo: A, quieto, B, quieto (según lo que avanzó: los pies no resbalan)
      pose = f === 0 ? 'stepA' : f === 2 ? 'stepB' : 'stand';
      bob = hd && species === 'human' ? 0 : f % 2 ? 0 : -1; frame = f === 0 ? 1 : f === 2 ? 3 : 0;
    } else blink = (timeMs + phase) % 3200 < 140;                             // parpadeo
    const swims = !!mover?.swim && species !== 'human' && !carcass && hasBody(species);   // lo agarró el agua: nada con el lomo y la cabeza afuera
    let img, dw, dh, iw, ih;                                                  // dw, dh: medida del animal; iw, ih: del lienzo que se dibuja
    if (hd && species === 'human' && (pose === 'lie' || pose === 'dead')) {   // aldeano acostado (dormido o muerto): el mismo cuerpo nuevo, acostado
      img = humanRig(p0, { x: rx, y: ry, t: timeMs / 1000, look, sex, young, old: lifeStage(w, e) === 'old', lie: pose === 'dead' ? 'dead' : 'sleep', pick: e === selected, seed: (e * 0.6180339) % 1, fps: 30 });
      dw = 32 * scale; dh = 16 * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else if (hd && species === 'human' && !carcass) {                   // aldeano de cerca: cuerpo procedural (rig-human.js)
      img = villagerRig(w, e, p0, rx, ry, look, sex, young, mover, brain, timeMs, grid, e === selected);
      dw = 32 * scale; dh = 32 * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else if (rigged) {
      img = hasBody(species)                                               // cuerpo físico (body.js, beasts.js): pies que pisan, cola con inercia
        ? beastBody(e, { species, color: look.color, sex, young, shrink, x: rx, y: ry, run: !!mover?.run, wet: swims, brain, mover, mind: g?.mind, t: timeMs, pick: e === selected, face: p0.face ?? 1, vital: weather(w, e, grid, brain) })
        : animalRig(e, { species, sex, look, young, shrink, x: rx, y: ry, run: !!mover?.run, brain, mover, mind: g?.mind, t: timeMs, ink: e === selected ? PICK : INK });
      dw = Math.round(ANIMAL_W * shrink) * scale; dh = Math.round(ANIMAL_H * shrink) * scale;
      iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;            // con margen para la cabeza estirada y la cola
    } else if (species !== 'human' && hasBody(species)) {                 // de lejos: el mismo cuerpo, a la mitad
      img = half(beastFrame(species, { color: look.color, sex, young, shrink, pose: swims ? 'stand' : pose, q: (e * 0.6180339) % 1, pick: e === selected }));
      dw = 16 * shrink * scale; dh = 12 * shrink * scale; iw = (img.width - 2) * scale; ih = (img.height - 2) * scale;
    } else {
      const img0 = hd && species !== 'human' ? animalFrame(species, sex, look, pose, blink, young)
        : hd ? humanHD(p0, g, sex, mover, brain, pose, frame, blink, timeMs + phase, grid?.w) : spriteFrame(species, sex, look, pose, blink);
      const im = shrink === 1 ? img0 : pixelScale(img0, shrink);
      dw = iw = im.width * scale; dh = ih = im.height * scale;
      img = outlined(im, e === selected ? PICK : INK);
    }
    p.face = p0.face;
    const u = hd ? scale * 2 : scale, headTop = hd ? by - dh + 3 * scale : by - dh;   // medida para casco y corona
    if (swims) {                                                          // lo que está bajo el agua no se ve, y alrededor se abren unas ondas cortadas
      const cut = Math.round(swimCut(species, shrink) * (hd ? 1 : 0.7)), n = img.height - cut, w0 = dw * 0.36, k = Math.floor(timeMs / 220 + e) % 4;
      const wave = (dx, dy, len, a) => { ctx.fillStyle = `rgba(214,236,246,${a})`; ctx.fillRect(Math.round(cx + p.face * dx), Math.round(by + dy * scale), Math.round(len), Math.ceil(scale)); };
      wave(-w0 * 1.25 - k * scale, -1, w0 * 0.5, 0.3); wave(w0 * 0.7 + (3 - k) * scale, -1, w0 * 0.45, 0.35);
      ctx.save(); ctx.translate(cx, by); if (p.face < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, img.width, n, -iw / 2 - scale, -n * scale, iw + 2 * scale, n * scale); ctx.restore();
      wave(-w0 + (k & 1) * scale, 0, w0 * 0.7, 0.55); wave(w0 * 0.05, 0, w0 * 0.55, 0.5); wave(-w0 * 1.1 - k * scale, 1.6, w0 * 0.9, 0.22); wave(w0 * 0.2 + k * scale, 1.6, w0 * 0.6, 0.25);
      continue;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';                                       // sombra, corrida hacia el sureste
    pxOval(ctx, cx + scale, by + scale * 0.6, dw * 0.38, dh * 0.1, scale);
    const home = species === 'human' && !carcass && w.get(e, 'Home');
    if (home && grid?.terrColors && cam.z > 0.9) {                          // anillo con el color de su reino a los pies
      ctx.fillStyle = grid.terrColors[home.village ?? 0]; ctx.globalAlpha = 0.9;
      pxOval(ctx, cx, by + scale * 0.3, dw * 0.3, dh * 0.08, hd ? scale * 2 : scale, false); ctx.globalAlpha = 1;
    }
    if (carcass) { ctx.fillStyle = 'rgba(122,32,26,0.55)'; pxOval(ctx, cx, by, dw * 0.3, dh * 0.08, scale); }
    ctx.save();
    ctx.translate(cx, by - ih + bob * scale - (carcass ? 0 : (brain?.job?.pz ?? 0) * TILE * cam.z));   // (en el aire: el salto del zorro y los del conejo)
    if (p.face < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = carcass ? (carcass.how === 'water' && carcass.hid ? 0.45 : carcass.how === 'buried' && (carcass.hid ?? 0) > 0.6 ? 0 : 1) : 1;   // enterrado no se ve; en el agua, apenas
    ctx.drawImage(img, -iw / 2 - scale, -scale, iw + 2 * scale, ih + 2 * scale);
    ctx.restore();
    if (carcass?.hid > 0.05 && carcass.how !== 'water') {                 // tapado con tierra, ramas u hojas (ai/larder.js): el montón, por el medio del cuerpo
      const f = heapFrame(carcass.how ?? 'soil', carcass.hid, 24, 9, (e * 0.6180339) % 1), q = TILE * cam.z / 16 * BODY;
      ctx.drawImage(f.img, Math.round(cx - (f.ax + 1) * q), Math.round(by - f.ay * q), Math.ceil(f.img.width * q), Math.ceil(f.img.height * q));
    }
    if (w.has(e, 'OnFire') && !carcass) {                                  // prendido fuego: llamitas sobre el cuerpo y humo
      const fu = Math.max(1, scale * 2), fl = Math.floor((timeMs + phase) / 90) % 3;
      for (const [k, col] of [[0, '#d23a4a'], [1, '#f2a65a'], [2, '#f2d27a']]) {
        const wd = (3 - k) * fu * 1.4, ht = (2.2 + fl * 0.6 - k * 0.5) * fu;
        ctx.fillStyle = col; ctx.fillRect(cx - wd / 2 + ((fl + k) % 2 ? fu * 0.4 : -fu * 0.4), by - dh * 0.55 - ht - k * fu, wd, ht);
      }
      if (timeMs - (fireAt.get(e) ?? 0) > 260) { fireAt.set(e, timeMs); burst(p.x, p.y - 0.4, 'smoke'); }
    }
    const fishAt = brain?.job && (brain.job.type === 'FishShore' && brain.job.phase === 'cast' ? brain.job.water : brain.job.type === 'FishBoat' && brain.job.phase === 'fish' ? brain.job.spot : null);
    if (fishAt && !carcass) drawLine(ctx, cam, cx, by - dh * 0.7, p, fishAt, scale, timeMs + phase);
    if (w.has(e, 'Livestock') && !carcass && pose !== 'lie') {              // cencerro del ganado de la aldea
      const bx = cx + (p.face < 0 ? -1 : 1) * dw * 0.22, byy = by - dh * 0.42;
      ctx.fillStyle = '#5e3d22'; ctx.fillRect(bx - scale, byy - scale, scale * 2, scale * 0.8);
      ctx.fillStyle = '#f2c94c'; ctx.fillRect(bx - scale * 0.7, byy - scale * 0.2, scale * 1.4, scale * 1.4);
    }
    const sol = w.get(e, 'Soldier');
    if (sol && !carcass && pose !== 'lie') {                                // soldado: casco y arma al costado
      const f = p.face < 0 ? -1 : 1, hx = cx - (hd ? 3.5 : 3) * u, hy = headTop - 0.6 * u + bob * scale, hw = hd ? 7 : 6;
      ctx.fillStyle = INK; ctx.fillRect(hx - 0.5 * u, hy - 0.5 * u, (hw + 1) * u, 2.5 * u);
      ctx.fillStyle = '#9ea3ad'; ctx.fillRect(hx, hy, hw * u, 1.5 * u);
      if (sol.weapon) {
        const wx = cx + f * dw * 0.38, top = by - dh * (sol.weapon === 'lanza' ? 1.15 : 0.8);
        ctx.fillStyle = sol.weapon === 'lanza' ? '#7a5230' : '#c4c8cf'; ctx.fillRect(wx, top, scale, by - top - dh * 0.25);
        ctx.fillStyle = sol.weapon === 'lanza' ? '#c4c8cf' : '#5e3d22';
        if (sol.weapon === 'lanza') ctx.fillRect(wx - 0.5 * scale, top - 2 * scale, 2 * scale, 2 * scale);
        else ctx.fillRect(wx - scale, by - dh * 0.3, 3 * scale, scale);
      }
    }
    if (brain?.job?.type === 'Caravan' && brain.job.phase !== 'load' && !carcass && pose !== 'lie') {   // comerciante: fardo a la espalda
      const f = p.face < 0 ? 1 : -1, sx = cx + f * dw * 0.2 - 1.75 * u, sy = by - dh * (hd ? 0.58 : 0.7) + bob * scale;
      ctx.fillStyle = INK; ctx.fillRect(sx - 0.5 * u, sy - 0.5 * u, 4.5 * u, 4.5 * u);
      ctx.fillStyle = '#c9a06a'; ctx.fillRect(sx, sy, 3.5 * u, 3.5 * u);
      ctx.fillStyle = '#8a6239'; ctx.fillRect(sx, sy + 1.5 * u, 3.5 * u, 0.6 * u); ctx.fillRect(sx + 1.4 * u, sy, 0.6 * u, 3.5 * u);
    }
    if (brain?.job?.type === 'Fodder' && brain.job.phase === 'carry' && !carcass && pose !== 'lie') {   // un brazado de pasto recién cortado
      const f = p.face < 0 ? -1 : 1, side = (p0.dir ?? 'down') === 'side', bx = cx + (side ? f * dw * 0.14 : 0), y0 = by - dh * (hd ? 0.33 : 0.42) + bob * scale;
      const back = p0.dir === 'up';                                       // de espaldas, el cuerpo lo tapa: asoman las puntas a los lados
      for (let k = -3; k <= 3; k++) { if (back && Math.abs(k) < 3) continue; ctx.fillStyle = k % 2 ? '#6fa83a' : '#93c050'; const h = (3 - Math.abs(k) * 0.35) * u; ctx.fillRect(bx + (k * 0.7 - 0.35) * u, y0 - h * 0.7, 0.8 * u, h); }
      if (!back) ctx.fillStyle = '#c9a25a', ctx.fillRect(bx - 2 * u, y0, 4 * u, 0.6 * u);          // atado con una soga de paja
    }
    if (brain?.job?.type === 'HuntGame' && brain.job.phase === 'home' && !carcass && pose !== 'lie') {   // el cazador vuelve con la presa carneada al hombro
      const inv = w.get(e, 'Inventory'), n = inv ? Object.values(inv.items).reduce((a, b) => a + b, 0) : 0, k = Math.min(1.3, 0.75 + n / 20);
      const dir = p0.dir ?? 'down', side = dir === 'side', f = p.face < 0 ? 1 : -1;
      // de costado, el atado va sobre el hombro y cuelga a la espalda; de frente apenas asoma arriba del hombro
      const W = 4.5 * u * k, H = 2.6 * u * k, sx = side ? cx + f * dw * 0.16 - W / 2 : cx - W / 2 + 1.5 * u, sy = by - dh * (hd ? 0.66 : 0.75) + bob * scale + (dir === 'down' ? -0.8 * u : 0);
      const blob = (x, y, w0, h0) => { ctx.fillRect(x + 0.6 * u, y, w0 - 1.2 * u, h0); ctx.fillRect(x, y + 0.6 * u, w0, h0 - 1.2 * u); };   // esquinas redondeadas
      ctx.fillStyle = INK; blob(sx - 0.5 * u, sy - 0.5 * u, W + u, (dir === 'down' ? H * 0.5 : H) + u);
      ctx.fillStyle = '#9a6a3c'; blob(sx, sy, W, dir === 'down' ? H * 0.5 : H);                       // cuero enrollado
      if (dir !== 'down') { ctx.fillStyle = '#b5473a'; ctx.fillRect(sx + W - 1.4 * u, sy + 0.6 * u, 1.2 * u, H - 1.2 * u); ctx.fillStyle = '#7a4e2a'; ctx.fillRect(sx + W * 0.4, sy, 0.6 * u, H); }   // la carne asoma por la punta; la atadura
      if ((inv?.items.bones ?? 0) > 0 && dir !== 'down') { ctx.fillStyle = '#ece3cf'; ctx.fillRect(sx - 1 * u, sy + 0.5 * u, 1.4 * u, 0.7 * u); }   // asoma un hueso
      if ((inv?.items.feather ?? 0) > 0) { ctx.fillStyle = '#f4f1ea'; ctx.fillRect(sx + W * 0.3, sy - 1.2 * u, 0.7 * u, 1.4 * u); ctx.fillRect(sx + W * 0.55, sy - 0.9 * u, 0.7 * u, 1.1 * u); }   // plumas
    }
    if (w.has(e, 'Leader') && !carcass) {                                    // corona del líder
      const kx = cx - 2 * u, ky = headTop - (pose === 'lie' ? -dh * 0.4 : 2.6 * u) + bob * scale;
      ctx.fillStyle = INK; ctx.fillRect(kx - u * 0.5, ky - u * 0.5, u * 5, u * 2.5);
      ctx.fillStyle = '#f2c94c'; ctx.fillRect(kx, ky + u, u * 4, u);
      ctx.fillRect(kx, ky, u, u); ctx.fillRect(kx + 1.5 * u, ky, u, u); ctx.fillRect(kx + 3 * u, ky, u, u);
    }
    const sick = !carcass && w.get(e, 'Sick');
    if (sick && cam.z > 0.8) {                                                // enfermo: burbuja verde; en tratamiento, cruz roja
      const ix = cx + 3.5 * u, iy = headTop - 3 * u + Math.sin((timeMs + phase) / 300) * 0.4 * u, treated = sick.treatedUntil > (grid?.tickNow ?? 0);
      ctx.fillStyle = INK; ctx.fillRect(ix - 0.5 * u, iy - 0.5 * u, 4 * u, 4 * u);
      ctx.fillStyle = treated ? '#f4f1ea' : '#8fd45f'; ctx.fillRect(ix, iy, 3 * u, 3 * u);
      ctx.fillStyle = treated ? '#d23a4a' : '#3f8a34';
      if (treated) { ctx.fillRect(ix + u, iy + 0.3 * u, u, 2.4 * u); ctx.fillRect(ix + 0.3 * u, iy + u, 2.4 * u, u); }
      else { ctx.fillRect(ix + 0.5 * u, iy + 0.8 * u, 0.7 * u, 0.7 * u); ctx.fillRect(ix + 1.8 * u, iy + 0.8 * u, 0.7 * u, 0.7 * u); ctx.fillRect(ix + 0.7 * u, iy + 2 * u, 1.6 * u, 0.5 * u); }
    }
    const mood = !carcass && w.get(e, 'Mood');
    if (mood && cam.z > 0.8 && (mood.break || mood.stress > 0.75)) {          // estrés: nube gris con rayo; en crisis, calavera, lluvia o espiral
      const k = mood.break?.kind, ix = cx - 7 * u, iy = headTop - 3.5 * u + Math.sin((timeMs + phase) / 260) * 0.5 * u;
      const px = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(ix + x * u, iy + y * u, ww * u, hh * u); };
      if (k === 'furia') {
        px(-0.5, -0.5, 5, 5.5, INK); px(0, 0, 4, 3, '#f4f1ea'); px(0.5, 3, 3, 1.5, '#f4f1ea');
        px(0.6, 1, 1, 1.1, '#d23a4a'); px(2.4, 1, 1, 1.1, '#d23a4a'); px(1, 3.3, 0.5, 1.2, INK); px(2.5, 3.3, 0.5, 1.2, INK);
      } else if (k === 'vagar') {
        px(-0.5, -0.5, 5, 5, INK); px(0, 0, 4, 4, '#b48ee8'); px(1, 1, 2, 2, '#4b2e7a'); px(2, 1.5, 1, 0.8, '#b48ee8'); px(1.5, 2, 0.8, 0.6, '#f4f1ea');
      } else {
        const dark = k === 'apatia', c = dark ? '#5b6a86' : '#a7aebc';
        px(-0.5, 0.5, 6, 3.5, INK); px(0.5, -0.5, 3.5, 2, INK); px(0, 1, 5, 2.5, c); px(1, 0, 2.5, 1.5, c);
        if (dark) { const d = ((timeMs + phase) / 120) % 3; px(0.8, 4 + d * 0.4, 0.6, 1, '#7fb8ff'); px(2.6, 4.6 + d * 0.3, 0.6, 1, '#7fb8ff'); }
        else { px(2, 3.2, 1, 1.2, '#f2c94c'); px(1.4, 4.2, 1, 1, '#f2c94c'); }
      }
    }
    if (brain?.asleep && cam.z > 1) {                                         // Zzz: tres letras que suben, crecen y se apagan
      const deep = brain.hibernating || /profundo/.test(brain.job?.label ?? ''), side = p.face < 0 ? -1 : 1, period = deep ? 2800 : 2000;
      for (let k = 0; k < 3; k++) {
        const t = ((timeMs + phase + k * period / 3) % period) / period;
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.6);
        const zu = TILE * cam.z / 6;                                           // tamaño según el zoom, no según el animal
        ctx.font = `bold ${Math.max(9, Math.round((2.2 + t * 1.6) * zu * (deep ? 1.25 : 1)))}px "Tiny5", sans-serif`;
        const zx = cx + dw * 0.3 * side + side * t * 2.2 * zu + Math.sin(t * 6 + k) * zu * 0.4, zy = by - dh * 0.75 - t * 4 * zu;
        ctx.fillStyle = '#1b1712'; ctx.fillText(deep ? 'Z' : 'z', zx + 1, zy + 1);
        ctx.fillStyle = deep ? '#c9d7ff' : '#eef2ff'; ctx.fillText(deep ? 'Z' : 'z', zx, zy);
      }
      ctx.globalAlpha = 1;
    }
  }
}

// Plaza: el empedrado redondo (5x5 casillas) al ras del suelo; elegida, con un borde dorado.
function drawPlaza(ctx, cam, p, picked, vw, vh) {
  const t = TILE * cam.z, x = cam.x + (Math.floor(p.x) - 2) * t, y = cam.y + (Math.floor(p.y) - 2) * t;
  if (x > vw || y > vh || x + 5 * t < 0 || y + 5 * t < 0) return;
  ctx.drawImage(plazaFrame(), x, y, 5 * t, 5 * t);
  if (picked) { ctx.strokeStyle = PICK; ctx.lineWidth = Math.max(1, cam.z * 0.8); ctx.beginPath(); ctx.arc(x + 2.5 * t, y + 2.5 * t, 2.42 * t, 0, Math.PI * 2); ctx.stroke(); }
}
// Fogata animada: llamas de 4 cuadros, chispas y humo.
const fireAt = new Map();
function drawFire(ctx, p, x, bottom, S, t, e) {
  const f = Math.floor(t / 140) % 4;
  ctx.drawImage(outlined(fireFrame(f), '#3a1a10'), x - 17 * S, bottom - 32 * S, 34 * S, 34 * S);
  if (t - (fireAt.get(e) ?? 0) > 260) { fireAt.set(e, t); burst(p.x - 0.55, p.y - 0.6, Math.random() < 0.6 ? 'ember' : 'smoke'); }
}
// Huevo en su nidito de paja (7x5): cáscara crema con sombra a la derecha y contorno oscuro, como el resto del arte.
const eggMemo = new Map();
function eggSprite(cracked) {
  if (eggMemo.has(cracked)) return eggMemo.get(cracked);
  const rows = ['..kkk..', '.kwwhk.', '.kwwhk.', 'bbkkkbb', '.BbBbB.'], C = { k: '#3a2a1a', w: '#f4ecd8', h: '#d2c4a4', b: '#d8b060', B: '#a07a30', c: '#6e5a48' };
  if (cracked) rows[1] = '.kwchk.';
  const c = document.createElement('canvas'); c.width = 7; c.height = 5; const x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (C[ch]) { x.fillStyle = C[ch]; x.fillRect(i, j, 1, 1); } }));
  eggMemo.set(cracked, c);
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
    if (!grid.plan[i] && GROUND[k]) list.push({ wall: i, kind: k, x: tx, y: ty + GROUND[k] / 16 });
  }
}
function treeItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z, now = grid.tickNow ?? 0, season = grid.season ?? 0, leavesOf = (kind, x, y) => foliage(kind[1], season, hash(x, y, (grid.map.seed ?? 0) + 5)), hives = new Map((grid.hives ?? []).map(h => [h.y * grid.w + h.x, h]));
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 2), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 2), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 3);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx;
    if (grid.tree[i]) { const k = treeAt(grid, i), burn = grid.fire?.[i]; if (k) list.push({ x: tx, y: ty + 0.85, hv: hives.get(i), k: [k[0], burn ? (burn > 200 ? 'scorch' : 'char') : leavesOf(k, tx, ty)] }); continue; }   // hv: panal colgado   // el que arde se tuesta y se ennegrece
    const until = grid.treeCutUntil[i];
    if (!until || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i]) continue;
    const kind = treeAt(grid, i); if (!kind) continue;
    const left = until - now;
    const snag = grid.snag?.[i];
    if (snag && left > ROT_TICKS) { list.push({ x: tx, y: ty + 0.85, snag, hot: (grid.burnt?.[i] ?? 0) > 57 }); continue; }   // árbol quemado, en pie
    if (snag && left > SAPLING_TICKS) {                                      // ya se cayó: tronco en el suelo, la base sola, o se hizo ceniza
      const v = Math.floor(hash(tx, ty, 61) * 5);
      if (v < 3) list.push({ x: tx, y: ty + 0.62 + hash(tx, ty, 63) * 0.3, stump: 'fallen', v, flip: hash(tx, ty, 62) < 0.5 });
      continue;
    }
    if (left > SAPLING_TICKS && left <= ROT_TICKS) continue;                  // el tocón ya se pudrió y todavía no brota
    if (left > SAPLING_TICKS) list.push({ x: tx, y: ty + 0.8, stump: 'stump', shape: kind[0], snow: season === 3 });
    else list.push({ x: tx, y: ty + 0.8, stump: 'sapling', shape: kind[0], leaves: leavesOf(kind, tx, ty), v: left < SAPLING_TICKS / 2 ? 1 : 0 });   // brote y, al otro día, arbolito
  }
}
// Viento: la copa se mece en franjas (arriba más, el tronco quieto), cada árbol con su propio ritmo; las ráfagas
// pasan como una ola por el bosque (la fase depende de la posición). De lejos se dibuja entero, no se nota.
export function swayDraw(ctx, img, x, y, w, h, S, it, timeMs, stiff = 1) {
  const t = (timeMs ?? 0) / 1000, hx = hash(it.x, it.y | 0, 41);
  const gust = 0.55 + 0.45 * Math.sin(t * 0.37 + it.x * 0.21 + it.y * 0.07);
  const sway = Math.sin(t * (1.3 + hx * 0.5) + hx * 6.28 + it.x * 0.35);
  const k = S < 1.2 ? 0 : Math.max(-2, Math.min(2, Math.round(sway * gust * stiff * (0.9 + hx * 0.6) * 1.7)));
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
    const lift = Math.pow(Math.max(0, 1 - (r + 0.5) / H / 0.78), 1.4);
    x.drawImage(img, 0, r, W, 1, 2 + Math.round(k * lift), r, W, 1);
  }
  m.set(k, c);
  return c;
}
const hidden = new Map(), fades = new Map();
// Lo elegido que no es un animal (árbol, tocón, panal, cueva): se dibuja con el borde amarillo, como los animales.
let picked = null;
export function setPicked(t) { picked = t ?? null; }
const treePicked = (grid, it) => picked && ((picked.k === 'tree' && picked.i === Math.floor(it.y) * grid.w + it.x) || (picked.k === 'hive' && it.hv && picked.o === it.hv));
function behindCanopy(it, cx) {                                   // ¿hay algún animal debajo de la copa, detrás del tronco?
  const base = it.y + 0.15;
  for (let ty = Math.floor(base - 2.6); ty <= Math.floor(it.y); ty++) for (let tx = Math.floor(cx - 1); tx <= Math.floor(cx + 1); tx++) {
    const a = hidden.get(tx + ty * 4096); if (!a) continue;
    for (let i = 0; i < a.length; i += 2) if (a[i + 1] < it.y - 0.05 && a[i + 1] > base - 2.6 && Math.abs(a[i] - cx) < 0.95) return true;
  }
  return false;
}
function canopyAlpha(it, cx, timeMs) {                            // se aclara y se vuelve a cerrar de a poco
  const key = it.x * 4096 + it.y, f = fades.get(key), want = behindCanopy(it, cx) ? 0.42 : 1;
  if (!f) { if (want === 1) return 1; fades.set(key, { a: 1, t: timeMs }); return canopyAlpha(it, cx, timeMs); }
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
    const n = Math.floor(grid.berries[i]), burnt = grid.burnt?.[i] ?? 0, isPicked = picked?.k === 'bush' && picked.i === i;
    if (burnt > BUSH_CHAR) {                                                  // quemado: ramitas negras (rebrota a la semana)
      const img = burntBushFrame(burnt <= BUSH_SPROUT, isPicked); standing(ctx, cam.z >= HD_Z * 0.8 ? img : half(img), sx, sy, TILE * cam.z / 16, cam.z >= HD_Z * 0.8 ? 1 : 2); return;
    }
    const u = TILE * cam.z / 16, x = i % grid.w, y = (i / grid.w) | 0, img = berryBushFrame(n, grid.season ?? 0, Math.floor(hash(x, y, 91) * 3), isPicked);
    if (cam.z >= HD_Z * 0.8) swayDraw(ctx, img, sx - 17 * u, sy - 22 * u, 34 * u, 26 * u, u, { x, y }, timeMs, 0.45);
    else standing(ctx, half(img), sx, sy, u, 2);
}
// Pega un dibujo con el pie en (x, y). k: píxeles de arte por cada píxel del dibujo (2 en los de lejos).
function standing(ctx, img, x, y, S, k = 1) { ctx.drawImage(img, x - img.width / 2 * S * k, y + 4 * S - img.height * S * k, img.width * S * k, img.height * S * k); }
function drawTree(ctx, cam, it, timeMs, grid) {
  const pick = !!(grid && treePicked(grid, it));
  const S = TILE * cam.z / 16, jit = (hash(it.x, it.y | 0, 77) - 0.5) * 5 * S;
  const cx = cam.x + (it.x + 0.5) * TILE * cam.z + jit, bottom = cam.y + (it.y + 0.15) * TILE * cam.z;
  const put = img => ctx.drawImage(img, cx - img.width / 2 * S, bottom + 2 * S - img.height * S, img.width * S, img.height * S);
  if (it.stump) {
    const img = it.stump === 'stump' ? stumpFrame(it.shape, it.snow, pick) : it.stump === 'fallen' ? fallenSnagFrame(it.v, pick) : saplingFrame(it.shape, it.leaves, it.v, pick);
    if (it.flip) { ctx.save(); ctx.translate(2 * cx, 0); ctx.scale(-1, 1); put(img); ctx.restore(); return; }
    put(img); return;
  }
  if (it.snag) { put(snagFrame(it.snag === 1, Math.floor(hash(it.x, it.y | 0, 91) * 3), it.hot, pick)); return; }
  const [shape, leaves] = it.k, shade = shadowFrame(shape, leaves === 'bare');
  ctx.drawImage(shade, cx + (4 - shade.width / 2) * S, bottom - (1.5 + shade.height / 2) * S, shade.width * S, shade.height * S);
  const img = treeFrame(shape, leaves, Math.floor(hash(it.x, it.y | 0, 91) * VARIANTS), !!it.hv, pick), w = img.width * S;
  const fa = canopyAlpha(it, it.x + 0.5 + jit / (TILE * cam.z), timeMs);
  if (fa < 1) ctx.globalAlpha = fa;
  swayDraw(ctx, img, cx - w / 2, bottom - 48 * S, w, 50 * S, S, it, timeMs, shape === 'pine' ? 0.6 : 1);
  if (fa < 1) ctx.globalAlpha = 1;
  const wide = shape === 'acacia' ? 1.2 : 1;                                 // el ancho con que HIVE_AT mide la boca del panal
  if (it.hv) drawHoneyDrip(ctx, it.hv, shape, cx - 17 * S * wide, bottom - 48 * S, S * wide * 34 / 32, S * 50 / 48, timeMs);
}
// Aldeano de cerca: lo que necesita su cuerpo procedural (hacia dónde va, qué hace, cómo está, qué mira, el terreno).
function villagerRig(w, e, p, rx, ry, look, sex, young, mover, brain, timeMs, grid, picked) {
  const next = mover?.path[0];
  if (next) {
    const dx = next[0] + 0.5 - p.x, dy = next[1] + 0.5 - p.y;
    if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) { p.dir = Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy > 0 ? 'down' : 'up') : 'side'; if (Math.abs(dx) > 0.02) p.face = dx > 0 ? 1 : -1; }
  }
  const job = brain?.job, W = grid?.w;
  const act = job?.type === 'HuntGame' ? job.act ?? null : job?.type === 'Fodder' ? (job.phase === 'cut' ? toolAct(w, e, 'chop') : null) : !next && job ? workAct(w, e, job) : null;   // cazando: lanzazo o cuchillo
  const spear = (w.get(e, 'Spear')?.uses ?? 0) > 0 || (job?.type === 'HuntGame' && w.has(e, 'Soldier'));
  if (act && job.tile >= 0 && W) p.face = Math.sign((job.tile % W) + 0.5 - p.x) || p.face;   // trabajando: de costado, mirando a la obra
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
  return humanRig(p, { x: rx, y: ry, t: timeMs / 1000, look, sex, dir: p.dir ?? 'down', act, run: !!mover?.run, young, old: lifeStage(w, e) === 'old',
    tired, tense: mood?.stress ?? 0, lookAt, slope, pick: picked, seed: (e * 0.6180339) % 1, fps: 30, spear, sneak: !!mover?.sneak && !mover?.run });
}
// Aldeano 32x32: mira hacia donde camina (4 direcciones) y anima el trabajo (talar, picar, martillar).
// Lo que tiene en la mano de verdad: sin hacha ni pico golpea con una piedra, y al arar se ve su azada.
const toolAct = (w, e, act) => { const k = w.get(e, 'Tool')?.kind; return act === 'chop' ? (k === 'axe' ? 'chop' : 'rock') : k === 'pick' ? 'pick' : 'rock'; };
function workAct(w, e, job) {
  if (job.type === 'Farm') return job.work === 'till' && job.phase !== 'fetch' && w.has(e, 'Hoe') ? 'hoe-' + w.get(e, 'Hoe').kind : null;
  if (job.type === 'Uproot') return job.phase === 'dig' ? toolAct(w, e, 'chop') : null;
  const act = MINES.has(job.type) ? 'pick' : ACT[job.type] ?? null;
  return act === 'chop' || act === 'pick' ? toolAct(w, e, act) : act;
}
const MINES = new Set(['Mine', 'MineIron', 'MineGold', 'MineObsidian']);
const ACT = { Chop: 'chop', Mine: 'pick', Build: 'hammer', Upgrade: 'hammer', Craft: 'hammer' };
function humanHD(p, g, sex, mover, brain, pose, frame, blink, t, W) {
  const look = g ?? { color: '#4f8a3c' };
  if (pose === 'lie' || pose === 'dead') return villagerFrame(look, sex, 'side', 0, null, 0, pose);
  const next = mover?.path[0];
  if (next) {
    const dx = next[0] + 0.5 - p.x, dy = next[1] + 0.5 - p.y;
    if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) p.dir = Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy > 0 ? 'down' : 'up') : 'side';
  }
  const job = brain?.job, act = !next && job ? ACT[job.type] : null;
  if (act) {                                                     // trabajando: de costado, mirando a la obra
    if (job.tile >= 0 && W) p.face = Math.sign((job.tile % W) + 0.5 - p.x) || p.face;
    const ph = [0, 1, 2, 1][Math.floor(t / 170) % 4];
    return villagerFrame(look, sex, 'side', 0, act, ph);
  }
  return villagerFrame(look, sex, p.dir ?? 'down', frame, null, 0, 'stand', blink);
}
// Inventario del almacén de la aldea (las zonas de acopio muestran lo que hay guardado).
function storeOf(w) {
  for (const e of w.query('Structure', 'Inventory')) { const k = w.get(e, 'Structure').kind; if (k === 'storage' || k === 'camp') return w.get(e, 'Inventory'); }
  return null;
}
// Zona de acopio: tierra marcada con esquinas y pilas de troncos, piedras y bolsas según lo guardado.
function drawPile(ctx, cam, p, inv, picked) {
  const t = TILE * cam.z, u = t / 6, x = cam.x + (p.x - 0.5) * t, y = cam.y + (p.y - 0.5) * t;
  const n = k => inv?.items?.[k] ?? 0;
  ctx.fillStyle = 'rgba(120,90,50,0.35)'; ctx.fillRect(x, y, t, t);
  ctx.fillStyle = picked ? '#f2c94c' : '#5e3d22';
  for (const [a, b] of [[0, 0], [5, 0], [0, 5], [5, 5]]) ctx.fillRect(x + a * u, y + b * u, u, u);
  const logs = Math.min(3, Math.ceil(n('wood') / 8)), stones = Math.min(3, Math.ceil(n('stone') / 6)), sacks = Math.min(2, Math.ceil((n('wheat') + n('seeds')) / 15));
  for (let k = 0; k < logs; k++) {                                          // troncos apilados
    const ly = y + (3.6 - k * 0.9) * u, lx = x + (0.8 + (k % 2) * 0.3) * u;
    ctx.fillStyle = '#7a5230'; ctx.fillRect(lx, ly, 2.6 * u, 0.9 * u);
    ctx.fillStyle = '#d6aa6e'; ctx.fillRect(lx + 2.6 * u, ly, 0.6 * u, 0.9 * u);
  }
  for (let k = 0; k < stones; k++) {                                        // piedras
    const sx = x + (3.4 + (k % 2) * 1.1) * u, sy = y + (3.8 - (k >> 1) * 1) * u;
    ctx.drawImage(stoneChunk(k), sx - 0.3 * u, sy - 0.5 * u, 7 * t / 16, 6 * t / 16);
  }
  for (let k = 0; k < sacks; k++) {                                         // bolsas de trigo
    const sx = x + (3.6 + k * 1.2) * u, sy = y + 1 * u;
    ctx.fillStyle = '#d8c49a'; ctx.fillRect(sx, sy, 1.1 * u, 1.5 * u);
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(sx + 0.3 * u, sy - 0.3 * u, 0.5 * u, 0.4 * u);
  }
}
// Muelle: la pasarela entra al agua hacia donde está el mar (o el lago), con sus pilotes y su sombra.
function drawPier(ctx, cam, grid, p, picked, vw, vh) {
  const x = Math.floor(p.x), y = Math.floor(p.y), pr = grid && pierOf(grid, x, y);
  const art = pierFrame(pr?.dir ?? 'S', pr?.len ?? 1), S = TILE * cam.z / 16;
  const cx = cam.x + (x + 0.5) * TILE * cam.z, cy = cam.y + (y + 0.5) * TILE * cam.z, ox = cx - art.ax * S, oy = cy - art.ay * S;
  if (ox > vw || oy > vh || ox + art.c.width * S < 0 || oy + art.c.height * S < 0) return;
  ctx.drawImage(art.u, ox, oy, art.c.width * S, art.c.height * S);                        // sombra sobre el agua y espuma en los pilotes
  ctx.drawImage(outlined(art.c, picked ? PICK : INK), ox - S, oy - S, (art.c.width + 2) * S, (art.c.height + 2) * S);
}
// Barco: balsa, bote de pesca o barco de carga; se mece, deja una estela mientras navega y lleva el color de su aldea.
function drawBoat(ctx, cam, p, boat, timeMs, picked, color) {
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
  ctx.save(); ctx.translate(Math.round(cx), Math.round(wy + rock));
  if (p.face < 0) ctx.scale(-1, 1);
  ctx.drawImage(outlined(art.c, picked ? PICK : INK), (-art.ax - 1) * S, (-art.ay - 1) * S, (art.c.width + 2) * S, (art.c.height + 2) * S);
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
// Textos flotantes ("¡Pez!", "+3 madera"): suben y se desvanecen en 1,5 s.
// Los de los animales ("¡Topetazo!", "¡Paz!") solo se leen de cerca: con la isla entera a la vista no se ven,
// y aparecen de a poco al acercar la cámara. Los de la gente y los avisos (inundaciones) se ven siempre.
const NEAR_FROM = 2.2, NEAR_FULL = 3.2;   // zoom donde empiezan a asomar / se ven del todo (la isla entera es ~1,2)
export function drawFloaters(ctx, cam, now) {
  const near = Math.max(0, Math.min(1, (cam.z - NEAR_FROM) / (NEAR_FULL - NEAR_FROM)));
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.max(11, Math.round(5 * cam.z))}px "Tiny5", sans-serif`;
  for (let k = floaters.length - 1; k >= 0; k--) {
    const f = floaters[k], age = (now - f.born) / 1500;
    if (age >= 1) { floaters.splice(k, 1); continue; }
    const x = cam.x + f.x * TILE * cam.z, y = cam.y + f.y * TILE * cam.z - age * 1.2 * TILE * cam.z;
    const a = (1 - age * age) * (f.who === 'animal' ? near : 1);
    if (a <= 0.02) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#1b1712'; ctx.fillText(f.text, x + 1, y + 1);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'start';
}

// Territorio de cada reino: un tinte muy suave y una línea de su color en el borde.
function drawTerritory(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, { terr } = grid, cols = grid.terrColors ?? [], lw = Math.max(2, t * 0.16);
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, o = terr[i];
    if (o < 0) continue;
    const x = cam.x + tx * t, y = cam.y + ty * t, col = cols[o] ?? '#ffffff';
    ctx.globalAlpha = 0.1; ctx.fillStyle = col; ctx.fillRect(x, y, t, t);
    ctx.globalAlpha = 0.85;
    const other = (dx, dy) => !grid.inside(tx + dx, ty + dy) ? false : terr[i + dy * grid.w + dx] !== o && grid.terrainPassable(tx + dx, ty + dy);
    if (other(-1, 0)) ctx.fillRect(x, y, lw, t);
    if (other(1, 0)) ctx.fillRect(x + t - lw, y, lw, t);
    if (other(0, -1)) ctx.fillRect(x, y, t, lw);
    if (other(0, 1)) ctx.fillRect(x, y + t - lw, t, lw);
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

// Caminos: sendero (pasto pisado), tierra y piedra. Cada casilla se une con sus vecinas para que el camino corra seguido.
const ROAD_COL = [null, ['rgba(176,150,92,0.38)', 'rgba(150,124,74,0.3)'], ['#b8935e', '#9c7a4a'], ['#77706a', '#a9a092']];
function drawRoads(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, u = t / 6, { road } = grid;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, r = road[i];
    if (!r) continue;
    const x = cam.x + tx * t, y = cam.y + ty * t, [base, dark] = ROAD_COL[r], m = r === 3 ? 0 : u;
    const nb = (dx, dy) => grid.inside(tx + dx, ty + dy) && road[i + dy * grid.w + dx] > 0;
    ctx.fillStyle = base;
    ctx.fillRect(x + m, y + m, t - 2 * m, t - 2 * m);
    if (m) {                                                    // puentes hacia las vecinas: el camino no queda en cuadraditos
      if (nb(-1, 0)) ctx.fillRect(x, y + m, m, t - 2 * m);
      if (nb(1, 0)) ctx.fillRect(x + t - m, y + m, m, t - 2 * m);
      if (nb(0, -1)) ctx.fillRect(x + m, y, t - 2 * m, m);
      if (nb(0, 1)) ctx.fillRect(x + m, y + t - m, t - 2 * m, m);
    }
    if (cam.z < 1) continue;
    const hsh = (i * 2654435761) >>> 0;
    if (r === 3) {                                              // adoquines en hileras corridas
      ctx.fillStyle = dark;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const off = row % 2 ? u : 0, cx = x + off + col * 2 * u + 0.3 * u, cy = y + row * 2 * u + 0.3 * u;
        if (cx + 1.5 * u > x + t) continue;
        ctx.fillRect(cx, cy, 1.5 * u, 1.4 * u);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + ((hsh >> 3) % 4) * u + 0.3 * u, y + ((hsh >> 6) % 3) * 2 * u + 0.3 * u, 1.5 * u, 0.4 * u);
    } else {                                                    // piedritas y huellas
      ctx.fillStyle = dark;
      ctx.fillRect(x + (1 + (hsh % 4)) * u, y + (1 + ((hsh >> 4) % 4)) * u, u * 0.8, u * 0.8);
      if (r === 2) ctx.fillRect(x + (1 + ((hsh >> 8) % 4)) * u, y + (1 + ((hsh >> 12) % 4)) * u, u * 0.6, u * 0.6);
    }
  }
}

// Casillas de granja: zona marcada, tierra arada con surcos, brotes que crecen y trigo dorado.
// Cercas, muros y puertas (se unen con sus vecinas) y los planos aún sin terminar, transparentes.
const WALLISH = v => v === 1 || v === 2 || v === 3 || v === 11;
function drawBuilds(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, u = t / 6;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), y0 = Math.max(0, Math.floor(-cam.y / t) - 1);
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t) + 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 3);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, plan = grid.plan[i], kind = plan || grid.built[i];
    if (!kind || (!plan && kind === 14)) continue;                           // el empedrado de la plaza ya se dibujó
    const at = (dx, dy) => { const j = i + dy * grid.w + dx; return grid.inside(tx + dx, ty + dy) && (WALLISH(grid.built[j]) || WALLISH(grid.plan[j])); };
    const x = cam.x + tx * t, y = cam.y + ty * t;
    if (GROUND[kind] && cam.z >= HD_Z * 0.8) {                  // de cerca: el arte nuevo (las terminadas se ordenan con los demás)
      if (!plan && cam.z >= HD_Z) continue;
      ctx.globalAlpha = plan ? 0.45 : 1; drawWallPiece(ctx, grid, i, kind, x, y, t); ctx.globalAlpha = 1;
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
      const dock = kind === 8, s = PIXEL * cam.z * (dock ? 1.1 : 1.6), cx = x + t / 2, by = y + t;
      const k = plan ? grid.planHave[i] / KINDS[kind].need : 1;
      ctx.globalAlpha = 0.3 + 0.5 * k;
      const S = t / 16, hd = cam.z >= HD_Z;
      if (dock) { const pr = pierOf(grid, tx, ty), art = pierFrame(pr?.dir ?? 'S', pr?.len ?? 1); ctx.drawImage(art.c, x + t / 2 - art.ax * S, y + t / 2 - art.ay * S, art.c.width * S, art.c.height * S); }   // la pasarela, a medio hacer
      else if (kind === 14) { ctx.drawImage(plazaFrame(), x - 2 * t, y - 2 * t, 5 * t, 5 * t); ctx.drawImage(firePitFrame(false), x + t / 2 - 17 * S, y + t / 2 - 25 * S, 34 * S, 34 * S); }   // plaza: el empedrado y el fogón
      else if (hd && kind === 4) ctx.drawImage(houseFrame(1), cx - 33 * S, y + 0.9 * t + t / 2 - 62 * S, 66 * S, 66 * S);
      else if (hd && PLAN_HD[kind]) ctx.drawImage(buildingFrame(PLAN_HD[kind], grid.terrColors?.[grid.planOwner[i]] ?? '#d23a4a'), cx - 33 * S, y + 0.9 * t + t / 2 - 62 * S, 66 * S, 66 * S);
      else ctx.drawImage(structureFrame(PLAN_ART[kind]), cx - 9 * s, by - 11 * s, 18 * s, 14 * s);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(1, cam.z); ctx.setLineDash([4, 3]);
      if (dock) ctx.strokeRect(x + 1, y + 1, t - 2, t - 2);
      else if (kind === 14) { ctx.beginPath(); ctx.arc(x + t / 2, y + t / 2, 2.4 * t, 0, Math.PI * 2); ctx.stroke(); }
      else ctx.strokeRect(x - t + 1, y - t + 1, 3 * t - 2, 3 * t - 2);
      ctx.setLineDash([]);
      continue;
    }
    if (kind === 1) {                                         // cerca: postes y dos travesaños hacia las vecinas
      const rail = (x2, y2, w2, h2) => { ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x2, y2, w2, h2); };
      for (const ry of [1.2, 3]) {
        if (at(-1, 0)) rail(x, y + ry * u, t / 2, u * 0.8);
        if (at(1, 0)) rail(x + t / 2, y + ry * u, t / 2, u * 0.8);
      }
      if (at(0, -1)) rail(x + 2.4 * u, y - u, u * 0.9, t / 2 + u);
      if (at(0, 1)) rail(x + 2.4 * u, y + t / 2, u * 0.9, t / 2);
      ctx.fillStyle = '#6b4221'; ctx.fillRect(x + 2.2 * u, y - u, u * 1.4, u * 5.5);
      ctx.fillStyle = '#a8743f'; ctx.fillRect(x + 2.2 * u, y - u, u * 1.4, u * 0.6);
    } else if (kind === 11) {                                 // empalizada: troncos parados con punta y atalayas de madera
      const L = at(-1, 0), Rt = at(1, 0), U = at(0, -1), D = at(0, 1), n = L + Rt + U + D;
      const horiz = L || Rt, vert = U || D;
      const tower = n <= 1 || (tx * 7 + ty * 13) % 9 === 0;          // atalayas salteadas (la muralla puede ser escalonada)
      if (vert && !horiz) {                                   // tramo norte-sur: se ven las puntas desde arriba
        const top = U ? -2 * u : 0;
        ctx.fillStyle = '#4a3020'; ctx.fillRect(x + 1.4 * u, y + top, 3.2 * u, t - top);
        for (let k = 0; k < 3; k++) { ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x + 1.8 * u, y + k * 2 * u + 0.2 * u, 2.4 * u, 1.6 * u); ctx.fillStyle = '#b07a44'; ctx.fillRect(x + 1.8 * u, y + k * 2 * u + 0.2 * u, 2.4 * u, 0.5 * u); }
      } else {                                                // tramo este-oeste: tres troncos con punta
        for (let k = 0; k < 3; k++) {
          const sx = x + k * 2 * u, h = (k + tx) % 2 ? 0.6 * u : 0;
          ctx.fillStyle = '#4a3020'; ctx.fillRect(sx, y - 2 * u + h, 2 * u, t + 2 * u - h);
          ctx.fillStyle = '#8a5a2b'; ctx.fillRect(sx + 0.3 * u, y - 1.6 * u + h, 1.4 * u, t + 1.4 * u - h);
          ctx.fillStyle = '#b07a44'; ctx.fillRect(sx + 0.3 * u, y - 1.6 * u + h, 0.5 * u, t + 1.4 * u - h);
          ctx.fillStyle = '#4a3020'; ctx.fillRect(sx + 0.6 * u, y - 2.8 * u + h, 0.8 * u, 1.2 * u);
        }
        ctx.fillStyle = '#5e3d22'; ctx.fillRect(x, y + 1.2 * u, t, 0.8 * u);   // atadura
      }
      if (tower) {                                            // atalaya: cuatro postes, plataforma y techito de tablas
        ctx.fillStyle = '#3a2616'; ctx.fillRect(x - 0.3 * u, y - 7 * u, 0.9 * u, t + 7 * u); ctx.fillRect(x + t - 0.6 * u, y - 7 * u, 0.9 * u, t + 7 * u);
        ctx.fillStyle = '#6b4221'; ctx.fillRect(x - 0.8 * u, y - 5 * u, t + 1.6 * u, 1.6 * u);
        ctx.fillStyle = '#a8743f'; ctx.fillRect(x - 0.8 * u, y - 5 * u, t + 1.6 * u, 0.5 * u);
        for (let j = 0; j < 3; j++) { const w = (3 + j * 2.4) * u; ctx.fillStyle = j === 2 ? '#5e3d22' : '#8a5a2b'; ctx.fillRect(x + t / 2 - w / 2, y - 10 * u + j * u, w, u); }
      }
    } else if (kind === 2) {                                  // muro: revoque crema, techo rojo y torres en esquinas y cada tanto
      const L = at(-1, 0), Rt = at(1, 0), U = at(0, -1), D = at(0, 1), n = L + Rt + U + D;
      const horiz = L || Rt, vert = U || D;
      const tower = n <= 1 || (tx * 7 + ty * 13) % 7 === 0;          // torres salteadas a lo largo de la muralla
      if (vert && !horiz) {                                   // tramo norte-sur: se ve el techo rojo desde arriba
        const top = U ? -3 * u : -u;
        ctx.fillStyle = '#efe2c4'; ctx.fillRect(x + 0.8 * u, y + top, 4.4 * u, t - top + (D ? 0 : -0.4 * u));
        ctx.fillStyle = '#ea8a3c'; ctx.fillRect(x + 1.4 * u, y + top, 3.2 * u, t - top - (D ? 0 : 1.4 * u));
        ctx.fillStyle = '#a4521f'; ctx.fillRect(x + 3.8 * u, y + top, 0.8 * u, t - top - (D ? 0 : 1.4 * u));
      } else {                                                // tramo este-oeste: frente crema con ventanitas y techo rojo
        const l = L ? 0 : 0.4 * u, r = Rt ? 0 : 0.4 * u;
        ctx.fillStyle = '#efe2c4'; ctx.fillRect(x + l, y - 2 * u, t - l - r, t + 2 * u);
        ctx.fillStyle = '#9ea3ad'; ctx.fillRect(x + l, y + 4.6 * u, t - l - r, 1.4 * u);
        ctx.fillStyle = '#3a2616'; ctx.fillRect(x + 2.4 * u, y + 1.2 * u, 1.2 * u, 1.8 * u);
        ctx.fillStyle = '#ea8a3c'; ctx.fillRect(x + l, y - 3.4 * u, t - l - r, 1.8 * u);
        ctx.fillStyle = '#a4521f'; ctx.fillRect(x + l, y - 1.6 * u, t - l - r, 0.5 * u);
      }
      if (tower) {                                            // torre: pilar crema más alto con techo cónico rojo
        ctx.fillStyle = 'rgba(11,17,34,0.55)'; ctx.fillRect(x - 0.9 * u, y - 5.9 * u, t + 1.8 * u, t + 6.3 * u);
        ctx.fillStyle = '#efe2c4'; ctx.fillRect(x - 0.5 * u, y - 5.5 * u, t + u, t + 5.5 * u);
        ctx.fillStyle = '#d8c69e'; ctx.fillRect(x + t - 0.5 * u, y - 5.5 * u, u, t + 5.5 * u);
        ctx.fillStyle = '#9ea3ad'; ctx.fillRect(x - 0.5 * u, y + 4.6 * u, t + u, 1.4 * u);
        ctx.fillStyle = '#3a2616'; ctx.fillRect(x + 2.3 * u, y - 2.6 * u, 1.4 * u, 2 * u); ctx.fillRect(x + 2.3 * u, y + 1.4 * u, 1.4 * u, 1.6 * u);
        for (let j = 0; j < 6; j++) {
          const w = (1.2 + j * 1.25) * u;
          ctx.fillStyle = 'rgba(11,17,34,0.55)'; ctx.fillRect(x + t / 2 - w / 2 - 0.4 * u, y - 11.5 * u + j * u, w + 0.8 * u, u);
          ctx.fillStyle = j === 5 ? '#a4521f' : '#ea8a3c'; ctx.fillRect(x + t / 2 - w / 2, y - 11.5 * u + j * u, w, u);
        }
      }
    } else {                                                  // puerta
      const vertical = at(0, -1) || at(0, 1);
      const walled = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => grid.inside(tx + dx, ty + dy) && (grid.built[i + dy * grid.w + dx] === 2 || grid.plan[i + dy * grid.w + dx] === 2));
      if (walled && !vertical) {                              // portón de muralla: arco crema, puerta de madera y frontón rojo
        ctx.fillStyle = '#efe2c4'; ctx.fillRect(x - 0.4 * u, y - 3 * u, t + 0.8 * u, t + 3 * u);
        ctx.fillStyle = '#3a2616'; ctx.fillRect(x + 0.8 * u, y - 0.2 * u, 4.4 * u, 6.2 * u);
        ctx.fillStyle = '#a8743f'; ctx.fillRect(x + 1.2 * u, y + 0.4 * u, 3.6 * u, 5.6 * u);
        ctx.fillStyle = '#6b4221'; ctx.fillRect(x + 2.8 * u, y + 0.4 * u, 0.4 * u, 5.6 * u);
        for (let j = 0; j < 4; j++) { const w = (2 + j * 2) * u; ctx.fillStyle = j === 3 ? '#a4521f' : '#ea8a3c'; ctx.fillRect(x + t / 2 - w / 2, y - 6 * u + j * u, w, u); }
        ctx.fillStyle = '#56b0d6'; ctx.fillRect(x + 2.4 * u, y - 4.6 * u, 1.2 * u, 1.2 * u);
      } else {
        ctx.fillStyle = '#6b4221';
        if (vertical) { ctx.fillRect(x + 1.6 * u, y - u, u * 2.8, t + u); ctx.fillStyle = '#c58b4a'; ctx.fillRect(x + 2 * u, y - 0.6 * u, u * 2, t); }
        else { ctx.fillRect(x, y + 0.4 * u, t, u * 4.6); ctx.fillStyle = '#c58b4a'; ctx.fillRect(x + 0.4 * u, y + 0.8 * u, t - 0.8 * u, u * 3.6);
          ctx.fillStyle = '#8a5a2b'; for (const k of [1.9, 3.9]) ctx.fillRect(x + k * u, y + 0.8 * u, u * 0.3, u * 3.6); }
      }
    }
    ctx.globalAlpha = 1;
    if (plan) {                                               // marco del plano
      ctx.strokeStyle = 'rgba(242,201,76,0.8)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.strokeRect(x + 0.5, y + 0.5, t - 1, t - 1); ctx.setLineDash([]);
    }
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
  const tick = grid.tickNow ?? 0, hour = (tick % TICKS_PER_DAY) / TICKS_PER_DAY * 24;
  const pant = !brain?.asleep && panting(w, e, grid, hour), cold = shivering(w, e, grid), mud = (brain?.mudUntil ?? 0) > tick;
  return pant || cold || mud ? { ...(v ?? {}), pant, cold, mud } : v;
}

// ¿Está en el agua? (el cuerpo flota)
const wetAt = (grid, x, y) => { const i = Math.floor(y) * (grid?.w ?? 0) + Math.floor(x); return !!grid?.lakeWet?.[i]; };
// El cuerpo de una criatura chica (pato, mono, jaguar...): del mismo tamaño que tenía viva.
function deadCritter(ctx, cam, it, selected, timeMs, grid, vw, vh) {
  const t = TILE * cam.z, x = cam.x + it.x * t, y = cam.y + it.y * t, L = it.dead;
  if (x < -80 || x > vw + 80 || y < -60 || y > vh + 80) return;
  const S = t / 16 * BODY * (cam.z < HD_Z * 0.8 ? 1.4 : 1) * (CRITTERS.SIZE?.[L.k] ?? 1);
  drawDead(ctx, { k: L.k, sex: L.sex, young: L.young, sz: L.sz, sp: L.sp, seed: L.seed ?? 0.5, car: it.car, tick: grid?.tickNow ?? 0, pick: it.e != null && it.e === selected }, x, y, S, it.face, wetAt(grid, it.x, it.y), timeMs, pxOval);
}
