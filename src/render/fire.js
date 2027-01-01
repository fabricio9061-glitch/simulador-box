// Incendios con el mismo grano que el terreno de cerca y la lava:
// llamas hechas de un campo de calor que sube y ondula (no rectángulos apilados), con núcleo blanco, amarillo,
// naranja y puntas rojas que se cortan; el fuego crece al prender, ruge y se apaga dejando brasas.
// El suelo quemado es una mancha de carbón y ceniza de borde torcido, con un anillo de pasto
// chamuscado, que se achica de a poco mientras el pasto vuelve a crecer.
import { TILE } from './terrain-render.js?v=875';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { vnoise, bilerp } from './noise.js';
import { FUEL } from '../world/fire.js';
import { FIRST_LAND } from '../world/biomes.js';
import { blazes, climb, spent } from '../world/burn-up.js?v=875';
import { treeAt } from '../world/trees.js';
import { spanOf, treeFrame, VARIANTS as TREE_VARIANTS } from './plants.js?v=875';
import { faceOf } from './ruins.js?v=875';

const TX = 8;                                                   // puntos por casilla (como la lava y la roca)

// ---- suelo quemado ----
const CHAR = [[38, 32, 38], [52, 44, 46], [70, 59, 56]], ASH = [[92, 85, 86], [116, 108, 106]], STICK = [122, 92, 66], SCORCH = [[104, 86, 50], [82, 70, 42]];
let layer = null, layerSum = -1, layerAt = 0, layerGrid = null;
function burntSum(grid) {
  let s = (grid.craters?.length ?? 0) * 0.37;
  for (let i = 0; i < grid.burnt.length; i++) s += grid.burnt[i];
  for (const i of grid.fireList ?? []) s += 7 + (i % 97);
  return s;
}
const burntAt = grid => i => {
  const b = grid.burnt[i], f = grid.fire[i];
  return f ? 0.75 : b ? Math.min(1, b / 55) : 0;                // lo que arde ya se va ennegreciendo
};
function buildLayer(grid) {
  const W = grid.w * TX, H = grid.h * TX;
  if (!layer || layer.width !== W || layer.height !== H) { layer = document.createElement('canvas'); layer.width = W; layer.height = H; }
  const c = layer.getContext('2d');
  c.clearRect(0, 0, W, H);
  let x0 = grid.w, y0 = grid.h, x1 = -1, y1 = -1;
  for (let i = 0; i < grid.burnt.length; i++) if (grid.burnt[i] || grid.fire[i]) { const x = i % grid.w, y = (i / grid.w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return;
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(grid.w - 1, x1 + 2); y1 = Math.min(grid.h - 1, y1 + 2);
  const bw = (x1 - x0 + 1) * TX, bh = (y1 - y0 + 1) * TX, img = c.createImageData(bw, bh), d = img.data, seed = (grid.map.seed ?? 1) + 401;
  // el pasto entre los árboles también se quema: cada casilla toma algo del vecino más quemado (rellena los huecos de una casilla)
  const raw = burntAt(grid), G = grid.w, dil = new Float32Array(grid.w * grid.h);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * G + x; let m = raw(i), nb = 0, cnt = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= G || Y >= grid.h) continue; const r = raw(Y * G + X); if (r > 0.05) { nb = Math.max(nb, r); cnt++; } }
    if (cnt >= 2) m = Math.max(m, nb * 0.8); else if (cnt) m = Math.max(m, nb * 0.45);
    if (grid.map.bio[i] < FIRST_LAND || grid.craterAt?.[i]) m = 0;                     // nada de carbón sobre el agua
    dil[i] = m;
  }
  const val = i => dil[i];
  // cuánto se quemó cada punto, con el borde torcido; después se pinta mirando al vecino de arriba, como el resto del suelo
  const burn = new Float32Array(bw * bh);
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) {
    const fx = (x0 * TX + px + 0.5) / TX, fy = (y0 * TX + py + 0.5) / TX, v = bilerp(grid, fx + (vnoise(fx * 1.7, fy * 1.7, seed) - 0.5) * 1.1, fy + (vnoise(fx * 1.7, fy * 1.7, seed + 5) - 0.5) * 1.1, val);
    burn[py * bw + px] = v < 0.04 ? 0 : v + (vnoise(fx * 3.4, fy * 3.4, seed + 6) - 0.5) * 0.3;
  }
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) {
    const X = x0 * TX + px, Y = y0 * TX + py, s = burn[py * bw + px];
    if (s < 0.16) continue;
    const up = n => (py >= n ? burn[(py - n) * bw + px] : 0), big = vnoise(X / 7, Y / 5, seed + 1), small = vnoise(X / 2.6, Y / 2, seed + 2), h = hash(X, Y, seed + 3);
    let col, al = 1;
    if (s < 0.3) { if (small + (0.3 - s) * 2.4 > 0.78) continue; col = SCORCH[big + small < 1 ? 0 : 1]; al = 0.8; }   // pasto chamuscado del borde, que se pierde de a matas
    else {
      const top = up(1) < 0.3 ? 1 : up(2) < 0.3 ? 2 : 0;
      if (top && hash(X, Y - top, seed + 7) * 2.6 > top) { col = SCORCH[1]; al = 0.9; }                        // briznas secas que cuelgan sobre la tierra negra
      else {
        const t = s * 1.5 + (0.5 - big) * 1.5 + (0.5 - small) * 1.1 + (h - 0.5) * 0.5;
        col = CHAR[t > 1.2 ? 0 : t > 0.55 ? 1 : 2];
        if (big > 0.62 && small > 0.46) col = ASH[small > 0.62 ? 1 : 0];                                       // la ceniza se junta en manchones
        else if (h < 0.018) col = STICK;                                                                       // algún palito a medio quemar
        al = Math.min(1, 0.6 + s * 0.6);
      }
    }
    const o = (py * bw + px) * 4;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = al * 255;
  }
  c.putImageData(img, x0 * TX, y0 * TX);
}
export function drawBurnt(ctx, grid, cam, tilePx, vw, vh) {
  if (!grid.burnt || !grid.fire) return;
  const now = performance.now();
  if (layerGrid !== grid || now - layerAt > 600) {
    const s = burntSum(grid);
    if (s !== layerSum || layerGrid !== grid) { buildLayer(grid); layerSum = s; layerGrid = grid; }
    layerAt = now;
  }
  if (!layerSum) return;
  const prev = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layer, cam.x, cam.y, grid.w * tilePx * cam.z, grid.h * tilePx * cam.z);
  ctx.imageSmoothingEnabled = prev;
}

// ---- las llamas ----
// Un cuadro de 40x56 puntos: lenguas finas que nacen juntas y se separan al subir, cada una con su bamboleo. Un ruido que
// sube les come los bordes y les corta las puntas; se mezcla entre dos posiciones para que los 8 cuadros den una vuelta sin saltos.
// Lo de afuera es rojo y deja ver lo que hay atrás; abajo no hay un borde redondo: la llama nace despareja de lo que se quema.
const FW = 40, FH = 56, BASE = 50, FRAMES = 8, VARIANTS = 6;
const BANDS = [[0.86, [255, 246, 206], 255], [0.68, [255, 222, 122], 255], [0.52, [255, 184, 66], 250], [0.38, [248, 138, 42], 240], [0.26, [224, 88, 38], 215], [0.17, [170, 50, 40], 150]];
const frames = new Map();
function flameFrame(f, v) {
  const key = f * 16 + v;
  let c = frames.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = FW; c.height = FH;
  const x = c.getContext('2d'), img = x.createImageData(FW, FH), d = img.data;
  const tongues = [];
  for (let k = 0; k < 9; k++) {
    const cx = 20 + (hash(k, v, 31) - 0.5) * (k === 0 ? 5 : 27), far = Math.abs(cx - 20);
    tongues.push({ cx, w: 3.4 + hash(k, v, 32) * 3.2 + (k === 0 ? 2 : 0), h: (k === 0 ? 43 : 16 + hash(k, v, 33) * 24) - far * 0.7, ph: hash(k, v, 34) * 6.28, foot: hash(k, v, 35) * 3 });
  }
  const a = f / FRAMES, SPEED = 5;
  const flow = (px, py, sx, sy, s) => vnoise(px / sx, (py + a * FRAMES * SPEED) / sy, s) * (1 - a) + vnoise(px / sx, (py + (a - 1) * FRAMES * SPEED) / sy, s) * a;   // sube con el tiempo y cierra el ciclo
  for (let py = 0; py < FH; py++) for (let px = 0; px < FW; px++) {
    let heat = 0, sum = 0;
    for (const t of tongues) {
      const h = t.h * (0.86 + 0.14 * Math.sin(a * 6.283 + t.ph)), k = (BASE - t.foot - py) / h;    // 0 en la base, 1 en la punta
      if (k < -0.12 || k >= 1) continue;
      const u = Math.max(0, k), sway = Math.sin(a * 6.283 + t.ph + u * 4.2) * 3.4 * u + (20 - t.cx) * 0.3 * u;
      const half = t.w * (1 - u) ** 0.75 * (1 + 0.5 * Math.sin(Math.min(1, u * 1.6) * 3.14));
      if (half <= 0) continue;
      const dx = Math.abs(px + 0.5 - t.cx - sway) / half;
      if (dx >= 1) continue;
      const hv = (1 - dx * dx) * (1 - u * 0.72) * (k < 0 ? 1 + k * 7 : 1); sum += hv; heat = Math.max(heat, hv);                         // donde se juntan dos lenguas hay más calor
    }
    if (heat <= 0) continue;
    const tip = Math.max(0, Math.min(1, (BASE - py) / 42)), n = flow(px, py, 3.2, 6.5, v * 7 + 3), fine = flow(px, py, 1.6, 3.4, v * 7 + 4);
    const val = heat * 0.7 + Math.min(1.6, sum) * 0.13 + (n - 0.5) * (0.42 + tip * 0.6) + (fine - 0.5) * 0.2 - (py > BASE - 3 ? (py - BASE + 3) * 0.12 : 0);
    const B = BANDS.find(q => val > q[0]);
    if (!B) continue;
    const o = (py * FW + px) * 4;
    d[o] = B[1][0]; d[o + 1] = B[1][1]; d[o + 2] = B[1][2]; d[o + 3] = B[2];
  }
  x.putImageData(img, 0, 0);
  frames.set(key, c);
  return c;
}

// Cuánto fuego hay en la casilla: crece al prender, ruge, y al final quedan llamitas y brasas.
function strength(grid, i, big) {
  const left = grid.fire[i], full = grid.fireMax?.[i] || (big ? FUEL.house : grid.tree[i] ? FUEL.tree : FUEL.stump);
  const done = 1 - left / full;
  if (done < 0.12) return Math.max(0.45, 0.45 + done / 0.12 * 0.55);    // (si arde algo con más combustible del que se supone, que no quede negativo)
  if (left < 70) return Math.max(0.25, left / 70);
  return 1;
}

// Cada cosa arde a su manera, siempre desde el pie: el pasto y el trigo con llamitas bajas en hilera; arbustos, tocones y matas, a media altura.
// Lo que sigue ardiendo cuando el edificio ya se cayó son escombros: fuego bajo.
// Un árbol o un cactus (treeFlames) y un edificio (houseFlames) son altos: el fuego les sube. s = tamaño, w = ancho.
const KIND = new Map(Object.entries(FUEL).map(([k, v]) => [v, k]));
const LOOK = { grass: { s: 0.42, w: 1.1, twin: true }, crop: { s: 0.5, w: 1.1, twin: true }, bush: { s: 0.5, w: 1 }, stump: { s: 0.55, w: 0.9 },
  pads: { s: 0.5, w: 0.85 }, cotton: { s: 0.5, w: 0.9 }, aloe: { s: 0.42, w: 0.85 }, herb: { s: 0.4, w: 1, twin: true }, wood: { s: 1, w: 1 }, rubble: { s: 0.5, w: 1.1, twin: true } };
// Una llama con el pie en (x, y). n: cuál es, para que las vecinas no vayan iguales.
function lick(ctx, now, seed, n, x, y, S, s, w = 1) {
  if (s < 0.08) return;
  const f = Math.floor(now / 85 + hash(seed, n, 44) * FRAMES) % FRAMES, W = FW * S * s * w, H = FH * S * s * (0.85 + hash(seed, n, 46) * 0.3);
  ctx.drawImage(flameFrame(f, (seed + n) % VARIANTS), x - W / 2, y - (BASE / FH) * H, W, H);
}
// Cuánto arde un punto que está a la altura v (0 el pie, 1 la punta) cuando se consumió p: nada hasta que llega el frente, después crece, ruge y se va
// gastando. Así lo más alto es lo último en prender, y las llamas quedan desparramadas en vez de formar hileras.
const alight = (p, v) => { const age = p - 0.68 * v ** (1 / 0.85); return age <= 0 ? 0 : Math.min(1, 0.35 + age / 0.1) * (1 - 0.55 * Math.max(0, Math.min(1, (age - 0.2) / 0.4))); };
// Un árbol: prende el pie, la llama trepa por el tronco y recién después arde la copa. El del rayo, al revés. Devuelve a qué altura va, para el humo.
function treeFlames(ctx, grid, cam, t, i, x, y, now, k) {
  const S = t / 16, kind = treeAt(grid, i), o = spanOf(treeFrame(kind?.[0] ?? 'oak', 'char', Math.floor(hash(x, y, 91) * TREE_VARIANTS)));
  const p = spent(grid, i), F = climb(p), down = grid.fireTop?.has(i), cx = cam.x + (x + 0.5) * t + (hash(x, y, 77) - 0.5) * 5 * S, bottom = cam.y + (y + 1) * t;
  const tall = o.foot - o.top, fade = Math.min(1, k + 0.25), rows = Math.max(3, Math.round(tall / 6)), Y = r => bottom + (r + 1 - o.h) * S;
  for (let j = rows - 1; j >= 0; j--) {                                    // de la punta al pie: las de abajo, adelante
    const base = Math.round(o.foot - tall * (j / rows)), n = j && o.R[base] - o.L[base] > 12 ? 3 : 1;
    for (let m = 0; m < n; m++) {
      const r = Math.max(o.top + 4, Math.min(o.foot, base - (j ? Math.round((hash(i, j * 3 + m, 51) - 0.5) * 7) : 0))), v = (o.foot - r) / tall, a = alight(p, down ? 1 - v : v); if (!a) continue;
      const L = o.L[r], R = o.R[r], u = n === 1 ? 0.5 : 0.18 + 0.32 * m + (hash(i, j * 3 + m, 52) - 0.5) * 0.22, c = R < L ? o.w / 2 : L + (R - L) * u;
      lick(ctx, now, i, j * 3 + m, cx + (c + 0.5 - o.w / 2) * S, Y(r) + S, S, (n === 1 ? 0.5 : 0.42) * (0.75 + 0.5 * hash(i, j * 3 + m, 53)) * a * fade, 0.85);
    }
  }
  return (bottom - Y(Math.round(o.foot - tall * (down ? 1 : F)))) / t;
}
// Un edificio es un solo fuego, aunque ardan varias de sus casillas: el frente sube por la pared, llega al techo y al final arde todo.
// Las llamas salen de lo que arde: en una casa de piedra, de las ventanas, la puerta y el techo. Los lugares se eligen una vez por edificio.
const places = new Map();
function placesOf(b, o) {
  const key = `${b.e}|${o.x0}|${o.x1}|${o.y0}|${o.y1}`; let q = places.get(key); if (q) return q;
  const u = 7 * (o.px ?? 16) / 16, span = o.x1 - o.x0, tall = o.y1 - o.y0, cols = Math.max(3, Math.round(span / u)), rows = Math.max(3, Math.round(tall / u)); q = [];
  for (let j = 0; j < rows; j++) for (let c = 0; c < cols; c++) {
    const n = j * cols + c, x = Math.max(o.x0, Math.min(o.x1, Math.round(o.x0 + span * (c + 0.5 + (hash(b.e, n, 48) - 0.5) * 1.3) / cols))); if (o.top[x] < 0) continue;
    const y = Math.round(o.y1 - tall * (j ? (j + (hash(b.e, n, 47) - 0.5) * 1.5) / rows : 0)); if (y < o.top[x] - 3) continue;
    const at = nearBurn(o, x, Math.max(o.top[x] + 2, Math.min(o.bot[x], y))); if (at) q.push([at[0], at[1], n, 0.8 + 0.5 * hash(b.e, n, 49)]);
  }
  q.sort((l, r) => l[1] - r[1]);                                           // las de abajo, adelante
  if (places.size > 200) places.clear();
  places.set(key, q); return q;
}
function nearBurn(o, x, y) {                                               // lo que arde más cerca de ahí
  if (o.burns(x, y)) return [x, y];
  for (let r = 1; r < 9; r++) for (const [dx, dy] of [[0, -r], [r, 0], [-r, 0], [0, r]]) if (o.burns(x + dx, y + dy)) return [x + dx, y + dy];
  return null;
}
function houseFlames(ctx, cam, t, b, pos, now, k) {
  const o = faceOf(b.st), px = o.px ?? 16, S = t / px, F = t / 16, dy = o.dy ?? 0.9, cx = cam.x + pos.x * t, by = cam.y + (pos.y + dy) * t, down = !!b.st.fromTop, tall = o.y1 - o.y0, fade = b.fallen ? k : Math.min(1, k + 0.2);
  for (const [x, y, n, s] of placesOf(b, o)) {
    const v = (o.y1 - y) / tall, h = Math.max(0, Math.min(1, (down ? 1 - v : v) + (vnoise(x / 6, 1, b.e) - 0.5) * 0.16)), a = b.fallen ? 0.8 : alight(b.p, h);
    if (a) lick(ctx, now, b.e, n, cx + (x + 0.5 - (o.ax ?? o.w / 2)) * S, by + (y + 1 - o.foot) * S, F, 0.46 * s * a * fade);
  }
  return (o.foot - o.y1 + tall * (down || b.fallen ? 1 : climb(b.p))) / px - dy;
}
let lastPuff = 0;
export function drawFires(ctx, grid, cam, tilePx, vw, vh, now, dark = 0, world = null) {
  const list = grid.fireList;
  if (!list?.length) return;
  const t = tilePx * cam.z, puff = now - lastPuff > 140;
  if (puff) lastPuff = now;
  const S = t / 16, prev = ctx.imageSmoothingEnabled, homes = blazes(world, grid);
  ctx.imageSmoothingEnabled = false;
  const vis = [], add = (i, x, y, big, k, kind, b = null) => {
    const sx = cam.x + (x + 0.5) * t, sy = cam.y + (y + 0.75) * t;
    if (sx < -4 * t || sy < -3 * t || sx > vw + 4 * t || sy > vh + 5 * t) return;
    vis.push([i, x, y, sx, sy, big, k, kind, b]);
  };
  for (const i of list) {
    if (homes.of.has(i) || !grid.fire[i]) continue;                        // las casillas de un edificio son un solo fuego
    const x = i % grid.w, y = (i / grid.w) | 0, m = grid.fireMax?.[i], big = m ? m >= FUEL.stone && !grid.tree[i] : grid.blocked[i] && !grid.tree[i];
    add(i, x, y, big, strength(grid, i, big), grid.tree[i] ? 'tree' : grid.bush?.[i] ? 'bush' : big ? 'rubble' : KIND.get(m) ?? 'stump');
  }
  for (const b of homes.list) add(b.ay * grid.w + b.ax, b.ax, b.ay, true, b.fallen ? Math.min(0.7, 0.2 + b.left / 500) : b.left < 70 ? Math.max(0.35, b.left / 70) : Math.min(1, 0.45 + b.p * 4), 'house', b);
  // 1) resplandor y brasas en el suelo, sumando luz
  ctx.globalCompositeOperation = 'lighter';
  for (const [i, , , sx, sy, big, k] of vis) {
    const fl = 0.85 + 0.15 * Math.sin(now / 70 + i * 1.7), r = t * (big ? 3.2 : 2.1) * (0.6 + 0.4 * k);
    const g = ctx.createRadialGradient(sx, sy - t * 0.5, 0, sx, sy - t * 0.5, r);
    g.addColorStop(0, `rgba(255,120,50,${(0.12 + 0.35 * dark) * fl * k})`); g.addColorStop(0.5, `rgba(255,76,26,${(0.06 + 0.14 * dark) * fl * k})`); g.addColorStop(1, 'rgba(255,60,20,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - r, sy - t * 0.5 - r, 2 * r, 2 * r);
    for (let e = 0; e < 5; e++) {                                         // brasas que laten
      const ex = sx + (hash(i, e, 41) - 0.5) * t * 0.9, ey = sy - t * 0.1 + (hash(i, e, 42) - 0.5) * t * 0.35;
      const p = 0.5 + 0.5 * Math.sin(now / (160 + 90 * hash(i, e, 43)) + e * 2);
      ctx.fillStyle = `rgba(255,${120 + (p * 90) | 0},40,${0.35 + 0.5 * p})`;
      const s = Math.max(1, Math.round(S * 1.5)); ctx.fillRect(Math.round(ex), Math.round(ey), s, s);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  const beat = Math.floor(now / 140);
  // 2) las llamas, de atrás hacia adelante
  vis.sort((a, b) => a[2] - b[2]);
  for (const [i, x, y, sx, sy, big, k, kind, b] of vis) {
    let high, chance = 0.55;                                              // a qué altura sale el humo, en casillas
    if (b) { high = houseFlames(ctx, cam, t, b, world.get(b.e, 'Position'), now, k); chance = 0.95; }
    else if (kind === 'tree') high = treeFlames(ctx, grid, cam, t, i, x, y, now, k);
    else {
      const f = Math.floor(now / 85 + hash(i, 0, 44) * FRAMES) % FRAMES, img = flameFrame(f, i % VARIANTS);
      const L = LOOK[kind] ?? LOOK.stump, m = L.s * (0.45 + 0.55 * k), w = FW * S * m * L.w, h = FH * S * m, jx = (hash(i, 2, 45) - 0.5) * t * 0.5, jh = 0.8 + hash(i, 3, 46) * 0.4;
      ctx.drawImage(img, sx + jx - w / 2, sy - (BASE / FH) * h * jh, w, h * jh);
      if (L.twin) {                                                       // pasto y sembrados: dos llamitas bajas, la línea del frente
        const img2 = flameFrame((f + 4) % FRAMES, (i + 2) % VARIANTS), jx2 = -jx * 0.8 + (hash(i, 5, 47) - 0.5) * t * 0.4;
        ctx.drawImage(img2, sx + jx2 - w * 0.4, sy + t * 0.12 - (BASE / FH) * h * 0.75, w * 0.8, h * 0.75); chance = 0.3;
      }
      high = 1.4 * m;
    }
    if (puff && hash(i, beat, 3) < chance) {
      const r = hash(i, 1, beat);
      burst(x + 0.5 + (b ? (hash(i, 2, beat) - 0.5) * 2 : 0), y - high, big && r < 0.5 ? 'bigsmoke' : r < 0.72 ? 'smoke' : 'ember');
    }
  }
  ctx.imageSmoothingEnabled = prev;
}
