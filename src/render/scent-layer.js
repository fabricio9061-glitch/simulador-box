// La capa "Olores" (Ver → Olores): cada olor del mundo como una bruma suave de color, que se corre con el viento.
// Rojo: los cazadores · verde: los que comen plantas (y los bichos) · azul: la gente · violeta: carroña ·
// ámbar: marcas de territorio · amarillo: nidos con huevos y hormigueros · gris: humo.
// Se pinta sobre un lienzo chico (2 píxeles por casilla) que se rehace 4 veces por segundo y se estira suave sobre el mapa.
import { tr } from '../core/lang.js?v=827';
import { TILE } from './terrain-render.js?v=827';
import { FOODWEB } from '../data/foodweb.js';
import { eachScent, windText, MARK, CARRION, SMOKE, NEST, HEAT } from '../world/scent.js';

const PX = 2;
let cv = null, img = null, acc = null, at = -1e9;
const COL = { heat: [255, 140, 205], pred: [255, 104, 82], plant: [128, 220, 110], human: [110, 170, 255], carr: [190, 116, 230], mark: [246, 184, 70], nest: [250, 232, 120], smoke: [205, 205, 210] };
const CLS = new Map();
function colorOf(k, t) {
  if (t === SMOKE) return COL.smoke;
  if (t === HEAT) return COL.heat;                                     // una hembra en celo
  if (t === CARRION) return COL.carr;
  if (t === NEST || k === 'ant' && t === MARK) return COL.nest;
  if (t === MARK) return COL.mark;
  let c = CLS.get(k);
  if (!c) {
    const f = FOODWEB[k], lv = f?.level ?? 1;
    c = k === 'human' ? COL.human : lv >= 3 && !f?.scavenger ? COL.pred : f?.scavenger ? COL.carr : COL.plant;
    CLS.set(k, c);
  }
  return c;
}
// Pinta la bruma. w, h: casillas del mapa.
export function drawScentLayer(ctx, cam, w, h, tick, wd, nowMs) {
  const W = w * PX, H = h * PX;
  if (!cv || cv.width !== W || cv.height !== H) {
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    img = cv.getContext('2d').createImageData(W, H); acc = new Float32Array(W * H * 4);
  }
  if (nowMs - at > 250) {
    at = nowMs; acc.fill(0);
    eachScent(tick, wd, (x, y, f, k, t) => {
      const c = colorOf(k, t), v = Math.min(1, f * 1.6);
      const r = t === SMOKE ? 4 : t === MARK || t === CARRION ? 3 : 2;
      const px0 = Math.round(x * PX), py0 = Math.round(y * PX);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const px = px0 + dx, py = py0 + dy;
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const fall = 1 - (dx * dx + dy * dy) / ((r + 1) * (r + 1));
        if (fall <= 0) continue;
        const a = v * fall, o = (py * W + px) * 4;
        acc[o] += c[0] * a; acc[o + 1] += c[1] * a; acc[o + 2] += c[2] * a; acc[o + 3] += a;
      }
    });
    const d = img.data;
    for (let i = 0; i < W * H; i++) {
      const o = i * 4, a = acc[o + 3];
      if (a <= 0.001) { d[o + 3] = 0; continue; }
      d[o] = acc[o] / a; d[o + 1] = acc[o + 1] / a; d[o + 2] = acc[o + 2] / a; d[o + 3] = 200 * (1 - Math.exp(-a * 1.4));
    }
    cv.getContext('2d').putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = 0.85;
  ctx.drawImage(cv, cam.x, cam.y, w * TILE * cam.z, h * TILE * cam.z);
  ctx.restore();
}
// El viento, arriba a la derecha (debajo de la tuerca): una flecha hacia donde sopla y en palabras de dónde viene.
// right, y: el borde derecho y de arriba del cartel.
export function drawWindBadge(ctx, wd, right, y) {
  const text = tr(windText(wd)), fs = 12;
  ctx.save();
  ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`; ctx.textBaseline = 'middle';
  const wdt = ctx.measureText(text).width + 40, hh = 26, x = Math.round(right - wdt);
  ctx.fillStyle = 'rgba(20,22,31,0.92)'; ctx.beginPath(); ctx.roundRect(x, y, wdt, hh, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(214,232,196,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x + 0.5, y + 0.5, wdt - 1, hh - 1, 13); ctx.stroke();
  const ax = x + 15, ay = y + hh / 2, L = 6 + wd.s * 3;
  ctx.translate(ax, ay); ctx.rotate(wd.a);
  ctx.strokeStyle = '#d8bdf6'; ctx.fillStyle = '#d8bdf6'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L - 2, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(L + 1, 0); ctx.lineTo(L - 4, -4); ctx.lineTo(L - 4, 4); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.save();
  ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eef3e4'; ctx.fillText(text[0].toUpperCase() + text.slice(1), x + 30, y + hh / 2 + 0.5);
  ctx.restore();
}
