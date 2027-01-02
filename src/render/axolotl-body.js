// El ajolote (world/axolotls.js) visto desde arriba, sus huevos pegados en las plantas y el conito que deja el macho en el fondo.
// · Un solo cuerpo para todo: la cabeza ancha y chata, tres branquias con flecos de cada lado, cuatro patas y la cola con aleta. La columna ondula
//   entera cuando nada; caminando, apenas, y las patas van de a dos cruzadas.
// · Quieto, las branquias se sacuden cada tanto: así mueve el agua para respirar. Al tragar sube y se lo ve más claro.
// · La parte que perdió se ve cortada, y le crece de a poco, más pálida hasta que termina.
import { illLook } from '../world/mad.js';
import { woundOf } from '../world/bite-wound.js';
import { drawFry } from './tiny-art.js?v=949';
import { tinyStage } from '../world/tiny-birth.js';
import { bake, put, origin, clamp, TAU } from './rig-kit.js?v=949';
import { tones } from './pixel-light.js?v=949';
import { critterRig, putRig, sear } from './critter-rig.js?v=949';
import { glide, wet } from './from-above.js?v=949';
import { markOf } from './marks.js?v=949';
import { biteOfC, smallBite } from './zombie-acts.js?v=949';
import { axoUnder, dryness, coatOf, regrown, eggsOf, conesOf, axoEggAt, axoEggAge, GULP } from '../world/axolotls.js?v=949';
import { TILE } from './terrain-render.js?v=949';
import { owns } from './pointed.js?v=949';
import { deadEgg, PALE } from '../world/egg-fate.js';

const SKIN = { w: '#6a6444', b: '#3e3a46', d: '#e6b752', r: '#f4c8c6' }, SPOT = { w: '#39351f', b: '#2a2732', d: '#f6d98a', r: '#fbe0dc' }, GILL = { w: '#a8525a', b: '#6a4258', d: '#ee7a62', r: '#e4506c' }, NEW = '#f2d6cc';
const D = 57, turn = d => d - Math.round(d / TAU) * TAU, lerp = (a, b, k) => a + (b - a) * k;
const lift = (c, al = 0) => (c.s === 'gulp' ? Math.sin(clamp((GULP - c.t + al) / GULP, 0, 1) * Math.PI) : 0);
// Cómo lleva el cuerpo: [cuánto ondula, ondas por segundo, patas pegadas al cuerpo (0 a 1)]
const HOLD = { rest: [0.5, 0, 0], walk: [1.3, 0.6, 0], swim: [3, 2.2, 1], dash: [3.8, 4.2, 1], up: [1.8, 1.3, 0.6], limp: [0.4, 0, 0.2] };
const holdOf = c => (c.dead ? 'limp' : c.s === 'flee' ? 'dash' : c.s === 'swim' || c.s === 'ford' ? 'swim' : c.s === 'gulp' ? 'up' : ['walk', 'stalk', 'court', 'dance', 'land'].includes(c.s) ? 'walk' : 'rest');
const mix = (h, g, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(h.slice(i, i + 2), 16), parseInt(g.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
const HIP = [[5.5, 1], [5.5, -1], [-5.5, 1], [-5.5, -1]];                 // las patas, en el orden de c.limb: adelante y atrás, de cada lado
export function axolotlBody(c, s, t, o) {
  const how = holdOf(c), H = HOLD[how], under = !!o?.wet, e = 1 - Math.exp(-(s.dt || 0.016) * 6), to = c.hx == null ? Math.PI / 2 : Math.atan2(c.hy ?? 0, c.hx), coat = coatOf(c), up = lift(c), sun = under ? 0 : Math.round(dryness(c) * 5) / 5, hondo = o?.deep ?? 0;
  s.xa = s.xa == null ? to : s.xa + turn(to - s.xa) * e; s.xh = s.xh ? s.xh.map((v, i) => lerp(v, H[i], e)) : [...H];
  s.xf = (s.xf ?? s.q * 9) + (s.dt || 0) * s.xh[1] * TAU; s.xg = (s.xg ?? 0) + s.step * 0.5;
  const a = Math.round(s.xa * 8) / 8, f = Math.round(s.xf * 3) / 3, g = Math.round(s.xg * 3) / 3, [amp, , tuck] = s.xh, fan = c.dead ? 0 : Math.sin(t * 0.9 + s.q * 7) > 0.72 ? Math.round(Math.sin(t * 16)) : 0, gape = c.s === 'eat' && c.t > 34 ? 1 : 0;
  const lost = c.limb?.[0] ?? -1, part = lost < 0 ? 1 : Math.round(regrown(c, o?.tick ?? c.limb[1]) * 8) / 8; s.soft = under ? 'deep' : undefined;
  const key = [coat, a, f, g, Math.round(amp * 4), Math.round(tuck * 4), fan, gape, lost, part, under, c.cam, Math.round(up * 4), sun, hondo].join();
  const img = bake(s, key, D, D, () => {
    origin(D / 2, D / 2);
    const k = ((c.cam ? 0.44 : 0.35) + 0.08 * hondo) * (1 - up * 0.6), al = lerp(c.cam ? 0.64 : 0.74, 0.94, up), of = h => (under ? wet(h, k, al) : tones(sun ? mix(h, '#8f8272', sun * 0.6) : h)), T = of(SKIN[coat]), G = of(GILL[coat]), N = of(NEW), S = of(SPOT[coat])[3], ca = Math.cos(a), sa = Math.sin(a);
    const bend = x => (x > 9 ? 0 : amp * Math.min(1, (9 - x) / 20) * Math.sin(f + x * 0.24)), P = (x, y, v) => { const Y = y + bend(x); put(x * ca - Y * sa, x * sa + Y * ca, v); };
    const shade = (x, y, r) => { const v = (x * sa + y * ca) / r; return v < -0.4 ? 4 : v > 0.55 ? 2 : 3; };
    HIP.forEach(([hx, sd], i) => {                                        // las patas: cortitas, con deditos
      const grow = lost === i ? Math.max(0.2, part) : 1, sw = Math.sin(g + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 * (1 - tuck), th = sd * lerp(i < 2 ? 1.15 : 1.85, 2.75, tuck) + sw * sd * -1, L = 6.4 * grow, w0 = i < 2 ? 2.3 : 2.6, col = grow < 1 ? N : T;
      let X = 0, Y = 0; for (let d = 0; d <= L; d += 0.5) { X = hx + Math.cos(th) * d; Y = sd * w0 + Math.sin(th) * d; for (let q = -0.8; q <= 0.8; q += 0.5) P(X - Math.sin(th) * q, Y + Math.cos(th) * q, col[d > L * 0.6 ? 3 : 2]); }
      if (grow > 0.7) for (const q of [-0.7, 0, 0.7]) for (let d = 0.5; d <= 1.8; d += 0.5) P(X + Math.cos(th + q) * d, Y + Math.sin(th + q) * d, col[4]);
    });
    const end = lost === 4 ? lerp(-13, -23, part) : -23;                   // la cola: el músculo en el medio y la aleta alrededor
    for (let x = -7; x >= end; x -= 0.5) { const u = (x + 7) / -16, r = 2.6 * (1 - u) + 0.5; for (let y = -r - 0.9; y <= r + 0.9; y += 0.5) P(x, y, (lost === 4 && part < 1 && x < -13 ? N : T)[Math.abs(y) > r ? 4 : shade(x, y, r + 1)]); }
    for (let x = -8; x <= 8; x += 0.5) { const r = 3.4 - ((x + 0.5) / 9) ** 2 * 0.9; for (let y = -r; y <= r; y += 0.5) P(x, y, T[shade(x, y, r)]); }
    for (let x = 5; x >= end + 2; x -= 1) P(x, 0, T[2]);                    // la raya del lomo
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {                // las branquias: tres ramas con flecos
      const cut = lost === 5 && sd > 0 ? Math.max(0.25, part) : 1, th = sd * (1.25 + i * 0.42 + fan * 0.14 + tuck * 0.35), L = (6.6 - i * 0.5) * cut, bx = 9.2 - i * 1.4, by = sd * 3.8;
      for (let d = 0; d <= L; d += 0.5) { const X = bx + Math.cos(th) * d, Y = by + Math.sin(th) * d; P(X, Y, G[2]); P(X + 0.5, Y, G[3]); if (d > 1 && d % 1.5 < 0.5) for (const q of [-1, 1]) for (const z of [0.8, 1.5]) P(X - Math.sin(th) * q * z, Y + Math.cos(th) * q * z, G[z > 1 ? 4 : 3]); }
    }
    for (let x = -4.5; x <= 5; x += 0.5) for (let y = -4.6; y <= 4.6; y += 0.5) if ((x / 5) ** 2 + (Math.abs(y) / 4.7) ** 2.4 <= 1) P(10.5 + x, y, T[shade(x, y, 4.6)]);
    for (let i = 0; i < 13; i++) { const x = 13 - i * 2.3, y = Math.sin(i * 4.7) * (x > 7 ? 2.6 : x < -8 ? 0.8 : 2); if (x > end + 2) P(x, y, S); }   // las pintitas
    if (gape) for (let y = -2.5; y <= 2.5; y += 0.5) { P(15.5, y, of('#7a2c3c')[2]); P(15, y, of('#7a2c3c')[3]); }
    const ink = of(coat === 'b' ? '#0c0a10' : '#17131a')[2], hi = of('#ffffff')[4];
    for (const sd of [-1, 1]) if (c.dead) P(12.2, sd * 3, T[2]); else { for (const [x, y] of [[11.6, 3], [12.4, 3], [11.6, 3.7], [12.4, 3.7]]) P(x, y * sd, ink); P(12.4, 3 * sd, hi); }
    origin(0, 0);
  });
  return { img, ax: D / 2 - 0.5, ay: D / 2 - 0.5 };
}
const sizeOf = c => 0.16 + 0.84 * (c.sz ?? 1);
// Fuera del agua: arrastrándose, o en la mano.
export function drawAxolotl(ctx, c, grid, x, gy, y, S, timeMs, RIG) {
  const s2 = S * sizeOf(c); ctx.globalAlpha = 0.2; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, gy + 2 * s2, 11 * s2, 5 * s2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  RIG.wet = false; putRig(ctx, critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG), x, y, s2, 1);
}
// ---- en el fondo del lago ----
function drawEggs(ctx, e, at, P, tick, picked) {
  const age = axoEggAge(e, tick), dot = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w * P, h * P); };
  if (picked) { const [x, y] = at(e.x, e.y); ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = P; ctx.beginPath(); ctx.ellipse(x, y, 10 * P, 7 * P, 0, 0, TAU); ctx.stroke(); }
  for (let k = 0; k < e.n; k++) {                                         // uno por cada huevo que hay
    const [x, y] = at(...axoEggAt(e, k)), jig = age > 0.7 && Math.sin(tick / 9 + k * 2) > 0.8 ? P : 0;
    dot(x - 2 * P, y - P, 4, 2, 'rgba(150,196,208,0.42)'); dot(x - P, y - 2 * P, 2, 4, 'rgba(150,196,208,0.42)'); dot(x - P, y - 2 * P, 1, 1, 'rgba(206,230,236,0.7)');
    if (age > PALE && deadEgg(e, k)) { dot(x - P, y - P, 2, 2, '#f0f0e6'); dot(x, y, 1, 1, '#b4b6a6'); continue; }   // se murió: blanco, con moho
    dot(x - P + jig, y - (age > 0.5 ? 1 : 0) * P, age > 0.35 ? 2 : 1, age > 0.7 ? 2 : 1, age > 0.7 ? '#38484c' : '#22343c');
  }
}
export function drawAxolotls(ctx, grid, cam, vw, vh, picked, eggPick, timeMs, RIG, body) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 32)), tick = (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0); if (t < 9) return;
  const seen = (x, y) => x > -50 && y > -50 && x < vw + 50 && y < vh + 50, at = (x, y) => [Math.round(cam.x + x * t), Math.round(cam.y + y * t)];
  owns(null);
  if (t >= 20) {
    for (const e of eggsOf(grid)) { const [x, y] = at(e.x, e.y); if (seen(x, y)) drawEggs(ctx, e, at, P, tick, e === eggPick); }
    for (const q of conesOf(grid)) { const [x, y] = at(q.x, q.y); if (!seen(x, y) || q.at < 0) continue; for (const [dx, dy, w, h, col] of [[-2, 1, 4, 1, 'rgba(120,164,182,0.7)'], [-1, 0, 2, 1, 'rgba(146,184,196,0.75)'], [-1, -1, 2, 1, 'rgba(176,206,212,0.8)'], [0, -2, 1, 1, 'rgba(204,226,230,0.85)']]) { ctx.fillStyle = col; ctx.fillRect(x + dx * P, y + dy * P, w * P, h * P); } }
  }
  for (const c of grid.critters ?? []) {
    if (c.k !== 'axolotl' || c.gone || !axoUnder(grid, c)) continue;
    const q = glide(c, c.x, c.y, 0); c.rx = q.rx; c.ry = q.ry; c.rz = 0;
    const [x, y] = at(c.rx, c.ry); if (!seen(x, y)) { c.rx = null; continue; }
    owns('critter', c); const s2 = body * sizeOf(c), em = c.em && tinyStage(c, grid.tickNow ?? 0);
    if (c === picked) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = P; ctx.beginPath(); ctx.ellipse(x, y, 17 * s2, 11 * s2, 0, 0, TAU); ctx.stroke(); }
    if (em && em[0] !== 'rest') { drawFry(ctx, c, em, x, y, P, timeMs); ctx.globalAlpha = 1; continue; }
    sear.mark = c.vt?.ill || c.tox || c.stain || c.zv || c.mad?.z || c.zbit ? markOf('axolotl', null, 0, illLook(c, c.vt?.ill), c.mad?.z ? 0 : woundOf(c, grid.tickNow ?? 0)) : null; sear.who = c; RIG.wet = true; RIG.deep = grid.lakeRank?.[Math.floor(c.y) * grid.w + Math.floor(c.x)] >= 2 ? 1 : 0;
    const zu = c.mad?.z ? biteOfC(c, tick) : null, zb = zu != null ? smallBite('axolotl', zu) : null, up = lift(c, grid.tickAlpha ?? 0), s3 = s2 * (1 + 0.12 * up);
    if (zb) sear.droop = zb.tilt; putRig(ctx, critterRig(c, c.rx, c.ry, 0, timeMs, RIG), x + (zb ? zb.dx * s2 * (c.hx ?? 1) : 0), y + (zb ? zb.dx * s2 * (c.hy ?? 0) : 0), s3, 1); if (zb) sear.droop = 0; sear.mark = sear.who = null; RIG.wet = false; RIG.deep = 0; ctx.globalAlpha = 1;
    if (up < 0.5) for (let i = 0; i < 3; i++) { const u = (timeMs / 5200 + i / 3 + (c.ph ?? 0)) % 1, w = Math.round(Math.sin(u * Math.PI) * 9 * s2 / P); if (w < 2) continue; ctx.fillStyle = 'rgba(150,204,224,0.2)'; ctx.fillRect(Math.round(x + (((i * 7.3) % 11) - 5 + u * 5) * s2 - w * P / 2), Math.round(y + (i - 1) * 6 * s2), w * P, P); }   // el agua que le pasa por arriba
    if (up > 0.9) for (let i = 0; i < 3; i++) { const u = (timeMs / 700 + i / 3) % 1; ctx.fillStyle = `rgba(236,248,255,${(0.8 * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(x + ((c.hx ?? 1) * 13 + Math.sin(i * 3) * 4) * s2), Math.round(y + ((c.hy ?? 0) * 13 - u * 8) * s2), 2 * P, 2 * P); }   // las burbujas
  }
  owns(null);
}
