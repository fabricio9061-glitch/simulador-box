// El Kraken (world/kraken.js): el pulpo que mutó, dibujado en tres partes que se arman solas según lo que hace.
// · Hundido se lo ve desde arriba, a través del agua: la misma forma del pulpo en enorme, con ocho brazos que se calculan de a uno. Cuanto más hondo, más apagado.
// · A flor de agua asoma el busto, de frente: la cabeza y la bolsa llenas de verrugas, el ceño, los ojos de pupila acostada y, cuando brama, el pico. Sube y baja de a poco.
// · Los brazos que trabajan (los que abrazan un barco, traen a alguien, pegan o revolean una piedra) van encima de todo, porque salen del agua y pasan por arriba.
// Los puntos miden lo mismo que en los demás: es grande porque tiene más, no porque estén estirados. Mientras crece, se arma de nuevo en cada tamaño (stature).
import { feltOf } from '../world/felt.js';
import { stature } from '../world/mutagen.js?v=784';
import { seaAt } from '../world/cold-shore.js';
import { bake, put, origin, motion, clamp, TAU } from './rig-kit.js?v=784';
import { tones } from './pixel-light.js?v=784';
import { putRig, sear } from './critter-rig.js?v=784';
import { glide, wet } from './from-above.js?v=784';
import { tuft } from './flesh.js?v=784';
import { markOf } from './marks.js?v=784';
import { illLook } from '../world/mad.js';
import { TILE } from './terrain-render.js?v=784';
import { owns } from './pointed.js?v=784';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => clamp(Math.round(v / 10) * 10, 0, 250).toString(16).padStart(2, '0')).join('');
const SKIN = { calm: rgb('#a0584a'), fury: rgb('#8a2f34'), lurk: rgb('#6f5a58'), hurt: rgb('#c2a094'), roar: rgb('#a83a3c') };
const PALE = '#e8c2b0', D = 212, BW = 214, BH = 172, A0 = 330;
const lerp = (a, b, k) => a + (b - a) * k, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, turn = d => d - Math.round(d / TAU) * TAU;
const level = lit => (lit > 0.95 ? 5 : lit > 0.58 ? 4 : lit > 0 ? 3 : lit > -0.48 ? 2 : lit > -0.85 ? 1 : 0);
// Le acaban de pegar (world/felt.js): empalidece de golpe, como los pulpos de verdad, junta los brazos, hunde un poco la bolsa y abre el pico.
let NOW = 0; const blowOn = c => { const f = c.dead ? null : feltOf(c, NOW); return f && f.u < 9 ? (f.u < 1.5 ? (f.u + 0.5) / 2 : f.u < 4 ? 1 : 1 - (f.u - 4) / 5) : 0; };
const mood = c => (c.dead || blowOn(c) > 0.35 ? 'hurt' : c.s === 'roar' || c.s === 'slam' ? 'roar' : c.vh < 0.28 ? 'hurt' : c.s === 'lurk' ? 'lurk' : c.kr?.act || c.s === 'morph' ? 'fury' : 'calm');
function skin(c, s) { const to = SKIN[mood(c)], k = s.skin ? 1 - Math.exp(-(s.dt || 0.016) * 2.5) : 1; s.skin = (s.skin ?? to).map((v, i) => lerp(v, to[i], k)); return hex(s.skin); }

// Un brazo: una fila de puntos con su grueso, redondo (la luz viene de arriba) y con las ventosas del lado de adentro. pts: [x, y]; w0 y w1: el grueso en la base y en la punta.
let CLIP = 1e9;                                                            // de acá para abajo está el agua: no se pinta
const dab = (x, y, v) => { if (y < CLIP) put(x, y, v); };
function arm(pts, w0, w1, T, pale, side, seed, cup = true) {
  let len = 0; const L = [0]; for (let i = 1; i < pts.length; i++) L.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); if (len < 1) return;
  let i = 1, cupAt = 5;
  for (let d = 0; d <= len; d += 0.5) {
    while (i < pts.length - 1 && L[i] < d) i++;
    const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), a = pts[i - 1], b = pts[i], u = d / len, x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / n, ny = (b[0] - a[0]) / n, r = lerp(w0, w1, u ** 0.85);
    for (let w = -r; w <= r; w += 0.5) { const q = w / r, m = tuft(d * 0.16 + seed * 7, q * 1.6 + seed), lit = q * ny * -0.95 + Math.sqrt(1 - q * q) * 0.42 - 0.08 + m * 0.22; dab(x + nx * w, y + ny * w, T[clamp(level(lit), 1, 5)]); }
    if (cup && d >= cupAt && u < 0.94) { cupAt = d + Math.max(3, r * 0.95); const c = Math.max(1, r * 0.34), e = r * 0.62 * side; for (let j = -c; j <= c; j += 0.5) for (let k = -c; k <= c; k += 0.5) if (j * j + k * k <= c * c + 0.2) dab(x + nx * e + j, y + ny * e + k, j * j + k * k < c * c * 0.25 && c > 1.4 ? pale[1] : pale[k < 0 ? 4 : 3]); }
  }
}
const bez = (a, b, c, d, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [0, 1].map(k => m * m * m * a[k] + 3 * m * m * t * b[k] + 3 * m * t * t * c[k] + t * t * t * d[k]); });

// ---- desde arriba ----
const FAN = [0.3, 0.92, 1.6, 2.35];
function low(c, s, z, t, o, K, col) {
  const under = !!o.wet, dead = !!c.dead, risen = !!o.bust, dp = Math.round((o.dp ?? 0.5) * 8) / 8, fast = !dead && s.v > 0.35 && !risen, spread = risen || c.s === 'lurk' || dead;
  const to = c.hx == null ? Math.PI / 2 : Math.atan2(c.hy ?? 0, c.hx) + (fast ? Math.PI : 0); s.oa = s.oa == null ? to : s.oa + turn(to - s.oa) * (1 - Math.exp(-(s.dt || 0.016) * 2.4));
  const H = fast ? [70, 0.2, 0.05, 0.16] : c.s === 'lurk' ? [58, 1, 1.5, 0.12] : risen ? [68, 1.08, 0.5, 0.3] : dead ? [60, 1, 0.7, 0] : [62, 0.85, 0.5, 0.35], pain = blowOn(c); if (pain) { H[0] *= 1 - 0.3 * pain; H[1] *= 1 - 0.4 * pain; H[2] += 0.9 * pain; } s.oh = s.oh ? s.oh.map((v, i) => lerp(v, H[i], 1 - Math.exp(-(s.dt || 0.016) * (pain ? 14 : 3)))) : [...H];
  s.of = (s.of ?? s.q * 9) + (dead ? 0 : (s.dt || 0) * (fast ? 2.4 : c.s === 'lurk' ? 0.45 : 1.1));
  const a = Math.round(s.oa * 12) / 12, f = Math.round(s.of * 6) / 6, [L, wide, curl, wave] = s.oh, busy = o.busy ?? 0;
  z.soft = under ? 'deep' : undefined;
  const img = bake(z, ['low', col, a, f, s.oh.map(v => Math.round(v * 6)), under, risen, dp, K, busy, dead].join(), D, D, () => {
    origin(D / 2, D / 2); const k = risen ? 0.4 : 0.2 + 0.42 * dp, al = risen ? 0.72 : 0.96 - 0.3 * dp, T = under ? wet(col, k, al) : tones(col), pale = under ? wet(PALE, k + 0.06, al) : tones(PALE), ca = Math.cos(a), sa = Math.sin(a), sq = risen ? 0.8 : 1;
    const M = (x, y) => [(x * ca - y * sa) * K, (x * sa + y * ca) * K * sq];
    for (let i = 7; i >= busy; i--) {
      const sd = i % 2 ? 1 : -1, n = i >> 1, long = L * (0.88 + 0.14 * Math.sin(i * 2.4 + 1)), pts = []; let x = 4 + Math.cos(FAN[n] * wide) * 9, y = sd * Math.sin(FAN[n] * wide) * 10;
      for (let j = 0; j <= 26; j++) { const u = j / 26, th = sd * (FAN[n] * wide + curl * u * u * 1.7) + wave * (0.25 + u) * Math.sin(f + i * 1.9 - u * 7); pts.push(M(x, y)); x += Math.cos(th) * long / 26; y += Math.sin(th) * long / 26; }
      arm(pts, 6.6 * K, Math.max(0.6, 1.1 * K), T, pale, sd, i, K > 0.3);
    }
    if (risen) return;
    const egg = (cx, rx, ry, taper, wart) => { rx *= K; ry *= K; for (let x = -rx; x <= rx; x += 0.5) for (let y = -ry; y <= ry; y += 0.5) { const v = y / (ry * (1 - taper * x / rx)), u = x / rx, q = u * u + v * v; if (q > 1) continue; const sy = (u * sa + v * ca), m = tuft((x + 90) * 0.13, y * 0.13 + 5); let lv = level(-sy * 0.62 + Math.sqrt(1 - q) * 0.55 - 0.1 + m * 0.3); if (wart) { const g = tuft(x * 0.42 + 31, y * 0.42); if (g > 0.52) lv++; else if (g > 0.4) lv--; } put(cx * K * ca - 0 * sa + x * ca - y * sa, cx * K * sa + x * sa + y * ca, T[clamp(lv, 0, 5)]); } };
    egg(7, 17, 19, -0.1, false); egg(-39, 30, 25, 0.16, true); egg(-7, 14, 15, 0, true);
    const ink = under ? wet('#17100f', 0.12)[2] : tones('#17100f')[3], eye = under ? wet('#efb93c', 0.18)[4] : tones('#efb93c')[4], E = 3.4 * K;
    for (const sd of [-1, 1]) { const [ex, ey] = [-6 * K, 13.5 * K * sd]; for (let x = -E; x <= E; x += 0.5) for (let y = -E; y <= E; y += 0.5) { if (x * x + y * y > E * E) continue; put((ex + x) * ca - (ey + y) * sa, (ex + x) * sa + (ey + y) * ca, dead ? T[2] : Math.abs(x) < E * 0.7 && Math.abs(y) < Math.max(0.5, E * 0.28) ? ink : eye); } }
    origin(0, 0);
  });
  return { img, ax: D / 2 - 0.5, ay: D / 2 - 0.5 };
}

// ---- los brazos fuera del agua ----
// Nacen todos juntos de abajo de la cabeza, alrededor del pico, y la membrana los une en el arranque (como en los de verdad; el dueño, 30 dic: «los tentaculos no estan saliendo del cuerpo»): en el aire cuelgan y se mecen; en tierra bajan, se abren por el suelo y levantan la punta. [dónde nace, largo, si va atrás]
const LIMBS = [[-15, 60, 1], [16, 64, 1], [-33, 58, 1], [34, 56, 1], [-27, 70, 0], [28, 72, 0], [-9, 78, 0], [11, 74, 0]];
function limb(i, K, f, hang, swing) {
  const [bx, long, back] = LIMBS[i], sd = bx < 0 ? -1 : 1, out = Math.abs(bx) / 34, y0 = (back ? -7 : -4) * K, pts = bez([bx * 0.3 * K, -19 * K], [bx * 0.62 * K, -17 * K], [bx * 0.94 * K, y0 - 9 * K], [bx * K, y0], 9).slice(0, -1); let x = bx * K, y = y0; const L = long * (hang ? 1.06 : 0.98) * K;
  for (let j = 0; j <= 24; j++) {
    const u = j / 24, w = Math.sin(f + i * 1.9 - u * 5) * (hang ? 0.34 : 0.2) * (0.15 + u);
    const th = hang ? Math.PI / 2 - sd * (0.12 + out * 0.34) * (1 - u * 0.8) + w + swing * u * 0.35 + (i % 3 ? -sd : sd) * Math.max(0, u - 0.62) * 3.4   // cuelga, y la punta se enrosca
      : Math.PI / 2 - sd * Math.min(1.42 - (back ? 0 : 0.5 * (1 - out)), 0.25 + out * 0.5 + u * (back ? 5 : 3.2)) + w - sd * Math.max(0, u - 0.7) * (back ? 3.2 : 2.4);   // baja, se acuesta en el suelo y levanta la punta
    pts.push([x, y]); x += Math.cos(th) * L / 24; y += Math.sin(th) * L / 24 * (hang ? 1 : 0.72);
  }
  return pts;
}

// ---- el busto ----
function bust(c, s, z, t, o, K, col) {
  const pain = blowOn(c), up = Math.round(((o.up ?? 1) - 0.14 * pain) * 24) / 24, roar = pain > 0.2 || c.s === 'roar' || c.s === 'morph' || c.hitAt != null && (o.tick ?? 0) - c.hitAt < 9 && c.s !== 'wrap', dry = !o.wet, calm = !!o.calm, busy = o.busy ?? 0, hang = !!o.hang, limbs = dry && !calm, low = limbs ? 74 : 0, swing = hang ? Math.round((o.swing ?? 0) * 6) / 6 : 0;
  s.gape = lerp(s.gape ?? 0, roar ? 1 : c.s === 'feed' ? 0.5 + 0.5 * Math.sin(t * 9) : 0.12, 1 - Math.exp(-(s.dt || 0.016) * 7)); const g = Math.round(s.gape * 6) / 6;
  const br = Math.round(Math.sin(t * 1.5 + s.q * 6) * 3) / 3, sway = Math.round(Math.sin(t * 0.9 + s.q * 9) * 5) / 5, f = Math.round((t * (c.s === 'roar' ? 2.6 : 1.3) + s.q * 9) * 6) / 6, bl = Math.floor(t * 8 + s.q * 40) % 37 === 0, high = s.high = lerp(s.high ?? 0, c.s === 'roar' ? 1 : c.s === 'morph' ? 0.6 : 0.35, 1 - Math.exp(-(s.dt || 0.016) * 4)), hi = Math.round(high * 14) / 14;
  z.soft = undefined;
  const img = bake(z, ['bust', col, up, g, br, sway, f, bl, hi, K, busy, dry, calm, hang, swing].join(), BW, BH + low, () => {
    const T = tones(col), pale = tones(PALE), dy = (1 - up) * 112 * K, cut = dry ? 99 : 0, ox = BW / 2, oy = BH - 22; origin(ox, oy + dy);
    const P = (x, y, v) => { if (y + dy < cut + Math.sin((x + f * 5) * 0.25)) put(x, y, v); };
    // los brazos que asoman alrededor, primero los de atrás
    const ARMS = [[-27, -4, -1], [28, -3, 1], [-46, 4, -1], [47, 5, 1]];
    const wave = i => { const [bx, by, sd] = ARMS[i], long = (i < 2 ? 66 : 62) * (0.5 + 0.8 * hi) * K, pts = [], wl = by * K - dy; let x = bx * K, y = wl + 9 * K; for (let j = 0; j <= 20; j++) { const u = j / 20, th = -Math.PI / 2 + sd * (0.16 + 0.05 * i) + sd * (0.4 + 1.5 * u) * u * Math.sin(f * 0.8 + i * 1.7) * 0.8 + sd * u * u * (1.5 - 0.7 * hi); pts.push([x, y]); x += Math.cos(th) * long / 20; y += Math.sin(th) * long / 20; } CLIP = wl; arm(pts, 6 * K, Math.max(0.6, 1.1 * K), T, pale, sd, i + 11, K > 0.3); CLIP = 1e9; if (K > 0.4) for (let q = -9; q <= 9; q++) { const h = Math.sin(q * 0.8 + f * 2 + i); for (let r = 0; r < (h > 0.4 ? 3 : 2); r++) put(bx * K + q, wl - 0.5 + r + h * 0.7 - (q * q) / 60, h > -0.2 ? 0xfffffbf4 : 0xffe6ccaa); } };
    if (!dry && !calm) for (let i = 0; i < 4 - Math.min(2, busy); i++) if (i < 2) wave(i);
    const solid = (cx, cy, rx, ry, tap, wart, bias = 0) => { cx *= K; cy *= K; rx *= K; ry *= K; for (let y = -ry; y <= ry; y++) { const v = y / ry, W = rx * Math.sqrt(1 - v * v) * (1 - tap * v), off = sway * -v * (wart ? 3 : 0) * K; for (let x = -W; x <= W; x++) { const u = x / W, q = Math.min(1, u * u * (1 - v * v) + v * v), m = tuft((x + 90) * 0.1 / K, (y + 40) * 0.1 / K); let lv = level(-v * 0.72 + Math.sqrt(1 - q) * 0.5 - 0.12 - u * 0.1 + m * 0.34 + bias); if (wart) { const g1 = tuft(x * 0.34 / K + 31, y * 0.34 / K); if (g1 > 0.5) lv++; else if (g1 > 0.38) lv -= 1; } P(cx + x + off, cy + y, T[clamp(lv, 0, 5)]); } } };
    if (limbs) for (let i = 0; i < 4; i++) arm(limb(i, K, f, hang, swing), 7.4 * K, Math.max(0.6, 1.1 * K), [T[0], T[0], T[1], T[2], T[3], T[3]], pale, LIMBS[i][0] < 0 ? 1 : -1, i, K > 0.3);
    solid(0, -72, 34 + br * 0.5, 40 - br * 0.4, 0.2, true);                // la bolsa
    // la pollera: la membrana y el arranque de los brazos
    for (let y = -20 * K; y <= 9 * K; y++) { const v = (y / K + 20) / 29, W = (limbs ? 19 + 20 * Math.sin(v * 1.5) : 21 + 21 * v ** 1.4) * K; for (let x = -W; x <= W; x++) { const rib = Math.sin(x / K * 0.34 + Math.sign(x) * v * 1.4), web = limbs ? (4 - 7 * Math.abs(Math.cos(x / K * 0.168 + 0.1)) * v) * K + 3 * K : 1e9, lit = 0.18 - v * 0.55 + rib * 0.42 - Math.abs(x / W) * 0.25 + tuft(x * 0.2, y * 0.2) * 0.18; if (y <= web) P(x, y, T[clamp(level(lit), 0, 4)]); } }
    if (limbs) for (let i = 4; i < 8 - Math.min(2, busy); i++) arm(limb(i, K, f, hang, swing), 8.8 * K, Math.max(0.6, 1.1 * K), T, pale, LIMBS[i][0] < 0 ? 1 : -1, i, K > 0.3);   // los de adelante salen de la membrana
    solid(0, -28, 27, 19, -0.05, true, 0.06);                              // la cabeza
    for (let x = -17 * K; x <= 17 * K; x++) { P(x, (-41 + Math.abs(x / K) * 0.12) * K, T[1]); if (K > 0.4) P(x, (-40 + Math.abs(x / K) * 0.12) * K, T[1]); }   // el pliegue del cuello
    // la boca: el pico, siempre a la vista, como el de un loro al revés (la mandíbula de abajo abraza a la de arriba). Ámbar en la base y casi negro en la punta, como los de verdad; alrededor, el labio.
    const lx = (8.8 + 3 * g) * K, ly = (8.2 + 5.6 * g) * K, my = -9 * K, dark = tones('#6e2632'), gum = tones('#c8707a'), horn = [tones('#3a2a28'), tones('#5a3a2a'), tones('#94602f'), tones('#c88f4a')];
    for (let y = -ly - 2; y <= ly + 2; y++) for (let x = -lx - 2; x <= lx + 2; x++) { const q = (x / (lx + 2 * K)) ** 2 + (y / (ly + 2 * K)) ** 2, q2 = (x / lx) ** 2 + (y / ly) ** 2; if (q > 1) continue; const fold = Math.sin(Math.atan2(y, x) * 14) > 0.3; P(x, my + y, q2 > 1 ? T[1] : q2 > 0.66 ? gum[(y < 0 ? 3 : 2) - (fold ? 1 : 0)] : dark[q2 < 0.35 ? 1 : 2]); }
    const jaw = (y0, dir, W, L, side, blunt) => { for (let k = 0; k <= L; k++) { const v = k / L, w = W * (1 - v ** blunt) + 0.4 * K; for (let x = -w; x <= w; x++) { const u = x / w, tone = v > 0.74 ? 0 : v > 0.5 ? 1 : v > 0.24 ? 2 : 3, lit = Math.abs(u) > 0.8 ? 0 : u < -0.05 && u > -0.45 ? 5 : u > 0.4 ? 1 : 3; P(x + side * v * v * K, my + y0 + dir * k, horn[tone][lit]); } } };
    jaw(ly * 0.8, -1, 7.4 * K, (5.4 + 1.4 * g) * K, 0, 5);                       // la de abajo
    jaw(-ly * 0.84, 1, 7.4 * K, (11.4 + 0.8 * g) * K, 0.9, 2.1);                    // la de arriba, con la punta en gancho
    // los ojos, saltones, con el ceño encima
    const eye = tones('#f0b83a'), rimC = T[0], ink = tones('#17100f')[2];
    for (const sd of [-1, 1]) {
      const ex = 17 * sd * K, ey = -30 * K, rx = 7.6 * K, ry = 6.4 * K; for (let y = -ry - 2; y <= ry + 2; y++) for (let x = -rx - 2; x <= rx + 2; x++) { const q = (x / (rx + 1.8)) ** 2 + (y / (ry + 1.8)) ** 2, q2 = (x / rx) ** 2 + (y / ry) ** 2; if (q > 1) continue; const lid = y < (-0.42 * ry + x * sd * -0.42) || bl; P(ex + x, ey + y, q2 > 1 ? rimC : lid ? T[y < -ry * 0.6 ? 4 : 2] : Math.abs(x) < rx * 0.66 && Math.abs(y - 0.4) < Math.max(0.6, ry * 0.26) ? ink : eye[y < 0 ? 3 : 4]); }
      if (!bl && K > 0.4) { P(ex - 3 * K, ey - 1 * K, 0xfff0fcff); }
      for (let k = 0; k < 13 * K; k++) for (let w = 0; w < 3.6 * K; w++) P(ex - sd * (7 * K - k) , ey - (4.6 * K) - k * 0.42 - w, T[w < 1.2 ? 1 : w > 2.6 * K ? 5 : 3]);
    }
    if (!dry && !calm) for (let i = 2; i < 4 - (busy > 2 ? 2 : 0); i++) wave(i);
    origin(0, 0);
  });
  return { img, ax: BW / 2 - 0.5, ay: BH - 22.5 };
}

const sub = (s, id) => { const z = (s.parts ??= {})[id] ??= {}; z.t = s.t; z.dt = s.dt; z.fps = s.fps; z.pick = s.pick; z.zoom = s.zoom; return z; };
// La entrada de siempre (critter-rig.js): muerto, desde arriba; en un retrato o en la mano, el busto. En el mar lo dibuja drawKrakens, parte por parte.
export function krakenBody(c, s, t, o) {
  const part = o?.part ?? (c.dead ? 'low' : 'bust'), K = o?.K ?? (c.kr ? stature(c.kr, o?.tick ?? 0) : 1), col = skin(c, s);
  return part === 'low' ? low(c, s, sub(s, 'low'), t, o ?? {}, K, col) : bust(c, s, sub(s, 'bust'), t, o ?? {}, K, col);
}

// ---- en el mar ----
function rigOf(c, timeMs, RIG, o) { NOW = o?.tick ?? RIG.tick ?? 0; const s = motion(c, c.rx ?? c.x, c.ry ?? c.y, 0, timeMs / 1000); s.fps = RIG.fps; s.pick = RIG.pick === c; s.zoom = 1; return krakenBody(c, s, timeMs / 1000, o); }   // (dos partes por cuadro: no pasa por los turnos de pose.js)
export const riseOf = c => ease((0.46 - (c.dp ?? 0.5)) / 0.34);
const wetHere = (grid, c) => seaAt(grid, c.x, c.y);
const busyArms = c => { const A = c.kr?.act; return A?.hold == null ? 0 : A.k === 'wrap' ? 4 : A.k === 'slam' ? 2 : A.k === 'throw' ? 1 : A.k === 'grab' || A.k === 'feed' ? 2 : 0; };
const opts = (RIG, c, grid, tick, part) => ({ ...RIG, part, K: stature(c.kr, tick), wet: wetHere(grid, c), dp: c.dp ?? 0.5, up: riseOf(c), bust: riseOf(c) > 0.25, busy: busyArms(c), tick });
const marks = (c, tick) => { sear.mark = c.vt?.ill || c.zv || c.mad?.z || c.zbit ? markOf('octopus', null, 0, illLook(c, c.vt?.ill), 0) : null; sear.who = c; };
export const krakenHere = c => c.k === 'kraken' && !c.gone && !c.aloft;
export const krakenUp = (grid, c) => krakenHere(c) && (riseOf(c) > 0.02 || !wetHere(grid, c));

// Lo de abajo: la forma hundida, los remolinos y la espuma que hace al subir.
export function drawKrakens(ctx, grid, cam, vw, vh, picked, timeMs, RIG, S) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 32)), sec = timeMs / 1000, tick = grid.tickNow ?? 0, at = (x, y) => [Math.round(cam.x + x * t), Math.round(cam.y + y * t)], seen = (x, y, r = 5) => x > -r * t && y > -r * t && x < vw + r * t && y < vh + r * t;
  for (const q of grid.whirls ?? []) {
    const [x, y] = at(q.x, q.y), u = (tick + (grid.tickAlpha ?? 0) - q.at) / 140; if (u < 0 || u > 1 || !seen(x, y)) continue; const R = 40 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (1 - 0.35 * u), al = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.6;
    ctx.fillStyle = `rgba(14,44,70,${(0.4 * al).toFixed(2)})`; for (let j = -R * 0.3; j <= R * 0.3; j++) { const w = R * 0.42 * Math.sqrt(1 - (j / (R * 0.3 + 0.1)) ** 2); ctx.fillRect(x - Math.round(w) * P, y + Math.round(j) * P, Math.round(w) * 2 * P, P); }
    for (let i = 0; i < 150; i++) { const k = (i / 150), r = R * k, a = k * 13 + (i % 3) * TAU / 3 - sec * 3.2 - u * 6; if ((i * 7) % 5 === 0) continue; ctx.fillStyle = `rgba(228,244,252,${(al * (0.25 + 0.6 * k)).toFixed(2)})`; ctx.fillRect(x + Math.round(Math.cos(a) * r) * P, y + Math.round(Math.sin(a) * r * 0.72) * P, (k > 0.5 ? 2 : 1) * P, P); }
  }
  for (const c of grid.critters ?? []) {
    if (!krakenHere(c)) continue; const q = glide(c, c.x, c.y, 0); c.rx = q.rx; c.ry = q.ry; c.rz = 0; const [x, y] = at(c.rx, c.ry); if (!seen(x, y, 6)) { c.rx = null; continue; }
    owns('critter', c); const sea = wetHere(grid, c), up = riseOf(c), K = stature(c.kr, tick); marks(c, tick);
    if (!sea) { ctx.globalAlpha = 0.22; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 6 * S, 58 * K * S, 40 * K * S, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (sea) putRig(ctx, rigOf(c, timeMs, RIG, opts(RIG, c, grid, tick, 'low')), x, y, S, 1); sear.mark = sear.who = null;
    if (sea && up > 0.02) { ctx.globalAlpha = 1; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU, w = 1 + 0.1 * Math.sin(i * 2.7 + sec * 2.4) + ((sec * 0.35 + i % 2 * 0.5) % 1) * 0.35, rr = (44 + 5 * (i % 2)) * K * up * w; ctx.fillStyle = `rgba(238,248,255,${(0.75 * up * (1.4 - w)).toFixed(2)})`; ctx.fillRect(x + Math.round(Math.cos(a) * rr) * P, y + Math.round((Math.sin(a) * 0.45 * rr) + 3) * P, (2 + i % 3) * P, P); } }
  }
}
// El busto: lo dibuja drawEntities cuando le toca, así los barcos y la gente quedan delante o detrás de él.
export function drawKrakenBust(ctx, c, grid, cam, timeMs, RIG, S) {
  const t = TILE * cam.z, tick = grid.tickNow ?? 0, x = Math.round(cam.x + (c.rx ?? c.x) * t), y = Math.round(cam.y + (c.ry ?? c.y) * t), P = Math.max(1, Math.round(t / 32)), sea = wetHere(grid, c), K = stature(c.kr, tick), sec = timeMs / 1000;
  marks(c, tick); const shake = c.s === 'morph' ? Math.sin(timeMs / 38) * 2 * S : 0; putRig(ctx, rigOf(c, timeMs, RIG, opts(RIG, c, grid, tick, 'bust')), x + shake, y, S, 1); sear.mark = sear.who = null;
  if (!sea) return; const up = riseOf(c), W = Math.round(46 * K * up); for (let i = -W; i <= W; i += 2) { const h = Math.sin(i * 0.5 + sec * 5) + Math.sin(i * 0.23 - sec * 3); ctx.fillStyle = h > 0.2 ? 'rgba(244,251,255,0.95)' : 'rgba(150,204,230,0.75)'; ctx.fillRect(x + i * P, y + Math.round(h * 0.8 + 2 + 5 * Math.sqrt(1 - (i / (W + 1)) ** 2) - 3) * P, 2 * P, (h > 0.9 ? 3 : 2) * P); }   // la espuma donde el cuerpo corta el agua
}
// En el aire (la Mano, un tornado, la luz de la nave o una explosión): entero, con los brazos colgando, y su sombra en el suelo. Va por encima de todo.
export function drawKrakenAloft(ctx, c, grid, cam, vw, vh, timeMs, RIG, S) {
  const t = TILE * cam.z, tick = grid.tickNow ?? 0, x = Math.round(cam.x + c.x * t), gy = Math.round(cam.y + c.y * t), y = Math.round(gy - (c.z ?? 0) * t), K = stature(c.kr, tick); c.rx = c.x; c.ry = c.y; if (x < -6 * t || y < -6 * t || x > vw + 6 * t || y > vh + 6 * t) { c.rx = null; return; }
  let s0 = AIR.get(c); if (!s0) AIR.set(c, s0 = { x: c.x, t: timeMs, v: 0 }); const dt = clamp((timeMs - s0.t) / 1000, 0, 0.1); if (dt > 0) { s0.v = lerp(s0.v, clamp((c.x - s0.x) / dt * 0.12, -1, 1), 1 - Math.exp(-dt * 6)); s0.x = c.x; s0.t = timeMs; }   // al moverlo, los brazos se quedan atrás
  const o = part => ({ ...RIG, part, K, wet: false, dp: 0, up: 1, bust: true, busy: 0, tick, hang: true, swing: clamp(s0.v ?? 0, -1, 1) });
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, gy + 6 * S, 44 * K * S, 24 * K * S, 0, 0, TAU); ctx.fill();
  marks(c, tick); putRig(ctx, rigOf(c, timeMs, RIG, o('bust')), x, y, S, 1); sear.mark = sear.who = null;
}
// Lo de arriba de todo: los brazos que trabajan y las piedras que vuelan.
const ROCK = ['#6e767c', '#8c949a', '#a9b1b4', '#4d545b'];
function stone(put1, x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r - 1; i <= r + 1; i++) { const q = (i / (r + 1)) ** 2 + (j / r) ** 2; if (q > 1 || q > 0.8 && (i * 3 + j * 5) % 4 === 0) continue; put1(x + i, y + j, q > 0.78 ? ROCK[3] : i + j < -r * 0.5 ? ROCK[2] : i + j > r * 0.7 ? ROCK[0] : ROCK[1]); } }
export function drawKrakenArms(ctx, grid, cam, vw, vh, timeMs, RIG, S) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 32)), now = (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0), sec = timeMs / 1000, at = (x, y) => [Math.round(cam.x + x * t), Math.round(cam.y + y * t)];
  for (const c of grid.critters ?? []) {
    const A = c.kr?.act; if (!krakenHere(c) || A?.hold == null || c.rx == null) continue; const [x, y] = at(c.rx, c.ry); if (x < -5 * t || y < -5 * t || x > vw + 5 * t || y > vh + 5 * t) continue;
    let s = OVER.get(c); if (!s) OVER.set(c, s = { t: sec, x: A.x, y: A.y }); const dt = clamp(sec - s.t, 0, 0.1); s.t = sec; s.fps = RIG.fps; s.pick = RIG.pick === c; if (s.id !== A.hold) { s.id = A.hold; s.x = A.x; s.y = A.y; } s.x = lerp(s.x, A.x, 1 - Math.exp(-dt * 12)); s.y = lerp(s.y, A.y, 1 - Math.exp(-dt * 12));
    const lift = ease((now - A.hold) / 12), col = hex(SKIN[mood(c)]), tx = Math.round((s.x - c.rx) * 32), ty = Math.round((s.y - c.ry) * 32), sd = tx < 0 ? -1 : 1, f = Math.round(sec * 9), since = now - (c.hitAt ?? -99), left = (A.next ?? now) - now;
    const slam = A.k === 'slam' ? (left < 5 ? ease(1 - left / 5) : since < 7 ? 1 : 1 - ease((since - 7) / 7)) : A.k === 'throw' ? (left < 4 ? 0 : since < 9 ? 1 : 0) : 0, sl = Math.round(slam * 8) / 8, lf = Math.round(lift * 8) / 8;
    const img = bake(s, ['arms', A.k, col, tx, ty, f, sl, lf].join(), A0, A0, () => {
      origin(A0 / 2, A0 * 0.62); const T = tones(col), pale = tones(PALE), wob = (i, a = 4) => Math.sin(f * 0.22 + i * 2.1) * a;
      if (A.k === 'wrap') {                                                // cuatro por encima del casco, dos en alto que lo golpean
        const big = A.big ? 1.35 : 1; for (const [i, dx, top, over] of A.big ? [[0, -40, -62, 15], [1, 40, -50, -14], [2, -6, -34, 17]] : [[0, -27, -46, 13], [1, 28, -36, -15]]) arm(bez([tx + dx, ty + 14], [tx + dx * 1.35 + wob(i), ty + top * 0.55 * lf], [tx + dx * 0.9, ty + (top + wob(i, 3)) * lf], [tx + dx + over, ty + (-8 + Math.abs(wob(i, 2))) * lf + 14 * (1 - lf)]), 5.6, 1.4, T, pale, dx < 0 ? -1 : 1, i);
        for (const q of [-1, 1]) { const h = 0.5 + 0.5 * Math.sin(f * 0.3 + q); arm(bez([tx + q * 44 * big, ty + (q < 0 ? 4 : 11)], [tx + q * 58 * big, ty - 40 * lf], [tx + q * (48 - 14 * h) * big, ty - (88 - 20 * h + (q < 0 ? 0 : 12)) * big * lf], [tx + q * (22 - 14 * h), ty - (72 - 36 * h) * big * lf]), 6, 1.4, T, pale, q, q + 6); }
      } else if (A.k === 'grab' || A.k === 'feed') {                       // uno lo trae, enroscado en la cintura; el otro lo busca
        const gx = tx * lf, gy = (ty - 9) * lf; arm(bez([sd * 20, 6], [sd * 26, -34 - Math.abs(tx) * 0.12], [gx - sd * 14, gy - 34 + wob(1)], [gx - sd * 7, gy - 3]), 6.4, 2.4, T, pale, sd, 1);
        if (lf > 0.6) for (const k of [0, 1]) arm(Array.from({ length: 13 }, (_, i) => { const a = Math.PI - i / 12 * Math.PI * 1.15; return [gx + Math.cos(a) * (8 - k) * sd, gy + k * 5 + Math.sin(a) * 3.4]; }), 2.4 - k * 0.5, 1.9 - k * 0.7, T, pale, 1, 3 + k, false);
        arm(bez([-sd * 24, 8], [-sd * 34, -40 * lf], [gx * 0.5, gy - 56 * lf + wob(2, 6)], [gx + sd * wob(3, 7), gy - 24 * lf + wob(4, 5)]), 5.6, 1.3, T, pale, -sd, 2);
      } else if (A.k === 'slam') {
        for (const q of [-1, 1]) { const hx = sd * 30 + q * 24, hy = -118 + (q < 0 ? 0 : 12), ex = lerp(hx, tx + q * 9, sl), ey = lerp(hy, ty - 6, sl); arm(bez([q * 24, 6], [q * 34, -52 * lf], [lerp(hx - sd * 26, (tx + q * 9) * 0.7, sl), lerp(hy + 6, Math.min(ty, 0) - 72, sl)], [ex * lf, ey * lf + wob(q + 2, 3) * (1 - sl)]), 7, 2.6, T, pale, q, q + 4); }
      } else if (A.k === 'throw') {
        const hx = -sd * 34, hy = -112, ex = lerp(hx, sd * 52, sl) * lf, ey = lerp(hy, -62, sl) * lf; arm(bez([sd * 6, 4], [-sd * 20, -52 * lf], [lerp(hx - sd * 18, sd * 14, sl), lerp(hy + 22, -118, sl) * lf], [ex, ey]), 7, 3, T, pale, sd, 5);
        if (since > 14 || c.hitAt == null || c.hitAt < A.hold) stone((a, b, v) => put(a, b, tones(v)[3]), Math.round(ex), Math.round(ey) - 6, 7);
      }
      origin(0, 0);
    });
    owns('critter', c); ctx.drawImage(img, x - Math.round((A0 / 2 + 1) * S), y - Math.round((A0 * 0.62 + 1) * S), Math.ceil(img.width * S), Math.ceil(img.height * S)); owns(null);
  }
  for (const r of grid.hurls ?? []) {
    const u = clamp((now - r.at) / r.dur, 0, 1), gx = lerp(r.x0, r.x, u), gy = lerp(r.y0 + 1.8, r.y, u), h = 1.8 * (1 - u) + 3.2 * 4 * u * (1 - u), [x, y] = at(gx, gy), Y = y - Math.round(h * t);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 6 * P, y - P, 12 * P, 3 * P); stone((a, b, v) => { ctx.fillStyle = v; ctx.fillRect(x + a * P, Y + b * P, P, P); }, 0, 0, 7);
  }
}
const OVER = new WeakMap(), AIR = new WeakMap();
