// Cercas, puertas, empalizadas y murallas (16 píxeles por casilla, como las casas). Cada pieza se une con sus vecinas
// (máscara: 1 norte, 2 este, 4 sur, 8 oeste) y tiene volumen: lo de arriba al sol, la cara con luz y el pie húmedo y oscuro.
// De cerca se ordenan con los aldeanos y animales: la vaca adentro del corral queda detrás de la cerca de abajo y delante de
// la de arriba. Los materiales están en build-kit.js. Lo que cruza de una casilla a otra (travesaños, hiladas, sogas) cae
// siempre en las mismas filas, así no se notan las casillas.
import { settings } from '../core/settings.js?v=355';
import { Art, M, framed, made, nz } from './build-kit.js?v=355';
import { vnoise } from './noise.js';
import { half } from './plants.js?v=355';

export const UP = 30, PAD = 3, WW = 16 + 2 * PAD;            // lo que sobresale por arriba de la casilla y el margen a los costados
// Altura del piso de la pieza dentro de la casilla (de ahí se ordena con los demás).
export const GROUND = { 1: 10, 3: 10, 11: 12, 2: 13 };
const SHADOW = 'rgba(16,24,8,0.24)';

// Dibuja la pieza y, debajo, su sombra en el pasto. El borde solo va donde la pieza termina, no entre casillas.
function art(key, open, snow, draw, from = 0) {
  return made(`WALL|${key}|${snow}`, () => {
    const a = new Art(WW, UP + 16), shade = []; a.ox = PAD; a.oy = UP;
    draw(a, (x, y, w, h) => shade.push([x, y, w, h]));
    const src = a.done(snow, key.length), rim = framed(src), c = document.createElement('canvas'); c.width = WW; c.height = UP + 16;
    const x = c.getContext('2d'); x.fillStyle = SHADOW; for (const [X, Y, w, h] of shade) x.fillRect(X + PAD, Y + UP, w, h);
    x.drawImage(rim, -1, -1);
    if (open & 8) x.clearRect(0, 0, PAD, UP + 16); if (open & 2) x.clearRect(PAD + 16, 0, PAD, UP + 16);
    if (from) x.clearRect(0, 0, WW, UP + from);                              // el tramo sigue hacia el norte: sin borde ahí
    return c;
  });
}
// Palo parado y redondeado: luz a la izquierda, sombra a la derecha, el pie mojado.
const pole = (a, x, y0, y1, w, k = 3, r = M.log) => { for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) a.put(x + i, y, r, k + 1.2 - i / (w - 1) * 2.6 + (vnoise(i * 2 + x, y / 3.4, 7) > 0.7 ? -0.6 : 0) - (y1 - y <= 2 ? 0.9 : 0)); };

// ---- cerca de madera: postes desparejos y dos travesaños rajados a mano ----
function fence(mask, v, snow) {
  return art(`F|${mask}|${v}`, mask, snow, (a, S) => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 10;
    const rail = (x0, x1) => { for (const r of [2, 6]) for (let x = x0; x < x1; x++) { a.put(x, r, M.log, 4 + (vnoise(x / 2.4, r + v * 3, 75) > 0.66 && x > 1 && x < 14 ? -0.8 : 0)); a.sky(x, r, 1); a.put(x, r + 1, M.log, 1.8); } S(x0, g, x1 - x0, 1); };
    if (n) { for (let y = -8; y < 4; y++) { a.put(7, y, M.log, 4); a.put(8, y, M.log, 1.8); } S(10, -4, 1, 8); }
    if (w) rail(0, 8); if (e) rail(8, 16);
    if (s) { for (let y = 4; y < 16; y++) { a.put(7, y, M.log, 4); a.put(8, y, M.log, 1.8); } S(10, 6, 1, 10); }
    const top = v % 3 === 1 ? -2 : -1; pole(a, 6, top, g, 3); a.box(6, top, 3, 1, M.log, 4.8); a.sky(6, top, 3); a.box(6, 3, 3, 1, M.rope, 2.4); S(8, g - 1, 4, 2);
  });
}
// ---- puerta de tablas con travesaño en diagonal ----
function gate(vertical, snow) {
  return art(`G|${vertical ? 1 : 0}`, vertical ? 0 : 10, snow, (a, S) => {
    if (vertical) { S(10, -2, 2, 16); for (let y = -8; y < 14; y++) for (let i = 0; i < 4; i++) a.put(6 + i, y, M.wood, 4.2 - i * 0.8 - ((y + 8) % 4 === 3 ? 1.3 : 0)); a.box(6, -8, 4, 1, M.wood, 5); a.box(7, 3, 2, 2, M.iron, 4); return; }
    S(1, 10, 15, 2);
    for (let x = 0; x < 16; x++) { const n = x >> 2, t = nz(n, 2, 5) < 0.4 ? 1 : 0; for (let y = -t; y < 9; y++) a.put(x, y, M.wood, 3.4 + (nz(n, 4, 5) - 0.5) * 1.2 - (x % 4 === 3 ? 1.5 : 0) + (y === -t ? 1 : 0) - (y > 7 ? 0.8 : 0)); }
    a.box(0, 1, 16, 1, M.beam, 4.4); a.box(0, 2, 16, 1, M.beam, 2); a.box(0, 6, 16, 1, M.beam, 4.4); a.box(0, 7, 16, 1, M.beam, 2); a.line(2, 6, 13, 2, M.beam, 3.4);
    a.box(12, 3, 2, 2, M.iron, 4.4); a.put(13, 4, M.iron, 1.6); a.box(0, 2, 3, 1, M.iron, 3); a.box(0, 6, 3, 1, M.iron, 3);
  });
}

// ---- empalizada: troncos con punta, atados con soga, y atalayas de madera cada tanto ----
function stake(a, x, top, g, k = 3) {                         // un tronco de 4 con la punta sacada a hacha
  a.box(x + 1, top, 1, 1, M.rope, 4.6); a.put(x + 2, top, M.rope, 2.6); a.box(x + 1, top + 1, 2, 1, M.rope, 3.6); a.put(x + 3, top + 2, M.rope, 1.6); a.put(x, top + 2, M.rope, 4); a.sky(x + 1, top, 2);
  pole(a, x, top + 3, g, 4, k); a.box(x + 1, top + 2, 2, 1, M.rope, 3); a.add(x + 3, top + 4, 1, g - top - 4, -0.6);
}
function palisade(mask, v, tower, snow) {
  return art(`P|${mask}|${v}|${tower ? 1 : 0}`, tower ? 0 : mask, snow, (a, S) => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 12, horiz = w || e || !(n || s);
    if (n || s) { S(12, n ? -8 : -2, 2, s ? 24 : 12); for (let y = n ? -14 : -8; y < (s ? 14 : 8); y += 4) { const o = nz(y & 15, 3, 74) < 0.5 ? 0 : 1; for (let j = 0; j < 8 && y + j < (s ? 20 : g); j++) for (let i = 0; i < 6; i++) a.put(5 + o + i, y + j, M.log, 4 - i * 0.55 - (j > 5 ? 1 : 0)); a.box(6 + o, y - 2, 3, 1, M.rope, 4.4); a.box(5 + o, y - 1, 5, 1, M.rope, 3.4); a.put(10 + o, y - 1, M.rope, 1.8); a.sky(6 + o, y - 2, 3); } }   // norte-sur: estacas una detrás de otra
    if (horiz) {
      S(w ? 0 : 1, g, 16, 2);
      for (let k = 0; k < 4; k++) stake(a, k * 4, -11 + Math.floor(nz(k, v, 71) * 4), g, 3 + (nz(k, v, 72) - 0.5) * 0.9);
      for (const y of [-2, 6]) for (let x = 0; x < 16; x++) { a.put(x, y, M.rope, x % 4 === 3 ? 1.6 : x % 2 ? 3.6 : 2.8); a.put(x, y + 1, M.rope, x % 2 ? 1 : 1.8); }
    }
    if (tower) {                                              // atalaya: cuatro postes, plataforma con baranda y techo de tablas
      S(3, 12, 16, 2); a.box(2, -12, 12, 5, M.dark, 1);
      for (const x of [-1, 14]) pole(a, x, -22, g, 3, 3, M.beam); a.line(1, 10, 13, -8, M.beam, 3, 1, 2); a.line(13, 10, 1, -8, M.beam, 2, 1, 2);
      for (let x = -3; x < 19; x++) { a.put(x, -13, M.wood, 4.8); a.put(x, -12, M.wood, 3 - (x % 4 === 0 ? 1 : 0)); a.put(x, -11, M.wood, 1); } a.sky(-3, -13, 22);
      for (let x = -2; x < 19; x += 4) a.box(x, -16, 1, 3, M.wood, 3); a.box(-3, -17, 22, 1, M.wood, 4.2);
      for (let j = 0; j < 7; j++) { const hw = 2 + j * 1.55; for (let x = Math.round(8 - hw); x < Math.round(8 + hw); x++) a.roof(x, -28 + j, M.shingle, (x < 8 ? 4 : 2.4) - (j % 3 === 2 ? 1.1 : 0) - (nz(x >> 1, j / 3 | 0, 6) < 0.3 ? 0.7 : 0)); }
      a.add(-1, -21, 18, 2, -1);
    }
  });
}

// ---- muralla de piedra: sillares desparejos, camino de ronda arriba con almenas, torres y portón ----
// Las hiladas miden 4 y caen siempre en las mismas filas; las juntas van en el medio de la casilla y la piedra que cruza a la
// casilla de al lado lleva el mismo tono de los dos lados.
const CUTS = [[4, 12], [8], [2, 9], [6, 13], [5], [3, 11], [7, 14], [10]];
function blocks(a, x0, y0, x1, y1, v, k = 3.4) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const row = Math.floor((y + 33) / 4), f = (y + 33) % 4, J = CUTS[(row * 5 + v * 3 + 40) % 8], m = J.filter(j => x >= j).length, edge = m === 0 || m === J.length, id = edge ? 0.5 : nz(m + v * 7, row, 77), foot = y1 - y;
    let t = k + (id < 0.35 ? -0.7 : id > 0.7 ? 0.8 : 0) + (vnoise(x / 6, y / 5, 60 + v) - 0.5) * (x > 1 && x < 14 ? 1.2 : 0.3);
    if (f === 3) t -= nz(m, row, 78) < 0.3 && !edge ? 0.4 : 1; else if (J.includes(x)) t -= 0.9; else if (f === 0 && id > 0.6) t += 0.5;
    if (foot <= 3) t -= (4 - foot) * 0.35;
    const moss = foot <= 5 && vnoise(x / 2.2 + v * 9, y / 2, 79) > 0.72; a.put(x, y, moss ? M.leaf : M.stone, moss ? t - 0.8 : t);
  }
}
const walk = (a, x0, y0, x1, y1, k = 4) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a.roof(x, y, M.stone, k + (vnoise(x / 3, y / 2.4, 76) > 0.6 ? 0.6 : 0) - ((x + (Math.floor((y + 40) / 4) & 1) * 4) % 8 === 7 || (y + 40) % 4 === 3 ? 0.9 : 0)); };   // las losas del camino de ronda
function merlons(a, x0, x1, y) { for (let x = x0; x < x1; x++) { const q = ((x % 8) + 8) % 8; if (q > 4) continue; const low = nz(Math.floor(x / 8) & 1, y, 6) < 0.3 ? 1 : 0; for (let j = low; j < 4; j++) a.put(x, y - 4 + j, M.stone, j === low ? 4.8 : q === 4 ? 1.8 : 3.4); a.sky(x, y - 4 + low, 1); } }
function wall(mask, v, tower, snow) {
  return art(`W|${mask}|${v}|${tower ? 1 : 0}`, tower ? 0 : mask, snow, (a, S) => {
    const n = mask & 1, e = mask & 2, s = mask & 4, w = mask & 8, g = 13, horiz = w || e || !(n || s);
    if (n || s) {                                             // norte-sur: se ve desde arriba, con el parapeto a cada lado
      const y0 = n ? -18 : -10, y1 = s ? 18 : 5; S(13, y0 + 6, 3, y1 - y0 - 4);
      walk(a, 5, y0, 11, y1, 3);
      for (let y = y0; y < y1; y++) { const q = (y + 40) % 8, up = q < 5; for (const [x, k] of [[3, 0.4], [11, -0.8]]) { a.roof(x, y, M.stone, (up ? 4.4 : 2.4) + k - (q === 4 ? 1.2 : 0)); a.roof(x + 1, y, M.stone, (up ? 3.8 : 2) + k - (q === 4 ? 1.2 : 0)); } a.add(5, y, 1, 1, -1); }
      if (!s) { blocks(a, 3, 5, 13, g, v); S(4, g, 10, 2); }
    }
    if (horiz) {
      S(w ? 0 : 1, g, 16, 2); walk(a, 0, -8, 16, -5); merlons(a, 0, 16, -8); blocks(a, 0, -5, 16, g, v); a.add(0, -5, 16, 1, -1); a.add(0, -4, 16, 1, -0.5);
      if (v % 3 === 0) { a.box(7, 0, 2, 5, M.dark, 0.8); a.box(6, -1, 4, 1, M.stone, 4.8); a.put(8, 5, M.stone, 4.6); }   // tronera
    }
    if (tower) {                                              // torre: más alta y ancha
      S(5, g, 16, 2); walk(a, -2, -22, 18, -19, 4.2); merlons(a, -2, 18, -22);
      blocks(a, 0, -19, 14, g, v + 3, 3.8); for (let y = -19; y < g; y++) { for (const x of [-2, -1]) a.put(x, y, M.stone, 4 - ((y + 33) % 4 === 3 ? 1 : 0) - (g - y < 3 ? 0.8 : 0)); for (let x = 14; x < 18; x++) a.put(x, y, M.stone, 1.8 - (x > 16 ? 0.5 : 0) - ((y + 33) % 4 === 3 ? 0.8 : 0)); }
      a.add(-2, -19, 20, 1, -1.2); a.add(-2, -18, 20, 1, -0.6);
      for (const y of [-14, -1]) { a.box(7, y, 2, 5, M.dark, 0.8); a.box(6, y - 1, 4, 1, M.stone, 4.8); }
    }
  }, (mask & 1) && !(mask & 10) && !tower ? -18 : 0);
}
function wallGate(snow) {
  return art('WG', 0, snow, (a, S) => {
    const g = 13; S(1, g, 15, 2); walk(a, 0, -11, 16, -8); merlons(a, 0, 16, -11); blocks(a, 0, -8, 16, g, 5, 3.7); a.add(0, -8, 16, 1, -1);
    for (let y = -5; y < g; y++) for (let x = 1; x < 15; x++) {   // el arco con la puerta de tablones
      const d = y < 2 ? Math.hypot(x + 0.5 - 8, 2 - y - 0.5) : Math.abs(x + 0.5 - 8); if (d > 6.6) continue;
      if (d > 5) { const q = y < 2 ? Math.floor(Math.atan2(2 - y, x + 0.5 - 8) * 2.6) : (y >> 2) + 9; a.put(x, y, M.stone, q & 1 ? 4.6 : 3.6); continue; }
      const iron = y === 3 || y === 9; a.put(x, y, iron ? M.iron : M.wood, iron ? (x % 3 === 1 ? 4 : 1.6) : 3 - (x % 3 === 0 ? 1.2 : 0) - (y < 0 ? 1 : 0) - (y > 10 ? 0.7 : 0));
    }
    a.box(8, -3, 1, 16, M.dark, 0.6); a.put(7, 6, M.gold, 4); a.put(9, 6, M.gold, 4);
  });
}

// Lo que hay trazado en una casilla, si los planos se ven: una cerca no se estira hacia un tramo escondido.
const planAt = (grid, j) => (settings.plans ? grid.plan[j] : 0);
const WALLISH = v => v === 1 || v === 2 || v === 3 || v === 11;
// El dibujo de la pieza en la casilla i (o null si no es una cerca, puerta, empalizada o muro).
export function wallArt(grid, i, kind, snow = 0) {
  const tx = i % grid.w, ty = (i / grid.w) | 0;
  const at = (dx, dy) => { const j = i + dy * grid.w + dx; return grid.inside(tx + dx, ty + dy) && (WALLISH(grid.built[j]) || WALLISH(planAt(grid, j))); };
  const mask = (at(0, -1) ? 1 : 0) | (at(1, 0) ? 2 : 0) | (at(0, 1) ? 4 : 0) | (at(-1, 0) ? 8 : 0);
  const n = (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1) + (mask >> 3 & 1), v = (tx * 7 + ty * 13) % 6;
  if (kind === 1) return fence(mask, v % 3, snow);
  if (kind === 11) return palisade(mask, v, n <= 1 || (tx * 7 + ty * 13) % 9 === 0, snow);
  if (kind === 2) return wall(mask, v, n <= 1 || (tx * 7 + ty * 13) % 7 === 0, snow);
  if (kind === 3) {
    const vertical = (mask & 5) !== 0;
    const walled = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => grid.inside(tx + dx, ty + dy) && (grid.built[i + dy * grid.w + dx] === 2 || planAt(grid, i + dy * grid.w + dx) === 2));
    return walled && !vertical ? wallGate(snow) : gate(vertical, snow);
  }
  return null;
}
// Dibuja la pieza con la esquina de la casilla en (x, y) de pantalla; t = lado de la casilla en pantalla. De lejos, el mismo
// dibujo a la mitad.
export function drawWallPiece(ctx, grid, i, kind, x, y, t, snow = 0) {
  let a = wallArt(grid, i, kind, snow);
  if (!a) return;
  const S = t / 16; if (S < 0.9) a = half(a);
  ctx.drawImage(a, x - PAD * S, y - UP * S, WW * S, (UP + 16) * S);
}
