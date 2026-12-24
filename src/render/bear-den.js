// La osera, según lo cavada que está: arañazos en la tierra, un pozo con la tierra al lado, el hueco en la barranca y, al
// final, la boca bajo un alero de pasto con raíces colgando y un abanico de tierra pisada adelante. El lomo es del mismo color
// que el suelo de alrededor y se deshace en los bordes: es el terreno que se levanta, no algo apoyado encima. En invierno la nieve lo tapa y
// solo queda el agujero por donde respira. La que nadie cuida se hunde. Cada una sale distinta.
import { TILE } from './terrain-render.js';
import { vnoise, bayer } from './noise.js';
import { outlined } from './sprites.js';
import { hash } from '../core/rng.js';
import { RGB } from '../world/biomes.js';
import { snowCover } from '../world/seasons.js';

const W = 64, H = 46, CX = 32, FOOT = 34, memo = new Map();
const WET = [[138, 104, 70], [114, 84, 55], [92, 66, 43], [70, 49, 32]], DRY = [[176, 144, 100], [152, 122, 82], [126, 99, 66], [98, 75, 50]];
const DEEP = [[24, 17, 13], [36, 26, 19], [52, 37, 26]], ROOT = [[132, 100, 66], [98, 70, 44], [70, 48, 30]], STRAW = [[206, 178, 104], [176, 144, 78], [150, 108, 56]], SNOW = [[244, 247, 252], [224, 232, 244], [198, 210, 230]];

export const denStage = o => o.dmg > 0.75 ? 4 : o.prog >= 1 ? 3 : o.prog > 0.5 ? 2 : o.prog > 0.18 ? 1 : 0;
function sprite(o, grid, tick, snow) {
  const st = denStage(o), fresh = tick - (o.used ?? 0) < 1200 || st < 3, bed = o.bed > 0.4, shut = snow && st === 3 && grid.season === 3;
  const key = `${o.x}|${o.y}|${grid.map.seed}|${st}|${snow}|${fresh}|${bed}`;
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 120) memo.clear();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data, sd = Math.floor(hash(o.x, o.y, 417) * 9999), side = sd % 2 ? 1 : -1;
  const turf = RGB[grid.map.bio[o.y * grid.w + o.x]], pal = fresh ? WET : DRY, n = (a, b, k) => vnoise(a, b, sd + k);
  const put = (a, b, col) => { if (a < 0 || b < 0 || a >= W || b >= H) return; const q = (b * W + a) * 4; d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2]; d[q + 3] = 255; };
  // un montón de tierra suelta: luz de arriba a la izquierda, terrones, el borde se desparrama
  const soil = (cx, cy, rx, ry, k = 0) => {
    for (let py = Math.floor(cy - ry - 1); py <= cy + ry + 1; py++) for (let px = Math.floor(cx - rx - 1); px <= cx + rx + 1; px++) {
      const u = (px + 0.5 - cx) / rx, v = (py + 0.5 - cy) / ry, r = u * u + v * v + (n(px / 3, py / 2, 20 + k) - 0.5) * 0.5;
      if (r > 1 || (r > 0.7 && (r - 0.7) / 0.3 > 0.5 + bayer(px, py))) continue;
      const lit = 1.5 + u * 0.7 + v * 1.1 + (n(px / 1.6, py / 1.6, 21 + k) - 0.5) * 2.2;
      put(px, py, snow && n(px / 2.5, py / 1.5, 22 + k) < 0.74 ? SNOW[lit > 1.6 ? 1 : 0] : pal[Math.max(0, Math.min(3, Math.round(lit)))]);
    }
  };
  if (st === 0) {                                                        // probó la tierra: arañazos
    soil(CX, FOOT - 3, 9, 4);
    for (let k = 0; k < 4; k++) for (let q = 0; q < 6; q++) put(CX - 6 + k * 3 + Math.round(q * 0.4), FOOT - 6 + q, pal[3]);
  } else if (st === 1) {                                                 // un pozo, con la tierra tirada a un costado
    soil(CX + side * 9, FOOT - 5, 10, 5); soil(CX, FOOT - 2, 13, 4.5, 3);
    for (let py = -4; py <= 4; py++) for (let px = -8; px <= 8; px++) { const r = (px / 7.5) ** 2 + (py / 3.6) ** 2 + (n(px / 3, py / 2, 24) - 0.5) * 0.3; if (r < 1) put(CX + px, FOOT - 4 + py, py < -1 ? pal[3] : DEEP[r > 0.6 ? 2 : 1]); }
  } else {
    const big = st === 2 ? 0.78 : 1, sunk = st === 4, rx = 27 * big, ry = (sunk ? 13 : 21) * big, by = FOOT - 1;
    const lipW = 13 * big, lip = px => by - (sunk ? 7 : 15) * big + ((px - CX) / lipW) ** 2 * 5 * big + (n(px / 3, 2, 1) - 0.5) * 3;   // hasta dónde baja el alero
    const hw = (sunk ? 5 : 8.2) * big, hh = (sunk ? 4 : 12) * big;
    for (let py = 0; py < by + 3; py++) for (let px = 0; px < W; px++) {
      const u = (px + 0.5 - CX - side * 2) / rx, v = (py + 0.5 - by) / ry, r = u * u * (v > 0 ? 1.3 : 1) + v * v + (n(px / 5, py / 4, 2) - 0.5) * 0.28;
      if (r > 1 || (r > 0.72 && (r - 0.72) / 0.28 > 0.5 + bayer(px, py))) continue;   // el lomo se pierde en el suelo
      const L = lip(px), a = (px + 0.5 - CX) / hw, b = (by + 1 - py) / hh, m = Math.abs(a) ** 2.2 + b * b + (n(px / 2.5, py / 2.5, 3) - 0.5) * 0.22;
      const wall = ((px + 0.5 - CX) / lipW) ** 2 + ((by - py) / (17 * big)) ** 2 + (n(px / 2.5, py / 2.5, 13) - 0.5) * 0.35;
      if (py > L && wall < 1 && (!snow || m < 1.5)) {                            // bajo el alero: la tierra cortada y la boca
        if (m < 1 && b > -0.1) { const q = (1 - m) * 1.5 + b * 0.35 + bayer(px, py) * 0.25; put(px, py, DEEP[q > 0.6 ? 0 : q > 0.25 ? 1 : 2]); continue; }
        let k = 1.6 + (px - CX) / lipW * 0.8 + (n(px / 2, py / 3, 4) - 0.5) * 2 + (py - L < 2.5 ? 1.2 : 0);   // la sombra del alero
        put(px, py, pal[Math.max(0, Math.min(3, Math.round(k)))]); continue;
      }
      // el lomo de pasto: claro arriba a la izquierda, sombra a la derecha, con briznas
      let f = 1.03 - u * 0.22 - Math.max(0, r - 0.45) * (u > 0 ? 0.55 : -0.12) - (v + 0.55) * 0.18 + (n(px / 4, py / 3, 5) - 0.5) * 0.16 + bayer(px >> 1, py >> 1) * 0.06;
      if (L - py < 1.6 && L - py >= 0 && Math.abs(px - CX) < lipW) f *= 1.16;             // el filo del alero
      const w = Math.floor((py + (hash(px, 9, sd) > 0.5 ? 1 : 0)) / 3), g = hash(px >> 1, w, sd + 6);      // matas en hileras que siguen la curva del lomo
      if (g > 0.8) f *= (py + px) % 3 ? 0.8 : 1.12; else if (g < 0.06) f *= 1.16;
      put(px, py, snow ? SNOW[u > 0.45 ? 2 : bayer(px, py) > 0.2 ? 1 : 0] : turf.map(q => Math.min(255, q * f)));
    }
    soil(CX - side * 3, FOOT + 3, (st === 2 ? 17 : 15) * big, st === 2 ? 5.5 : 4.2, 7);   // lo que sacó de adentro
    if (st === 2) soil(CX - side * 13, FOOT - 1, 8, 5, 9);
    if (!sunk) for (let px = -Math.round(hw * 0.8); px <= hw * 0.8; px++) for (let py = 0; py < 3; py++) if (hash(px, py, sd + 8) > 0.25 + py * 0.1) put(CX + px, FOOT + py - 1, bed ? STRAW[Math.floor(hash(px, py, sd + 9) * 3)] : pal[2 + (px & 1)]);   // el umbral, con la cama que asoma
    // raíces y briznas que cuelgan del alero
    const nr = o.root ? 9 : 5;
    for (let k = 0; k < nr; k++) {
      let px = CX + (hash(k, 1, sd) - 0.5) * lipW * 1.7, py = lip(px) - 1; const L = 2 + hash(k, 2, sd) * (o.root ? 8 : 5), dx = (hash(k, 3, sd) - 0.5) * 0.7;
      for (let q = 0; q < L; q++) { put(Math.round(px), Math.round(py + q), ROOT[q < 1 ? 0 : q < L * 0.6 ? 1 : 2]); px += dx + (hash(k, q, sd + 10) - 0.5) * 0.8; }
    }
    if (o.root && !sunk) for (const s of [-1, 1]) for (let q = 0; q < 15 * big; q++) {      // dos raíces gruesas que abrazan la boca
      const px = Math.round(CX + s * (4 + Math.sqrt(q) * 2.4 + (n(q / 3, s, 11) - 0.5) * 2)), py = Math.round(by - 17 * big + q * 1.05);
      put(px, py, ROOT[0]); put(px + 1, py, ROOT[1]); put(px + 2, py, ROOT[2]);
    }
    if (!snow) for (let px = Math.round(CX - lipW); px < CX + lipW; px++) if (hash(px, 4, sd) > 0.45) { const L = Math.round(lip(px)); for (let q = -1; q < 1 + hash(px, 5, sd) * 3; q++) put(px, L + q, turf.map(v => v * (q < 0 ? 1.15 : q > 0 ? 0.62 : 0.85))); }
    if (shut) for (let py = by - 12; py < FOOT + 3; py++) for (let px = CX - 10; px <= CX + 10; px++) {   // la nieve tapa la entrada y deja un respiradero
      const vent = ((px - CX - side) / 3.4) ** 2 + ((py - by + 7.5) / 2.8) ** 2, r = ((px - CX) / 10) ** 2 + ((py - by + 1) / 9) ** 2 + (n(px / 3, py / 3, 12) - 0.5) * 0.3;
      if (r < 1 && vent > 1) put(px, py, SNOW[vent < 1.6 ? 2 : (px - CX) / 10 - (py - by) / 20 > 0.7 ? 1 : 0]);
    }
    if (!snow && !fresh) for (let k = 0; k < 8; k++) { const px = Math.round(CX + (hash(k, 6, sd) - 0.5) * 30), py = FOOT + 2 + Math.floor(hash(k, 7, sd) * 4); if (Math.abs(px - CX) > 5) for (let q = 0; q < 3; q++) put(px, py - q, turf.map(v => v * (q ? 1.05 : 0.7))); }   // la tierra vieja junta pasto
  }
  x.putImageData(img, 0, 0);
  memo.set(key, c);
  return c;
}

// who: { zz: cuántos duermen adentro, dig: si hay uno cavando }.
export function drawBearDen(ctx, cam, grid, o, who, timeMs, sel = false) {
  const S = TILE * cam.z / 16, tick = grid.tickNow ?? 0, white = snowCover(tick), sp = sprite(o, grid, tick, white > 0.5), cx = cam.x + (o.x + 0.5) * TILE * cam.z, foot = cam.y + (o.y + 1) * TILE * cam.z;
  const x = cx - CX * S, y = foot - (FOOT + 1) * S;
  if (sel) ctx.drawImage(outlined(sp, '#f2c94c'), x - S, y - S, (W + 2) * S, (H + 2) * S);
  else if (white > 0 && white < 1) {                                       // la nieve se junta (o se derrite) de a poco, como en el suelo
    ctx.drawImage(sprite(o, grid, tick, false), x, y, W * S, H * S);
    ctx.globalAlpha = white; ctx.drawImage(sprite(o, grid, tick, true), x, y, W * S, H * S); ctx.globalAlpha = 1;
  } else ctx.drawImage(sp, x, y, W * S, H * S);
  if (who?.zz) drawSleepers(ctx, grid, cx, foot, S, timeMs);
}
// Hay alguien durmiendo adentro: el aliento y las "z" que salen por la boca (de la osera o de la cueva).
export function drawSleepers(ctx, grid, cx, foot, S, timeMs) {
  ctx.save();
  if (grid.season === 3) for (let k = 0; k < 3; k++) {                    // el aliento que sale por el agujero en la nieve
    const t = (timeMs / 3200 + k / 3) % 1, r = Math.ceil((1 + t * 2.5)) * S;
    ctx.globalAlpha = 0.4 * Math.sin(t * Math.PI); ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round((cx + Math.sin(t * 5 + k) * 2 * S) / S) * S - r / 2, foot - (9 + t * 14) * S, r, r);
  }
  ctx.fillStyle = '#e8f0ff'; ctx.strokeStyle = '#1a1830'; ctx.lineWidth = Math.max(1, S * 0.8); ctx.textAlign = 'center';
  for (let k = 0; k < 3; k++) {                                          // "z" que suben y se desvanecen
    const t = (timeMs / 2600 + k / 3) % 1;
    ctx.globalAlpha = Math.sin(t * Math.PI); ctx.font = `700 ${Math.max(7, (6 + k * 2 + t * 3) * S)}px "Pixelify Sans", sans-serif`;
    ctx.strokeText('z', cx + (8 + t * 9 + k * 2) * S, foot - (18 + t * 22) * S); ctx.fillText('z', cx + (8 + t * 9 + k * 2) * S, foot - (18 + t * 22) * S);
  }
  ctx.restore();
}
// De lejos: una manchita de tierra con el agujero.
export function drawBearDensFar(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z;
  for (const o of grid.bearDens ?? []) {
    if (o.cave != null) continue;                                       // es una cueva: la dibuja render/caves.js
    const x = cam.x + (o.x + 0.5) * t, y = cam.y + (o.y + 0.7) * t;
    if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    ctx.fillStyle = '#8a6844'; ctx.fillRect(Math.round(x - t * 0.7), Math.round(y - t * 0.3), Math.ceil(t * 1.4), Math.ceil(t * 0.7));
    if (o.prog > 0.18) { ctx.fillStyle = '#2a1d15'; ctx.fillRect(Math.round(x - t * 0.3), Math.round(y - t * 0.25), Math.ceil(t * 0.6), Math.ceil(t * 0.4)); }
  }
}
