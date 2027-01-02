// Nenúfares: hojas redondas con su tajo, apoyadas en el agua, y flores blancas o rosadas que se abren de día. 32 puntos por casilla,
// como el cuerpo de las ranas que se les paran encima. Van arriba de los peces y debajo de todo lo que nada en la superficie:
// un pato o un cocodrilo que pasa las corre, y vuelven a su lugar. Cuáles hay y de qué tamaño: world/lilies.js.
import { TILE } from './terrain-render.js?v=927';
import { rimOf } from './pick-rim.js';
import { lilyPads, padGrown, padFaded, padBloom } from '../world/lilies.js';

const G = 32, TURNS = 8;
// De la sombra a la luz: verde, amarilleando y seca.
const TONES = [['#1d4a40', '#28623f', '#3a7c43', '#549648', '#79b053', '#a4ca6a'], ['#4c5433', '#6b6c36', '#8c843c', '#ab9b46', '#c6b558', '#dccd78'], ['#4a3a34', '#664c38', '#84633f', '#a07c4a', '#b8965c', '#cdb07a']];
const memo = new Map();
// Una hoja de w puntos de ancho; turn: para dónde mira el tajo.
function leaf(w, turn, tone) {
  const key = w * 100 + turn * 10 + tone; let c = memo.get(key); if (c) return c;
  const h = Math.max(3, Math.round(w * 0.66)), T = TONES[tone], a = w / 2, b = h / 2, at = (turn + 0.35) / TURNS * 6.283;
  c = document.createElement('canvas'); c.width = w + 2; c.height = h + 3;
  const x = c.getContext('2d'), on = (px, py) => { const u = (px + 0.5 - a) / a, v = (py + 0.5 - b) / b, d = Math.hypot(u, v); if (d > 1) return 0; let q = Math.atan2(v, u) - at; q = Math.atan2(Math.sin(q), Math.cos(q)); return d > 0.12 && Math.abs(q) < 0.1 + 0.16 * d ? 0 : 1; };
  const R = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) if (on(px, py)) R(px + 1, py + 2, 'rgba(10,38,58,.34)');   // su sombra en el agua
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    if (!on(px, py)) continue;
    const u = (px + 0.5 - a) / a, v = (py + 0.5 - b) / b, d = Math.hypot(u, v), q = Math.atan2(v, u) - at, ray = Math.abs(((q / 6.283 * 9 + 90.5) % 1) - 0.5) * d * a;
    let k = 3 + (-u * 0.5 - v * 0.9) * 0.75;                              // la luz, de arriba a la izquierda
    if (w > 9 && d > 0.2 && d < 0.86 && ray < 0.28) k += 1;               // nervios que salen del tallo
    if (d < 0.2) k += 0.6;
    if (!on(px, py + 1)) k = 0.8; else if (!on(px + 1, py)) k = Math.min(k, 1.6); else if (!on(px, py - 1) || !on(px - 1, py)) k = Math.max(k, 4);   // el canto: claro arriba, en sombra abajo
    R(px, py, T[Math.max(0, Math.min(5, Math.round(k)))]);
  }
  memo.set(key, c); return c;
}
const HUE = { w: '#fffdf4', v: '#e4e2f0', s: '#b4b6d4', y: '#f8d048', o: '#d8942c', g: '#4a7c42', d: '#2c5a3c', p: '#fbd3e2', q: '#ee9fc0', r: '#c06a98' };
const OPEN = ['....w....', '.v..w..v.', '.wvwwwvw.', 'v.wyyyw.v', 'wvwyoywvw', '.wvwowvw.', '..swvws..', '...sss...'], SHUT = ['..w..', '.wvw.', '.wvs.', '.gvd.', '..d..'];
const PINK = { w: 'p', v: 'q', s: 'r' };
function flower(open, pink) {
  const key = -1 - (open ? 1 : 0) - (pink ? 2 : 0); let c = memo.get(key); if (c) return c;
  const rows = open ? OPEN : SHUT; c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
  const x = c.getContext('2d'); rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = HUE[pink ? PINK[ch] ?? ch : ch]; x.fillRect(i, j, 1, 1); }));
  memo.set(key, c); return c;
}
const toneOf = f => (f > 0.75 ? 2 : f > 0.3 ? 1 : 0);
const sizeOf = (o, g) => Math.max(3, Math.round(o.r * 2 * G * g));

// Cuánto se corre cada hoja ahora mismo, en casillas (o.sx, o.sy): el vaivén del agua y lo que la empuja quien nada. La rana parada lo sigue.
function shift(o, swimmers, timeMs) {
  let x = Math.sin(timeMs / 1900 + o.x * 0.9 + o.y * 0.6) * 0.022, y = Math.sin(timeMs / 2300 + o.x * 0.5) * 0.012;
  for (const [sx, sy, R] of swimmers) { const dx = o.x - sx, dy = (o.y - sy) * 1.4; if (dx > 2 || dx < -2 || dy > 2 || dy < -2) continue; const d = Math.hypot(dx, dy) || 0.01, p = R + o.r - d; if (p > 0) { x += dx / d * p * 0.6; y += dy / d * p * 0.45; } }
  o.sx = Math.max(-0.4, Math.min(0.4, x)); o.sy = Math.max(-0.3, Math.min(0.3, y));
}
export function drawLilies(ctx, grid, cam, vw, vh, timeMs, picked = null) {
  const list = lilyPads(grid), t = TILE * cam.z, tick = grid.tickNow ?? 0; if (!list.length || t < 5) return;
  const S = t / G, swimmers = [];
  const by = c => { const x = cam.x + c.x * t, y = cam.y + c.y * t; return x > -2 * t && y > -2 * t && x < vw + 2 * t && y < vh + 2 * t; };
  for (const c of grid.critters ?? []) if (!c.gone && ((c.k === 'duck' && !c.land && !c.flock && !(c.z > 0.2)) || (c.k === 'caiman' && c.s !== 'bask' && c.s !== 'nest')) && by(c)) swimmers.push([c.rx ?? c.x, c.ry ?? c.y, (c.k === 'duck' ? 0.16 : 0.34) * (c.young ? 0.5 : 1)]);
  ctx.imageSmoothingEnabled = false;
  const bloom = [];
  for (const o of list) {
    const x = cam.x + o.x * t, y = cam.y + o.y * t; if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const g = padGrown(o, tick); if (g < 0.1) continue;
    shift(o, swimmers, timeMs);
    const w = sizeOf(o, g), img = leaf(w, Math.floor(o.turn * TURNS), toneOf(padFaded(o, tick))), X = Math.round((x + o.sx * t) / S - w / 2) * S, Y = Math.round((y + o.sy * t) / S - w * 0.33) * S;
    if (o.c === picked) { const r = rimOf(img).c; ctx.drawImage(r, X - S, Y - S, r.width * S, r.height * S); }
    ctx.drawImage(img, X, Y, img.width * S, img.height * S);
    const b = padBloom(o, tick); if (b) bloom.push([flower(b === 2, o.c.id % 3 === 0), x + (o.sx + (o.turn < 0.5 ? -0.5 : 0.5) * o.r) * t, y + o.sy * t]);
  }
  for (const [img, x, y] of bloom) ctx.drawImage(img, Math.round(x - img.width / 2 * S), Math.round(y - (img.height - 1) * S), img.width * S, img.height * S);
}
// La mata que se ve en ese punto del mapa: { c, d } o null.
export function lilyAt(grid, wx, wy, r) {
  let best = null; const tick = grid.tickNow ?? 0;
  for (const o of lilyPads(grid)) { if (padGrown(o, tick) < 0.1) continue; const d = Math.max(0, Math.hypot(o.x + (o.sx ?? 0) - wx, (o.y + (o.sy ?? 0) - wy) * 1.4) - o.r); if (d < r && (!best || d < best.d)) best = { c: o.c, d }; }
  return best;
}
// Para la ficha: una hoja con su flor.
export const lilyLeaf = (w, turn) => leaf(w, turn, 0), lilyFlower = pink => flower(true, pink);   // para el ícono de Terreno (ui/icons-nature.js)
let pic = null;
export function lilyPic() {
  if (pic) return pic;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 40; x.imageSmoothingEnabled = false;
  const a = leaf(18, 0, 0), b = leaf(11, 5, 0), f = flower(true, false);
  x.drawImage(b, 0, 6, b.width * 2, b.height * 2); x.drawImage(a, 2, 12, a.width * 2, a.height * 2); x.drawImage(f, 16, 4, f.width * 2, f.height * 2);
  return (pic = c.toDataURL());
}
