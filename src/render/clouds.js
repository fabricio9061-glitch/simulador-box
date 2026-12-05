// Nubes pixel que cruzan el mundo despacio, con su sombra sobre la tierra. Solo se ven de lejos: al acercarse se desvanecen.
import { hash } from '../core/rng.js';

const SHAPES = 4, cache = [];
// Nube armada con varios círculos; abajo un tono gris azulado para que tenga volumen. Medidas en píxeles del mapa.
function cloudSprite(k) {
  if (cache[k]) return cache[k];
  const W = 44 + k * 6, H = 20, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), own = new Uint8Array(W * H);
  const n = 4 + (k % 3);
  for (let b = 0; b < n; b++) {
    const cx = 8 + (W - 16) * (b / (n - 1)) + (hash(k, b, 3) - 0.5) * 6, cy = 12 - Math.sin(Math.PI * b / (n - 1)) * 4 + (hash(k, b, 4) - 0.5) * 2;
    const r = 5 + hash(k, b, 5) * 3 + Math.sin(Math.PI * b / (n - 1)) * 2;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) if ((px - cx) ** 2 + ((py - cy) * 1.25) ** 2 <= r * r) own[py * W + px] = 1;
  }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    if (!own[py * W + px]) continue;
    const below = py + 2 < H && own[(py + 2) * W + px], under = py >= H - 1 || !own[(py + 1) * W + px], top = py === 0 || !own[(py - 1) * W + px];
    x.fillStyle = under ? '#a9b9d6' : !below ? '#d3ddef' : top ? '#ffffff' : '#f2f6fc';
    x.fillRect(px, py, 1, 1);
  }
  return (cache[k] = c);
}

// Dibuja las nubes. mapW/mapH en píxeles del mapa; t en ms.
export function drawClouds(ctx, cam, t, mapW, mapH, seed, vw, vh) {
  const fade = Math.max(0, Math.min(1, (3.2 - cam.z) / 1.6));           // de cerca no hay nubes
  if (fade <= 0) return;
  const count = Math.max(3, Math.round(mapW * mapH / 110000)), span = mapW + 320;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < count; i++) {
    const k = Math.floor(hash(i, 1, seed + 41) * SHAPES), img = cloudSprite(k), sc = 2.2 + hash(i, 2, seed + 41) * 1.6;
    const speed = 0.0012 + hash(i, 3, seed + 41) * 0.0012;               // píxeles del mapa por milisegundo
    const wx = ((hash(i, 4, seed + 41) * span + t * speed) % span) - 200, wy = hash(i, 5, seed + 41) * (mapH - 30) + 5;
    const sx = cam.x + wx * cam.z, sy = cam.y + wy * cam.z, w = img.width * sc * cam.z, h = img.height * sc * cam.z;
    if (sx > vw || sy > vh + 120 * cam.z || sx + w < 0 || sy + h + 120 * cam.z < 0) continue;
    ctx.globalAlpha = 0.22 * fade; ctx.filter = 'brightness(0)';         // sombra abajo a la derecha
    ctx.drawImage(img, sx + 10 * sc * cam.z, sy + 16 * sc * cam.z, w, h);
    ctx.filter = 'none'; ctx.globalAlpha = 0.9 * fade;
    ctx.drawImage(img, sx, sy, w, h);
  }
  ctx.restore();
}
