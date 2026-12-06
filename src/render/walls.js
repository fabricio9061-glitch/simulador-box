// Cercas, puertas, empalizadas y murallas con el arte de cerca (16 píxeles por casilla, como los árboles y las casas).
// Cada pieza se une con sus vecinas (máscara: 1 norte, 2 este, 4 sur, 8 oeste) y tiene volumen: cara con luz, lado en
// sombra, contorno oscuro y sombra en el pasto. De cerca se ordenan con los aldeanos y animales: la vaca adentro del
// corral queda detrás de la cerca de abajo y delante de la de arriba.
import { cv, memo, painter, nz } from './hd.js';

export const UP = 30, PAD = 3, WW = 16 + 2 * PAD;            // lo que sobresale por arriba de la casilla y el margen a los costados
const INK = '#2b1d13', SHADOW = 'rgba(16,24,8,0.22)';
const WOOD = { hi: '#d39d5c', lt: '#b07a44', md: '#8a5a2b', dk: '#6b4221', sh: '#4e301a' };
const STONE_INK = '#3a3631';
// Altura del piso de la pieza dentro de la casilla (de ahí se ordena con los demás).
export const GROUND = { 1: 10, 3: 10, 11: 12, 2: 13 };

function art(key, draw) {
  return memo(`WALL|${key}`, () => {
    const c = cv(WW, UP + 16), [, R0] = painter(c);
    draw((x, y, w, h, col) => R0(x + PAD, y + UP, w, h, col));
    return c;
  });
}
// rectángulo con contorno en los lados pedidos (t, r, b, l)
function box(R, x, y, w, h, col, sides = 'trbl') {
  R(x, y, w, h, col);
  if (sides.includes('t')) R(x, y - 1, w, 1, INK);
  if (sides.includes('b')) R(x, y + h, w, 1, INK);
  if (sides.includes('l')) R(x - 1, y, 1, h, INK);
  if (sides.includes('r')) R(x + w, y, 1, h, INK);
}

// ---- cerca de madera: postes con remate y dos travesaños ----
function fence(mask) {
  return art(`F|${mask}`, R => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 10;
    const rail = (x0, x1) => {
      for (const r of [2, 6]) { R(x0, r - 1, x1 - x0, 1, INK); R(x0, r, x1 - x0, 1, WOOD.lt); R(x0, r + 1, x1 - x0, 1, WOOD.dk); R(x0, r + 2, x1 - x0, 1, INK); }
      R(x0 + 1, g + 1, x1 - x0, 1, SHADOW);
    };
    if (w) rail(0, 8);
    if (e) rail(8, 16);
    const strip = (y0, y1) => { R(6, y0, 1, y1 - y0, INK); R(7, y0, 1, y1 - y0, WOOD.lt); R(8, y0, 1, y1 - y0, WOOD.dk); R(9, y0, 1, y1 - y0, INK); R(10, y0 + 6, 1, y1 - y0, SHADOW); };
    if (n) strip(-8, 6);
    if (s) strip(2, 16);
    // poste
    R(5, 0, 1, g, INK); R(9, 0, 1, g, INK); R(5, -1, 5, 1, INK);
    R(6, 0, 1, g, WOOD.lt); R(7, 0, 1, g, WOOD.md); R(8, 0, 1, g, WOOD.sh);
    R(6, 0, 2, 1, WOOD.hi);
    R(6, g, 4, 1, SHADOW); R(10, g - 1, 2, 2, SHADOW);
  });
}

// ---- puerta de madera (tablas con travesaño en Z) ----
function gate(vertical) {
  return art(`G|${vertical ? 1 : 0}`, R => {
    if (vertical) {
      R(5, -8, 1, 22, INK); R(10, -8, 1, 22, INK);
      for (let y = -8; y < 14; y++) { const seam = ((y + 8) % 4) === 3; R(6, y, 4, 1, seam ? WOOD.dk : WOOD.lt); R(9, y, 1, 1, seam ? WOOD.sh : WOOD.md); }
      R(11, -2, 1, 16, SHADOW);
      R(7, 3, 2, 2, '#e0c070');                                          // pasador
      return;
    }
    R(0, -1, 16, 1, INK); R(0, 9, 16, 1, INK);
    for (let x = 0; x < 16; x++) { const seam = x % 4 === 3; R(x, 0, 1, 9, seam ? WOOD.dk : x % 4 === 0 ? WOOD.hi : WOOD.lt); }
    R(0, 0, 16, 1, WOOD.md); R(0, 7, 16, 2, WOOD.md); R(0, 8, 16, 1, WOOD.dk);   // travesaños de arriba y abajo
    for (let k = 0; k < 13; k++) { const x = 2 + k, y = 7 - Math.round(k * 6 / 12); R(x, y, 1, 1, WOOD.dk); R(x, y - 1, 1, 1, WOOD.md); }   // la diagonal
    R(12, 3, 2, 2, '#e0c070'); R(13, 4, 1, 1, '#8a6a30');                  // pasador
    R(1, 10, 15, 2, SHADOW);
  });
}

// ---- empalizada: troncos con punta atados con soga, atalayas de madera cada tanto ----
function palisade(mask, v, tower) {
  return art(`P|${mask}|${v}|${tower ? 1 : 0}`, R => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 12, horiz = w || e || !(n || s);
    if (n || s) {                                                       // tramo norte-sur: estacas una detrás de otra
      const y0 = n ? -14 : -8, y1 = s ? 18 : 10;
      for (let y = y0; y < y1; y += 4) {
        R(7, y - 2, 2, 1, INK); R(6, y - 1, 4, 1, INK); R(7, y - 1, 2, 1, WOOD.hi);
        R(4, y, 1, 4, INK); R(11, y, 1, 4, INK);
        R(5, y, 2, 4, WOOD.lt); R(7, y, 2, 4, WOOD.md); R(9, y, 2, 4, WOOD.dk);
        R(5, y + 3, 6, 1, WOOD.sh);
      }
      R(12, y0 + 6, 2, y1 - y0 - 6, SHADOW);
    }
    if (horiz) {                                                        // tramo este-oeste: cuatro troncos con punta
      const x0 = w ? 0 : 2, x1 = e ? 16 : 14;
      for (let k = 0; k < 4; k++) {
        const x = k * 4, top = -9 + Math.floor(nz(k, v, 71) * 3);
        if (x + 4 <= x0 || x >= x1) continue;
        R(x, top + 2, 1, g - top - 2, INK);
        R(x + 1, top + 2, 1, g - top - 2, WOOD.lt); R(x + 2, top + 2, 1, g - top - 2, WOOD.md); R(x + 3, top + 2, 1, g - top - 2, WOOD.dk);
        R(x + 1, top + 1, 3, 1, WOOD.md); R(x + 1, top + 1, 1, 1, WOOD.hi); R(x + 2, top, 1, 1, WOOD.lt);   // la punta
        R(x + 1, top, 1, 1, INK); R(x + 3, top, 1, 1, INK); R(x + 2, top - 1, 1, 1, INK);
        for (let y = top + 4; y < g; y += 3) if (nz(x, y + v, 72) < 0.3) R(x + 2, y, 1, 1, WOOD.dk);   // vetas
      }
      if (!w) R(1, -6, 1, g + 6, INK);
      if (!e) R(15, -6, 1, g + 6, INK);
      for (const y of [-2, 6]) { R(x0, y, x1 - x0, 1, '#4a3424'); R(x0, y + 1, x1 - x0, 1, '#2e2018'); }   // sogas
      R(x0 + 1, g, x1 - x0, 2, SHADOW);
    }
    if (tower) {                                                        // atalaya: cuatro postes, plataforma y techo de tablas
      for (const x of [0, 13]) { R(x - 1, -18, 1, 30, INK); R(x, -18, 2, 30, WOOD.dk); R(x, -18, 1, 30, WOOD.md); R(x + 2, -18, 1, 30, INK); }
      R(-2, -16, 20, 1, INK); R(-2, -15, 20, 2, WOOD.lt); R(-2, -13, 20, 1, WOOD.dk); R(-2, -12, 20, 1, INK);
      for (let x = -1; x < 17; x += 3) R(x, -15, 1, 2, WOOD.md);
      for (let j = 0; j < 7; j++) {
        const wd = 4 + j * 3, x = 8 - wd / 2;
        R(x - 1, -27 + j, wd + 2, 1, INK); R(x, -27 + j, wd, 1, j === 6 ? WOOD.sh : j % 2 ? WOOD.md : WOOD.lt);
      }
      R(-2, -20, 20, 1, INK);
      R(4, -19, 1, 3, INK); R(11, -19, 1, 3, INK);
      R(14, 12, 4, 2, SHADOW);
    }
  });
}

// ---- muralla: revoque crema sobre zócalo de piedra, techito de tejas rojas y torres con techo cónico ----
const PL = ['#efe2c4', '#e8d9b8', '#f4ead2'], TILE_R = ['#ea8a3c', '#d9733a'], TILE_D = '#a4521f', BASE = ['#9ea3ad', '#8c919b', '#aeb3bc'];
function wall(mask, v, tower) {
  return art(`W|${mask}|${v}|${tower ? 1 : 0}`, R => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 13, horiz = w || e || !(n || s);
    const plaster = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) R(x, y, 1, 1, PL[nz(x + v * 16, y, 73) < 0.12 ? 1 : nz(x, y + v, 74) < 0.06 ? 2 : 0]); };
    const base = (x0, x1, y0) => { for (let y = y0; y < g; y++) for (let x = x0; x < x1; x++) { const row = y - y0, jx = (x + (row % 2) * 2) % 5 === 0; R(x, y, 1, 1, jx || row === 2 ? '#7c818a' : BASE[nz(x, y, 75) < 0.3 ? 1 : 0]); } };
    if (n || s) {                                                       // tramo norte-sur: desde arriba se ve el techo
      const y0 = n ? -18 : -9, y1 = s ? 18 : 6;
      R(2, y0, 1, y1 - y0, INK); R(13, y0, 1, y1 - y0, INK);
      for (let y = y0; y < y1; y++) {
        const sc = (y - y0) % 3 === 2;
        R(3, y, 5, 1, sc ? TILE_R[1] : TILE_R[0]); R(8, y, 5, 1, sc ? TILE_D : TILE_R[1]);
        R(7, y, 2, 1, TILE_D);
      }
      R(14, y0 + 6, 2, y1 - y0 - 6, SHADOW);
      if (!n) R(3, y0 - 1, 10, 1, INK);
      if (!s) { plaster(3, 6, 13, g - 3); R(3, 6, 10, 1, '#cdbf9e'); base(3, 13, g - 3); R(2, 6, 1, g - 6, INK); R(13, 6, 1, g - 6, INK); R(3, g, 10, 1, INK); }
    }
    if (horiz) {                                                        // tramo este-oeste: frente con zócalo y tejas
      const x0 = w ? 0 : 1, x1 = e ? 16 : 15;
      plaster(x0, -4, x1, g - 3); R(x0, -4, x1 - x0, 1, '#cdbf9e');
      base(x0, x1, g - 3);
      if (v % 3 === 0) { R(7, 1, 2, 4, '#3a2616'); R(7, 1, 2, 1, '#2a1a10'); }   // tronera
      for (let y = -9; y < -4; y++) for (let x = x0; x < x1; x++) {
        const row = y + 9, sc = (x + (row % 2) * 2) % 4 === 0;
        R(x, y, 1, 1, row === 0 ? TILE_D : sc ? TILE_D : TILE_R[row % 2]);
      }
      R(x0, -10, x1 - x0, 1, INK); R(x0, g, x1 - x0, 1, INK);
      if (!w) R(0, -9, 1, g + 9, INK);
      if (!e) R(15, -9, 1, g + 9, INK);
      R(x0 + 1, g + 1, x1 - x0, 2, SHADOW);
    }
    if (tower) {                                                        // torre: más alta y ancha, con ventanas y techo cónico
      R(-2, -16, 1, g + 16, INK); R(17, -16, 1, g + 16, INK);
      plaster(-1, -16, 17, g - 3); R(14, -16, 3, g + 13, '#d8c69e');
      base(-1, 17, g - 3);
      R(6, -10, 3, 4, '#3a2616'); R(6, -10, 3, 1, '#56b0d6'); R(6, 0, 3, 4, '#3a2616');
      for (let j = 0; j < 12; j++) {
        const wd = 2 + j * 1.7 | 0, x = 8 - (wd >> 1);
        R(x - 1, -29 + j, wd + 2, 1, INK);
        for (let k = 0; k < wd; k++) R(x + k, -29 + j, 1, 1, j === 11 ? TILE_D : k > wd * 0.65 ? TILE_D : (k + j) % 3 === 0 ? TILE_R[1] : TILE_R[0]);
      }
      R(-2, -17, 20, 1, INK); R(-1, g, 18, 1, INK); R(16, g + 1, 3, 2, SHADOW);
    }
  });
}

// ---- portón de muralla: arco crema, puerta de madera y frontón de tejas ----
function wallGate() {
  return art('WG', R => {
    const g = 13;
    for (let y = -6; y < g; y++) for (let x = 0; x < 16; x++) R(x, y, 1, 1, PL[nz(x, y, 76) < 0.1 ? 1 : 0]);
    R(2, -1, 12, g + 1, INK);
    for (let y = 0; y < g; y++) for (let x = 3; x < 13; x++) R(x, y, 1, 1, (x - 3) % 3 === 2 ? WOOD.dk : x === 3 ? WOOD.hi : WOOD.lt);
    R(3, 0, 10, 1, WOOD.md); R(3, 5, 10, 1, WOOD.md); R(10, 6, 2, 2, '#e0c070');
    for (let j = 0; j < 5; j++) { const wd = 4 + j * 3, x = 8 - wd / 2; R(x - 1, -12 + j, wd + 2, 1, INK); R(x, -12 + j, wd, 1, j === 4 ? TILE_D : TILE_R[j % 2]); }
    R(7, -10, 2, 2, '#56b0d6');
    R(0, -7, 16, 1, INK); R(0, g, 16, 1, INK); R(1, g + 1, 15, 2, SHADOW);
  });
}

const WALLISH = v => v === 1 || v === 2 || v === 3 || v === 11;
// El dibujo de la pieza en la casilla i (o null si no es una cerca, puerta, empalizada o muro).
export function wallArt(grid, i, kind) {
  const tx = i % grid.w, ty = (i / grid.w) | 0;
  const at = (dx, dy) => { const j = i + dy * grid.w + dx; return grid.inside(tx + dx, ty + dy) && (WALLISH(grid.built[j]) || WALLISH(grid.plan[j])); };
  const mask = (at(0, -1) ? 1 : 0) | (at(1, 0) ? 2 : 0) | (at(0, 1) ? 4 : 0) | (at(-1, 0) ? 8 : 0);
  const n = (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1) + (mask >> 3 & 1), v = (tx * 7 + ty * 13) % 6;
  if (kind === 1) return fence(mask);
  if (kind === 11) return palisade(mask, v, n <= 1 || (tx * 7 + ty * 13) % 9 === 0);
  if (kind === 2) return wall(mask, v, n <= 1 || (tx * 7 + ty * 13) % 7 === 0);
  if (kind === 3) {
    const vertical = (mask & 5) !== 0;
    const walled = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => grid.inside(tx + dx, ty + dy) && (grid.built[i + dy * grid.w + dx] === 2 || grid.plan[i + dy * grid.w + dx] === 2));
    return walled && !vertical ? wallGate() : gate(vertical);
  }
  return null;
}
// Dibuja la pieza con la esquina de la casilla en (x, y) de pantalla; t = lado de la casilla en pantalla.
export function drawWallPiece(ctx, grid, i, kind, x, y, t) {
  const a = wallArt(grid, i, kind);
  if (!a) return;
  const S = t / 16;
  ctx.drawImage(a, x - PAD * S, y - UP * S, WW * S, (UP + 16) * S);
}
