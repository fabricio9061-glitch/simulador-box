// Lo que levantan los enanos (world/dwarf-folk.js): la boca del túnel, la casa de piedra, el sótano de setas, la fragua y la piedra de los agravios.
// A 32 puntos por casilla, con los mismos materiales que las casas de la gente (build-kit.js). Todo es bajo, ancho y pesado: muros gordos de piedra,
// losas en el techo, dinteles enteros. A medio hacer se ven las hileras puestas hasta ahí y las piedras que esperan en el suelo.
import { Art, M, dye, framed, nz, rubble, ashlar, shakes } from './build-kit.js?v=667';
import { COST, ripeCaps } from '../world/dwarf-folk.js?v=667';

const PI = Math.PI, W = 112, H = 96, CX = 55, CY = 66, ROCK = M.stone, SLAB = M.slate, WATER = dye('#4f9fd0'), RUNE = dye('#e8a24a'), CAP = dye('#c98a54'), STEM = dye('#ecdcc0'), GRASS = M.moss;
const cache = new Map(), keep = (k, mk) => { let c = cache.get(k); if (!c) { if (cache.size > 160) cache.clear(); cache.set(k, c = mk()); } return c; };
const block = ashlar(6, 9, 31), wall = (a, x, y, u, v, k, r) => rubble(a, x, y, u, v, k, r, 11), slabs = shakes(6, 11, 41);
// Signos tallados: palitos y diagonales, nunca letras de verdad.
const SIGNS = [[[0, 0, 0, 6], [0, 1, 2, 3]], [[0, 0, 0, 6], [2, 0, 2, 6], [0, 2, 2, 4]], [[1, 0, 1, 6], [0, 1, 2, 3]], [[0, 0, 2, 3], [2, 3, 0, 6]], [[0, 0, 0, 6], [0, 0, 2, 2], [0, 3, 2, 5]], [[1, 0, 1, 6], [1, 0, 0, 2], [1, 0, 2, 2]]];
const sign = (A, x, y, i, m, t) => { for (const [a, b, c, d] of SIGNS[i % SIGNS.length]) A.line(x + a, y + b, x + c, y + d, m, t); };
const stones = (A, x, y, n) => { for (let i = 0; i < n; i++) { const X = x + (i % 3) * 8 + (i > 2 ? 4 : 0), Y = y - (i > 2 ? 5 : 0); A.box(X, Y, 7, 5, ROCK, 3); A.box(X, Y, 7, 1, ROCK, 4.4); A.box(X, Y + 4, 7, 1, ROCK, 1.6); A.box(X + 6, Y, 1, 5, ROCK, 2); } };
const lantern = (A, x, y) => { A.box(x + 1, y - 3, 1, 3, M.iron, 1.5); A.box(x - 1, y, 5, 1, M.iron, 1.5); A.box(x, y + 1, 3, 4, M.glass, 4.4); A.box(x + 1, y + 2, 1, 2, M.glass, 5); A.box(x - 1, y + 5, 5, 1, M.iron, 1.5); };

// Una casa baja: paredes de piedra gorda, techo de losas a dos aguas con pasto en la cumbrera, puerta redonda de roble con herrajes y chimenea.
// big: la casa labrada, con otro piso de ventanas en arco, una franja tallada y la cumbrera de cobre.
function homeArt(done, big = false) {
  const A = new Art(W, H), x0 = CX - 40, w = 80, foot = CY + 13, hW = big ? 33 : 20, eave = foot - hW, ridge = eave - 24, all = foot - ridge, cut = foot - all * done;
  for (let x = 0; x < w; x++) for (let y = 0; y < hW; y++) wall(A, x0 + x, eave + y, x, y, 3 - (y > hW - 4 ? 0.7 : 0) - (y < 3 ? 1.2 : 0) + (x < 6 ? 0.4 : x > w - 6 ? -0.6 : 0));
  for (const X of [0, w - 9]) for (let y = 0; y < hW; y++) for (let x = 0; x < 9; x++) block(A, x0 + X + x, eave + y, x + X, y, 3.4 - x * 0.08);
  for (let y = 0; y < 25; y++) { const v = y / 25, in1 = (1 - v) * 15, a = x0 - 4 + in1, b = x0 + w + 4 - in1; for (let x = Math.round(a); x < b; x++) slabs(A, x, ridge + y, x - a + in1, y, 3.7 - v * 0.7 - (x > b - 5 ? 0.8 : 0), SLAB); }
  for (let x = x0 + 10; x < x0 + w - 10; x++) { const h = 2 + nz(x >> 1, 4) * 3; for (let j = 0; j < h; j++) A.roof(x, ridge - 1 + j, GRASS, 4.2 - j * 0.6 + (nz(x, j) - 0.5)); }
  for (let y = 0; y < 17; y++) for (let x = 0; x < 11; x++) block(A, CX + 17 + x, ridge - 9 + y, x, y, 3.4 - x * 0.12); A.box(CX + 16, ridge - 10, 13, 2, ROCK, 4.2); A.box(CX + 19, ridge - 9, 7, 1, M.dark, 1);
  if (big) {
    for (let x = x0; x < x0 + w; x++) { A.box(x, eave + 14, 1, 1, ROCK, 1.4); A.box(x, eave + 12, 1, 2, ROCK, 4.6); }
    for (const i of [0, 1, 7, 8]) sign(A, x0 + 6 + i * 8, eave + 17, i, RUNE, 3.8);
    for (const X of [x0 + 14, x0 + 35, x0 + 56]) for (let y = -9; y <= 0; y++) for (let x = -5; x <= 5; x++) { const r = y < -4 ? Math.hypot(x, y + 4) : Math.abs(x); if (r > 5.4) continue; A.put(X + 5 + x, eave + 11 + y, r > 3.4 ? ROCK : M.glass, r > 3.4 ? 4.4 - x * 0.08 : x === 0 ? 1.4 : 3.8); }
    for (let x = x0 + 12; x < x0 + w - 12; x++) if (x < CX + 16 || x > CX + 28) { A.box(x, ridge - 1, 1, 1, M.gold, 4); A.box(x, ridge, 1, 1, M.gold, 2.4); }
    for (const X of [x0 + 11, x0 + w - 13]) { A.box(X, ridge - 5, 2, 6, M.gold, 3.6); A.box(X, ridge - 5, 1, 6, M.gold, 4.6); }
  }
  const dx = CX - 6; for (let y = -19; y <= 0; y++) for (let x = -11; x <= 11; x++) { const top = Math.hypot(x, Math.min(0, y + 9)); if (top > 11) continue; const e = y < -9 ? top : Math.abs(x); A.put(dx + x, foot + y, e > 8 ? ROCK : M.wood, e > 8 ? 4.1 - x * 0.05 - (nz(x >> 1, y >> 2, 4) > 0.7 ? 0.9 : 0) : 2.7 - (((x + 20) % 4) === 0 ? 1.1 : 0) - x * 0.04); }
  for (const y of [-14, -5]) A.box(dx - 8, foot + y, 12, 2, M.iron, 2.2); A.box(dx + 4, foot - 9, 2, 2, M.gold, 4.2);
  for (const X of [x0 + 12, x0 + 62]) { A.box(X - 2, eave + 5, 11, 9, ROCK, 4); A.box(X, eave + 7, 7, 6, M.glass, 3.6); A.box(X + 3, eave + 7, 1, 6, M.iron, 1.4); A.box(X, eave + 13, 7, 1, ROCK, 2); }
  sign(A, dx - 1, foot - 28, 2, RUNE, 4); lantern(A, dx + 14, foot - 14);
  if (done < 1) { for (let y = 0; y < cut; y++) for (let x = 0; x < W; x++) A.cut(x, y + ((x * 7 >> 4) % 3)); stones(A, x0 + 4, foot + 2, 5); A.box(x0 + 58, foot - 30, 2, 31, M.log, 3); A.box(x0 + 74, foot - 30, 2, 31, M.log, 2.4); A.box(x0 + 55, foot - 18, 24, 2, M.log, 3.6); }
  return A.done(0);
}
// La boca: un lomo de roca con un arco tallado y escalones que bajan a lo oscuro. deep: cuántas galerías; al costado, los rieles, el farol y lo que sacaron.
function gateArt(pile, food, deep) {
  const A = new Art(W, H), foot = CY + 12;
  for (let x = -44; x <= 44; x++) { const u = x / 44, h = Math.sqrt(1 - u * u) * 42 * (0.86 + 0.2 * nz(Math.floor(x / 9) + 9, 2)) + (nz(x >> 1, 7) - 0.5) * 2.5; for (let j = 0; j < h; j++) { const f = j / h; rubble(A, CX + x, foot - j, x, j, 3.2 - u * 1.1 + (f > 0.8 ? 1 : 0) - (f < 0.1 ? 1 : 0), ROCK, 23); if (f > 0.86 && nz(x >> 1, j >> 1, 9) > 0.25) A.put(CX + x, foot - j, GRASS, 3.8 - u + (nz(x, j, 1) - 0.5)); } }
  for (let y = -31; y <= 0; y++) for (let x = -19; x <= 19; x++) {      // el arco de sillares, y adentro la oscuridad con los escalones
    const top = Math.hypot(x, Math.min(0, y + 13)), e = y < -13 ? top : Math.abs(x); if (e > 18.5) continue;
    if (e > 12) { const ang = y < -13 ? Math.atan2(y + 13, x) * 9 : y; A.put(CX + x, foot + y, ROCK, 4 - x * 0.05 - (Math.abs(ang % 6) < 1 ? 1.5 : 0) + (e > 17.5 ? -1.2 : e < 13 ? -0.8 : 0)); continue; }
    const s = -y, st = Math.floor(s / 4), lit = 2.6 - st * 0.75; A.put(CX + x, foot + y, st < 4 ? ROCK : M.dark, st < 4 ? lit + (s % 4 === 3 ? 0.9 : 0) : 0.6 + (y > -20 ? 0.4 : 0));
  }
  A.box(CX - 5, foot - 37, 11, 9, ROCK, 4.3); A.box(CX - 5, foot - 29, 11, 1, ROCK, 1.6); sign(A, CX - 3, foot - 36, 1, RUNE, 4.4); sign(A, CX + 1, foot - 36, 4, RUNE, 4.4);
  for (let i = 0; i < Math.min(5, deep); i++) A.box(CX - 22 - 2, foot - 6 - i * 5, 4, 2, RUNE, 4);                       // una muesca por galería abierta
  for (const X of [-17, 15]) { A.box(CX + X, foot - 14, 3, 14, M.beam, 3); A.box(CX + X, foot - 14, 1, 14, M.beam, 4.2); } lantern(A, CX + 21, foot - 20);
  for (let y = 0; y < 9; y++) { A.box(CX - 7 - (y >> 2), foot + y, 2, 1, M.iron, 3.4); A.box(CX + 6 + (y >> 2), foot + y, 2, 1, M.iron, 3.4); if (y % 4 === 1) A.box(CX - 9 - (y >> 2), foot + y, 20 + (y >> 1), 1, M.wood, 2); }
  if (pile) stones(A, CX + 22, foot + 3, pile); if (food) { A.box(CX - 44, foot - 3, 17, 10, M.wood, 3); A.box(CX - 44, foot - 3, 17, 1, M.wood, 4.4); A.box(CX - 44, foot + 2, 17, 1, M.iron, 2); for (let i = 0; i < food; i++) { A.box(CX - 42 + i * 4, foot - 6, 3, 3, CAP, 3.6); A.box(CX - 42 + i * 4, foot - 6, 2, 1, CAP, 4.8); } }
  return A.done(0);
}
const cap = (A, x, y, g) => { const r = g >= 1 ? 4 : g > 0.6 ? 3 : 2, h = r + 2; A.box(x - 1, y - h, 2, h, STEM, 3.6); for (let j = -r + 1; j <= 0; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); A.box(x - w, y - h + j, w * 2, 1, CAP, 3.3 - j * 0.5); } A.box(x - r, y - h, r * 2, 1, STEM, 2.6); if (g >= 1) A.box(x - 2, y - h - r + 2, 2, 1, CAP, 5); };
// El sótano: un pozo revestido de piedra, con escalera, estantes de troncos y las setas a la vista (desde arriba se mira adentro). La tapa, corrida.
function cellarArt(caps, logs, done) {
  const A = new Art(W, H), R = 38, cy = CY + 2;
  for (let y = -26; y <= 26; y++) for (let x = -R - 5; x <= R + 5; x++) { const e = Math.max(Math.abs(x) / (R + 5), Math.abs(y) / 24), in1 = Math.abs(x) < R && y > -18 && y < 18; if (e > 1 || (Math.abs(x) > R + 1 && Math.abs(y) > 21)) continue; if (!in1) block(A, CX + x, cy + y, x + 60, y + 40, y > 0 ? 4 - (y > 21 ? 1.6 : 0) : 3.4); }
  const deep = Math.round(16 * done); for (let y = -18; y < 18; y++) for (let x = -R + 1; x < R; x++) { const d = y + 18; A.put(CX + x, cy + y, d < deep ? ROCK : M.soil, d < deep ? 1.9 - (nz((x + 90) / 7 | 0, d >> 2, 5) > 0.6 ? 0.6 : 0) - (d % 5 === 4 ? 0.5 : 0) : (done < 1 ? 2.6 : 1.3) + (nz(x >> 1, y >> 1, 6) > 0.7 ? 0.6 : 0)); }
  if (done < 1) { stones(A, CX - 30, cy + 28, 4); return A.done(0); }
  for (let i = 0; i < 2; i++) { const y = cy + 1 + i * 12, n = Math.max(1, Math.min(4, Math.ceil(logs / 1.5))); for (let k = 0; k < 4; k++) { if (k >= n) continue; const x = CX - 25 + k * 14; A.box(x, y, 13, 5, M.bark, 2.6); A.box(x, y, 13, 1, M.bark, 4); A.box(x, y + 4, 13, 1, M.bark, 1); A.box(x + 12, y + 1, 1, 3, M.log, 4.6); } }
  caps.forEach((g, i) => { if (g > 0.15) cap(A, CX - 19 + (i % 4) * 14, cy + 2 + (i >> 2) * 12, g); });
  for (let k = 0; k < 6; k++) A.box(CX + 31 - 1, cy - 16 + k * 5, 7, 1, M.wood, 4); A.box(CX + 29, cy - 18, 1, 30, M.wood, 3); A.box(CX + 37, cy - 18, 1, 30, M.wood, 2.4);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 52; x++) A.roof(CX - R - 2 + x, cy - 28 + y, M.wood, 3.4 - (y % 3 === 2 ? 1.3 : 0) - (y > 7 ? 1 : 0)); for (const x of [6, 42]) A.box(CX - R - 2 + x, cy - 28, 3, 9, M.iron, 2.4);
  return A.done(0);
}
// La fragua: una campana de piedra con la boca del fuego, el fuelle, el yunque adelante y las obras colgadas del tirante.
// big: la gran fragua, con un horno de cada lado, el fuelle doble y la chimenea coronada.
function forgeArt(hot, hung, done, big = false) {
  const A = new Art(W, H), foot = CY + 6, h = 52, cut = foot - h * done, lit = done >= 1;
  for (let j = 0; j < h; j++) { const v = j / h, hw = v < 0.42 ? 30 : v < 0.62 ? 30 - (v - 0.42) * 85 : 13 - (v - 0.62) * 5; for (let x = -Math.round(hw); x <= hw; x++) block(A, CX + x, foot - j, x + 40, 60 - j, 3.2 - x / hw * 0.8 - (j < 4 ? 0.8 : 0) + (v > 0.95 ? 0.9 : 0)); }
  A.box(CX - 33, foot - 23, 66, 3, ROCK, 4.4); A.box(CX - 33, foot - 20, 66, 1, ROCK, 1.4); A.box(CX - 8, foot - h - 1, 16, 2, M.dark, 1);
  for (let y = -17; y <= -1; y++) for (let x = -13; x <= 13; x++) { if (Math.hypot(x, Math.min(0, y + 7)) > 13 && y < -7) continue; const r = Math.hypot(x / 12, (y + 3) / 11); A.put(CX + x, foot + y, lit && r < 0.85 && y > -13 ? M.fire : M.dark, lit && r < 0.85 && y > -13 ? (hot ? 5.2 : 3.4) - r * 3.4 + (nz(x >> 1, y >> 1, 4 + hot) - 0.5) * 1.6 : 0.8); }
  if (big) {
    for (const s of [-1, 1]) { for (let j = 0; j < 33; j++) for (let x = 0; x < 15; x++) { const X = s < 0 ? CX - 45 + x : CX + 31 + x; if (j > 26 && (x < j - 26 || x > 14 - (j - 26))) continue; block(A, X, foot - j, x + 7, 60 - j, 3.4 - x * 0.05 - (s > 0 ? 0.5 : 0) - (j < 3 ? 0.8 : 0)); }
      const X = s < 0 ? CX - 38 : CX + 38; for (let y = -10; y <= -1; y++) for (let x = -4; x <= 4; x++) if (y > -7 || Math.abs(x) < 3) A.put(X + x, foot + y, M.fire, (hot ? 5 : 3.2) - Math.hypot(x, y + 3) * 0.45); A.box(X - 7, foot - 14, 15, 2, M.gold, 3.8); A.box(X - 3, foot - 38, 7, 6, ROCK, 3.6); A.box(X - 3, foot - 38, 7, 1, ROCK, 4.8); }
    A.box(CX - 15, foot - h + 3, 31, 3, M.gold, 3.8); A.box(CX - 15, foot - h + 5, 31, 1, M.gold, 2);
  }
  A.box(CX - 13, foot - 2, 27, 2, M.coal, 2.6); if (lit) for (let k = 0; k < 9; k++) A.put(CX - 12 + k * 3, foot - 2, M.fire, 3.6);
  A.box(CX + 20, foot - 12, 15, 12, M.beam, 2.4); for (let k = 0; k < 4; k++) A.box(CX + 21, foot - 11 + k * 3, 13, 1, M.wood, 4);        // el fuelle
  const ay = foot + 4; A.box(CX - 27, ay + 5, 9, 7, M.log, 2.8); A.box(CX - 27, ay + 5, 9, 1, M.log, 4.4); A.box(CX - 30, ay, 15, 3, M.iron, 3.4); A.box(CX - 30, ay, 15, 1, M.iron, 5); A.box(CX - 34, ay, 4, 2, M.iron, 3.8); A.box(CX - 26, ay + 3, 7, 2, M.iron, 2);   // el yunque
  for (let i = 0; i < hung; i++) { const x = CX - 27 + i * 9; A.box(x + 2, foot - 19, 1, 3, M.rope, 3); if (i % 3 === 0) { A.box(x, foot - 16, 5, 4, M.iron, 4); A.box(x, foot - 12, 5, 1, M.gold, 4); } else if (i % 3 === 1) { A.box(x + 2, foot - 16, 1, 8, M.wood, 4); A.box(x, foot - 16, 5, 3, M.iron, 4.2); } else { A.box(x + 1, foot - 16, 4, 4, M.gold, 4); A.box(x + 2, foot - 12, 2, 2, M.gold, 2.6); } }
  sign(A, CX - 5, foot - 34, 0, RUNE, 4.4); sign(A, CX, foot - 34, 3, RUNE, 4.4); sign(A, CX + 5, foot - 34, 5, RUNE, 4.4);
  if (done < 1) { for (let y = 0; y < cut; y++) for (let x = 0; x < W; x++) A.cut(x, y + ((x * 5 >> 4) % 3)); stones(A, CX + 14, foot + 6, 4); }
  return A.done(0);
}
// La piedra: una laja parada, con una hilera de signos por cada cosa tallada.
function steleArt(cut, done) {
  const A = new Art(W, H), foot = CY + 7, h = 46 * done; for (let x = -15; x <= 15; x++) for (let y = 0; y < 5; y++) if ((x / 15.5) ** 2 + ((y - 2) / 3.2) ** 2 < 1.1) A.put(CX + x, foot - 1 + y, M.cobble, 2.8 - x * 0.05 - y * 0.2);
  for (let j = 0; j < h; j++) { const v = j / 46, hw = 11.5 - v * 1.5 - (v > 0.82 ? ((v - 0.82) / 0.18) ** 2 * 7 : 0), lean = Math.round(v * 1.5); for (let x = -Math.round(hw); x <= hw; x++) A.put(CX + x + lean, foot - j, SLAB, 3.2 - x / 11 * 0.8 + (nz(x >> 2, j >> 2, 3) - 0.5) * 0.9 + (x < -hw + 1.2 ? 0.9 : x > hw - 1.5 ? -1 : 0) + (v > 0.94 ? 0.8 : 0)); }
  if (done >= 1) { sign(A, CX, foot - 42, 5, RUNE, 5); for (let i = 0; i < Math.min(12, cut); i++) sign(A, CX - 7 + (i % 4) * 5, foot - 32 + Math.floor(i / 4) * 9, i * 5 + 1, RUNE, 4.2); }
  return A.done(0);
}
// La ciudad: un pozo de sillares con pisos que bajan. Al fondo se ve la pared de cada piso con sus puertas, escaleras de uno a otro y la plaza de abajo.
// Crece con cada piso (deep), y cada uno trae lo suyo: 2 el agua, 3 el gran salón con su arco y las columnas, 4 las runas prendidas y la estatua.
const DW = 236, DH = 164, DX = 117, FOOT = 146, door = (A, x, foot, lit, k = 0) => { for (let y = -11; y <= 0; y++) for (let i = -6; i <= 6; i++) { const r = y < -5 ? Math.hypot(i, y + 5) : Math.abs(i); if (r > 6.4) continue; A.put(x + i, foot + y, r > 4.4 ? ROCK : lit ? M.glass : k % 3 === 2 ? M.dark : M.wood, r > 4.4 ? 4.6 - i * 0.05 : lit ? 4 - (y < -7 ? 0.8 : 0) - (Math.abs(i) > 3 ? 1 : 0) : 2.6 - (i % 3 === 0 ? 0.9 : 0)); } };
function deepArt(n, lit, done) {
  const A = new Art(DW, DH), f = done < 1, wall1 = 19, terr = 7, plaza = 32, hs = [54, 72, 88, 104], half = hs[n - 1], tall = n * (wall1 + terr) + plaza - terr, top = FOOT - tall, rnd = (x, y, hw, y0, y1) => { const cx = Math.max(0, Math.abs(x - DX) - (hw - 12)), cy = y < y0 + 9 ? y0 + 9 - y : y > y1 - 12 ? y - (y1 - 12) : 0; return Math.hypot(cx / 12, cy / (y < y0 + 9 ? 9 : 12)) <= 1; };
  for (let y = top - 6; y <= FOOT + 7; y++) for (let x = DX - half - 8; x <= DX + half + 8; x++) if (rnd(x, y, half + 8, top - 6, FOOT + 7)) block(A, x, y, x + 90, y + 40, (y > FOOT ? 4.1 - (y > FOOT + 4 ? 1.7 : 0) : 3.7) - (x > DX + half + 5 ? 0.8 : 0));
  for (let y = top; y <= FOOT; y++) for (let x = DX - half; x <= DX + half; x++) {
    if (!rnd(x, y, half, top, FOOT)) continue; const d = y - top, side = half - Math.abs(x - DX), at = Math.floor(d / (wall1 + terr)), lvl = Math.min(n, at + 1), dark = 0.28 * (lvl - 1);
    if (f && d > 6 + done * 40) { A.put(x, y, M.soil, 2.4 + (nz(x >> 2, y >> 2, 6) > 0.7 ? 0.7 : 0) + (nz(x >> 1, y >> 1, 8) > 0.86 ? 0.8 : 0) - (side < 8 ? 0.9 : 0)); continue; }
    let k = 0; for (; k < n - 1 && side >= (k + 1) * 11 && d >= (k + 1) * (wall1 + terr); ) k++;                          // en qué piso cae este punto
    const inSide = side - k * 11, inD = d - k * (wall1 + terr), shade = 0.5 * k, sh = shade + (x < DX && inSide < 15 ? 0.9 - Math.max(0, inSide - 9) * 0.12 : 0) + (inD > wall1 && inD < wall1 + 3 ? 0.6 : 0);   // sh: la sombra que echan el borde de la izquierda y cada pared
    if (inD < wall1 && (inSide >= 4 || k === 0 || true)) { if (inSide < 5 && k) A.put(x, y, M.cobble, 3.1 - shade); else block(A, x, y, x + k * 31, inD, 3 - shade - (inD < 3 ? 0.9 : 0) - inD * 0.02 + (inSide < 5 ? (x < DX ? -0.9 : 0.4) : 0)); }
    else if (inSide < 5) block(A, x, y, y, x + 40, (x < DX ? 1.7 : 2.9) - shade);                                        // las paredes de los costados
    else { const path = nz(x >> 2, y >> 1, 12 + k); A.put(x, y, M.cobble, 3.3 - sh - (path < 0.2 ? 0.6 : path > 0.85 ? 0.5 : 0) - (inD === wall1 ? 1.3 : 0)); if (k < n - 1 && inD === wall1 + terr - 1) A.put(x, y, ROCK, 4.8 - shade); else if (k < n - 1 && inSide === 10) A.put(x, y, ROCK, (x < DX ? 3.6 : 4.2) - shade); }
  }
  if (f) { stones(A, DX - 40, FOOT - 6, 6); const cx = DX + 34; A.box(cx, top - 24, 3, 50, M.log, 3.2); A.box(cx - 30, top - 24, 34, 3, M.log, 4); A.line(cx, top - 10, cx - 14, top - 22, M.log, 2.4, 2, 1); A.box(cx - 27, top - 21, 1, 30, M.rope, 3); A.box(cx - 33, top + 8, 13, 8, ROCK, 3.8); A.box(cx - 33, top + 8, 13, 1, ROCK, 5); return A.done(0); }
  let m = 0; const L = [...Array(n).keys()];
  for (const k of L) {
    const foot = top + k * (wall1 + terr) + wall1 - 1, w = half - k * 11 - 18, hall = n >= 3 && k === n - 1, c = Math.max(2, Math.floor(w * 2 / 32)); if (hall) continue;
    for (let i = 0; i < c; i++) { const x = Math.round(DX - w + (i + 0.5) * w * 2 / c); if (k === 0 && Math.abs(x - DX) < 9 && n < 2) continue; door(A, x, foot, m < lit * 2, m); m++; if (i < c - 1) { const X = Math.round(x + w / c); A.box(X - 2, foot - 11, 5, 6, ROCK, 4.2); A.box(X - 1, foot - 10, 3, 4, m <= lit * 2 ? M.glass : M.dark, m <= lit * 2 ? 4 : 1); } }
  }
  for (let k = 0; k < n; k++) {                                            // escaleras de un piso al otro, una de cada lado
    const s = k % 2 ? 1 : -1, y0 = top + k * (wall1 + terr) - (k ? 1 : 5), x0 = DX + s * (half - k * 11 - 12);
    for (let i = 0; i < wall1 + 4; i++) { const x = x0 - s * Math.floor(i * 0.55), y = y0 + i; A.box(x - 4, y, 9, 1, ROCK, i % 3 === 0 ? 5 : i % 3 === 1 ? 3.6 : 2.2); A.put(x - 5, y, M.dark, 1.4); A.put(x + 5, y, M.dark, 1.4); }
  }
  const pf = FOOT - 4, y0 = top + (n - 1) * (wall1 + terr) + wall1, in1 = half - (n - 1) * 11 - 6;
  if (n >= 3) {                                                            // el gran salón
    const fy = y0 - 1; for (let y = -24; y <= 0; y++) for (let x = -19; x <= 19; x++) { const r = y < -9 ? Math.hypot(x, (y + 9) * 1.2) : Math.abs(x); if (r > 19) continue; const ang = y < -9 ? Math.atan2(y + 9, x) * 9 : y; A.put(DX + x, fy + y, r > 14 ? ROCK : r > 12.5 ? M.gold : M.glass, r > 14 ? 4.6 - x * 0.02 - (Math.abs(ang % 5) < 1 ? 1.4 : 0) : r > 12.5 ? 3.6 : 3.4 + (y + 12) * 0.08 - Math.abs(x) * 0.05); }
    for (const x of [-9, -4, 3, 8]) { A.box(DX + x, fy - 15, 2, 15, M.beam, 2); A.box(DX + x, fy - 15, 1, 15, M.beam, 3); }
    for (const s of [-1, 1]) for (const q of [28, 42]) { if (q > in1 - 4) continue; const x = DX + s * q; A.box(x - 2, fy - 16, 5, 17, ROCK, 4); A.box(x - 2, fy - 16, 1, 17, ROCK, 5); A.box(x + 2, fy - 16, 1, 17, ROCK, 2.4); A.box(x - 3, fy - 17, 7, 2, ROCK, 5); A.box(x - 3, fy, 7, 2, ROCK, 4.6); }
  }
  if (n >= 2) {                                                            // el agua: baja por la pared, cruza la plaza y junta en una pileta
    const x = DX + in1 - 9, yt = top + (n - 2) * (wall1 + terr) + wall1 + 2; for (let y = yt; y < pf - 8; y++) for (let i = 0; i < 4; i++) A.put(x + i, y, WATER, 3.4 + ((y + i * 3) % 5 === 0 ? 1.4 : 0) - (i === 3 ? 0.8 : 0)); A.box(x - 2, yt - 3, 8, 3, ROCK, 4.8);
    for (let y = -6; y <= 6; y++) for (let i = -15; i <= 15; i++) { const r = Math.hypot(i / 15, y / 6); if (r > 1) continue; A.put(x - 7 + i, pf - 7 + y, r > 0.78 ? ROCK : WATER, r > 0.78 ? 4.6 - y * 0.12 : 3 + (nz(i >> 2, y, 5) > 0.72 ? 1.2 : 0)); }
  }
  if (n >= 4) { const x = DX - 14, y = pf - 3; A.box(x - 8, y - 3, 17, 6, ROCK, 4.4); A.box(x - 8, y + 2, 17, 1, ROCK, 2); A.box(x - 4, y - 13, 9, 10, M.gold, 3.4); A.box(x - 4, y - 13, 2, 10, M.gold, 4.6); A.box(x - 3, y - 19, 7, 6, M.gold, 4); A.box(x - 3, y - 15, 7, 5, M.gold, 2.6); A.box(x - 4, y - 21, 9, 2, M.gold, 4.8); A.box(x + 6, y - 20, 2, 17, M.iron, 4); A.box(x + 3, y - 23, 8, 4, M.iron, 4.4); }   // el primero que bajó, con su martillo
  else { A.box(DX - 22, pf - 5, 13, 3, M.wood, 4); A.box(DX - 22, pf - 2, 13, 1, M.wood, 2); A.box(DX - 20, pf - 1, 2, 3, M.wood, 2.4); A.box(DX - 13, pf - 1, 2, 3, M.wood, 2.4); }
  if (n >= 4) for (let i = 0; i < 15; i++) { sign(A, DX - half - 2 + Math.round(i * (half * 2) / 14), FOOT + 1, i, RUNE, 5); if (i % 2) sign(A, DX - half + 8 + Math.round(i * (half * 2 - 18) / 14), top - 6, i + 2, RUNE, 5); }
  for (const s of [-1, 1]) { const x = DX + s * (half + 3); A.box(x - 4, top - 13, 9, 15, ROCK, 3.8); A.box(x - 4, top - 13, 2, 15, ROCK, 4.8); A.box(x - 5, top - 14, 11, 2, ROCK, 5); A.box(x - 2, top - 14, 5, 1, M.dark, 1); }   // los respiraderos
  for (let i = -9; i <= 9; i++) for (let y = 0; y < 9; y++) A.put(DX + i, FOOT - 1 + y, ROCK, y % 3 === 0 ? 5 : y % 3 === 1 ? 3.8 : 2.6);   // la escalera de adelante, por donde entran
  return A.done(0);
}
const lv = g => (g >= 1 ? 1 : g < 0.2 ? 0.1 : g < 0.65 ? 0.5 : 0.8);
const BIG = { bighome: 'home', bigforge: 'forge' };
const kindOf = st => (st.deep || st.of === 'deep1' || st.of === 'city' ? 'deep' : st.kind === 'work' ? BIG[st.of] ?? st.of : st.gate ? 'gate' : st.kind === 'hut' ? 'home' : st.kind);
export function dwarfArt(st, inv = null, extra = {}) {
  const half = st.kind === 'work', k = kindOf(st), done = half ? Math.max(0.12, st.parts / COST[st.of] * 0.95) : 1, d = done.toFixed(2);
  if (k === 'deep') { const n = st.deep ?? (st.of === 'city' ? 4 : 1), l = Math.min(6, st.lit ?? 0); return keep('d' + d + n + '.' + l, () => deepArt(n, l, done)); }
  const big = (st.level ?? 1) > 1 || !!BIG[st.of]; if (k === 'home') return keep('h' + d + big, () => homeArt(done, big));
  if (k === 'cellar') { const C = half ? [] : (st.caps ?? []).map(lv), L = Math.ceil(st.logs ?? 0); return keep('c' + d + C.join() + L, () => cellarArt(C, L, done)); }
  if (k === 'forge') { const hot = (st.hot ?? 0) > 0.3 ? 1 : 0, n = Math.min(6, extra.hoard ?? 0); return keep('f' + d + hot + n + big, () => forgeArt(hot, n, done, big)); }
  if (k === 'stele') { const c = Math.min(12, (st.cut ?? 0) + (st.wise ?? 0)); return keep('s' + d + c, () => steleArt(c, done)); }
  const p = Math.min(5, Math.ceil((inv?.items?.stone ?? 0) / 8)), f = Math.min(4, Math.ceil((inv?.items?.shroom ?? 0) / 5)), g = st.depth ?? 1; return keep(`g${p}.${f}.${g}`, () => gateArt(p, f, g));
}
export const dwarfIcon = k => k === 'deep' ? framed(dwarfArt({ kind: 'hut', deep: 3, lit: 4 })) : k === 'yard' ? framed(dwarfArt({ kind: 'hut', deep: 1, lit: 2 })) : k === 'city' ? framed(dwarfArt({ kind: 'hut', deep: 4, lit: 4 })) : k === 'bighome' ? framed(dwarfArt({ kind: 'hut', level: 2 })) : k === 'bigforge' ? framed(dwarfArt({ kind: 'forge', level: 2, hot: 1 }, null, { hoard: 4 })) : framed(dwarfArt(k === 'half' ? { kind: 'work', of: 'home', parts: 5 } : k === 'cellar' ? { kind: 'cellar', caps: [1, 1, 0.7, 1, 1, 1, 0.7, 1], logs: 6 } : k === 'gate' ? { gate: true, depth: 2 } : k === 'home' ? { kind: 'hut' } : { kind: k, hot: 1, cut: 9 }, { items: { shroom: 12, stone: 20 } }, { hoard: 5 }));

// Andamio y piedras al pie de lo que están agrandando.
function scaffold(up) { const n = Math.min(6, 1 + up.have - up.parts), h = Math.round(20 + up.parts / COST[up.of] * 34); return keep(`up${n}.${h}`, () => { const A = new Art(W, H), foot = CY + 13; for (const x of [CX - 46, CX - 34]) { A.box(x, foot - h, 2, h, M.log, 3.4); A.box(x + 1, foot - h, 1, h, M.log, 2); } for (let y = foot - h + 3; y < foot - 4; y += 15) A.box(CX - 50, y, 22, 2, M.wood, 4); A.line(CX - 45, foot - 3, CX - 34, foot - 17, M.log, 2.6, 2, 1); stones(A, CX - 40, foot + 4, Math.max(1, n)); return A.done(0); }); }
function drawDeep(ctx, x, y, t, st, sel, timeMs) {
  const S = t / 32, art = dwarfArt(st), f = framed(art, sel), oy = y + 0.45 * t; ctx.drawImage(f, x - (DX + 1) * S, oy - (FOOT + 1) * S, f.width * S, f.height * S);
  if (st.kind === 'work') return; const n = st.deep, half = [54, 72, 88, 104][n - 1], tall = n * 26 + 25;
  if (n >= 4) for (let i = 0; i < 15; i++) { const b = 0.2 + Math.sin(timeMs / 700 + i * 1.3) * 0.14; ctx.fillStyle = `rgba(255,206,120,${b})`; ctx.beginPath(); ctx.arc(x + (-half - 1 + i * half * 2 / 14) * S, oy + 4 * S, 4.5 * S, 0, PI * 2); ctx.fill(); }   // las runas del borde respiran
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { if (!st.lit) break; const v = (timeMs / 3800 + i / 3 + (s > 0 ? 0.17 : 0)) % 1; ctx.fillStyle = `rgba(200,204,214,${0.24 * (1 - v)})`; ctx.beginPath(); ctx.arc(x + (s * (half + 3) + Math.sin(v * 4 + i) * 3) * S, oy - (tall + 15 + v * 22) * S, (2 + v * 5) * S, 0, PI * 2); ctx.fill(); }   // el aire de abajo sale por los respiraderos
  if (st.up) { const u = framed(scaffold(st.up)); ctx.drawImage(u, x - (CX + 1 - half) * S, oy - (CY + 12) * S, u.width * S, u.height * S); }
}
const WIDE = { home: 42, cellar: 40, forge: 31, stele: 13, gate: 44 };
export function drawDwarf(ctx, x, y, t, st, inv, sel, timeMs, tick, hoard = 0) {
  const S = t / 32, deep = kindOf(st) === 'deep'; if (deep) { drawDeep(ctx, x, y, t, st, sel, timeMs); return; } const f = framed(dwarfArt(st, inv, { hoard }), sel), k = kindOf(st), r = WIDE[k], y0 = y + 0.35 * t;
  if (k !== 'cellar') { ctx.fillStyle = 'rgba(40,46,92,0.24)'; ctx.beginPath(); ctx.ellipse(x + 8 * S, y0 + (k === 'home' ? 12 : 5) * S, r * 1.05 * S, r * 0.4 * S, 0, 0, PI * 2); ctx.fill(); }
  ctx.drawImage(f, x - (CX + 1) * S, y0 - (CY + 1) * S, f.width * S, f.height * S);
  if (st.up) { const u = framed(scaffold(st.up)); ctx.drawImage(u, x - (CX + 1) * S, y0 - (CY + 1) * S, u.width * S, u.height * S); }
  if (k === 'forge' && st.kind !== 'work') {                             // el fuego respira y saca humo; trabajando, llamea
    const hot = st.hot ?? 0, b = Math.sin(timeMs / 160) * 0.5 + Math.sin(timeMs / 97) * 0.5; ctx.fillStyle = `rgba(255,190,90,${0.18 + hot * 0.2 + b * 0.06})`; ctx.beginPath(); ctx.arc(x, y0 - 2 * S, (13 + b) * S, 0, PI * 2); ctx.fill();
    for (let i = 0; i < 4; i++) { const v = (timeMs / 2600 + i / 4) % 1; ctx.fillStyle = `rgba(90,86,100,${(0.12 + hot * 0.22) * (1 - v)})`; ctx.beginPath(); ctx.arc(x + Math.sin(v * 5 + i) * 4 * S + v * 6 * S, y0 - (48 + v * 34) * S, (3 + v * 7) * S, 0, PI * 2); ctx.fill(); }
  } else if (k === 'home' && st.kind !== 'work' && st.owners?.length) for (let i = 0; i < 3; i++) { const v = (timeMs / 3600 + i / 3) % 1; ctx.fillStyle = `rgba(200,204,214,${0.22 * (1 - v)})`; ctx.beginPath(); ctx.arc(x + 22 * S + Math.sin(v * 4 + i) * 3 * S, y0 - (42 + v * 24) * S, (2 + v * 5) * S, 0, PI * 2); ctx.fill(); }
}
