// Clima en pantalla: la lluvia y, sobre la tierra nevada, los copos que caen (el manto de nieve está en ground.js).
import { coldAt } from '../world/frost.js';
import { icyAt } from '../world/ice-sea.js';
import { lampLit } from '../world/lamps.js?v=908';
import { torchLights } from './torch.js?v=908';
import { TILE } from './terrain-render.js?v=908';
import { hash } from '../core/rng.js';
import { outlined } from './sprites.js';
import { burst } from '../core/fx.js';

// Lluvia: rayitas en diagonal. En la tierra nevada, copos de 3 o 4 píxeles que bajan oscilando. Se calculan del reloj, sin estado.
export function drawWeather(ctx, vw, vh, t, grid, cam) {
  if (grid.weather !== 'rain') return;
  const T = TILE * cam.z, cold = (x, y) => { const X = Math.floor((x - cam.x) / T), Y = Math.floor((y - cam.y) / T); return X >= 0 && Y >= 0 && X < grid.w && Y < grid.h && (coldAt(grid, X, Y) || icyAt(grid, X, Y)); };
  ctx.fillStyle = 'rgba(20,30,55,0.16)'; ctx.fillRect(0, 0, vw, vh);
  ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 1; ctx.beginPath();
  let n = Math.round(vw * vh / 5000);
  for (let k = 0; k < n; k++) {
    const sp = 0.9 + hash(k, 1, 5) * 0.6, x = (hash(k, 2, 5) * (vw + 200) - t * 0.25 * sp) % (vw + 200), y = (hash(k, 3, 5) * vh + t * 0.9 * sp) % (vh + 40) - 20;
    const X = x < 0 ? x + vw + 200 : x;
    if (cold(X, y)) continue;
    ctx.moveTo(X, y); ctx.lineTo(X - 4, y + 12);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffffff'; n = Math.round(vw * vh / 1600);
  for (let k = 0; k < n; k++) {
    const sp = 0.4 + hash(k, 1, 9) * 0.5, s = hash(k, 4, 9) < 0.3 ? 4 : 3;
    const y = (hash(k, 3, 9) * vh + t * 0.06 * sp) % (vh + 10) - 5;
    const x = ((hash(k, 2, 9) * vw + Math.sin(t / 900 + k) * 14) % vw + vw) % vw;
    if (cold(x, y)) ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
}

// Tormenta eléctrica: cielo oscuro, relámpagos a lo lejos y, cuando cae un rayo, el rayo en zigzag y un fogonazo.
export function drawStorm(ctx, grid, cam, tile, vw, vh, t, tick) {        // el rayo que cae está en powers.js
  const st = grid.storm, on = st && tick >= st.from && tick < st.until;
  if (on) {
    ctx.fillStyle = 'rgba(18,20,40,0.28)'; ctx.fillRect(0, 0, vw, vh);
    const k = Math.floor(t / 1300), ph = t % 1300;
    if (hash(k, 7, 3) < 0.35 && ph < 120) { ctx.fillStyle = `rgba(220,225,255,${0.18 * (1 - ph / 120)})`; ctx.fillRect(0, 0, vw, vh); }   // relámpago lejano
  }
}

// La luz de la luna, de 0 a 1: todas las noches hay, y la lluvia o la tormenta la tapan de a poco, sin saltos.
let clear = 1, clearAt = 0;
export function moonlight(grid, dark, now, tick) {
  const st = grid.storm, sky = st && tick >= st.from && tick < st.until ? 0.35 : grid.weather === 'rain' ? 0.5 : 1;
  const k = 1 - Math.exp(-Math.max(0, now - clearAt) / 900); clearAt = now;
  clear += (sky - clear) * k;
  return dark * clear;
}

// De noche: cada casa, taller y fogata echa un resplandor cálido que atraviesa el velo oscuro.
const GLOW = { hut: 1, storage: 1.3, camp: 1.6, barracks: 1, healer: 1, smithy: 1.3, mill: 0.8, dock: 0.6, tavern: 1.4, press: 1 };
export function drawNightLights(ctx, w, cam, tilePx, vw, vh, dark, t, tick = 0, extra = []) {
  if (dark < 0.15) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), k = st.alien || st.folk ? 0 : st.hall ? 1.8 : st.igloo ? (st.lit ? 0.55 : 0) : st.kind === 'plaza' ? (st.lit ? 2 : 0) : (GLOW[st.kind] ?? 0) * (lampLit(st, tick) ? 1.55 : 1);   // el fogón, solo prendido
    if (!k) continue;
    const p = w.get(e, 'Position'), x = cam.x + p.x * tilePx * cam.z, y = cam.y + (p.y - 0.2) * tilePx * cam.z;
    const r = tilePx * cam.z * 2.6 * k * (1 + Math.sin(t / 300 + e) * 0.04);                 // titila un poco
    if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,176,80,${0.32 * dark})`); g.addColorStop(0.5, `rgba(255,140,50,${0.12 * dark})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const o of torchLights(w, tick, t)) {                              // la antorcha del que está de guardia
    const x = cam.x + o.x * tilePx * cam.z, y = cam.y + o.y * tilePx * cam.z, r = tilePx * cam.z * 2.4 * o.k; if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,170,70,${0.34 * dark})`); g.addColorStop(0.5, `rgba(255,130,45,${0.12 * dark})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const [X, Y, R, k, c] of extra) {                                      // la nave nodriza (render/mothership.js)
    const x = cam.x + X * tilePx * cam.z, y = cam.y + Y * tilePx * cam.z, r = tilePx * cam.z * R; if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); const q = c ? c.map(n => Math.round(n * 255)).join() : '150,240,225'; g.addColorStop(0, `rgba(${q},${0.4 * k * dark})`); g.addColorStop(1, `rgba(${q},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.restore();
}
