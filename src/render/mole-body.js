// El topo de nariz estrellada, armado por partes como los demás (critter-rig.js), y la tierra que mueve:
// · el cuerpo es un cilindro de pelo casi negro, sin cuello; las manos son dos palas rosadas con garras, vueltas para afuera, y la cola es gruesa y con anillos;
// · la estrella son once dedos rosados de cada lado del hocico, vistos de costado: cada uno tiembla por su cuenta y todos se abren al tantear;
// · asomado se lo ve de la panza para arriba, con las manos en el borde; comiendo, se lleva la isoca a la nariz;
// · bajo tierra no se lo dibuja: se ve el lomo de tierra que levanta al cavar (tunnelled) y los montoncitos que va dejando (drawHills).
import { voval } from './flesh.js?v=767';
import { bake, clamp, frac, line, px, R, stepOn } from './rig-kit.js?v=767';
import { TILE } from './terrain-render.js?v=767';
import { hash } from '../core/rng.js';
import { moleHills } from '../world/star-mole.js';

const FUR = { base: '#453835', back: '#5c4c46', belly: '#352a2a', backAt: -0.5, bellyAt: 0.5 }, KID = { base: '#5e504b', back: '#77665e', belly: '#483c3a', backAt: -0.5, bellyAt: 0.5 };
const PINK = '#e59a94', PINKD = '#b8686c', PINKL = '#f8c0b8', CLAW = '#f3e4d2', TAIL = '#6e5850', TAILD = '#4c3c38', RIM = '#1c1416';

function star(x, y, a, t, feel, q) {                                      // la estrella, mirando para el lado a
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const f = i * ca + j * sa, v = j * ca - i * sa; if ((f / 1.5) ** 2 + (v / 2.7) ** 2 < 1) px(Math.round(x + ca * 0.8 + i), Math.round(y + sa * 0.8 + j), PINK); }   // la carne de donde salen los dedos
  for (let k = 0; k < 11; k++) {
    const u = (k / 11) * 6.283 + 0.3, len = (2.9 + feel * 1.3) * (0.86 + 0.14 * Math.sin(t * (feel > 0.5 ? 19 : 6) + k * 2.4 + q * 9)), f = Math.cos(u) * 0.55 * len, s = Math.sin(u) * len;
    const X = x + ca * (f + 0.8) - sa * s, Y = y + sa * (f + 0.8) + ca * s; line(x + ca * 0.4, y + sa * 0.4, X, Y, k % 4 === 0 ? PINKD : PINK, 1); px(Math.round(X), Math.round(Y), PINKL);
  }
  px(Math.round(x + ca), Math.round(y + sa), '#7a3444');
}
function paw(x, y, up, near) {                                            // una pala: palma y cuatro garras
  const c = near ? PINK : PINKD; R(Math.round(x) - 1, Math.round(y) - 2, 4, 3, c); R(Math.round(x), Math.round(y) - 2, 2, 1, near ? PINKL : PINK);
  for (let k = 0; k < 3; k++) px(Math.round(x) + 3, Math.round(y) - 2 + k + (up ? -1 : 0), CLAW); px(Math.round(x) + 2, Math.round(y) + (up ? -3 : 1), CLAW);
}
export function moleBody(c, s, t, o) {
  const W = 62, H = 40, ox = 30, oy = 34, up = c.s === 'up' || c.s === 'eat' || c.s === 'dig', swim = !!c.stroke, C = c.young ? KID : FUR, feel = up || c.s === 'walk' || swim ? 1 : 0;
  const ph = stepOn(s, swim ? 9 : 8), row = swim ? t * 2.2 + s.q : ph, beat = Math.floor(t * 12), r1 = v => Math.round(v * 2) / 2;
  const look = r1(Math.sin(t * 1.1 + s.q * 7) * 2.2), bob = r1(up && s.flinch ? -7 * Math.max(0, 1 - s.flinch.u / 8) : up ? Math.sin(t * 2.3 + s.ph) * 0.8 : swim ? 0 : Math.abs(Math.sin(row * 6.283)) * 0.6), wag = r1(Math.sin(t * (swim ? 9 : 2) + s.q * 5) * (swim ? 3 : 1));
  const left = up && c.s === 'eat' ? clamp((c.t ?? 0) / 45, 0.2, 1) : 0, key = [C === KID ? 1 : 0, c.s === 'eat' ? 2 : up ? 1 : 0, swim ? 1 : 0, beat % 97, look, bob, wag, Math.round(frac(row) * 8), r1(left * 4), c.ate].join('|');
  const img = bake(s, key, W, H, () => {
    if (up) {                                                             // asomado por el montoncito
      const nx = ox + 6 + look, ny = oy - 13 - bob;
      paw(ox - 4, oy - 5, true, false);
      voval(ox, oy - 5 - bob * 0.5, 6, 7.4, C); voval(ox + 2.6 + look * 0.6, oy - 11 - bob, 5, 4.4, C, { seam: true });
      line(nx - 1.4, ny + 0.6, nx + 2.4, ny - 0.6, '#8a5c5a', 3); px(Math.round(ox + 3 + look), Math.round(oy - 13 - bob), '#0c0808');
      if (left) {                                                         // la isoca, entre las manos y la nariz
        const n = Math.max(2, Math.round(left * 8)), torito = c.ate === 'torito', worm = c.ate === 'worm'; for (let k = 0; k < n; k++) { const a = -0.9 + k * 0.42; px(Math.round(nx + 4.6 + Math.cos(a) * 3.6), Math.round(ny + 4.4 + Math.sin(a) * 3.2), torito ? '#4a3228' : worm ? (k % 2 ? '#d08478' : '#a85e54') : k === 0 ? '#9a5a2c' : k % 2 ? '#f4ead0' : '#ddcfa8'); px(Math.round(nx + 4.6 + Math.cos(a) * 2), Math.round(ny + 4 + Math.sin(a) * 1.6), torito ? '#6a4a38' : worm ? '#e8a698' : '#e8dcbc'); }
      }
      star(nx + 3.4, ny - 0.8, -0.3 + look * 0.08, t, 1, s.q);
      const k = left ? Math.sin(t * 13) : 0; paw(ox + 6 + (left ? look * 0.6 + 1 : 0), oy - 5 - (left ? 3 + k : 0), true, true);
      for (let i = -11; i <= 11; i++) {                                   // la tierra de adelante, en terrones, que le tapa la cintura
        const e = 1 - (i / 11.5) ** 2, h = e * 5 + (hash(i >> 1, 3, 5) - 0.4) * 2.6, low = Math.round(e * 2.2); if (h < 0.8) continue;
        for (let j = -low; j < h; j++) { const n = hash((i + 40 + (j & 2)) >> 1, (j + 9) >> 1, 9), v = (j / h) * 2.4 - i * 0.07 + n * 2 - 0.7; px(ox + i, oy - 1 - j, v > 2.1 ? '#a88460' : v > 1.3 ? '#8a6846' : v > 0.4 ? '#6a4d34' : '#4a3424'); }
      }
      return;
    }
    let tx = ox - 10, ty = oy - 5;                                        // la cola, gruesa y con anillos
    for (let k = 0; k < 6; k++) { const x = tx - 2.2, y = ty + (swim ? 0 : 0.55) + wag * k * 0.1; line(tx, ty, x, y, k % 2 ? TAILD : TAIL, k < 4 ? 2 : 1); tx = x; ty = y; }
    const leg = (x, off, near, big) => {
      const u = frac(row + off), st = u < 0.55 ? 1 - u / 0.55 * 2 : (u - 0.55) / 0.45 * 2 - 1, lift = u < 0.55 ? 0 : Math.sin((u - 0.55) / 0.45 * Math.PI) * 2, X = ox + x + st * (big ? 2.6 : 2), Y = oy - (near ? 0 : 1) - lift + (swim ? 1 : 0);
      if (big) paw(X, Y, false, near); else { R(Math.round(X) - 1, Math.round(Y) - 1, 4, 1, near ? PINK : PINKD); px(Math.round(X) + 3, Math.round(Y) - 1, CLAW); }
    };
    leg(-6, 0.5, false, false); leg(7, 0, false, true);
    const hi = swim ? 2.6 : 0;                                            // nadando lleva la cabeza y la estrella afuera del agua
    voval(ox - 1.5, oy - 6 - bob, 10.6, 5.6, C); voval(ox + 7.6, oy - 5.6 - bob - hi, 6.4, 4.4, C, { seam: true });
    for (let k = 0; k < 7; k++) px(ox - 9 + k * 2 + (k % 2), Math.round(oy - 9 - bob + hash(k, 1, 4) * 3), hash(k, 2, 4) > 0.5 ? C.back : C.belly);   // el pelo, aterciopelado
    const nx = ox + 14.6, ny = oy - 4.8 - bob - hi * 1.4 + look * 0.35 * (swim ? 0.4 : 1); line(ox + 12, oy - 5 - bob - hi, nx + 0.6, ny, '#8a5c5a', 3); px(ox + 10, Math.round(oy - 7 - bob - hi), '#0c0808');
    leg(-7, 0, true, false); leg(5, 0.5, true, true);
    star(nx + 1.2, ny, 0.12 + look * 0.06, t, feel, s.q);
  }, RIM);
  return { img, ax: ox, ay: oy };
}

// ---- la tierra removida ----
// Un montoncito: terrones sueltos, con la luz de arriba a la izquierda. old: de 0 (recién sacado, húmedo y oscuro) a 1 (seco, chato y con pasto encima).
const PILES = new Map();
function pile(v, old) {
  const key = v * 8 + old; let c = PILES.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = 34; c.height = 22; const x = c.getContext('2d'), k = old / 5, H = 7.5 * (1 - k * 0.45), T = ['#3c2a1e', '#523a28', '#6a4d34', '#84633f', '#9e7b50', '#b8966a'];
  const dot = (X, Y, i) => { x.fillStyle = T[clamp(Math.round(i), 0, 5)]; x.fillRect(Math.round(X), Math.round(Y), 1, 1); };
  x.fillStyle = 'rgba(30,24,30,0.22)'; for (let i = -12; i <= 13; i++) x.fillRect(17 + i, 17 + Math.round(1.6 - Math.abs(i) * 0.12), 1, 2);
  for (let j = 0; j < 20; j++) for (let i = 0; i < 34; i++) {
    const u = (i + 0.5 - 17) / 11.5, base = 17.5 - Math.sqrt(Math.max(0, 1 - u * u)) * -1.8, top = 17 - H * Math.max(0, 1 - u * u) ** 0.8 + (hash(i >> 1, v, 3) - 0.5) * 1.6; if (Math.abs(u) > 1 || j < top || j > base) continue;
    const a = (j - top) / (base - top + 0.01), clod = hash((i + (j >> 1)) >> 1, j >> 1, v + 7) - 0.5; dot(i, j, 3.1 + k * 0.9 - u * 1.3 - a * 1.7 + clod * 2.2);
  }
  for (let n = 0; n < 9; n++) { const a = hash(n, v, 11) * 6.283, X = 17 + Math.cos(a) * (11 + hash(n, v, 12) * 4), Y = 17.5 + Math.sin(a) * 3.4; dot(X, Y, 3.6 + k); dot(X, Y + 1, 1.4); }   // terrones que rodaron
  if (old > 2) for (let n = 0; n < (old - 2) * 3; n++) { const X = 9 + hash(n, v, 15) * 16, Y = 11 + hash(n, v, 16) * 6; x.fillStyle = hash(n, v, 17) > 0.5 ? '#6f9440' : '#557a34'; x.fillRect(Math.round(X), Math.round(Y), 1, 3); }
  PILES.set(key, c); return c;
}
const HILL = 0.58;                                                        // el montoncito, un poco más angosto que el topo
export function drawHills(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, p = t / 32, now = grid.tickNow ?? 0;
  for (const [X, Y, at] of [...moleHills(grid), ...[...(grid.critterState?.chamNests ?? []), ...(grid.critterState?.lizNests ?? [])].map(q => [q.x, q.y, q.at])]) {   // y la tierra con que tapó sus huevos la camaleona, o la lagartija
    const x = cam.x + X * t, y = cam.y + Y * t; if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const c = pile(Math.floor(hash(X * 10, Y * 10, 3) * 5), clamp(Math.floor((now - at) / 2200), 0, 5)); ctx.drawImage(c, Math.round(x - 17 * p * HILL), Math.round(y - 16 * p * HILL), Math.round(c.width * p * HILL), Math.round(c.height * p * HILL));
  }
}
// Nadando: el agua le llega a la mitad del cuerpo. Antes del cuerpo va la mancha oscura de lo hundido; después, la espuma del borde,
// la ola que empuja con la nariz y la estela en V, que se abre y se apaga hacia atrás. (x, y): la línea del agua.
export const SOAK = 5;                                                     // cuántos puntos del cuerpo quedan abajo
export function moleWater(ctx, x, y, S, face, timeMs, front) {
  const u = Math.max(1, Math.round(S)), beat = Math.floor(timeMs / 170), dot = (f, v, n, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x + face * f * S - (face < 0 ? n * u : 0)), Math.round(y + v * S), n * u, u); };
  if (!front) { for (let j = 0; j < 6; j++) dot(-13 + j * 1.3, 0.5 + j, Math.round(26 - j * 3), '#12304e', 0.3 - j * 0.035); ctx.globalAlpha = 1; return; }
  for (let k = 0; k < 9; k++) if ((k + beat) % 4) dot(-11 + k * 2.7, Math.sin(k * 0.9 + beat * 0.8) * 0.6, 2, '#d8f0f6', 0.75);   // donde el pelo corta el agua
  for (let k = 0; k < 4; k++) dot(15.5 + k * 0.9 - (beat % 2), -1.4 + k * 1.1, 2, '#e8f8fc', 0.6 - k * 0.09);
  for (const d of [-1, 1]) for (let k = 0; k < 8; k++) if ((k + beat) % 3) dot(-12 - k * 2.4, d * (1.4 + k * 0.85) + 0.5, 2, '#cfeaf4', 0.55 * (1 - k / 8.5));
  ctx.globalAlpha = 1;
}
// Cavando cerca de la superficie: el pasto se levanta en un lomo que avanza con el topo y atrás se va asentando.
export function tunnelled(ctx, c, cam, t, S, timeMs, vw, vh) {
  const T = (c._ridge ??= []), last = T[T.length - 1]; if (c.s === 'nest' || c.s === 'pup') { T.length = 0; return; }
  if (!last || Math.hypot(last[0] - c.x, last[1] - c.y) > 0.13) { if (last && Math.hypot(last[0] - c.x, last[1] - c.y) > 2) T.length = 0; T.push([c.x, c.y, timeMs]); if (T.length > 26) T.shift(); }
  const u = Math.max(1, Math.round(t / 32)), n = T.length; if (cam.x + c.x * t < -t * 3 || cam.y + c.y * t < -t * 3 || cam.x + c.x * t > vw + t * 3 || cam.y + c.y * t > vh + t * 3) return;
  const bit = (x, y, w, h, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.max(u, Math.round(w)), Math.max(u, Math.round(h))); };
  T.forEach(([X, Y, at], k) => {                                          // cada tramo: sombra, tierra abierta y el canto con luz; adelante, donde está empujando, más alto
    const h = clamp(1.15 - (timeMs - at) / 11000, 0, 1) * (0.5 + 0.5 * (k + 1) / n), z = 1 + (k > n - 4 ? 0.35 : 0); if (h <= 0.08) return;
    const g = q => hash(Math.floor(X * 8), Math.floor(Y * 8), q) - 0.5, x = cam.x + X * t + g(1) * 2 * u, y = cam.y + Y * t + g(2) * u, w = (4.4 + g(3) * 1.6) * z * (0.6 + 0.4 * h), H = (3 + g(4)) * z * h;
    bit(x - w, y, w * 2, u * 1, '#2a2018', 0.35 * h); bit(x - w * u, y - H * u * 0.5, w * 2 * u, H * u * 0.5 + u, '#54402c', 0.8 * h); bit(x - w * 0.8 * u, y - H * u, w * 1.5 * u, H * u * 0.6, '#75573a', 0.85 * h); bit(x - w * 0.6 * u, y - H * u, w * 0.8 * u, u, '#a5835a', 0.9 * h);
    if (g(7) > 0) bit(x + g(8) * 14 * u, y + (1 + g(9)) * u, u, u, '#5f452f', h);
  });
  ctx.globalAlpha = 1;
}
