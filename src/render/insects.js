// Dibujo de flores, panales e insectos, a la misma escala de píxel que el resto del arte (16 píxeles por casilla).
// Las flores se ven desde media distancia (de lejos, puntitos de color); los insectos solo de cerca.
import { TILE } from './terrain-render.js';
import { HD_Z } from './hd.js';
import { hash } from '../core/rng.js';
import { outlined } from './sprites.js';
import { onCliff } from './mountain.js?v=241';
import { FLOWERS, BUTTERFLIES, HIVE_AT, bloomOf } from '../world/insects.js';

const DOT = [null, '#d8282a', '#f8f6ee', '#f2cf2a', '#9a6ad0', '#f2c230', '#6070e0', '#d050a8'];   // color de cada flor de lejos
const STEM = '#3f7a2c', STEM2 = '#5a9a3a', LEAF = '#4e8f34';
const memo = new Map();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Una casilla con 3 a 5 plantas de la misma especie. stage: 0 solo hojas, 1 pimpollos, 2 en flor, 3 semillas (diente de león).
function flowerTile(kind, stage, variant) {
  const key = `${kind}|${stage}|${variant}`;
  let c = memo.get(key);
  if (c) return c;
  c = canvas(16, 16);
  const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const n = 3 + (variant % 3), id = FLOWERS[kind].id;
  for (let k = 0; k < n; k++) {
    const px = 2 + Math.floor(hash(k, variant, kind * 7) * 11), base = 8 + Math.floor(hash(k + 9, variant, kind * 7 + 1) * 7);
    const tall = id === 'sunflower' ? 7 : id === 'heather' ? 1 : id === 'lavender' ? 4 : 3;
    if (id === 'heather') {                                                // brezo: matita baja
      R(px - 1, base - 2, 4, 2, '#3e5a2c'); R(px, base - 3, 2, 1, '#4e6a34');
      if (stage >= 1) { const m = stage === 2 ? 5 : 2; for (let q = 0; q < m; q++) R(px - 1 + Math.floor(hash(q, k, variant) * 4), base - 3 + Math.floor(hash(q + 3, k, variant) * 2), 1, 1, q % 2 ? '#e070b8' : '#c04a9a'); }
      continue;
    }
    R(px, base - tall, 1, tall, k % 2 ? STEM : STEM2);                    // tallo y hojitas
    R(px - 1, base - 1, 1, 1, LEAF); R(px + 1, base - 2, 1, 1, LEAF);
    if (id === 'sunflower') { R(px - 2, base - 4, 2, 1, LEAF); R(px + 1, base - 5, 2, 1, LEAF); }
    if (stage === 0) continue;
    const hy = base - tall;
    if (stage === 1) { R(px, hy - 1, 1, 1, id === 'poppy' ? '#b8342a' : id === 'lavender' ? '#8a5ac0' : '#7aa83a'); continue; }   // pimpollo
    if (id === 'poppy') { R(px - 1, hy - 2, 3, 2, '#d8282a'); R(px - 1, hy - 2, 1, 1, '#f2554a'); R(px, hy - 1, 1, 1, '#2a1414'); }
    else if (id === 'daisy') { R(px - 1, hy - 1, 3, 1, '#f8f6ee'); R(px, hy - 2, 1, 3, '#f8f6ee'); R(px, hy - 1, 1, 1, '#f2c230'); }
    else if (id === 'dandelion') {
      if (stage === 3) { R(px - 1, hy - 2, 3, 3, 'rgba(244,244,240,0.9)'); R(px, hy - 1, 1, 1, '#a8a89a'); }
      else { R(px - 1, hy - 2, 3, 2, '#f2cf2a'); R(px - 1, hy - 1, 3, 1, '#e0a810'); }
    } else if (id === 'lavender') { for (let q = 0; q < 4; q++) R(px, hy - 1 - q, 1, 1, q % 2 ? '#7a4ab0' : '#a878e0'); R(px + 1, hy - 1, 1, 1, '#9a6ad0'); }
    else if (id === 'sunflower') { R(px - 1, hy - 3, 4, 4, '#f2c230'); R(px, hy - 2, 2, 2, '#5a3a1a'); R(px - 1, hy - 3, 1, 1, '#f8dc60'); }
    else if (id === 'bluebell') { R(px + 1, hy, 1, 1, STEM); R(px + 1, hy + 1, 2, 2, '#5a6ad8'); R(px - 1, hy + 1, 1, 2, '#8090f0'); R(px, hy - 1, 1, 1, '#5a6ad8'); }
  }
  memo.set(key, c);
  return c;
}

// Flores del suelo. snowy: cuánta nieve hay (bajo la nieve no se ven).
export function drawFlowers(ctx, grid, cam, vw, vh, snowy) {
  if (!grid.flower || cam.z < 1.1 || snowy > 0.5) return;
  const t = TILE * cam.z, S = t / 16, hd = cam.z >= HD_Z * 0.8, season = grid.season ?? 0;
  const x0 = Math.max(0, Math.floor(-cam.x / t)), y0 = Math.max(0, Math.floor(-cam.y / t));
  const x1 = Math.min(grid.w - 1, Math.ceil((vw - cam.x) / t)), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t));
  const bloom = FLOWERS.map((f, k) => (f ? bloomOf(grid, k) : 0)), seed = grid.map.seed ?? 0;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx, k = grid.flower[i];
    if (!k || onCliff(grid.map, i)) continue;
    const b = bloom[k], sx = cam.x + tx * t, sy = cam.y + ty * t;
    if (!hd) {                                                           // de lejos: un par de puntos de color
      if (b < 0.15) continue;
      ctx.fillStyle = DOT[k];
      const u = Math.max(1, Math.round(S * 2)), h = hash(tx, ty, seed + 830);
      ctx.fillRect(Math.round(sx + (2 + h * 9) * S), Math.round(sy + (4 + h * 7) * S), u, u);
      if (h > 0.4) ctx.fillRect(Math.round(sx + (10 - h * 6) * S), Math.round(sy + (11 - h * 4) * S), u, u);
      continue;
    }
    if (season === 3) continue;
    const stage = FLOWERS[k].id === 'dandelion' && season === 2 ? 3 : b > 0.5 ? 2 : b > 0.15 ? 1 : 0;
    ctx.drawImage(flowerTile(k, stage, Math.floor(hash(tx, ty, seed + 831) * 6)), sx, sy, t, t);
  }
}

// Panal lleno de miel: una gota que cae de la boca (el panal ya viene dibujado en su árbol). x0, y0: esquina del árbol; sx, sy: escala.
export function drawHoneyDrip(ctx, h, shape, x0, y0, sx, sy, timeMs) {
  if (h.honey < 12) return;
  const [a, b] = HIVE_AT[shape] ?? HIVE_AT.oak, ph = (timeMs / 1400 + h.x * 0.37) % 1;
  ctx.fillStyle = '#f2b632';
  ctx.fillRect(x0 + (a + 0.25) * sx, y0 + (b + 9 + ph * 3) * sy, Math.max(1, sx * 0.6), Math.max(1, sy * (0.6 + ph)));
}
// Hormiguero: montículo de tierra suelta redondeado, con luz arriba a la izquierda, granitos, ramitas y la boca que se
// hunde arriba (20x11). Con nieve, blanco arriba. Sin contorno: el borde es tierra más oscura que se funde en el pasto.
const moundMemo = new Map();
const SOIL = [[74, 52, 34], [100, 74, 46], [132, 100, 64], [164, 130, 86], [196, 164, 116]];
function moundSprite(snow) {
  if (moundMemo.has(snow)) return moundMemo.get(snow);
  const W = 20, H = 11, c = canvas(W, H), x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const nx = (px + 0.5 - 10) / 9, ny = (py + 0.5 - 10.2) / 8.6, r = nx * nx + ny * ny + (hash(px, py, 855) - 0.5) * 0.12;
    if (r > 1 || ny > 0.05) continue;
    const nz = Math.sqrt(Math.max(0, 1 - r)), L = -nx * 0.5 - ny * 0.4 + nz * 0.6, g = hash(px, py, 851);
    let v = L * 3.4 + 0.2 + (g - 0.5) * 1.7 - (r > 0.8 ? 0.8 : 0);
    let col = SOIL[Math.max(0, Math.min(4, Math.round(v)))];
    if (snow && ny < -0.45 + nx * 0.1 + (g - 0.5) * 0.2) col = L > 0.6 ? [255, 255, 255] : [222, 232, 242];
    const o = (py * W + px) * 4, a = r > 0.85 ? 200 : 255;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a;
  }
  x.putImageData(img, 0, 0);
  const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  R(9, 2, 2, 1, '#6a4a2c'); R(8, 3, 4, 1, '#4a3220'); R(9, 3, 2, 1, '#32221a'); R(8, 4, 4, 1, '#a07a4c');   // la boca con su labio
  if (!snow) { R(5, 5, 3, 1, '#7a5a34'); R(13, 4, 1, 2, '#6e5232'); R(15, 7, 2, 1, '#86643c'); }       // ramitas y agujas
  R(0, 9, 1, 1, '#a88456'); R(19, 8, 1, 1, '#a88456'); R(2, 10, 1, 1, '#8a6a42'); R(17, 10, 2, 1, '#8a6a42');   // tierra que sacaron
  moundMemo.set(snow, c);
  return c;
}
export function drawAnthills(ctx, grid, cam, vw, vh, snowy, pick = null) {
  if (!grid.anthills?.length || cam.z < 1.3) return;
  const t = TILE * cam.z, S = t / 16, hd = cam.z >= HD_Z * 0.8;
  for (const a of grid.anthills) {
    if (a.dead) continue;
    const sx = cam.x + a.x * t, sy = cam.y + a.y * t;
    if (sx < -t || sy < -t || sx > vw + t || sy > vh + t) continue;
    if (hd && pick === a) ctx.drawImage(outlined(moundSprite(snowy > 0.5), '#f2c94c'), sx - 3 * S, sy + 3 * S, 22 * S, 13 * S);   // elegido: borde amarillo
    else if (hd) ctx.drawImage(moundSprite(snowy > 0.5), sx - 2 * S, sy + 4 * S, 20 * S, 11 * S);
    else { ctx.fillStyle = snowy > 0.5 ? '#e8eef4' : '#9a7448'; ctx.fillRect(Math.round(sx + t * 0.25), Math.round(sy + t * 0.45), Math.ceil(t * 0.5), Math.ceil(t * 0.3)); }
  }
}
// Madriguera de conejos: tierra removida en media luna con la boca oscura del túnel (12x7). Con nieve, blanca arriba.
const burrowMemo = new Map();
function burrowSprite(snow) {
  if (burrowMemo.has(snow)) return burrowMemo.get(snow);
  const c = canvas(12, 7), x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  R(3, 0, 6, 1, snow ? '#ffffff' : '#b08a5a'); R(2, 1, 8, 1, snow ? '#e8eef4' : '#9a7448'); R(1, 2, 10, 4, '#8a6a42');
  R(0, 4, 12, 2, '#7a5a38'); R(1, 6, 10, 1, '#5e4228');
  R(4, 2, 4, 1, '#3a2614'); R(3, 3, 6, 2, '#1e140a'); R(4, 5, 4, 1, '#2a1a10');      // la boca del túnel
  R(0, 3, 1, 1, '#a88456'); R(11, 3, 1, 1, '#a88456'); R(2, 6, 1, 1, '#c8a878'); R(9, 6, 1, 1, '#c8a878');   // tierra que sacaron
  burrowMemo.set(snow, c);
  return c;
}
export function drawBurrows(ctx, grid, cam, vw, vh, snowy, pick = null) {
  if (!grid.burrows?.length || cam.z < 1.3) return;
  const t = TILE * cam.z, S = t / 16, hd = cam.z >= HD_Z * 0.8;
  for (const b of grid.burrows) {
    const sx = cam.x + b.x * t, sy = cam.y + b.y * t;
    if (sx < -t || sy < -t || sx > vw + t || sy > vh + t) continue;
    if (hd && pick === b) ctx.drawImage(outlined(burrowSprite(snowy > 0.5), '#f2c94c'), sx + S, sy + 6 * S, 14 * S, 9 * S);
    else if (hd) ctx.drawImage(burrowSprite(snowy > 0.5), sx + 2 * S, sy + 7 * S, 12 * S, 7 * S);
    else { ctx.fillStyle = '#3a2614'; ctx.fillRect(Math.round(sx + t * 0.35), Math.round(sy + t * 0.55), Math.ceil(t * 0.3), Math.ceil(t * 0.2)); }
  }
}
const CRUMB = { carcass: '#c04a3a', berries: '#e0405a', nectar: '#f6dc80', seeds: '#e0c890' };

// De media distancia (árboles en la capa de lejos): un puntito ámbar donde hay un panal.
export function drawHivesFar(ctx, grid, cam) {
  if (!grid.hives || cam.z < 1.3 || cam.z >= HD_Z) return;
  const t = TILE * cam.z, u = Math.max(1, t * 0.18);
  ctx.fillStyle = '#e0a030';
  for (const h of grid.hives) if (!h.kept) ctx.fillRect(Math.round(cam.x + (h.x + 0.62) * t), Math.round(cam.y + (h.y + 0.5) * t), Math.ceil(u), Math.ceil(u * 1.4));
}

// Insectos: de cerca. Se mueven de a ticks; el dibujo los suaviza para que el vuelo no salte.
// layer 'ground': los que van por el suelo (hormigas, saltamontes, mariposas posadas), antes que árboles y animales, que los tapan.
// layer 'air': los que vuelan, encima de todo.
const lastMs = { ground: 0, air: 0 };
const onGround = b => (b.k === 'ant' && b.s !== 'wing') || b.k === 'hopper' || b.k === 'cricket' || b.k === 'caterpillar' || (b.k === 'butterfly' && b.s === 'sit');
// Orugas: de qué colores según la mariposa que van a ser (monarca, blanca de la col, azul, ...).
const LARVA = [['#f2e8c8', '#1a1a1a', '#f2c230'], ['#8cc850', '#5a9a30', '#f2e070'], ['#7ab0a0', '#4a7a6a', '#e8f2ff'], ['#c8a060', '#8a6a3a', '#f2e8c8']];
// pick: el insecto elegido por el jugador, que se dibuja con un borde amarillo alrededor (como todas las criaturas).
const PICK = '#f2c94c', AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const frac = v => v - Math.floor(v), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// Lo que el cuerpo necesita saber de cómo se movió de verdad: lo que caminó (las patas pisan según eso), cómo sube o baja
// (para inclinar el cuerpo en el salto) y si las patas están estiradas (en el aire) o recogidas (con un resorte al caer).
function gait(b, dt) {
  const x = b.rx ?? b.x, y = b.ry ?? b.y, z = b.rz ?? b.z ?? 0;
  if (b._px == null) { b._px = x; b._py = y; b._pz = z; b._d = 0; }
  const d = Math.hypot(x - b._px, y - b._py);
  if (d < 2) b._d += d;
  b._vz = dt > 0 ? (z - b._pz) / (dt / 1000) * 0.1 : 0;
  const air = z > 0.02;
  b._ext = air ? 1 : Math.max(0, (b._ext ?? 0) - dt / 300);
  b._px = x; b._py = y; b._pz = z;
}
export function drawBugs(ctx, grid, cam, vw, vh, timeMs, dark, layer = 'air', pick = null) {
  const bugs = grid.bugs;
  if (!bugs?.length || cam.z < HD_Z * 0.8) { lastMs[layer] = timeMs; return; }
  const dt = Math.min(200, timeMs - lastMs[layer]); lastMs[layer] = timeMs;
  const k = 1 - Math.exp(-dt / 70), t = TILE * cam.z, S = t / 32, u = Math.max(1, Math.round(S));   // el mismo tamaño de píxel que los demás animales
  let over = null, ox = 0, oy = 0;                                       // over: todo de un color (el borde amarillo), corrido ox, oy
  const R = (a, b, w, h, col) => { ctx.fillStyle = over ?? col; ctx.fillRect(Math.round(a + ox), Math.round(b + oy), Math.ceil(w), Math.ceil(h)); };
  for (const b of bugs) {
    if (b.k === 'bee' && b.s === 'in') { b.rx = null; continue; }
    if (onGround(b) !== (layer === 'ground')) continue;
    if (!(b.k === 'ant' && b.s !== 'wing')) {
      if (b.rx == null || Math.abs(b.rx - b.x) > 3 || Math.abs(b.ry - b.y) > 3) { b.rx = b.x; b.ry = b.y; b.rz = b.z; }
      else { b.rx += (b.x - b.rx) * k; b.ry += (b.y - b.ry) * k; b.rz += (b.z - b.rz) * k; }
    }
    gait(b, dt);
    if (b === pick) {                                                     // elegido: primero la silueta en amarillo, corrida un píxel a cada lado
      over = PICK;
      for (const [dx, dy] of AROUND) { ox = dx * u; oy = dy * u; one(b); }
      over = null; ox = oy = 0;
    }
    one(b);
  }
  function one(b) {
    if (b.k === 'ant' && b.s !== 'wing') {                                // hormiga: dos puntitos oscuros (sin sombra ni suavizado: van pegadas al suelo)
      const x = cam.x + b.x * t, y = cam.y + b.y * t, s = S * 0.9;
      if (x < -10 || x > vw + 10 || y < -10 || y > vh + 10) return;
      // seis patas de a tres (trípode): unas pisan y quedan quietas mientras las otras se adelantan, según lo que caminó
      const f = b.dir > 0 ? 1 : -1, st = frac(b._d / 0.09), A = st < 0.5;
      for (let i = -1; i <= 1; i++) for (const sd of [-1, 1]) {
        const up = (i === 0 ? sd < 0 : sd > 0) === A, k = A ? st * 2 : st * 2 - 1;
        const dx = up ? (k - 0.5) * 1.4 : (0.5 - k) * 1.4;              // la que pisa va quedando atrás; la que se levanta, adelante
        R(x + (i * 0.9 + dx * 0.5) * s * f, y + (sd < 0 ? -1 : 0.4) * s * (up ? 0.7 : 1), 0.6 * s, 0.6 * s, '#3a2418');
      }
      R(x - s, y - s * 0.5, 2 * s, s, '#2a1610'); R(x + (f > 0 ? s : -1.6 * s), y - s * 0.6, 0.8 * s, 0.8 * s, '#3a2418');
      if (b.carry) R(x - 0.5 * s, y - 1.4 * s, s, s, CRUMB[b.a.target?.kind] ?? '#e0c890');
      return;
    }
    const sx = cam.x + b.rx * t, gy = cam.y + b.ry * t;
    if (sx < -20 || sx > vw + 20 || gy < -40 || gy > vh + 40) return;
    const flying = b.rz > 0.08, ph = timeMs / 1000 * 6 + (b.ph ?? 0);
    let wx = 0, wz = 0;
    if (flying && b.k !== 'hopper' && b.k !== 'cricket') { wx = Math.sin(ph * 1.3) * 0.08; wz = Math.cos(ph * 1.7) * 0.05; }   // vuelo zigzagueante
    const x = sx + wx * t;
    let y = gy - (b.rz + wz) * t;
    if (flying && !over) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(Math.round(sx - u), Math.round(gy), 2 * u, u); }   // sombrita en el suelo
    const flap = Math.floor(timeMs / 45 + (b.ph ?? 0) * 5) % 2;
    if (b.k === 'bee') {
      R(x - 1.5 * S, y - 1 * S, 3 * S, 2 * S, '#f2c230'); R(x - 0.5 * S, y - 1 * S, 1 * S, 2 * S, '#1a1208'); R(x + 1.5 * S, y - 1 * S, 1 * S, 1 * S, '#1a1208');
      R(x - 1 * S, y - (flap ? 3 : 2) * S, 2 * S, 1 * S, 'rgba(232,244,255,0.9)');
    } else if (b.k === 'butterfly') {
      const B = BUTTERFLIES[b.c], sit = b.s === 'sit';
      // las alas tienen bisagra: el ángulo va y viene de verdad (en vuelo, rápido; posada, las abre y cierra despacio al sol,
      // cerradas de noche) y el cuerpo sube con cada aletazo hacia abajo
      let want;
      if (sit) want = dark > 0.4 ? 0 : (Math.sin(timeMs / 1400 + (b.ph ?? 0) * 3) > -0.2 ? 1 : 0.15);
      else { b._fl = (b._fl ?? 0) + dt / 1000 * (b.s === 'flee' ? 11 : 7); want = 0.5 + 0.5 * Math.sin(b._fl * Math.PI * 2); }
      b._wa = (b._wa ?? want) + (want - (b._wa ?? want)) * Math.min(1, dt / (sit ? 220 : 25));
      const open = Math.round(b._wa * 3), lift = sit ? 0 : Math.max(0, -Math.cos(b._fl * Math.PI * 2)) * 0.8;
      y -= lift * S;
      R(x - 0.5 * S, y - 3 * S, 1 * S, 4 * S, '#2a1c14');                 // cuerpo
      if (open === 0) { R(x - 0.5 * S, y - 5 * S, 2 * S, 3 * S, B.wing); R(x - 0.5 * S, y - 5 * S, 1 * S, 1 * S, B.edge); }   // alas cerradas, hacia arriba
      else {
        R(x - (0.5 + open) * S, y - 4 * S, open * S, 3 * S, B.wing); R(x + 0.5 * S, y - 4 * S, open * S, 3 * S, B.wing);
        R(x - (0.5 + open) * S, y - 4 * S, 1 * S, 1 * S, B.edge); R(x + (open - 0.5) * S, y - 4 * S, 1 * S, 1 * S, B.edge);
        if (open > 1) { R(x - 2 * S, y - 1 * S, 1.5 * S, 1.5 * S, B.wing); R(x + 0.5 * S, y - 1 * S, 1.5 * S, 1.5 * S, B.wing); R(x - (open - 0.5) * S, y - 3 * S, 1 * S, 1 * S, B.dot); R(x + (open - 1.5) * S, y - 3 * S, 1 * S, 1 * S, B.dot); }
      }
    } else if (b.k === 'ant') {                                           // reina alada en el vuelo nupcial
      R(x - 1 * S, y - 0.5 * S, 2 * S, 1 * S, '#2a1610'); R(x - 1 * S, y - (flap ? 2 : 1.5) * S, 2.5 * S, 1 * S, 'rgba(230,240,255,0.85)');
    } else if (b.k === 'fly') {
      R(x - 1 * S, y - 1 * S, 2 * S, 1 * S, '#1a1a1e');
      if (flying) R(x - 0.5 * S, y - (flap ? 2 : 1.6) * S, 1.5 * S, 0.8 * S, 'rgba(200,216,232,0.8)');
    } else if (b.k === 'caterpillar') {                                   // oruga: segmentos que ondulan al arrastrarse
      const L = LARVA[(b.c ?? 0) % LARVA.length], f = b.face ?? 1, s = S * 0.75;
      for (let q = 0; q < 5; q++) {                                       // la onda corre de la cola a la cabeza, según lo que avanzó
        const up = Math.sin(b._d / 0.05 * Math.PI * 2 - (q - 2) * f * 1.3) > 0.55 ? s * 0.6 : 0;
        R(x + (q - 2) * s * f - s / 2, y - s - up, s, s, q % 2 ? L[1] : L[0]);
        if (q === 2) R(x - s / 2, y - s - up, s, s * 0.4, L[2]);
      }
      R(x + 2.5 * s * f - s / 2, y - 1.6 * s, s, s, L[1]);                 // cabecita
    } else if (b.k === 'cricket') {                                       // grillo: oscuro, con antenas largas; cantando levanta las alas
      const f = b.face ?? 1, s = S, sing = (b.sing ?? 0) > (grid.tickNow ?? 0);
      R(x - 2 * s, y - 2 * s, 4 * s, 1 * s, '#3a2614'); R(x + (f > 0 ? 2 : -3) * s, y - 2.5 * s, 1 * s, 1.5 * s, '#24160c');
      R(x + (f > 0 ? 3 : -5) * s, y - 4 * s, 2 * s, 0.6 * s, '#5a4030');  // antena
      if (sing) R(x - (f > 0 ? 2 : 0) * s, y - (Math.floor(timeMs / 60) % 2 ? 3.2 : 2.8) * s, 2.5 * s, 1 * s, '#7a5a3a');
      if ((b._ext ?? 0) > 0.5) R(x - (f > 0 ? 3 : -2) * s, y - 1 * s, 1 * s, 1 * s, '#24160c');
      else { R(x - (f > 0 ? 1.5 : 0.5) * s, y - 3 * s, 2 * s, 1 * s, '#24160c'); R(x - (f > 0 ? 2 : -1) * s, y - 1 * s, 1 * s, 1 * s, '#24160c'); }
    } else {                                                             // saltamontes de costado
      const f = b.face ?? 1, small = b.young ? 0.7 : 1, s = S * small, col = b.young ? '#8cc850' : '#6aa83a', dk = '#4e8a2a';
      // en el aire el cuerpo sigue la curva del salto (la cabeza arriba al subir, abajo al caer) y las patas van estiradas;
      // al caer las recoge de a poco (resorte) hasta tenerlas dobladas, listas para el próximo salto
      const tl = Math.round(clamp(-(b._vz ?? 0) * 6, -1, 1));
      const ext = b._ext ?? 0;
      for (let q = -2; q < 2; q++) R(x + q * s, y - (2 + (q + 0.5) * f * tl * 0.5) * s, s, s, col);   // el cuerpo, inclinado
      R(x + (f > 0 ? 2 : -3) * s, y - (2.5 + 2 * f * tl * 0.5) * s, 1 * s, 1.5 * s, dk);              // la cabeza
      if (ext > 0.5) { R(x - (f > 0 ? 3 : -2) * s, y - (1 - tl * 0.5) * s, 1 * s, 1 * s, dk); R(x - (f > 0 ? 4 : -3) * s, y - (0.5 - tl * 0.5) * s, 1 * s, 1 * s, dk); }   // patas estiradas atrás
      else { R(x - (f > 0 ? 1.5 : 0.5) * s, y - (ext > 0.2 ? 2.5 : 3) * s, 2 * s, 1 * s, dk); R(x - (f > 0 ? 2 : -1) * s, y - 1 * s, 1 * s, 1 * s, dk); }   // la pata grande doblada
      R(x + (f > 0 ? 1 : -2) * s, y - 1 * s, 1 * s, 1 * s, dk);           // la manito
    }
  }
}
