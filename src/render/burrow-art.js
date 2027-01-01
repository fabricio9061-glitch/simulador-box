// Lo que deja en el suelo el que viaja por abajo de la tierra (ai/socavon.js): el surco de tierra levantada que va quedando, el pozo por donde entró o salió, las grietas del golpe y el montículo
// que avanza arriba suyo. grid.furrows: [{ x, y, r, at, k, s }] (k: 'hole', 'crack' o nada). Se borra solo; no se guarda con la partida.
import { TILE } from './terrain-render.js?v=904';
import { BODY } from './hd.js';

const LAST = { slime: 1600, hole: 1400, crack: 500, row: 800 }, SOIL = ['#4a3222', '#6a4a30', '#8a6440', '#a88058'], STONE = ['#6e6c72', '#9a989c'], DONE = new Map();
const rnd = s => { let n = s * 7919 + 13; return () => ((n = (n * 16807 + 11) % 2147483647) & 0xffff) / 0x10000; };
function made(key, w, h, f) { let c = DONE.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); DONE.set(key, c); } return c; }
const oval = (x, cx, cy, rx, ry, c, r, rough = 0) => { x.fillStyle = c; for (let j = Math.floor(-ry); j <= ry; j++) { const w = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) + (r() - 0.5) * rough; if (w > 0) x.fillRect(Math.round(cx - w), Math.round(cy + j), Math.round(w * 2), 1); } };
const clods = (x, r, n, f) => { for (let i = 0; i < n; i++) { const [u, v] = f(i), s = r() < 0.2 ? STONE : SOIL.slice(1), z = r() < 0.4 ? 3 : 2; x.fillStyle = SOIL[0]; x.fillRect(Math.round(u), Math.round(v) + 1, z, z - 1); x.fillStyle = s[Math.floor(r() * s.length)]; x.fillRect(Math.round(u), Math.round(v), z, z - 1); } };
const ART = {
  bed: s => made('b' + s, 28, 24, x => { const r = rnd(s + 1); oval(x, 14, 13, 11, 8.5, SOIL[0], r, 3); }),                              // la sombra de cada pedazo va antes que toda la tierra: así el surco queda entero y no en escalones
  row: s => made('r' + s, 28, 24, x => { const r = rnd(s + 1); oval(x, 14, 11.6, 9.4, 7, SOIL[1], r, 4); oval(x, 13, 10, 6, 4.4, SOIL[2], r, 4); clods(x, r, 10, () => [3 + r() * 20, 3 + r() * 16]); }),
  slime: s => made('s' + s, 32, 20, x => { const r = rnd(s + 3); x.globalAlpha = 0.5; oval(x, 16, 10, 12, 6, '#4f7f8c', r, 4); oval(x, 15, 9, 9, 4, '#79b8bc', r, 4); x.globalAlpha = 0.85; for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#e8fffb' : '#b9ecdf'; x.fillRect(Math.round(8 + r() * 15), Math.round(6 + r() * 6), i % 3 ? 2 : 3, 1); } }),   // la baba del Amasijo (ai/amasijo.js)
  hole: s => made('h' + s, 60, 32, x => { const r = rnd(s + 5); oval(x, 30, 17, 25, 11, SOIL[1], r, 4); oval(x, 30, 16, 22, 9, SOIL[2], r, 4); oval(x, 30, 17, 16, 6.4, SOIL[0], r, 2); oval(x, 30, 18, 13, 4.6, '#2a1c14', r, 2); clods(x, r, 34, i => { const a = i / 34 * 6.283, q = 0.82 + r() * 0.34; return [29 + Math.cos(a) * 24 * q, 15 + Math.sin(a) * 11 * q]; }); }),
  crack: s => made('c' + s, 120, 70, x => { const r = rnd(s + 9); for (let i = 0; i < 9; i++) { let a = i / 9 * 6.283 + r() * 0.4, u = 60, v = 35; const n = 9 + Math.floor(r() * 6); for (let k = 0; k < n; k++) { const z = k < 4 ? 2 : 1; for (let q = 0; q < 4; q++) { u += Math.cos(a); v += Math.sin(a) * 0.6; x.fillStyle = '#2e2018'; x.fillRect(Math.round(u), Math.round(v), z + 1, z); x.fillStyle = '#8a6a48'; x.fillRect(Math.round(u), Math.round(v) + z, z, 1); } a += (r() - 0.5) * 1.1; } } }),
};
const SPAN = { slime: 0.6, row: 0.75, hole: 1.1, crack: 3.1 };                          // con qué radio se hizo cada dibujo
export function drawFurrows(ctx, grid, cam, vw, vh) {
  const L = grid.furrows; if (!L?.length) return; const now = grid.tickNow ?? 0, t = TILE * cam.z, u = t / 16 * BODY; if (L.some(f => now - f.at > LAST[f.k ?? 'row'] || f.at > now)) { grid.furrows = L.filter(f => now - f.at <= LAST[f.k ?? 'row'] && f.at <= now); }
  for (const bed of [true, false]) for (const f of grid.furrows) {
    if (bed && f.k) continue; const x = cam.x + f.x * t, y = cam.y + (f.y + 0.3) * t, k = f.k ?? 'row', img = ART[bed ? 'bed' : k](f.s % 6), s = u * (k === 'row' ? f.r / 0.5 : f.r / SPAN[k]), w = img.width * s, h = img.height * s; if (x < -w || y < -h || x > vw + w || y > vh + h) continue;
    ctx.globalAlpha = Math.min(1, (LAST[k] - (now - f.at)) / (LAST[k] * 0.35)); ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h));
  }
  ctx.globalAlpha = 1;
}
// El montículo que avanza: la tierra se abomba arriba suyo y las piedritas saltan. asleep: quieto, apenas respira.
const HUMP = n => made('m' + n, 46, 26, x => { const r = rnd(n + 21); oval(x, 23, 18, 20, 7, SOIL[0], r, 3); oval(x, 23, 15 - n % 2, 17, 8, SOIL[1], r, 3); oval(x, 22, 12 - n % 2, 12, 5.5, SOIL[2], r, 3); oval(x, 20, 9.4 - n % 2, 6, 2.4, SOIL[3], r, 2); clods(x, r, 18, () => [6 + r() * 32, 5 + r() * 15]); x.fillStyle = '#2e2018'; for (let i = 0; i < 9; i++) x.fillRect(16 + i + (i % 3), 9 + Math.floor(i * 0.9), 2, 1); });
export function drawMound(ctx, cam, p, k, ms, asleep) {
  const t = TILE * cam.z, u = t / 16 * BODY * k, n = asleep ? (Math.floor(ms / 1400) % 2) : Math.floor(ms / 110) % 4, img = HUMP(n), w = img.width * u, h = img.height * u;
  ctx.drawImage(img, Math.round(cam.x + p.x * t - w / 2), Math.round(cam.y + (p.y + 0.42) * t - h * 0.86), Math.round(w), Math.round(h));
}
