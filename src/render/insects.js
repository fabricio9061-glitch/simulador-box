// Dibujo de panales, hormigueros e insectos (las flores, en flowers.js), a la misma escala de píxel que el resto del arte (16 píxeles por casilla).
// Los insectos se ven solo de cerca.
import { TILE } from './terrain-render.js';
import { HD_Z } from './hd.js';
import { hash } from '../core/rng.js';
import { outlined } from './sprites.js';
import { beeFrame, flyFrame, queenFrame, butterflyFrame, hopperFrame, cricketFrame } from './bug-frames.js?v=254';
import { FLOWERS, BUTTERFLIES, HIVE_AT, bloomOf } from '../world/insects.js';

const memo = new Map();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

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
  // un insecto en su lienzo (bug-frames.js): apoyado en (x, y), dado vuelta si mira a la izquierda, inclinado al saltar; elegido, con el borde amarillo
  const show = (img0, x, y, f = 1, s = S, a = 0) => {
    const img = over ? outlined(img0, PICK) : img0, m = over ? 1 : 0;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (f < 0) ctx.scale(-1, 1); if (a) ctx.rotate(a);
    ctx.drawImage(img, Math.round(-(img0.width / 2 + m) * s), Math.round(-(img0.height + m) * s), Math.ceil(img.width * s), Math.ceil(img.height * s));
    ctx.restore();
  };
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
      if (b.k === 'caterpillar' || (b.k === 'ant' && b.s !== 'wing')) for (const [dx, dy] of AROUND) { ox = dx * u; oy = dy * u; one(b); }   // (los que se arman de a partes)
      else { one(b); over = null; continue; }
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
      const seg = (q, h, w, c) => R(x + (f > 0 ? q : -q - w) * s, y - h * s, w * s, 1.1 * s, c);   // panza con brillo, cintura, pecho, cabeza y antena
      seg(-2, 0.8, 1.4, '#40221a'); seg(-1.7, 0.9, 0.6, '#7c4a34'); seg(-0.6, 0.5, 1.1, '#56301f'); seg(0.6, 0.9, 1, '#40221a'); R(x + (f > 0 ? 1.6 : -2.1) * s, y - 1.5 * s, 0.5 * s, 0.6 * s, '#56301f');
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
      show(beeFrame(flap), x, y + 1.5 * S, (b.x - (b._ox ?? b.x)) < -1e-3 ? (b._bf = -1) : (b.x - (b._ox ?? b.x)) > 1e-3 ? (b._bf = 1) : b._bf ?? 1); b._ox = b.x;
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
      show(butterflyFrame(B, open), x, y + 2 * S);
    } else if (b.k === 'ant') {                                           // reina alada en el vuelo nupcial
      show(queenFrame(flap), x, y + S, b.dir < 0 ? -1 : 1);
    } else if (b.k === 'fly') {
      show(flyFrame(flying ? 1 : 0, flap), x, y + (flying ? S : 0), b.x < (b._ox ?? b.x) - 1e-3 ? (b._bf = -1) : b.x > (b._ox ?? b.x) + 1e-3 ? (b._bf = 1) : b._bf ?? 1, S * 0.8); b._ox = b.x;
    } else if (b.k === 'caterpillar') {                                   // oruga: segmentos que ondulan al arrastrarse
      const L = LARVA[(b.c ?? 0) % LARVA.length], f = b.face ?? 1, s = S * 0.75;
      for (let q = 0; q < 6; q++) {                                       // la onda corre de la cola a la cabeza, según lo que avanzó
        const up = Math.sin(b._d / 0.05 * Math.PI * 2 - (q - 2) * f * 1.3) > 0.55 ? s * 0.6 : 0, X = x + (q - 2.5) * s * 1.1 * f - s * 0.6;
        if (!up) R(X + s * 0.3, y - s * 0.5, s * 0.5, s * 0.5, L[1]);       // las patitas
        R(X, y - s * 1.7 - up, s * 1.2, s * 1.4, q % 2 ? L[1] : L[0]);
        R(X + s * 0.2, y - s * 1.7 - up, s * 0.7, s * 0.4, q % 2 ? L[2] : '#ffffff66');   // el lomo, con luz y pintas
      }
      const hx = x + 4 * s * f - s * 0.7;                                   // la cabecita redonda, con ojo y antenas
      R(hx, y - 2.1 * s, 1.4 * s, 1.6 * s, L[1]); R(hx + (f > 0 ? 0.8 : 0.1) * s, y - 1.7 * s, 0.5 * s, 0.5 * s, '#141018'); R(hx + (f > 0 ? 1 : 0) * s, y - 2.8 * s, 0.4 * s, 0.7 * s, L[1]);
    } else if (b.k === 'cricket') {                                       // grillo: oscuro, con antenas largas; cantando levanta las alas
      const sing = (b.sing ?? 0) > (grid.tickNow ?? 0), ext = b._ext ?? 0;
      show(cricketFrame(ext > 0.5 ? 2 : ext > 0.2 ? 1 : 0, sing && ext <= 0.2 ? 1 + Math.floor(timeMs / 60) % 2 : 0), x, y, b.face ?? 1, S * 0.8, clamp(-(b._vz ?? 0) * 1.6, -0.35, 0.35));
    } else {                                                             // saltamontes de costado
      // en el aire el cuerpo sigue la curva del salto (la cabeza arriba al subir, abajo al caer) y las patas van estiradas;
      // al caer las recoge de a poco (resorte) hasta tenerlas dobladas, listas para el próximo salto
      const ext = b._ext ?? 0;
      show(hopperFrame(b.young, ext > 0.5 ? 2 : ext > 0.2 ? 1 : 0), x, y, b.face ?? 1, S * (b.young ? 0.6 : 0.85), clamp(-(b._vz ?? 0) * 1.6, -0.4, 0.4));
    }
  }
}
