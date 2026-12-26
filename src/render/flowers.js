// Flores silvestres, a la escala de los demás sprites (16 píxeles por casilla). Cada especie tiene su porte: la amapola en un
// tallo fino, la lavanda en espigas, la campanilla colgando, el brezo en mata baja, el girasol alto y mirando al sol. Se ven
// las etapas (hojas, pimpollos, en flor, semillas) y se mecen con las mismas ráfagas que el pasto. Cada flor que se ve es una
// casilla con flores de verdad (grid.flower): de ahí sacan néctar las abejas y las mariposas.
import { TILE } from './terrain-render.js';
import { HD_Z } from './hd.js';
import { half } from './plants.js?v=363';
import { windAt } from './grass.js?v=363';
import { dugAt } from './ground.js?v=363';
import { onCliff } from './mountain.js?v=363';
import { hash } from '../core/rng.js';
import { FLOWERS, bloomOf } from '../world/insects.js';
import { isTall } from '../world/flower-room.js';
import { rimOf } from './pick-rim.js';
import { nudge } from './apart.js';

const UP = 14;                                                            // lo que las altas sobresalen de su casilla
const GREEN = ['#2c5a38', '#3f7a3c', '#5c9c42', '#86bf52'];
// Corolas: cada letra es un color de HUE; el tallo llega a la fila de abajo, columna `at`.
const HEAD = {
  poppy: [['.ab.', 'abbc', 'ckkc', '.cc.'], 1], daisy: [['.ww.', 'wyYw', '.vv.'], 1], dandelion: [['.oy.', 'oyyY', '.YY.'], 1],
  marigold: [['.oo.', 'oyyo', '.YY.'], 1], heliconia: [['.ay', 'ybb', '.ay', 'yb.', '.c.'], 1],
  puff: [['.pp.', 'pPPp', '.pp.'], 1], sunflower: [['.yoy.', 'yokYo', 'okKkY', 'YokYo', '.YoY.'], 2],
};
const HUE = {
  poppy: { a: '#f4705a', b: '#d93a38', c: '#a3243c', k: '#33182a' }, daisy: { w: '#fbf8ee', v: '#c3c6dc', y: '#f8d048', Y: '#d99a30' },
  heliconia: { a: '#f4604a', b: '#d8323e', c: '#9a2440', y: '#f8cc48' }, marigold: { o: '#ffe25a', y: '#f2a92e', Y: '#c8741e' }, dandelion: { o: '#fdeb7a', y: '#f5cc34', Y: '#d1902a' }, puff: { p: 'rgba(240,240,244,.72)', P: '#fbfaf4' },
  sunflower: { o: '#fbd84c', y: '#fdea86', Y: '#d8962c', k: '#6b3f26', K: '#40262a' },
};
const BUD = { poppy: '#a83a3a', daisy: '#dfe6c0', dandelion: '#d8c040', marigold: '#c8a83c', heliconia: '#b8443c', lavender: '#7a5cb0', sunflower: '#b8b040', bluebell: '#5a68b8' };
const TALL = { poppy: 6, daisy: 5, dandelion: 4, marigold: 3, heliconia: 7, lavender: 5, sunflower: 11, bluebell: 6 };

const memo = new Map();
// Una casilla con varias plantas de la misma especie. stage: 0 hojas, 1 pimpollos, 2 en flor, 3 semillas. fr: cuadro del viento (0-2).
function flowerTile(kind, stage, variant, fr) {
  const key = kind * 1000 + stage * 100 + variant * 10 + fr; let c = memo.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = 16; c.height = 16 + UP;
  const x = c.getContext('2d'), R = (a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); }, id = FLOWERS[kind].id, r = n => hash(n, variant, kind * 7);
  const n = id === 'sunflower' ? 2 : id === 'heather' ? 2 + variant % 2 : 3 + variant % 3, spots = [];
  if (id === 'sunflower') { const a = 3 + Math.floor(r(0) * 2), b = UP + 9 + Math.floor(r(1) * 3), up = r(2) < 0.5 ? 3 : -3; spots.push([a, b, 0], [a + 8, b + up, 1]); }   // dos plantas separadas: las cabezas no se tocan
  else for (let k = 0; k < n; k++) spots.push([2 + Math.floor((k + 0.2 + r(k) * 0.6) / n * 12), UP + 5 + Math.floor((((k * 0.618 + r(k + 9) * 0.5) % 1)) * 10), k]);
  spots.sort((a, b) => a[1] - b[1]);
  for (const [px, base, k] of spots) {
    if (id === 'heather') {                                                // mata baja y redonda, cubierta de florcitas
      for (let j = 0; j < 4; j++) { const w = [2, 4, 6, 6][j]; for (let i = 0; i < w; i++) { const h = hash(i + j * 7, k, variant + 50), f = stage === 2 ? 0.62 : stage === 1 ? 0.25 : 0; R(px - w / 2 + i, base - 3 + j, h < f && j < 3 ? (i < w / 2 && j < 2 ? '#f0a0d4' : h < f / 2 ? '#c65aa8' : '#9a3f8c') : j === 3 ? '#2f4a34' : i < w / 2 ? '#5b7a40' : '#43603a'); } }
      continue;
    }
    const tall = TALL[id] + (r(k + 20) < 0.4 ? -1 : 0) - (stage === 0 ? 2 : 0), lean = y => Math.round((fr - 1) * (y / tall) ** 2 * (tall > 7 ? 1.4 : 1)), hx = px + lean(tall), hy = base - tall;
    R(px - 1, base, 'rgba(24,40,40,.28)', 3);
    R(px - 1, base - 1, GREEN[2]); R(px - 2, base - 2, GREEN[3]); R(px + 1, base - 1, GREEN[1]); R(px + 2, base - 2, GREEN[2]);   // hojas al pie
    for (let y = 0; y < tall; y++) R(px + lean(y), base - y, GREEN[y < 2 ? 0 : k % 2 ? 1 : 2]);
    if (id === 'sunflower') for (const [y, s] of [[3, -1], [5, 1], [7, -1]]) { R(px + s + lean(y), base - y, GREEN[2]); R(px + s * 2 + lean(y), base - y - (s < 0 ? 1 : 0), GREEN[s < 0 ? 3 : 1]); }
    if (stage === 0) continue;
    if (stage === 1 && id !== 'bluebell') { R(hx, hy, BUD[id], 1, id === 'lavender' ? 2 : 1); R(hx, hy + (id === 'lavender' ? 2 : 1), GREEN[1]); continue; }
    if (id === 'lavender') { for (let q = 0; q < 5; q++) { R(hx, hy + q - 2, q % 2 ? '#7d56bb' : '#b492ec'); if (q % 2 === 0 && q) R(hx + 1, hy + q - 2, '#6444a0'); if (q % 2) R(hx - 1, hy + q - 2, '#c9b0f4'); } continue; }
    if (id === 'bluebell') {                                              // el tallo se dobla y las campanitas cuelgan
      R(hx + 1, hy, GREEN[2]); R(hx + 2, hy + 1, GREEN[1]);
      if (stage === 1) { R(hx + 2, hy + 2, BUD.bluebell); R(hx - 1, hy + 2, BUD.bluebell); continue; }
      for (const [a, b] of [[2, 2], [-1, 2], [0, 4]]) { R(hx + a, hy + b, '#93a2f6'); R(hx + a + (a > 0 ? 1 : a ? -1 : 1), hy + b + 1, '#6a78e0'); R(hx + a, hy + b + 1, '#4c55b8'); }
      continue;
    }
    const name = stage === 3 ? 'puff' : id, [rows, at] = HEAD[name];
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') R(hx - at + i, hy - rows.length + 1 + j, HUE[name][ch]); }));
  }
  memo.set(key, c); return c;
}

// Flores del suelo. snowy: cuánta nieve hay (bajo la nieve no se ven).
const stageOf = (k, b, season) => (FLOWERS[k].id === 'dandelion' && season === 2 ? 3 : b > 0.5 ? 2 : b > 0.15 ? 1 : 0);
const artOf = (grid, i, k, stage, fr) => { const tx = i % grid.w, ty = (i / grid.w) | 0, seed = grid.map.seed ?? 0;
  const v = Math.floor(hash(tx, ty, seed + 831) * 9), b = rimOf(flowerTile(k, stage, v, 1)), dx0 = Math.round((hash(tx, ty, seed + 832) - 0.5) * (isTall(k) ? 2 : 8)), dy0 = Math.round((hash(tx, ty, seed + 833) - 0.5) * 6);
  const [dx, dy] = isTall(k) ? [dx0, dy0] : nudge(grid, i, dx0, dy0, { x0: b.x0, x1: b.x1, y0: b.y0 - UP });
  return { img: flowerTile(k, stage, v, fr), dx, dy: dy - UP }; };   // corridas de a poco, que no se note la cuadrícula
const hidden = (grid, i) => dugAt(i) || onCliff(grid.map, i);
// Qué parte del mapa ocupa el dibujo de la flor, en casillas (para tocarla). null: ahora no se ve.
export function flowerSeen(grid, i, snowy) {
  const k = grid.flower?.[i], season = grid.season ?? 0; if (!k || snowy > 0.5 || season === 3 || hidden(grid, i)) return null;
  const a = artOf(grid, i, k, stageOf(k, bloomOf(grid, k), season), 1), b = rimOf(a.img), tx = i % grid.w, ty = (i / grid.w) | 0;
  return { x0: tx + (a.dx + b.x0) / 16, x1: tx + (a.dx + b.x1) / 16, y0: ty + (a.dy + b.y0) / 16, y1: ty + (a.dy + b.y1) / 16 };
}
export const flowerPic = (grid, i) => { const k = grid.flower?.[i]; return k ? artOf(grid, i, k, stageOf(k, bloomOf(grid, k), grid.season ?? 0), 1).img : null; };   // para el retrato de su ficha
const shown = (grid, cam, snowy) => !!grid.flower && cam.z >= 1.1 && snowy <= 0.5 && (grid.season ?? 0) !== 3;
const inView = (grid, cam, vw, vh) => { const t = TILE * cam.z; return [Math.max(0, Math.floor(-cam.x / t)), Math.max(0, Math.floor(-cam.y / t)), Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t)), Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t))]; };
// Los girasoles, de cerca, se ordenan con animales, árboles y casas (entity-render.js): el que pasa por atrás queda detrás del tallo.
export function tallItems(grid, cam, vw, vh, snowy, list) {
  if (!shown(grid, cam, snowy)) return;
  const [x0, y0, x1, y1] = inView(grid, cam, vw, vh), season = grid.season ?? 0;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, k = grid.flower[i];
    if (isTall(k) && !hidden(grid, i)) list.push({ tall: i, x: tx, y: ty + 0.55 + artOf(grid, i, k, stageOf(k, bloomOf(grid, k), season), 1).dy / 16 + UP / 16 });
  }
}
function put(ctx, grid, cam, i, k, stage, hd, now, isPicked) {
  const t = TILE * cam.z, S = t / 16, tx = i % grid.w, ty = (i / grid.w) | 0;
  const { img, dx, dy } = artOf(grid, i, k, stage, hd ? windAt(tx, ty, now / 1000) : 1), x = cam.x + tx * t + dx * S, y = cam.y + ty * t + dy * S;
  ctx.drawImage(hd || isPicked ? img : half(img), x, y, t, t + UP * S);       // de lejos, la misma a la mitad
  if (isPicked) { const r = rimOf(img).c; ctx.drawImage(r, x - S, y - S, r.width * S, r.height * S); }
}
export function drawTall(ctx, grid, cam, i, now, isPicked) { const k = grid.flower[i]; if (k) put(ctx, grid, cam, i, k, stageOf(k, bloomOf(grid, k), grid.season ?? 0), true, now, isPicked); }
export function drawFlowers(ctx, grid, cam, vw, vh, snowy, now = 0, picked = -1) {
  if (!shown(grid, cam, snowy)) return;
  const hd = cam.z >= HD_Z * 0.8, season = grid.season ?? 0, [x0, y0, x1, y1] = inView(grid, cam, vw, vh);
  const bloom = FLOWERS.map((f, k) => (f ? bloomOf(grid, k) : 0));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, k = grid.flower[i]; if (!k || hidden(grid, i) || (cam.z >= HD_Z && isTall(k))) continue;
    const stage = stageOf(k, bloom[k], season);
    if (!hd && stage < 2 && i !== picked) continue;
    put(ctx, grid, cam, i, k, stage, hd, now, i === picked);
  }
}
