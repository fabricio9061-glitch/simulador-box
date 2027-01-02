// Cercas, puertas, empalizadas y murallas (16 píxeles por casilla, como las casas). Cada pieza se une con sus vecinas
// (máscara: 1 norte, 2 este, 4 sur, 8 oeste) y tiene volumen: lo de arriba al sol, la cara con luz y el pie húmedo y oscuro.
// De cerca se ordenan con los aldeanos y animales: la vaca adentro del corral queda detrás de la cerca de abajo y delante de
// la de arriba. Los materiales están en build-kit.js. Lo que cruza de una casilla a otra (travesaños, hiladas, sogas) cae
// siempre en las mismas filas, así no se notan las casillas.
import { settings } from '../core/settings.js?v=940';
import { Art, M, framed, made, nz } from './build-kit.js?v=940';
import { vnoise } from './noise.js';
import { stepOf, troughArt } from './troughs.js';
import { half } from './plants.js?v=940';
import { upright } from '../world/gate-swing.js?v=940';

export const UP = 30, PAD = 3, WW = 16 + 2 * PAD;            // lo que sobresale por arriba de la casilla y el margen a los costados
// Altura del piso de la pieza dentro de la casilla (de ahí se ordena con los demás).
export const GROUND = { 1: 10, 3: 10, 11: 12, 2: 13, 22: 13, 23: 13 };   // 22 y 23: el bebedero y el comedero (troughs.js)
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
// La misma cerca donde dobla: va de un lado de la casilla al otro por una curva (de p a q, con el codo en k), con el poste en el medio.
// Los puntos son del suelo: el travesaño de arriba va 8 más alto y el de abajo, 4.
function bend(p, q, k, open, v, snow) {
  return art(`B|${p}|${q}|${k}|${v}`, open, snow, (a, S) => {
    const pts = [], N = 40, at = t => [0, 1].map(j => (1 - t) * (1 - t) * p[j] + 2 * t * (1 - t) * k[j] + t * t * q[j]);
    for (let n = 0; n <= N; n++) { const [x, y] = at(n / N), [x2, y2] = at(n / N + 0.02); pts.push([Math.min(15, Math.floor(x)), Math.round(y), Math.abs(x2 - x) < Math.abs(y2 - y) * 0.7]); }
    pts.sort((m, n) => m[1] - n[1]);                                          // lo de atrás primero
    for (const [x, y, steep] of pts) S(steep ? x + 3 : x, y, 1, 1);
    for (const h of [4, 8]) for (const [x, y, steep] of pts) {
      const t = 4 + (vnoise(x / 2.4, y / 2.4 + h + v * 3, 75) > 0.66 ? -0.8 : 0);
      if (!steep || !a.has(x, y - h)) a.put(x, y - h, M.log, t); if (steep) a.put(x + 1, y - h, M.log, 1.8); else { a.put(x, y - h + 1, M.log, 1.8); a.sky(x, y - h, 1); }
    }
    const [mx, my] = at(0.5), x = Math.floor(mx) - 1, g = Math.round(my), top = g - (v % 3 === 1 ? 12 : 11);
    pole(a, x, top, g, 3); a.box(x, top, 3, 1, M.log, 4.8); a.sky(x, top, 3); a.box(x, g - 7, 3, 1, M.rope, 2.4); S(x + 2, g - 1, 4, 2);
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
    jambs(a);
  });
}
const jambs = a => { for (const x of [0, 14]) { pole(a, x, -2, 11, 2); a.box(x, -2, 2, 1, M.log, 4.8); a.sky(x, -2, 2); } };   // los dos postes del hueco
// La misma puerta mientras gira (v927): la hoja es un tablero de 9 de alto que da vueltas sobre su bisagra. step: 1 a STEPS (abierta del todo); dir: para qué lado va
// (-1 norte u oeste, 1 sur o este). Cada columna de tablas se apoya en su punto del suelo, y las de atrás van primero. Entra en un cuadro más grande porque la hoja se sale de su casilla.
const STEPS_G = 4, OX = 18, GW = 16 + 2 * OX, GH = UP + 16 + OX;
function swing(vertical, dir, step, snow) {
  return made(`GS|${vertical ? 1 : 0}|${dir}|${step}|${snow}`, () => {
    const a = new Art(GW, GH), c = document.createElement('canvas'); a.ox = OX; a.oy = UP; c.width = GW; c.height = GH;
    const x = c.getContext('2d'), th = step / STEPS_G * Math.PI / 2, cos = Math.cos(th), sin = Math.sin(th) * dir, [hx, hy, len] = vertical ? [7.5, 1, 14] : [2, 10, 13], cols = [];
    for (let s = 0; s <= len; s += 0.5) cols.push([Math.round(hx + (vertical ? sin : cos) * s), Math.round(hy + (vertical ? cos : sin) * s), s]);
    cols.sort((m, n) => m[1] - n[1]);
    const edge = Math.abs(vertical ? sin : cos) < 0.45;                       // casi de canto: se ve el grosor de las tablas
    x.fillStyle = SHADOW; for (const [X, Y] of cols) x.fillRect(X + OX + (edge ? 2 : 0), Y + UP, 1, 1);
    for (const [X, Y, s] of cols) for (let j = 1; j <= 9; j++) {
      const bar = j === 8 || j === 3 ? 4.4 : j === 7 || j === 2 ? 2 : 0, n = Math.floor(s / 4), k = bar || 3.4 + (nz(n, 4, 5) - 0.5) * 1.2 - (Math.floor(s) % 4 === 3 ? 1.5 : 0) + (j === 9 ? 1 : 0) - (j === 1 ? 0.8 : 0);
      a.put(X, Y - j, bar ? M.beam : M.wood, k); if (edge) a.put(X + 1, Y - j, bar ? M.beam : M.wood, k - 1); if (j === 9) a.sky(X, Y - j, edge ? 2 : 1);
    }
    { const [X, Y] = cols.find(q => q[2] === len - 1); a.box(X, Y - 7, edge ? 1 : 2, 2, M.iron, 4.2); }
    if (!vertical) jambs(a);
    x.drawImage(framed(a.done(snow, 7)), -1, -1); return c;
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
// shut: cuánto tapa cada hoja del portón, de 6 (cerrado) a 0.
function wallGate(snow, shut = 6) {
  return art(`WG${shut}`, 0, snow, (a, S) => {
    const g = 13; S(1, g, 15, 2); walk(a, 0, -11, 16, -8); merlons(a, 0, 16, -11); blocks(a, 0, -8, 16, g, 5, 3.7); a.add(0, -8, 16, 1, -1);
    for (let y = -5; y < g; y++) for (let x = 1; x < 15; x++) {   // el arco con la puerta de tablones
      const d = y < 2 ? Math.hypot(x + 0.5 - 8, 2 - y - 0.5) : Math.abs(x + 0.5 - 8); if (d > 6.6) continue;
      if (d > 5) { const q = y < 2 ? Math.floor(Math.atan2(2 - y, x + 0.5 - 8) * 2.6) : (y >> 2) + 9; a.put(x, y, M.stone, q & 1 ? 4.6 : 3.6); continue; }
      const q = x < 8 ? x - 3 : 12 - x; if (q >= shut) { a.cut(x, y); continue; }              // por acá se pasa: se ve lo que hay detrás
      const iron = y === 3 || y === 9; a.put(x, y, iron ? M.iron : M.wood, iron ? (x % 3 === 1 ? 4 : 1.6) : 3 - (x % 3 === 0 ? 1.2 : 0) - (y < 0 ? 1 : 0) - (y > 10 ? 0.7 : 0));
    }
    if (shut >= 6) { a.box(8, -3, 1, 16, M.dark, 0.6); a.put(7, 6, M.gold, 4); a.put(9, 6, M.gold, 4); }
  });
}

// Lo que hay trazado en una casilla, si los planos se ven: una cerca no se estira hacia un tramo escondido.
const planAt = (grid, j) => (settings.plans ? grid.plan[j] : 0);
const WALLISH = v => v === 1 || v === 2 || v === 3 || v === 11;
// Por dónde pasa la cerca de una casilla a la otra. Una cerca que dobla de a una casilla se ve en escalones: acá se busca cómo sigue
// para cada lado hasta la primera esquina, y el cruce se corre para que todo el tramo quede como una sola línea inclinada, o como
// un arco si las dos esquinas doblan para el mismo lado. Contra una puerta o una muralla cruza siempre por el medio.
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], bits = m => [0, 1, 2, 3].filter(d => m >> d & 1);
const kindAt = (grid, x, y) => { if (!grid.inside(x, y)) return 0; const j = y * grid.w + x; return WALLISH(grid.built[j]) ? grid.built[j] : WALLISH(planAt(grid, j)) ? planAt(grid, j) : 0; };
const waysAt = (grid, x, y) => { if (kindAt(grid, x, y) !== 1) return null; const d = [0, 1, 2, 3].filter(k => kindAt(grid, x + DIR[k][0], y + DIR[k][1])); return d.length === 2 ? d : null; };
function turnFrom(grid, x, y, d) {                                            // caminando hacia d: { n: casillas derechas, to: para dónde dobla (o null) }
  for (let n = 0; n < 8; n++, x += DIR[d][0], y += DIR[d][1]) { const w = waysAt(grid, x, y); if (!w) return { n, to: null }; const o = w.find(k => k !== ((d + 2) & 3)); if (o !== d) return { n, to: o }; }
  return { n: 8, to: null };
}
function crossing(grid, tx, ty, d) {                                          // el punto del lado d de la casilla, en puntos del suelo
  const across = d & 1, [fx, fy] = d === 0 || d === 3 ? [tx + DIR[d][0], ty + DIR[d][1]] : [tx, ty];   // siempre desde la casilla de arriba o de la izquierda: las dos dan lo mismo
  const mid = across ? 10 : 7.5, A = turnFrom(grid, fx, fy, across ? 3 : 0), B = turnFrom(grid, fx + (across ? 1 : 0), fy + (across ? 0 : 1), across ? 1 : 2);
  let o = mid; const low = t => (across ? t === 0 : t === 3), a = A.n * 16 + 8, b = B.n * 16 + 8, end = t => (low(t) ? 0 : 16);
  if (A.to != null && B.to != null) {
    if (low(A.to) !== low(B.to)) { if (A.n + B.n <= 4) o = end(A.to) + (end(B.to) - end(A.to)) * a / (a + b); }
    else o = mid + (low(A.to) ? -1 : 1) * (4 - 5 * Math.sin(Math.PI * a / (a + b)));
  } else if ((A.to != null && !A.n && B.n) || (B.to != null && !B.n && A.n)) o = mid + (low(A.to != null && !A.n ? A.to : B.to) ? -1 : 1) * 1.5;
  o = Math.round(o * 2) / 2;
  return d === 0 ? [o, 0] : d === 2 ? [o, 16] : d === 1 ? [16, o] : [0, o];
}
// El dibujo de la pieza en la casilla i (o null si no es una cerca, puerta, empalizada o muro).
export function wallArt(grid, i, kind, snow = 0) {
  if (kind === 22 || kind === 23) { const t = grid.troughs?.find(q => q.i === i); return troughArt(kind, stepOf(t), !!t && t.v > 0 && t.w / t.v > 0.5, snow, WW, UP + 16, PAD, UP); }
  const tx = i % grid.w, ty = (i / grid.w) | 0;
  const at = (dx, dy) => { const j = i + dy * grid.w + dx; return grid.inside(tx + dx, ty + dy) && (WALLISH(grid.built[j]) || WALLISH(planAt(grid, j))); };
  const mask = (at(0, -1) ? 1 : 0) | (at(1, 0) ? 2 : 0) | (at(0, 1) ? 4 : 0) | (at(-1, 0) ? 8 : 0);
  const n = (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1) + (mask >> 3 & 1), v = (tx * 7 + ty * 13) % 6;
  if (kind === 1 && n === 2) {
    const [p, q] = bits(mask).map(d => crossing(grid, tx, ty, d)), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], c = mask & 5 && mask & 10 ? (p[1] % 16 ? [q[0], p[1]] : [p[0], q[1]]) : m;
    return bend(p, q, [Math.round(m[0] + (c[0] - m[0]) * 0.5), Math.round(m[1] + (c[1] - m[1]) * 0.5)], mask, v % 3, snow);
  }
  if (kind === 1) return fence(mask, v % 3, snow);
  if (kind === 11) return palisade(mask, v, n <= 1 || (tx * 7 + ty * 13) % 9 === 0, snow);
  if (kind === 2) return wall(mask, v, n <= 1 || (tx * 7 + ty * 13) % 7 === 0, snow);
  if (kind === 3) {
    const vertical = upright(grid, i);
    const walled = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => grid.inside(tx + dx, ty + dy) && (grid.built[i + dy * grid.w + dx] === 2 || planAt(grid, i + dy * grid.w + dx) === 2));
    const D = grid.doors?.get(i), step = D ? Math.ceil(D.k * STEPS_G - 0.01) : 0;  // cuánto está abierta (world/gate-swing.js)
    return walled && !vertical ? wallGate(snow, [6, 5, 3, 1, 0][step]) : step ? swing(vertical, D.dir, step, snow) : gate(vertical, snow);
  }
  return null;
}
// Dibuja la pieza con la esquina de la casilla en (x, y) de pantalla; t = lado de la casilla en pantalla. De lejos, el mismo
// dibujo a la mitad.
export function drawWallPiece(ctx, grid, i, kind, x, y, t, snow = 0) {
  let a = wallArt(grid, i, kind, snow);
  if (!a) return;
  const S = t / 16; if (S < 0.9) a = half(a);
  const big = a.width > WW / (S < 0.9 ? 2 : 1), pad = big ? OX : PAD;          // la hoja abierta se sale de su casilla
  ctx.drawImage(a, x - pad * S, y - UP * S, (16 + 2 * pad) * S, (big ? GH : UP + 16) * S);
}
