// Dibujo de patos, ranas, búhos, murciélagos, peces que saltan y ondas en el agua, a la misma escala de píxel que el resto
// del arte (16 píxeles por casilla). De cerca se ven enteros; de media distancia, los patos son puntitos sobre el lago.
// layer 'ground': lo que está en el agua o en la orilla (antes que árboles y animales, que lo tapan).
// layer 'air': lo que vuela o está posado en lo alto (patos en vuelo, búhos, murciélagos), encima de todo.
import { warmBlooded } from '../world/body-heat.js?v=950';
import { fitOf, writheAt } from './writhe.js?v=950';
import { illLook } from '../world/mad.js';
import { woundOf } from '../world/bite-wound.js';
import { drawFry, drawClouds } from './tiny-art.js?v=950';
import { tinyStage } from '../world/tiny-birth.js';
import { drawHatch, drawShellBits, drawBadEgg } from './hatch-art.js?v=950';
import { eggStage, eggDamp, fromSoil, shellsOf } from '../world/hatching.js';
import { badOnGround, badMark, deadEgg, PALE } from '../world/egg-fate.js';
import { frogEggs } from '../world/frog-eggs.js';
import { isPup } from '../world/seals.js';
import { seaAt } from '../world/cold-shore.js';
import { tucked } from '../world/scorpions.js';
import { drawTongue } from './chameleon-body.js?v=950';
import { drawBeds } from './hedgehog-body.js?v=950';
import { drawCaches, peeking } from './squirrel-body.js?v=950';
import { drawDragonGifts, drawFairyGifts, fairySeen } from './fairy-body.js?v=950';
import { dreySpot } from '../world/squirrels.js';
import { drawCracks, drawTails } from './lizard-body.js?v=950';
import { tunnelled, drawHills, moleWater, SOAK } from './mole-body.js?v=950';
import { inEarth } from '../world/star-mole.js';
import { markOf, marked } from './marks.js?v=950';
import { biteOfC, smallBite, smallJab } from './zombie-acts.js?v=950';
import { swimAct, setAct, act } from './swim-gestures.js?v=950';
import { halfX } from '../world/frenzy.js';
import { spreadOut } from './spread.js';
import { TILE } from './terrain-render.js?v=950';
import { HD_Z, BODY } from './hd.js';
import { outlined } from './sprites.js';
import { HDPAL, OWL2 } from './critter-art.js';
import { depthAt } from './water.js?v=950';
import { brookDepth, critterSink, dart, lift, ripples, strikeWash } from './wade.js?v=950';
import { drawFlame } from './dragon-fire.js?v=950';
import { stature } from '../world/mutagen.js?v=950';
import { critterRig, putRig, putSunk, sear, KID } from './critter-rig.js?v=950';
import { flamesBehind, flamesFront, burnSmoke } from './burning.js?v=950';
import { hanging } from './embrace.js?v=950';
import { searNow } from '../world/sear.js';
import { arriving, dampC, pushing } from '../world/critter-birth.js';
import { wetCoat } from './birth-art.js?v=950';
import { fishFrame } from './fish.js?v=950';
import { drawLeap, drawFlop } from './fish-leap.js?v=950';
import { flooded } from './nests.js?v=950';
import { drawFishNests, fishMarks } from './fish-nests.js?v=950';
import { lookOf, fishAbove, sharkAbove, turtleAbove, sealAbove, leopardAbove, penguinAbove, caimanAbove, tadAbove, glide, unglide, worldTime } from './from-above.js?v=950';
import { TALL, tallOf, hurtOn } from './other.js?v=950';
import { JOINTED, ROOTED, inside } from './flinch.js?v=950';
import { PRE, smallHurt } from './gestures.js?v=950';
import { owns } from './pointed.js?v=950';
import { hash } from '../core/rng.js';
import { B } from '../world/biomes.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { LEAP, FISH_SP } from '../world/pond-life.js';
import { tadG } from '../world/tadpoles.js';
import { drawBirdNests, drawCatch, KIND as NESTS } from './bird-nests.js?v=950';
import { perchOf } from '../world/critters.js';
import { cliffPerch } from '../world/vultures.js';
import { drawLilies } from './lilies.js?v=950';
import { padBy } from '../world/lilies.js';
import { drawOrca } from './orca.js?v=950';
import { drawBergs } from './icebergs.js?v=950';
import { drawLogs } from './ice-camp.js?v=950';
import { drawIsles } from './ice-isle.js?v=950';
import { drawLavaOnIce } from './lava.js?v=950';
import { footing } from './shore-hop.js?v=950';
import { isleAt } from '../world/ice-isle.js';
import { onIce } from '../world/icebergs.js?v=950';
import { drawCorals } from './coral-body.js?v=950';
import { drawSeaOtter, drawShells } from './sea-otter-body.js?v=950';
import { drawAxolotl, drawAxolotls } from './axolotl-body.js?v=950';
import { axoUnder } from '../world/axolotls.js?v=950';
import { drawOctopus, drawOctopuses, octoUnder } from './octopus-body.js?v=950';
import { drawKrakens, drawKrakenAloft, drawKrakenBust, drawKrakenArms, krakenHere, krakenUp } from './kraken-body.js?v=950';
import { drawWhale, drawKrill, drawPlankton } from './whale.js?v=950';

const INK = 'rgba(11,17,34,0.8)', DARK = '#20161a', PICK = '#f2c94c';
// La criatura elegida (la que tocó el jugador): se dibuja con el borde amarillo, como los animales grandes y los aldeanos.
const HONDO = new WeakMap();                                              // cuán hondo se ve cada pez (0 … 1)
let PICKED = null;
const inkOf = c => c === PICKED ? PICK : DARK;
const PAL = {
  G: '#2f7a46', H: '#1f5a32', k: '#141414', Y: '#e8c030', W: '#f4f1ea', C: '#8a4a2a', c: '#6e3820', s: '#c4c0b6', S: '#9c988e', T: '#2a2a2a', b: '#3a5fd0',
  h: '#8a6440', m: '#a8825a', n: '#6e5034', O: '#d08a30', o: '#e88a30',
  y: '#f2d860', u: '#c9a838', r: '#8a6a30',
  f: '#5a9e3c', F: '#2f6a28', e: '#e8c040', w: '#dcdca8',
  q: '#7a5a3a', B: '#4e3826', L: '#e6d0a8', l: '#9a7a54', Q: '#f0c020', t: '#3a3020',
  a: '#2a2030', A: '#4a3a4a',
  v: '#d0dce4', V: '#8a9aa8',
  J: '#8c7b68', j: '#b3a38c', K: '#1e1a18', M: '#ece6da', N: '#3e342c', D: '#5e5044', P: '#d8cdb8',
  E: '#5a3a1e', d: '#7a5230', x: '#f4f1ea', X: '#e8b23a', z: '#1e2a44', Z: '#c8503a', g: '#5f6a78', I: '#8a96a4', i: '#dfe6ec', 1: '#22394f', 2: '#33506b', 3: '#56738c',
  4: '#7a5a3c', 5: '#57402a', 6: '#9c7a52', 7: '#3c3c48', 8: '#f4d03a',
};
const memo = new Map();
// Sprite (con contorno) mirando a la derecha (face 1) o a la izquierda (-1).
function sprite(key, rows, face = 1) {
  const id = `${key}:${face}`;
  let c = memo.get(id);
  if (c) return c;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const x = src.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(face > 0 ? i : w - 1 - i, j, 1, 1); } }));
  c = outlined(src, INK);
  memo.set(id, c);
  return c;
}
// Lo mismo con la paleta sombreada de los iconos (pato, rana, búho, águila y golondrina).
function sprite2(key, rows, face = 1, ink = DARK) {
  const id = `hd-${key}:${face}:${ink}`;
  let c = memo.get(id);
  if (c) return c;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const x = src.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (HDPAL[ch]) { x.fillStyle = HDPAL[ch]; x.fillRect(face > 0 ? i : w - 1 - i, j, 1, 1); } }));
  c = outlined(src, ink);
  memo.set(id, c);
  return c;
}
// Dibuja el sprite con el centro abajo en (x, y). cut: filas de abajo que no se ven (bajo el agua).
function put(ctx, img, x, y, S, cut = 0) {
  const w = img.width, h = img.height - cut;
  ctx.drawImage(img, 0, 0, w, h, Math.round(x - w * S / 2), Math.round(y - (img.height - 1) * S), Math.ceil(w * S), Math.ceil(h * S));
}
// Todo en píxeles del mismo tamaño que los sprites (P = un píxel en pantalla): nada de óvalos ni líneas lisas.
let PX = 1;
const snap = v => Math.round(v / PX) * PX;
function pxOval(ctx, x, y, rx, ry, fill = true) {                       // óvalo de píxeles (lleno o solo el borde)
  const P = PX, n = Math.max(1, Math.round(ry / P)), cx = snap(x), cy = snap(y);
  let prev = -1;
  for (let j = -n; j <= n; j++) {
    const q = j / (n + 0.5), hw = Math.round(rx / P * Math.sqrt(Math.max(0, 1 - q * q)));
    if (fill) { ctx.fillRect(cx - hw * P, cy + j * P, (2 * hw + 1) * P, P); continue; }
    const k = Math.max(1, Math.abs(hw - (prev < 0 ? hw : prev)));
    ctx.fillRect(cx - hw * P, cy + j * P, k * P, P); ctx.fillRect(cx + (hw - k + 1) * P, cy + j * P, k * P, P);
    if (j === -n || j === n) ctx.fillRect(cx - hw * P, cy + j * P, (2 * hw + 1) * P, P);
    prev = hw;
  }
}
function pxLine(ctx, x0, y0, x1, y1) {                                  // línea de píxeles
  const P = PX, n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / P));
  for (let k = 0; k <= n; k++) ctx.fillRect(snap(x0 + (x1 - x0) * k / n), snap(y0 + (y1 - y0) * k / n), P, P);
}
let up = false;                                                              // dibujando a uno en su árbol: la sombra del suelo no va
const shadow = (ctx, x, y, rx, ry, a = 0.2) => { if (up || sear.sink) return; ctx.fillStyle = `rgba(0,0,0,${a})`; pxOval(ctx, x, y, rx, ry); };

// Cuánto ocupa cada una a lo ancho (en casillas), para acomodar a las que están quietas en el mismo lugar.
const WIDE = { camazotz: 3, dragon: 2.6, kraken: 3, axolotl: 0.5, octopus: 0.7, seaotter: 0.83, seal: 0.91, leopard: 1.3, penguin: 0.42, polar: 1.25, parrot: 0.34, toucan: 0.33, sloth: 0.54, heron: 0.27, monkey: 0.34, owl: 0.24, eagle: 0.42, vulture: 0.4, duck: 0.46, frog: 0.29, swallow: 0.21, scorpion: 0.26, chameleon: 0.24, lizard: 0.3, fairy: 0.26, squirrel: 0.3, hedgehog: 0.24, mole: 0.28, crab: 0.42, turtle: 0.62, tortoise: 0.39, jaguar: 1.08, anteater: 0.95, stranded: 0.5, bat: 0.26, caiman: 1.57 };
// Los pichones de un nido: uno al lado del otro en el hueco, hundidos hasta que el borde de adelante les tapa las patas y la panza.
const inNest = (grid, c) => c.young && (c.k === 'swallow' ? c.inNest && c.s === 'roost' && grid.swallowNests?.[c.nest] : c.nest && NESTS[c.k] && c.home >= 0);
const atHome = c => c.k === 'owl' && c.s === 'roost' && !c.floater;       // el búho duerme al lado de su nido: se lo ve entero
const CUP = { rx: 10.4, ry: 2.7 };                                         // la copa de barro de la golondrina
function tuckIn(grid, kids) {
  const c0 = kids[0], cup = c0.k === 'swallow' ? grid.swallowNests[c0.nest] : null, { rx, ry } = cup ? CUP : NESTS[c0.k], n = kids.length;
  const [mx, my] = cup ? [cup.x, cup.y - cup.z - 1 / 32] : nestMid(grid, c0.k, c0.home);
  kids.sort((a, b) => (a.ph ?? 0) - (b.ph ?? 0)).forEach((c, i) => {
    const u = n < 2 ? 0 : (i / (n - 1) - 0.5) * Math.min(1, 0.42 * (n - 1));        // -0,5 a 0,5: nunca llega al borde
    c.ox = mx + u * rx / 32 - c.x; c.oz = c.y - (c.z ?? 0) - my - (ry * Math.sqrt(1 - u * u) + SUNK) / 32;
  });
}
const SUNK = 1.5;
// ¿Puede verse? Con lugar de sobra para el más grande, el que vuela alto y el que tiene al lado. A los que no, ni se los calcula.
const inSight = (cam, t, vw, vh, x, y, z) => { const X = cam.x + x * t, Y = cam.y + y * t, m = 60 + 4 * t; return X > -m && X < vw + m && Y < vh + m && Y - z * t > -m; };
let spreadAt = 0, spreadOf = null;
function spreadStill(grid, list, timeMs, cam, vw, vh) {
  const still = [], broods = new Map(), t = TILE * cam.z;
  for (const c of list) {
    const z = c.z ?? 0;
    if (c._lx == null || Math.abs(c.x - c._lx) + Math.abs(c.y - c._ly) + Math.abs(z - c._lz) > 0.002) c._mt = timeMs;   // se movió
    c._lx = c.x; c._ly = c.y; c._lz = z; c.ox = c.oy = c.oz = 0;
    if (!inSight(cam, t, vw, vh, c.x, c.y, z)) continue;
    if (c.k === 'frog' && c.s === 'under') continue;                       // bajo el agua cada una ya eligió su lugar (world/frog-pool.js): correrla la sacaba al barro
    if (c.gone || (c.k === 'bat' && (c.s === 'roost' || c.s === 'hib')) || c.k === 'ring' || c.k === 'fish' || c.k === 'pfish' || c.k === 'tadpole' || c.k === 'krill' || c.k === 'whale' || c.k === 'orca' || c.k === 'urchin' || c.k === 'clam' || c.k === 'coral' || c.k === 'octopus' || c.k === 'axolotl' || (c.k === 'seaotter' && c.s === 'belly') || ((c.k === 'monkey' || c.k === 'anteater' || c.k === 'sloth') && c.mom) || ((c.k === 'parrot' || c.k === 'toucan') && c.nest) || (c.k === 'squirrel' && c.s !== 'sit') || (c.k === 'crab' && (c.s === 'hole' || c.s === 'hib')) || (c.k === 'scorpion' && tucked(c))) continue;
    if (inNest(grid, c)) { const k = c.k + (c.home ?? c.nest); if (!broods.has(k)) broods.set(k, []); broods.get(k).push(c); continue; }
    if (c.sit || (c.k === 'penguin' && (c.s === 'sit' || c.s === 'nest')) || ((c.k === 'seal' || c.k === 'leopard') && c.mom)) continue;                                                  // echada en el medio, sobre los huevos
    if (timeMs - c._mt > 400) still.push(c);                              // quieta hace un rato
  }
  for (const kids of broods.values()) tuckIn(grid, kids);
  const size = c => [(WIDE[c.k] ?? 0.35) * (c.young ? 0.7 : 1), (TALL[c.k] ?? 0.25) * (c.young ? 0.7 : 1)];
  for (const [c, [du, dv]] of spreadOut(still, c => [c.x, c.y - (c.z ?? 0)], size, c => c.ph ?? 0)) {
    c.ox = du;
    if ((c.z ?? 0) > 0.3) c.oz = -dv; else c.oy = dv;                     // en un árbol: unas más arriba, otras más abajo
  }
}
const onTrunk = c => c.s === 'hide' || c.s === 'fall' || (c.s === 'go' && c.mode === 1);   // la ardilla que va por el tronco: adelante del suyo y atrás de los que están más adelante
export const isAir = c => !!c.aloft || ((c.k === 'dragon' || c.k === 'camazotz') && (c.z ?? 0) > 0.12) || (c.k === 'tortoise' && (c.z ?? 0) > 0.05) || (c.k === 'heron' && (c.z ?? 0) > 0.3) || (c.k === 'squirrel' && (c.z ?? 0) > 0.3 && !onTrunk(c)) || (c.k === 'fairy' && (c.z ?? 0) > 0.25) || c.k === 'parrot' || c.k === 'toucan' || ((c.k === 'monkey' || c.k === 'jaguar' || c.k === 'sloth') && (c.z > 0.3 || (c.k === 'sloth' && !!c.climb))) || (c.k === 'jaguar' && !!c.cp && c.cp !== 'go' && c.cp !== 'land') || c.k === 'owl' || c.k === 'bat' || c.k === 'eagle' || c.k === 'swallow' || (c.k === 'vulture' && c.s !== 'eat' && c.s !== 'wait') || (c.k === 'duck' && (!!c.flock || c.z > 0.25));
const last = { ground: 0, air: 0, farm: 0 };
const FAR = 1.4;
// Tamaño de cada especie respecto del dibujo (mismo píxel que la vaca y el zorro): la rana entra en la
// mano, el erizo y el escorpión son más chicos que un conejo, el jaguar más largo que un lobo. La fila completa: herramientas/fauna/fila.mjs.
export const SIZE = { camazotz: 1, dragon: 1, kraken: 1, octopus: 0.8, axolotl: 0.56, seaotter: 0.66, urchin: 0.62, clam: 0.55, coral: 0.8, orca: 1.1, seal: 0.82, leopard: 0.88, penguin: 0.62, polar: 1.15, parrot: 0.75, toucan: 0.62, sloth: 0.62, scorpion: 0.32, chameleon: 0.32, lizard: 0.31, fairy: 0.62, squirrel: 0.42, hedgehog: 0.34, mole: 0.42, crab: 0.5, frog: 0.52, duck: 0.8, swallow: 0.55, heron: 0.68, owl: 0.74, bat: 0.65, monkey: 0.75, jaguar: 1.08, anteater: 0.75, turtle: 0.9, tortoise: 0.62, caiman: 1.15 };                                                          // de lejos, un poco más grandes (como los animales grandes)
const RIG = { fps: 30, pick: null, tick: 0 };
// Inclinación del cuerpo según la pendiente del terreno hacia donde mira (solo los que van por el suelo): en la subida la
// cabeza va más alta que la cola. Cambia de a poco, como el cuerpo que se acomoda.
const GROUND = new Set(['seaotter', 'urchin', 'clam', 'seal', 'leopard', 'polar', 'sloth', 'monkey', 'jaguar', 'anteater', 'crab', 'scorpion', 'mole', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'turtle', 'tortoise', 'duck', 'frog', 'caiman']);
function lean(c, grid, face) {
  let a = 0;
  const E = grid.map?.elev;
  if (E && GROUND.has(c.k) && (c.rz ?? 0) < 0.12 && !(c.k === 'duck' && !c.land) && !(c.k === 'monkey' && c.mom)) {
    const W = grid.w, H = grid.h, y = Math.min(H - 1, Math.max(0, Math.floor(c.ry)));
    const at = x => { x = Math.min(W - 1.001, Math.max(0, x - 0.5)); const i = Math.floor(x), f = x - i; return E[y * W + i] * (1 - f) + E[y * W + Math.min(W - 1, i + 1)] * f; };
    a = Math.max(-0.3, Math.min(0.3, -Math.atan((at(c.rx + 0.6) - at(c.rx - 0.6)) / 1.2 * 5.5 * face)));
  }
  c._tilt = (c._tilt ?? a) + (a - (c._tilt ?? a)) * 0.12;
  return Math.abs(c._tilt) < 0.02 ? 0 : Math.round(c._tilt * 50) / 50;
}
// Las tortugas: el caparazón es una pieza rígida y bajo un pasto casi plano no se entiende verlo de punta (quedaba hasta a 30 grados: el dibujo
// giraba con la cuesta y el cuerpo, además, ya la pisaba). La cuesta la siguen solo los pies, y el caparazón va casi derecho.
const shellSlope = tl => Math.tan(Math.max(-0.1, Math.min(0.1, tl)));
// RIG.fps: cuadros nuevos por segundo de cada criatura (de lejos, menos)
// pick: lo que eligió el jugador (la criatura, o el pez que nada bajo el agua), que se dibuja con el borde amarillo.
// De lejos se dibujan igual que de cerca (el mismo cuerpo animado), un poco agrandadas como los animales grandes de lejos,
// así todas las criaturas se ven, se pueden tocar y se resaltan con cualquier zoom.
// Sobre un puente (world/bridge.js): el que camina va por las tablas, y se dibuja después de él; el que nada pasa por abajo, y se dibuja antes.
const onDeck = (grid, c) => grid.built?.[Math.floor(c.y) * grid.w + Math.floor(c.x)] === 18;
const AFLOAT = new Set(['kraken', 'duck', 'frog', 'octopus', 'axolotl', 'seaotter', 'seal', 'leopard', 'penguin', 'turtle', 'crab', 'caiman']);
const underDeck = (grid, c) => (c.swim || AFLOAT.has(c.k)) && onDeck(grid, c);
const inCrop = (grid, c) => (grid.farm?.[Math.floor(c.y) * grid.w + Math.floor(c.x)] ?? 0) >= 2;
const onCrop = (grid, c) => inCrop(grid, c) || (onDeck(grid, c) && !underDeck(grid, c));
const frogWet = (grid, c) => { if (c.aloft) return false; const i = Math.floor(c.y) * grid.w + Math.floor(c.x); return c.s === 'hib' || ((grid.lakeId?.[i] ?? -1) >= 0 && !!grid.lakeWet?.[i]); };   // bajo el agua solo si hay agua
export function drawCritters(...a) { if (a[9]) drawOne(...a); else for (const it = critterParts(...a); !it.next().done;); }
function drawOne(ctx, grid, cam, vw, vh, timeMs, dark, layer, pick, one) { up = layer === 'air'; drawEach(ctx, grid, cam, vw, vh, timeMs, pace.dark, layer, [one], pace.k); up = false; }   // le toca en el orden de dibujo (entity-render.js)
// Lo mismo, en pedazos: cada yield es un lugar donde el dibujo puede seguir en el cuadro que viene (relay.js).
// Cuánto mide en pantalla un punto del dibujo de la lagartija: sus grietas y sus colas van en la misma medida.
export const lizardDot = cam => TILE * cam.z / 16 * BODY * (cam.z < HD_Z * 0.8 ? FAR : 1) * SIZE.lizard;
export function* critterParts(ctx, grid, cam, vw, vh, timeMs, dark, layer = 'ground', pick = null) {
  const list = grid.critters;
  if (layer === 'ground') { drawBeds(ctx, grid, cam, vw, vh); drawCaches(ctx, grid, cam, vw, vh); drawFairyGifts(ctx, grid, cam, vw, vh); drawDragonGifts(ctx, grid, cam, vw, vh); drawHills(ctx, grid, cam, vw, vh); const lz = lizardDot(cam); drawCracks(ctx, grid, cam, vw, vh, lz); drawTails(ctx, grid, cam, vw, vh, lz, timeMs); }              // los montoncitos del topo, debajo de todos
  const dt = Math.min(200, timeMs - last[layer]); last[layer] = timeMs;
  worldTime((grid.tickNow ?? 0) + (grid.tickAlpha ?? 0), grid.midStep);
  PICKED = RIG.pick = pick?.k === 'critter' ? pick.o : null;
  if (layer === 'ground') drawCorals(ctx, grid, cam, vw, vh, PICKED, timeMs);                                 // pegados al fondo: abajo de todos los que nadan
  if (layer === 'ground' && pick?.k === 'swimfish' && cam.z >= HD_Z * 0.8) drawSchools(ctx, grid, cam, TILE * cam.z, vw, vh, timeMs, dark, pick.o);
  else if (layer === 'ground' && cam.z >= HD_Z * 0.8) drawSchools(ctx, grid, cam, TILE * cam.z, vw, vh, timeMs, dark);
  if (layer === 'ground') { drawClouds(ctx, grid, cam, TILE * cam.z, vw, vh, timeMs); drawPlankton(ctx, grid, cam, timeMs, dark); drawShells(ctx, grid, cam, vw, vh, pick?.k === 'critter' ? pick.o : null, timeMs); drawOctopuses(ctx, grid, cam, vw, vh, PICKED, pick?.k === 'octoden' ? pick.o : null, timeMs, RIG, TILE * cam.z / 16 * BODY * (cam.z < HD_Z * 0.8 ? FAR : 1) * SIZE.octopus); drawAxolotls(ctx, grid, cam, vw, vh, PICKED, pick?.k === 'clutch' && pick.kind === 'axolotl' ? pick.o : null, timeMs, RIG, TILE * cam.z / 16 * BODY * (cam.z < HD_Z * 0.8 ? FAR : 1) * SIZE.axolotl); drawKrakens(ctx, grid, cam, vw, vh, PICKED, timeMs, RIG, TILE * cam.z / 16 * BODY * (cam.z < HD_Z * 0.8 ? FAR : 1)); drawKrill(ctx, grid, cam, vw, vh, pick?.k === 'critter' ? pick.o : null, dark, timeMs); }   // el mar abierto: plancton y krill
  const lily = () => { if (layer === 'ground') drawLilies(ctx, grid, cam, vw, vh, timeMs, pick?.k === 'lily' ? pick.o : null); };
  const ice = layer === 'ground' && !!(grid.critterState?.bergs?.length || grid.map.peaks?.length);   // témpanos o la isla de hielo: se dibujan aunque no viva nadie (un mundo sin vida)
  if (!list?.length && !ice) return lily();
  const far = cam.z < HD_Z * 0.8, t = TILE * cam.z, SB = t / 16 * BODY * (far ? FAR : 1);
  let S = SB;   // mismo tamaño de píxel que aldeanos y animales
  PX = Math.max(1, S);
  yield; RIG.fps = far ? 8 : cam.z >= 5 ? 24 : 15; RIG.tick = grid.tickNow ?? 0; RIG.alpha = grid.tickAlpha ?? 0; GRID = grid; RIG.preyOf = preyOfC;
  const k = 1 - Math.exp(-dt / 70);
  ctx.imageSmoothingEnabled = false;
  if (layer === 'ground') pickShown(grid, list, cam, vw, vh);
  if (layer === 'ground' && (timeMs - spreadAt > 90 || timeMs < spreadAt || spreadOf !== grid)) { spreadAt = timeMs; spreadOf = grid; spreadStill(grid, list, timeMs, cam, vw, vh); }   // los que duermen o descansan juntos, uno al lado del otro (una vez por paso del mundo alcanza: se acomodan de a poco)
  if (layer === 'ground' && !far) for (const c of list) if (c.k === 'ring') drawRing(ctx, c, cam, t, S, timeMs);
  yield; if (layer === 'air' && !far) drawBirdNests(ctx, grid, cam, vw, vh, false, nestMid, hosted);   // nidos (antes que los pájaros)
  if (layer === 'ground' && !far) drawShoreMarks(ctx, grid, cam, t, S, vw, vh, timeMs);
  yield; if (layer === 'ground' && !far) drawSpawn(ctx, grid, cam, t, vw, vh, timeMs, dt);   // huevos y renacuajos de las ranas   // cuevas de cangrejo y nidos de tortuga
  yield; lily();                                                                 // los nenúfares: arriba de los peces y debajo de los patos y las ranas
  pace.k = k; pace.hold = layer === 'ground' && cam.z >= HD_Z; pace.dark = dark;
  if (ice) {           // primero los que nadan por abajo, después el hielo, los nidos de pingüino (antes el hielo los tapaba), y arriba los que están parados en él o nadan con el lomo afuera
    const top = [], low = []; for (const c of shown) (!c.gone && ((STANDS.has(c.k) && !c.aloft && !c.under && !afloat(c)) || c.s === 'spy' || c.s === 'breach') ? top : low).push(c);
    top.sort((a, b) => a.y - b.y); for (let i = 0; i < low.length; i += 6) { yield; drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, low.slice(i, i + 6), k, true); }   // de a seis, como sin hielo: todos juntos eran hasta 60 ms de una
    yield;
    drawIsles(ctx, grid, cam, vw, vh); drawLavaOnIce(ctx, grid, cam); drawLogs(ctx, grid, cam, TILE, vw, vh, timeMs); drawBergs(ctx, grid, cam, vw, vh, timeMs, pick?.k === 'berg' ? pick.o : null); if (!far) drawPebbles(ctx, grid, cam, t, S, vw, vh); for (let i = 0; i < top.length; i += 6) { yield; drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, top.slice(i, i + 6), k, true); }
  } else for (let i = (far || drawPebbles(ctx, grid, cam, t, S, vw, vh), 0), all = shown; i < all.length; i += 6) { yield; drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, all.slice(i, i + 6), k, true); }
  drawAfter(ctx, grid, cam, vw, vh, timeMs, layer, list, far, SB);
}
// Las que están quietas o andando por un árbol, que se dibujan entre sus hojas (in-trees.js). Volando, no.
export const hosted = new Set();
const FLYING = new Set(['fly', 'flee', 'home', 'bring', 'soar', 'climb', 'dive', 'lift', 'drop', 'down', 'swoop', 'grab', 'haul']);
const IN_TREE = { owl: 1.2, eagle: 1.2, heron: 1.2, swallow: 0.6, parrot: 0.6, toucan: 0.6, monkey: 0.6, sloth: 0.6, jaguar: 0.6, fairy: 0.6, squirrel: 0.6 };
export function inTree(grid, c) {
  if (!((c.z ?? 0) > (IN_TREE[c.k] ?? 9)) || c.gone || c.aloft || (c.young && c.mom && c.k !== 'jaguar' && c.k !== 'squirrel')) return false;
  if (c.k === 'fairy') return c.s === 'sleep' || c.s === 'sit';
  if (c.k === 'squirrel') return !onTrunk(c) && !(c.s === 'go' && c.mode === 3);
  if (c.k === 'jaguar') return c.s === 'rest' || c.cp == null;
  if (c.k === 'swallow') return c.s === 'roost' && (grid.swallowNests ?? []).some(n => n.on === 'tree2' && !n.gone && Math.hypot(n.x - c.x, n.y - n.z - c.y + c.z) < 0.6);
  return c.k === 'sloth' || c.k === 'monkey' || (!FLYING.has(c.s) && !(isJungle(c) && (c.nest || c.sit)));   // los del hueco van contra el tronco
}
const isJungle = c => c.k === 'parrot' || c.k === 'toucan';
// Las que andan por tierra firme se dibujan de cerca junto con árboles, piedras, casas y animales, de atrás para adelante.
const pace = { k: 1, hold: false, dark: 0 };
export function sortedNear(grid, c, cam, vw, vh) {                         // la que toca dibujar en ese orden, si está a la vista
  if (c.k === 'kraken') return krakenUp(grid, c);                          // sale del agua y es enorme: siempre en orden con los barcos (kraken-body.js)
  if (!SORTED.has(c.k)) return false;
  if (!inSight(cam, TILE * cam.z, vw, vh, c.x, c.y, c.z ?? 0)) { c.rx = null; return false; }
  return sortedCritter(grid, c);
}
export const sortedCritter = (grid, c) => (c.k === 'kraken' ? krakenUp(grid, c) : !c.gone && (!(c.z > 0.12) || c.k === 'chameleon' || c.k === 'lizard') && c.cp == null && !c.climb && SORTED.has(c.k) && !(c.k === 'owl' && c.s === 'roost') && !(c.young && c.mom && c.k !== 'jaguar' && c.k !== 'polar' && c.k !== 'seal' && c.k !== 'leopard' && c.k !== 'seaotter') && !(c.nb && arriving(c, grid.tickNow ?? 0)) && !inCrop(grid, c)
  && !underDeck(grid, c) && grid.passable(Math.floor(c.x), Math.floor(c.y)));
const SORTED = new Set(['camazotz', 'dragon', 'octopus', 'axolotl', 'seaotter', 'seal', 'leopard', 'penguin', 'polar', 'sloth', 'duck', 'frog', 'heron', 'tortoise', 'turtle', 'anteater', 'crab', 'scorpion', 'mole', 'fairy', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'monkey', 'jaguar', 'caiman', 'owl', 'eagle', 'vulture']);
// La cría prendida del lomo de la madre (mono, oso hormiguero): se mueve, se gira y se acomoda con ella, porque se dibuja en
// el lugar del lomo que la madre dejó en c.carry, no por su cuenta. S: tamaño de la madre; bs: el de la cría.
// Las crías de cada madre: se juntan una vez por paso del mundo, no una por madre y por cuadro.
let broodAt = -1, broodOf = null, brood = new Map();
function kidsOf(grid, c) {
  const tick = grid.tickNow ?? 0, L = grid.critters;
  if (broodAt !== tick || broodOf !== L) { broodAt = tick; broodOf = L; brood = new Map(); for (const b of L) if (b.mom && b.young && !(b.coil > tick)) { const a = brood.get(b.mom); if (a) a.push(b); else brood.set(b.mom, [b]); } }
  return brood.get(c) ?? [];
}
function rider(ctx, grid, c, x, y, S, bs, face, tilt, timeMs, RIG) {
  const k = c.carry;
  if (k) for (const b of kidsOf(grid, c)) if (b.mom === c && b.young && !b.gone && !arriving(b, grid.tickNow ?? 0)) {
    b.look = c.look; b.rx = c.rx; b.ry = c.ry; b.rz = c.rz;
    const r = critterRig(b, c.rx, c.ry, c.rz, timeMs, RIG); owns('critter', b);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1); if (tilt) ctx.rotate(tilt);
    ctx.translate((k.x - 1) * S, (k.y - 1) * S); ctx.rotate(k.a);
    ctx.drawImage(b.nb ? wetCoat(r.img, dampC(b, grid.tickNow ?? 0)) : r.img, Math.round(-(r.ax + 1) * bs), Math.round(-(r.ay + 1) * bs), Math.ceil(r.img.width * bs), Math.ceil(r.img.height * bs));
    ctx.restore();
  }
}
const STANDS = new Set(['seal', 'leopard', 'penguin', 'polar']);
// Nadando se los ve desde arriba: lo que les quede debajo del borde del hielo, el hielo lo tapa. El oso va con el lomo afuera, y el que salta, por encima.
const afloat = c => c.k !== 'polar' && !!c._foot && !c._foot.on && !c._foot.hop;
// Las que se dibujan una por una y están a la vista. Se elige una vez por cuadro, en la primera capa: de unas mil criaturas, la mitad son peces, krill
// y corales, que van por otro lado, y casi todo lo demás está fuera de la pantalla.
let shown = [];
function pickShown(grid, list, cam, vw, vh) {
  const t = TILE * cam.z; shown = [];
  for (const c of list) {
    const k = c.k;
    if (c.gone || c.aloft?.in || k === 'krill' || k === 'ring' || k === 'tadpole' || (!c.aloft && (k === 'pfish' || ((k === 'urchin' || k === 'clam' || k === 'coral') && seaAt(grid, c.x, c.y))))) continue;
    if (!c.aloft && !inSight(cam, t, vw, vh, c.x, c.y, c.z ?? 0)) { c.rx = null; continue; }
    shown.push(c);
  }
}
// Con la peste: tiembla de a ratos y, si está parado en el suelo, baja la cabeza. Los que se dibujan de frente no se inclinan.
const UPRIGHT = new Set(['camazotz', 'kraken', 'owl', 'crab', 'octopus', 'axolotl', 'spider', 'urchin', 'clam', 'coral', 'bat', 'sloth', 'turtle', 'penguin', 'whale', 'orca', 'shark']);
const ROUND = new Set(['kraken', 'octopus', 'axolotl', 'whale', 'orca', 'shark', 'turtle', 'crab']);   // vistos desde arriba o tan chatos que no se dan vuelta: se sacuden en su lugar
function feverish(c, timeMs) {
  const s = c.vt?.ill, sick = (s?.k === 'peste' || s?.k === 'mutageno') && s.sev > 0.2 ? Math.min(1, s.sev) : 0, t = timeMs / 1000, q = (c.ph ?? 0) * 7;
  sear.shake = sick && Math.sin(t * 0.9 + q) > -0.4 ? Math.sign(Math.sin(t * 40)) * (0.25 + sick * 0.3) : 0;
  const cv = c.cal ?? 0; if (!sick && !c.tox && !c.mad?.z && warmBlooded(c.k)) {   // con mucho frío tiembla de a ratos; con mucho calor baja la cabeza
    if (cv < -0.35 && Math.sin(t * 0.8 + q) > -0.2) sear.shake = Math.sign(Math.sin(t * 40)) * (0.2 + 0.25 * -cv);
  }
  const k = c.tox ? fitOf(c, (GRID?.tickNow ?? 0) + (GRID?.tickAlpha ?? 0)) : null; sear.fit = k == null || ROUND.has(c.k) ? null : writheAt(k, t, c.ph ?? 0); if (k != null) { sear.shake = ROUND.has(c.k) ? Math.sin(t * 27) * 1.4 : 0; sear.droop = 0; return; }   // le dio un ataque (writhe.js)
  if (c.mad?.z) { sear.shake = Math.sin(t * 2.3 + q) * 0.5; sear.droop = !((c.z ?? 0) > 0.05) && !UPRIGHT.has(c.k) ? 0.11 : 0; return; }   // zombie: la cabeza caída, y se bambolea
  sear.droop = cv > 0.35 && warmBlooded(c.k) && !((c.z ?? 0) > 0.05) && !UPRIGHT.has(c.k) ? 0.06 : sick && !((c.z ?? 0) > 0.05) && !UPRIGHT.has(c.k) ? 0.05 + sick * 0.1 : 0;
}
// Los que ya muerden con su propio cuerpo (el jaguar, el oso polar y el dragón), los que se dibujan desde arriba en su lugar del agua, y lo largo del envión de cada uno.
const BODILY = new Set(['camazotz', 'jaguar', 'polar', 'dragon']), TOPS = new Set(['shark', 'whale', 'orca']);
const hung = c => (c.k === 'camazotz' ? (c.z ?? 0) > 0.3 ? 'air' : c.s === 'hang' ? 'hang' : 'hop' : c.k === 'sloth' && (c.z ?? 0) > 0.25 ? 'hang' : ['bat', 'swallow', 'owl', 'eagle', 'vulture', 'parrot', 'toucan', 'fairy', 'heron'].includes(c.k) ? (c.z ?? 0) > 0.5 ? 'air' : c.k === 'heron' ? 'flush' : 'hop' : null);   // colgado de la rama, volando, o ave parada
const bodyLen = c => (TOPS.has(c.k) ? 2.6 : c.k === 'caiman' ? 1.6 : (BULK[c.k]?.[0] ?? 12) < 11 ? 0.7 : 1);
function foeOfC(c, f) { const w = GRID?._w, id = c.spo?.who ?? c.ire?.foe; if (!w || typeof id !== 'number') return null; const F = preyOfC({ x: c.x, z: c.z, mad: { foe: id } }); if (!F) return null; const half = F.half * 32; return { d: F.d * f, half: F.half * f, tall: tallOf(w, id, half) * f / 32, kin: w.get(id, 'Critter')?.k === c.k, id }; }   // el otro, en puntos de su dibujo
function preyOfC(c) { const w = GRID?._w, id = c.mad?.foe ?? c.mad?.last; if (!w || id == null) return null; const o = w.get(id, 'Critter'), q = o ?? w.get(id, 'Position'); return q ? { d: Math.abs(q.x - c.x), half: halfX(w, o ?? id), up: (c.z ?? 0) - (o ? o.z ?? 0 : 0) } : null; }
// A cuántos puntos de su dibujo le queda el otro, y cuánto más abajo está (gestures.js). f: de casillas a puntos.
const gapOfC = (c, F, f) => (F ? Math.max(0, F.d - F.half - halfX(GRID._w, c) * 0.8) * f : null);
// Los que pelean vivos: a quién (lo que anotan ai/temper.js y world/arena.js en su gesto) y en qué momento del golpe van. Los de BODILY y los que ya pegan con su cuerpo quedan afuera.
const OWNWAY = new Set(['camazotz', 'kraken', 'jaguar', 'polar', 'dragon', 'caiman', 'anteater', 'octopus', 'axolotl', 'coral', 'chameleon', 'urchin', 'clam', 'whale', 'orca', 'shark', 'seal', 'leopard']);
// Los que tienen patas y cuello de verdad (bodies.js, cold-bodies.js) saben dónde está el otro y hacen el gesto con el cuerpo.
const LIMBED = new Set(['jaguar', 'polar', 'caiman', 'anteater', 'seal', 'leopard']);
// Los que nadan y se ven desde arriba: el golpe lo da la columna (swim-gestures.js).
const swimsNow = (grid, c) => !c.aloft && (TOPS.has(c.k) ? c.s !== 'beached' && c.s !== 'breach' && c.s !== 'spy' : c.k === 'caiman' ? crocWet(grid, c) : c.k === 'seal' || c.k === 'leopard' ? (F => !F.on && !F.hop)(footing(grid, c, c.rx, c.ry, (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0))) : false);
const blowOfC = (c, now) => { const u = now - (c.hitAt ?? -99), v = now - (c.wrath?.next ?? c.spo?.next ?? 1e12); return u >= -PRE && u < Math.min(9, Math.max(3, -v + u - PRE + 2)) ? u : v > -PRE && v < 3 ? Math.min(0, v) : null; };
function jabOf(c, now, f) {
  if (c.mad?.z || !c.spo && !c.wrath || OWNWAY.has(c.k)) return null;
  let u = now - (c.hitAt ?? -99); const v = now - (c.wrath?.next ?? 1e12); if (!(u >= -5 && u < 5) && v > -5 && v < 2) u = Math.min(0, v); if (u < -5 || u >= 5) return null;
  const w = GRID?._w, id = c.spo?.who ?? c.ire?.foe, F = w && typeof id === 'number' ? preyOfC({ x: c.x, z: c.z, mad: { foe: id } }) : null;
  return smallJab(c.k, u, bodyLen(c), F ? gapOfC(c, F, f) : null, F ? F.up * f : 0);
}
let GRID = null;
function drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, list, k, whole = false, born = false) {
  const far = cam.z < HD_Z * 0.8, t = TILE * cam.z, SB = t / 16 * BODY * (far ? FAR : 1), all = whole || list === shown;
  let S = SB;
  const now = (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0), lit = []; let dim = false;                                                         // los que arden: sus llamas de adelante van al final
  for (const c of list) {
    owns('critter', c); if (dim) { ctx.globalAlpha = 1; dim = false; }
    sear.k = sear.sink = 0; sear.mark = c.mut || c.scar || c.dose > 0 || c.vt?.ill?.k === 'peste' || c.tox || c.stain || c.zv || c.mad?.z || c.zbit ? markOf(c.k, c.mut, c.scar, illLook(c, c.vt?.ill), c.mad?.z ? 0 : woundOf(c, grid.tickNow ?? 0)) : null; sear.who = c; feverish(c, timeMs); if ((c.k === 'dragon' || c.k === 'camazotz') && c.mad?.z) sear.mark = null;   // (el dragón y Camazotz zombies tienen su propio dibujo)
    sear.wet = c.nb ? dampC(c, now) : c.egg ? eggDamp(c, now) : 0;
    if (c.nb && !born && arriving(c, now) && c.mom && !c.mom.gone && !c.aloft) continue;   // naciendo: la dibuja su madre, detrás de ella
    if (all && layer === 'air') { if (hosted.has(c)) continue; if (c._bough) c._bough = false; }   // ya se dibujó con su árbol (in-trees.js)
    if (layer === 'ground' && pace.hold && all && sortedCritter(grid, c)) continue;   // la dibuja drawEntities cuando le toca
    if (c.k === 'kraken' && c.aloft && !c.gone) { if (layer === 'air' && !c.aloft.in) drawKrakenAloft(ctx, c, grid, cam, vw, vh, timeMs, RIG, SB); continue; }
    if (krakenHere(c)) { if (layer === 'ground' && krakenUp(grid, c)) drawKrakenBust(ctx, c, grid, cam, timeMs, RIG, SB); continue; }
    if (c.k === 'pfish' && c.aloft && layer === 'air') {                  // un pez en la mano (o en un tornado): coletea
      c.rx = c.x; c.ry = c.y;
      drawFlop(ctx, c, cam.x + c.x * t, cam.y + (c.y - c.z) * t + c.z * 16 * SB, timeMs, { sp: lookOf(c), L: Math.round(Math.max(4, Math.round(3 + 8 * (FISH_LEN[c.sp ?? 0] ?? 0.7) * (c.sz ?? 1))) * 2.4), U: t / (SB / 2), p: SB / 2, night: dark > 0.45, pick: c === PICKED, fps: RIG.fps });
      continue;
    }
    if (c.k === 'ring' || c.gone || c.k === 'pfish' || c.k === 'tadpole' || c.k === 'krill' || ((c.k === 'urchin' || c.k === 'clam' || c.k === 'coral') && !c.aloft && seaAt(grid, c.x, c.y)) || octoUnder(grid, c) || axoUnder(grid, c) || (c.k === 'bat' && (c.s === 'roost' || c.s === 'hib')) || (!born && isAir(c) !== (layer === 'air'))) continue;   // los del agua, bajo el agua (drawSpawn)
    if (!born && layer !== 'air' && (layer === 'farm') !== onCrop(grid, c)) continue;   // en el huerto: se dibuja después del trigo (encima de las plantas)
    if (!inSight(cam, t, vw, vh, c.x, c.y, c.z ?? 0)) { c.rx = null; continue; }
    if (c.lab && c.lab[2]) {                                             // las que le están saliendo: primero ellas, y ella encima
      const kin = kidsOf(grid, c).filter(b => !b.gone && arriving(b, now)), keep = { ...sear };
      if (kin.length) { drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, kin, k, false, true); Object.assign(sear, keep); owns('critter', c); }
    }
    S = SB * (SIZE[c.k] ?? 1); sear.e = c.e ?? null; RIG.size = S * 32 / t; RIG.foe = null; RIG.blow = null; const hurt = RIG.hurt = far || c.dozing || !GRID?._w ? null : hurtOn(GRID._w, c, c.face, now); if (!far && LIMBED.has(c.k) && !c.mad?.z && (c.spo || c.wrath)) { RIG.foe = foeOfC(c, t / S); RIG.blow = blowOfC(c, now); }   // cada especie a su tamaño de verdad, al lado de las otras
    if (c.aloft) c.rx = null;                                             // en el aire va pegado a la mano, sin suavizar
    if ((c.k === 'crab' && (c.s === 'hole' || c.s === 'hib')) || (c.k === 'scorpion' && tucked(c))) { c.rx = null; continue; }
    if (c.k === 'mole' && inEarth(c)) { owns('critter', c, true); tunnelled(ctx, c, cam, t, S, timeMs, vw, vh); c.rx = null; continue; }   // bajo tierra: solo se ve levantarse el suelo
    if (c.k === 'duck' && c.s === 'under' && (c.ut ?? 0) - (c.t ?? 0) >= 8) {   // zambullido: bajo el agua se ve apenas su sombra, y las burbujas
      c.rx = null;
      const x = cam.x + c.x * t, y = cam.y + c.y * t;
      if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
      ctx.globalAlpha = 0.28; putRig(ctx, critterRig(c, c.x, c.y, 0, timeMs, RIG), x, y + 3 * S, S, c.face ?? 1); ctx.globalAlpha = 1;
      if (Math.floor(timeMs / 260 + c.ph * 7) % 3 === 0) {                // burbujitas que suben
        const P = Math.max(1, Math.round(S)), k = (timeMs / 90 + c.ph * 9) % 5;
        ctx.fillStyle = 'rgba(230,245,255,0.8)'; ctx.fillRect(Math.round(x + P), Math.round(y - (1 + k) * P), P, P);
        if (k > 2) ctx.fillRect(Math.round(x - 2 * P), Math.round(y - k * P), P, P);
      }
      continue;
    }
    if ((c.k === 'owl' && c.s === 'roost' && !atHome(c)) || (c.k === 'frog' && (c.s === 'under' || c.s === 'hib') && frogWet(grid, c))) {   // escondidos: se ven apenas
      c.rx = null;
      const x = cam.x + (c.x + (c.ox ?? 0)) * t, y = cam.y + (c.y + (c.oy ?? 0) - c.z - (c.oz ?? 0)) * t;
      if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
      if (c.k === 'owl') { ctx.globalAlpha = 0.8; putRig(ctx, critterRig(c, c.x, c.y, c.z, timeMs, RIG), x, y + 4 * S, S, c.face ?? 1); ctx.globalAlpha = 1; continue; }   // dormido entre las hojas, esponjado
      const hib = c.s === 'hib';
      ctx.globalAlpha = hib ? 0.22 : 0.38;                               // en el fondo del agua (o enterrada en el barro, más tapada)
      putRig(ctx, critterRig(c, c.x, c.y, 0, timeMs, RIG), x, y + S, S, c.face ?? 1, hib ? 2 : 0);
      ctx.globalAlpha = 1;
      if (!hib && Math.floor(timeMs / 700 + c.ph * 7) % 5 === 0) {       // burbujitas que suben
        const P = Math.max(1, Math.round(S)), k = (timeMs / 120 + c.ph * 9) % 6;
        ctx.fillStyle = 'rgba(230,245,255,0.75)'; ctx.fillRect(Math.round(x + 2 * P), Math.round(y - (4 + k) * P), P, P);
        if (k > 3) ctx.fillRect(Math.round(x - P), Math.round(y - (2 + k) * P), P, P);
      }
      continue;
    }
    if (c.rx == null) unglide(c);
    const q = glide(c, c.x, c.y, c.z ?? 0), e = c.rx == null ? 1 : k;       // parejo de un paso del mundo al otro, sin tironcitos y a cualquier velocidad
    c._ox = (c._ox ?? 0) + ((c.ox ?? 0) - (c._ox ?? 0)) * e; c._oy = (c._oy ?? 0) + ((c.oy ?? 0) - (c._oy ?? 0)) * e; c._oz = (c._oz ?? 0) + ((c.oz ?? 0) - (c._oz ?? 0)) * e;   // corrido si comparte lugar con otro: se acomoda de a poco
    const cx = c.x + c._ox, cy = c.y + c._oy;
    c.rx = q.rx + c._ox; c.ry = q.ry + c._oy; c.rz = q.rz + c._oz;
    const V = c.vt, moving = Math.abs(cx - c.rx) + Math.abs(cy - c.ry) > 0.002;
    const bob = !far && V?.injury && V.injury.sev > 0.12 && moving ? Math.max(0, Math.sin(timeMs / 110 + c.ph * 5)) * V.injury.sev * 1.6 * S : 0;   // renguea: cabecea al andar
    const v = c.lab && pushing(c) ? ((now - c.lab[4]) / 70) % 1 : 0, push = v > 0 && v < 0.55 ? Math.round(Math.sin(v / 0.55 * Math.PI) * 1.6) * Math.max(1, S) * 0.8 : 0;   // de parto: con cada dolor se encoge y baja un poco
    const hitU = c.swim || c.k === 'polar' ? (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0) - (c.spo?.hitAt ?? c.hitAt ?? -99) : 99, blow = hitU > -7 && hitU < 8 && !far && (c.swim || !footing(grid, c, c.rx, c.ry, grid.tickNow ?? 0).on) ? hitU : null;   // pegando mientras nada (wade.js)
    const zu = c.mad?.z && !far && !BODILY.has(c.k) ? biteOfC(c, now) : null, f = t / S, zF = zu != null ? preyOfC(c) : null, swims = !far && swimsNow(grid, c), zb = swims ? null : zu != null ? smallBite(c.k, zu, bodyLen(c), gapOfC(c, zF, f), zF ? zF.up * f : 0) : far ? null : jabOf(c, now, f) ?? (LIMBED.has(c.k) || swims || ROOTED.has(c.k) || inside(c) ? null : smallHurt(hurt, bodyLen(c) * (JOINTED.has(c.k) ? 0.4 : 1), hung(c)));   // el zombie se le tira encima, sacude y arranca (zombie-acts.js)
    setAct(swims ? swimAct(grid._w, c, now, zu) : null);
    let x = cam.x + c.rx * t + (blow != null && !zb ? Math.round(dart(blow) * 2.5) * S * (c.face ?? 1) : 0); let gy = cam.y + c.ry * t, y = gy - c.rz * t + bob + push;
    if (zb) { x += Math.round(zb.dx * S) * (c.face ?? 1); y += Math.round(zb.dy * S); if (zb.tilt && !c.swim) sear.droop = zb.tilt; }
    if (c.tox && (swims || ROUND.has(c.k)) && fitOf(c, now) != null) { x += Math.sin(timeMs / 37 + c.ph * 9) * 2 * S; y += Math.sin(timeMs / 61 + c.ph * 5) * 1.3 * S; }   // se sacude
    const line = gy, sunk = Math.max(0, critterSink(grid, c, S * 32 / t, timeMs) - (blow != null ? Math.round(lift(blow) * 3) : 0)); sear.sink = sunk * S; gy += sear.sink; y += sear.sink;   // caminando por el agua (wade.js)
    const held = far || c.e == null ? null : hanging(c.e, performance.now()); if (held) { const m = tallOf(grid._w, c.e, 6) * t / 64, a = held.a * held.k * (held.face === (c.face ?? 1) ? 1 : -1), F = c.face ?? 1; x += (held.x - F * Math.sin(a) * m - x) * held.k; y += (held.y + held.dy * t / 32 + Math.cos(a) * m - y) * held.k; sear.droop = a; sear.sink = 0; }   // en la boca de otro (embrace.js)
    const room = c.k === 'dragon' || c.k === 'camazotz' ? 3 * t : 40; if (x < -room || x > vw + room || y < -room || (gy > vh + room && y > vh + room)) continue;
    const face = c.face ?? 1, tl = sunk ? 0 : lean(c, grid, face);
    if ((c.s === 'bring' || c.twig || (c.s === 'haul' && c.haul?.e == null)) && !far && (c.k === 'owl' || c.k === 'eagle')) drawCatch(ctx, x, y + (c.k === 'owl' ? 4 : 5) * S, S, c.twig ? 'twig' : c.ate, face);   // la presa, entre las garras
    if (c.k === 'crab' && c.em) { const st = tinyStage(c, now); if (st) dim = true, ctx.globalAlpha = st[0] === 'in' ? 0 : st[0] === 'out' ? Math.min(1, 0.15 + st[1] * 1.3) : 1; }   // sale del agua
    if (c.egg && !born) {                                                // saliendo del huevo o de abajo de la tierra (hatch-art.js)
      const st = eggStage(c, now), whole = () => { const keep = { ...sear }, s2 = S; drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, [c], k, false, true); Object.assign(sear, keep); S = s2; RIG.size = S * 32 / t; };
      if (st && fromSoil(c)) {
        if (st[0] !== 'out') { const P = Math.max(1, Math.round(S)), j = Math.floor(timeMs / 160 + (c.ph ?? 0) * 9) % 3; ctx.fillStyle = 'rgba(70,48,28,0.45)'; ctx.fillRect(Math.round(x) + (j - 2) * P, Math.round(gy), 4 * P, P); continue; }
        const R = Math.round(40 * S), up = Math.round((1 - st[1]) * 9 * S); ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x) - R, Math.round(gy) - 2 * R, 2 * R, 2 * R + Math.round(S)); ctx.clip(); ctx.translate(0, up); whole(); ctx.restore();
        continue;
      }
      if (st) { drawHatch(ctx, c.k, st, x, y, S, timeMs, c.ph ?? 0, dy => { ctx.save(); if (dy) ctx.translate(0, Math.round(dy)); whole(); ctx.restore(); }); continue; }
    }
    burnStart(ctx, grid, c, x, y, S, timeMs, lit);                       // si se está quemando: las llamas de atrás y lo chamuscado
    if (zb && TOPS.has(c.k)) { ctx.save(); ctx.translate(Math.round(zb.dx * S * (c.hx ?? c.face ?? 1)), Math.round(zb.dx * S * (c.hy ?? 0))); x = cam.x + c.rx * t; }
    if (c.k === 'whale' || (c.k === 'stranded' && c.what === 'whale')) drawWhale(ctx, c, x, !c.aloft && (c.s === 'beached' || c.k === 'stranded') ? gy : y, SB * 1.3, timeMs, c === PICKED, dark);
    else if (c.k === 'orca') drawOrca(ctx, c, x, c.s === 'breach' ? gy : c.s === 'beached' ? gy : c.aloft ? y : gy, S, t, timeMs, RIG, c === PICKED);
    else if (c.k === 'duck') drawDuck(ctx, c, x, gy, y, S, t, timeMs);
    else if (c.k === 'frog') drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs);
    else if (c.k === 'owl') drawOwl(ctx, c, x, gy, y, S, timeMs, dark);
    else if (c.k === 'eagle' || c.k === 'vulture') {
      const eagle = c.k === 'eagle', r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);
      const perched = eagle ? c.s === 'nest' || c.s === 'eat' : !(c.s === 'soar' || c.s === 'climb' || c.s === 'grab' || c.s === 'haul' || ((c.s === 'home' || c.s === 'down') && c.rz > 0.5));
      if (!perched) shadow(ctx, x, gy, (eagle ? 7 : 8) * S, (eagle ? 1.8 : 2) * S, eagle ? 0.12 : 0.1);   // la sombra pasa por el suelo
      else if (eagle ? c.s === 'eat' : c.rz < 0.2) shadow(ctx, x, gy, (eagle ? 3 : 5) * S, (eagle ? 1 : 1.4) * S, 0.2);
      putRig(ctx, r, x, y, S, face);
    } else if (c.k === 'parrot' || c.k === 'toucan') {
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), up = c.s === 'fly' || c.s === 'flee' || c.s === 'home' || c.s === 'bring';
      if (c.s !== 'nest' && !c.sit) shadow(ctx, x, gy, (up ? 6 : 3.5) * S, (up ? 1.6 : 1.1) * S, up || c.rz > 0.3 ? 0.1 : 0.2);
      putRig(ctx, r, x, y, S, face);
    } else if (c.k === 'sloth') {
      if (c.young && c.mom && !c.mom.gone && !born) continue;             // la cría va dibujada en la panza de la madre
      if ((c._kidAt ?? -1) !== (grid.tickNow ?? 0) >> 5) { c._kidAt = (grid.tickNow ?? 0) >> 5; c._kid = c.sex === 'F' ? grid.critters.find(b => b.k === 'sloth' && b.mom === c && !b.gone && !arriving(b, now)) ?? null : null; }
      const low = c.z < 0.25 && !c.climb; if (!c.swim) shadow(ctx, x, gy, (low ? 9 : 6) * S, (low ? 1.8 : 1.2) * S, low ? 0.22 : 0.1);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y + (c.swim ? 4 * S : 0), S, face, c.swim ? 7 : 0, low && !c.swim ? tl : 0);   // nadando: medio cuerpo bajo el agua
    } else if (c.k === 'heron') {
      drawHeron(ctx, grid, c, x, gy, y, c.young ? S * 0.75 : S, face, k, timeMs);
    } else if (c.k === 'swallow') {
      if (c.s === 'roost' && c.young && c.inNest) { putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, face); continue; }   // el pichón pide comida
      if (c.s !== 'roost') shadow(ctx, x, gy, 4 * S, 1.2 * S, 0.14);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, face);
    } else if (c.k === 'shark') { if (c.aloft || (c.s === 'beached' && !c.fresh)) drawStranded(ctx, c, x, gy, S, timeMs, gy - y); else drawShark(ctx, c, cam, t, S, timeMs); }   // varado: el mismo tiburón, fuera del agua
    else if (c.k === 'stranded') drawStranded(ctx, c, x, gy, S, timeMs);
    else if (c.k === 'anteater') {
      if (c.young && c.mom && !c.mom.gone && !born) continue;             // la cría la dibuja la madre, sobre su lomo
      const s2 = c.young ? S * KID.anteater : S;
      shadow(ctx, x, gy, 8 * s2, 1.8 * s2, 0.22);
      RIG.slope = Math.tan(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.slope = 0;
      putRig(ctx, r, x, y, s2, face);                                     // pisa la cuesta con las patas (body.js)
      if (!c.young) rider(ctx, grid, c, x, y, s2, s2, face, 0, timeMs, RIG);
    } else if (c.k === 'scorpion') {
      const s2 = S * grown(c); c._now = grid.tickNow ?? 0; RIG.size = s2 * 32 / t;
      shadow(ctx, x, gy, 8 * s2, 1.6 * s2, 0.2);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, night: pace.dark > 0.4 }), x, y, s2, face, 0, tl);
    } else if (c.k === 'chameleon') {
      const s2 = S * (0.4 + 0.6 * (c.sz ?? 1)); c._now = grid.tickNow ?? 0; c._stiff = c.frozen > c._now; RIG.size = s2 * 32 / t;
      if (c.rz < 0.2) shadow(ctx, x, gy, 9 * s2, 1.8 * s2, 0.2);
      if (c.s === 'tongue') drawTongue(ctx, c, x, y, s2, face, cam.x + c.lx * t, cam.y + c.ly * t);
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); putRig(ctx, r, x, y, s2, face, 0, r.tilt || (c.rz < 0.1 ? tl : 0));   // trepando: parado contra el tronco
    } else if (c.k === 'lizard') {
      const s2 = S * (0.4 + 0.6 * (c.sz ?? 1)), hid = c.s === 'den'; c._now = grid.tickNow ?? 0; c._stiff = c.frozen > c._now; c._night = pace.dark > 0.4; c._bark = c.home != null && !!grid.tree[c.home]; RIG.size = s2 * 32 / t;
      if (!hid) shadow(ctx, x, c.rz > 0.1 ? y : gy, 9 * s2, 1.5 * s2, c.rz > 0.1 ? 0.12 : 0.2);   // trepada, la sombra va pegada a la piedra
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); putRig(ctx, r, x, y, s2, face, 0, r.tilt || (c.rz < 0.1 && !hid ? tl : 0));
    } else if (c.k === 'fairy') {
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), s2 = S * 0.8 * (c.sz ?? 1); shadow(ctx, x, gy, (c.rz > 0.3 ? 4 : 5) * s2, 1.4 * s2, c.rz > 0.3 ? 0.1 : 0.2);
      const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * fairySeen(c, grid.tickNow ?? 0, timeMs); putRig(ctx, r, x, y, s2, face, 0, r.tilt); ctx.globalAlpha = a0;   // la que se hizo invisible se ve apenas: la gente, ni eso
    } else if (c.k === 'squirrel') {
      const s2 = S * (0.42 + 0.58 * (c.sz ?? 1)), now = grid.tickNow ?? 0, born = arriving(c, now); c._now = now; RIG.size = s2 * 32 / t;
      c.peek = (c.s === 'drey' || c.s === 'pup') && !c.aloft && !c.dead && !born; if (c.peek && !peeking(c, now)) continue;   // adentro del nido no se la ve: cada tanto asoma la cabeza
      if (c.z < 0.25) shadow(ctx, x, gy, 8 * s2, 2 * s2, 0.22);
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); putRig(ctx, r, x, y, s2, c.peek ? 1 : face, 0, r.tilt || (c.z < 0.25 ? tl : 0));
    } else if (c.k === 'hedgehog') {
      const s2 = S * (0.42 + 0.58 * (c.sz ?? 1)); c._now = grid.tickNow ?? 0; RIG.size = s2 * 32 / t;
      shadow(ctx, x, gy, 10 * s2, 2.4 * s2, 0.24);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, s2, face, 0, tl);
    } else if (c.k === 'mole') {
      const s2 = S * (0.5 + 0.5 * (c.sz ?? 1)), out = c.s === 'up' || c.s === 'eat'; c._now = grid.tickNow ?? 0; RIG.size = s2 * 32 / t;
      if (!out && !c.stroke) shadow(ctx, x, gy, 11 * s2, 2 * s2, 0.2);
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);
      if (c.stroke) { const cut = r.img.height - r.ay - 1 + SOAK, y1 = y + SOAK * s2; moleWater(ctx, x, y, s2, face, timeMs, false); putSunk(ctx, r, x, y1, s2, face, cut); putRig(ctx, r, x, y1, s2, face, cut); moleWater(ctx, x, y, s2, face, timeMs, true); } else putRig(ctx, r, x, y, s2, face, 0, out ? 0 : tl);
    } else if (c.k === 'crab') {
      const s2 = S * (c.young ? KID.crab : 1);
      const soak = !c.aloft && c.rz < 0.1 && (c.s === 'dip' || c.swim) && seaAt(grid, c.rx, c.ry);
      if (!soak) shadow(ctx, x, gy, 7 * s2, 1.6 * s2, 0.2);
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);
      if (soak) {                                                          // en el agua bajita: asoman los ojos y el lomo, y las patas se ven por debajo
        const y1 = y + 3 * s2, cut = r.img.height - r.ay + 2, P = Math.max(1, Math.round(S)); putSunk(ctx, r, x, y1, s2, 1, cut); putRig(ctx, r, x, y1, s2, 1, cut);
        ctx.fillStyle = 'rgba(232,246,255,0.6)'; for (let i = -3; i <= 3; i++) if (Math.sin(timeMs / 420 + i * 1.7 + (c.ph ?? 0)) > -0.2) ctx.fillRect(Math.round(x + i * 2.6 * s2 - P), Math.round(y + (0.4 + (3 - Math.abs(i)) * 0.35) * s2), 2 * P, P);
      } else putRig(ctx, r, x, y, s2, 1, 0, tl);    // de frente: no se da vuelta
    } else if (c.k === 'turtle') drawTurtle(ctx, c, grid, cam, t, x, gy, y, S, timeMs);
    else if (c.k === 'tortoise') {
      const s2 = S * (0.34 + 0.66 * (c.sz ?? 1)) * ((c.sz ?? 1) < 0.45 ? 1.15 : 1);
      if (c.s !== 'hib') shadow(ctx, x, gy, 9 * s2, 1.8 * s2, c.rz > 0.3 ? 0.1 : 0.22);
      RIG.slope = c.rz > 0.05 ? 0 : shellSlope(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.slope = 0;
      putRig(ctx, r, x, y, s2, face);
    }
    else if (c.k === 'axolotl') drawAxolotl(ctx, c, grid, x, gy, y, S, timeMs, RIG);
    else if (c.k === 'octopus') drawOctopus(ctx, c, grid, x, gy, y, S, timeMs, RIG);
    else if (c.k === 'seaotter') drawSeaOtter(ctx, c, grid, x, gy, y, S, t, timeMs, RIG, c === PICKED);
    else if (c.k === 'urchin' || c.k === 'clam' || c.k === 'coral') { const s2 = S * (0.55 + 0.45 * (c.sz ?? 1)); shadow(ctx, x, gy, 4 * s2, 1.2 * s2, 0.2); putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, s2, face); }
    else if (c.k === 'camazotz') { const z = c.rz, k = (z > 0.12 ? 34 : c.s === 'hang' ? 14 : 24) * Math.max(0.5, 1 - z * 0.1); RIG.tick = grid.tickNow ?? 0; shadow(ctx, x, gy, k * (c.kr ? stature(c.kr, RIG.tick) : 1) * S, 5 * S, z > 0.12 ? 0.16 : 0.24); putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S); }   // siempre de frente (camazotz-body.js)
    else if (c.k === 'dragon') drawDragon(ctx, c, grid, cam, t, x, gy, y, S, face, timeMs, now, tl);
    else if (c.k === 'seal' || c.k === 'leopard' || c.k === 'penguin' || c.k === 'polar') drawCold(ctx, c, grid, x, gy, y, S, t, timeMs, tl);
    else if (c.k === 'caiman') drawCaiman(ctx, c, grid, x, gy, y, S, t, timeMs, tl);
    else if (c.k === 'monkey') {
      if (c.young && c.mom) { if (born || !c.mom.carry || c.mom.gone || c.coil > (grid.tickNow ?? 0)) { c.look = c.mom.look; putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, face); } continue; }   // la cría la dibuja la madre, sobre su lomo
      const s2 = c.young ? S * KID.monkey : S;
      if (c.z < 0.25) shadow(ctx, x, gy, 4 * s2, 1.2 * s2, 0.2); else shadow(ctx, x, gy, 3 * s2, s2, 0.08);
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), tt = r.tilt ?? (c.z < 0.25 ? tl : 0);
      putRig(ctx, r, x, y, s2, face, 0, tt);   // trepando: parado contra el tronco
      rider(ctx, grid, c, x, y, s2, s2 * 0.85, face, tt, timeMs, RIG);
    } else if (c.k === 'jaguar') {
      if (c.z < 0.25) shadow(ctx, x, gy, (c.young ? 7 : 12) * S, 1.8 * S, 0.22); else shadow(ctx, x, gy, 6 * S, S, 0.08);
      RIG.slope = Math.tan(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.slope = 0;   // el cuerpo pisa la cuesta (body.js)
      putRig(ctx, r, x, y, S, face, 0, r.tilt ?? 0);
    } else if (c.k === 'bat') {
      shadow(ctx, x, gy, 3 * S, S, 0.12);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S);     // de frente
      if (c.young) continue;
      if ((c._pupAt ?? -1) !== (grid.tickNow ?? 0) >> 6) { c._pupAt = (grid.tickNow ?? 0) >> 6; c._pup = grid.critters.some(b => b.k === 'bat' && b.young && b.mom === c && !b.gone); }
      if (c._pup) {                                                       // la madre sale con la cría prendida de la panza
        const u = Math.max(1, Math.round(S * 0.8)), px0 = Math.round(x - u * 1.5), py0 = Math.round(y + S * 1.5);
        ctx.fillStyle = '#3a2c26'; ctx.fillRect(px0 - u, py0, 5 * u, 3 * u);
        ctx.fillStyle = '#5a463c'; ctx.fillRect(px0, py0, 3 * u, 2 * u);
        ctx.fillStyle = '#6a5048'; ctx.fillRect(px0 + u, py0 + 2 * u, u, u);            // la carita, mirando para abajo
        ctx.fillStyle = '#c8908a'; ctx.fillRect(px0, py0 - u, u, u); ctx.fillRect(px0 + 2 * u, py0 - u, u, u);   // las orejitas rosadas
      }
    } else if (c.k === 'fish') {                                           // la cabeza apunta hacia donde va (sube, se da vuelta arriba y cae)
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y + 3 * S, S, c.dir ?? 1, 0, Math.round((c.p - 0.5) * 1.4 * 10) / 10);
    }
    if (zb && TOPS.has(c.k)) ctx.restore();
    if (sunk) ripples(ctx, x, line, (BULK[c.k]?.[0] ?? 10) * 0.5 * S * (c.young ? 0.6 : 0.4 + 0.6 * (c.sz ?? 1)), Math.max(1, S), timeMs, (c.ph ?? 0) * 7, moving);
    if (blow != null) strikeWash(ctx, x + face * (BULK[c.k]?.[0] ?? 10) * 0.75 * S, line, face, Math.max(1, S), blow, ((c.ph ?? 0) * 31 + Math.floor(c.hitAt ?? 0)) % 97, c.k === 'polar' ? 1.3 : c.k === 'jaguar' ? 1 : 0.7);
  }
  owns(null); if (dim) ctx.globalAlpha = 1;
  sear.k = 0; sear.mark = null; sear.who = null; sear.wet = 0; sear.droop = sear.shake = sear.sink = 0; sear.fit = sear.e = null;
  for (const [x, y, w, h, u, seed] of lit) flamesFront(ctx, x, y, w, h, u, timeMs, seed);
  setAct(null);
}
// El dragón: la sombra se achica y se aclara cuanto más alto vuela. La llamarada va encima, de la boca hasta donde apunta (dragon-fire.js).
function drawDragon(ctx, c, grid, cam, t, x, gy, y, S, face, timeMs, now, tl) {
  const z = c.rz, fly = z > 0.12, k = fly ? Math.max(0.55, 1 - z * 0.1) : 1; shadow(ctx, x, gy, (fly ? 30 : 34) * k * S, (fly ? 6 : 5) * k * S, fly ? 0.16 : 0.24);
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); putRig(ctx, r, x, y, S, face, 0, fly ? 0 : tl * 0.5);
  const u = (now - (c.flameAt ?? -99)) / 60;
  if (u >= 0 && u < 1 && c.aim) { const q = S / (r.k ?? 1), mx = x + (r.mouth[0] - r.ax) * q * face, my = y + (r.mouth[1] - r.ay) * q; drawFlame(ctx, mx, my, cam.x + c.aim.x * t, cam.y + (c.aim.y - 0.2) * t, S, u, timeMs, Math.floor((c.ph ?? 0) * 97)); }
}
const grown = c => 0.5 + 0.5 * (c.sz ?? 1);                              // el escorpión joven, más chico; crece de a poco
// Ancho y alto del cuerpo, en puntos, para que las llamas le queden a medida.
const BULK = { camazotz: [60, 60], dragon: [70, 40], kraken: [60, 60], axolotl: [17, 6], octopus: [18, 10], seaotter: [30, 9], urchin: [8, 7], coral: [22, 18], clam: [8, 5], orca: [50, 14], seal: [32, 10], leopard: [44, 12], penguin: [11, 21], polar: [36, 19], parrot: [8, 14], toucan: [10, 11], sloth: [18, 12], jaguar: [25, 13], caiman: [30, 8], anteater: [22, 12], monkey: [10, 13], turtle: [16, 7], tortoise: [15, 9], heron: [9, 17], eagle: [11, 12], vulture: [12, 13], duck: [10, 9], owl: [8, 11], scorpion: [12, 7], chameleon: [14, 12], lizard: [13, 3], fairy: [10, 17], squirrel: [12, 14], hedgehog: [12, 12], mole: [14, 8], crab: [10, 6], frog: [7, 5], bat: [8, 6], swallow: [6, 5], shark: [26, 9], whale: [40, 14] };
function burnStart(ctx, grid, c, x, y, S, timeMs, lit) {
  const now = grid.tickNow ?? 0, k = searNow(c, now);
  if (!(k > 0)) return;
  sear.k = k; sear.seed = c.ph ?? 0;
  if (!(c.aflame > now)) return;
  const z = c.young ? 0.55 : c.sz ?? 1, [w0, h0] = BULK[c.k] ?? [9, 8], w = w0 * z, h = h0 * z, seed = Math.floor((c.ph ?? 0) * 997) % 97;
  flamesBehind(ctx, x, y, w, h, S, timeMs, seed);
  lit.push([x, y, w, h, S, seed]);
  burnSmoke(c, c.x, c.y - (c.z ?? 0), w / 16, timeMs);
}
function drawAfter(ctx, grid, cam, vw, vh, timeMs, layer, list, far, SB) {
  if (layer === 'air') drawKrakenArms(ctx, grid, cam, vw, vh, timeMs, RIG, SB);   // los brazos que salen del agua, por encima de barcos y casas
  if (layer === 'air' && !far) drawBirdNests(ctx, grid, cam, vw, vh, true, nestMid, hosted);   // el borde de adelante tapa a los pichones: quedan adentro
}
// El medio del nido: entre los lugares de los dos, a la altura de las patas.
export const nestMid = (grid, kind, home) => {
  if (kind === 'squirrel') { const [x, y, z] = dreySpot(grid, home); return [x, y - z]; }
  const [a, b] = [false, true].map(alt => (kind === 'vulture' ? cliffPerch : perchOf)(grid, home, alt));
  return [(a[0] + b[0]) / 2, a[1] - a[2] - 1 / 32];
};
// Peces bajo el agua: sombras que nadan en círculos lentos (en los lagos, según cuántos peces queden; en el mar, cardúmenes
// de tres o cuatro en las aguas bajas). De vez en cuando uno se ladea y brilla con el sol.
// Los peces que nadan bajo el agua de una casilla en este momento (siempre los mismos: salen de la casilla y la hora).
function schoolAt(grid, tx, ty, timeMs) {
  const W = grid.w, i = ty * W + tx, bio = grid.map.bio;
  if (!grid.lakeWet[i]) return [];
  const L = grid.lakes[grid.lakeId[i]];
  if (!L) return [];
  const h = hash(tx, ty, 61);
  let n = 0;
  const sf = grid.critterState?.seaFish ?? 0.85;                          // en el mar: tantos cardúmenes como peces queden
  n = 0;                                                                 // en los lagos y en el mar, cada pez es uno de verdad (drawSpawn)
  const out = [];
  for (let k = 0; k < n; k++) {
    const h2 = hash(tx + k * 7, ty, 63), dir = h2 < 0.5 ? 1 : -1, sp = (0.00022 + h2 * 0.00018) * dir;
    const ang = timeMs * sp + h * 60 - k * 0.5, rx = 0.55 + k * 0.08, ry = 0.3 + k * 0.05;
    const fx = tx + 0.5 + Math.cos(ang) * rx, fy = ty + 0.5 + Math.sin(ang) * ry;
    if (!grid.lakeWet[Math.floor(fy) * W + Math.floor(fx)]) continue;  // se metió bajo la orilla: no se ve
    out.push({ x: fx, y: fy, hx: -Math.sin(ang) * rx * dir, h, k, L, sea: !!L.sea, tx, ty, n });
  }
  return out;
}
// El pez que nada más cerca de donde se tocó (para abrir su ficha).
export function swimFishNear(grid, wx, wy, r, timeMs) {
  if (!grid.lakes || !grid.lakeWet) return null;
  let best = null, bd = r;
  for (let ty = Math.floor(wy - r - 1); ty <= Math.ceil(wy + r + 1); ty++) for (let tx = Math.floor(wx - r - 1); tx <= Math.ceil(wx + r + 1); tx++) {
    if (tx < 0 || ty < 0 || tx >= grid.w || ty >= grid.h) continue;
    for (const f of schoolAt(grid, tx, ty, timeMs)) { const d = Math.hypot(f.x - wx, f.y - wy); if (d < bd) { bd = d; best = f; } }
  }
  return best && { ...best, d: bd };
}

// Largo de cada especie de pez (los colores, en from-above.js y fish.js).
const PUFF = new WeakMap();                                                // cuánto lleva inflado el globo, o enterrado el lenguado
const FISH_LEN = FISH_SP.map(s => s.len);
function drawSchools(ctx, grid, cam, t, vw, vh, timeMs, dark, pick = null) {
  if (!grid.lakes || !grid.lakeWet) return;
  const W = grid.w, u = t / 16;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / t) + 1);
  const y0 = Math.max(0, Math.floor(-cam.y / t) - 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  if ((x1 - x0) * (y1 - y0) > 9000) return;
  const a = 0.34 * (1 - (dark ?? 0) * 0.7);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!grid.lakeWet[ty * W + tx]) continue;
    for (const { x: fx, y: fy, hx, h, k, L } of schoolAt(grid, tx, ty, timeMs)) {
      const P = Math.max(1, t / 32), f = hx >= 0 ? 1 : -1, sx = Math.round((cam.x + fx * t) / P) * P, sy = Math.round((cam.y + fy * t) / P) * P;
      const big = L.sea ? 0 : 1, wagP = Math.sin(timeMs / 140 + h * 30 + k) > 0 ? 1 : 0;
      const body = L.sea ? `rgba(160,205,215,${a * 1.6})` : `rgba(150,185,150,${a * 1.6})`, back = `rgba(20,45,60,${a * 1.5})`;
      if (pick && pick.tx === tx && pick.ty === ty && pick.k === k) {     // el pez elegido: el borde amarillo alrededor
        ctx.fillStyle = PICK;
        const ring = (dx, dy, w) => ctx.fillRect(f > 0 ? sx + dx * P : sx - (dx + w) * P, sy + dy * P, w * P, P);
        ring(-3, -1, 5 + big); ring(-4, 0, 7 + big); ring(-6, 1, 9 + big); ring(-6, 2, 9 + big); ring(-6, 3, 7 + big);
      }
      const px = (dx, dy, w, col) => { ctx.fillStyle = col; ctx.fillRect(f > 0 ? sx + dx * P : sx - (dx + w) * P, sy + dy * P, w * P, P); };
      px(-3, 2, 6 + big, `rgba(6,20,34,${a})`);                           // sombra en el fondo
      px(-2, 0, 5 + big, back); px(-3, 1, 6 + big, body); px(-2, 2, 4 + big, body);   // lomo oscuro y cuerpo
      px(-5, wagP, 2, body); px(-5, 2 - wagP, 1, body);                    // la cola se mueve
      if (Math.sin(timeMs / 900 + h * 50 + k * 2) > 0.96 && (dark ?? 0) < 0.3) px(-1, 1, 2, 'rgba(230,245,255,0.6)');   // destello
    }
  }
}

function drawDuck(ctx, c, x, gy, y, S, t, timeMs) {
  const young = c.young, face = c.face ?? 1, r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);
  if (!r.water && !c.land) { shadow(ctx, x, gy, 5 * S, 1.5 * S, Math.max(0.06, 0.2 - c.rz * 0.04)); putRig(ctx, r, x, y, S, face); return; }   // volando
  if (!r.water) { shadow(ctx, x, gy, (young ? 3 : 6) * S, 1.6 * S); putRig(ctx, r, x, gy, S, face, 0, c._tilt && c.land ? Math.round(c._tilt * 50) / 50 : 0); return; }   // en tierra
  const moving = Math.hypot(c.x + (c.ox ?? 0) - c.rx, c.y + (c.oy ?? 0) - c.ry) > 0.004 || c.s === 'swim';
  if (moving) {                                                       // estela en V detrás
    const hx = -(c.hx ?? face), hy = -(c.hy ?? 0), len = (young ? 0.4 : 0.7) * t;
    ctx.fillStyle = 'rgba(225,242,255,0.5)';
    pxLine(ctx, x + hx * 3 * S, gy, x + hx * len - hy * len * 0.4, gy + hx * len * 0.25 + hy * len * 0.3);
    pxLine(ctx, x + hx * 3 * S, gy, x + hx * len + hy * len * 0.4, gy - hx * len * 0.25 + hy * len * 0.3);
  }
  putRig(ctx, r, x, gy, S, face, r.img.height - (r.ay + 1));           // la panza bajo el agua
  ctx.fillStyle = 'rgba(225,242,255,0.6)';                            // línea de agua alrededor
  const half = (young ? 5.5 : 9) * S, wob = Math.round(Math.sin(timeMs / 300 + c.ph) * 0.6) * S;
  ctx.fillRect(Math.round(x - half - wob), Math.round(gy), Math.ceil(half * 2 + 2 * wob), Math.max(1, Math.round(S)));
}

// La garza vadea: cuanto más adentro del lago, más se le hunden las patas. Hasta el agua se la ve entera; de ahí para abajo,
// las patas apagadas, y en cada una el agua hace un anillito. El cuerpo baja lo mismo que se hunde: pisa el fondo, no la superficie.
const SHANK = 8;                                                           // lo más que se le hunden (de los 10 puntos que mide la pata)
function drawHeron(ctx, grid, c, x, gy, y, S, face, k, timeMs) {
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), up = (c.z ?? 0) > 0.3, d = r.feet && c.rz < 0.1 && !c.aloft ? Math.max(depthAt(c.rx, c.ry), brookDepth(grid, c.rx, c.ry)) : 0;
  const want = d > 0 ? Math.min(SHANK, 1.5 + d * 8.5) : 0;
  c._sunk = c._sunk == null || !r.feet ? want : c._sunk + (want - c._sunk) * k;   // entra y sale de a poco
  const sunk = Math.round(c._sunk);
  if (!sunk) { shadow(ctx, x, gy, (up ? 5 : 4) * S, 1.2 * S, up ? 0.1 : 0.2); putRig(ctx, r, x, y, S, face); return; }
  const by = y + sunk * S, P = Math.max(1, Math.round(S)), ly = Math.round(gy + S);
  putSunk(ctx, r, x, by, S, face, sunk + 1);
  putRig(ctx, r, x, by, S, face, sunk + 1);
  const walk = c.s === 'walk' || c.s === 'strike' || c.s === 'stir';
  r.feet.forEach((f, i) => {
    const fx = Math.round(x + (face < 0 ? -f - 1 : f) * S), w = (walk ? 2 : 1) + (Math.sin(timeMs / (walk ? 160 : 420) + (c.ph ?? 0) + i * 2) > 0.2 ? 1 : 0);
    ctx.fillStyle = 'rgba(225,242,255,0.5)';
    ctx.fillRect(fx - (w + 1) * P, ly, w * P, P); ctx.fillRect(fx + 2 * P, ly, w * P, P);
    ctx.fillStyle = 'rgba(225,242,255,0.28)'; ctx.fillRect(fx - P, ly + P, 3 * P, P);
  });
}

function drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs) {
  const air = (c.s === 'hop' || c.s === 'dive') && c.rz > 0.03, pad = padBy(c.pad);
  if (pad) { x += (pad.sx ?? 0) * t; gy += (pad.sy ?? 0) * t; y += (pad.sy ?? 0) * t; }   // la hoja se mece, y ella con la hoja
  const i = Math.floor(c.ry ?? c.y) * grid.w + Math.floor(c.rx ?? c.x), wet = !air && !pad && c.s !== 'hop' && ((grid.lakeId?.[i] ?? -1) >= 0 && !!grid.lakeWet?.[i] || !!grid.rills?.length && brookDepth(grid, c.rx ?? c.x, c.ry ?? c.y) > 0.15);
  if (wet) {                                                           // en el agua: nada con el cuerpo hundido, asoman los ojos y el lomo
    const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), cut = Math.ceil(r.img.height * 0.55);
    const yy = gy - (r.img.height - cut) * S + (r.ay + 1) * S;            // la línea del agua corta el cuerpo por la mitad
    ctx.globalAlpha = 0.4; putRig(ctx, r, x, yy, S, c.face ?? 1); ctx.globalAlpha = 1;   // las patas, apagadas bajo el agua
    putRig(ctx, r, x, yy, S, c.face ?? 1, cut);
    ctx.fillStyle = 'rgba(225,242,255,0.55)';
    const half = 4 * S, wob = Math.round(Math.sin(timeMs / 300 + (c.ph ?? 0)) * 0.6) * S;
    ctx.fillRect(Math.round(x - half - wob), Math.round(gy), Math.ceil(half * 2 + 2 * wob), Math.max(1, Math.round(S)));
    return;
  }
  shadow(ctx, x, gy, (air ? 3 : 3.5) * S, (air ? 1 : 1.1) * S, air ? 0.15 : 0.18);
  putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, c.face ?? 1, 0, air ? 0 : Math.round((c._tilt ?? 0) * 50) / 50);   // el buche al croar también es parte del dibujo
  if (c.lick && (grid.tickNow ?? 0) <= c.lick.until) {                 // ¡lengüetazo!
    ctx.fillStyle = '#e0607a'; pxLine(ctx, x + (c.face ?? 1) * 6 * S, y - 5 * S, cam.x + c.lick.x * t, cam.y + c.lick.y * t);
  }
}

// Tiburón o pez fuera del agua: vivo, coletea y salta; muerto, queda quieto panza arriba. En agua dulce, medio hundido.
function drawStranded(ctx, c, x, gy, S, timeMs, up = 0) {               // up: a qué altura está (en la mano)
  // el mismo cuerpo que nadaba (el mismo individuo): el tiburón de rig-water.js, el pez de fish.js
  const shark = c.what === 'shark' || c.k === 'shark', young = shark && c.young ? 0.5 : 1;
  const img = shark ? critterRig(c.k === 'shark' ? c : (c._sk ??= { k: 'shark', s: 'swim', x: 5, y: 5, face: 1 }), 5, 5, 0, timeMs, { ...RIG, pick: c === PICKED ? (c.k === 'shark' ? c : c._sk) : null }).img : fishFrame(c.sp ?? 0, 12, 2.9, { pick: c === PICKED, dead: c.dead });
  S *= young;
  const w = img.width * S, h = img.height * S;
  if (!c.fresh || up) shadow(ctx, x, gy, w * 0.42, 1.6 * S, 0.22);
  const k = Math.floor(timeMs / (shark ? 260 : 180) + c.ph * 3) % 4, hop = !c.dead && k === 1 ? (shark ? 2 : 3) * S : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(gy - up - h / 2 + (shark || c.dead ? 6 : 5) * S - hop));
  if (c.dead) { ctx.scale(1, -1); ctx.globalAlpha = 0.85; }
  else ctx.rotate((k === 0 ? -1 : k === 2 ? 1 : 0) * (shark ? 0.12 : 0.3));
  if (c.fresh && !up) ctx.globalAlpha *= 0.75;
  if ((c.face ?? 1) < 0) ctx.scale(-1, 1);
  ctx.drawImage(sear.mark ? marked(img, sear.mark, c, c.ph ?? 0) : img, -Math.round(w / 2), -Math.round(h / 2), Math.ceil(w), Math.ceil(h));
  ctx.restore();
}
// Tiburón: desde arriba, bajo el agua (from-above.js). Va entero hundido, sin espuma ni salpicaduras alrededor: esos
// puntitos blancos parecían píxeles sueltos (v295).
const FIN = [[-6, 11], [-5, 10], [-5, 9], [-4, 7], [-4, 6], [-4, 5], [-4, 4], [-5, 4], [-5, 3], [-5, 2]];   // la aleta de lomo, de abajo para arriba: desde y ancho (la punta, echada para atrás)
function drawShark(ctx, c, cam, t, S, timeMs) {
  const p = S * (c.young ? 0.5 : 1), r = sharkAbove(c, c.rx, c.ry, timeMs, { U: t / p, pick: c === PICKED, fps: RIG.fps });
  const x = cam.x + c.rx * t, y = cam.y + c.ry * t, w = Math.ceil(r.img.width * p);
  ctx.globalAlpha = c === PICKED ? 1 : c.s === 'hunt' || c.s === 'boat' ? 0.98 : 0.86;     // cazando sube: se lo ve un poco más
  ctx.drawImage(r.img, Math.round(x - r.ax * p), Math.round(y - r.ay * p), w, w);
  ctx.globalAlpha = 1;
  if (c.s === 'boat' && c.bt?.ph !== 'come') {                           // alrededor de un bote nada a flor de agua: asoma la aleta, con su estela
    const f = c.hx < 0 ? -1 : 1, q = Math.max(1, Math.round(p)), X = Math.round(x), Y = Math.round(y - 2 * q);
    ctx.fillStyle = 'rgba(240,248,255,0.92)'; for (let k = 0; k < 5; k++) ctx.fillRect(X - f * (7 + k * 4) * q, Y + ((k + Math.floor(timeMs / 160)) % 3 - 1) * q, 3 * q, q);
    ctx.fillRect(X - 7 * q, Y + q, 14 * q, q);
    for (let k = 0; k < FIN.length; k++) { const [a, l] = FIN[k], put = (o, n, col) => { ctx.fillStyle = col; ctx.fillRect(X + (f > 0 ? o : -o - n) * q, Y - k * q, n * q, q); }; put(a, l, '#1f2b38'); if (l > 2) { put(a + 1, l - 2, '#4a5d70'); put(a + l - 2, 1, '#8499ab'); } }
  }
}

// Nadando: desde arriba (from-above.js), apagada por el agua. Cada tanto sube a respirar: se la ve nítida, con un anillo de agua
// alrededor de la cabeza. Durmiendo en el fondo, quieta y más apagada.
function drawSwimmingTurtle(ctx, c, cam, t, S, timeMs) {
  const p = S / 1.5, pick = c === PICKED, r = turtleAbove(c, c.rx, c.ry, timeMs, { hurt: RIG.hurt, U: t / p, pick, doze: c.dozing, night: pace.dark > 0.45, fps: RIG.fps });
  const x = cam.x + c.rx * t, y = cam.y + c.ry * t, w = Math.ceil(r.img.width * p), u = c.dozing ? 1 : (timeMs / 1000 + (c.ph ?? 0) * 7) % 14 / 2.4;
  ctx.globalAlpha = pick ? 1 : c.dozing ? 0.55 : u < 1 ? 0.95 : 0.78;
  ctx.drawImage(r.img, Math.round(x - r.ax * p), Math.round(y - r.ay * p), w, w);
  if (u < 1) {
    const [hx, hy] = r.head, q = Math.ceil(p * 1.2), d = 5 + u * 6;
    ctx.globalAlpha = 0.8 * (1 - u); ctx.fillStyle = '#eef8ff';
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; ctx.fillRect(Math.round(x + (hx + Math.cos(a) * d) * p), Math.round(y + (hy + Math.sin(a) * d * 0.8) * p), q, q); }
  }
  ctx.globalAlpha = 1;
}
// Tortuga marina: nadando se la ve desde arriba; en la playa, de costado, se arrastra con las aletas (sea-turtle.js).
function drawTurtle(ctx, c, grid, cam, t, x, gy, y, S, timeMs) {
  const face = c.face ?? 1;
  if (c.young) { shadow(ctx, x, gy, 4 * S, 0.9 * S, 0.2); putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S * KID.turtle, face); return; }
  const i = Math.floor(c.y) * grid.w + Math.floor(c.x), wet = !c.aloft && !!(grid.lakeWet?.[i] && grid.lakes?.[grid.lakeId[i]]?.sea);
  c.dozing = (c.nap ?? 0) > (grid.tickNow ?? 0) && !((c.up ?? 0) > (grid.tickNow ?? 0));                         // durmiendo en el fondo: se ve apagada
  if (wet) { drawSwimmingTurtle(ctx, c, cam, t, S, timeMs); return; }
  const tl = lean(c, grid, face);                                        // (la cuesta de la playa)
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, slope: shellSlope(tl) });
  shadow(ctx, x, gy, 12 * S, 1.8 * S, 0.22);
  putRig(ctx, r, x, y, S, face);
}
// Los de la costa helada. En tierra, de costado (cold-bodies.js). En el mar, la foca y el pingüino se ven desde arriba, teñidos por el agua; al
// oso le asoman el lomo y la cabeza.
function drawCold(ctx, c, grid, x, gy, y, S, t, timeMs, tl) {
  const face = c.face ?? 1, F = footing(grid, c, c.rx, c.ry, (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0)), wet = !c.aloft && !F.on && !F.hop, ice = !c.aloft && (F.hop || onIce(grid, c.rx, c.ry) || isleAt(grid, c.rx, c.ry));
  if (!c.aloft) { x += (F.x - c.rx) * t; gy += (F.y - c.ry) * t; y = gy - F.z * t; }   // del agua al hielo, y al revés, de un salto (shore-hop.js)
  if (ice) tl = F.hop ? F.lean * (c.k === 'polar' ? 0.5 : c.k === 'seal' || c.k === 'leopard' ? 0.7 : 1) : 0;
  if (c.k === 'polar') {
    const kid = c.young ? 1 : 0;
    RIG.wet = wet; RIG.slope = F.hop ? 0 : Math.tan(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.wet = false; RIG.slope = 0;
    if (!wet) { shadow(ctx, x, gy, (kid ? 7 : 13) * S, (kid ? 1.4 : 2) * S, 0.22); putRig(ctx, r, x, y, S, face, 0, F.hop ? tl : 0); return; }
    const cut = kid ? 4 : 8, w = (kid ? 8 : 14) * S, P = Math.max(1, Math.round(S));
    putSunk(ctx, r, x, y + cut * S, S, face, cut); putRig(ctx, r, x, y + cut * S, S, face, cut);
    ctx.fillStyle = 'rgba(232,246,255,0.7)';                              // el agua que se abre alrededor del cuerpo
    for (let k = -4; k <= 4; k++) { const u = k / 4, o = Math.sin(timeMs / 380 + k * 1.7 + (c.ph ?? 0)) * P * 0.6; ctx.fillRect(Math.round(x + u * w - P), Math.round(gy + P * 0.5 + (1 - u * u) * P * 1.4 + o * 0.5), 3 * P, P); }
    return;
  }
  const leo = c.k === 'leopard', seal = leo || c.k === 'seal', s2 = S * (seal ? (isPup(c, RIG.tick) ? 0.62 : c.sz ?? 1) : c.young && !c.sea ? 0.55 + 0.4 * (c.sz ?? 1) : 1);
  if (wet) {
    const p = s2 / (seal ? 1.25 : 1.05), pick = c === PICKED, r = (leo ? leopardAbove : seal ? sealAbove : penguinAbove)(c, c.rx, c.ry, timeMs, { U: t / p, pick, fps: RIG.fps }), w = Math.ceil(r.img.width * p);
    const u = (timeMs / 1000 + (c.ph ?? 0) * 7) % (seal ? 15 : 8) / 2.2;  // cada tanto saca la cabeza a respirar: un anillo en el agua
    const v = r.s.v ?? Math.hypot(r.s.vx ?? 0, r.s.vy ?? 0);
    if (!c.fish && !c.under && c.s !== 'lurk' && v > 0.05) {                               // la estela: dos hilos de espuma que se abren desde la cola
      const [hx, hy] = r.head, d = Math.hypot(hx, hy) || 1, ax = -hx / d, ay = -hy / d, q = Math.max(1, Math.ceil(p)), L = seal ? 16 : 11; ctx.fillStyle = '#eaf6fc';
      for (let k = 0; k < L; k += 1.4) if ((k * 0.7 + timeMs / 90) % 3 > 0.8) for (const sd of [-1, 1]) { const b = d * 0.5 + k, o = sd * (2 + k * 0.42); ctx.globalAlpha = 0.6 * (1 - k / L); ctx.fillRect(Math.round(x + (ax * b - ay * o) * p), Math.round(gy + (ay * b + ax * o) * p), q, q); }
    }
    ctx.globalAlpha = pick ? 1 : c.s === 'lurk' ? 0.62 : c.under ? 0.8 : 0.98; ctx.drawImage(r.img, Math.round(x - r.ax * p), Math.round(gy - r.ay * p), w, w);
    if (u < 1) { const [hx, hy] = r.head, q = Math.ceil(p), d = (seal ? 5 : 3) + u * 6; ctx.globalAlpha = 0.7 * (1 - u); ctx.fillStyle = '#eef8ff'; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; ctx.fillRect(Math.round(x + (hx + Math.cos(a) * d) * p), Math.round(gy + (hy + Math.sin(a) * d * 0.8) * p), q, q); } }
    ctx.globalAlpha = 1; return;
  }
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);
  shadow(ctx, x, gy, (leo ? 21 : seal ? 14 : c.slide ? 8 : 4.5) * s2, (seal ? 1.8 : 1.3) * s2, 0.2);
  putRig(ctx, r, x, y, s2, face, 0, seal || F.hop ? tl : (r.tilt ?? 0));
}
// Los nidos de los pingüinos: un redondel de piedritas, con los huevos a la vista cuando no hay nadie encima.
function drawPebbles(ctx, grid, cam, t, S, vw, vh) {
  const k = S * 0.62, P = Math.max(1, Math.round(k * 1.6));
  for (const n of grid.critterState?.penguinNests ?? []) {
    const x = cam.x + n.x * t, y = cam.y + n.y * t; if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
    const m = Math.round(n.st * 1.6);
    for (let j = 0; j < m; j++) {
      const a = j * 2.399 + n.id, d = j % 5 === 4 ? 0.6 : 0.86 + ((j * 37 + n.id * 11) % 10) / 45, px = Math.round(x + Math.cos(a) * d * 9.5 * k), py = Math.round(y - k + Math.sin(a) * d * 4.4 * k), g = (j * 7 + n.id) % 3;
      ctx.fillStyle = ['#5a6068', '#6c727a', '#4e545c'][g]; ctx.fillRect(px, py, P * 2, P + 1); ctx.fillStyle = ['#8d949b', '#a5abb0', '#7c838b'][g]; ctx.fillRect(px, py, P * 2 - (g ? 1 : P), P);
    }
    for (let j = 0; j < (n.eggs ?? 0); j++) { const ex = Math.round(x + (j ? 0.6 : -3.6) * k), ey = Math.round(y - 4.4 * k); ctx.fillStyle = '#c9cfc8'; ctx.fillRect(ex, ey + P, P * 2, P * 2); ctx.fillStyle = '#eef2ea'; ctx.fillRect(ex, ey, P * 2, P * 2); }
    [...badMark(grid, 'p' + n.id)].forEach((b, j) => { const ex = Math.round(x + [4.4, -7.4, -1.5][j] * k), ey = Math.round(y - (j > 1 ? 1.6 : 4.4) * k); ctx.fillStyle = b === 'r' ? '#4c5240' : '#c9cfc8'; ctx.fillRect(ex, ey + P, P * 2, P * 2); ctx.fillStyle = b === 'r' ? '#8a8f70' : '#f2bc3a'; ctx.fillRect(ex, ey, P * 2, P * (b === 'r' ? 2 : 1)); if (b === 'r') { ctx.fillStyle = '#343a30'; ctx.fillRect(ex + P, ey + P, P, P); } });   // el podrido y el roto
  }
}
// Cocodrilo. En tierra, de costado, con su sombra. En el agua, desde arriba (from-above.js): el cuerpo teñido, y secos los ojos, la
// nariz y el lomo; acechando, solo los ojos y la nariz; en el fondo, casi nada; atacando o comiendo, sale la cabeza entera.
const crocWet = (grid, c) => !c.aloft && !!grid.lakeWet?.[Math.floor(c.y) * grid.w + Math.floor(c.x)] && c.s !== 'bask' && c.s !== 'nest';   // yendo a la orilla nada hundido hasta pisar tierra
function drawCaiman(ctx, c, grid, x, gy, y, S, t, timeMs, tl) {
  const face = c.face ?? 1, s2 = c.young ? S * KID.caiman : S;
  if (!crocWet(grid, c)) { const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, wet: false, slope: Math.tan(tl) }); shadow(ctx, x, gy, 15 * s2, 2 * s2, 0.22); putRig(ctx, r, x, y, s2, face); return; }   // la cuesta la pisan las patas   // derecho (inclinado no se entiende)
  const p = s2 / 1.5, bite = c.s === 'lunge' || c.s === 'eat' || c.s === 'drag' || c.spo || act(), chew = Math.max(0, Math.sin(timeMs / 260 + (c.ph ?? 0) * 6)), pick = c === PICKED;
  const show = c.s === 'hib' ? 'hib' : c.s === 'stalk' ? 'stalk' : bite ? 'out' : 'float';
  const r = caimanAbove(c, c.rx, c.ry, timeMs, { U: t / p, pick, show, gape: c.s === 'lunge' || c.spo ? 1 : c.s === 'eat' ? chew * 0.75 : c.s === 'drag' ? 0.25 : 0, fps: RIG.fps });
  const X = v => Math.round(x + v * p), Y = v => Math.round(gy + v * p), w = Math.ceil(r.img.width * p), q = Math.max(1, Math.ceil(p * 1.2));
  const sp = Math.min(1, r.v * 3), [nx, ny, ax, ay] = r.nose;
  if (c.s !== 'hib' && !bite) {                                          // ondas suaves que se abren desde el cuerpo, más tenues que el lomo
    for (let k = 0; k < 2; k++) {
      const f = (timeMs / 3200 + (c.ph ?? 0) + k * 0.5) % 1, o = CROC_RING * (0.6 + f);
      ctx.fillStyle = `rgba(225,240,250,${(0.26 * (1 - f) * Math.min(1, f * 5)).toFixed(3)})`;
      for (let i = 1; i < 10; i++) for (const sd of [-1, 1]) { if ((i + k) % 4 === 3) continue; const [bx, by, cx, cy] = along(r.P, i / 14), e = o * (0.5 + 0.5 * Math.sin(i / 10 * Math.PI)); ctx.fillRect(X(bx - cy * sd * e), Y(by + cx * sd * e), q * 2, q); }
    }
  }
  ctx.globalAlpha = pick ? 0.92 : c.s === 'hib' ? 0.18 : c.s === 'stalk' ? 0.42 : 0.74;   // el cuerpo bajo el agua: se ve, pero apagado
  ctx.drawImage(r.img, X(-r.ax), Y(-r.ay), w, w);
  ctx.globalAlpha = 1;
  if (r.top) ctx.drawImage(r.top, X(-r.ax), Y(-r.ay), w, w);
  if (sp > 0.05 && c.s !== 'hib') for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {   // la estela en V, desde la nariz, que se apaga hacia atrás
    const d = 1 + k * 4 + (timeMs / 110) % 4, o = sd * (2.4 + d * 0.42);
    ctx.fillStyle = `rgba(230,244,252,${(0.5 * sp * (1 - d / 28)).toFixed(3)})`; ctx.fillRect(X(nx - ax * d - ay * o), Y(ny - ay * d + ax * o), q * 2, q);
  }
  if (c.s === 'lunge' || (c.s === 'eat' && Math.floor(timeMs / 300 + c.ph * 5) % 3 === 0)) {   // el agua que salpica alrededor de la cabeza
    ctx.fillStyle = 'rgba(240,248,255,0.85)';
    for (let k = 0; k < 8; k++) { const a = k * 0.8 + timeMs / 200, d = 11 + (k % 3) * 3; ctx.fillRect(X(nx - ax * 6 + Math.cos(a) * d), Y(ny - ay * 6 + Math.sin(a) * d), q * 2, q * 2); }
  }
}
const CROC_RING = 11;
const along = (P, u) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(u * n)), [x0, y0] = P[i], [x1, y1] = P[i + 1], d = Math.hypot(x1 - x0, y1 - y0) || 1; return [x0, y0, (x0 - x1) / d, (y0 - y1) / d]; };
// Lo que se mueve en la orilla: los ojitos del cangrejo en su cueva, sus bolitas de arena. Las cuevas y los nidos son parte del suelo (diggings.js).
function drawShoreMarks(ctx, grid, cam, t, S, vw, vh, t2 = 0) {
  const now = grid.tickNow ?? 0; for (const s of shellsOf(grid)) { const x = cam.x + s.x * t, y = cam.y + s.y * t; if (s.until > now && x > -20 && x < vw + 20 && y > -20 && y < vh + 20) drawShellBits(ctx, s.k, x, y, S * (SIZE[s.k] ?? 1), s.at * 0.37, (s.until - now) / 1500); }
  for (const b of badOnGround(grid)) { const x = cam.x + b.x * t, y = cam.y + b.y * t; if (x > -20 && x < vw + 20 && y > -20 && y < vh + 20) drawBadEgg(ctx, b.k, b.why, x, y, S * (SIZE[b.k] ?? 1) * (b.k === 'duck' ? 0.62 : 1)); }   // los que no nacieron
  const P = Math.max(1, Math.round(S));
  for (const m of grid.spraints ?? []) {                                 // las marcas de las nutrias: unos montoncitos oscuros con escamas de pescado
    const x = Math.round(cam.x + m.x * t), y = Math.round(cam.y + (m.y + 0.3) * t); if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
    ctx.fillStyle = '#4a4438'; ctx.fillRect(x - P, y - P, 3 * P, 2 * P); ctx.fillRect(x + P, y, 2 * P, P); ctx.fillStyle = '#6e6650'; ctx.fillRect(x - P, y - P, 2 * P, P); ctx.fillStyle = '#c4ccc8'; ctx.fillRect(x + P, y, P, P);
  }
  for (const m of grid.claws ?? []) {                                    // los rasguños del jaguar en el tronco
    if (!grid.tree[m.i]) continue;
    const x = Math.round(cam.x + m.x * t), y = Math.round(cam.y + m.y * t);
    if (x < -10 || x > vw + 10 || y < -20 || y > vh + 20) continue;
    ctx.fillStyle = '#e8c890'; for (let k = 0; k < 2; k++) ctx.fillRect(x + (k * 2 - 1) * P, y - (9 - k) * P, P, 5 * P);   // la madera clara, a la vista
  }
  for (const c of grid.critters) {
    if (c.k === 'heron' && c.s === 'bait' && !c.gone) {                   // la pluma que puso de carnada, flotando
      const x = Math.round(cam.x + c.lx * t), y = Math.round(cam.y + c.ly * t + Math.sin(t2 / 500) * P * 0.6);
      ctx.fillStyle = 'rgba(230,244,255,0.5)'; ctx.fillRect(x - 3 * P, y + P, 6 * P, P);
      ctx.fillStyle = '#f4f1e6'; ctx.fillRect(x - 2 * P, y, 4 * P, P); ctx.fillRect(x + P, y - P, P, P); ctx.fillStyle = '#9aa4b0'; ctx.fillRect(x - 3 * P, y, P, P);
      continue;
    }
    if (c.k !== 'crab' || c.gone || c.home == null) continue;
    if (c.pel) for (let k = 0; k < c.pel.length; k += 2) {                 // las bolitas de arena que fue dejando al comer
      const px = Math.round(cam.x + c.pel[k] * t), py = Math.round(cam.y + c.pel[k + 1] * t);
      if (px < 0 || px > vw || py < 0 || py > vh) continue;
      ctx.fillStyle = 'rgba(110,86,52,0.75)'; ctx.fillRect(px, py, 2 * P, 2 * P); ctx.fillStyle = '#d8c08a'; ctx.fillRect(px, py, P, P);
    }
    const x = Math.round(cam.x + (c.home % grid.w + 0.5) * t), y = Math.round(cam.y + (((c.home / grid.w) | 0) + 0.6) * t);
    if (x < -10 || x > vw + 10 || y < -10 || y > vh + 10) continue;
    if (c.s === 'hole' && !c.plug && !flooded(c.home, grid.w) && Math.floor((grid.tickNow ?? 0) / 90 + c.ph * 7) % 4 !== 0) {   // asoma los ojitos desde la cueva
      const u = t / 24, cy = cam.y + (((c.home / grid.w) | 0) + 5 / 8) * t, w = Math.max(1, Math.round(u)), dot = (a, b, n, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x + a * u), Math.round(cy + b * u), n * w, h * w); };   // con el grano de la cueva (nests.js)
      for (const a of [-2, 1]) { dot(a, -2, 1, 1, '#141018'); dot(a, -1, 1, 1, '#d8643c'); dot(a, 0, 1, 1, '#8e3a24'); }   // los ojitos; el resto queda en la sombra del hoyo
    }
  }
}

function drawOwl(ctx, c, x, gy, y, S, timeMs, dark) {
  const face = c.face ?? 1, perch = c.s === 'perch' || c.s === 'eat' || c.s === 'roost';
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, night: (dark ?? 0) > 0.4 });
  if (!perch) shadow(ctx, x, gy, 4 * S, 1.3 * S, 0.14);
  else if (c.s === 'eat') shadow(ctx, x, gy, 3 * S, S, 0.18);
  putRig(ctx, r, x, y, S, face);
  // dónde quedaron los ojos en la pantalla (para que brillen de noche)
  c.eyes = perch && c.s !== 'roost' && r.eyes ? r.eyes.map(([ex, ey]) => [face >= 0 ? x + (ex - r.ax) * S : x + (r.ax - ex - 1) * S, y + (ey - r.ay) * S]) : null;
}

function drawRing(ctx, c, cam, t, S, timeMs) {
  c.ms ??= timeMs;
  const q = (timeMs - c.ms) / (c.life * 100);
  if (q >= 1) return;
  const r = (0.12 + (c.big ? 0.7 : 0.45) * q) * t, x = cam.x + c.x * t, y = cam.y + c.y * t;
  ctx.fillStyle = `rgba(230,244,255,${(0.6 * (1 - q)).toFixed(3)})`; pxOval(ctx, x, y, r, r * 0.45, false);
}

// Después del velo de la noche: los ojos de los búhos brillan un poco en la oscuridad.
export function drawCritterGlow(ctx, grid, cam, dark) {
  if (dark < 0.3 || cam.z < HD_Z * 0.8 || !grid.critters) return;
  const S = TILE * cam.z / 16 * BODY;
  ctx.fillStyle = `rgba(255,214,90,${Math.min(0.9, dark).toFixed(2)})`;
  for (const c of grid.critters) {
    if (c.k !== 'owl' || !c.eyes || c.s !== 'perch') continue;
    for (const [ex, ey] of c.eyes) ctx.fillRect(Math.round(ex), Math.round(ey), Math.ceil(S), Math.ceil(S));
    c.eyes = null;                                                       // valen para este cuadro: si el búho queda fuera de la vista, sus ojos no se quedan flotando
  }
}

// Huevos de rana (una mata de bolitas de gelatina con el punto negro) y, a los pocos días, los renacuajos que nadan
// meneando la cola cerca de donde salieron. Se ven tantos como quedan en la laguna (peces y patos se comen muchos);
// al crecer les salen las patas y se les acorta la cola.
function drawSpawn(ctx, grid, cam, t, vw, vh, timeMs, dt = 16) {
  const cs = grid.critterState, tick = grid.tickNow ?? 0, P = PX;
  const inView = (x, y) => x > -40 && x < vw + 40 && y > -40 && y < vh + 40;
  for (const [id, spots] of Object.entries(cs?.spawn ?? {})) spots?.forEach((sp, si) => {   // la puesta de las ranas: bolitas transparentes con el embrión adentro
    const x0 = cam.x + sp.x * t, y0 = cam.y + sp.y * t;
    if (!inView(x0, y0)) return;
    const age = (tick - sp.at) / TICKS_PER_DAY;
    for (let k = 0, n = frogEggs(sp); k < n; k++) {
      const pale = age > PALE && deadEgg(sp, k), a = hash(si + id * 7, k, 41) * 6.28, r = Math.sqrt(hash(si + id * 7, k, 42)) * 4;
      const ex = snap(x0 + Math.cos(a) * r * P * 1.6), ey = snap(y0 + Math.sin(a) * r * P);
      ctx.fillStyle = 'rgba(236,242,226,0.85)'; ctx.fillRect(ex - P, ey - P, 2 * P, 2 * P);
      if (pale) { ctx.fillStyle = '#f4f2e4'; ctx.fillRect(ex - P, ey - P, 2 * P, 2 * P); ctx.fillStyle = '#b9b7a0'; ctx.fillRect(ex, ey, P, P); continue; }   // se murió: blanco, con moho
      ctx.fillStyle = age > 1.2 ? '#3a3524' : '#1c1a14'; ctx.fillRect(ex, ey, P, P);
      if (age > 1.2) ctx.fillRect(ex + (k % 2 ? P : -P), ey, P, P);       // ya se le ve la colita
    }
  });
  drawFishNests(ctx, grid, cam, t, vw, vh, timeMs);                     // los nidos y los huevos de los peces, uno por uno (fish-nests.js)
  for (const c of grid.critters ?? []) {
    owns(null);
    if (c.gone) continue;
    if (c.k === 'duck' && (c.eggs > 0 || c.tend) && c.nx != null) {                  // el nido de la pata: pasto seco y plumón, con los huevos
      const x0 = snap(cam.x + c.nx * t), y0 = snap(cam.y + c.ny * t);
      if (!inView(x0, y0)) continue;
      const R = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x0 + dx * P, y0 + dy * P, w * P, h * P); };
      R(-4, -5, 2, 1, '#ece8dc'); R(3, -5, 2, 1, '#ece8dc');               // plumón
      if (c.s !== 'brood') for (let k = 0; k < Math.min(8, c.eggs); k++) {   // los huevos, apretados en el hueco (si la pata está echada encima, no se ven)
        const ex = -5 + (k % 4) * 2.5 + (k >= 4 ? 1 : 0), ey = k >= 4 ? -6 : -5;
        R(Math.round(ex), ey, 2, 2, '#d8d4b4'); R(Math.round(ex), ey, 1, 1, '#f8f6ea');
      }
      continue;
    }
    if (c.k !== 'pfish' && c.k !== 'tadpole') continue;
    owns('critter', c);
    { const q = glide(c, c.x, c.y); c.rx = q.rx; c.ry = q.ry; }   // parejo de un paso al otro, sin tironcitos
    if (c.k === 'pfish' && c.aloft) continue;                             // en el aire: lo dibuja drawEach
    if (c.hide > 0) continue;                                             // está en el aire (saltó)
    const out = c.k === 'pfish' && (c.s === 'jump' || c.s === 'flop');    // fuera del agua: se ve entero, en el aire o coleteando en la orilla
    const zu = c.mad?.z ? biteOfC(c, tick + (grid.tickAlpha ?? 0)) : null, zb = zu != null ? smallBite('pfish', zu, 0.8).dx * P : 0;   // el pez zombie, a los tarascones
    const x1 = cam.x + c.rx * t + zb * (c.hx ?? c.face ?? 1), y1 = cam.y + c.ry * t + zb * (c.hy ?? 0), x0 = snap(x1), gy0 = snap(y1), y0 = out || c.aloft ? snap(gy0 - (c.z ?? 0) * t) : gy0;
    if (!inView(x0, y0)) continue;
    const f = (out ? c.face ?? c.hx ?? 1 : c.hx ?? c.face ?? 1) >= 0 ? 1 : -1, picked = PICKED === c;
    const px = (dx, dy, w, col) => { ctx.fillStyle = col; ctx.fillRect(f > 0 ? x0 + dx * P : x0 - (dx + w) * P, y0 + dy * P, w * P, P); };
    if (c.em && !c.aloft) { const st = tinyStage(c, tick); if (st) { drawFry(ctx, c, st, x0, y0, P, timeMs); continue; } }   // naciendo (tiny-art.js)
    if (c.k === 'tadpole') {                                             // una etapa, un cuerpo (tadAbove, from-above.js)
      const h0 = Math.min(1, (grid.lakeRank?.[Math.floor(c.ry) * grid.w + Math.floor(c.rx)] ?? 2) / 3), hd = HONDO.get(c), v = c.aloft ? -1.4 : c.s === 'gulp' ? -0.6 : h0, hondo = hd ? hd.v + (v - hd.v) * Math.min(1, Math.max(0, timeMs - hd.at) / 500) : v; HONDO.set(c, { v: hondo, at: timeMs });   // más hondo, más tapado por el agua; al subir a tomar aire, se aclara
      const p = P / 2, y = y1 - (c.aloft ? (c.z ?? 0) * t : 0), r = tadAbove(c, c.rx, c.ry, timeMs, { g: tadG(c), U: t / p, fast: c.s === 'flee' || c.s === 'nab', still: c.s === 'stalk', night: pace.dark > 0.45, pick: picked, tint: Math.round((0.26 + 0.14 * hondo) * 25) / 25, fps: RIG.fps }), w = r.img.width * p;
      const up = c.s === 'gulp' ? Math.round(Math.sin(Math.min(1, (20 - c.t) / 14) * Math.PI) * 2) * p : 0;   // sube a tomar aire
      ctx.globalAlpha = picked ? 1 : 0.9 - 0.1 * Math.max(-1, hondo);
      ctx.drawImage(r.img, Math.round(x1 - r.ax * p), Math.round(y - r.ay * p) - up, w, w);
      ctx.globalAlpha = 1;
      if (up) { const [hx, hy] = r.head, X = Math.round(x1 + hx * p), Y = Math.round(y + hy * p) - up; ctx.fillStyle = 'rgba(236,250,255,0.85)'; ctx.fillRect(X - p, Y - p, 2 * p, p); ctx.fillRect(X - 2 * p, Y, p, p); ctx.fillRect(X + p, Y, p, p); }   // la burbuja, o la arruguita del agua
      continue;
    }
    const sp = c.sp ?? 0, L = grid.lakes?.[c.L], i = Math.floor(c.ry) * grid.w + Math.floor(c.rx), rank = grid.lakeRank?.[i] ?? 2;
    const len = Math.max(4, Math.round(3 + 8 * (FISH_LEN[sp] ?? 0.7) * (c.sz ?? 1)));
    const fast = c.s === 'chase' || c.s === 'flee' || !!c.tox && fitOf(c, tick) != null;
    if (!out) {                                                              // bajo el agua: desde arriba, girando hacia donde nada (from-above.js)
      const h0 = rank <= 1 ? 0 : rank === 2 ? 0.5 : 1, hd = HONDO.get(c), hondo = hd ? hd.v + (h0 - hd.v) * Math.min(1, Math.max(0, timeMs - hd.at) / 900) : h0;   // el color cambia de a poco al pasar a agua más honda: de golpe, titilaba
      HONDO.set(c, { v: hondo, at: timeMs });
      const p = P / 2, s0 = PUFF.get(c) ?? { b: 0, k: 0 }, ball = s0.b += (((c.puff ?? 0) > tick ? 1 : 0) - s0.b) * 0.2, bury = s0.k += ((c.bury ? 1 : 0) - s0.k) * 0.08;
      if (sp === 7 || sp === 8) PUFF.set(c, s0);
      const r = fishAbove(c, c.rx, c.ry, timeMs, { sp: lookOf(c), kid: (c.sz ?? 1) < 0.4, ball: Math.round(ball * 6) / 6, bury: Math.round(bury * 6) / 6, night: pace.dark > 0.45, L: Math.round(len * 2.4), U: t / p, fast, tint: Math.round((0.22 + 0.16 * hondo) * 25) / 25, pick: picked, fps: RIG.fps }), X = Math.round(x1 - r.ax * p), Y = Math.round(y1 - r.ay * p), w = r.img.width * p;
      ctx.globalAlpha = picked ? 1 : 0.88 - 0.12 * hondo;       // más hondo, más apagado: pero siempre con su color
      ctx.drawImage(r.img, X, Y, w, w);
      ctx.globalAlpha = 1;
      if (c.coc || c.sand > tick || c.dust > tick) fishMarks(ctx, c, x1, y1, p, len * 2.4, tick, timeMs);   // el capullo del loro, la arena que larga, la que levanta el que hace nido
      continue;
    }
    const leap = { sp: lookOf(c), L: Math.round(len * 2.4), U: t / (P / 2), p: P / 2, night: pace.dark > 0.45, pick: picked, fps: RIG.fps };   // fuera del agua (fish-leap.js)
    if (c.s === 'jump') { const n = (c.jp ?? 0) * LEAP.n * LEAP.v; drawLeap(ctx, c, cam.x + (c.x - (c.jdx ?? 0) * n) * t, cam.y + (c.y - (c.jdy ?? 0) * n) * t, timeMs, leap); }
    else drawFlop(ctx, c, x1, y1, timeMs, leap);
  }
}
