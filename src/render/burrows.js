// Madrigueras de conejos y ratoneras, dibujadas según lo cavadas que están: un raspón de tierra suelta, después un pozo
// con la tierra tirada atrás, y al final la boca del túnel con su montículo (con luz de arriba a la izquierda y sombra
// abajo a la derecha, sin borde negro). La tierra recién movida es más oscura y rojiza; la vieja se cubre de pasto.
// La de los zorros es más grande: una boca ancha y alta al pie de un terraplén, con un abanico de tierra pisada adelante y,
// cuando crían, plumas y huesitos de lo que trajeron. Si un zorro la escarbó, la boca queda rota y hay tierra desparramada. La ratonera es chiquita.
import { TILE } from './terrain-render.js';
import { HD_Z } from './hd.js';
import { outlined } from './sprites.js';
import { burrowLook } from '../world/warren.js';

const memo = new Map();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Tierra: seca (vieja) y recién removida.
const DRY = ['#c4a274', '#ae8a5c', '#977449', '#7b5c38', '#63482b'];
const WET = ['#a98258', '#94704a', '#7d5c3b', '#674a2e', '#523a24'];
const HOLE = ['#4a3220', '#35231a', '#251810', '#1c120b'];
const GRASS = ['#6aa040', '#55893a', '#46752f'];
const SNOW = ['#ffffff', '#eef3f8', '#dde6ee'];

// Un montículo elíptico iluminado de arriba a la izquierda. pal: 5 tonos de claro a oscuro.
function mound(x, cx, cy, rx, ry, pal, snow) {
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
    const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry, r = nx * nx + ny * ny;
    if (r > 1) continue;
    const lit = -nx * 0.55 - ny * 0.85 + (1 - r) * 0.35;                  // cara de arriba a la izquierda, más clara
    let k = lit > 0.55 ? 0 : lit > 0.15 ? 1 : lit > -0.25 ? 2 : lit > -0.6 ? 3 : 4;
    if (r > 0.78 && ny > 0.2) k = Math.min(4, k + 1);                     // el pie, en sombra
    x.fillStyle = snow && ny < -0.15 && r < 0.9 ? SNOW[k > 1 ? 2 : k] : pal[k];
    x.fillRect(px, py, 1, 1);
  }
}
// La boca del túnel: más clara arriba (la pared del fondo recibe algo de luz), negra abajo.
function hole(x, cx, cy, rx, ry, pal) {
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
    const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry, r = nx * nx + ny * ny;
    if (r > 1) continue;
    x.fillStyle = r > 0.62 && ny < 0 ? pal[3] : ny < -0.35 ? HOLE[0] : ny < 0.1 ? HOLE[1] : r < 0.5 ? HOLE[3] : HOLE[2];
    x.fillRect(px, py, 1, 1);
  }
}
const dot = (x, px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };

// La boca de la madriguera de zorros (22×15): el terraplén atrás, la boca alta y el abanico de tierra que sacaron.
function foxSprite(L, snow) {
  const c = canvas(22, 15), x = c.getContext('2d'), pal = L.fresh || L.stage < 3 ? WET : DRY;
  if (L.stage < 2) {                                                     // recién empezada: un pozo y la tierra tirada atrás
    mound(x, 11.5, 9, L.stage ? 7 : 5, L.stage ? 3.6 : 2.2, pal, false);
    hole(x, 11, 10.8, L.stage ? 3 : 1.8, L.stage ? 2 : 1.1, pal);
    [[3, 12], [18, 11], [6, 13], [15, 13]].forEach(([a, b], i) => dot(x, a, b, pal[i % 3]));
    return c;
  }
  mound(x, 11.5, 7.2, 9.8, 6.4, pal, snow);
  mound(x, 10.5, 12.2, 9, 2.5, pal, false);                              // el abanico, pisado de tanto entrar y salir
  hole(x, 11, 8.6, 3.9, 3.6, pal);
  [[9, 12], [12, 12], [10, 13], [13, 13]].forEach(([a, b]) => dot(x, a, b, pal[3]));   // huellas en la tierra
  if (L.stage === 3 && !snow) [[2, 6], [3, 4], [5, 2], [8, 1], [13, 1], [16, 2], [18, 4], [20, 7]].forEach(([a, b], i) => {   // pasto que cuelga del terraplén
    dot(x, a, b, GRASS[i % 3]); dot(x, a, b - 1, GRASS[(i + 1) % 3]); if (i % 2) dot(x, a + 1, b, GRASS[(i + 2) % 3]);
  });
  if (L.fed) {                                                           // lo que quedó de las comidas
    dot(x, 4, 12, '#f0ece0'); dot(x, 5, 12, '#e4dcc8'); dot(x, 6, 11, '#f0ece0');
    dot(x, 17, 12, '#f4f1ea'); dot(x, 18, 11, '#d8d0c0'); dot(x, 15, 14, '#e8e0cc');
  }
  return c;
}
function sprite(L, snow) {
  const key = `${L.fox}|${L.fed}|${L.mouse}|${L.stage}|${L.broken}|${L.fresh}|${L.full}|${snow}`;
  if (memo.has(key)) return memo.get(key);
  if (L.fox) { const f = foxSprite(L, snow); memo.set(key, f); return f; }
  const W = L.mouse ? 10 : 16, H = L.mouse ? 6 : 10, c = canvas(W, H), x = c.getContext('2d');
  const pal = L.fresh || L.stage < 3 ? WET : DRY, cx = W / 2;
  if (L.stage === 0) {                                                   // raspón: tierra suelta y un hoyito
    mound(x, cx, H - 2.2, L.mouse ? 2.6 : 4, L.mouse ? 1.2 : 1.6, pal, false);
    hole(x, cx, H - 2.4, L.mouse ? 0.9 : 1.4, 0.7, pal);
    dot(x, cx - (L.mouse ? 3 : 5), H - 2, pal[1]); dot(x, cx + (L.mouse ? 3 : 5), H - 3, pal[2]); dot(x, cx + 2, H - 1, pal[1]);
  } else if (L.stage === 1) {                                            // pozo con la tierra tirada atrás
    mound(x, cx + 0.5, H - 4, L.mouse ? 3.2 : 5, L.mouse ? 1.6 : 2.4, pal, snow);
    hole(x, cx, H - 2.4, L.mouse ? 1.4 : 2.2, L.mouse ? 1 : 1.3, pal);
    dot(x, cx - (L.mouse ? 4 : 6), H - 3, pal[1]); dot(x, cx + (L.mouse ? 4 : 6), H - 2, pal[2]); dot(x, cx - 3, H - 1, pal[2]);
  } else {                                                               // boca del túnel con su montículo
    const big = L.stage === 3;
    mound(x, cx + 0.5, L.mouse ? H - 3.2 : H - 5, L.mouse ? (big ? 4.4 : 3.8) : (big ? 7.4 : 6.2), L.mouse ? 2.4 : (big ? 4.2 : 3.6), pal, snow);
    mound(x, cx - 0.5, H - 2, L.mouse ? 3.6 : 6, L.mouse ? 1.4 : 2, pal, false);   // la tierra que sacaron, delante de la boca
    hole(x, cx, L.mouse ? H - 2.6 : H - 4, L.mouse ? 1.6 : (L.broken ? 3.2 : 2.5), L.mouse ? 1.1 : (L.broken ? 2.3 : 1.9), pal);
    if (big && !L.fresh && !snow) {                                       // la vieja se cubre de pasto en los costados y arriba
      const g = L.mouse ? [[1, H - 3], [W - 2, H - 4], [cx + 2, 0]] : [[1, H - 5], [2, H - 6], [W - 2, H - 6], [W - 3, H - 7], [cx - 3, 1], [cx + 4, 2]];
      g.forEach(([a, b], i) => { dot(x, a, b, GRASS[i % 3]); dot(x, a, b - 1, GRASS[(i + 1) % 3]); });
    }
    if (L.broken) [[1, H - 1], [3, H - 2], [W - 2, H - 1], [W - 4, H - 2], [cx + 5, H - 1], [cx - 6, H - 3]].forEach(([a, b], i) => dot(x, a, b, WET[i % 3]));
    if (L.full && L.mouse) [[cx - 3, H - 1], [cx + 3, H - 1], [cx + 2, H - 2]].forEach(([a, b]) => dot(x, a, b, '#dcc48c'));   // cascarillas de semillas en la entrada
  }
  memo.set(key, c);
  return c;
}

export function drawWarrens(ctx, grid, cam, vw, vh, snowy, pick = null, tick = 0) {
  if (!grid.burrows?.length || cam.z < 1.3) return;
  const t = TILE * cam.z, S = t / 16, hd = cam.z >= HD_Z * 0.8;
  for (const b of grid.burrows) {
    const sx = cam.x + b.x * t, sy = cam.y + b.y * t;
    if (sx < -t || sy < -t || sx > vw + t || sy > vh + t) continue;
    const L = burrowLook(b, tick);
    if (hd) {
      const sp = sprite(L, snowy > 0.5), w = sp.width * S, h = sp.height * S;
      const dx = sx + (t - w) / 2, dy = sy + t * 0.92 - h;
      if (pick === b) ctx.drawImage(outlined(sp, '#f2c94c'), dx - S, dy - S, w + 2 * S, h + 2 * S);
      else ctx.drawImage(sp, dx, dy, w, h);
    } else {
      const k = L.mouse ? 0.18 : L.fox ? 0.42 : 0.3;
      ctx.fillStyle = L.stage < 2 ? '#8a6a42' : '#2a1a10';
      ctx.fillRect(Math.round(sx + t * (0.5 - k / 2)), Math.round(sy + t * 0.6), Math.ceil(t * k), Math.ceil(t * k * 0.6));
    }
  }
}
