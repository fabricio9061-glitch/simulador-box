// Nubes que cruzan el mundo despacio, con su sombra sobre la tierra. Solo se ven de lejos: al acercarse se desvanecen.
// Cada una es un montón de copos redondos amontonados, con el mismo grano que el suelo: el sol les da arriba a la izquierda,
// quedan azuladas del otro lado, y el borde se deshilacha y deja ver lo que hay abajo.
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';

const SHAPES = 6, PX = 0.75, cache = [];                                // PX: medida del mapa de cada punto (8 por casilla, como el suelo)
const TONES = [[138, 154, 194], [166, 181, 214], [194, 207, 231], [219, 228, 243], [239, 243, 249], [255, 253, 246]];   // de la sombra a la luz
const LIGHT = [-0.5, -0.62, 0.6];

// Los copos: grandes en el medio, chicos alrededor. La altura de cada punto es la del copo más alto que lo tapa.
function puffs(k) {
  const r = q => hash(k, q, 71), long = 44 + r(1) * 40, deep = long * (0.36 + r(2) * 0.14), out = [], n = 30 + Math.floor(long / 3);
  for (let i = 0; i < n; i++) {
    const a = hash(k, i, 72) * 6.283, d = Math.sqrt(hash(k, i, 73)), edge = 1 - d * 0.62;
    out.push([Math.cos(a) * d * long, Math.sin(a) * d * deep * (0.8 + 0.4 * hash(k, i, 74)), (6 + hash(k, i, 75) * 8 + long * 0.13) * edge, edge * 13]);
  }
  return { list: out, w: Math.ceil(long + 22) * 2, h: Math.ceil(deep + 26) * 2 };
}
function cloudSprite(k) {
  if (cache[k]) return cache[k];
  const { list, w: W, h: H } = puffs(k), white = document.createElement('canvas'), shade = document.createElement('canvas');
  white.width = shade.width = W; white.height = shade.height = H;
  const a = white.getContext('2d'), b = shade.getContext('2d'), ia = a.createImageData(W, H), ib = b.createImageData(W, H), A = ia.data, B = ib.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x - W / 2 + (vnoise(x / 6, y / 6, k + 80) - 0.5) * 7, wy = y - H / 2 + (vnoise(x / 6, y / 6, k + 90) - 0.5) * 7;
    let top = -1, lit = 0, thick = 0;
    for (const [cx, cy, r, z] of list) {
      const dx = (wx - cx) / r, dy = (wy - cy) / r, q = dx * dx + dy * dy;
      if (q >= 1) continue;
      const up = Math.sqrt(1 - q), high = z + up * r * 0.8;
      thick += up;
      if (high > top) { top = high; lit = dx * LIGHT[0] + dy * LIGHT[1] + up * LIGHT[2]; }
    }
    if (top < 0) continue;
    const fluff = vnoise(x / 3.2, y / 2.6, k + 100), o = (y * W + x) * 4, thin = thick * (0.55 + fluff * 0.9);
    if (thin < 0.22) continue;
    // de qué lado del montón está (la panza de la nube, abajo a la derecha, queda en sombra) y qué cara le da al sol cada copo
    const side = -(wx / W * 0.9 + wy / H * 1.5), t = Math.max(0, Math.min(5, Math.round(1.9 + lit * 3 + side * 1.9 + (fluff - 0.5) * 1.2)));
    const col = TONES[t];
    A[o] = col[0]; A[o + 1] = col[1]; A[o + 2] = col[2]; A[o + 3] = thin < 0.45 ? 90 : thin < 0.8 ? 165 : 240;
    B[o] = 22; B[o + 1] = 28; B[o + 2] = 66; B[o + 3] = thin < 0.6 ? 44 : 80;
  }
  a.putImageData(ia, 0, 0); b.putImageData(ib, 0, 0);
  return (cache[k] = { white, shade });
}

// Dibuja las nubes. mapW/mapH en píxeles del mapa; t en ms.
export function drawClouds(ctx, cam, t, mapW, mapH, seed, vw, vh) {
  const fade = Math.max(0, Math.min(1, (3.2 - cam.z) / 1.6));           // de cerca no hay nubes
  if (fade <= 0) return;
  const count = Math.max(3, Math.round(mapW * mapH / 110000)), span = mapW + 320, z = cam.z, seen = [];
  for (let i = 0; i < count; i++) {
    const img = cloudSprite(Math.floor(hash(i, 1, seed + 41) * SHAPES));
    const speed = 0.0012 + hash(i, 3, seed + 41) * 0.0012;               // píxeles del mapa por milisegundo
    const wx = ((hash(i, 4, seed + 41) * span + t * speed) % span) - 200, wy = hash(i, 5, seed + 41) * (mapH - 30) - 10;
    const x = Math.round(cam.x + wx * z), y = Math.round(cam.y + wy * z), w = img.white.width * PX * z, h = img.white.height * PX * z;
    if (x > vw || y > vh || x + w + 26 * z < 0 || y + h + 38 * z < 0) continue;
    seen.push([img, x, y, w, h]);
  }
  if (!seen.length) return;
  ctx.save(); ctx.imageSmoothingEnabled = z < 1.3; ctx.imageSmoothingQuality = 'high';   // de muy lejos los puntos son más chicos que la pantalla
  ctx.globalAlpha = fade;
  for (const [img, x, y, w, h] of seen) ctx.drawImage(img.shade, x + 26 * z, y + 38 * z, w, h);   // todas las sombras, debajo de todas las nubes
  for (const [img, x, y, w, h] of seen) ctx.drawImage(img.white, x, y, w, h);
  ctx.restore();
}
