// Clima en pantalla: el manto de nieve sobre la tierra (se dibuja una vez y se funde con la estación),
// la lluvia y los copos que caen, y un tinte suave de color según la estación.
import { TILE } from './terrain-render.js';
import { FIRST_LAND } from '../world/biomes.js';
import { hash } from '../core/rng.js';
import { wildfireFrame } from './hd.js';
import { outlined } from './sprites.js';
import { burst } from '../core/fx.js';

let snow = null, snowKey = '';
// Capa de nieve: cada píxel de tierra blanco azulado, con manchas más finas en los bordes y donde hay pasto alto.
export function snowLayer(map) {
  const key = `${map.seed}|${map.W}|${map.H}|${map.version ?? 0}`;
  if (snow && snowKey === key) return snow;
  const T = TILE, IW = map.W * T, IH = map.H * T;
  snow = document.createElement('canvas'); snow.width = IW; snow.height = IH;
  const x = snow.getContext('2d'), img = x.createImageData(IW, IH), p = img.data;
  for (let py = 0; py < IH; py++) for (let px = 0; px < IW; px++) {
    const tx = (px / T) | 0, ty = (py / T) | 0, i = ty * map.W + tx;
    if (map.bio[i] < FIRST_LAND) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (map.bio[(ty + dy) * map.W + tx + dx] ?? 0) < FIRST_LAND);
    const n = hash(px, py, 911), patchy = hash(tx, ty, 37);
    if (edge && n < 0.45) continue;                                   // la orilla queda salpicada
    if (patchy < 0.025 && n < 0.5) continue;                          // algún claro de tierra
    const o = (py * IW + px) * 4, shade = n < 0.18 ? 0.92 : 1;
    p[o] = 236 * shade; p[o + 1] = 242 * shade; p[o + 2] = 252 * shade; p[o + 3] = 225;
  }
  x.putImageData(img, 0, 0);
  snowKey = key;
  return snow;
}

const TINT = ['rgba(150,255,150,0.025)', 'rgba(255,214,120,0.05)', 'rgba(255,140,50,0.07)', 'rgba(170,195,255,0.08)'];
// Lluvia: rayitas en diagonal. Nieve: copos de 2 píxeles que bajan oscilando. Se calculan del reloj, sin estado.
export function drawWeather(ctx, vw, vh, t, season, weather) {
  ctx.fillStyle = TINT[season] ?? 'transparent'; ctx.fillRect(0, 0, vw, vh);
  if (weather === 'rain') {
    ctx.fillStyle = 'rgba(20,30,55,0.16)'; ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 1; ctx.beginPath();
    const n = Math.round(vw * vh / 5000);
    for (let k = 0; k < n; k++) {
      const sp = 0.9 + hash(k, 1, 5) * 0.6, x = (hash(k, 2, 5) * (vw + 200) - t * 0.25 * sp) % (vw + 200), y = (hash(k, 3, 5) * vh + t * 0.9 * sp) % (vh + 40) - 20;
      const X = x < 0 ? x + vw + 200 : x;
      ctx.moveTo(X, y); ctx.lineTo(X - 4, y + 12);
    }
    ctx.stroke();
  } else if (weather === 'snow') {
    ctx.fillStyle = 'rgba(245,248,255,0.85)';
    const n = Math.round(vw * vh / 6000);
    for (let k = 0; k < n; k++) {
      const sp = 0.4 + hash(k, 1, 9) * 0.5, s = hash(k, 4, 9) < 0.3 ? 3 : 2;
      const y = (hash(k, 3, 9) * vh + t * 0.06 * sp) % (vh + 10) - 5;
      const x = ((hash(k, 2, 9) * vw + Math.sin(t / 900 + k) * 14) % vw + vw) % vw;
      ctx.fillRect(x, y, s, s);
    }
  }
}

// De noche: cada casa, taller y fogata echa un resplandor cálido que atraviesa el velo oscuro.
const GLOW = { hut: 1, storage: 1.3, camp: 1.6, barracks: 1, healer: 1, smithy: 1.3, mill: 0.8, dock: 0.6 };
export function drawNightLights(ctx, w, cam, tilePx, vw, vh, dark, t) {
  if (dark < 0.15) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), k = st.hall ? 1.8 : GLOW[st.kind];
    if (!k) continue;
    const p = w.get(e, 'Position'), x = cam.x + p.x * tilePx * cam.z, y = cam.y + (p.y - 0.2) * tilePx * cam.z;
    const r = tilePx * cam.z * 2.6 * k * (1 + Math.sin(t / 300 + e) * 0.04);                 // titila un poco
    if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,176,80,${0.32 * dark})`); g.addColorStop(0.5, `rgba(255,140,50,${0.12 * dark})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.restore();
}

// Suelo quemado: casillas oscuras que se van aclarando con los días.
export function drawBurnt(ctx, grid, cam, tilePx, vw, vh) {
  if (!grid.burnt) return;
  const t = tilePx * cam.z, x0 = Math.max(0, Math.floor(-cam.x / t)), y0 = Math.max(0, Math.floor(-cam.y / t));
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t)), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const b = grid.burnt[y * grid.w + x];
    if (!b) continue;
    ctx.fillStyle = `rgba(34,24,18,${Math.min(0.6, b / 60 * 0.6)})`; ctx.fillRect(cam.x + x * t, cam.y + y * t, t + 0.5, t + 0.5);
  }
}
// Llamas sobre cada árbol que arde, con brasas y humo.
let lastPuff = 0;
export function drawFires(ctx, grid, cam, tilePx, vw, vh, now, dark = 0) {
  const list = grid.fireList;
  if (!list?.length) return;
  const t = tilePx * cam.z, puff = now - lastPuff > 120;
  if (puff) lastPuff = now;
  for (const i of list) {
    const x = i % grid.w, y = (i / grid.w) | 0, sx = cam.x + (x + 0.5) * t, sy = cam.y + (y + 0.6) * t;
    if (sx < -2 * t || sy < -2 * t || sx > vw + 2 * t || sy > vh + 2 * t) continue;
    const S = t / 16, f = Math.floor((now / 90 + i) % 4), big = grid.blocked[i] && !grid.tree[i];   // casa en llamas: fuego más grande
    const r = t * 2.2, g = ctx.createRadialGradient(sx, sy - t * 0.6, 0, sx, sy - t * 0.6, r);   // resplandor
    g.addColorStop(0, `rgba(255,150,50,${0.18 + 0.25 * dark})`); g.addColorStop(1, 'rgba(255,110,30,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(sx - r, sy - t * 0.6 - r, 2 * r, 2 * r); ctx.globalCompositeOperation = 'source-over';
    const k = big ? 1.9 : 1, img = wildfireFrame(f, i % 5);
    ctx.globalAlpha = 0.92; ctx.drawImage(img, sx - 20 * S * k, sy + 6 * S - 48 * S * k, 40 * S * k, 48 * S * k); ctx.globalAlpha = 1;
    if (puff && hash(i, Math.floor(now / 120), 3) < 0.6) burst(x + 0.5, y - 1.2 * k, hash(i, 1, Math.floor(now / 120)) < 0.7 ? 'smoke' : 'ember');   // columna de humo
  }
}

// Lugares peligrosos que la aldea recuerda: un círculo rojo tenue con un signo de alerta.
export function drawDangers(ctx, grid, cam, tilePx, tick) {
  const list = grid.dangers;
  if (!list?.length) return;
  const t = tilePx * cam.z;
  for (const d of list) {
    if (d.until <= tick) continue;
    const sx = cam.x + d.x * t, sy = cam.y + d.y * t, r = 7 * t, fade = Math.min(1, (d.until - tick) / 1200);
    ctx.strokeStyle = `rgba(230,70,60,${0.35 * fade})`; ctx.lineWidth = Math.max(1, t * 0.12); ctx.setLineDash([t * 0.5, t * 0.35]);
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(230,70,60,${0.06 * fade})`; ctx.fill();
    const s = Math.max(10, t * 0.9);
    ctx.fillStyle = `rgba(230,70,60,${0.85 * fade})`; ctx.beginPath(); ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.9, sy + s * 0.6); ctx.lineTo(sx - s * 0.9, sy + s * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${fade})`; ctx.fillRect(sx - s * 0.08, sy - s * 0.45, s * 0.16, s * 0.6); ctx.fillRect(sx - s * 0.08, sy + s * 0.25, s * 0.16, s * 0.16);
  }
}
