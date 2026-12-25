// Clima en pantalla: la lluvia y los copos que caen, y un tinte suave de color según la estación (el manto de nieve está en ground.js).
import { TILE } from './terrain-render.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { outlined } from './sprites.js';
import { burst } from '../core/fx.js';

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

// Tormenta eléctrica: cielo oscuro, relámpagos a lo lejos y, cuando cae un rayo, el rayo en zigzag y un fogonazo.
export function drawStorm(ctx, grid, cam, tile, vw, vh, t, tick) {
  const st = grid.storm, on = st && tick >= st.from && tick < st.until;
  const b = grid.bolt;
  if (b && b.t == null) b.t = t;
  if (on) {
    ctx.fillStyle = 'rgba(18,20,40,0.28)'; ctx.fillRect(0, 0, vw, vh);
    const k = Math.floor(t / 1300), ph = t % 1300;
    if (hash(k, 7, 3) < 0.35 && ph < 120) { ctx.fillStyle = `rgba(220,225,255,${0.18 * (1 - ph / 120)})`; ctx.fillRect(0, 0, vw, vh); }   // relámpago lejano
  }
  if (!b || b.t == null) return;
  const age = t - b.t;
  if (age > 420) { grid.bolt = null; return; }
  const a = 1 - age / 420, s = tile * cam.z, x = cam.x + (b.i % grid.w + 0.5) * s, y = cam.y + (((b.i / grid.w) | 0) + 0.3) * s;
  ctx.fillStyle = `rgba(235,240,255,${0.35 * a})`; ctx.fillRect(0, 0, vw, vh);                  // fogonazo
  ctx.strokeStyle = `rgba(255,255,240,${a})`; ctx.lineWidth = Math.max(2, s * 0.18); ctx.beginPath();
  let px = x + (hash(b.i, 1, 4) - 0.5) * 60, py = -10; ctx.moveTo(px, py);
  const n = 9;
  for (let q = 1; q <= n; q++) { py = -10 + (y + 10) * q / n; px = q === n ? x : px + (hash(b.i, q, 5) - 0.5) * 40 + (x - px) / (n - q + 1); ctx.lineTo(px, py); }
  ctx.stroke();
}

// De noche: cada casa, taller y fogata echa un resplandor cálido que atraviesa el velo oscuro.
const GLOW = { hut: 1, storage: 1.3, camp: 1.6, barracks: 1, healer: 1, smithy: 1.3, mill: 0.8, dock: 0.6, tavern: 1.4, press: 1 };
export function drawNightLights(ctx, w, cam, tilePx, vw, vh, dark, t) {
  if (dark < 0.15) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), k = st.hall ? 1.8 : st.kind === 'plaza' ? (st.lit ? 2 : 0) : GLOW[st.kind];   // el fogón, solo prendido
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

// Lugares peligrosos que la aldea recuerda: un círculo rojo tenue con un signo de alerta.
export function drawDangers(ctx, grid, cam, tilePx, tick) {
  const list = grid.dangers;
  if (!list?.length) return;
  const t = tilePx * cam.z;
  for (const d of list) {
    if (d.until <= tick) continue;
    const sx = cam.x + d.x * t, sy = cam.y + d.y * t, r = 7 * t, fade = Math.min(1, (d.until - tick) / (TICKS_PER_DAY / 2));
    void r;                                                                  // solo el signo: los círculos tapaban el pueblo
    const s = Math.max(7, t * 0.45);
    ctx.fillStyle = `rgba(230,70,60,${0.6 * fade})`; ctx.beginPath(); ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.9, sy + s * 0.6); ctx.lineTo(sx - s * 0.9, sy + s * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${fade})`; ctx.fillRect(sx - s * 0.08, sy - s * 0.45, s * 0.16, s * 0.6); ctx.fillRect(sx - s * 0.08, sy + s * 0.25, s * 0.16, s * 0.16);
  }
}
