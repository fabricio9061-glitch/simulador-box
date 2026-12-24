// El nido de la jabalina y de la chancha: un montón de pasto arrancado de alrededor, con un hueco en el medio
// (ai/jobs/ethology-jobs.js: NestBuild). El pasto cortado enseguida amarillea. Crece con cada boca que trae, se seca y se deshace en unos días.
import { TILE } from './terrain-render.js';
import { TICKS_PER_DAY } from '../core/time.js';

const memo = new Map();
const FRESH = ['#d2c46e', '#b8aa54', '#9fae4e', '#e2d68a'], DRY = ['#c9b070', '#b0955a', '#dcc68a', '#96794a'];
function sprite(n, dry, q) {
  const key = n + '|' + dry + '|' + q;
  if (memo.has(key)) return memo.get(key);
  const c = document.createElement('canvas'); c.width = 32; c.height = 20;
  const x = c.getContext('2d'), P = dry ? DRY : FRESH;
  let r = 97 + q * 131; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const blade = (px, py, up) => {                                       // una brizna: acostada o parada
    x.fillStyle = P[Math.floor(rnd() * 4)];
    if (rnd() < 0.65) x.fillRect(Math.round(px), Math.round(py), 2 + Math.floor(rnd() * 3), 1); else x.fillRect(Math.round(px), Math.round(py) - up, 1, 1 + up);
  };
  const rx = 7.5 + n * 0.65, ry = 3 + n * 0.28;
  if (n >= 3) { x.fillStyle = dry ? '#7d6238' : '#8a7a3e'; x.beginPath(); x.ellipse(16, 11, rx - 2, ry - 1, 0, 0, 7); x.fill(); }   // el hueco, aplastado
  for (let k = 0; k < n * 34; k++) {                                    // el borde: un montón en ronda, más alto atrás
    const a = rnd() * Math.PI * 2, d = 0.78 + rnd() * 0.3;
    blade(16 + Math.cos(a) * rx * d, 11 + Math.sin(a) * ry * d - (Math.sin(a) < 0 ? rnd() * n * 0.5 : 0), 1);
  }
  memo.set(key, c);
  return c;
}
export function drawSowNests(ctx, grid, cam, vw, vh, tick) {
  if (!grid.sowNests?.length || cam.z < 1.3) return;
  const t = TILE * cam.z, S = t / 16;
  for (const b of grid.sowNests) {
    const old = (tick - b.at) / TICKS_PER_DAY;
    if (old > 7 || !b.n) continue;
    const sx = cam.x + b.x * t, sy = cam.y + b.y * t;
    if (sx < -2 * t || sy < -t || sx > vw + 2 * t || sy > vh + t) continue;
    ctx.globalAlpha = old > 5 ? (7 - old) / 2 : 1;
    ctx.drawImage(sprite(Math.min(6, b.n), old > 2, (b.x * 7 + b.y) % 5), sx - 8 * S, sy, 32 * S, 20 * S);
    ctx.globalAlpha = 1;
  }
}
