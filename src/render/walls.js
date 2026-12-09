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
      for (const r of [2, 6]) {
        R(x0, r - 1, x1 - x0, 1, INK);
        for (let x = x0; x < x1; x++) { const k = nz(x, r, 75); R(x, r, 1, 1, k < 0.12 ? WOOD.md : k > 0.85 ? WOOD.hi : WOOD.lt); R(x, r + 1, 1, 1, k < 0.2 ? WOOD.sh : WOOD.dk); }
        R(x0, r + 2, x1 - x0, 1, INK);
      }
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
    R(6, 0, 2, 1, WOOD.hi); R(8, 0, 1, 1, WOOD.md); R(7, 4, 1, 1, WOOD.dk);
    R(6, g - 2, 3, 2, WOOD.dk); R(8, g - 2, 1, 2, WOOD.sh);                   // el pie húmedo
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
        R(5, y, 1, 4, WOOD.hi); R(6, y, 1, 4, WOOD.lt); R(7, y, 2, 4, WOOD.md); R(9, y, 2, 4, WOOD.dk); if (nz(y, v, 74) < 0.4) R(8, y + 1, 1, 2, WOOD.dk);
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
        for (let y = top + 2; y < g; y++) for (let i = 1; i < 4; i++) {           // tronco redondo con corteza y el pie húmedo
          let c = i === 1 ? WOOD.lt : i === 2 ? WOOD.md : WOOD.dk;
          const b = nz(x + i, Math.floor(y / 3) + v * 5, 73); if (b < 0.08) c = i === 1 ? WOOD.md : WOOD.sh; else if (i === 1 && b > 0.9) c = WOOD.hi;
          if (g - y <= 2) c = i === 3 ? WOOD.sh : WOOD.dk;
          R(x + i, y, 1, 1, c);
        }
        R(x + 1, top + 1, 3, 1, WOOD.md); R(x + 1, top + 1, 1, 1, WOOD.hi); R(x + 2, top, 1, 1, WOOD.lt);   // la punta
        R(x + 1, top, 1, 1, INK); R(x + 3, top, 1, 1, INK); R(x + 2, top - 1, 1, 1, INK);
        for (let y = top + 4; y < g; y += 3) if (nz(x, y + v, 72) < 0.3) R(x + 2, y, 1, 1, WOOD.dk);   // vetas
      }
      if (!w) R(1, -6, 1, g + 6, INK);
      if (!e) R(15, -6, 1, g + 6, INK);
      for (const y of [-2, 6]) for (let x = x0; x < x1; x++) { R(x, y, 1, 1, x % 3 ? '#6a4c32' : '#5a4030'); R(x, y + 1, 1, 1, x % 3 ? '#42301f' : '#3a2a1e'); }   // sogas trenzadas   // sogas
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

// ---- muralla de piedra: bloques con luz y sombra, camino de ronda arriba con almenas, torres y portón ----
const ST = ['#a9a59b', '#9c988e', '#b5b1a7', '#8f8b81'], MORT = '#6a665e', TOP = ['#c3bfb4', '#b6b2a7'], FACE_D = '#5e5a53';
const flag = (x, y) => { const id = nz(Math.floor((x + 40) / 3), Math.floor((y + 40) / 2), 76); return (x + 40) % 3 === 0 ? '#aaa69c' : id < 0.4 ? TOP[1] : id > 0.85 ? '#cdc9be' : TOP[0]; };   // losas del camino de ronda
const hexLight = (c, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * (1 + k)))).toString(16).padStart(2, '0')).join('');
function stones(R, x0, y0, x1, y1, v, dark = 0) {             // bloques de 5x3 trabados, cada uno con relieve: canto de luz
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {   // arriba y a la izquierda, sombra abajo y a la derecha,
    const row = Math.floor((y + 30) / 3), yy = (y + 30) % 3, sh = row % 2 ? 2 : 0, col = Math.floor((x + 10 + sh) / 5), xx = (x + 10 + sh) % 5;   // musgo y humedad al pie
    const foot = y1 - y;
    if (yy === 2 || xx === 4) { R(x, y, 1, 1, foot <= 3 ? hexLight(MORT, -0.15) : MORT); continue; }
    const id = nz(col + v * 7, row, 77);
    let c = ST[Math.floor(id * 4)], k = (nz(x * 3 + v, y * 5, 78) - 0.5) * 0.07;
    if (yy === 0) k += xx === 0 ? 0.17 : 0.11; else if (xx === 3) k -= 0.12; else if (xx === 0) k += 0.05;
    if (id > 0.9 && yy === 1) k -= 0.1;                           // alguna piedra más hundida
    if (foot <= 3) k -= (4 - foot) * 0.06;
    c = hexLight(c, k - dark);
    if (foot <= 4 && nz(x + v * 11, y, 79) < 0.1) c = foot <= 2 ? '#5f7a38' : '#6f8a40';
    R(x, y, 1, 1, c);
  }
}
function merlons(R, x0, x1, y) {                                // almenas: dientes de 3 con hueco de 2
  for (let x = x0; x < x1; x++) {
    const k = ((x % 5) + 5) % 5;
    if (k > 2) continue;
    R(x, y - 3, 1, 3, k === 0 ? TOP[0] : k === 2 ? '#8a867c' : TOP[1]);
    R(x, y - 4, 1, 1, INK);
    if (k === 0 && x > x0) R(x - 1, y - 3, 1, 3, INK);
    if (k === 2 && x < x1 - 1) R(x + 1, y - 3, 1, 3, INK);
  }
}
function wall(mask, v, tower) {
  return art(`W2|${mask}|${v}|${tower ? 1 : 0}`, R => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 13, horiz = w || e || !(n || s);
    if (n || s) {                                                       // tramo norte-sur: desde arriba, el camino de ronda
      const y0 = n ? -18 : -10, y1 = s ? 18 : 5;
      R(2, y0, 1, y1 - y0, INK); R(13, y0, 1, y1 - y0, INK);
      for (let y = y0; y < y1; y++) for (let x = 3; x < 13; x++) {
        const edge = x === 3 || x === 4 || x === 11 || x === 12;
        R(x, y, 1, 1, edge ? (((y + 40) % 5) < 3 ? (x < 8 ? TOP[0] : '#8a867c') : MORT) : ((y + 40) % 4 === 0 ? MORT : flag(x, y)));
      }
      R(14, y0 + 6, 2, y1 - y0 - 6, SHADOW);
      if (!n) R(3, y0 - 1, 10, 1, INK);
      if (!s) { stones(R, 3, 5, 13, g, v); R(2, 5, 1, g - 5, INK); R(13, 5, 1, g - 5, INK); R(3, g, 10, 1, INK); R(4, g + 1, 10, 2, SHADOW); }
    }
    if (horiz) {                                                        // tramo este-oeste: frente de piedra, ronda y almenas
      const x0 = w ? 0 : 1, x1 = e ? 16 : 15;
      for (let y = -8; y < -5; y++) for (let x = x0; x < x1; x++) R(x, y, 1, 1, y === -6 ? '#8a867c' : flag(x, y));
      merlons(R, x0, x1, -8);
      stones(R, x0, -5, x1, g, v);
      R(x0, -5, x1 - x0, 1, FACE_D);
      if (v % 3 === 0) { R(7, 0, 2, 5, '#2f3640'); R(7, 0, 1, 1, '#4a525c'); }   // tronera
      R(x0, g, x1 - x0, 1, INK);
      if (!w) R(0, -12, 1, g + 12, INK);
      if (!e) R(15, -12, 1, g + 12, INK);
      R(x0 + 1, g + 1, x1 - x0, 2, SHADOW);
    }
    if (tower) {                                                        // torre: más alta y ancha, con troneras y almenas
      R(-2, -19, 1, g + 19, INK); R(17, -19, 1, g + 19, INK);
      for (let y = -22; y < -19; y++) for (let x = -1; x < 17; x++) R(x, y, 1, 1, y === -20 ? '#8a867c' : flag(x, y));
      merlons(R, -1, 17, -22);
      stones(R, -1, -19, 14, g, v + 3); stones(R, 14, -19, 17, g, v + 3, 0.18);
      R(-1, -19, 18, 1, FACE_D);
      R(7, -14, 2, 5, '#2f3640'); R(7, -1, 2, 5, '#2f3640');
      R(-1, g, 18, 1, INK); R(16, g + 1, 4, 2, SHADOW);
    }
  });
}
function wallGate() {
  return art('WG2', R => {
    const g = 13;
    for (let y = -11; y < -8; y++) for (let x = 0; x < 16; x++) R(x, y, 1, 1, y === -9 ? '#8a867c' : flag(x, y));
    merlons(R, 0, 16, -11);
    stones(R, 0, -8, 16, g, 5);
    R(0, -8, 16, 1, FACE_D);
    for (let y = -3; y < g; y++) for (let x = 3; x < 13; x++) {          // arco con la puerta de tablas
      const dy = y + 3, r = Math.hypot(x + 0.5 - 8, Math.max(0, 5 - dy));
      if (dy < 5 && r > 5) continue;
      const edge = (dy < 5 && r > 4.1) || x === 3 || x === 12;
      R(x, y, 1, 1, edge ? '#3a2616' : (x - 3) % 3 === 2 ? WOOD.dk : x === 4 ? WOOD.hi : WOOD.lt);
    }
    R(4, 5, 8, 1, WOOD.md); R(10, 7, 1, 2, '#e0c070');
    R(0, -15, 16, 1, INK); R(0, g, 16, 1, INK); R(1, g + 1, 15, 2, SHADOW);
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
