// Nidos de pasto (la jabalina, el pato, el cocodrilo): briznas de verdad, una por una, con el mismo grano que el pasto de alrededor.
// El suelo pone el lugar pisado (straw en diggings.js) y acá van las briznas: curvas cortas que siguen la vuelta y se tapan unas a
// otras, la ronda levantada con luz de un lado y sombra del otro, el hueco oscuro, y algunas sueltas que se pierden en el pasto.
// También la cueva del cangrejo, que necesita un grano más fino que el del suelo.
import { TILE } from './terrain-render.js?v=754';
import { hash } from '../core/rng.js';
import { digEntries, GX } from './ground.js?v=754';
import { washAt, washOver, inWater } from './water.js?v=754';

const TONES = ['#4a3c2a', '#665232', '#867040', '#a68e50', '#c4ac66', '#dcc884', '#efe2ac'], MUD = ['#4e3a2c', '#664c36', '#7e6044'], GREEN = ['#5f7d3a', '#7f9c48'];
function paint(p) {
  const RX = p.rx * 2, RY = p.ry * 2, w = Math.ceil(RX * 2 + 14), h = Math.ceil(RY * 2 + 14), cx = w / 2, cy = h / 2, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w; c.height = h;
  const r = (i, k) => hash(i, k, p.sd), dot = (X, Y, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), 1, 1); };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {                 // el fondo: hueco en sombra, o la panza del montículo
    const u = (X + 0.5 - cx) / RX, v = (Y + 0.5 - cy) / RY, q = Math.hypot(u, v);
    if (q < 0.8 + (hash(X >> 1, Y >> 1, p.sd) - 0.5) * 0.2 && hash(X, Y, p.sd + 8) > (p.thin ?? 0)) dot(X, Y, p.heap ? TONES[hash(X, Y, p.sd + 1) > 0.5 ? 1 : 2] : TONES[v < -0.12 ? 0 : hash(X, Y, p.sd + 1) > 0.6 ? 2 : 1]);
  }
  const n = Math.round((RX + RY) * (p.heap ? 11 : 9)), all = [];
  for (let i = 0; i < n; i++) {
    const a = r(i, 1) * 6.283, loose = i % 9 === 0, q = p.heap ? Math.sqrt(r(i, 2)) * 1.05 : loose ? 1 + r(i, 2) * 0.32 : 0.52 + r(i, 2) * 0.48;
    all.push([a, q, loose, i]);
  }
  all.sort((s, t) => (s[2] ? -9 : p.heap ? -s[1] * 3 : Math.sin(s[0]) * s[1]) - (t[2] ? -9 : p.heap ? -t[1] * 3 : Math.sin(t[0]) * t[1]));
  for (const [a, q, loose, i] of all) {
    if (r(i, 6) < (p.thin ?? 0)) continue;
    const len = loose ? 3 + r(i, 3) * 2 : 4 + r(i, 3) * 5, dir = r(i, 4) > 0.5 ? 1 : -1, drift = (r(i, 5) - 0.5) * (loose ? 0.9 : 0.35), fresh = r(i, 7) < 0.1, mud = p.heap && r(i, 7) > 0.84;
    let lx = null, ly = null;
    for (let k = 0; k < len; k++) {
      const b = a + dir * k / ((RX + RY) / 2 * q + 1), z = q + drift * k / len, up = p.heap ? (1 - z) * RY * 0.5 : z > 0.45 && z < 1.05 ? 1.6 : 0, X = Math.round(cx + Math.cos(b) * z * RX), Y = Math.round(cy + Math.sin(b) * z * RY - up);
      if (X === lx && Y === ly) continue; lx = X; ly = Y;
      const out = z > 0.76 ? 1 : -1, lit = (-Math.cos(b) * 0.7 - Math.sin(b) * 0.75) * (p.heap ? 1 : out);       // la luz viene de arriba a la izquierda
      const t = Math.max(0, Math.min(6, Math.round(3.1 + lit * 1.5 + (r(i, 9) - 0.5) * 2.6 + (k === 0 || k >= len - 1 ? -0.8 : 0))));
      dot(X, Y, mud ? MUD[Math.min(2, t >> 1)] : fresh ? GREEN[t > 3 ? 1 : 0] : TONES[t]);
    }
  }
  return c;
}
// El nido del gorila: ramas dobladas en ronda y encima hojas anchas, una por una, con la punta para adentro. Adentro queda un colchón más oscuro.
// dry: de 0 (recién cortadas) a 1 (marrones). n: cuánto lleva armado, de 1 a 6.
const LEAF = [['#1f3d22', '#2c5429', '#3c6d30', '#53883a', '#74a548', '#9cc45f'], ['#33271c', '#4d3a26', '#6a5231', '#8a6e3f', '#a88b52', '#c6aa6c']];
function paintLeafNest(p) {
  const RX = p.rx * 2, RY = p.ry * 2, w = Math.ceil(RX * 2 + 16), h = Math.ceil(RY * 2 + 16), cx = w / 2, cy = h / 2, c = document.createElement('canvas'), x = c.getContext('2d'), r = (i, k) => hash(i, k, p.sd), full = p.n / 6;
  c.width = w; c.height = h;
  const tone = (i, t) => LEAF[r(i, 20) < p.dry ? 1 : 0][Math.max(0, Math.min(5, Math.round(t)))], dot = (X, Y, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), 1, 1); };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {                 // el colchón, en sombra atrás
    const u = (X + 0.5 - cx) / RX, v = (Y + 0.5 - cy) / RY, q = Math.hypot(u, v), g = hash(X >> 1, Y >> 1, p.sd + 3);
    if (q < 0.86 * full + (g - 0.5) * 0.16 && hash(X, Y, p.sd + 8) > p.thin) dot(X, Y, tone((X >> 1) * 31 + (Y >> 1), (v < -0.2 ? 0.2 : 1) + g * 1.4));
  }
  for (let i = 0; i < Math.round(9 * full); i++) {                        // las ramas que dobló y pisó
    if (r(i, 41) < p.thin) continue;
    const a0 = r(i, 42) * 6.283, len = 0.7 + r(i, 43) * 0.9, z = 0.78 + r(i, 44) * 0.24;
    for (let k = 0; k <= 26; k++) { const a = a0 + len * k / 26; dot(cx + Math.cos(a) * z * RX, cy + Math.sin(a) * z * RY - 1, k % 5 === 0 ? '#8a6a44' : '#5a4430'); }
  }
  const n = Math.round((RX + RY) * 2.5 * full), all = [];
  for (let i = 0; i < n; i++) all.push([r(i, 1) * 6.283, i % 8 === 0 ? 1.12 + r(i, 2) * 0.2 : 0.6 + r(i, 2) * 0.42, i]);
  all.sort((s, t) => Math.sin(s[0]) * s[1] - Math.sin(t[0]) * t[1]);
  for (const [a, q, i] of all) {
    if (r(i, 6) < p.thin) continue;
    const X = cx + Math.cos(a) * q * RX, Y = cy + Math.sin(a) * q * RY, to = Math.atan2(-Math.sin(a) * 0.75, -Math.cos(a)) + (r(i, 4) - 0.5) * 2.4, len = 4 + r(i, 3) * 3.5 - p.dry * 1.2, wide = 1.5 + r(i, 5) * 0.8 - p.dry * 0.5;
    const out = q > 0.82 ? 1 : -1, lit = 2.6 + (-Math.cos(a) * 0.7 - Math.sin(a) * 0.75) * out * 1.3 + (r(i, 9) - 0.5) * 1.5;   // la luz viene de arriba a la izquierda
    for (let k = 0; k <= len * 2; k++) {
      const u = k / (len * 2), hw = wide * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)); if (hw <= 0) continue;
      for (let s = -hw; s <= hw; s += 0.5) dot(X + Math.cos(to) * u * len - Math.sin(to) * s, Y + Math.sin(to) * u * len * 0.8 + Math.cos(to) * s * 0.8 - 1.4 * Math.sin(Math.PI * u), tone(i, Math.abs(s) < 0.3 ? lit + 1.1 : s < 0 ? lit + 0.2 : lit - 0.9));   // la nervadura clara, un lado a la sombra
    }
  }
  return c;
}
// La cueva del cangrejo, a 24 puntos por casilla: el hoyo en la arena con la pared de atrás a la vista, el labio levantado, y a un
// costado lo que sacó, en bolitas. Salvo el hoyo, todo es luz y sombra transparente sobre la arena que haya ahí, seca o mojada:
// por eso no se nota dónde termina. plug: tapada, una lomita de arena fresca con sus grietas.
const LIGHT = [0, 0.16, 0.32, 0.5].map(a => `rgba(255,246,208,${a})`), DARK = [0, 0.13, 0.27, 0.42].map(a => `rgba(84,56,34,${a})`);
const crabK = p => p.kid ? 0.44 : 0.64;                                   // la boca, apenas más ancha que el caparazón de quien vive ahí; la de una cría, más chica
function paintCrabHole(p) {
  const { sd, plug, side: dry, worn = 0, fall } = p, K = crabK(p);
  const w = 38, h = 26, cx = 19, cy = 13, c = document.createElement('canvas'), x = c.getContext('2d'), r = (a, b) => hash(a, b, sd), side = dry || (r(1, 1) > 0.5 ? 1 : -1);                 // la arena que saca la tira para el lado seco
  c.width = w; c.height = h;
  const dot = (X, Y, col) => { x.clearRect(X, Y, 1, 1); x.fillStyle = col; x.fillRect(X, Y, 1, 1); }, glow = (X, Y, t) => { const k = Math.min(3, Math.round(Math.abs(t))); if (k) dot(X, Y, (t > 0 ? LIGHT : DARK)[k]); };
  const HX = (4.7 + r(2, 1) * 0.6) * K * (1 + worn * 0.14), HY = (3.4 + r(3, 1) * 0.4) * K * (1 + worn * 0.1), ragged = 1 + worn * 1.3;   // worn: las paredes aflojadas por el agua, el borde se desmorona
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const u = X + 0.5 - cx, v = Y + 0.5 - cy, a = Math.atan2(v / HY, u / HX), wob = (Math.sin(a * 3 + r(4, 1) * 6) * 0.05 + Math.sin(a * 5 + r(5, 1) * 6) * 0.03) * ragged, q = Math.hypot(u / HX, v / HY) + wob, g = r(X + 20, Y + 20) - 0.5;
    if (fall != null) { if (q < 1.5 && g + 0.5 > fall * 0.8) glow(X, Y, q < 1.05 ? (v / HY + u / HX * 0.5) * 1.6 - 1.7 + g * 1.4 : v > 0 ? 1.6 + g : -0.8 + g); continue; }   // se vino abajo: una hoyita de arena mojada, sin boca
    if (plug) { if (q < 1.25) glow(X, Y, (-u / HX * 0.8 - v / HY * 1.3) * 1.5 + g * 1.4 - (Math.abs(q - 0.55) < 0.1 && g > -0.1 ? 1.6 : 0)); else if (q < 1.55 && v > 0) glow(X, Y, -1.4); continue; }
    if (q < 1) { const deep = v / HY + u / HX * 0.25 - (worn && r(X + 40, Y + 40) < worn * 0.16 ? 0.5 : 0); dot(X, Y, deep < -0.62 ? '#a07c4c' : deep < -0.3 ? '#74553a' : deep < 0.05 ? '#4c3626' : '#33241c'); continue; }   // la pared de atrás recibe luz; adelante, lo hondo
    if (q < 1.62) { const e = (q - 1) / 0.62; glow(X, Y, v > -HY * 0.4 ? (e < 0.45 ? 2.6 : -0.6 - e * 1.2 * (v > 0 ? 1 : 0.4)) + g : (e < 0.4 ? -1 : 1.3) + g); continue; }   // el labio: el canto de adelante brilla y tira sombra
    const f = ((u - side * 8.5 * K) / (8 * K)) ** 2 + ((v - 2.6 * K) / (4.6 * K)) ** 2 + g * 0.35;                                            // el abanico de arena revuelta
    if (f < 1) glow(X, Y, 0.9 + g * 2.6 - (v > 4.5 * K ? 1 : 0));
  }
  for (let i = 0; i < (fall != null ? 5 : plug ? 3 : 9); i++) {                               // las bolitas: luz arriba a la izquierda, sombra al pie
    const a = (r(i, 11) - 0.35) * 1.9, d = (7.5 + r(i, 12) * 9) * (0.3 + 0.7 * K), X = Math.round(cx + side * Math.cos(a) * d), Y = Math.round(cy + 1 + Math.sin(a) * d * 0.5);
    if (X < 1 || Y < 1 || X > w - 3 || Y > h - 3) continue;
    dot(X, Y, LIGHT[3]); dot(X + 1, Y, LIGHT[2]); dot(X, Y + 1, DARK[2]); dot(X + 1, Y + 1, DARK[3]);
  }
  return c;
}
// La cueva del escorpión, con el mismo grano: una medialuna acostada (él entra chato, con las pinzas adelante), el techo de arena
// apenas levantado y, delante de la puerta, el abanico de lo que sacó. st: cuánto lleva cavado (3: terminada); kid: la de uno joven.
function paintScorpionHole({ sd, st, kid }) {
  const w = 34, h = 22, cx = 17, cy = 9, c = document.createElement('canvas'), x = c.getContext('2d'), r = (a, b) => hash(a, b, sd), k = (kid ? 0.42 : 0.6) * (0.4 + 0.2 * st), lean = (r(1, 1) - 0.5) * 0.35;
  c.width = w; c.height = h;
  const dot = (X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); }, glow = (X, Y, t) => { const n = Math.min(3, Math.round(Math.abs(t))); if (n) dot(X, Y, (t > 0 ? LIGHT : DARK)[n]); };
  const HX = 5.6 * k, HY = 3.6 * k;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const u = X + 0.5 - cx, v = Y + 0.5 - cy - u * lean * 0.3, g = r(X + 20, Y + 20) - 0.5, q = Math.hypot(u / HX, v / HY) + g * 0.08, bite = Math.hypot(u / (HX * 0.95), (v - HY * 1.25) / (HY * 1.05));   // bite: lo que le falta abajo para ser medialuna
    if (q < 1 && bite > 1) { dot(X, Y, v / HY < -0.62 ? '#7c5c3c' : v / HY < -0.25 ? '#4c3626' : '#33241c'); continue; }
    if (v < 0 && q < 1.5) { glow(X, Y, (q < 1.22 ? -1.2 : 1.7) + g); continue; }                                     // el techo: sombra pegada a la boca y el lomo con luz
    if (v < 0) continue;
    const f = (u / (8.5 * k + v * 0.35)) ** 2 + ((v - 1) / (9 * k)) ** 2 + g * 0.5;                                     // el abanico
    if (f < 1) glow(X, Y, v < HY * 0.7 ? 1.8 + g : 1.1 - v * 0.09 + g * 3 - (f > 0.78 ? 1.4 : 0));
  }
  return c;
}
// La arena que tiró el cangrejo no flota: lo que caería sobre el mar no se dibuja.
function ashore(c, p) {
  const x = c.getContext('2d'), X0 = p.cx - c.width / 6, Y0 = p.foot - c.height / 6;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (inWater(Math.floor(X0 + i / 3), Math.floor(Y0 + j / 3))) x.clearRect(i, j, 1, 1);
  return c;
}
// La ola le entra a la cueva: el agua la cubre, el hoyo se llena hasta el borde, y cuando la ola se retira baja de a poco,
// girando y soltando burbujas, mientras la arena de alrededor queda oscura hasta que se seca. En un lienzo propio por cueva
// que solo se repinta mientras hay agua o arena mojada.
const FLOOD = new Map();                                                 // por cueva: agua en el hoyo y arena mojada (0 … 1)
export const flooded = (home, W) => (FLOOD.get(`cra${home}`)?.fill ?? 0) > 0.12 || (washAt(home % W * GX + 4, ((home / W) | 0) * GX + 4.5) ?? -9) > -2.5;   // hay agua adentro o la ola ya está encima: el cangrejo se mete (critters.js)
const POOL = ['#3d8a94', '#58aab0', '#86ccca'], CW = 38, CH = 26;
function floodHole(w, key, now) {
  const { p } = w, over = washAt(p.cx, p.foot - 0.5), K = crabK(p), soak = p.o?.flood ?? 0, sunk = soak > 0.3 ? soak : 0;   // sunk: el agua que tiene adentro de verdad (world/crab-hole.js)
  let s = FLOOD.get(key);
  if (!s) { if (!(over > 0) && !sunk) return w.pic; FLOOD.set(key, s = { fill: 0, wet: 0, t: now, cv: document.createElement('canvas') }); s.cv.width = CW; s.cv.height = CH; }
  const dt = Math.min(0.2, Math.max(0, (now - s.t) / 1000)); s.t = now;
  if (over > 0) { s.fill = Math.min(1, s.fill + dt * 3.2); s.wet = 1; } else { s.fill = Math.max(0, s.fill - dt / 2.6); s.wet = Math.max(0, s.wet - dt / 11); }
  if (sunk) { s.fill = Math.max(s.fill, sunk); s.wet = 1; }
  if (!s.wet) { FLOOD.delete(key); return w.pic; }
  const near = over != null && over > -4, step = Math.floor(now / 90), sig = `${Math.round(s.fill * 14)}|${Math.round(s.wet * 12)}|${near || s.fill > 0 ? step : 0}|${p.plug}`;
  if (sig === s.sig && s.pic === w.pic) return s.cv;
  s.sig = sig; s.pic = w.pic;
  const x = s.cv.getContext('2d'), dot = (X, Y, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), 1, 1); };
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, CW, CH);
  for (let Y = 0; Y < CH; Y++) for (let X = 0; X < CW; X++) {               // la arena mojada
    const q = Math.hypot((X + 0.5 - 19) / (15 * (0.25 + 0.75 * K)), (Y + 0.5 - 13.5) / (9.5 * (0.25 + 0.75 * K))) + (hash(X >> 1, Y >> 1, p.sd + 40) - 0.5) * 0.3;
    if (q < 0.55 + s.wet * 0.4) dot(X, Y, `rgba(96,66,38,${(0.3 * Math.min(1, s.wet * 1.6) * (q < 0.6 ? 1 : 0.6)).toFixed(2)})`);
  }
  x.drawImage(w.pic, 0, 0);
  if (!p.plug && s.fill > 0) {                                            // el agua adentro del hoyo: al bajar se achica y se hunde
    const HX = 4.9 * K * (1 + (p.worn ?? 0) * 0.14) * (0.5 + 0.5 * s.fill), HY = 3.5 * K * (0.42 + 0.58 * s.fill), cy = 13 + (1 - s.fill) * 1.1 * K;
    for (let Y = 8; Y < 19; Y++) for (let X = 12; X < 27; X++) {
      const u = (X + 0.5 - 19) / HX, v = (Y + 0.5 - cy) / HY, q = Math.hypot(u, v); if (q >= 1) continue;
      const swirl = Math.sin(Math.atan2(v, u) * 2 + q * 5 - now / 260);
      dot(X, Y, q > 0.8 && v < 0 ? '#2c6670' : swirl > 0.72 && q > 0.3 ? POOL[2] : v > 0.35 ? POOL[1] : POOL[0]);
    }
    dot(19 - HX * 0.45, cy - HY * 0.25, '#e8fbf6'); dot(20 - HX * 0.45, cy - HY * 0.25, '#bfe8e4');   // el brillo
  }
  if (s.fill > 0.04 && !(over > 0)) for (let k = 0; k < 2; k++) {   // el aire que sale: burbujas que se inflan y revientan
    const f = (now / 620 + k * 0.29) % 1, n = Math.floor(now / 620 + k * 0.29), X = 19 + (hash(n, k, p.sd) - 0.5) * 6.5 * K, Y = 13.4 + (hash(k, n, p.sd) - 0.5) * 3.4 * K;
    if (f < 0.3) dot(X, Y, '#cdeeea'); else if (f < 0.75) { dot(X, Y, '#f6fffc'); dot(X + 1, Y, '#cdeeea'); dot(X, Y + 1, '#a5d6d4'); dot(X + 1, Y + 1, '#7fbcc0'); } else { dot(X - 1, Y, '#e8fbf6'); dot(X + 2, Y - 1, '#e8fbf6'); dot(X + 1, Y + 2, '#cdeeea'); }
  }
  if (near) {                                                             // y encima de todo, la ola que pasa
    x.globalCompositeOperation = 'source-atop'; washOver(x, p.cx - CW / 6, p.foot - CH / 6, CW / 3, CH / 3, 3); x.globalCompositeOperation = 'source-over';
  }
  return s.cv;
}
export function drawNests(ctx, cam, vw, vh, now = 0) {
  const s = TILE * cam.z / GX;
  for (const [key, w] of digEntries()) {
    if (!w.p.nest && !w.p.crab && !w.p.sting) continue;
    const { p } = w, x = cam.x + p.cx * s, y = cam.y + p.foot * s;
    if (x < -40 * s || y < -40 * s || x > vw + 40 * s || y > vh + 40 * s) continue;
    w.pic ??= p.crab ? ashore(paintCrabHole(p), p) : p.sting ? paintScorpionHole(p) : p.leaf ? paintLeafNest(p) : paint(p);
    const c = p.crab && p.fall == null && cam.z >= 2 ? floodHole(w, key, now) : w.pic, k = s / (p.crab || p.sting ? 3 : 2);
    ctx.drawImage(c, x - c.width / 2 * k, y - c.height / 2 * k, c.width * k, c.height * k);
  }
}
