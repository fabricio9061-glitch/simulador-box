// El mar abierto en pantalla: el plancton, el krill y las ballenas.
// · Plancton: el mar se tiñe de verde donde hay mucho (las manchas del florecimiento), suave y sin bordes; de cerca, además,
//   motitas que brillan. Se ve lo que hay: si el krill se lo come, el agua vuelve a ser azul.
// · Krill: cada individuo es un puntito rosado y cada enjambre, una mancha; arriba (de noche) se ve vivo, abajo (de día) apagado por el agua.
// · Ballena: un cuerpo físico, como los demás animales: una columna de vértebras que ondula de arriba abajo (las ballenas
//   nadan subiendo y bajando la cola, no de costado como los peces), la onda avanza según lo que nadó de verdad, y la cola
//   con las aletas sube y baja con ella. Negra con manchas claras en la panza, la cabeza grande con la boca arqueada y las
//   callosidades blancas, la aleta del pecho ancha como una paleta. Sin aleta en el lomo. Bajo el agua se ve azulada y más
//   borrosa cuanto más hondo está; en la superficie asoma el lomo con el agua que le corre por los costados, y al respirar
//   sopla el chorro en V. Comiendo, abre la boca y se ven las barbas. Salta fuera del agua entera. Borde: su propio tono
//   oscuro (sin negro de dibujo).
//   Nadando se la ve desde arriba (from-above.js), como a los peces y al tiburón; este dibujo de costado es el del salto, la
//   asomada, la varada y el ícono. Para volver a verla siempre de costado: ABOVE en false (y sacar el caso de la ballena de bodyDist, en world/critters.js, que es dónde se la toca).
import { toxLook } from '../world/tox.js';
import { illLook } from '../world/mad.js';
import { owns } from './pointed.js?v=663';
import { TILE } from './terrain-render.js?v=663';
import { planktonAt, seaOf, CELL } from '../world/plankton.js';
import { hash } from '../core/rng.js';
import { tuft } from './flesh.js?v=663';
import { whaleAbove } from './from-above.js?v=663';
import { markOf, marked } from './marks.js?v=663';

const ABOVE = true;

const PICK = [242, 201, 76];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const COL = { back: hex('#46545f'), base: hex('#394651'), side: hex('#2c3742'), belly: hex('#7d8b95'), white: hex('#dedacb'), hi: hex('#61727e'), glow: hex('#85959e'), deep: hex('#222b34'), cal: hex('#d6d0bc'), calD: hex('#a8a290'), lip: hex('#151a20'), baleen: hex('#a08c6a'), baleenD: hex('#6e5e46'), eye: hex('#0c0f12'), rim: hex('#141a20'), mouth: hex('#5a2e34') };
const WATER = [32, 92, 128];

// ---- el cuerpo ----
const N = 18, L = 112, PADX = 10, PADY = 16, FW = L + PADX * 2 + 6, FH = 58;
// grosor (radio) a lo largo del cuerpo: u = 0 la cabeza (adelante), 1 la cola
const R = u => u < 0.05 ? 10.4 + u * 32 : u < 0.32 ? 12 + Math.sin((u - 0.05) / 0.27 * Math.PI / 2) * 1.5 : u < 0.62 ? 13.5 - (u - 0.32) * 6 : u < 0.92 ? Math.max(1.6, 11.7 * (1 - (u - 0.62) / 0.3) ** 1.25) : 1.6;
const memo = new WeakMap();
function canvasFor(c) {
  let m = memo.get(c);
  if (!m) { const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; m = { cv, img: new ImageData(FW, FH), key: '', t: -1, sw: Math.random() * 10, dist: 0, lx: null, ly: null, open: 0 }; m.pix = new Uint32Array(m.img.data.buffer); memo.set(c, m); }
  return m;
}
const pack = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k | 0, a[1] + (b[1] - a[1]) * k | 0, a[2] + (b[2] - a[2]) * k | 0]; }

// Pinta la ballena en su lienzo: wave = onda del cuerpo (fase), amp = cuánto ondula, open = boca abierta (0..1),
// up = inclinación del cuerpo (saltando), tint = cuánto la tapa el agua (0..1), pick = el borde amarillo.
function paint(m, wave, amp, open, tint, pick, roll) {
  const buf = new Uint8Array(FW * FH), shade = new Uint8Array(FW * FH);  // buf: qué parte (0 nada); shade: tono
  const P = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), w = Math.sin(wave - u * 4.2) * amp * u ** 1.8;
    P.push([PADX + L - u * L, FH / 2 + w]);
  }
  const set = (x, y, part, tone) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= FW || y >= FH) return; const k = y * FW + x; if (part >= buf[k]) { buf[k] = part; shade[k] = tone; } };
  // flukes (la cola): de costado se ven las dos puntas abiertas, siguiendo el ángulo de la cola
  const [tx, ty] = P[N - 1], [qx, qy] = P[N - 3], a = Math.atan2(ty - qy, tx - qx);
  for (const s of [-1, 1]) for (let k = 0; k <= 16; k++) {
    const f = k / 16, len = 15 * f, spread = 0.95 * s, ang = a + spread * (0.55 + f * 0.45);
    const x = tx + Math.cos(ang) * len, y = ty + Math.sin(ang) * len * 0.75, th = Math.max(0.7, 4.4 * (1 - f) + 0.7);
    for (let j = -th; j <= th; j += 0.5) set(x + Math.cos(a) * j * 0.4, y + j * 0.5, 1, j < -th * 0.4 ? 11 : s > 0 ? 2 : j > th * 0.5 ? 2 : 1);
  }
  const skin = (u, v) => {                                                 // el tono de la piel: manchones que siguen el cuerpo, así el corte entre tonos no es una raya
    const n = tuft(u * 15, v * 2.2 + 5), w = v + n * 0.13;
    const tone = w < -0.86 ? (n > 0.1 ? 12 : 11) : w < -0.6 ? 11 : w < -0.28 ? 0 : w < 0.1 ? 1 : w < 0.42 ? 2 : w < 0.56 ? 13 : 3;   // el brillo del lomo, el lomo, el costado, la sombra, la panza
    return tone === 3 && tuft(u * 9 + (m.seed ?? 0) % 50, v * 3) > 0.12 ? 4 : tone;   // manchas claras de la panza
  };
  for (let dx = 0; dx <= 8; dx += 0.5) { const r = 10.5 * Math.sqrt(1 - (dx / 8.2) ** 2); for (let dy = -r; dy <= r; dy += 0.5) set(P[0][0] + dx, P[0][1] + dy, 2, skin(-dx / L, dy / 10.5)); }   // la punta redonda del hocico
  // el cuerpo, rodaja por rodaja
  for (let i = 0; i < N - 1; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1];
    for (let k = 0; k < 7; k++) {
      const f = k / 7, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, u = (i + f) / (N - 1), r = R(u);
      for (let dy = -r; dy <= r; dy += 0.5) {
        const v = dy / r;                                                // -1 lomo, 1 panza
        const tone = skin(u, v);
        set(x, y + dy, 2, tone);
        set(x + 0.5, y + dy, 2, tone);
      }
    }
  }
  // la cabeza: la boca arqueada (la línea del labio sube y baja), las barbas cuando come, las callosidades
  const [hx, hy] = P[0], [h2x, h2y] = P[3];
  const lipY = x => { const f = (hx - x) / (hx - h2x + 8); return hy + 1 - Math.sin(Math.min(1, f) * Math.PI) * 5 + f * 3; };
  for (let x = Math.round(h2x - 6); x <= hx + 6; x++) {
    const ly = lipY(x), top = hy - R((hx - x) / L) ;
    if (x > hx + 4) continue;
    if (open > 0.05) {                                                    // boca abierta: la mandíbula baja y se ven las barbas colgando
      const drop = open * 5 * Math.min(1, (hx + 4 - x) / 10);
      for (let y = ly; y < ly + drop; y += 1) set(x, y, 3, (x + (y | 0)) % 3 === 0 ? 7 : 6);
    }
    set(x, ly, 3, 5); set(x, ly + 0.6, 3, 5);
    void top;
  }
  // callosidades: bultitos claros arriba de la cabeza, en la punta y en la mandíbula (cada ballena, las suyas)
  const seed = m.seed ??= Math.floor(Math.random() * 1e6);
  for (let k = 0; k < 9; k++) {
    const f = hash(seed, k, 3), x = hx - 1 - f * 16, y = hy - R(f * 16 / L) + 1 + hash(seed, k, 5) * 2.2;
    set(x, y, 4, 8); set(x + 1, y, 4, 8); if (hash(seed, k, 9) > 0.5) set(x, y + 1, 4, 9);
  }
  for (let k = 0; k < 4; k++) { const x = hx - 3 - hash(seed, k, 11) * 8, y = lipY(x) + 2 + open * 4; set(x, y, 4, 8); set(x + 1, y, 4, 9); }
  set(hx + 1, hy - 3, 4, 8); set(hx + 2, hy - 2, 4, 8);
  // el ojo, justo arriba de la comisura de la boca
  const ex = h2x - 2, ey = lipY(h2x - 2) - 1.5; for (const [a2, b2] of [[-1, 0], [0, -1], [1, -1], [2, 0], [0, 1], [1, 1]]) set(ex + a2, ey + b2, 5, 11); set(ex, ey, 6, 10); set(ex + 1, ey, 6, 10); set(ex, ey, 6, 10);
  // la aleta del pecho: ancha como una paleta, detrás de la comisura, hacia abajo
  const [fx, fy] = P[5], fa = 1.15 + Math.sin(wave * 0.7) * 0.12 + roll * 0.4;
  for (let k = 0; k < 13; k++) { const f = k / 12, x = fx - Math.cos(fa) * 13 * f, y = fy + 6 + Math.sin(fa) * 13 * f * 0.8, th = 4.6 * Math.sin(Math.PI * (0.3 + f * 0.62)); for (let j = -th; j <= th; j += 0.5) set(x + j * 0.6, y, 3, j > th * 0.45 ? 11 : j < -th * 0.5 ? 13 : 1); }
  // colores (tapados por el agua según la profundidad), sombreado y borde con su tono oscuro (o amarillo, si está elegida)
  const tones = [COL.back, COL.base, COL.side, COL.belly, COL.white, COL.lip, COL.baleen, COL.baleenD, COL.cal, COL.calD, COL.eye, COL.hi, COL.glow, COL.deep].map(c => mix(c, WATER, tint));
  const rim = pick ? PICK : mix(COL.rim, WATER, tint * 0.8);
  const pix = m.pix; pix.fill(0);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const k = y * FW + x;
    if (buf[k]) { const c = tones[shade[k]]; pix[k] = pack(c[0], c[1], c[2]); continue; }
    if ((x > 0 && buf[k - 1]) || (x < FW - 1 && buf[k + 1]) || (y > 0 && buf[k - FW]) || (y < FH - 1 && buf[k + FW])) pix[k] = pack(rim[0], rim[1], rim[2]);
  }
  m.cv.getContext('2d').putImageData(m.img, 0, 0);
  m.blow = [P[1][0] - 9, P[1][1] - R(0.08) - 0.5];                      // los dos orificios para soplar, arriba de la cabeza
  m.back = Math.round(FH / 2 - 13);                                     // la fila del lomo (para la línea de agua)
}

// De costado (varada, asomada o en el salto) lleva las mismas manchas de la peste que los de tierra. Cada cuadro guarda las suyas.
const spotted = (c, cv) => { const ill = illLook(c, c.vt?.ill), k = ill || c.warp ? markOf('whale', null, 0, ill, 0, toxLook(c)) : null; return k ? marked(cv, k, cv, c.ph ?? 0) : cv; };
// La ballena en pantalla. x, y: dónde está (píxeles de pantalla); S: tamaño del píxel del dibujo.
export function drawWhale(ctx, c, x, y, S, timeMs, picked, dark) {
  if (c.k === 'stranded' && c.bones) return drawBones(ctx, c, x, y, S * (c.sz ?? 1), picked);
  const m = canvasFor(c), sz = c.sz ?? 1, P = S * sz;
  // la onda avanza con lo que nadó de verdad (y despacio aunque esté quieta: aletea suave para mantenerse)
  const t = timeMs / 1000, dt = m.t < 0 ? 0 : Math.min(0.1, t - m.t); m.t = t;
  const moved = m.lx == null ? 0 : Math.min(0.5, Math.hypot(c.x - m.lx, c.y - m.ly)); m.lx = c.x; m.ly = c.y;
  m.sw += dt * 0.5 + moved * 2.6;
  const amp = 1.2 + Math.min(3.2, moved * 60) + (c.s === 'breach' ? 1.5 : 0);
  const want = c.s === 'feed' && (c.mouth ?? 0) > 0 ? 1 : c.s === 'feed' ? 0.6 : 0;
  m.open += (want - m.open) * Math.min(1, dt * 3);
  const air = !!c.aloft || c.s === 'breach' || c.s === 'beached' || (c.k === 'stranded' && !c.afloat);
  const depth = air ? 0 : Math.max(0, c.dp ?? 0), tint = air ? 0 : Math.min(0.78, 0.32 + depth * 0.6);
  if (ABOVE && !air && c.s !== 'spy') return drawAbove(ctx, c, m, x, y, P, S, timeMs, picked, depth, tint);
  const roll = c.s === 'rest' ? 0.3 : 0;
  const key = `${Math.round(m.sw * 6)},${Math.round(amp * 2)},${Math.round(m.open * 4)},${Math.round(tint * 8)},${picked ? 1 : 0}`;
  if (key !== m.key && (t - (m.bt ?? -1) > 1 / 20 || picked !== m.pk)) { paint(m, m.sw, amp, m.open, tint, picked, roll); m.key = key; m.bt = t; m.pk = picked; }
  const face = (c.hx ?? c.face ?? 1) >= 0 ? 1 : -1, dw = FW * P, dh = FH * P;
  const ax = PADX + L * 0.45, ay = FH / 2;                                // el punto de apoyo: el medio del cuerpo
  if (c.s === 'spy') return drawSpy(ctx, c, m, x, y, P, face, timeMs, picked);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - (c.z ?? 0) * TILE_PX(S)));
  if (face < 0) ctx.scale(-1, 1);
  if (c.s === 'breach') ctx.rotate(-Math.max(-0.9, Math.min(1.1, (0.5 - (c.jp ?? 0.5)) * 2.6)));   // sale de punta y cae de espaldas
  if (c.k === 'stranded') ctx.rotate(0.06);
  const up = c.s === 'belly';                                            // panza arriba
  if (up) ctx.scale(1, -1);
  const surf = !air && depth < 0.12;
  ctx.globalAlpha = air ? 1 : surf ? 0.9 : Math.max(0.28, 0.82 - depth * 0.7);
  ctx.drawImage(spotted(c, m.cv), Math.round(-ax * P), Math.round(-ay * P), Math.ceil(dw), Math.ceil(dh));
  ctx.globalAlpha = 1;
  if (surf && up) {                                                       // lo que asoma es la panza, y las aletas al aire
    const from = Math.round(FH * 0.52);
    ctx.globalAlpha = 0.95; ctx.drawImage(spotted(c, dryOf(c, m, picked)), 0, from, FW, FH - from, Math.round(-ax * P), Math.round((from - ay) * P), Math.ceil(dw), Math.ceil((FH - from) * P)); ctx.globalAlpha = 1;
  } else if (surf) {                                                             // en la superficie: asoma el lomo, seco y brillante
    const rows = m.back + 4 + Math.round((0.12 - depth) * 20);
    ctx.globalAlpha = 0.95;
    ctx.drawImage(spotted(c, dryOf(c, m, picked)), 0, 0, FW, rows, Math.round(-ax * P), Math.round(-ay * P), Math.ceil(dw), Math.ceil(rows * P));
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(230,244,255,0.55)';                            // el agua que le corre por el lomo
    const wl = Math.round(-ay * P + rows * P);
    for (let k = 0; k < 7; k++) { const ph = (timeMs / 260 + k * 1.7 + c.ph * 3) % 6; ctx.fillRect(Math.round((-PADX - L * 0.45 + 14 + k * 13 + ph) * P), wl - Math.ceil(P), Math.ceil((3 + (k % 3)) * P), Math.ceil(P)); }
  }
  ctx.restore();
  if (c.k === 'stranded' && c.meat0 && c.meat < c.meat0) wounds(ctx, c, x, y, P);
  if (c.spout != null && c.k === 'whale') spoutOf(ctx, c, m, x + face * ((m.blow?.[0] ?? 90) - ax) * P, y + ((m.blow?.[1] ?? 14) - ay) * P, P, timeMs);
  if (c.s === 'breach' && (c.jp ?? 0) > 0.85) { ctx.fillStyle = 'rgba(235,246,255,0.8)'; for (let k = 0; k < 14; k++) ctx.fillRect(Math.round(x + (hash(k, 1, 3) - 0.5) * 60 * P), Math.round(y - hash(k, 2, 3) * 14 * P), Math.ceil(2 * P), Math.ceil(2 * P)); }
  if (c.s === 'slap') slapOf(ctx, x - face * (L * 0.5) * P, y, P, timeMs);
}
// Nadando, desde arriba: gira hacia donde va, con el rumbo de verdad (hx, hy). Más hondo, más tapada por el agua; en la
// superficie asoma solo el medio del lomo, seco, y los costados, las aletas y la cola siguen hundidos (v297).
function drawAbove(ctx, c, m, x, y, P, S, timeMs, picked, depth, tint) {
  const dead = c.k === 'stranded', belly = dead || c.s === 'belly', surf = dead ? 1 : Math.max(0, Math.min(1, (0.14 - depth) / 0.1));   // sale y se hunde de a poco
  const r = whaleAbove(c, c.rx ?? c.x, c.ry ?? c.y, timeMs, { U: TILE_PX(S) / P, pick: picked, open: m.open, belly, tint: dead ? 0.35 : tint, surf, still: dead, seed: m.seed ??= Math.floor(Math.random() * 1e6) });
  const X = v => Math.round(x + v * P), Y = v => Math.round(y + v * P), w = Math.ceil(r.img.width * P);
  ctx.globalAlpha = picked ? 1 : Math.max(0.55, 1 - depth * 0.6);
  ctx.drawImage(r.img, X(-r.ax), Y(-r.ay), w, w);
  ctx.globalAlpha = 1;
  if (dead && c.meat0 && c.meat < c.meat0) wounds(ctx, c, x, y, P);
  if (c.spout != null && c.k === 'whale') spoutOf(ctx, c, m, X(r.blow[0]), Y(r.blow[1]), P, timeMs);
  if (c.s === 'slap') slapOf(ctx, X(r.tail[0]), Y(r.tail[1]), P, timeMs);
}
// Lo que ya le comieron: la carne roja a la vista.
function wounds(ctx, c, x, y, P) {
  const n = Math.round((1 - c.meat / c.meat0) * 9), sd = (c.bid ?? 1) % 997;
  for (let k = 0; k < n; k++) { ctx.fillStyle = k % 2 ? '#9c3b3f' : '#c25a58'; ctx.fillRect(Math.round(x + (hash(k, 7, sd) - 0.5) * L * 0.7 * P), Math.round(y - (3 + hash(k, 8, sd) * 6) * P), Math.ceil((3 + hash(k, 9, sd) * 4) * P), Math.ceil(2 * P)); }
}
// La cola golpea el agua: salpica.
function slapOf(ctx, sx, y, P, timeMs) {
  const ph = (timeMs / 180) % 4;
  ctx.fillStyle = 'rgba(235,246,255,0.75)';
  for (let k = 0; k < 8; k++) ctx.fillRect(Math.round(sx + (k - 4) * 3 * P), Math.round(y - (ph * 2 + (k % 3) * 2) * P), Math.ceil(2 * P), Math.ceil(2 * P));
}
// Asomada: parada en el agua, la cabeza afuera hasta el ojo. Sube, mira un rato girando apenas y se hunde derecha.
function drawSpy(ctx, c, m, x, y, P, face, timeMs, picked) {
  const p = c.jp ?? 0, k = p < 0.25 ? p / 0.25 : p > 0.75 ? (1 - p) / 0.25 : 1, out = (4 + 38 * k * (2 - k)) * P;
  const img = spotted(c, dryOf(c, m, picked)), ay = FH / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(Math.round(x - 40 * P), Math.round(y - 90 * P), Math.round(80 * P), Math.round(90 * P)); ctx.clip();
  ctx.translate(Math.round(x), Math.round(y - out)); if (face < 0) ctx.scale(-1, 1);
  ctx.rotate(-Math.PI / 2 + Math.sin(timeMs / 900) * 0.05);
  ctx.drawImage(img, Math.round(-(PADX + L) * P), Math.round(-ay * P), Math.ceil(FW * P), Math.ceil(FH * P));   // la punta del hocico, arriba de todo
  ctx.restore();
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(235,246,255,0.8)' : 'rgba(190,220,240,0.6)'; ctx.fillRect(Math.round(x + (i - 4.5) * 5 * P + Math.sin(timeMs / 200 + i) * P), Math.round(y - P + (i % 3) * P), Math.ceil(4 * P), Math.ceil(P)); }
}
// Los huesos de la ballena en la playa: la columna, las costillas y el cráneo enorme (un tercio de la ballena).
function drawBones(ctx, c, x, y, P, picked) {
  const face = (c.hx ?? c.face ?? 1) >= 0 ? 1 : -1, len = L * 0.9, X = v => Math.round(v * P), W = v => Math.max(1, Math.ceil(v * P));
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (face < 0) ctx.scale(-1, 1);
  if (picked) { ctx.fillStyle = '#f2c94c'; ctx.fillRect(X(-len * 0.5) - 2, X(-10) - 2, W(len) + 4, W(18) + 4); }
  ctx.fillStyle = 'rgba(40,32,28,0.35)'; ctx.fillRect(X(-len * 0.5), X(5), W(len), W(3));   // la sombra
  ctx.fillStyle = '#5a5046';                                             // el borde
  ctx.fillRect(X(-len * 0.5) - 1, X(-1) - 1, W(len) + 2, W(2) + 2);
  for (let k = 0; k < 11; k++) { const u = k / 10, h = 3 + Math.sin(u * Math.PI) * 6; ctx.fillRect(X(-len * 0.3 + u * len * 0.55) - 1, X(-h) - 1, W(1) + 2, W(h * 2) + 2); }
  ctx.fillRect(X(len * 0.3) - 1, X(-4) - 1, W(len * 0.2) + 2, W(6) + 2);
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(X(-len * 0.5), X(-1), W(len), W(2));                      // la columna
  for (let k = 0; k < 11; k++) { const u = k / 10, h = 3 + Math.sin(u * Math.PI) * 6; ctx.fillRect(X(-len * 0.3 + u * len * 0.55), X(-h), W(1), W(h * 2)); }   // las costillas
  ctx.fillRect(X(len * 0.3), X(-4), W(len * 0.2), W(6));                 // el cráneo
  ctx.fillStyle = '#c9bea4'; ctx.fillRect(X(len * 0.33), X(1), W(len * 0.15), W(1));   // la mandíbula
  ctx.restore();
}
const TILE_PX = S => S * 32;                                              // una casilla en píxeles de pantalla (BODY = 0,5: 32 del dibujo)
// La parte de arriba sin agua encima (la que asoma): el mismo cuerpo, sin teñir.
function dryOf(c, m, picked) {
  const k = `${m.key}`;
  if (m.dryKey === k && m.dry) return m.dry;
  const tmp = { ...m, cv: m.dry ?? document.createElement('canvas') }; tmp.cv.width = FW; tmp.cv.height = FH;
  tmp.img = new ImageData(FW, FH); tmp.pix = new Uint32Array(tmp.img.data.buffer); tmp.seed = m.seed;
  paint(tmp, m.sw, 1.2, m.open, 0, picked, 0);
  m.dry = tmp.cv; m.dryKey = k;
  return m.dry;
}
// El soplido en V: dos chorros que salen de los orificios de arriba de la cabeza, suben, se abren y se deshacen en el aire.
function spoutOf(ctx, c, m, bx, by, P, timeMs) {
  const tick = c._sp ?? -1;
  if (c.spout !== tick) { c._sp = c.spout; m.spMs = timeMs; }
  const age = (timeMs - (m.spMs ?? -1e9)) / 1000;
  if (age < 0 || age > 2.2) return;
  const H = (c.young ? 16 : 30) * P * Math.min(1, age * 3.5), fade = age < 0.7 ? 0.85 : Math.max(0, 0.85 - (age - 0.7) / 1.5);
  for (let k = 0; k < 46; k++) {
    const side = k % 2 ? 1 : -1, f = hash(k, 3, 7), h = f * H, spread = (0.25 + f * 0.55) * side * (c.young ? 0.6 : 1), dx = h * spread + (hash(k, 5, 7) - 0.5) * 3 * P * f;
    const a = fade * (1 - f * 0.55);
    ctx.fillStyle = `rgba(240,246,252,${a.toFixed(2)})`;
    const s = Math.ceil(P * (1 + f * 2.2));
    ctx.fillRect(Math.round(bx + dx), Math.round(by - h), s, s);
  }
}

// ---- krill ----
// Cada enjambre se ve de lejos como una mancha rosada: más grande cuantos más individuos tiene y más tupida cuantos más
// krill de verdad representan. Adentro, cada individuo es un puntito que se mueve por su cuenta; de cerca se ve el
// bichito (el cuerpo según su largo, con el ojo negro). De día bajan a lo hondo (se ven más apagados) y de noche suben.
// Los huevos y las larvitas que suben desde lo hondo casi no se ven: puntitos claros, solo de muy cerca.
export function drawKrill(ctx, grid, cam, vw, vh, picked, dark, timeMs) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 24));
  const night = 1 - (dark ?? 0) * 0.45, tt = timeMs / 700, tick = grid.tickNow ?? 0;
  for (const S of grid.critterState?.krill?.sw ?? []) {                    // la mancha de cada enjambre
    if (!S.n || !S.real) continue;
    const R = Math.max(6, (0.6 + 0.2 * Math.sqrt(S.n)) * t), x = cam.x + S.x * t, y = cam.y + S.y * t;
    if (x < -R - 8 || y < -R - 8 || x > vw + R + 8 || y > vh + R + 8) continue;
    const up = 1 - (S.d ?? 0.5), dens = Math.min(1, Math.max(0, Math.log10(1 + S.real / 1e5) / 4));   // (cien mil krill apenas tiñen; mil millones, rosado fuerte)
    const a = (0.12 + dens * (t < 12 ? 0.55 : 0.4)) * (0.55 + up * 0.45) * night;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(240,${120 + Math.round(up * 30)},${110 + Math.round(up * 24)},${a.toFixed(3)})`); g.addColorStop(1, 'rgba(240,130,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.7, 0, 0, 6.283); ctx.fill();
  }
  if (t < 10) return;                                                     // de muy lejos: solo las manchas
  for (const c of grid.critters ?? []) {
    if (c.k !== 'krill' || c.gone) continue;
    owns('critter', c);
    const pre = (c.up ?? -1) > tick;                                      // huevo o larvita que todavía no come
    if (pre && t < 30 && c !== picked) continue;
    const x = cam.x + c.x * t + Math.sin(tt * 1.3 + (c.ph ?? 0) * 5) * P, y = cam.y + (c.y - (c.z ?? 0)) * t + Math.cos(tt + (c.ph ?? 0) * 3) * P * 0.6;
    if (x < -12 || y < -12 || x > vw + 12 || y > vh + 12) continue;
    const up = 1 - (c.d ?? 0.5), a = Math.min(1, (0.65 + up * 0.45) * night), mm = c.mm ?? 40;
    if (c === picked) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = Math.max(1, P); ctx.beginPath(); ctx.ellipse(x, y, 5 * P + 2, (5 * P + 2) * 0.7, 0, 0, 6.283); ctx.stroke(); }
    if (pre) { ctx.fillStyle = `rgba(250,236,220,${(0.25 + up * 0.3).toFixed(2)})`; ctx.fillRect(Math.round(x), Math.round(y), P, P); continue; }
    const g = 118 + Math.round(up * 34), b = 108 + Math.round(up * 26);
    ctx.fillStyle = `rgba(248,${g + 12},${b + 10},${a.toFixed(2)})`;
    const len = t >= 40 ? Math.max(1, Math.round(mm / 15)) : 1;          // de cerca: el cuerpo según su largo
    const f = (c.face ?? 1), D = Math.max(2, P), w = t >= 30 && mm >= 20 ? D + P : D;
    if (len <= 1) { ctx.fillRect(Math.round(x), Math.round(y), w, D); continue; }
    for (let i = 0; i < len; i++) ctx.fillRect(Math.round(x - f * i * P), Math.round(y + (i === len - 1 ? P * 0.5 : 0)), P, P);   // el cuerpo, con la cola un poco caída
    ctx.fillStyle = `rgba(20,16,20,${(a * 0.9).toFixed(2)})`; ctx.fillRect(Math.round(x + f * P), Math.round(y), P, P);   // el ojo negro
  }
  owns(null);
}
const frac = v => v - Math.floor(v);
export function krillNearPick(grid, wx, wy, r) {
  let best = null, bd = r;
  for (const c of grid.critters ?? []) if (c.k === 'krill' && !c.gone) { const d = Math.hypot(c.x - wx, c.y - wy); if (d < bd) { bd = d; best = c; } }
  return best;
}

// ---- plancton ----
// Un lienzo de una casilla por píxel con el verde del plancton (transparente fuera del mar y pegado a la costa), dibujado
// estirado y suave sobre el mar. Se rehace cada tanto (el plancton cambia despacio).
let layer = null, layerAt = -1e9, layerSeed = null;
export function drawPlankton(ctx, grid, cam, timeMs, dark) {
  const s = seaOf(grid), cs = grid.critterState;
  if (!s || !cs?.plank) return;
  const tick = grid.tickNow ?? 0;
  if (!layer || layer.width !== grid.w || Math.abs(tick - layerAt) > 240 || layerSeed !== s) { build(grid, s); layerAt = tick; layerSeed = s; }
  const t = TILE * cam.z;
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = 1 - (dark ?? 0) * 0.4;
  ctx.drawImage(layer, cam.x, cam.y, grid.w * t, grid.h * t);
  ctx.restore();
  if (t >= 18) motes(ctx, grid, cam, t, timeMs, dark);
}
function build(grid, s) {
  if (!layer) layer = document.createElement('canvas');
  layer.width = grid.w; layer.height = grid.h;
  const x = layer.getContext('2d'), img = x.createImageData(grid.w, grid.h), d = img.data;
  for (let ty = 0; ty < grid.h; ty++) for (let tx = 0; tx < grid.w; tx++) {
    const i = ty * grid.w + tx;
    if (grid.lakeId[i] !== s.L.id) continue;
    const fx = (tx + 0.5) / CELL - 0.5, fy = (ty + 0.5) / CELL - 0.5;     // entre las celdas, parejo (sin cuadrados)
    const v = bil(grid, fx, fy), edge = Math.min(1, Math.max(0, (s.far[i] - 1.5) / 3));
    const n = 0.75 + hash(tx >> 1, ty >> 1, 31) * 0.5;                   // manchitas
    const border = Math.min(1, Math.min(tx, ty, grid.w - 1 - tx, grid.h - 1 - ty) / 10);   // se pierde hacia el borde del mapa (sin costura)
    const a = Math.max(0, v - 0.08) * edge * n * border;
    if (a <= 0) continue;
    const o = i * 4; d[o] = 58; d[o + 1] = 178; d[o + 2] = 108; d[o + 3] = Math.min(185, Math.round(a * 245));
  }
  x.putImageData(img, 0, 0);
}
function bil(grid, fx, fy) {
  const x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, at = (cx, cy) => planktonAt(grid, (cx + 0.5) * CELL, (cy + 0.5) * CELL);
  return (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - v) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * v;
}
// De cerca: motitas verdes que suben y bajan (y de noche, donde algo se mueve, chispitas azules: el plancton que brilla).
function motes(ctx, grid, cam, t, timeMs, dark) {
  const x0 = Math.max(0, Math.floor(-cam.x / t)), y0 = Math.max(0, Math.floor(-cam.y / t));
  const x1 = Math.min(grid.w - 1, Math.ceil((ctx.canvas.clientWidth || 2000) / t - cam.x / t)), y1 = Math.min(grid.h - 1, Math.ceil((ctx.canvas.clientHeight || 1500) / t - cam.y / t));
  if ((x1 - x0) * (y1 - y0) > 4000) return;
  const P = Math.max(1, Math.round(t / 32)), s = seaOf(grid);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * grid.w + tx;
    if (grid.lakeId[i] !== s.L.id || s.far[i] < 3) continue;
    const v = planktonAt(grid, tx, ty); if (v < 0.25) continue;
    const n = Math.floor(v * 4);
    for (let k = 0; k < n; k++) {
      const h = hash(i, k, 77), ph = timeMs / (2600 + h * 2000) + h * 10;
      const px = cam.x + (tx + hash(i, k, 78)) * t + Math.sin(ph) * P * 2, py = cam.y + (ty + hash(i, k, 79)) * t + Math.cos(ph * 0.7) * P * 2;
      const glow = (dark ?? 0) > 0.4 && Math.sin(ph * 3 + h * 20) > 0.92;
      ctx.fillStyle = glow ? 'rgba(150,230,255,0.85)' : 'rgba(150,226,166,0.5)';
      ctx.fillRect(Math.round(px), Math.round(py), P, P);
    }
  }
}
