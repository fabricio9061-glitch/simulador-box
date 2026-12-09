// Edificios de la aldea en vista de tres cuartos, con el mismo estilo que las casas: frente iluminado, costado en sombra
// que se va hacia atrás y arriba, techos con volumen y alero que da sombra, cimiento de piedra y utilería alrededor.
// Almacén, granero, cuartel, herrería, sanación, molino (con aspas que giran), castillo, campamento, carreta y muelle.
import { cv, memo, painter, hexMix, nz, fillPoly, BARK, BARK_L } from './hd.js';
import { SKEP_MOUTHS } from '../world/commons.js';

const INK = '#3a2616', GLOW = '#f2d27a', SHADE = 'rgba(40,24,12,0.35)';

// ---- herramientas de dibujo ----
function seg(R, a, b, col, t = 1, h = 1) {                                     // línea de píxeles de a a b
  const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  for (let k = 0; k <= n; k++) R(Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), t, h, col);
}
// Coordenadas sobre un plano: (x, y) de pantalla → (u, v) en píxeles del plano (origen o, ejes U y V de pantalla).
function onPlane(o, U, V, f) {
  const det = U[0] * V[1] - U[1] * V[0], lu = Math.hypot(U[0], U[1]), lv = Math.hypot(V[0], V[1]);
  return (x, y) => { const px = x + 0.5 - o[0], py = y + 0.5 - o[1]; return f((px * V[1] - py * V[0]) / det * lu, (U[0] * py - U[1] * px) / det * lv, x, y); };
}
const fl = (a, m) => a - Math.floor(a / m) * m;
// Mezcla de colores con memoria (se usa píxel por píxel al armar los dibujos).
const mixM = new Map();
const mx = (a, b, t) => { const k = a + b + t; let c = mixM.get(k); if (!c) mixM.set(k, c = hexMix(a, b, t)); return c; };
const lit = (c, t = 0.22) => mx(c, '#fff4dc', t), dim = (c, t = 0.3) => mx(c, '#1a120c', t);
// Hileras de tejas, tejuelas o pizarras: v baja por el faldón, u corre a lo largo. P = { hi, mid, lo, joint, gap }.
// Cada pieza con volumen: el canto de arriba con luz, se oscurece hacia abajo donde la tapa la de la hilera siguiente,
// el costado izquierdo con un brillo y alguna con musgo.
const courses = (P, rowH = 3, bw = 5, k = 2) => (u, v) => {
  const row = Math.floor(v / rowH), sub = v - row * rowH, uu = u + (row & 1 ? bw / 2 : 0), id = nz(Math.floor(uu / bw) + 64, row + 64, k);
  if (sub >= rowH - 1) return P.gap;
  if (fl(uu, bw) < 1) return P.joint;
  const base = id < 0.3 ? P.lo : P.mid;
  if (id > 0.965 && sub >= 1) return mx(base, '#6a7a3a', 0.6);                // musgo
  if (sub < 1) return fl(uu, bw) < 2 ? lit(P.hi, 0.15) : P.hi;
  if (sub >= rowH - 2 && rowH > 2) return mx(base, P.gap, 0.45);
  return fl(uu, bw) < 2 ? lit(base, 0.1) : base;
};
// Paja en manojos (como la choza): matas redondeadas con luz arriba a la izquierda y bandas atadas.
const thatch = (P, k = 1) => (u, v) => {
  if (fl(v, 5) >= 4) return P.band;
  const row = Math.floor(v / 5), tu = fl(u + (row & 1 ? 2 : 0), 4), tv = fl(v, 5), n = nz(Math.floor((u + (row & 1 ? 2 : 0)) / 4), row, k);
  const s = 1.4 - (tu - 1.5) * 0.3 - (tv - 1.5) * 0.45 + (n - 0.5) * 0.8;
  return s > 2 ? lit(P.hi, 0.1) : s > 1.3 ? P.hi : s > 0.6 ? P.mid : P.lo;
};
// Piedra trabada (P = 3 tonos y la junta): cada piedra con el canto de arriba a la izquierda claro y el de abajo a la
// derecha oscuro (relieve), y algún toque de musgo cerca del suelo.
const stoneTex = (P, rh = 3, bw = 5, k = 7) => (u, v) => {
  const row = Math.floor(v / rh), uu = u + (row & 1 ? Math.floor(bw / 2) : 0), fu = fl(uu, bw), fv = v - row * rh;
  if (fv >= rh - 1 || fu < 1) return P[3];
  const t = nz(Math.floor(uu / bw) + 64, row + 64, k), c = P[t < 0.33 ? 0 : t < 0.66 ? 1 : 2];
  if (fv < 1 || fu < 2) return lit(c, 0.18);
  if (fv >= rh - 2 && fu >= bw - 1) return mx(c, P[3], 0.5);
  return c;
};
// Tablas verticales con tapajuntas (P = tabla, tabla gastada, tapajuntas): cada tabla con su veta, luz a la izquierda.
const boardTex = (P, bw = 3, k = 5) => (u, v) => {
  const c = Math.floor(u / bw), fu = fl(u, bw);
  if (fu < 1) return P[2];
  const base = nz(c + 64, Math.floor(v / 6) + 64, k) < 0.22 ? P[1] : P[0];
  if (nz(c, Math.floor(v), k + 3) < 0.07) return mx(base, P[2], 0.6);       // veta
  return fu < 2 ? lit(base, 0.12) : fu >= bw - 1 ? mx(base, P[2], 0.3) : base;
};
// Troncos horizontales (P = tronco, luz de arriba, juntura, nudo): redondos, con luz arriba y sombra abajo.
const logTex = (P, rh = 4) => (u, v) => {
  const r = Math.floor(fl(v, rh));
  if (r === rh - 1) return P[2];
  if (r === 0) return P[1];
  if (nz(Math.floor(u), Math.floor(v), 5) < 0.06) return P[3];
  return r === rh - 2 ? mx(P[0], P[2], 0.35) : P[0];
};

// Volumen de paredes: costado (u hacia atrás, v hacia abajo) y frente. wall(u, v, side, x, y) da el color.
// La pared se oscurece arriba (la sombra del alero) y al pie (la tierra y la humedad); el costado, hacia atrás.
const wallVol = (c, v, H, back = 0) => typeof c !== 'string' || c[0] !== '#' ? c : v < 3 ? dim(c, 0.3 - v * 0.09) : H - v < 2 ? dim(c, 0.14) : back > 0.6 ? dim(c, (back - 0.6) * 0.25) : c;
function prism(R, { fx0, fx1, top, base, dx, dy }, wall) {
  const H = base - top;
  fillPoly(R, [[fx1, top], [fx1 + dx, top + dy], [fx1 + dx, base + dy], [fx1, base]], onPlane([fx1, top], [dx, dy], [0, 1], (u, v, x, y) => wallVol(wall(u, v, true, x, y), v, H, u / Math.max(1, Math.hypot(dx, dy)))));
  fillPoly(R, [[fx0, top], [fx1, top], [fx1, base], [fx0, base]], (x, y) => wallVol(wall(x - fx0, y - top, false, x, y), y - top, H));
}
// El faldón: más luz cerca de la cumbrera, más sombra hacia el alero (t = 0 arriba, 1 abajo).
const roofVol = (c, t) => typeof c !== 'string' || c[0] !== '#' ? c : t < 0.18 ? lit(c, 0.14) : t > 0.82 ? dim(c, 0.16) : c;
// Casa a dos aguas con el alero al frente (como las casas): devuelve la geometría para los detalles.
function eaveHouse(R, o) {
  const g = { dx: 12, dy: -5, H: 18, ov: 3, eave: 1, ...o };
  g.ridgeY = g.top + g.dy / 2 - g.H; g.eaveY = g.top + g.eave;
  g.roofPts = [[g.fx0 - g.ov, g.eaveY], [g.fx1 + g.ov, g.eaveY], [g.fx1 + g.dx / 2 + g.ov, g.ridgeY], [g.fx0 + g.dx / 2 - g.ov, g.ridgeY]];
  prism(R, g, g.wall);
  const gable = g.gable ?? g.wall;
  fillPoly(R, [[g.fx1, g.top], [g.fx1 + g.dx / 2, g.ridgeY + 1], [g.fx1 + g.dx, g.top + g.dy]], onPlane([g.fx1, g.top], [g.dx, g.dy], [0, 1], (u, v, x, y) => gable(u, v, true, x, y)));
  return g;
}
function eaveRoof(R, g, tex, c) {
  for (let x = g.fx0; x < g.fx1; x++) R(x, g.eaveY, 1, 2, SHADE);              // sombra del alero sobre el frente
  fillPoly(R, g.roofPts, (x, y) => roofVol(tex(x, y - g.ridgeY, x, y), (y - g.ridgeY) / (g.eaveY - g.ridgeY)));
  const [ex, ey] = [g.fx1 + g.ov, g.eaveY], [rx, ry] = [g.fx1 + g.dx / 2 + g.ov, g.ridgeY], [bx, by] = [g.fx1 + g.dx + 1, g.top + g.dy - 1];
  fillPoly(R, [[ex, ey], [rx, ry], [bx, by], [bx - 2, by + 1], [rx - 1, ry + 3], [ex - 1, ey + 1]], c.edge);   // canto del techo sobre el hastial
  seg(R, [ex - 1, ey], [rx - 1, ry], c.edgeL, 2);
  R(g.roofPts[3][0], Math.floor(g.ridgeY) - 1, g.roofPts[2][0] - g.roofPts[3][0] + 1, 2, c.ridge);   // cumbrera
  if (c.eave) for (let x = g.fx0 - g.ov; x < g.fx1 + g.ov; x++) R(x, g.eaveY - 1, 1, 1, c.eave);
}
// Casa con el hastial al frente (granero rojo, carpa): frente con el triángulo arriba y el faldón derecho a la vista.
function gableFront(R, o) {
  const g = { dx: 13, dy: -6, H: 15, ov: 2, ...o };
  g.mx = (g.fx0 + g.fx1) / 2; g.sl = g.H / ((g.fx1 - g.fx0) / 2);
  g.peak = [g.mx, g.top - g.H - 1]; g.eR = [g.fx1 + g.ov, g.top + g.ov * g.sl]; g.eL = [g.fx0 - g.ov, g.top + g.ov * g.sl];
  if (g.base > g.top) fillPoly(R, [[g.fx1, g.top], [g.fx1 + g.dx, g.top + g.dy], [g.fx1 + g.dx, g.base + g.dy], [g.fx1, g.base]], onPlane([g.fx1, g.top], [g.dx, g.dy], [0, 1], (u, v, x, y) => g.wall(u, v, true, x, y)));
  fillPoly(R, [[g.fx0, g.base], [g.fx0, g.top], [g.mx, g.top - g.H], [g.fx1, g.top], [g.fx1, g.base]], (x, y) => g.wall(x - g.fx0, y - g.top, false, x, y));
  return g;
}
function gableRoof(R, g, tex, c) {
  const { peak: p, eR, dx, dy } = g, V = [eR[0] - p[0], eR[1] - p[1]];
  if (g.base > g.top) seg(R, [eR[0], eR[1] + 1], [eR[0] + dx, eR[1] + 1 + dy], SHADE, 1, 2);   // sombra del alero sobre el costado
  const VL = Math.hypot(V[0], V[1]);
  fillPoly(R, [p, [p[0] + dx, p[1] + dy], [eR[0] + dx, eR[1] + dy], eR], onPlane(p, [dx, dy], V, (u, v, x, y) => roofVol(tex(u, v, x, y), v / VL)));
  seg(R, eR, [eR[0] + dx, eR[1] + dy], c.edge, 1, 2);                          // canto del alero
  seg(R, p, [p[0] + dx, p[1] + dy], c.ridge, 1, 2);                            // cumbrera
  seg(R, g.eL, p, c.trim, 2); seg(R, p, eR, c.trimD, 2);                        // tapacantos del frente
}
function plinth(R, g, h = 2) {                                                  // cimiento de piedra, frente y costado
  for (let x = g.fx0 - 1; x <= g.fx1; x++) R(x, g.base, 1, h, x % 6 === 0 ? '#6e6c66' : nz(x >> 2, 1, 4) < 0.5 ? '#a8a69e' : '#94928a');
  for (let k = 0; k <= g.dx; k++) R(g.fx1 + k, Math.round(g.base + g.dy * k / g.dx), 1, h, '#7e7c75');
}
function door(R, x, top, base, w, col = '#7a5230', dark = '#5a3a20', step = true) {
  R(x - 1, top - 1, w + 2, base - top + 1, INK);
  for (let i = x; i < x + w; i++) R(i, top, 1, base - top, (i - x) % 3 === 2 ? dark : col);
  R(x + w - 2, top + ((base - top) >> 1), 1, 2, '#e0b860');
  if (step) { R(x - 1, base, w + 2, 2, '#9a988f'); R(x - 1, base, w + 2, 1, '#b4b2aa'); }
}
function win(R, x, y, w, h, shutters = null, sill = '#8a6a4a') {
  R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, GLOW); R(x, y, w, 1, '#f8e6a8');
  R(x + (w >> 1), y, 1, h, '#5a3a20'); R(x, y + (h >> 1), w, 1, '#5a3a20');
  if (shutters) { const d = hexMix(shutters, '#000000', 0.3); R(x - 3, y - 1, 2, h + 2, shutters); R(x + w + 1, y - 1, 2, h + 2, shutters); R(x - 3, y + (h >> 1), 2, 1, d); R(x + w + 1, y + (h >> 1), 2, 1, d); }
  if (sill) R(x - 1, y + h + 1, w + 2, 1, sill);
}
function sideWin(R, g, at, y, w = 5, h = 5) {                                  // ventana sobre el costado, sesgada como la pared
  for (let k = 0; k < w; k++) {
    const x = g.fx1 + at + k, y0 = Math.round(y + g.dy * (at + k) / g.dx);
    R(x, y0 - 1, 1, h + 2, INK); if (k > 0 && k < w - 1) R(x, y0, 1, h, k === (w >> 1) ? '#5a3a20' : '#d8b860');
  }
}
// Cajón en tres cuartos: frente w x h con la esquina de arriba a la izquierda en (x, y), tapa y costado de profundidad d.
function crate(R, x, y, w, h, d = 4, P = ['#b07a44', '#8a5a30', '#6e4422', '#c99a62']) {
  const e = -Math.round(d / 2);
  fillPoly(R, [[x + w, y], [x + w + d, y + e], [x + w + d, y + h + e], [x + w, y + h]], P[2]);
  fillPoly(R, [[x, y], [x + d, y + e], [x + w + d, y + e], [x + w, y]], P[3]);
  R(x, y, w, h, P[0]); R(x, y, w, 1, P[3]); R(x, y + (h >> 1), w, 1, P[1]); R(x, y, 1, h, P[1]); R(x + w - 1, y, 1, h, P[1]);
  seg(R, [x + 1, y + h - 2], [x + w - 2, y + 1], P[1]);
}
function barrel(R, x, y, w, h, water = false) {                                // (x, y) arriba a la izquierda
  for (let i = 0; i < w; i++) { const u = (i + 0.5) / w * 2 - 1; R(x + i, y + 1, 1, h - 1, u < -0.45 ? '#a8743e' : u < 0.35 ? '#8a5a2b' : '#6e4422'); }
  R(x, y + 2, w, 1, '#4a4a4a'); R(x, y + h - 3, w, 1, '#4a4a4a');
  R(x + 1, y, w - 2, 2, '#5a3a20'); R(x + 2, y, w - 4, 1, water ? '#3a6a8a' : INK);
}
const SACK = ['.a....a.', '..abba..', '...cc...', '..lebd..', '.leeeed.', 'leeeeedd', 'leeeeedd', 'leeeeedd', '.dddddd.'];
function sack(R, x, y, col = '#d6c08e') {                                      // bolsa de 8x9 atada arriba, con el cuello abierto
  const P = { a: hexMix(col, '#000000', 0.15), b: col, c: '#6e5a3a', l: hexMix(col, '#ffffff', 0.3), e: col, d: hexMix(col, '#000000', 0.25) };
  SACK.forEach((row, j) => { for (let i = 0; i < 8; i++) if (row[i] !== '.') R(x + i, y + j, 1, 1, P[row[i]]); });
  R(x + 4, y + 5, 1, 3, P.d);                                                    // costura
}
// Pared redonda (torre, molino): centro cx, de top a base, radio rt arriba y rb abajo, e = curvatura.
// tex(a, v, u, da): a = ángulo, v = altura desde arriba, u = -1..1 de izquierda a derecha, da = ancho de un píxel en ángulo.
function round(R, cx, top, base, rt, rb, e, tex) {
  for (let y = Math.floor(top - e); y <= base + e; y++) {
    const f = Math.min(1, Math.max(0, (y - top) / (base - top))), r = rt + (rb - rt) * f;
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const u = (x + 0.5 - cx) / r; if (Math.abs(u) > 1) continue;
      const c = Math.sqrt(1 - u * u) * e;
      if (y + 0.5 < top + c || y + 0.5 > base + c) continue;
      R(x, y, 1, 1, tex(Math.asin(u), y + 0.5 - top - c, u, 1 / (r * Math.max(0.2, Math.sqrt(1 - u * u)))));
    }
  }
}
const roundStone = (T, rh = 3, aw = 0.5, k = 11) => (a, v, u, da) => {
  const row = Math.floor(v / rh), col = (a + (row & 1 ? aw / 2 : 0)) / aw, s = u < -0.55 ? 0 : u < -0.1 ? 1 : u < 0.45 ? 2 : 3;
  if (v - row * rh >= rh - 1 || fl(col, 1) * aw < da) return T.joint[s];
  const c = (nz(Math.floor(col) + 64, row + 64, k) < 0.3 ? T.lo : T.st)[s];
  return v - row * rh < 1 ? lit(c, 0.15) : v - row * rh >= rh - 2 && rh > 2 ? mx(c, T.joint[s], 0.4) : c;   // canto con luz, abajo en sombra
};
// Techo cónico (o abovedado con p < 1): punta (cx, tip), alero a la altura base con radio r y curvatura e. P = tonos por luz.
function cone(R, cx, tip, base, r, e, P, p = 1, rowH = 3) {
  const L = base - tip, n = Math.ceil(L * 3);
  for (let i = 0; i <= n; i++) {
    const t = i / n, rr = r * Math.pow(t, p), y0 = tip + L * t, row = Math.floor(t * (L + 2) / rowH), sub = t * (L + 2) / rowH - row;
    for (let th = -1.75; th <= 1.75; th += 0.6 / (rr * 3 + 2)) {
      const u = Math.sin(th), x = cx + rr * u, y = y0 + e * t * Math.cos(th);
      const s = u < -0.5 ? 0 : u < 0 ? 1 : u < 0.5 ? 2 : 3, cc = (th + 3 + (row & 1 ? 0.18 : 0)) / 0.36;
      let col = sub > 0.72 ? P.gap[s] : fl(cc, 1) < 0.16 ? P.joint[s] : P.tile[s];
      if (i >= n - 1) col = P.gap[s];
      R(Math.floor(x), Math.floor(y), 1, 1, col);
    }
  }
}
const TILE_RED = { tile: ['#e07a52', '#c4583a', '#a8442e', '#8e3626'], joint: ['#c4583a', '#a8442e', '#8e3626', '#6e281c'], gap: ['#a8442e', '#8e3626', '#7a2e20', '#5e2216'] };
const TILE_WOOD = { tile: ['#c98a52', '#a8703e', '#8a5a30', '#6e4626'], joint: ['#a8703e', '#8a5a30', '#6e4626', '#56361c'], gap: ['#8a5a30', '#6e4626', '#5a3a20', '#46301a'] };
const STONE_ROUND = { st: ['#d6d8dc', '#b4b8bf', '#9a9ea7', '#7c818a'], lo: ['#c6c9ce', '#a6aab2', '#8c9099', '#6e737c'], joint: ['#9a9ea7', '#80858e', '#6e737c', '#585c64'] };
const SAND_ROUND = { st: ['#f2e8d4', '#ddd0b6', '#c2b498', '#9e9078'], lo: ['#e6dac2', '#cfc0a4', '#b2a488', '#8e8068'], joint: ['#c2b498', '#a8987c', '#8e8068', '#706450'] };

// ---- edificios de la aldea (64x64, misma escala y apoyo que las casas) ----
export function buildingFrame(kind, color = '#d23a4a', f = 0) {
  return memo(`B|${kind}|${color}|${kind === 'mill' ? f : 0}`, () => {
    const c = cv(64, 64), [, R] = painter(c);
    DRAW[kind]?.(R, color, f);
    return c;
  });
}
export const SMITHY_CHIMNEY = [38, 11];                                        // boca de la chimenea de la herrería (para el humo)
export const TAVERN_CHIMNEY = [37, 10];                                        // y la de la taberna
// Canasto de paja (colmena): domo de rollos de paja cosidos, de 9 de ancho, apoyado con su base en by; boca abajo al frente.
function skep(R, mx, by) {
  const rows = [3, 5, 7, 7, 9, 9, 9, 9, 9, 9, 9];
  rows.forEach((w, j) => {
    const y = by - rows.length + j, x0 = mx - (w >> 1), band = j % 2 === 1;
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w, s = u < 0.34 ? 0 : u < 0.72 ? 1 : 2;
      R(x0 + i, y, 1, 1, band ? ['#d8ac50', '#c29242', '#9a7030'][s] : ['#f6d888', '#e6bb5c', '#c2923e'][s]);
    }
  });
  R(mx - 1, by - 12, 3, 1, '#a87a30');                                          // la manija de arriba
  R(mx - 1, by - 2, 3, 2, '#3a2616'); R(mx, by - 3, 1, 1, '#3a2616');          // boca
  R(mx - 4, by - 1, 1, 1, '#9a7030'); R(mx + 4, by - 1, 1, 1, '#9a7030');
}
// Tarro de barro con miel (6x7) y ahumador de lata con fuelle (5x6).
function jar(R, x, y) {
  [[1, 4], [0, 6], [0, 6], [0, 6], [0, 6], [1, 4]].forEach(([o, w], j) => { for (let i = 0; i < w; i++) R(x + o + i, y + 1 + j, 1, 1, i === 0 && o === 0 ? '#d08a50' : i >= w - 2 ? '#8e4a26' : '#b8683a'); });
  R(x + 1, y, 4, 1, '#f2b632'); R(x + 2, y + 1, 1, 2, '#f2b632');              // miel que chorrea por el borde
}
function smoker(R, x, y) {
  R(x, y + 1, 4, 5, '#8a909a'); R(x, y + 1, 1, 5, '#b4bac4'); R(x + 3, y + 1, 1, 5, '#5a5e66'); R(x, y + 3, 4, 1, '#6a6e76');
  R(x + 1, y, 2, 1, '#5a5e66'); R(x + 2, y - 1, 1, 1, '#5a5e66');               // pico
  R(x + 4, y + 2, 2, 3, '#7a5230'); R(x + 4, y + 2, 2, 1, '#9a6a3a');           // fuelle
}
// Cantero de flores con cerco de varas (para el colmenar).
function flowerBed(R) {
  fillPoly(R, [[47, 58], [59, 53], [63, 56], [51, 61]], '#6e5a3a');
  const cols = ['#a070c8', '#f2d27a', '#f2f1ea', '#e07090', '#a070c8', '#f2a65a'];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const x = 49 + i * 3 + j * 2, y = 56 - Math.round(i * 1.2) + j * 2;
    R(x, y - 1, 2, 2, '#3e7a2e'); R(x, y - 1, 1, 1, '#6aae48'); R(x + 1, y - 2, 1, 1, cols[(i + j * 2) % cols.length]); R(x, y - 3, 1, 1, cols[(i + j + 3) % cols.length]);
  }
  for (let k = 0; k < 15; k++) { const x = 47 + k, y = 61 - Math.round(k * 5 / 14); R(x, y, 1, 1, '#a8824a'); if (k % 3 === 0) R(x, y - 2, 1, 3, '#6e4826'); }
}
const DRAW = {
  // Almacén: granero rojo con el hastial al frente, portón doble con cruces blancas, altillo con heno y polea.
  storage(R) {
    const front = boardTex(['#ac4630', '#9a3e2a', '#7a2e20']), side = boardTex(['#86321f', '#7a2c1c', '#5e2216']);
    const g = gableFront(R, { fx0: 12, fx1: 42, top: 37, base: 58, dx: 13, dy: -6, H: 15, ov: 2, wall: (u, v, s) => (s ? side : front)(u, v) });
    const trim = '#ebe0cc', trimD = '#c4b8a4';
    R(12, 37, 2, 21, trim); R(40, 37, 2, 21, trimD); R(12, 37, 30, 2, trim);                  // esquineros y faja blancos
    seg(R, [55, 31], [55, 52], trimD, 1);
    // portón doble con las cruces
    R(17, 40, 22, 1, INK); R(16, 41, 24, 1, '#5a3a20');                                     // riel
    R(18, 42, 20, 16, trim);
    for (const x0 of [19, 28]) {
      R(x0, 43, 9, 15, '#8a3424');
      seg(R, [x0, 43], [x0 + 8, 57], trim); seg(R, [x0 + 8, 43], [x0, 57], trim);
      R(x0, 50, 9, 1, trim);
    }
    R(27, 42, 1, 16, INK); R(26, 49, 1, 2, INK); R(29, 49, 1, 2, INK);                      // manijas
    // altillo con heno, viga y polea
    R(22, 25, 10, 9, trim); R(23, 26, 8, 7, '#2e2018'); R(23, 31, 8, 2, '#e2c060'); R(24, 30, 2, 1, '#c9a245'); R(28, 30, 1, 1, '#f2d27a'); R(27, 33, 1, 1, '#e2c060');
    R(26, 21, 2, 3, '#6e4826'); R(26, 24, 1, 3, '#d6c08e'); R(25, 27, 3, 1, '#4a4a4a');
    gableRoof(R, g, courses({ hi: '#6e5a48', mid: '#5a483a', lo: '#4c3c30', joint: '#3e3128', gap: '#30261f' }), { edge: '#2a201a', ridge: '#3e3128', trim, trimD });
    plinth(R, g);
    // cajones y una bolsa a la izquierda, barril y heno a la derecha
    crate(R, 0, 50, 9, 8, 3); crate(R, 1, 43, 7, 7, 3, ['#c08a4e', '#946436', '#7a5230', '#d6aa6e']);
    sack(R, 3, 37, '#d6c08e');
    barrel(R, 47, 47, 6, 9);
    R(55, 50, 7, 6, '#d8b45a'); R(55, 50, 7, 1, '#f2d27a'); R(55, 53, 7, 1, '#a8823a'); R(61, 49, 1, 6, '#b8923f');   // fardo de heno
  },
  // Granero: depósito de tablas sobre hongos de piedra (contra la humedad y los ratones), escalerita y techo de paja.
  granary(R) {
    const stilt = (x, y, dark) => { const s = dark ? ['#7e7c75', '#6e6c66', '#5f5d57'] : ['#b4b2aa', '#9a988f', '#7e7c75']; R(x + 1, y + 2, 4, 7, s[1]); R(x + 1, y + 2, 1, 7, s[0]); R(x + 4, y + 2, 1, 7, s[2]); R(x - 1, y, 8, 2, s[0]); R(x - 1, y + 1, 8, 1, s[2]); };
    stilt(49, 46, true); stilt(36, 49, true);
    R(9, 49, 32, 1, 'rgba(0,0,0,0.25)');
    const front = boardTex(['#c08a4e', '#b07a44', '#8a5a30']), side = boardTex(['#946436', '#8a5a30', '#6e4422']);
    const g = eaveHouse(R, { fx0: 9, fx1: 41, top: 33, base: 49, dx: 12, dy: -5, H: 16, ov: 4, eave: 3, wall: (u, v, s) => (s ? side : front)(u, v), gable: (u, v) => '#8a6a3a' });
    R(8, 49, 34, 2, '#6e4826'); R(8, 49, 34, 1, '#8a5a2b'); seg(R, [42, 49], [53, 44], '#5a3a20', 1, 2);   // viga del piso
    R(9, 33, 2, 16, '#6e4826'); R(39, 33, 2, 16, '#5a3a20');
    for (const x of [10, 23, 35]) stilt(x, 51, false);
    // puerta y escalerita
    door(R, 21, 38, 49, 8, '#7a5230', '#5a3a20', false);
    for (const [k, w] of [[0, 8], [1, 10], [2, 12]]) { R(25 - w / 2, 51 + k * 3, w, 2, '#9a6a3a'); R(25 - w / 2, 51 + k * 3, w, 1, '#c08a52'); }
    R(19, 51, 1, 8, '#5a3a20'); R(30, 51, 1, 8, '#5a3a20');
    // respiraderos con tablillas
    for (const x0 of [12, 33]) { R(x0 - 1, 38, 6, 6, INK); for (let j = 0; j < 4; j++) R(x0, 39 + j, 4, 1, j % 2 ? '#3a2616' : '#8a5a30'); }
    eaveRoof(R, g, thatch({ hi: '#ecd082', mid: '#d6b25c', lo: '#b8923f', band: '#a8823a' }), { edge: '#8a6a2c', edgeL: '#c8a24a', ridge: '#a8823a' });
    for (let x = g.fx0 - g.ov; x < g.fx1 + g.ov; x++) if (nz(x, 3, 9) < 0.6) R(x, g.eaveY, 1, 1 + (nz(x, 4, 9) < 0.4 ? 1 : 0), '#8a6a2c');   // flecos
    for (let x = g.roofPts[3][0] + 2; x < g.roofPts[2][0]; x += 6) R(x, Math.floor(g.ridgeY) - 1, 1, 2, '#6e5020');
    // bolsas de grano y canastas con bayas y verdura
    sack(R, 0, 51); sack(R, 4, 47, '#c9b07a');
    for (const [x, fr] of [[44, '#c02a3c'], [52, '#5a9e3c']]) { R(x, 53, 8, 5, '#a8743e'); R(x, 55, 8, 1, '#8a5a2b'); R(x, 53, 8, 1, '#c99a62'); R(x + 1, 52, 6, 1, fr); R(x + 2, 51, 4, 1, fr); R(x + 2, 51, 1, 1, '#ffffff'); }
  },
  // Cuartel: galpón largo de troncos con techo de pizarra, portón con herrajes, escudos con el color de la aldea,
  // estandarte en su mástil y un armero con lanzas.
  barracks(R, color) {
    const front = logTex(['#9a6a3a', '#b98a52', '#5e3d22', '#7a5230']), side = logTex(['#74502c', '#8a5f36', '#4a3020', '#5e3d22']);
    const g = eaveHouse(R, { fx0: 6, fx1: 46, top: 37, base: 58, dx: 11, dy: -5, H: 17, ov: 3, wall: (u, v, s) => (s ? side : front)(u, v), gable: () => '#6a4a2a' });
    for (let y = 38; y < 57; y += 4) { R(4, y, 3, 3, '#c99a62'); R(5, y + 1, 1, 1, '#8a6038'); R(45, y, 3, 3, '#a87a48'); R(46, y + 1, 1, 1, '#7a5230'); }   // puntas de troncos
    // portón doble con herrajes
    R(21, 44, 12, 14, INK);
    for (let x = 22; x < 32; x++) R(x, 45, 1, 13, x === 26 ? INK : (x - 22) % 3 === 2 ? '#4a3020' : '#6e4826');
    for (const y of [47, 54]) R(22, 47 + (y - 47), 10, 1, '#5a5e66');
    for (const x of [23, 25, 28, 30]) { R(x, 47, 1, 1, '#a8aeb8'); R(x, 54, 1, 1, '#a8aeb8'); }
    R(20, 58, 14, 2, '#9a988f'); R(20, 58, 14, 1, '#b4b2aa');
    // escudos con el color de la aldea y lanzas cruzadas detrás del primero
    seg(R, [8, 41], [18, 52], '#6e4826'); seg(R, [18, 41], [8, 52], '#6e4826'); R(7, 40, 2, 2, '#c0c6d0'); R(18, 40, 2, 2, '#c0c6d0');
    const D = hexMix(color, '#000000', 0.35), Lc = hexMix(color, '#ffffff', 0.3);
    for (const sx of [10, 36]) {
      [8, 8, 8, 8, 7, 6, 4, 2].forEach((w, j) => { const l = sx + ((8 - w) >> 1); R(l - 1, 41 + j, w + 2, 1, '#4a4f58'); R(l, 41 + j, w, 1, color); R(l, 41 + j, 1, 1, Lc); R(l + w - 1, 41 + j, 1, 1, D); });
      R(sx, 40, 8, 1, '#4a4f58'); R(sx + 3, 42, 2, 5, '#f2c94c'); R(sx + 2, 43, 4, 1, '#f2c94c');
    }
    sideWin(R, g, 4, 42, 4, 4);
    eaveRoof(R, g, courses({ hi: '#7e889c', mid: '#5c667a', lo: '#4e576a', joint: '#3e4556', gap: '#2e3442' }), { edge: '#2e3442', edgeL: '#7a849a', ridge: '#3e4556', eave: '#2e3442' });
    plinth(R, g);
    // estandarte en su mástil
    R(1, 14, 2, 46, '#5e3d22'); R(1, 14, 1, 46, '#7a5230'); R(0, 12, 4, 2, '#f2c94c'); R(1, 16, 9, 1, '#5e3d22');
    for (let j = 0; j < 14; j++) { const w = j < 11 ? 7 : j === 11 ? 6 : 4; for (let i = 0; i < 7; i++) { if (j >= 11 && i >= 2 && i <= 4 && j - 11 >= Math.abs(i - 3) - 0) continue; R(3 + i, 17 + j, 1, 1, i === 6 ? D : i === 0 ? Lc : color); } if (w < 7) continue; }
    R(5, 20, 3, 3, '#f2c94c'); R(6, 21, 1, 1, D);
    // armero con lanzas
    R(49, 47, 1, 11, '#5a3a20'); R(56, 44, 1, 11, '#5a3a20'); seg(R, [49, 49], [56, 46], '#6e4826');
    for (const [x, y] of [[50, 40], [53, 38], [56, 37]]) { seg(R, [x, y], [x - 1, y + 18], '#7a5230'); R(x, y - 3, 1, 3, '#d6dbe2'); R(x - 1, y - 1, 1, 1, '#9aa0aa'); }
  },
  // Herrería: casa de piedra con techo de pizarra, el taller abierto con la fragua encendida, yunque, tina de agua,
  // chimenea grande y una pila de carbón.
  smithy(R) {
    const front = stoneTex(['#b4b2aa', '#a3a199', '#c2c0b8', '#6e6c66']), side = stoneTex(['#8e8c84', '#7e7c75', '#86847c', '#5f5d57']);
    const g = eaveHouse(R, { fx0: 7, fx1: 43, top: 36, base: 58, dx: 12, dy: -5, H: 15, ov: 3, wall: (u, v, s) => (s ? side : front)(u, v) });
    // taller abierto: adentro oscuro, la fragua con brasas que alumbra
    R(10, 42, 19, 16, '#2a2220'); R(11, 41, 17, 1, '#2a2220');
    for (let y = 50; y < 58; y++) for (let x = 10; x < 29; x++) if (nz(x, y, 3) < 0.25 + (y - 50) * 0.04 && x < 24) R(x, y, 1, 1, '#4a2a1c');
    R(11, 43, 10, 5, '#3a3d44'); R(12, 48, 8, 1, '#2a2c32'); R(11, 43, 10, 1, '#4e525a');        // campana
    R(12, 49, 9, 9, '#7a3a28'); for (let y = 50; y < 58; y += 2) R(12, y, 9, 1, '#5e2a1c');   // hogar de ladrillo
    R(13, 50, 7, 3, '#d23a4a'); R(14, 50, 5, 2, '#f2a65a'); R(15, 50, 3, 1, '#fff0a0');      // brasas
    R(22, 44, 1, 6, '#5a5e66'); R(21, 44, 3, 2, '#7a7f88'); R(25, 44, 1, 7, '#5a5e66'); R(24, 50, 3, 1, '#5a5e66');   // martillo y tenazas colgados
    R(9, 40, 21, 2, '#5a3a20'); R(9, 40, 21, 1, '#7a5230');                                   // dintel
    // yunque sobre un tronco y la tina de agua
    R(28, 55, 6, 3, BARK); R(28, 55, 6, 1, BARK_L);
    R(26, 51, 9, 2, '#4a4f58'); R(26, 51, 9, 1, '#8a909a'); R(24, 51, 2, 1, '#4a4f58'); R(29, 53, 4, 2, '#3a3d44');
    barrel(R, 36, 50, 6, 8, true);
    win(R, 35, 41, 5, 5);
    sideWin(R, g, 4, 42, 5, 5);
    eaveRoof(R, g, courses({ hi: '#6e727a', mid: '#575b62', lo: '#4a4e55', joint: '#3a3d44', gap: '#2e3036' }), { edge: '#2e3036', edgeL: '#6e727a', ridge: '#3a3d44', eave: '#2e3036' });
    // chimenea de piedra con el resplandor arriba
    const [cx, cy] = SMITHY_CHIMNEY;
    for (let y = cy; y < cy + 16; y++) for (let x = cx - 3; x < cx + 4; x++) { const row = (y - cy) >> 1, j = (x + (row & 1 ? 1 : 0)) % 3 === 0 || (y - cy) % 2 === 1 && nz(x, y, 2) < 0.3; R(x, y, 1, 1, x === cx - 3 ? '#b4b2aa' : x === cx + 3 ? '#6e6c66' : j ? '#7e7c75' : '#9a988f'); }
    R(cx - 4, cy - 1, 9, 2, '#6e6c66'); R(cx - 2, cy - 1, 5, 1, '#2a1a12'); R(cx - 1, cy - 1, 3, 1, '#a8442e');
    plinth(R, g);
    // pila de carbón y unas barras de hierro
    for (let j = 0; j < 6; j++) { const w = 12 - j * 2; for (let i = 0; i < w; i++) R(46 + j + i, 57 - j, 1, 1, nz(i, j, 6) < 0.2 ? '#6a6e76' : nz(i, j, 7) < 0.5 ? '#2a2a2e' : '#3a3a40'); }
  },
  // Casa de sanación: revoque ocre con entramado de madera, techo de tejuelas verdes con musgo, puerta verde,
  // cartel con la cruz, hierbas secándose bajo el alero y la huerta medicinal al costado.
  healer(R) {
    const wall = (u, v, s) => { const n = nz(Math.floor(u / 2), Math.floor(v / 2), 3) < 0.15; return s ? (n ? '#c2ae7a' : '#cdb986') : (n ? '#e4d09a' : '#eedcaa'); };
    const g = eaveHouse(R, { fx0: 7, fx1: 43, top: 36, base: 58, dx: 12, dy: -5, H: 18, ov: 3, wall, gable: (u, v) => nz(Math.floor(u / 2), Math.floor(v / 2), 3) < 0.15 ? '#b8a470' : '#c4b07c' });
    const beam = '#6e4826', beamD = '#5a3a20';
    R(7, 36, 36, 2, beam); R(7, 46, 36, 2, beam); R(7, 36, 2, 22, beam); R(41, 36, 2, 22, beamD); R(18, 36, 2, 10, beam); R(30, 36, 2, 10, beam);
    for (let k = 0; k < 8; k++) { R(9 + k, 38 + k, 1, 1, beamD); R(39 - k, 38 + k, 1, 1, beamD); }   // riostras
    for (let k = 0; k <= 12; k++) { R(43 + k, Math.round(46 + -5 * k / 12), 1, 2, beamD); R(43 + k, Math.round(36 + -5 * k / 12), 1, 1, beamD); }
    seg(R, [54, 31], [54, 52], beamD);
    // puerta verde y ventanas con jardineras de lavanda
    door(R, 21, 49, 58, 8, '#4f7a4a', '#3e6a3a');
    win(R, 11, 40, 5, 4, null, null); win(R, 34, 40, 5, 4, null, null);
    for (const x of [10, 33]) { R(x, 45, 7, 2, '#8a5a30'); for (let i = 0; i < 7; i += 2) R(x + i, 44, 1, 1, i % 4 ? '#f2f1ea' : '#a070c8'); }
    // cartel con la cruz
    R(21, 40, 9, 7, '#8a6a4a'); R(22, 41, 7, 5, '#efe2c4'); R(25, 41, 1, 5, '#d23a4a'); R(23, 43, 5, 1, '#d23a4a');
    sideWin(R, g, 4, 41, 5, 5);
    eaveRoof(R, g, courses({ hi: '#86b464', mid: '#5e8a46', lo: '#4e7a3a', joint: '#3e6a2e', gap: '#2f5222' }), { edge: '#2f5222', edgeL: '#7aa85a', ridge: '#3e6a2e', eave: '#2f5222' });
    for (const [x, y] of [[14, 30], [26, 26], [36, 33], [20, 34], [44, 27]]) { R(x, y, 3, 1, '#9ac46e'); R(x + 1, y - 1, 1, 1, '#b4d880'); }   // musgo
    // hierbas secándose bajo el alero
    for (const [x, col] of [[18, '#7aa04a'], [31, '#a070c8']]) { R(x, 38, 1, 2, '#8a7650'); R(x - 1, 40, 3, 3, col); R(x, 43, 1, 1, hexMix(col, '#000000', 0.3)); }
    plinth(R, g);
    // huerta medicinal con cerco de varas
    fillPoly(R, [[45, 58], [58, 53], [62, 56], [49, 61]], '#7a5a3a');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = 47 + i * 3 + j * 2, y = 56 - Math.round(i * 1.2) + j * 2; R(x, y - 1, 2, 2, '#3e7a2e'); R(x, y - 1, 1, 1, '#6aae48'); R(x + 1, y - 2, 1, 1, ['#c890e0', '#f2d27a', '#f2f1ea', '#e07090'][(i + j) % 4]); }
    for (let k = 0; k < 14; k++) { const x = 48 + k, y = 61 - Math.round(k * 5 / 13); R(x, y, 1, 1, '#a8824a'); if (k % 4 === 0) R(x, y - 2, 1, 3, '#6e4826'); }
  },
  // Colmenar: alero de tablas abierto al frente, con un estante y tres canastos de paja (las abejas entran por la boca
  // de abajo). Debajo, un tarro de miel y el ahumador; al costado, el tocón con el sombrero del apicultor y un cantero.
  apiary(R) {
    const inner = boardTex(['#4e3420', '#46301c', '#36241a']), side = boardTex(['#946436', '#8a5a30', '#6e4422']);
    const g = eaveHouse(R, { fx0: 8, fx1: 46, top: 31, base: 58, dx: 11, dy: -5, H: 11, ov: 3, eave: 1, wall: (u, v, s) => (s ? side : inner)(u, v), gable: () => '#7a5230' });
    R(10, 54, 33, 4, '#3e2a1c');                                                  // piso de tierra, en sombra
    for (const x of [8, 43]) { R(x, 31, 3, 27, '#8a5a2b'); R(x, 31, 1, 27, '#a8743f'); R(x + 2, 31, 1, 27, '#6e4826'); }   // postes
    R(10, 47, 33, 3, '#a8743f'); R(10, 47, 33, 1, '#c58b4a'); R(10, 49, 33, 1, '#7a5230');   // estante
    for (const x of [14, 38]) { R(x, 50, 2, 8, '#6e4826'); R(x, 50, 1, 8, '#8a5a2b'); }
    jar(R, 19, 51); smoker(R, 29, 52);
    for (const [mx] of SKEP_MOUTHS) skep(R, mx, 47);
    eaveRoof(R, g, courses({ hi: '#b07a44', mid: '#946436', lo: '#7e5430', joint: '#6e4626', gap: '#56361c' }), { edge: '#56361c', edgeL: '#b98a52', ridge: '#6e4626', eave: '#56361c' });
    plinth(R, g, 1);
    // tocón con el sombrero de paja del apicultor
    R(0, 52, 7, 6, BARK); R(0, 52, 7, 1, BARK_L); R(1, 52, 5, 1, '#c9a070'); R(6, 53, 1, 5, '#5a3a20');
    R(0, 50, 8, 2, '#e8c46a'); R(0, 51, 8, 1, '#b8923f'); R(2, 47, 4, 3, '#e0b452'); R(2, 47, 4, 1, '#f2d27a'); R(2, 49, 4, 1, '#8a6a2c');
    flowerBed(R);
  },
  // Taberna: planta baja de piedra y alta de entramado con revoque blanco, techo de tejas con chimenea, puerta con farol,
  // ventanas encendidas con macetas, el cartel con un jarro colgado de un brazo de hierro y barricas al costado.
  tavern(R) {
    const UP = 13, stoneF = stoneTex(['#b4b2aa', '#a3a199', '#c2c0b8', '#6e6c66']), stoneS = stoneTex(['#8e8c84', '#7e7c75', '#86847c', '#5f5d57']);
    const plaster = (u, v, s) => { const n = nz(Math.floor(u / 2), Math.floor(v / 2), 9) < 0.12; return s ? (n ? '#cfc4ac' : '#d9cfb8') : (n ? '#e6dcc6' : '#f0e8d6'); };
    const wall = (u, v, s) => (v < UP ? plaster(u, v, s) : (s ? stoneS : stoneF)(u, v));
    const g = eaveHouse(R, { fx0: 6, fx1: 44, top: 30, base: 58, dx: 12, dy: -5, H: 17, ov: 3, wall, gable: (u, v) => plaster(u, v, true) });
    const beam = '#5a3a20', beamL = '#6e4826';
    R(6, 30, 38, 2, beamL); R(6, 30 + UP - 1, 38, 2, beam);                       // entramado del frente
    for (const x of [6, 18, 30, 42]) R(x, 30, 2, UP, x === 42 ? beam : beamL);
    for (let k = 0; k < 10; k++) { R(20 + k, 32 + k, 1, 1, beam); R(29 - k, 32 + k, 1, 1, beam); }   // cruz de San Andrés en el paño del medio
    for (let k = 0; k <= 12; k++) { R(44 + k, Math.round(30 + 1 - 5 * k / 12), 1, 1, beamL); R(44 + k, Math.round(30 + UP - 1 - 5 * k / 12), 1, 2, beam); }   // y del costado
    seg(R, [50, 28], [50, 39], beam);
    win(R, 10, 34, 5, 5); win(R, 34, 34, 5, 5);
    sideWin(R, g, 3, 31, 4, 5);
    // planta baja: puerta con farol y dos ventanas con macetas de geranios
    door(R, 21, 46, 58, 8, '#8a4a2a', '#6a3418');
    R(30, 44, 3, 1, '#3a3d44'); R(30, 45, 3, 4, '#2a2220'); R(31, 46, 1, 2, '#f2d27a');
    for (const x of [10, 35]) { win(R, x, 47, 6, 5, null, null); R(x - 1, 53, 8, 2, '#8a5a30'); for (let i = 0; i < 8; i += 2) R(x - 1 + i, 52, 1, 1, i % 4 ? '#3e7a2e' : '#d23a4a'); }
    sideWin(R, g, 5, 46, 4, 5);
    eaveRoof(R, g, courses({ hi: '#d06a46', mid: '#b8562e', lo: '#a4492a', joint: '#8e3c22', gap: '#7a321c' }), { edge: '#5e2416', edgeL: '#e08a5a', ridge: '#7a321c', eave: '#5e2416' });
    // chimenea de piedra
    const [cx, cy] = TAVERN_CHIMNEY;
    for (let y = cy; y < cy + 13; y++) for (let x = cx - 2; x < cx + 3; x++) R(x, y, 1, 1, x === cx - 2 ? '#b4b2aa' : x === cx + 2 ? '#6e6c66' : (y - cy) % 3 === 2 ? '#7e7c75' : '#9a988f');
    R(cx - 3, cy - 1, 7, 2, '#6e6c66'); R(cx - 1, cy - 1, 3, 1, '#2a1a12');
    plinth(R, g);
    // cartel con el jarro, colgado del brazo de hierro
    R(0, 35, 8, 1, '#3a3d44'); R(6, 34, 1, 3, '#3a3d44'); R(1, 36, 1, 2, '#5a5e66'); R(5, 36, 1, 2, '#5a5e66');
    R(0, 38, 7, 9, '#5a3a20'); R(1, 39, 5, 7, '#a8743f');
    R(2, 41, 3, 4, '#f2c94c'); R(2, 41, 1, 4, '#f8e08a'); R(2, 40, 3, 1, '#fff6e0'); R(5, 42, 1, 2, '#c9a03a');
    // barricas al costado, con un jarro encima
    barrel(R, 47, 49, 6, 9); barrel(R, 54, 51, 6, 8);
    R(49, 47, 2, 2, '#f2c94c'); R(49, 47, 2, 1, '#fff6e0');
  },
  // Molino: torre redonda de piedra encalada, capota de tejuelas y cuatro aspas de lona con su enrejado (giran).
  mill(R, color, f) {
    sack(R, 4, 51); sack(R, 9, 49, '#e8dcc0'); sack(R, 47, 51, '#e8dcc0');
    round(R, 31, 28, 58, 9, 12, 3, roundStone(SAND_ROUND, 3, 0.5));
    for (let x = 19; x <= 43; x++) { const u = (x + 0.5 - 31) / 12; if (Math.abs(u) <= 1) R(x, Math.round(58 + Math.sqrt(1 - u * u) * 3), 1, 2, u < -0.3 ? '#a8a69e' : u < 0.4 ? '#94928a' : '#7e7c75'); }   // cimiento
    // puerta en arco y ventanitas
    R(27, 47, 8, 13, INK); R(28, 46, 6, 1, INK); for (let x = 28; x < 34; x++) R(x, 47, 1, 13, (x - 28) % 3 === 2 ? '#5a3a20' : '#7a5230');
    R(28, 47, 1, 1, INK); R(33, 47, 1, 1, INK); R(32, 53, 1, 2, '#e0b860');
    R(29, 36, 4, 5, INK); R(30, 37, 2, 3, GLOW); R(22, 40, 2, 5, INK); R(22, 41, 1, 3, '#d8b860');
    // capota
    cone(R, 31, 12, 28, 12, 3, TILE_WOOD, 0.6);
    R(30, 9, 2, 4, '#6e4826'); R(29, 8, 4, 2, '#8a5a2b');
    // aspas: eje en el frente de la capota; cada aspa lleva un enrejado de madera con lona
    const hx = 30, hy = 22, a0 = Math.PI / 4 + f * Math.PI / 8;
    for (let b = 0; b < 4; b++) {
      const a = a0 + b * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let r = 5; r <= 20; r += 0.5) for (let w = 0; w <= 5; w += 0.5) {
        const x = hx + ca * r - sa * w, y = hy + sa * r + ca * w, frame = w < 0.6 || w > 4.6 || fl(r, 3) < 0.6 || r > 19.5;
        R(Math.round(x), Math.round(y), 1, 1, frame ? (w < 0.6 ? '#5a3a20' : '#8a5a2b') : ((Math.floor(r / 3) + b) & 1 ? '#efe2c4' : '#ddd0b0'));
      }
      seg(R, [hx, hy], [hx + ca * 5, hy + sa * 5], '#5a3a20');
    }
    R(hx - 2, hy - 2, 4, 4, '#5a3a20'); R(hx - 1, hy - 1, 2, 2, '#8a5a2b'); R(hx - 1, hy - 1, 1, 1, '#b07a44');
  },
};

// ---- ayuntamiento (96x96): castillo con torre del homenaje, muralla almenada, portón y dos torres redondas ----
export function hallFrame(color = '#e0843a') {
  return memo(`HALL|${color}`, () => {
    const c = cv(96, 96), [, R] = painter(c);
    const D = hexMix(color, '#000000', 0.35), Lc = hexMix(color, '#ffffff', 0.3);
    const front = stoneTex(['#b8bcc4', '#a9aeb6', '#c4c8cf', '#7c818a'], 4, 6), side = stoneTex(['#8e939c', '#848992', '#979ca5', '#646870'], 4, 6);
    const wall = (u, v, s) => (s ? side : front)(u, v);
    // torre del homenaje, atrás
    const kp = { fx0: 32, fx1: 62, top: 26, base: 62, dx: 10, dy: -4 };
    prism(R, kp, wall);
    const FL = [31, 24], FR = [63, 24], BR = [73, 20], AP = [52, 8];
    fillPoly(R, [FL, FR, AP], (x, y) => courses({ hi: '#d06a46', mid: '#b8562e', lo: '#a4492a', joint: '#8e3c22', gap: '#7a321c' })(x, y - AP[1]));
    fillPoly(R, [FR, BR, AP], onPlane(FR, [BR[0] - FR[0], BR[1] - FR[1]], [AP[0] - FR[0], AP[1] - FR[1]], (u, v) => courses({ hi: '#a4492a', mid: '#8e3c22', lo: '#7e341e', joint: '#6e2c1a', gap: '#5e2416' })(u, 30 - v)));
    seg(R, FR, AP, '#6e2c1a');
    for (let x = 32; x < 62; x += 5) { R(x, 21, 3, 5, '#c4c8cf'); R(x, 21, 3, 1, '#dcdfe4'); }   // almenas del homenaje
    R(32, 24, 30, 2, '#b8bcc4');
    for (let k = 1; k < 10; k += 3) { const x = 62 + k, y = Math.round(26 - 4 * k / 10); R(x, y - 5, 2, 5, '#979ca5'); }
    R(51, 0, 1, 9, '#5e3d22'); R(51, 0, 1, 1, '#c9a050');                        // mástil (la bandera flamea aparte: flags.js)
    for (const x of [37, 53]) { R(x - 1, 31, 6, 9, INK); R(x, 32, 4, 7, GLOW); R(x, 31, 4, 1, INK); R(x + 2, 32, 1, 7, '#5a3a20'); }   // ventanas en arco
    R(45, 30, 4, 16, color); R(45, 30, 1, 16, Lc); R(48, 30, 1, 16, D); R(45, 46, 2, 1, color); R(46, 34, 2, 3, '#f2c94c');   // estandarte colgado
    // muralla: frente con camino de ronda y almenas
    const cw = { fx0: 14, fx1: 82, top: 58, base: 88, dx: 10, dy: -4 };
    prism(R, cw, wall);
    fillPoly(R, [[14, 58], [82, 58], [86, 56], [18, 56]], '#9a9ea7');                          // camino de ronda
    for (let x = 14; x < 82; x += 6) { R(x, 53, 4, 5, '#c4c8cf'); R(x, 53, 4, 1, '#dcdfe4'); R(x + 3, 54, 1, 4, '#a9aeb6'); }
    for (let x = 16; x < 82; x += 9) if (x < 34 || x > 62) { R(x, 66, 1, 5, INK); }                // aspilleras
    // portón con su torre
    prism(R, { fx0: 36, fx1: 60, top: 48, base: 88, dx: 5, dy: -2 }, wall);
    for (let x = 36; x < 60; x += 5) { R(x, 43, 3, 5, '#c4c8cf'); R(x, 43, 3, 1, '#dcdfe4'); }
    R(41, 52, 3, 4, INK); R(52, 52, 3, 4, INK); R(42, 53, 1, 2, GLOW); R(53, 53, 1, 2, GLOW);
    for (let y = 63; y < 89; y++) { const w = y < 67 ? Math.round(8 * Math.sqrt(1 - ((67 - y) / 5) ** 2)) : 8; R(48 - w - 1, y, (w + 1) * 2, 1, '#dcdfe4'); }   // dovelas
    for (let y = 64; y < 89; y++) { const w = y < 67 ? Math.round(7 * Math.sqrt(1 - ((67 - y) / 4) ** 2)) : 7; R(48 - w, y, w * 2, 1, INK); if (w > 1) for (let x = 48 - w + 1; x < 48 + w - 1; x++) R(x, y, 1, 1, x === 47 || x === 48 ? '#3a2616' : (x - 41) % 3 === 2 ? '#5a3a20' : '#7a5230'); }
    for (const y of [71, 80]) R(42, y, 12, 1, '#4a4f58');
    for (const [x, y] of [[43, 72], [52, 72], [43, 81], [52, 81]]) R(x, y, 1, 1, '#a8aeb8');
    R(47, 76, 1, 2, '#e0b860'); R(48, 76, 1, 2, '#e0b860');
    // estandartes de la aldea a los lados del portón
    for (const x of [25, 66]) {
      R(x - 1, 60, 8, 1, '#5e3d22');
      for (let j = 0; j < 15; j++) for (let i = 0; i < 6; i++) { if (j > 11 && Math.abs(i - 2.5) < j - 11) continue; R(x + i, 61 + j, 1, 1, i === 0 ? Lc : i === 5 ? D : color); }
      R(x + 2, 64, 2, 4, '#f2c94c'); R(x + 1, 65, 4, 1, '#f2c94c');
    }
    R(14, 86, 72, 2, '#6e737c'); for (let k = 0; k <= 10; k++) R(82 + k, Math.round(86 - 4 * k / 10), 1, 2, '#5f636b');
    // torres redondas al frente, con techo cónico y banderín
    for (const tx of [14, 82]) {
      round(R, tx, 44, 88, 9, 9, 2.5, roundStone(STONE_ROUND, 4, 0.55));
      R(tx - 1, 54, 3, 4, INK); R(tx, 55, 1, 2, GLOW); R(tx, 66, 1, 6, INK);
      cone(R, tx, 20, 44, 11, 3, TILE_RED, 1, 3);
      R(tx, 15, 1, 6, '#5e3d22');                                               // mástil del banderín (flamea aparte)
      for (let x = tx - 9; x <= tx + 9; x++) { const u = (x + 0.5 - tx) / 9; if (Math.abs(u) <= 1) R(x, Math.round(88 + Math.sqrt(1 - u * u) * 2.5), 1, 2, u < -0.3 ? '#8e939c' : u < 0.4 ? '#7c818a' : '#646870'); }
    }
    return c;
  });
}

// ---- carreta del mercader (40x32): caja de tablas, toldo a rayas sobre arcos, ruedas con rayos y la vara ----
export function cartFrame() {
  return memo('CART', () => {
    const c = cv(40, 32), [, R] = painter(c);
    const wheel = (wx, wy, far) => {
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const d = Math.hypot(x, y); if (d > 5.2) continue;
        const rim = d > 3.6, spoke = Math.abs(x) < 0.5 || Math.abs(y) < 0.5;
        const col = rim ? (x + y < -1 ? '#a8743e' : x + y > 2 ? '#5a3a20' : '#7a5230') : spoke ? '#9a6a3a' : '#3a2616';
        R(wx + x, wy + y, 1, 1, far ? hexMix(col, '#000000', 0.35) : col);
      }
      R(wx - 1, wy - 1, 2, 2, far ? '#3a2616' : '#d6aa6e');
    };
    wheel(15, 22, true); wheel(31, 22, true);
    // caja: costado y tapa de atrás, frente de tablas
    fillPoly(R, [[31, 15], [36, 13], [36, 20], [31, 22]], '#6e4826');
    R(5, 15, 26, 7, '#9a6a3a'); R(5, 15, 26, 1, '#c08a52'); R(5, 18, 26, 1, '#7a5230'); R(5, 21, 26, 1, '#5a3a20');
    for (const x of [5, 17, 30]) R(x, 15, 1, 7, '#6e4826');
    // toldo: bóveda a lo largo, rayas rojas y crema, más clara arriba a la izquierda
    for (let th = Math.PI; th >= 0; th -= 0.02) {
      const d = (1 - Math.cos(th)) / 2, h = Math.sin(th) * 10;
      for (let x = 6; x <= 30; x++) {
        const px = x + 5 * d, py = 15 - h - 2 * d, red = Math.floor((x - 6) / 3) % 2 === 0, lit = th > 1.2 && th < 2.6 ? 1 : th > 0.5 ? 0 : -1;
        R(Math.round(px), Math.round(py), 1, 1, red ? (lit > 0 ? '#e0505e' : lit === 0 ? '#c83a48' : '#a02c38') : (lit > 0 ? '#fff6e0' : lit === 0 ? '#f2e6c8' : '#d2c4a4'));
      }
    }
    for (let th = 0; th <= Math.PI; th += 0.05) { const d = (1 - Math.cos(th)) / 2; R(Math.round(31 + 5 * d), Math.round(15 - Math.sin(th) * 10 - 2 * d), 1, 1, '#8a2030'); }
    fillPoly(R, [[31, 15], [32, 11], [34, 8], [36, 11], [36, 13]], '#3a2a20');                    // la boca del toldo, oscura
    R(32, 12, 3, 2, '#d6c08e'); R(33, 11, 2, 1, '#a8743e');                                        // carga asomando
    R(36, 19, 4, 1, '#6e4826'); R(39, 18, 1, 2, '#6e4826');                                         // vara
    wheel(10, 23, false); wheel(26, 23, false);
    return c;
  });
}

// Piedra redonda del anillo del fuego (w x h): esquinas comidas, luz arriba a la izquierda, sombra abajo a la derecha,
// alguna con un poco de musgo. Llama en gota: ancha abajo, angosta y ondulada arriba, que se mueve por cuadro.
function boulder(R, x, y, w = 5, h = 3, k = 0, warm = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w * 2 - 1, v = (j + 0.5) / h * 2 - 1; if (u * u + v * v > 1.25) continue;
    const s = -u * 0.5 - v * 0.8 + (nz(x + i, y + j, 70 + k) - 0.5) * 0.5;
    let c = s > 0.55 ? '#bfc3c9' : s > 0 ? '#9ea3ab' : s > -0.6 ? '#848991' : '#686c74';
    if (v < 0 && nz(x + i, y, 77) < 0.12) c = '#7a8a52';
    if (warm && v < 0.2 && u > -0.4) c = hexMix(c, '#f2a65a', warm);           // reflejo del fuego en la cara de adentro
    R(x + i, y + j, 1, 1, c);
  }
}
function flameDrop(R, cx, by, w, h, f, P, seed = 0) {
  for (let j = 0; j < h; j++) {
    const t = j / h, half = w / 2 * (t < 0.22 ? 0.75 + t * 1.1 : Math.pow((1 - t) / 0.78, 1.25));
    const wob = Math.sin(t * 5.5 + f * 1.7 + seed) * t * 1.6;
    const x0 = Math.round(cx - half + wob), x1 = Math.round(cx + half + wob);
    for (let x = x0; x < x1; x++) { const e = Math.abs(x + 0.5 - cx - wob) / Math.max(0.5, half); R(x, by - j, 1, 1, e > 0.72 ? P[0] : e > 0.4 ? P[1] : P[2]); }
  }
}
const FIRE = [['#c8323e', '#e0603e', '#f2a65a'], ['#f2a65a', '#f6c46a', '#f8dc8a'], ['#f8dc8a', '#fff0b8', '#ffffff']];
function blaze(R, cx, by, W, H, f) {
  const hg = [0, 2, 1, 3][f];
  flameDrop(R, cx - 3, by, W * 0.5, H * 0.55 + hg, f, FIRE[0], 2);  flameDrop(R, cx + 3, by, W * 0.5, H * 0.5 + (3 - hg), f, FIRE[0], 4);
  flameDrop(R, cx, by, W, H + hg, f, FIRE[0]); flameDrop(R, cx, by, W * 0.65, H * 0.72 + hg, f, FIRE[1], 1); flameDrop(R, cx, by, W * 0.32, H * 0.42 + hg, f, FIRE[2], 3);
  const sp = [[-3, 1.05], [2, 1.12], [0, 1.2], [4, 0.95]][f]; R(Math.round(cx + sp[0]), Math.round(by - H * sp[1] - hg), 1, 1, '#f6c46a');   // chispa
}

// ---- campamento (64x48): carpa de lona, fogata con anillo de piedras, tronco para sentarse y provisiones ----
export function campFrame(f) {
  return memo(`CAMP|${f}`, () => {
    const c = cv(64, 48), [, R] = painter(c);
    // carpa: hastial al frente y el faldón derecho
    const canvas = (u, v) => fl(u, 6) < 1 ? '#c9b994' : v < 2 ? '#f4ead2' : '#e8dcc0';
    const g = gableFront(R, { fx0: 25, fx1: 51, top: 31, base: 31, dx: 10, dy: -4, H: 20, ov: 1, wall: (u, v) => (fl(u, 7) < 1 ? '#d8cbb0' : '#ece2c8') });
    gableRoof(R, g, (u, v) => { const t = canvas(u, v); return v > 22 ? '#b8a888' : t === '#e8dcc0' ? '#d4c6a4' : t === '#f4ead2' ? '#e4d8bc' : '#b8a888'; }, { edge: '#9a8a6a', ridge: '#f4ead2', trim: '#f4ead2', trimD: '#c9b994' });
    fillPoly(R, [[38, 15], [33, 31], [43, 31]], '#3b2c1e');                                        // entrada
    fillPoly(R, [[38, 15], [33, 31], [30, 31]], '#f4ead2'); fillPoly(R, [[38, 15], [43, 31], [46, 31]], '#c9b994');   // solapas recogidas
    R(31, 24, 3, 1, '#8a7a5e'); R(43, 24, 3, 1, '#8a7a5e');
    R(37, 7, 2, 4, BARK);
    seg(R, [26, 31], [20, 33], '#8a7a5e'); R(19, 33, 2, 2, BARK); seg(R, [61, 27], [57, 22], '#8a7a5e'); R(61, 27, 2, 2, BARK);
    // provisiones a la derecha
    crate(R, 49, 32, 9, 7, 4); crate(R, 52, 25, 7, 6, 3, ['#c08a4e', '#946436', '#7a5230', '#d6aa6e']); sack(R, 43, 33);
    // tronco para sentarse
    for (let x = 22; x < 35; x++) { R(x, 38, 1, 1, BARK_L); R(x, 39, 1, 2, nz(x, 1, 3) < 0.3 ? '#5a3a20' : BARK); R(x, 41, 1, 1, '#4a3020'); }
    R(35, 38, 2, 4, '#c9a070'); R(36, 39, 1, 2, '#a07850'); R(34, 38, 1, 4, '#8a6038');
    // fogata: piedras de atrás, brasas y leños, piedras de adelante y las llamas
    const stone = (x, y, s) => boulder(R, x, y, 4, 3, x, s <= 0 ? 0.3 : 0);
    const ring = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2; return [Math.round(12 + Math.cos(a) * 9 - 2), Math.round(40 + Math.sin(a) * 3.2 - 1), Math.sin(a)]; });
    for (const [x, y, s] of ring) if (s <= 0) stone(x, y, s);
    R(6, 39, 13, 3, '#3a1a10'); R(8, 40, 3, 1, '#d23a4a'); R(14, 40, 2, 1, '#f2a65a');
    R(5, 38, 8, 2, BARK); R(12, 38, 8, 2, BARK_L); R(5, 38, 8, 1, '#a7744a');
    for (const [x, y, s] of ring) if (s > 0) stone(x, y, s);
    blaze(R, 12, 38, 10, 15, f);
    return c;
  });
}

// ---- plaza (80x80, 5x5 casillas): empedrado redondo de anillos de adoquines alrededor del fogón, cordón de piedras
// grandes en el borde, pasto en las juntas de afuera y cuatro bancos de troncos. Va al ras del suelo, debajo de todo. ----
function logH(R, x, y, n = 14) {                                               // tronco acostado, visto desde arriba
  for (let i = 0; i < n; i++) { R(x + i, y, 1, 1, nz(x + i, y, 61) < 0.2 ? '#6e4826' : '#a7744a'); R(x + i, y + 1, 1, 1, '#8a5a2b'); R(x + i, y + 2, 1, 1, BARK); R(x + i, y + 3, 1, 1, '#4a3020'); }
  R(x + n - 1, y, 1, 4, '#c9a070'); R(x + n - 1, y + 1, 1, 2, '#a07850');
}
function logV(R, x, y, n = 14) {
  for (let j = 0; j < n; j++) { R(x, y + j, 1, 1, nz(x, y + j, 62) < 0.2 ? '#6e4826' : '#a7744a'); R(x + 1, y + j, 1, 1, '#8a5a2b'); R(x + 2, y + j, 1, 1, BARK); R(x + 3, y + j, 1, 1, '#4a3020'); }
  R(x, y + n - 1, 4, 1, '#c9a070'); R(x + 1, y + n - 1, 2, 1, '#a07850');
}
export const plazaFrame = () => memo('PLAZA', () => {
  const c = cv(80, 80), [, R] = painter(c), C = 40;
  const COB = ['#c9bfac', '#bdb29d', '#b1a690', '#d2c8b5'];
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
    const dx = x + 0.5 - C, dy = y + 0.5 - C, d = Math.hypot(dx, dy);
    if (d > 38.5) continue;
    const a = Math.atan2(dy, dx) + Math.PI;
    if (d > 37.4) { R(x, y, 1, 1, '#6e6a62'); continue; }                        // canto de afuera
    if (d > 33.2) {                                                             // cordón de piedras grandes
      const s = a * 35.3, k = Math.floor(s / 7.4), j = s - k * 7.4;
      if (j < 1 || d < 34.2) { R(x, y, 1, 1, '#7e7a70'); continue; }
      const t = nz(k, 3, 41);
      R(x, y, 1, 1, dy < -4 && d < 36 ? (t < 0.5 ? '#c6c4bc' : '#bab8b0') : t < 0.33 ? '#a8a69e' : t < 0.66 ? '#9e9c94' : '#b0aea6');
      continue;
    }
    if (d < 8.5) { R(x, y, 1, 1, nz(x, y, 43) < 0.2 ? '#6a645a' : '#7a7468'); continue; }   // losas gastadas bajo el fogón
    const rr = (d - 8.5) / 4.9, ring = Math.floor(rr), t = rr - ring;
    const s = a * d / 5.6 + (ring & 1 ? 0.5 : 0), k = Math.floor(s), j = s - k;
    if (t < 0.2 || j < 0.17) { R(x, y, 1, 1, nz(x, y, 44) < 0.14 && d > 22 ? '#6f8a40' : '#8a8070'); continue; }   // junta (con pasto hacia el borde)
    let col = COB[Math.floor(nz(k + ring * 97, ring, 45) * 4)];
    if (t > 0.8 || j > 0.88) col = hexMix(col, '#000000', 0.12);               // el canto en sombra
    else if (t < 0.42 && j < 0.5) col = hexMix(col, '#ffffff', 0.12);           // y la luz
    R(x, y, 1, 1, col);
  }
  logH(R, 33, 10); logH(R, 33, 66); logV(R, 10, 33); logV(R, 66, 33);
  return c;
});
// ---- fogón de la plaza (32x32): anillo de piedras, leños cruzados sobre brasas y, prendido, llamas de 4 cuadros.
// El centro del anillo va en (16, 24): ahí está el centro de la casilla. ----
export const firePitFrame = (lit, f = 0) => memo(`PIT|${lit ? f : 'x'}`, () => {
  const c = cv(32, 32), [, R] = painter(c);
  const stone = (x, y, back) => boulder(R, x, y, 5, 3, x, back && lit ? 0.32 : 0);
  const ring = Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2; return [Math.round(16 + Math.cos(a) * 11 - 2.5), Math.round(24 + Math.sin(a) * 4.5 - 1.5), Math.sin(a)]; });
  for (const [x, y, s] of ring) if (s <= 0) stone(x, y, true);                   // las de atrás
  for (let y = 20; y <= 28; y++) for (let x = 5; x <= 27; x++) {                // brasas o ceniza
    const e = ((x + 0.5 - 16) / 9.5) ** 2 + ((y + 0.5 - 24) / 3.4) ** 2;
    if (e <= 1) R(x, y, 1, 1, lit ? (nz(x, y, 51) < 0.25 ? '#d23a4a' : nz(x, y, 52) < 0.3 ? '#f2a65a' : '#3a1a10') : (nz(x, y, 53) < 0.3 ? '#8a8480' : '#5a5450'));
  }
  R(8, 22, 16, 2, lit ? BARK : '#3a2a22'); R(8, 22, 16, 1, lit ? '#a7744a' : '#4a3a32');                 // leños
  seg(R, [11, 26], [22, 20], lit ? BARK_L : '#4a3a32', 2);
  if (!lit) { R(12, 23, 2, 1, '#2a2220'); R(18, 22, 3, 1, '#2a2220'); }
  for (const [x, y, s] of ring) if (s > 0) stone(x, y, false);                   // las de adelante
  if (lit) {
    blaze(R, 16, 23, 12, 18, f);
  }
  return c;
});

// ---- muelle: pasarela de tablones sobre pilotes que entra al agua desde la orilla ----
// dir: hacia dónde está el agua (E, W, N, S); len: casillas de agua que cubre. Escala: 16 píxeles por casilla.
// Devuelve { c, ax, ay }: el dibujo y el punto que va sobre el centro de la casilla de tierra.
const PW = { hi: '#c58b4a', mid: '#a8743f', lo: '#9a6a38', dark: '#7a5230', gap: '#5a3a20', beam: '#6e4826', beamHi: '#8a5a2b', post: '#4a3020', postHi: '#6e4826', nail: '#3e2816' };
const WET = 'rgba(12,32,52,0.32)', FOAM = 'rgba(225,240,250,0.75)';
function plank(R, x, y, w, h, k) {                                             // una tabla con su luz y su sombra
  const n = nz(k, 7, 31), base = n < 0.3 ? PW.lo : n < 0.75 ? PW.mid : PW.hi, long = Math.max(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {                    // veta, y gastada (más clara) por donde se camina
    const a = w > h ? i : j, worn = Math.abs(a + 0.5 - long / 2) < long * 0.22, g = nz(x * 3 + i + k, y * 3 + j, 32);
    R(x + i, y + j, 1, 1, g < 0.09 ? PW.dark : g > 0.94 ? '#d6a060' : worn ? hexMix(base, '#e8c890', 0.16) : base);
  }
}
function post(R, x, y, h, wet) {                                               // pilote: madera oscura, mojado abajo
  R(x, y, 2, h, PW.post); R(x, y, 1, h, PW.postHi);
  if (wet) { R(x, y + h - 3, 2, 1, '#4e6a3a'); R(x, y + h - 2, 2, 2, '#33231a'); R(x - 1, y + h - 1, 4, 1, FOAM); }   // algas en la línea del agua
}
function bollard(R, x, y) { R(x, y, 2, 4, PW.post); R(x, y, 2, 1, PW.beamHi); R(x + 1, y + 1, 1, 3, PW.gap); }
function coil(R, x, y) {                                                       // soga enrollada sobre las tablas
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const d = Math.hypot(u, v); if (d <= 2.3) R(x + u, y + v, 1, 1, d > 1.5 ? (u + v < 0 ? '#e8d6a8' : '#b8a070') : d > 0.7 ? '#c9b484' : '#7a6a4a'); }
}
// Lo sólido va al dibujo (que lleva contorno) y las sombras y la espuma, a una capa aparte sin contorno.
function split(c, u) { const [, R0] = painter(c), [, RU] = painter(u); return (x, y, w, h, col) => (col.startsWith('rgba') ? RU : R0)(x, y, w, h, col); }
function pierE(len) {                                                          // pasarela hacia el este (la del oeste es su espejo)
  const A = 2, L = 8 + len * 16 - 3, D = L - A, WD = 10, H = 3, P = 6, mx = 1, ty = 4;
  const c = cv(D + 4, ty + WD + H + P + 2), u = cv(c.width, c.height), R = split(c, u), x1 = mx + D - 1, wx = mx + 8 - A;
  for (let x = wx; x <= x1 + 1; x++) R(x, ty + WD + H, 1, P - 1, WET);                       // sombra de la pasarela sobre el agua
  for (let x = mx, k = 0; x <= x1; x += 3, k++) {                                           // tablas de través
    const w = Math.min(2, x1 - x + 1);
    plank(R, x, ty, w, WD, k);
    R(x, ty, w, 1, PW.hi); R(x, ty + WD - 1, w, 1, PW.dark);
    if (x + 2 <= x1) R(x + 2, ty, 1, WD, PW.gap);
    if (k % 2 === 0) { R(x, ty + 1, 1, 1, PW.nail); R(x, ty + WD - 2, 1, 1, PW.nail); }
  }
  R(mx, ty + WD, D, H, PW.beam); R(mx, ty + WD, D, 1, PW.beamHi);                            // canto de la viga
  for (let x = x1 - 1; x >= wx + 1; x -= 7) post(R, x, ty + WD + H - 1, P, true);             // pilotes en el agua
  R(mx, ty + WD + H, Math.max(0, wx - mx), 1, 'rgba(60,40,20,0.3)');                           // la viga apoya en la arena
  bollard(R, x1 - 1, ty - 3); bollard(R, x1 - 1, ty + WD - 4);
  coil(R, x1 - 6, ty + 3);
  return { c, u, ax: mx - A, ay: ty + WD / 2 + H };
}
function pierNS(len, south) {                                                  // pasarela hacia el sur o el norte
  const A = 2, L = 8 + len * 16 - 3, D = L - A, WD = 10, H = 3, P = 6, mx = 3, ty = 5;
  const c = cv(WD + 7, ty + D + H + P + 2), u = cv(c.width, c.height), R = split(c, u), y1 = ty + D - 1;
  const wet = south ? y => y >= ty - A + 8 : y => y < ty + L - 8;                           // filas sobre el agua
  for (let y = ty + 2; y <= y1 + H; y++) if (wet(y)) R(mx + WD, y, 2, 1, WET);              // sombra al costado
  for (let y = ty, k = 0; y <= y1; y += 3, k++) {                                           // tablas de través
    const h = Math.min(2, y1 - y + 1);
    plank(R, mx, y, WD, h, k);
    R(mx, y, 1, h, PW.hi); R(mx + WD - 1, y, 1, h, PW.dark);
    if (y + 2 <= y1) R(mx, y + 2, WD, 1, PW.gap);
    if (k % 2 === 0) { R(mx + 1, y, 1, 1, PW.nail); R(mx + WD - 2, y, 1, 1, PW.nail); }
  }
  for (let y = south ? y1 - 4 : ty + 3; south ? y >= ty : y <= y1; y += south ? -7 : 7) if (wet(y)) { post(R, mx - 2, y, H + 3, true); post(R, mx + WD, y, H + 3, true); }   // pilotes a los costados
  R(mx, y1 + 1, WD, H, PW.beam); R(mx, y1 + 1, WD, 1, PW.beamHi);                            // canto del frente
  if (south) { R(mx, y1 + 1 + H, WD + 1, P - 1, WET); post(R, mx, y1 + H, P, true); post(R, mx + WD - 2, y1 + H, P, true); bollard(R, mx, y1 - 4); bollard(R, mx + WD - 2, y1 - 4); coil(R, mx + 5, y1 - 7); }
  else { R(mx, y1 + 1 + H, WD, 1, 'rgba(60,40,20,0.3)'); bollard(R, mx, ty - 2); bollard(R, mx + WD - 2, ty - 2); coil(R, mx + 5, ty + 5); }
  return { c, u, ax: mx + WD / 2, ay: south ? ty - A + H : ty + L + H };
}
export const pierFrame = (dir, len) => memo(`PIER|${dir}|${len}`, () => {
  if (dir === 'N' || dir === 'S') return pierNS(len, dir === 'S');
  const e = pierE(len);
  if (dir === 'E') return e;
  const flip = src => { const c = cv(src.width, src.height), x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; };
  return { c: flip(e.c), u: flip(e.u), ax: e.c.width - e.ax, ay: e.ay };
});
// El muelle de antes (cuadrado), para el plano de obra.
export const dockFrame = () => pierFrame('S', 1).c;

// ---- barcos en tres cuartos, con la proa a la derecha: balsa, bote de pesca y barco de carga ----
// Devuelven { c, ax, ay }: el dibujo y el punto de la línea de flotación que va sobre la posición del barco.
const HULL = { cap: '#c58b4a', a: '#8a5a2b', b: '#7a4e26', seam: '#5a3a20', wet: '#4a3020', in: '#5e3d22', inLo: '#4a3020', thwart: '#a8743f' };
const SAIL = { hi: '#f4ecd8', mid: '#e6dcc2', lo: '#cdbf9e', rope: '#6e4826' };
function hull(R, { xs, xb, wl, g, b, depth, color, band = 2 }) {
  for (let x = xs; x <= xb; x++) {
    const gy = Math.round(g(x)), by = Math.round(b(x)), f = Math.round(gy - depth(x));
    for (let y = f; y < gy; y++) R(x, y, 1, 1, y === f ? HULL.thwart : y >= gy - 1 ? HULL.inLo : HULL.in);   // el interior, visto desde arriba
    for (let y = gy; y < by; y++) {
      const t = y - gy;
      let col = t === 0 ? HULL.cap : t <= band ? hexMix(color, t === 1 ? '#fff0d8' : '#2a1a10', t === 1 ? 0.12 : t === band ? 0.35 : 0.15) : y >= wl - 1 ? HULL.wet : (t - band) % 3 === 0 ? HULL.seam : nz(x >> 2, t, 3) < 0.4 ? HULL.b : HULL.a;
      if (t > band && y < wl - 1) {                                            // el casco es curvo: luz arriba, sombra hacia el agua
        const f = (y - gy - band) / Math.max(1, wl - gy - band);
        col = (t - band) % 3 === 1 ? hexMix(col, '#f0c890', 0.18 * (1 - f)) : hexMix(col, '#20140c', f * 0.3);
        if (y >= wl - 3 && nz(x, y, 34) < 0.25) col = '#4e6a3a';               // verdín cerca del agua
      }
      R(x, y, 1, 1, col);
    }
  }
}
function sailTri(R, ax, ay, bx, by, cx2, cy2, color) {                        // vela latina con una franja del color de la aldea
  fillPoly(R, [[ax, ay], [bx, by], [cx2, cy2]], (x, y) => {
    const tt = (y - ay) / Math.max(1, by - ay);
    const u = (x - ax) / Math.max(1, cx2 - ax), sh = u > 0.5 ? hexMix(SAIL.mid, SAIL.lo, Math.min(1, (u - 0.5) * 2)) : x < ax + 2 ? SAIL.hi : hexMix(SAIL.mid, SAIL.hi, 0.4 * (1 - u * 2));
    return Math.abs(tt - 0.55) < 0.09 ? (u > 0.6 ? hexMix(color, '#000000', 0.15) : color) : sh;
  });
}
function sailSq(R, x0, y0, w, h, color) {                                      // vela cuadra hinchada, con dos franjas
  for (let y = y0; y < y0 + h; y++) {
    const bulge = Math.round(Math.sin((y - y0) / (h - 1) * Math.PI) * 1.5);
    for (let x = x0 - bulge; x < x0 + w + bulge; x++) {
      const t = (y - y0) / h, u = (x - x0 + bulge) / (w + 2 * bulge);
      let edge = x < x0 - bulge + 1 ? SAIL.hi : x >= x0 + w + bulge - 2 ? SAIL.lo : u < 0.4 ? hexMix(SAIL.mid, SAIL.hi, 0.5) : SAIL.mid;
      if (t < 0.12) edge = hexMix(edge, SAIL.lo, 0.6);                        // la sombra de la verga
      else if (u > 0.55) edge = hexMix(edge, SAIL.lo, (u - 0.55) * 0.9);      // la tela hinchada: el lado de la derecha en sombra
      R(x, y, 1, 1, (t > 0.3 && t < 0.42) || (t > 0.62 && t < 0.74) ? hexMix(color, '#000000', x >= x0 + w + bulge - 2 ? 0.25 : u > 0.55 ? 0.12 : 0) : edge);
    }
  }
  R(x0 - 1, y0 - 1, w + 2, 1, SAIL.rope);                                     // verga
}
export const boatArt = (kind, color = '#d23a4a') => memo(`BOAT|${kind}|${color}`, () => {
  if (kind === 'raft') {                                                       // balsa: troncos atados, un remo y un banderín
    const c = cv(26, 20), [, R] = painter(c), wl = 17;
    for (let k = 0; k < 4; k++) {                                              // troncos vistos desde arriba, de atrás hacia adelante
      const y = 8 + k * 2;
      R(3, y, 20, 2, k === 3 ? '#6e4826' : '#9a6a38'); R(3, y, 20, 1, k === 3 ? '#8a5a2b' : '#b4804a');
      R(2, y, 1, 2, '#c9a46a'); R(23, y, 1, 2, '#c9a46a'); R(2, y + 1, 1, 1, '#8a6a3a'); R(23, y + 1, 1, 1, '#8a6a3a');   // las puntas cortadas
      for (let x = 5; x < 21; x += 5) if (nz(x, k, 9) < 0.4) R(x, y + 1, 1, 1, '#5e3d22');   // nudos de la corteza
    }
    R(3, 16, 20, 1, '#4a3020');                                                // el tronco del frente, mojado
    for (const x of [6, 18]) for (let y = 8; y <= 16; y++) R(x, y, 1, 1, y % 2 ? '#e8d6a8' : '#b8a070');   // amarras de soga
    R(13, 0, 1, 12, '#5e3d22'); R(12, 0, 1, 12, '#7a5230');                     // palo con una vela cuadrada chica
    sailSq(R, 9, 2, 8, 7, color);
    R(14, 0, 3, 1, color); R(14, 1, 2, 1, hexMix(color, '#000000', 0.25));    // banderín
    for (let k = 0; k < 7; k++) R(5 + k, 9 + (k >> 1), 1, 1, '#c58b4a');                         // el remo
    R(11, 12, 2, 2, '#c58b4a');
    return { c, ax: 13, ay: wl };
  }
  if (kind === 'cargo') {                                                      // barco de carga: casco grande, castillo de popa, dos palos con velas cuadras
    const c = cv(52, 42), [, R] = painter(c), wl = 38;
    const g = x => x >= 22 ? 30 - 5 * ((x - 22) / 25) ** 2 : 30 - 2 * ((22 - x) / 20) ** 2;
    const b = x => x > 38 ? wl - ((x - 38) / 9) ** 2 * 13 : x < 7 ? wl - ((7 - x) / 5) ** 2 * 8 : wl;
    const depth = x => Math.max(0, 6 * Math.sin(Math.PI * (x - 2) / 45));
    hull(R, { xs: 2, xb: 47, wl, g, b, depth, color, band: 3 });
    for (const x of [16, 24, 32]) { R(x, 36 - 3, 2, 2, '#2e2a30'); R(x, 36 - 4, 2, 1, HULL.cap); }   // portas
    for (const [x, w] of [[22, 5], [28, 4]]) {                                // cajas y un barril en cubierta
      R(x, 21, w, 5, '#b4804a'); R(x, 21, w, 1, '#d8a868'); R(x + w - 1, 21, 1, 5, '#8a5a2b'); R(x, 23, w, 1, '#8a5a2b');
    }
    R(34, 21, 3, 5, '#7a5230'); R(34, 22, 3, 1, '#4a4a4a'); R(34, 24, 3, 1, '#4a4a4a'); R(34, 21, 1, 5, '#9a6a38');
    // castillo de popa: un cuarto con su ventana encendida
    R(3, 20, 11, 9, '#8a5a2b'); for (let x = 3; x < 14; x += 3) R(x, 20, 1, 9, '#6e4826');
    R(2, 18, 13, 2, '#6e4826'); R(2, 18, 13, 1, '#a8743f'); R(7, 23, 3, 3, '#3a2616'); R(8, 24, 1, 1, GLOW); R(7, 23, 3, 1, '#5a3a20');
    for (let x = 2; x <= 14; x += 3) R(x, 16, 1, 2, '#6e4826'); R(2, 16, 13, 1, '#8a5a2b');   // baranda
    R(46, 25, 1, 1, '#5e3d22'); R(47, 24, 1, 1, '#5e3d22'); R(48, 23, 1, 1, '#5e3d22'); R(49, 22, 1, 1, '#5e3d22');   // bauprés
    for (const [mxx, top, sx, sy, sw, sh] of [[20, 3, 14, 6, 13, 12], [35, 1, 29, 4, 13, 13]]) {
      R(mxx, top, 2, 29 - top, '#5e3d22'); R(mxx, top, 1, 29 - top, '#7a5230');
      sailSq(R, sx, sy, sw, sh, color);
    }
    R(37, 1, 5, 1, color); R(37, 2, 4, 1, color); R(37, 3, 2, 1, hexMix(color, '#000000', 0.25));   // gallardete
    return { c, ax: 25, ay: wl };
  }
  // bote de pesca: casco de tablas con una franja pintada, dos bancos, vela latina y una red en la popa
  const c = cv(32, 30), [, R] = painter(c), wl = 27;
  const g = x => x >= 14 ? 21 - 4 * ((x - 14) / 14) ** 2 : 21 - 1.5 * ((14 - x) / 11) ** 2;
  const b = x => x > 22 ? wl - ((x - 22) / 6) ** 2 * 10 : x < 6 ? wl - ((6 - x) / 3.5) ** 2 * 6 : wl;
  const depth = x => Math.max(0, 4.2 * Math.sin(Math.PI * (x - 2) / 26));
  hull(R, { xs: 2, xb: 28, wl, g, b, depth, color });
  for (const x of [9, 18]) for (let y = Math.round(g(x) - depth(x)) + 1; y < Math.round(g(x)); y++) R(x, y, 2, 1, HULL.thwart);   // bancos
  for (let k = 0; k < 6; k++) R(4 + (k % 3), 18 + (k >> 1) % 2, 1, 1, k % 2 ? '#8a8a6a' : '#a8a888');   // la red, amontonada en la popa
  R(14, 3, 1, 16, '#5e3d22'); R(13, 3, 1, 16, '#7a5230');                     // el palo
  sailTri(R, 15, 3, 15, 16, 25, 15, color);
  for (let k = 0; k <= 10; k++) R(15 + k, 16 - Math.round(k / 10), 1, 1, SAIL.rope);   // botavara
  R(13, 1, 3, 2, color);                                                       // banderín
  return { c, ax: 15, ay: wl };
});

