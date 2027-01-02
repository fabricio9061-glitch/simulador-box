// El pulpo (world/octopus.js) y su cueva, vistos desde arriba. Es un solo cuerpo para todo: el manto (la bolsa de atrás), la cabeza con los dos
// ojos salidos y ocho brazos que se calculan de a uno, así ninguno hace lo mismo que el de al lado.
// · Gateando va con los brazos por delante y abiertos, tanteando; a chorro va para atrás: el manto adelante y los brazos juntos, a la rastra.
// · El color dice cómo está: el del fondo si se esconde, rojo oscuro cuando caza, pelea o corteja, casi blanco del susto. Dormido, le cambia solo.
// · En la cueva asoman la cabeza y la punta de dos brazos. Cada piedra, cada resto y cada huevo que se ve existe de verdad (octoDens).
import { illLook } from '../world/mad.js';
import { woundOf } from '../world/bite-wound.js';
import { sinking } from './tiny-art.js?v=953';
import { tinyStage } from '../world/tiny-birth.js';
import { bake, put, origin, clamp, TAU } from './rig-kit.js?v=953';
import { tones } from './pixel-light.js?v=953';
import { critterRig, putRig, sear } from './critter-rig.js?v=953';
import { glide, wet } from './from-above.js?v=953';
import { markOf } from './marks.js?v=953';
import { biteOfC, smallBite } from './zombie-acts.js?v=953';
import { pestOf } from './blight.js?v=953';
import { seaAt } from '../world/cold-shore.js';
import { weedAt, bedAt } from '../world/sea-bed.js';
import { densOf, inDen, inkNow, INK } from '../world/octopus.js?v=953';
import { TILE } from './terrain-render.js?v=953';
import { owns, pointing } from './pointed.js?v=953';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => clamp(Math.round(v / 12) * 12, 0, 255).toString(16).padStart(2, '0')).join('');
const SKIN = { calm: rgb('#b4694c'), dark: rgb('#8c3230'), pale: rgb('#e4d2c4'), sand: rgb('#c0aa80'), weed: rgb('#66733f'), rock: rgb('#8e8a76'), tired: rgb('#b9a296') };
const FURY = new Set(['stalk', 'pull', 'spar', 'court', 'leap']);
const DREAM = ['calm', 'pale', 'sand', 'dark'];
const floorOf = (grid, c) => (grid && weedAt(grid, c.x, c.y) ? 'weed' : grid && bedAt(grid, c.x, c.y) > 2 ? 'rock' : 'sand');
const asleep = c => (c.s === 'den' && c.want === 'Rest' || (c.s === 'den' || c.s === 'still') && c.want === 'Sleep') && !c.spent;
function mood(c, t, floor) {
  if (c.s === 'flee') return 'pale';
  if (c.spent) return 'tired';
  if (c.cam || (c.s === 'stalk' && c.prey?.k === 'crab')) return floor;
  if (asleep(c)) return DREAM[Math.floor(t / 2.6 + (c.ph ?? 0) * 3) % 4];  // mientras sueña
  return FURY.has(c.s) ? 'dark' : 'calm';
}
const lerp = (a, b, k) => a + (b - a) * k;
// La piel no salta de un color al otro: le va cambiando.
function skin(c, s, t, floor) {
  const to = SKIN[mood(c, t, floor)], k = s.skin ? 1 - Math.exp(-(s.dt || 0.016) * (c.s === 'flee' ? 14 : 3.5)) : 1;
  s.skin = (s.skin ?? to).map((v, i) => lerp(v, to[i], k)); return hex(s.skin);
}

// Cómo lleva los brazos: [largo, cuánto se abren, cuánto se enroscan, cuánto ondulan]
const HOLD = { jet: [18, 0.16, 0, 0.1], crawl: [14.5, 1, 0.5, 0.45], tuck: [11, 1, 2.3, 0.12], reach: [16, 0.62, 0.25, 0.5], grip: [9.5, 0.7, 2.2, 0.35], open: [16, 1.05, 0.1, 0.12], limp: [14, 0.95, 0.9, 0] };
const holdOf = c => (c.dead ? 'limp' : c.s === 'flee' || c.jet ? 'jet' : c.s === 'leap' ? 'open' : c.s === 'eat' || c.s === 'pull' || c.s === 'dig' ? 'grip' : c.s === 'spar' || c.s === 'poke' || c.s === 'stalk' ? 'reach' : c.s === 'still' || inDen(c) ? 'tuck' : 'crawl');
const ARMS = [0.24, 0.8, 1.42, 2.1], D = 69;
const turn = d => d - Math.round(d / TAU) * TAU;
export function octopusBody(c, s, t, o) {
  const how = holdOf(c), under = !!o?.wet, H = HOLD[how], still = c.hx == null, jet = how === 'jet', e = 1 - Math.exp(-(s.dt || 0.016) * 7);
  const to = still ? Math.PI / 2 : Math.atan2(c.hy ?? 0, c.hx) + (jet ? Math.PI : 0);   // a chorro mira para el lado de donde viene
  s.oa = s.oa == null ? to : s.oa + turn(to - s.oa) * (jet ? e * 1.6 : e);
  s.oh = s.oh ? s.oh.map((v, i) => lerp(v, H[i], e)) : [...H];
  s.of = (s.of ?? s.q * 9) + (s.dt || 0) * (how === 'tuck' ? 0.7 : how === 'limp' ? 0 : 1.7) + s.step * (jet ? 0.1 : 0.32);
  const col = skin(c, s, t, o?.floor ?? 'sand'), a = Math.round(s.oa * 7) / 7, f = Math.round(s.of * 5) / 5, [L, wide, curl, wave] = s.oh, touch = c.s === 'court', puff = Math.round(Math.sin(t * (jet ? 9 : 2) + s.q * 6) * 2) / 2 * 0.5;
  s.soft = under ? 'deep' : undefined;
  const key = [col, a, f, s.oh.map(v => Math.round(v * 5)), touch, puff, under, c.cam, c.meal ?? '', c.stone ?? 0].join();
  const img = bake(s, key, D, D, () => {
    origin(D / 2, D / 2);
    const k = c.cam ? 0.4 : 0.32, al = c.cam ? 0.8 : 0.86, T = under ? wet(col, k, al) : tones(col), pale = under ? wet('#f0d8c6', k, al) : tones('#f0d8c6'), ca = Math.cos(a), sa = Math.sin(a);
    const P = (x, y, v) => put(x * ca - y * sa, x * sa + y * ca, v);
    for (let i = 7; i >= 0; i--) {                                         // de atrás para adelante
      const sd = i % 2 ? 1 : -1, n = i >> 1, base = ARMS[n] * wide, long = touch && i === 1 ? 29 : L * (0.9 + 0.12 * Math.sin(f * 1.1 + i * 2.4)) * (n === 3 ? 0.9 : 1), roll = touch && i === 1 ? 0 : curl;
      let q = base * sd, x = 1 + Math.cos(q) * 2.6, y = Math.sin(q) * 2.8;
      for (let d = 0; d <= long; d += 0.5) {
        const u = d / long, th = q + sd * roll * u * u * 1.7 + wave * (0.25 + u) * Math.sin(f + i * 1.9 - d * 0.33), r = 1.75 * (1 - u) ** 0.8 + 0.35;
        x += Math.cos(th) * 0.5; y += Math.sin(th) * 0.5;
        for (let w = -r; w <= r; w += 0.5) P(x - Math.sin(th) * w, y + Math.cos(th) * w, T[w * sd > r * 0.35 ? 2 : u > 0.75 ? 4 : 3]);
        if (d % 2 < 0.5 && u > 0.12 && u < 0.85) P(x - Math.sin(th) * r * sd, y + Math.cos(th) * r * sd, pale[u > 0.5 ? 2 : 3]);   // las ventosas asoman del lado de adentro
      }
    }
    const lit = (x, y, rx, ry) => { const Y = (x * sa + y * ca) / Math.max(rx, ry); return Y < -0.45 ? 4 : Y > 0.5 ? 2 : 3; };
    const egg = (cx, rx, ry, spots) => { for (let x = -rx; x <= rx; x += 0.5) for (let y = -ry; y <= ry; y += 0.5) { const v = ry * Math.sqrt(1 - (x / rx) ** 2) * (1 - 0.14 * x / rx); if (Math.abs(y) > v) continue; const m = spots && (Math.round(x * 0.9 + 40) * 7 + Math.round(y * 0.9 + 40) * 13) % 11 === 0; P(cx + x, y, T[clamp(lit(x, y, rx, ry) + (m ? 1 : 0), 1, 5)]); } };
    egg(1.4, 3.8, 4, false);                                              // la membrana que junta los brazos
    egg(-8.6, 6 - puff * 0.5, 5.3 + puff, true); for (let y = -2.5; y <= 2.5; y += 0.5) P(-3.6, y, T[1]);   // el cuello, angosto y en sombra
    egg(-1.3, 2.7, 2.7, false);
    const ink = under ? wet('#15110f', 0.08)[3] : tones('#15110f')[3], eye = under ? wet('#e8c76a', 0.12)[4] : tones('#e8c76a')[4];
    for (const sd of [-1, 1]) { for (const [x, y] of [[-1.9, 2.8], [-0.9, 2.8], [-1.9, 3.6], [-0.9, 3.6]]) P(x, y * sd, c.dead ? T[2] : eye); if (!c.dead) { P(-1.9, 3.2 * sd, ink); P(-1.1, 3.2 * sd, ink); } }
    const held = c.meal === 'crab' ? '#c8553a' : c.meal === 'clam' ? '#dccba4' : c.meal ? '#b4694c' : c.stone ? '#8b9299' : null;
    if (held) { const h = under ? wet(held, 0.12) : tones(held); for (let x = -2.5; x <= 2.5; x += 0.5) for (let y = -2; y <= 2; y += 0.5) if ((x / 2.6) ** 2 + (y / 2.1) ** 2 <= 1) P(6 + x, y, h[y < -0.8 ? 4 : y > 1 ? 2 : 3]); if (c.meal === 'crab') for (const sd of [-1, 1]) for (const x of [4.4, 6, 7.6]) P(x, sd * 3, h[2]); }
    origin(0, 0);
  });
  return { img, ax: D / 2 - 0.5, ay: D / 2 - 0.5 };
}

const sizeOf = c => 0.36 + 0.64 * (c.sz ?? 1);
export const octoUnder = (grid, c) => c.k === 'octopus' && !c.aloft && c.s !== 'leap' && c.s !== 'land' && seaAt(grid, c.x, c.y);
// Fuera del agua: en tierra, en el salto, en la mano.
export function drawOctopus(ctx, c, grid, x, gy, y, S, timeMs, RIG) {
  const s2 = S * sizeOf(c), swims = !c.aloft && c.s === 'land' && seaAt(grid, c.x, c.y);
  if (!swims) { ctx.globalAlpha = 0.2; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, gy + 3 * s2, 10 * s2, 5 * s2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  RIG.wet = swims; RIG.floor = 'sand'; const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.wet = false;
  putRig(ctx, r, x, y, s2, 1);
}

// ---- en el fondo ----
const tint = new Map(), sunk = (h, a) => { const k = h + a; let v = tint.get(k); if (!v) { const n = wet(h, 0.4)[3]; tint.set(k, v = `rgba(${n & 255},${n >> 8 & 255},${n >> 16 & 255},${a})`); } return v; };
const STONES = ['#8b9299', '#a09488', '#767e88', '#9a9a8a'];
const brush = (ctx, x, y, P) => (a, b, w, h, col, al = 0.8) => { ctx.fillStyle = sunk(col, al); ctx.fillRect(x + Math.round(a) * P, y + Math.round(b) * P, w * P, h * P); };
function disc(dot, x, y, rx, ry, col, al) { for (let j = -Math.floor(ry); j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + 0.4)) ** 2))); dot(x - w, y + j, 2 * w + 1, 1, col, al); } }
// La arena removida se pierde en el fondo: el borde va cortado, distinto en cada cueva, y nunca es un óvalo entero (parecía una balsa).
function spill(dot, id, rx, ry, col, al) {
  for (let j = -Math.floor(ry); j <= ry; j++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - (j / (ry + 0.4)) ** 2)), cut = n => ((id * 31 + (j + 40) * 17 + n * 23) * 2654435761 >>> 0) % 5, a = Math.round(w - cut(1)), b = Math.round(w - cut(2));
    if (a + b > 0) dot(-a, j, a + b, 1, col, al);
  }
}
// La cueva: la arena que sacó, el hueco, las piedras en la puerta y los restos al costado.
function drawDen(ctx, d, x, y, P) {
  const dot = brush(ctx, x, y, P), g = 0.35 + 0.65 * d.dig;
  spill(dot, d.id, 13 * g, 7 * g, '#d9c594', 0.2); spill(dot, d.id + 7, 10 * g, 5.6 * g, '#e8d8ac', 0.2);
  disc(dot, 0, 0, 7 * g, 4.6 * g, '#6d5c40', 0.5); disc(dot, 0, 0.6, 5.8 * g, 3.6 * g, '#2a2320', 0.72);
  for (let i = 0; i < d.eggs; i++) { const c = i % 6, r = (i / 6) | 0; dot(-5 + c * 2, -3 + r * 2 + (c & 1), 1, 1, '#f6f1e2', 0.9); }   // uno por cada huevo, colgados del techo
  for (const [kind, a, b] of d.mid) { const X = a * 32, Y = b * 32 + 3; if (kind) { dot(X - 1, Y, 4, 2, '#c8553a'); dot(X, Y - 1, 2, 1, '#e0775a'); } else { dot(X - 1, Y, 4, 2, '#dccba4'); dot(X, Y - 1, 2, 1, '#f3e8cc'); dot(X - 1, Y + 1, 4, 1, '#a08a5e'); } }
}
function drawStones(ctx, d, x, y, P) {                                    // en el borde de adelante: tapan la entrada
  const dot = brush(ctx, x, y, P);
  for (let i = 0; i < d.st; i++) { const u = d.st < 2 ? 0 : i / (d.st - 1) - 0.5, a = Math.PI / 2 - u * 2.6, X = Math.cos(a) * 8, Y = Math.sin(a) * 5.4, c = STONES[(d.id + i * 3) % 4]; dot(X - 1, Y - 1, 3, 3, '#4f555c'); dot(X - 1, Y - 2, 3, 3, c); dot(X - 1, Y - 2, 2, 1, '#c3c8cc', 0.5); }
}
// Asomado: los ojos arriba de todo y la punta de dos brazos en el borde.
function drawPeek(ctx, c, x, y, P, s, t, floor) {
  const dot = brush(ctx, x, y, P), k = sizeOf(c), nap = asleep(c), breath = Math.sin(t * 1.6 + (c.ph ?? 0) * 6) > 0 ? 1 : 0, col = skin(c, s, t, floor), T = tones(col), css = v => `#${[v & 255, v >> 8 & 255, v >> 16 & 255].map(n => n.toString(16).padStart(2, '0')).join('')}`, hi = css(T[4]), lo = css(T[2]);
  const R = Math.max(2, Math.round(4.6 * k)), h = nap ? 0 : -1;
  disc(dot, 0, h, R, Math.max(2, 3.2 * k) + breath * 0.4, lo); disc(dot, 0, h - 1, R - 1, Math.max(1, 2.2 * k), col); dot(-1, h - 2, 2, 1, hi);
  if (c.tox || c.stain) { dot(-R + 2, h, 2, 1, '#e87ac0'); dot(1, h - 1, 2, 2, '#d8589c'); } else if (pestOf(c.vt?.ill)) { dot(-R + 2, h, 2, 1, '#8a4f9c'); dot(1, h - 1, 2, 2, '#8a4f9c'); }   // las manchas de la peste
  for (const sd of [-1, 1]) {
    const X = sd * (R - 1) - (sd > 0 ? 1 : 0); dot(X, h - 2, 2, 2, nap ? lo : '#e8c76a'); if (!nap) dot(X, h - 1, 2, 1, '#15110f');
    const w = Math.round(Math.sin(t * 0.9 + sd * 1.7 + (c.ph ?? 0) * 5) * 1.4), n = Math.round(4 * k); for (let i = 0; i <= n; i++) dot(sd * (R + 1 + i) + (sd < 0 ? -1 : 0), 2 + Math.round(i * i * 0.12 * (c.s === 'brood' ? -3 : 1)) + (i === n ? w : 0), 2, i > n - 2 ? 1 : 2, i % 2 ? col : hi);
  }
}
const PEEK = new WeakMap();
// Las cuevas, con el que está adentro. Son parte del fondo: main.js las pinta entre el agua quieta y lo que se mueve en la superficie, así
// el oleaje, la luz y la espuma les pasan por arriba. En el repaso del puntero (pointed.js) las vuelve a llamar drawOctopuses.
export function drawOctoDens(ctx, grid, cam, vw, vh, timeMs) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 32)), sec = timeMs / 1000; if (t < 9) return;
  const seen = (x, y) => x > -50 && y > -50 && x < vw + 50 && y < vh + 50, at = (x, y) => [Math.round(cam.x + x * t), Math.round(cam.y + y * t)], far = t < 20;
  owns(null);
  for (const d of densOf(grid)) { const [x, y] = at(d.x, d.y); if (!seen(x, y)) continue; if (far) brush(ctx, x, y, P)(-2, -1, 4, 2, '#2a2320', 0.7); else drawDen(ctx, d, x, y, P); }
  if (far) return;
  for (const c of grid.critters ?? []) {
    if (c.k !== 'octopus' || c.gone || !inDen(c) || !octoUnder(grid, c)) continue;
    const q = glide(c, c.x, c.y, 0), [x, y] = at(q.rx, q.ry); if (!seen(x, y)) continue;
    let s = PEEK.get(c); if (!s) PEEK.set(c, s = { t: sec }); s.dt = clamp(sec - s.t, 0, 0.1); s.t = sec;
    owns('critter', c); drawPeek(ctx, c, x, y, P, s, sec, floorOf(grid, c));
  }
  owns(null);
  for (const d of densOf(grid)) { const [x, y] = at(d.x, d.y); if (seen(x, y)) drawStones(ctx, d, x, y, P); }
}
export function drawOctopuses(ctx, grid, cam, vw, vh, picked, denPick, timeMs, RIG, body) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 32)), sec = timeMs / 1000; if (t < 9) return;
  const seen = (x, y) => x > -50 && y > -50 && x < vw + 50 && y < vh + 50, at = (x, y) => [Math.round(cam.x + x * t), Math.round(cam.y + y * t)], far = t < 20;
  if (pointing()) drawOctoDens(ctx, grid, cam, vw, vh, timeMs);
  owns(null);
  if (denPick && !far) { const [x, y] = at(denPick.x, denPick.y); ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = P; ctx.beginPath(); ctx.ellipse(x, y, 15 * P, 11 * P, 0, 0, TAU); ctx.stroke(); }
  for (const c of grid.critters ?? []) {
    if (c.k !== 'octopus' || c.gone || !octoUnder(grid, c)) continue;
    const q = glide(c, c.x, c.y, 0); c.rx = q.rx; c.ry = q.ry; c.rz = 0;
    const [x, y] = at(c.rx, c.ry); if (!seen(x, y)) { c.rx = null; continue; }
    owns('critter', c); const floor = floorOf(grid, c);
    if (c === picked) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = P; if (inDen(c)) { ctx.beginPath(); ctx.ellipse(x, y, 10 * P, 7 * P, 0, 0, TAU); ctx.stroke(); } }
    const em = c.em && tinyStage(c, grid.tickNow ?? 0); const [ex, ey] = em ? sinking(ctx, c, em, P, timeMs) : [0, 0];   // chiquito y casi transparente, baja al fondo (tiny-art.js)
    if (inDen(c)) continue;                                                // ya está pintado con su cueva
    const s2 = body * sizeOf(c); sear.mark = c.vt?.ill || c.tox || c.stain || c.zv || c.mad?.z || c.zbit ? markOf('octopus', null, 0, illLook(c, c.vt?.ill), c.mad?.z ? 0 : woundOf(c, grid.tickNow ?? 0)) : null; sear.who = c; RIG.wet = true; RIG.floor = floor;
    const zu = c.mad?.z ? biteOfC(c, (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0)) : null, zb = zu != null ? smallBite('octopus', zu) : null;   // el zombie se le echa encima (zombie-acts.js)
    if (zb) sear.droop = zb.tilt; putRig(ctx, critterRig(c, c.rx, c.ry, 0, timeMs, RIG), x + ex + (zb ? zb.dx * s2 * (c.hx ?? 1) : 0), y + ey + (zb ? zb.dx * s2 * (c.hy ?? 0) : 0), s2, 1); if (zb) sear.droop = 0; sear.mark = sear.who = null; RIG.wet = false; ctx.globalAlpha = 1;
    if ((c.s === 'dig' || c.s === 'pull' || c.s === 'poke') && !far) for (let i = 0; i < 6; i++) { const u = (sec * 0.9 + i / 6) % 1, a = i * 1.05 + 0.4; ctx.fillStyle = `rgba(206,186,140,${((c.s === 'poke' ? 0.3 : 0.6) * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(x + Math.cos(a) * (4 + u * 9) * P), Math.round(y + Math.sin(a) * (3 + u * 6) * P), 2 * P, P); }   // la arena que levanta
  }
  owns(null);
  for (const q of inkNow(grid, grid.tickNow ?? 0)) {                       // la nube de tinta: se abre y se va aclarando
    const [x, y] = at(q.x, q.y), u = clamp(((grid.tickNow ?? 0) - q.at) / INK, 0, 1); if (!seen(x, y)) continue;
    for (let i = 0; i < 46; i++) { const a = i * 2.4 + q.q * 9, r = Math.sqrt(i / 46) * (5 + 15 * Math.sqrt(u)) * (0.5 + 0.5 * q.sz), w = 3 + (i * 7 + Math.floor(q.q * 9)) % 4; ctx.fillStyle = `rgba(24,20,38,${(0.7 * (1 - u) ** 1.3 * (1 - i / 80)).toFixed(3)})`; ctx.fillRect(x + Math.round(Math.cos(a + sec * 0.25) * r - w / 2) * P, y + Math.round(Math.sin(a + sec * 0.25) * r * 0.75 - w / 2) * P, w * P, w * P); }
  }
}
