// Dibujo de patos, ranas, búhos, murciélagos, peces que saltan y ondas en el agua, a la misma escala de píxel que el resto
// del arte (16 píxeles por casilla). De cerca se ven enteros; de media distancia, los patos son puntitos sobre el lago.
// layer 'ground': lo que está en el agua o en la orilla (antes que árboles y animales, que lo tapan).
// layer 'air': lo que vuela o está posado en lo alto (patos en vuelo, búhos, murciélagos), encima de todo.
import { spreadOut } from './spread.js';
import { TILE } from './terrain-render.js';
import { HD_Z, BODY } from './hd.js';
import { outlined } from './sprites.js';
import { HDPAL, FROG2, OWL2, SHARK2, FISH2 } from './critter-art.js';
import { critterRig, putRig } from './critter-rig.js?v=246';
import { trunkOf } from '../world/cat-climb.js';
import { swimChain, paintSwimmer } from './swimmers.js';
import { hash } from '../core/rng.js';
import { B } from '../world/biomes.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { TAD_LEGS } from '../world/pond-life.js';
import { drawWhale, drawKrill, drawPlankton } from './whale.js';

const INK = 'rgba(11,17,34,0.8)', DARK = '#20161a', PICK = '#f2c94c';
// La criatura elegida (la que tocó el jugador): se dibuja con el borde amarillo, como los animales grandes y los aldeanos.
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
const shadow = (ctx, x, y, rx, ry, a = 0.2) => { ctx.fillStyle = `rgba(0,0,0,${a})`; pxOval(ctx, x, y, rx, ry); };

// Cuánto ocupa cada una a lo ancho (en casillas), para acomodar a las que están quietas en el mismo lugar.
const WIDE = { heron: 0.4, monkey: 0.34, owl: 0.32, eagle: 0.42, vulture: 0.4, duck: 0.46, frog: 0.36, swallow: 0.28, crab: 0.42, turtle: 0.62, tortoise: 0.5, jaguar: 0.85, anteater: 0.95, stranded: 0.5, bat: 0.4, caiman: 1.3 };
const TALL = { heron: 0.75, monkey: 0.42, owl: 0.4, eagle: 0.42, vulture: 0.42, duck: 0.28, frog: 0.24, swallow: 0.2, crab: 0.22, turtle: 0.26, tortoise: 0.26, jaguar: 0.45, anteater: 0.42, stranded: 0.2, bat: 0.26, caiman: 0.3 };
function spreadStill(list, timeMs) {
  const still = [];
  for (const c of list) {
    const z = c.z ?? 0;
    if (c._lx == null || Math.abs(c.x - c._lx) + Math.abs(c.y - c._ly) + Math.abs(z - c._lz) > 0.002) c._mt = timeMs;   // se movió
    c._lx = c.x; c._ly = c.y; c._lz = z; c.ox = c.oy = c.oz = 0;
    if (c.gone || (c.k === 'bat' && (c.s === 'roost' || c.s === 'hib')) || c.k === 'ring' || c.k === 'fish' || c.k === 'pfish' || c.k === 'tadpole' || c.k === 'krill' || c.k === 'whale' || ((c.k === 'monkey' || c.k === 'anteater') && c.mom) || (c.k === 'crab' && (c.s === 'hole' || c.s === 'hib'))) continue;
    if (timeMs - c._mt > 400) still.push(c);                              // quieta hace un rato
  }
  const size = c => [(WIDE[c.k] ?? 0.35) * (c.young ? 0.7 : 1), (TALL[c.k] ?? 0.25) * (c.young ? 0.7 : 1)];
  for (const [c, [du, dv]] of spreadOut(still, c => [c.x, c.y - (c.z ?? 0)], size, c => c.ph ?? 0)) {
    c.ox = du;
    if ((c.z ?? 0) > 0.3) c.oz = -dv; else c.oy = dv;                     // en un árbol: unas más arriba, otras más abajo
  }
}
const isAir = c => (c.k === 'tortoise' && (c.z ?? 0) > 0.05) || (c.k === 'heron' && (c.z ?? 0) > 0.3) || ((c.k === 'monkey' || c.k === 'jaguar') && c.z > 0.3) || (c.k === 'jaguar' && !!c.cp && c.cp !== 'go' && c.cp !== 'land') || c.k === 'owl' || c.k === 'bat' || c.k === 'eagle' || c.k === 'swallow' || (c.k === 'vulture' && c.s !== 'eat' && c.s !== 'wait') || (c.k === 'duck' && (!!c.flock || c.z > 0.25));
const last = { ground: 0, air: 0, farm: 0 };
const FAR = 1.4;
// Tamaño de cada especie respecto del dibujo (mismo píxel que la vaca y el zorro): un cangrejo es del largo de un ratón,
// una rana más chica que un pato, el pato más chico que un zorro, el jaguar más chico que una vaca.
export const SIZE = { crab: 0.5, frog: 0.65, duck: 0.8, swallow: 0.75, monkey: 0.75, jaguar: 0.85, anteater: 0.75, turtle: 0.9, tortoise: 0.72, caiman: 0.95 };                                                          // de lejos, un poco más grandes (como los animales grandes)
const RIG = { fps: 30, pick: null, tick: 0 };
// Inclinación del cuerpo según la pendiente del terreno hacia donde mira (solo los que van por el suelo): en la subida la
// cabeza va más alta que la cola. Cambia de a poco, como el cuerpo que se acomoda.
const GROUND = new Set(['monkey', 'jaguar', 'anteater', 'crab', 'turtle', 'tortoise', 'duck', 'frog', 'caiman']);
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
}                                                  // cuadros nuevos por segundo de cada criatura (de lejos, menos)
// pick: lo que eligió el jugador (la criatura, o el pez que nada bajo el agua), que se dibuja con el borde amarillo.
// De lejos se dibujan igual que de cerca (el mismo cuerpo animado), un poco agrandadas como los animales grandes de lejos,
// así todas las criaturas se ven, se pueden tocar y se resaltan con cualquier zoom.
const onCrop = (grid, c) => (grid.farm?.[Math.floor(c.y) * grid.w + Math.floor(c.x)] ?? 0) >= 2;
const frogWet = (grid, c) => { const i = Math.floor(c.y) * grid.w + Math.floor(c.x); return c.s === 'hib' || ((grid.lakeId?.[i] ?? -1) >= 0 && !!grid.lakeWet?.[i]); };   // bajo el agua solo si hay agua
// Lo que se le nota a la criatura enferma o lastimada (ai/vitality.js): gotitas verdes que suben si está enferma,
// una venda si tiene una herida fea. Como en los demás animales: lo que le pasa al cuerpo se ve.
function sickMark(ctx, x, y, S, tm, V) {
  const P = Math.max(1, Math.round(S * 0.8)), X = Math.round(x), Y = Math.round(y);
  if (V.ill?.sev > 0.25) {
    const k = (tm / 260) % 4;
    ctx.fillStyle = 'rgba(150,200,110,0.85)';
    ctx.fillRect(X - 2 * P, Math.round(Y - k * P), P, P); ctx.fillRect(X + P, Math.round(Y - ((k + 2) % 4) * P), P, P);
  } else {
    ctx.fillStyle = '#f2ead8'; ctx.fillRect(X - P, Y, 3 * P, P); ctx.fillRect(X, Y - P, P, 3 * P);
    ctx.fillStyle = '#d05050'; ctx.fillRect(X, Y, P, P);
  }
}
// La rama gruesa donde se echa el jaguar: sale del tronco hacia el lado al que mira y se afina entre las hojas. Aparece a
// medida que el jaguar llega a la copa (abajo no hace falta) y se queda quieta: él camina sobre ella.
const LIMBS = new Map();
function limbArt(len, thick) {
  const key = len + '|' + thick;
  let c = LIMBS.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = len; c.height = thick + 5;
  const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let x = 0; x < len; x++) {
    const f = x / len, w = Math.max(1, Math.round(thick * (1 - f * 0.6))), y = 3 - Math.round(Math.sin(f * 2.4) * 1.6);
    R(x, y, 1, w, '#7a4f2a'); R(x, y, 1, 1, x % 5 === 2 ? '#8a5c34' : '#a37245');
    if (w > 1) R(x, y + w - 1, 1, 1, '#4f3119');
    if (w > 3 && x % 7 === 4) R(x, y + 2, 2, 1, '#5f3c20');
  }
  LIMBS.set(key, c);
  return c;
}
function catLimb(ctx, grid, c, cam, t, S) {
  const a = Math.max(0, Math.min(1, (c.rz / (c.cz ?? 1.05) - 0.45) / 0.3)); if (!a) return;
  const [tx, ty] = trunkOf(grid, c.ct), f = c.cf ?? 1, img = limbArt(c.young ? 18 : 28, c.young ? 4 : 5);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(Math.round(cam.x + (tx - f * 0.06) * t), Math.round(cam.y + (ty - (c.cz ?? 1.05)) * t)); if (f < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, 0, Math.round(-2 * S), Math.ceil(img.width * S), Math.ceil(img.height * S)); ctx.restore();
}
export function drawCritters(ctx, grid, cam, vw, vh, timeMs, dark, layer = 'ground', pick = null, one = null) {
  const list = grid.critters;
  if (one) { drawEach(ctx, grid, cam, vw, vh, timeMs, pace.dark, layer, [one], pace.k); return; }   // le toca en el orden de dibujo (entity-render.js)
  const dt = Math.min(200, timeMs - last[layer]); last[layer] = timeMs;
  PICKED = RIG.pick = pick?.k === 'critter' ? pick.o : null;
  if (layer === 'ground' && pick?.k === 'swimfish' && cam.z >= HD_Z * 0.8) drawSchools(ctx, grid, cam, TILE * cam.z, vw, vh, timeMs, dark, pick.o);
  else if (layer === 'ground' && cam.z >= HD_Z * 0.8) drawSchools(ctx, grid, cam, TILE * cam.z, vw, vh, timeMs, dark);
  if (layer === 'ground') { drawPlankton(ctx, grid, cam, timeMs, dark); drawKrill(ctx, grid, cam, vw, vh, pick?.k === 'critter' ? pick.o : null, dark, timeMs); }   // el mar abierto: plancton y krill
  if (!list?.length) return;
  const far = cam.z < HD_Z * 0.8, t = TILE * cam.z, SB = t / 16 * BODY * (far ? FAR : 1);
  let S = SB;   // mismo tamaño de píxel que aldeanos y animales
  PX = Math.max(1, S);
  RIG.fps = far ? 8 : S >= 1.5 ? 30 : 15; RIG.tick = grid.tickNow ?? 0;
  const k = 1 - Math.exp(-dt / 70);
  ctx.imageSmoothingEnabled = false;
  if (layer === 'ground') spreadStill(list, timeMs);                     // los que duermen o descansan juntos, uno al lado del otro
  if (layer === 'ground' && !far) for (const c of list) if (c.k === 'ring') drawRing(ctx, c, cam, t, S, timeMs);
  if (layer === 'ground' && !far) for (const n of grid.swallowNests ?? []) {       // el peñasco donde está pegado el nido de las rocas
    if (n.on !== 'rock' || n.gone) continue;
    const x = cam.x + n.x * t, y = cam.y + n.y * t;
    if (x < -60 || x > vw + 60 || y < -60 || y > vh + 60) continue;
    shadow(ctx, x + 2 * S, y, 20 * S, 3 * S, 0.22);
    put(ctx, cragSprite(), x, y, S);
  }
  if (layer === 'air' && !far) nests(ctx, grid, cam, t, S, vw, vh, false);   // nidos de barro (antes que los pájaros)
  if (layer === 'ground' && !far) drawShoreMarks(ctx, grid, cam, t, S, vw, vh, timeMs);
  if (layer === 'ground' && !far) drawSpawn(ctx, grid, cam, t, vw, vh, timeMs, dt);   // huevos y renacuajos de las ranas   // cuevas de cangrejo y nidos de tortuga
  pace.k = k; pace.hold = layer === 'ground' && cam.z >= HD_Z; pace.dark = dark;
  drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, list, k);
  drawAfter(ctx, grid, cam, vw, vh, timeMs, layer, list, far, SB);
}
// Las que andan por tierra firme se dibujan de cerca junto con árboles, piedras, casas y animales, de atrás para adelante.
const pace = { k: 1, hold: false, dark: 0 };
export const sortedCritter = (grid, c) => !c.gone && !(c.z > 0.12) && c.cp == null && !c.climb && SORTED.has(c.k) && !(c.k === 'owl' && c.s === 'roost') && !(c.young && c.mom && c.k !== 'jaguar') && !onCrop(grid, c)
  && grid.passable(Math.floor(c.x), Math.floor(c.y));
const SORTED = new Set(['duck', 'frog', 'heron', 'tortoise', 'turtle', 'anteater', 'crab', 'monkey', 'jaguar', 'caiman', 'owl', 'eagle', 'vulture']);
function drawEach(ctx, grid, cam, vw, vh, timeMs, dark, layer, list, k) {
  const far = cam.z < HD_Z * 0.8, t = TILE * cam.z, SB = t / 16 * BODY * (far ? FAR : 1), all = list === grid.critters;
  let S = SB;
  for (const c of list) {
    if (layer === 'ground' && pace.hold && all && sortedCritter(grid, c)) continue;   // la dibuja drawEntities cuando le toca
    if (c.k === 'ring' || c.gone || c.k === 'pfish' || c.k === 'tadpole' || c.k === 'krill' || (c.k === 'bat' && (c.s === 'roost' || c.s === 'hib')) || isAir(c) !== (layer === 'air')) continue;   // los del agua, bajo el agua (drawSpawn)
    if (layer !== 'air' && (layer === 'farm') !== onCrop(grid, c)) continue;   // en el huerto: se dibuja después del trigo (encima de las plantas)
    S = SB * (SIZE[c.k] ?? 1);                                            // cada especie a su tamaño de verdad, al lado de las otras
    if (c.k === 'crab' && (c.s === 'hole' || c.s === 'hib')) { c.rx = null; continue; }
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
    if ((c.k === 'owl' && c.s === 'roost') || (c.k === 'frog' && (c.s === 'under' || c.s === 'hib') && frogWet(grid, c))) {   // escondidos: se ven apenas
      c.rx = null;
      const x = cam.x + (c.x + (c.ox ?? 0)) * t, y = cam.y + (c.y + (c.oy ?? 0) - c.z - (c.oz ?? 0)) * t;
      if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
      if (c.k === 'owl') { ctx.globalAlpha = 0.8; putRig(ctx, critterRig(c, c.x, c.y, c.z, timeMs, RIG), x, y + 4 * S, S, c.face ?? 1); ctx.globalAlpha = 1; continue; }   // dormido entre las hojas, esponjado
      const hib = c.s === 'hib';
      ctx.globalAlpha = hib ? 0.22 : 0.38;                               // en el fondo del agua (o enterrada en el barro, más tapada)
      put(ctx, sprite2('frog', FROG2.sit, c.face ?? 1, inkOf(c)), x, y + S, S, hib ? 2 : 0);
      ctx.globalAlpha = 1;
      if (!hib && Math.floor(timeMs / 700 + c.ph * 7) % 5 === 0) {       // burbujitas que suben
        const P = Math.max(1, Math.round(S)), k = (timeMs / 120 + c.ph * 9) % 6;
        ctx.fillStyle = 'rgba(230,245,255,0.75)'; ctx.fillRect(Math.round(x + 2 * P), Math.round(y - (4 + k) * P), P, P);
        if (k > 3) ctx.fillRect(Math.round(x - P), Math.round(y - (2 + k) * P), P, P);
      }
      continue;
    }
    const cx = c.x + (c.ox ?? 0), cy = c.y + (c.oy ?? 0), cz = c.z + (c.oz ?? 0);   // corrido si comparte lugar con otro
    if (c.rx == null || Math.abs(c.rx - cx) > 3 || Math.abs(c.ry - cy) > 3) { c.rx = cx; c.ry = cy; c.rz = cz; }
    else { c.rx += (cx - c.rx) * k; c.ry += (cy - c.ry) * k; c.rz += (cz - c.rz) * k; }
    const V = c.vt, moving = Math.abs(cx - c.rx) + Math.abs(cy - c.ry) > 0.002;
    const bob = !far && V?.injury && V.injury.sev > 0.12 && moving ? Math.max(0, Math.sin(timeMs / 110 + c.ph * 5)) * V.injury.sev * 1.6 * S : 0;   // renguea: cabecea al andar
    const x = cam.x + c.rx * t, gy = cam.y + c.ry * t, y = gy - c.rz * t + bob;
    if (x < -40 || x > vw + 40 || y < -40 || gy > vh + 40) continue;
    if (!far && V && (V.ill?.sev > 0.25 || V.injury?.sev > 0.25)) sickMark(ctx, x, y - 11 * S, S, timeMs + c.ph * 900, V);   // enfermo o lastimado: se le nota arriba
    const face = c.face ?? 1, tl = lean(c, grid, face);
    if (c.k === 'whale' || (c.k === 'stranded' && c.what === 'whale')) drawWhale(ctx, c, x, c.s === 'beached' || c.k === 'stranded' ? gy : y, SB * 1.3, timeMs, c === PICKED, dark);
    else if (c.k === 'duck') drawDuck(ctx, c, x, gy, y, S, t, timeMs);
    else if (c.k === 'frog') drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs);
    else if (c.k === 'owl') drawOwl(ctx, c, x, gy, y, S, timeMs, dark);
    else if (c.k === 'eagle' || c.k === 'vulture') {
      const eagle = c.k === 'eagle', r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);
      const perched = eagle ? c.s === 'nest' || c.s === 'eat' : !(c.s === 'soar' || c.s === 'climb' || ((c.s === 'home' || c.s === 'down') && c.rz > 0.5));
      if (!perched) shadow(ctx, x, gy, (eagle ? 7 : 8) * S, (eagle ? 1.8 : 2) * S, eagle ? 0.12 : 0.1);   // la sombra pasa por el suelo
      else if (eagle ? c.s === 'eat' : c.rz < 0.2) shadow(ctx, x, gy, (eagle ? 3 : 5) * S, (eagle ? 1 : 1.4) * S, 0.2);
      putRig(ctx, r, x, y, S, face);
    } else if (c.k === 'heron') {
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), up = (c.z ?? 0) > 0.3;
      shadow(ctx, x, gy, (up ? 5 : 4) * S, 1.2 * S, up ? 0.1 : 0.2);
      putRig(ctx, r, x, y, c.young ? S * 0.75 : S, face);
    } else if (c.k === 'swallow') {
      if (c.s === 'roost' && c.young && c.inNest) { putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, face); continue; }   // el pichón pide comida
      if (c.s !== 'roost') shadow(ctx, x, gy, 4 * S, 1.2 * S, 0.14);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, face);
    } else if (c.k === 'shark') { if (c.s === 'beached' && !c.fresh) drawStranded(ctx, c, x, gy, S, timeMs); else drawShark(ctx, c, x, y, S, timeMs); }   // varado: el mismo tiburón, fuera del agua
    else if (c.k === 'stranded') drawStranded(ctx, c, x, gy, S, timeMs);
    else if (c.k === 'anteater') {
      if (!c.young) shadow(ctx, x, gy, 8 * S, 1.8 * S, 0.22);
      RIG.slope = c.young ? 0 : Math.tan(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.slope = 0;
      putRig(ctx, r, x, y, c.young ? S * 0.7 : S, face, 0, c.mom || !c.young ? 0 : tl);   // el adulto pisa la cuesta con las patas (body.js)   // la cría, hecha un ovillo en el lomo de la madre
    } else if (c.k === 'crab') {
      const s2 = S * (c.young ? 0.6 : 1);
      shadow(ctx, x, gy, 7 * s2, 1.6 * s2, 0.2);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, s2, 1, 0, tl);    // de frente: no se da vuelta
    } else if (c.k === 'turtle') drawTurtle(ctx, c, grid, x, gy, y, S, timeMs);
    else if (c.k === 'tortoise') {
      const s2 = S * (0.34 + 0.66 * (c.sz ?? 1)) * ((c.sz ?? 1) < 0.45 ? 1.15 : 1);
      if (c.s !== 'hib') shadow(ctx, x, gy, 9 * s2, 1.8 * s2, c.rz > 0.3 ? 0.1 : 0.22);
      RIG.slope = c.rz > 0.05 ? 0 : Math.tan(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.slope = 0;
      putRig(ctx, r, x, y, s2, face, 0, c.rz > 0.05 ? 0 : tl);
    }
    else if (c.k === 'caiman') drawCaiman(ctx, c, grid, x, gy, y, S, timeMs, tl);
    else if (c.k === 'monkey') {
      if (c.young && c.mom) { if (!c.mom.carry || c.mom.gone) { c.look = c.mom.look; putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S, face); } continue; }   // la cría la dibuja la madre, sobre su lomo
      const s2 = c.young ? S * 0.75 : S;
      if (c.z < 0.25) shadow(ctx, x, gy, 4 * s2, 1.2 * s2, 0.2); else shadow(ctx, x, gy, 3 * s2, s2, 0.08);
      const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), tt = r.tilt ?? (c.z < 0.25 ? tl : 0);
      putRig(ctx, r, x, y, s2, face, 0, tt);   // trepando: parado contra el tronco
      for (const b of grid.critters) if (b.mom === c && b.young && !b.gone && c.carry) {   // la cría prendida del lomo: se mueve, se gira y se acomoda con ella
        b.look = c.look;
        const br = critterRig(b, c.rx, c.ry, c.rz, timeMs, RIG), k = c.carry;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1); if (tt) ctx.rotate(tt);
        ctx.translate((k.x - 1) * s2, (k.y - 1) * s2); ctx.rotate(k.a);
        const bs = s2 * 0.85; ctx.drawImage(br.img, Math.round(-(br.ax + 1) * bs), Math.round(-(br.ay + 1) * bs), Math.ceil(br.img.width * bs), Math.ceil(br.img.height * bs));
        ctx.restore();
      }
    } else if (c.k === 'jaguar') {
      if (c.z < 0.25) shadow(ctx, x, gy, (c.young ? 7 : 12) * S, 1.8 * S, 0.22); else shadow(ctx, x, gy, 6 * S, S, 0.08);
      if (c.ct != null && grid.tree[c.ct]) catLimb(ctx, grid, c, cam, t, SB);   // la rama que lo aguanta
      RIG.slope = Math.tan(tl); const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.slope = 0;   // el cuerpo pisa la cuesta (body.js)
      putRig(ctx, r, x, y, S, face, 0, r.tilt ?? 0);
    } else if (c.k === 'bat') {
      shadow(ctx, x, gy, 3 * S, S, 0.12);
      putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S);     // de frente
      if (c.young) continue;
      if ((c._pupAt ?? -1) !== (grid.tickNow ?? 0) >> 6) { c._pupAt = (grid.tickNow ?? 0) >> 6; c._pup = list.some(b => b.k === 'bat' && b.young && b.mom === c && !b.gone); }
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
  }
}
function drawAfter(ctx, grid, cam, vw, vh, timeMs, layer, list, far, SB) {
  const S = SB, t = TILE * cam.z;
  const now = grid.tickNow ?? 0;                                         // las que se están quemando: llamitas sobre el lomo y humo
  if (layer === 'ground') for (const c of list) {
    if (c.gone || !(c.scorch > now)) continue;
    const x = cam.x + c.x * t, y = cam.y + (c.y - (c.z ?? 0)) * t, u = Math.max(1, SB * (SIZE[c.k] ?? 1)), fl = Math.floor((timeMs + (c.ph ?? 0) * 900) / 90) % 3;
    if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
    for (const [k, col] of [[0, '#d23a4a'], [1, '#f2a65a'], [2, '#f8dc8a']]) {
      const wd = (3 - k) * u * 1.2, ht = (2.4 + fl * 0.7 - k * 0.6) * u;
      ctx.fillStyle = col; ctx.fillRect(Math.round(x - wd / 2 + ((fl + k) % 2 ? u * 0.4 : -u * 0.4)), Math.round(y - 4 * u - ht - k * u), Math.round(wd), Math.round(ht));
    }
    ctx.fillStyle = 'rgba(70,64,60,0.35)'; ctx.fillRect(Math.round(x - u + fl * u * 0.5), Math.round(y - 10 * u - fl * 2 * u), Math.round(2 * u), Math.round(2 * u));
  }
  if (layer === 'air' && !far) nests(ctx, grid, cam, t, S, vw, vh, true);   // el borde de adelante tapa a los pichones: quedan adentro
}
function nests(ctx, grid, cam, t, S, vw, vh, front) {
  for (const n of grid.swallowNests ?? []) {
    if (!n.built || n.gone) continue;
    const x = cam.x + n.x * t, y = cam.y + (n.y - n.z) * t;
    if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
    put(ctx, nestSprite(front), x, y + 6 * S, S);
  }
}
// Nido de barro de golondrina (20x9): una copa hecha de bolitas de barro pegadas en hileras, cada bolita con su luz
// arriba a la izquierda; la boca de arriba, oscura por dentro, con el borde de bolitas y alguna pluma o pajita.
// front: solo la parte de adelante (tapa a los pichones, que quedan adentro). Borde con el tono oscuro del barro.
const MUD = [[70, 52, 36], [96, 74, 50], [124, 97, 68], [152, 122, 88], [176, 148, 110]];
const nestMemo = {};
function nestSprite(front) {
  if (nestMemo[front]) return nestMemo[front];
  const W = 20, H = 9, HALF = [9.6, 10, 9.6, 9, 8.3, 7, 5.2, 3.4, 1.6], c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  for (let j = front ? 3 : 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = i - W / 2 + 0.5; if (Math.abs(dx) > HALF[j]) continue;
    let col;
    if (j === 1 && Math.abs(dx) < HALF[j] - 1.5) col = Math.abs(dx) < 4 ? [40, 30, 24] : [56, 42, 32];   // adentro, oscuro
    else {
      const row = j < 3 ? j : 3 + ((j - 3) >> 1), sh = (row & 1) * 2, pi = Math.floor((i + sh) / 3), lx = (i + sh) % 3, ly = j < 3 ? 0 : (j - 3) & 1;   // bolitas de 3x2, trabadas
      let v = 2.2 - (dx / 10) * 1.2 - j * 0.1 + (lx === 0 && ly === 0 ? 0.55 : lx === 2 && ly === 1 ? -0.55 : 0) + (j === 0 || j === 2 ? 0.4 : 0) + (hash(pi, row, 81) - 0.5) * 0.7;
      if (Math.abs(dx) > HALF[j] - 1) v -= 0.6;
      col = MUD[Math.max(0, Math.min(4, Math.round(v)))];
    }
    const o = (j * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  if (!front) { x.fillStyle = '#e8e0d0'; x.fillRect(3, 0, 1, 1); x.fillStyle = '#c8b070'; x.fillRect(15, 0, 2, 1); }   // una pluma y una pajita en el borde
  return (nestMemo[front] = outlined(c, 'rgba(11,17,34,0.8)'));
}
// Peñasco con un alero de piedra: las golondrinas de las rocas pegan el nido de barro debajo del saliente.
// Pintado como la cueva: bloques de roca redondeados, cada uno con luz arriba a la izquierda y su sombra, el alero
// con la sombra honda debajo, musgo arriba y pasto al pie. Borde con el tono oscuro de la piedra (sin negro).
const CRAG_STONE = [[66, 64, 64], [92, 90, 86], [122, 119, 112], [152, 149, 140], [182, 179, 168]];
const CRAG_MOSS = [[70, 104, 46], [96, 136, 58], [126, 166, 76]];
let cragImg = null;
function cragSprite() {
  if (cragImg) return cragImg;
  const W = 44, H = 46, LIP = 12, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  // rocas grandes (de atrás hacia adelante): el pie ancho, el cuerpo, y arriba la losa del alero que sobresale
  const ROCKS = [[22, 41, 18, 6], [11, 36, 9, 9], [33, 35, 9, 10], [21, 31, 11, 11], [14, 22, 8, 10], [29, 21, 9, 10], [22, 7, 19, 6.5], [15, 4, 8, 4]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let col = null;
    for (let k = ROCKS.length - 1; k >= 0; k--) {
      const [cx, cy, rx, ry] = ROCKS[k], nx = (i + 0.5 - cx) / rx, ny = (j + 0.5 - cy) / ry, r = nx * nx + ny * ny + (vn(i / 2.5, j / 2.5, 40 + k) - 0.5) * 0.25;
      if (r > 1 || (k === 0 && j > 44)) continue;
      const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, r))), Lt = -nx * 0.45 - ny * 0.55 + nz * 0.7;
      let v = Lt * 2.2 + 1.4 + (vn(i / 3, j / 3, 50 + k) - 0.5) * 0.9 - (r > 0.8 ? 1.3 : 0);
      if (k < 6 && j >= LIP && j <= LIP + 5) v -= (LIP + 6 - j) * 0.35;                       // la sombra debajo del alero
      if (k >= 6 && j >= LIP - 1) v = Math.min(v, 0.8);                                         // el canto de abajo de la losa
      col = CRAG_STONE[Math.max(0, Math.min(4, Math.round(v)))];
      if (ny < -0.15 && nz > 0.3 && vn(i / 3, j / 2, 60 + k) - ny * 0.35 > 0.86) col = CRAG_MOSS[Math.max(0, Math.min(2, Math.round(Lt * 2 + 1)))];
      if (hash(i, j, 70 + k) < 0.04 && r < 0.7) col = CRAG_STONE[Math.max(0, Math.round(v) - 1)];   // poros
      break;
    }
    if (!col) continue;
    const o = (j * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  for (const [a, b] of [[4, 43], [8, 44], [36, 43], [40, 44], [20, 45]]) { x.fillStyle = '#4e7a32'; x.fillRect(a, b - 1, 1, 2); x.fillStyle = '#7aa84a'; x.fillRect(a + 1, b - 2, 1, 1); }   // pastito al pie
  return (cragImg = outlined(c, 'rgba(11,17,34,0.8)'));                 // el borde: tono oscuro de la misma piedra
}
function vn(x, y, s) {                                                   // ruido suave
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), e = hash(x0 + 1, y0 + 1, s);
  return (a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + e * u) * w;
}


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

// Largo y colores de cada especie de pez (carpa, trucha, sardina, caballa, lisa): cuerpo y lomo.
const FISH_LEN = [0.7, 1.25, 0.55, 0.95, 1.05];
const FISH_COL = [['176,206,182', '34,62,66'], ['128,140,84', '36,44,22'], ['190,214,228', '40,70,110'], ['150,190,200', '30,80,96'], ['170,178,180', '60,70,78']].map(([b, k]) => [b, 0, 0, k]);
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

function drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs) {
  const air = (c.s === 'hop' || c.s === 'dive') && c.rz > 0.03;
  const i = Math.floor(c.ry ?? c.y) * grid.w + Math.floor(c.rx ?? c.x), wet = !air && (grid.lakeId?.[i] ?? -1) >= 0 && !!grid.lakeWet?.[i];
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
function drawStranded(ctx, c, x, gy, S, timeMs) {
  const shark = c.what === 'shark' || c.k === 'shark', img = sprite2(shark ? 'shark-out' : 'fish-out', shark ? SHARK2.a : FISH2.lake, c.face ?? 1, inkOf(c));
  const w = img.width * S, h = img.height * S;
  if (!c.fresh) shadow(ctx, x, gy, w * 0.42, 1.6 * S, 0.22);
  const k = Math.floor(timeMs / (shark ? 260 : 180) + c.ph * 3) % 4, hop = !c.dead && k === 1 ? (shark ? 2 : 3) * S : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(gy - h / 2 - hop));
  if (c.dead) { ctx.scale(1, -1); ctx.globalAlpha = 0.85; }
  else ctx.rotate((k === 0 ? -1 : k === 2 ? 1 : 0) * (shark ? 0.12 : 0.3));
  if (c.fresh) ctx.globalAlpha *= 0.75;
  ctx.drawImage(img, -Math.round(w / 2), -Math.round(h / 2), Math.ceil(w), Math.ceil(h));
  ctx.restore();
}
// Tiburón: de perfil bajo el agua se ve el cuerpo (oscuro, como una sombra azulada) y arriba asoma la aleta, que corta
// el agua con espuma; cuando ataca, nada más rápido y salpica.
function drawShark(ctx, c, x, y, S, timeMs) {
  const f = (c.hx ?? 1) >= 0 ? 1 : -1, hunt = c.s === 'hunt', P = S * (c.young ? 1 : 2);   // un tiburón es más largo que una persona
  const bob = Math.round(Math.sin(timeMs / 420 + c.ph) * 0.6) * P;
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG);              // la columna ondula y la aleta se echa atrás (rig-water.js)
  ctx.globalAlpha = c === PICKED ? 0.95 : 0.7;                          // el cuerpo: la silueta oscura bajo el agua
  putRig(ctx, r, x + f * P / 4, y + 2.5 * P + bob, P / 2, f);
  ctx.globalAlpha = 1;
  const fx = x + f * 2.5 * P;                                          // la aleta, arriba del agua (sobre el lomo, más cerca de la cabeza que de la cola)
  putRig(ctx, r.fin, fx, y + 0.5 * P + bob, P / 2, f);
  const ph = Math.floor(timeMs / 140 + c.ph * 5) % 3;                    // espuma en la base de la aleta y la estela
  ctx.fillStyle = 'rgba(240,248,255,0.85)';
  const px = (dx, dy, w = 1) => ctx.fillRect(Math.round(fx + dx * f * P - (f < 0 ? w * P : 0)), Math.round(y + dy * P + bob), Math.ceil(w * P), Math.ceil(P));
  px(-4, 0, 9); px(4, -1, 2);
  for (let q = 0; q < (hunt ? 5 : 3); q++) { const d = 6 + q * 3 + ((ph + q) % 3); px(-d, (q % 2 ? 1 : -1) * (0.5 + q * 0.6), 2); }
  if (hunt) { px(6, -2, 2); px(7, 1, 1); px(-2, -2, 1); }
}

// Tortuga marina: en el agua se ve el caparazón (y la cabeza cuando sube a respirar); en la playa se arrastra con las aletas.
function drawTurtle(ctx, c, grid, x, gy, y, S, timeMs) {
  const face = c.face ?? 1;
  if (c.young) { shadow(ctx, x, gy, 4 * S, 0.9 * S, 0.2); putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, S * 0.45, face); return; }
  const i = Math.floor(c.y) * grid.w + Math.floor(c.x), wet = !!(grid.lakeWet?.[i] && grid.lakes?.[grid.lakeId[i]]?.sea);
  c.dozing = (c.nap ?? 0) > (grid.tickNow ?? 0);                         // durmiendo en el fondo: se ve apagada
  const tl = wet ? 0 : lean(c, grid, face);                              // (la cuesta de la playa)
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, wet, slope: wet ? 0 : Math.tan(tl) });
  if (wet) { ctx.globalAlpha = c.dozing ? 0.45 : 0.85; putRig(ctx, r, x, y, S, face, r.img.height - (r.ay + 1)); ctx.globalAlpha = 1; return; }   // las aletas quedan bajo el agua
  shadow(ctx, x, gy, 12 * S, 1.8 * S, 0.22);
  putRig(ctx, r, x, y, S, face, 0, Math.round((c._tilt ?? 0) * 50) / 50);   // en la playa, se inclina con la pendiente
}
// Cocodrilo: en el agua se ve apenas (los ojos, la nariz y el lomo; el resto, una sombra bajo el agua); acechando, solo los
// ojos; en el fondo, casi nada. En tierra, entero, con su sombra.
function drawCaiman(ctx, c, grid, x, gy, y, S, timeMs, tl) {
  const face = c.face ?? 1, s2 = c.young ? S * 0.42 : S;
  const i = Math.floor(c.y) * grid.w + Math.floor(c.x), wet = !!grid.lakeWet?.[i] && c.s !== 'bask' && c.s !== 'nest';   // yendo a la orilla nada hundido hasta pisar tierra
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, wet, slope: wet ? 0 : Math.tan(tl) });
  if (!wet) { shadow(ctx, x, gy, 15 * s2, 2 * s2, 0.22); putRig(ctx, r, x, y, s2, face); return; }   // la cuesta la pisan las patas   // derecho (inclinado no se entiende)
  const yy = y + s2, bob = Math.round(Math.sin(timeMs / 900 + (c.ph ?? 0)) * 0.6) * s2, P = Math.max(1, Math.round(s2));
  ctx.globalAlpha = c === PICKED ? 0.8 : c.s === 'hib' ? 0.1 : c.s === 'stalk' ? 0.35 : 0.6;   // el cuerpo bajo el agua: se ve, pero apagado
  putRig(ctx, r, x, yy + bob, s2, face);
  ctx.globalAlpha = 1;
  if (c.s === 'hib') return;
  const up = c.s === 'lunge' || c.s === 'eat';                          // atacando o comiendo: sale entero del agua
  const show = c.s === 'stalk' ? 3 : up ? 12 : 5;                        // acechando: solo los ojos; flotando: cabeza, ojos y lomo
  putRig(ctx, r, x, yy + bob - (up ? 3 * s2 : 0), s2, face, r.img.height - show);
  if (!up) {                                                            // el agua que se abre alrededor (el hocico ya lo dibuja el cuerpo)
    const nx = Math.round(x + (r.nose - r.ax) * s2 * face), wy = Math.round(yy + bob);
    const moving = Math.hypot((c.x - (c._cx ?? c.x)), (c.y - (c._cy ?? c.y))) > 0.001;
    // el agua alrededor: anillos suaves que se abren despacio desde el cuerpo y se apagan (no una raya dura sobre el lomo)
    const half = 13 * s2, cxm = x - face * 3 * s2;
    for (let k = 0; k < 2; k++) {
      const q = ((timeMs / 2600 + (c.ph ?? 0) + k * 0.5) % 1);
      ctx.fillStyle = `rgba(225,240,250,${(0.32 * (1 - q)).toFixed(3)})`;
      const rx = half * (0.85 + q * 0.5), ry = (2 + q * 3) * s2, N = Math.max(12, Math.round(rx / P * 1.6));
      for (let j = 0; j < N; j++) {                                    // un anillo cortado (pedacitos de onda, como el agua de verdad)
        if ((j + k * 2) % 4 === 3) continue;
        const a = j / N * Math.PI * 2;
        ctx.fillRect(snap(cxm + Math.cos(a) * rx), snap(wy + 0.5 * P + Math.sin(a) * ry), P, P);
      }
    }
    ctx.fillStyle = 'rgba(225,240,250,0.3)';                             // donde asoma el hocico, el agua se abre un poquito
    ctx.fillRect(nx - P, wy, 2 * P, P);
    c._cx = c.x; c._cy = c.y;
    if (moving) for (let k = 1; k <= 3; k++) {                           // la estela en V, que se apaga hacia atrás
      ctx.fillStyle = `rgba(225,240,250,${(0.38 - k * 0.09).toFixed(3)})`;
      ctx.fillRect(nx - face * (k * 3 + 2) * P, wy + k * P, 2 * P, P); ctx.fillRect(nx - face * (k * 3 + 2) * P, wy - k * P, 2 * P, P);
    }
  }
  if (c.s === 'lunge' || (c.s === 'eat' && Math.floor(timeMs / 300 + c.ph * 5) % 3 === 0)) {   // el agua que salpica
    ctx.fillStyle = 'rgba(240,248,255,0.85)';
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + timeMs / 200, d = (6 + (k % 3) * 3) * s2; ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(yy - 4 * s2 + Math.sin(a) * d * 0.4), Math.ceil(s2), Math.ceil(s2)); }
  }
}
// En la arena: la boca de la cueva de cada cangrejo y los nidos de tortuga (un montículo con las huellas).
function drawShoreMarks(ctx, grid, cam, t, S, vw, vh, t2 = 0) {
  const P = Math.max(1, Math.round(S));
  for (const m of grid.claws ?? []) {                                    // los rasguños del jaguar en el tronco
    if (!grid.tree[m.i]) continue;
    const x = Math.round(cam.x + m.x * t), y = Math.round(cam.y + m.y * t);
    if (x < -10 || x > vw + 10 || y < -20 || y > vh + 20) continue;
    ctx.fillStyle = '#e8c890'; for (let k = 0; k < 2; k++) ctx.fillRect(x + (k * 2 - 1) * P, y - (9 - k) * P, P, 5 * P);   // la madera clara, a la vista
  }
  for (const c of grid.critters) {
    if (c.k === 'caiman' && c.nest && !c.nest.done && !c.gone) {          // el nido del cocodrilo: un montículo de pasto seco
      const x = Math.round(cam.x + c.nest.x * t), y = Math.round(cam.y + c.nest.y * t);
      if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 6 * P, y, 12 * P, 2 * P);
      ctx.fillStyle = '#8a7a3a'; ctx.fillRect(x - 5 * P, y - 2 * P, 10 * P, 3 * P);
      ctx.fillStyle = '#b8a45a'; ctx.fillRect(x - 4 * P, y - 3 * P, 8 * P, 2 * P); ctx.fillRect(x - 2 * P, y - 4 * P, 4 * P, P);
      ctx.fillStyle = '#d8c878'; ctx.fillRect(x - 3 * P, y - 3 * P, P, P); ctx.fillRect(x + P, y - 4 * P, P, P); ctx.fillRect(x + 3 * P, y - 2 * P, P, P);
      continue;
    }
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
    ctx.fillStyle = 'rgba(120,96,60,0.55)'; ctx.fillRect(x - 3 * P, y - P, 6 * P, 2 * P);
    if (c.plug) {                                                        // tapada con arena desde adentro
      ctx.fillStyle = '#b89a62'; ctx.fillRect(x - 2 * P, y - P, 4 * P, 2 * P); ctx.fillStyle = '#e2cc96'; ctx.fillRect(x - 2 * P, y - 2 * P, 3 * P, P);
      continue;
    }
    ctx.fillStyle = 'rgba(40,28,18,0.85)'; ctx.fillRect(x - 2 * P, y - P, 4 * P, P); ctx.fillRect(x - P, y, 2 * P, P);
    if (c.s === 'hole' && Math.floor((grid.tickNow ?? 0) / 90 + c.ph * 7) % 4 !== 0) {   // asoma los ojitos desde la cueva
      ctx.fillStyle = '#d04a3a'; ctx.fillRect(x - 2 * P, y - 3 * P, P, 2 * P); ctx.fillRect(x + P, y - 3 * P, P, 2 * P);
      ctx.fillStyle = '#141018'; ctx.fillRect(x - 2 * P, y - 4 * P, P, P); ctx.fillRect(x + P, y - 4 * P, P, P);
    }
  }
  for (const n of grid.critterState?.tortNests ?? []) {                  // el pozo tapado de la tortuga de tierra: un montoncito de tierra removida
    const x = Math.round(cam.x + n.x * t), y = Math.round(cam.y + n.y * t);
    if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
    ctx.fillStyle = 'rgba(70,46,28,0.35)'; ctx.fillRect(x - 6 * P, y, 12 * P, 2 * P); ctx.fillRect(x - 4 * P, y + 2 * P, 8 * P, P);
    ctx.fillStyle = '#7a5a3c'; ctx.fillRect(x - 5 * P, y - P, 10 * P, 2 * P); ctx.fillRect(x - 3 * P, y - 2 * P, 7 * P, P);
    ctx.fillStyle = '#94744e'; ctx.fillRect(x - 3 * P, y - 2 * P, 3 * P, P); ctx.fillRect(x + P, y - P, 2 * P, P); ctx.fillRect(x - 5 * P, y - P, P, P);
    ctx.fillStyle = '#5a402a'; ctx.fillRect(x - P, y, 2 * P, P); ctx.fillRect(x + 3 * P, y, P, P);
  }
  for (const n of grid.critterState?.turtleNests ?? []) {
    const x = Math.round(cam.x + n.x * t), y = Math.round(cam.y + n.y * t);
    if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
    ctx.fillStyle = 'rgba(150,120,70,0.5)'; ctx.fillRect(x - 5 * P, y - P, 10 * P, 2 * P); ctx.fillRect(x - 3 * P, y - 2 * P, 6 * P, P);
    ctx.fillStyle = 'rgba(110,85,50,0.45)';
    for (let k = 1; k <= 4; k++) { ctx.fillRect(x - 2 * P, y + (k * 2 + 1) * P, P, P); ctx.fillRect(x + 2 * P, y + (k * 2) * P, P, P); }   // las huellas de las aletas hacia el mar
  }
}

function drawOwl(ctx, c, x, gy, y, S, timeMs, dark) {
  const face = c.face ?? 1, perch = c.s === 'perch' || c.s === 'eat';
  const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, { ...RIG, night: (dark ?? 0) > 0.4 });
  if (!perch) shadow(ctx, x, gy, 4 * S, 1.3 * S, 0.14);
  else if (c.s === 'eat') shadow(ctx, x, gy, 3 * S, S, 0.18);
  putRig(ctx, r, x, y, S, face);
  // dónde quedaron los ojos en la pantalla (para que brillen de noche)
  c.eyes = perch && r.eyes ? r.eyes.map(([ex, ey]) => [face >= 0 ? x + (ex - r.ax) * S : x + (r.ax - ex - 1) * S, y + (ey - r.ay) * S]) : null;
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
  }
}

// Huevos de rana (una mata de bolitas de gelatina con el punto negro) y, a los pocos días, los renacuajos que nadan
// meneando la cola cerca de donde salieron. Se ven tantos como quedan en la laguna (peces y patos se comen muchos);
// en verano les salen las patas y se les acorta la cola.
function drawSpawn(ctx, grid, cam, t, vw, vh, timeMs, dt = 16) {
  const cs = grid.critterState, tick = grid.tickNow ?? 0, P = PX;
  const inView = (x, y) => x > -40 && x < vw + 40 && y > -40 && y < vh + 40;
  for (const [id, spots] of Object.entries(cs?.spawn ?? {})) spots?.forEach((sp, si) => {   // la puesta de las ranas: bolitas transparentes con el embrión adentro
    const x0 = cam.x + sp.x * t, y0 = cam.y + sp.y * t;
    if (!inView(x0, y0)) return;
    const age = (tick - sp.at) / TICKS_PER_DAY;
    for (let k = 0; k < 18; k++) {
      const a = hash(si + id * 7, k, 41) * 6.28, r = Math.sqrt(hash(si + id * 7, k, 42)) * 4;
      const ex = snap(x0 + Math.cos(a) * r * P * 1.6), ey = snap(y0 + Math.sin(a) * r * P);
      ctx.fillStyle = 'rgba(236,242,226,0.85)'; ctx.fillRect(ex - P, ey - P, 2 * P, 2 * P);
      ctx.fillStyle = age > 1.2 ? '#3a3524' : '#1c1a14'; ctx.fillRect(ex, ey, P, P);
      if (age > 1.2) ctx.fillRect(ex + (k % 2 ? P : -P), ey, P, P);       // ya se le ve la colita
    }
  });
  for (const [id, roes] of Object.entries(cs?.roe ?? {})) roes?.forEach((r, ri) => {   // huevos de peces: granitos ámbar pegados al fondo de la orilla
    const x0 = cam.x + r.x * t, y0 = cam.y + r.y * t;
    if (!inView(x0, y0)) return;
    const n = Math.min(26, 6 + r.n * 3), dark = (tick - r.at) / TICKS_PER_DAY > 1.2;
    for (let k = 0; k < n; k++) {
      const a = hash(ri + id * 5, k, 47) * 6.28, q = Math.sqrt(hash(ri + id * 5, k, 48)) * 5;
      const ex = snap(x0 + Math.cos(a) * q * P * 1.5), ey = snap(y0 + Math.sin(a) * q * P);
      ctx.fillStyle = 'rgba(244,214,140,0.75)'; ctx.fillRect(ex, ey, P, P);
      if (dark && k % 3 === 0) { ctx.fillStyle = 'rgba(40,40,30,0.8)'; ctx.fillRect(ex, ey, P, P); }   // el ojito del alevín
    }
  });
  const kk = 1 - Math.exp(-dt / 90);
  for (const c of grid.critters ?? []) {
    if (c.gone) continue;
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null) {                  // el nido de la pata: pasto seco y plumón, con los huevos
      const x0 = snap(cam.x + c.nx * t), y0 = snap(cam.y + c.ny * t);
      if (!inView(x0, y0)) continue;
      const R = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x0 + dx * P, y0 + dy * P, w * P, h * P); };
      R(-8, 0, 16, 2, 'rgba(0,0,0,0.22)');                                 // sombra
      R(-7, -2, 14, 2, '#6a4c22'); R(-8, -3, 16, 1, '#8a6830'); R(-7, -4, 14, 1, '#b08c4c');   // el borde de pasto seco
      R(-5, -4, 10, 1, '#4a3418');                                         // el hueco
      for (const [dx, dy] of [[-8, -3], [7, -3], [-6, -1], [5, -1], [-3, -4], [2, -2]]) R(dx, dy, 1, 1, '#c8a660');   // pajitas sueltas
      R(-4, -5, 2, 1, '#ece8dc'); R(3, -5, 2, 1, '#ece8dc');               // plumón
      if (c.s !== 'brood') for (let k = 0; k < Math.min(8, c.eggs); k++) {   // los huevos, apretados en el hueco (si la pata está echada encima, no se ven)
        const ex = -5 + (k % 4) * 2.5 + (k >= 4 ? 1 : 0), ey = k >= 4 ? -6 : -5;
        R(Math.round(ex), ey, 2, 2, '#d8d4b4'); R(Math.round(ex), ey, 1, 1, '#f8f6ea');
      }
      continue;
    }
    if (c.k !== 'pfish' && c.k !== 'tadpole') continue;
    if (c.rx == null || Math.abs(c.rx - c.x) > 2 || Math.abs(c.ry - c.y) > 2) { c.rx = c.x; c.ry = c.y; }
    else { c.rx += (c.x - c.rx) * kk; c.ry += (c.y - c.ry) * kk; }
    if (c.hide > 0) continue;                                             // está en el aire (saltó)
    const out = c.k === 'pfish' && (c.s === 'jump' || c.s === 'flop');    // fuera del agua: se ve entero, en el aire o coleteando en la orilla
    const x0 = snap(cam.x + c.rx * t), gy0 = snap(cam.y + c.ry * t), y0 = out ? snap(gy0 - (c.z ?? 0) * t) : gy0;
    if (!inView(x0, y0)) continue;
    const f = (out ? c.face ?? c.hx ?? 1 : c.hx ?? c.face ?? 1) >= 0 ? 1 : -1, picked = PICKED === c;
    const px = (dx, dy, w, col) => { ctx.fillStyle = col; ctx.fillRect(f > 0 ? x0 + dx * P : x0 - (dx + w) * P, y0 + dy * P, w * P, P); };
    if (c.k === 'tadpole') {
      const legs = (c.age ?? 0) >= TAD_LEGS, wag = Math.floor(timeMs / (c.s === 'flee' ? 50 : 120) + (c.ph ?? 0) * 3) % 2;
      if (picked) { px(-4, -1, 7, PICK); px(-4, 0, 7, PICK); px(-4, 1, 7, PICK); px(-3, 2, 5, PICK); }
      const tail = legs ? 3 : 4, pts = swimChain(c, c.rx, c.ry, tail + 1, P / t * 1.2, dt, c.s === 'flee', f);   // la colita sigue el camino de la cabeza, ondulando
      paintSwimmer(ctx, pts, [2, 1, 1, 1, 1].slice(0, tail + 1), cam, t, P, '#2a2a1e', null, 0);
      px(1, 0, 1, '#5a5a3e');
      if (legs) { px(-1, 2, 1, '#3a3a26'); px(1, 2, 1, '#3a3a26'); }
      continue;
    }
    const sp = c.sp ?? 0, L = grid.lakes?.[c.L], i = Math.floor(c.ry) * grid.w + Math.floor(c.rx), rank = grid.lakeRank?.[i] ?? 2;
    const deep = rank <= 1 ? 1.25 : rank === 2 ? 1 : rank === 3 ? 0.8 : 0.62, a = out ? 0.6 : 0.36 * deep;
    const len = Math.max(4, Math.round(3 + 8 * (FISH_LEN[sp] ?? 0.7) * (c.sz ?? 1))), tall = len >= 10 ? 3 : 2;
    const [br, bg, bb, bk] = FISH_COL[sp] ?? FISH_COL[0];
    const body = `rgba(${br},${Math.min(1, a * 1.9)})`, back = `rgba(${bk},${Math.min(1, a * 1.9)})`;
    const fast = c.s === 'chase' || c.s === 'flee', wag = Math.sin(timeMs / (fast ? 60 : 150) + (c.ph ?? 0) * 30) > 0 ? 1 : 0, h = Math.floor(len / 2);
    if (picked && out) { px(-h - 3, -2, len + 5, PICK); for (let r = -1; r <= tall; r++) px(-h - 3, r, len + 5, PICK); px(-h - 3, tall + 1, len + 5, PICK); }
    if (out) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x0 - h * P, gy0 + (tall + 1) * P, len * P, P); }   // la sombra en el suelo (o en el agua)
    else px(-h, tall + 1, len, `rgba(6,20,34,${a * 0.8})`);                  // su sombra en el fondo
    if (!out) {                                                              // bajo el agua: el cuerpo sigue el camino de la cabeza y colea (swimmers.js)
      const n = Math.max(4, Math.round(len / 2)), seg = (len / (n - 1)) * P / t, pts = swimChain(c, c.rx + f * h * P / t, c.ry + P / t, n, seg, dt, fast, f);
      const wd = Array.from({ length: n }, (_, i) => Math.max(1, Math.round((tall + 0.5) * Math.sin(Math.PI * (0.25 + 0.75 * (1 - i / (n - 1)))) )));
      if (picked) paintSwimmer(ctx, pts, wd.map(w => w + 2), cam, t, P, PICK, null, 3);
      paintSwimmer(ctx, pts, wd, cam, t, P, body, back, 2);
      const [ex, ey] = pts[0]; ctx.fillStyle = `rgba(10,14,10,${Math.min(1, a * 2.4)})`; ctx.fillRect(snap(cam.x + ex * t), snap(cam.y + ey * t - P), P, P);   // el ojo
      continue;
    }
    px(-h + 1, 0, len - 2, back);                                            // el lomo oscuro
    for (let r = 1; r < tall; r++) px(-h, r, len, body);
    px(-h + 1, tall, len - 3, body);
    if (sp === 1) { px(-h + 2, 1, 1, back); px(-h + 5, 2, 1, back); if (len > 11) px(-h + 8, 1, 1, back); }   // la trucha, manchada
    if (sp === 3) px(-h + 1, 1, len - 3, `rgba(232,200,90,${Math.min(1, a * 1.6)})`);   // la caballa: la raya amarilla
    if (sp === 2 && Math.sin(timeMs / 500 + (c.ph ?? 0) * 40) > 0.9) px(-h + 1, 1, len - 2, 'rgba(235,245,255,0.55)');   // la sardina: destello plateado
    px(-h - 2, wag, 2, body); px(-h - 2, tall - wag, 1, body);              // la cola se mueve
    px(h - 2, 1, 1, `rgba(10,14,10,${Math.min(1, a * 2.4)})`);              // el ojo
    if (L && Math.sin(timeMs / 900 + (c.ph ?? 0) * 50) > 0.97) px(-1, 1, 2, 'rgba(230,245,255,0.6)');   // destello
  }
}
