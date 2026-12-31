// La nutria marina (world/sea-otters.js), el erizo de mar y la almeja (world/shellfish.js).
// La nutria se ve casi siempre de costado y panza arriba, con la línea del agua a media altura: arriba quedan la cabeza clara, las manos
// cortas sobre el pecho, la panza y los pies grandes; lo de abajo se ve apagado por el agua. Cuando viaja, panza abajo, y cuando bucea se la ve desde arriba, como a la otra
// nutria (from-above.js), más oscura y más gorda. En tierra camina arqueada.
import { illLook } from '../world/mad.js';
import { drawSettler } from './tiny-art.js?v=841';
import { tinyStage } from '../world/tiny-birth.js';
import { flesh, limb, voval } from './flesh.js?v=841';
import { bake, now, blink, px, R, line } from './rig-kit.js?v=841';
import { critterRig, putRig, putSunk } from './critter-rig.js?v=841';
import { otterAbove, wet } from './from-above.js?v=841';
import { drawOtter } from './otter-art.js?v=841';
import { pestOf } from './blight.js?v=841';
import { seaAt } from '../world/cold-shore.js';
import { usesStone, prone } from '../world/sea-otters.js';
import { isShell } from '../world/shellfish.js';
import { TILE } from './terrain-render.js?v=841';
import { owns } from './pointed.js?v=841';

const OLD = { base: '#5b4030', back: '#6e5040', belly: '#4a3326', head: '#d9c4a0', headT: '#c3aa84', muz: '#efe2c8', paw: '#483226', foot: '#33241c', nose: '#1b1412', rim: '#241812' };
const KID = { base: '#b8935f', back: '#d0ad78', belly: '#96754a', head: '#dfc799', headT: '#cbb07c', muz: '#f3e6c9', paw: '#7d5f3d', foot: '#6a5036', nose: '#1b1412', rim: '#4d3a25' };
const STONES = ['#8b9299', '#a09488', '#767e88'], WEED = ['#5f6f2c', '#7d8c3a', '#49571f'];
export const W0 = 19;                                                     // la fila del agua

// La cara, de frente: redonda, con la nariz ancha y los bigotes.
function face(x, y, r, K, { shut, chew = 0, nose = 0, low = 0 }) {
  voval(x, y, r, r * 0.9, { base: K.head, back: K.headT }, { seam: true });
  for (const d of [-1, 1]) R(Math.round(x + d * (r - 0.4) - 0.5), Math.round(y - r * 0.55), 1, 1, K.headT);          // las orejitas
  const X = Math.round(x), Y = Math.round(y + low);
  voval(X, Y + 1.7 + chew, r * 0.58, r * 0.44, K.muz);
  R(X - 1, Y, 2, 1, K.nose); if (nose) px(X - 1, Y, '#c9727a');          // la marca en la nariz
  px(X, Y + 2 + chew, '#8a6e54');
  for (const d of [-3, 2]) { if (shut) R(X + d, Y - 1, 1, 1, '#6d5238'); else px(X + d, Y - 1, '#0e0b0a'); if (!shut && r > 4) px(X + d, Y - 2, '#3a2b20'); }
  if (r > 4) { px(X - 4, Y + 2, '#fff6e2'); px(X + 3, Y + 2, '#fff6e2'); }
}
function meal(k, x, y, open) {
  if (k === 'urchin') { for (const [a, b] of [[0, -3], [2, -2], [3, 0], [-2, -2], [-3, 0]]) px(x + a, y + b, '#8d5fb0'); R(x - 1, y - 2, 3, 3, '#5b3478'); R(x - 2, y - 1, 5, 1, '#6d4390'); if (open) R(x - 1, y - 1, 2, 1, '#f0a24a'); return; }
  R(x - 2, y - 1, 5, 2, '#d8c8a4'); R(x - 1, y - 2, 3, 1, '#efe3c6'); R(x - 2, y, 5, 1, '#a8946c'); if (open) { R(x - 2, y - 1, 5, 1, '#f3c9a6'); R(x - 3, y - 3, 2, 2, '#e4d6b4'); }
}
// El cangrejo, apretado contra el pecho: primero se quedan sin pinzas, después sin patas, y al final sin caparazón. legs: cuántas le quedan (10 al empezar).
function crabMeal(x, y, legs, open) {
  for (let i = 0; i < Math.min(8, legs); i++) { const d = i % 2 ? 1 : -1, n = i >> 1; px(x + d * (3 + (n & 1)), y - 2 + n, '#c04c2a'); px(x + d * (4 + (n & 1)), y - 1 + n, '#8c3420'); }
  for (let i = 8; i < legs; i++) { const d = i % 2 ? 1 : -1; R(x + d * 4 - (d < 0 ? 1 : 0), y - 4, 2, 2, '#da6638'); px(x + d * 4, y - 5, '#f4c49a'); }
  R(x - 2, y - 2, 5, 3, '#d2572f'); R(x - 1, y - 3, 3, 1, '#f09058'); R(x - 1, y + 1, 3, 1, '#96371f');
  if (open) { R(x - 1, y - 2, 3, 2, '#f6dcb4'); px(x, y - 2, '#e8a070'); }
}
// El lenguado, chato y ancho, con la cabeza contra la boca y la cola en alto: se va acortando y lo último que queda es la cola.
function fishMeal(x1, y, n) {
  for (let i = 0; i < n; i++) {
    const u = (i + 13 - n) / 12, h = Math.max(1, Math.round(Math.sin(Math.min(1, u * 0.86 + 0.1) * Math.PI) * 3)), x = x1 - i, Y = y - Math.round(i * 0.45);   // u: a qué parte del pez entero corresponde
    R(x, Y - h, 1, h * 2, '#cdb684'); R(x, Y - h, 1, 1, '#ecdcae'); R(x, Y + h - 1, 1, 1, '#8c7446'); if (i % 3 === 1 && h > 1) px(x, Y - (i & 1), '#7a6138');
  }
  const X = x1 - n, Y = y - Math.round(n * 0.45); R(X - 1, Y - 1, 2, 3, '#a88e58'); R(X - 2, Y - 2, 1, 5, '#cdb684');
  if (n > 10) px(x1 - 1, y - 2, '#141018'); else R(x1, y - 1, 1, 2, '#d8705f');
}
const arm = (x0, y0, x1, y1, K) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); line(x0, y0, x1, y1, K.paw, 2); R(x1 - 1, y1, 2, 2, K.foot); px(x1 - 1, y1, K.headT); };   // corta, con la palma más clara
export function seaOtterBody(c, s, t, o) {
  if (c.s === 'land' && !o?.wet) return walking(c, s, t);
  if (o?.roll != null) return rolling(c, s, o.roll);
  const kid = !!c.young && (c.sz ?? 1) < 0.62, K = c.young && (c.sz ?? 1) < 0.62 ? KID : OLD, moving = s.v > 0.03, sleep = c.s === 'sleep' || (kid && (c.s === 'wait' ? now(s, 'nap', t, 6, 14, 8) >= 0 : c.s === 'belly' && !(now(s, 'awake', t, 7, 16, 5) >= 0)));
  const cry = kid && c.s === 'wait' && !sleep && Math.sin(t * 5 + s.q) > 0.1, shut = sleep || blink(s, t, 2, 6), br = Math.round(Math.sin(t * 1.4 + s.q * 6)) * 0.35;
  const crack = c.s === 'crack' && c.meal, stone = crack && usesStone(c), hit = crack && !c.open ? Math.max(0, Math.sin(t * (stone ? 11 : 6))) : 0, chew = s.flinch ? 1 : crack && c.open ? (Math.sin(t * 8) > 0 ? 1 : 0) : cry ? 1 : 0;
  const rub = c.s === 'groom' ? Math.round(Math.sin(t * 9) * 2) : 0, side = c.s === 'groom' && Math.sin(t * 0.9 + s.q * 6) > 0, kick = s.flinch ? (Math.sin(t * 26) > 0 ? 3 : -3) : moving ? Math.round(Math.sin(s.dist * 32 / 6 * Math.PI) * 2) : Math.sin(t * 0.7 + s.q * 9) > 0.7 ? 1 : 0;
  const toes = !moving && now(s, 'toes', t, 9, 22, 2.5) >= 0 ? Math.round(Math.sin(t * 6)) : 0, u = Math.round(hit * 3), left = crack ? c.left ?? 1 : 0, weeds = c.s === 'sleep' || c.s === 'wait' ? 1 : 0, W = 50, H = 28, y = W0;
  const img = bake(s, [K === KID, br, shut, u, chew, rub, side, kick, toes, weeds, crack ? c.meal : '', !!c.open, stone ? c.stone : 0, !!c.nose, c.meal === 'crab' || c.meal === 'lenguado' ? left : 0].join(), W, H, () => {
    const fur = K === KID ? { n: 0.4, e: 0.8, s: 1.5 } : { n: 0.22, e: 0.3, s: 1.9 };
    limb(11, y + 1, 2, y + 2.6, 3, 1, K.belly, 3);                       // la cola, chata, se arrastra en el agua
    for (const d of [1, 0]) { const fx = 7 - d * 2.4 + (d ? kick : -kick) * 0.6, fy = y - 4 - (d ? 1 : 0) - (d ? toes : -toes) * 0.6; limb(13, y - 0.4, fx + 1.6, fy + 1.6, 2, 2, K.paw, 3); const X = Math.round(fx), Y = Math.round(fy), q = d ? K.paw : K.foot; R(X - 1, Y - 3, 2, 6, q); R(X - 2, Y - 2, 3, 3, q); px(X - 2, Y - 3, q); px(X + 1, Y - 3, q); if (!d) { px(X - 1, Y - 2, K.back); px(X, Y - 1, K.back); } }     // los pies, anchos como aletas, fuera del agua
    flesh([[12.5, y + 0.4, 3.8], [19, y + 0.2 - br, 4.9], [26, y - br, 5], [32, y - 1.2, 4]], { base: K.base, back: K.back, belly: K.belly, backAt: -0.35 }, { fur });
    if (weeds) { for (const [x0, x1, n] of [[14, 17, 0], [21, 19, 1], [27, 29, 2]]) { for (let q = -5; q <= 6; q++) R(Math.round(x0 + (x1 - x0) * (q + 5) / 11 + Math.sin(q * 0.9 + n) * 0.6), Math.round(y + q - (q < 0 ? br : 0)), 2, 1, WEED[(n + (q & 2 ? 1 : 0)) % 3]); } line(27, y + 1, 40, y + 3, WEED[0], 1); }   // envuelta en algas
    const hx = 37.5, hy = y - 4.6 + (sleep ? 1.4 : 0) - (crack && !c.open ? 0.6 : 0), py = y - 4.6 - br;
    face(hx, hy, K === KID ? 5 : 4.8, K, { shut, chew, nose: c.nose && !c.young, low: sleep ? -0.4 : 0 });
    if (crack && c.meal === 'crab') {                                      // una mano lo aprieta contra el pecho y la otra arranca y lleva a la boca
      const legs = c.open ? 0 : Math.ceil((left - 0.3) / 0.7 * 10), cx = c.open ? 32 : 27, cy = Math.round(c.open ? hy + 3 - chew : py - 1);
      arm(30, y - 3, cx - 2, cy + 1, K); crabMeal(cx, cy, legs, c.open);
      if (c.open) arm(31, y - 4, cx + 2, cy + 1, K); else { const hx1 = cx + 3 + u * 1.6, hy1 = cy - 1 - u * 0.2; arm(31, y - 4, hx1, hy1, K); if (u > 0 && legs < 10) { px(Math.round(hx1) + 1, Math.round(hy1) - 1, '#c04c2a'); px(Math.round(hx1) + 2, Math.round(hy1) - 2, '#c04c2a'); } }
    } else if (crack && c.meal === 'lenguado') {
      const n = Math.max(2, Math.round(12 * left)), fy = Math.round(py - 1); fishMeal(33, fy - chew, n); arm(31, y - 4, 31, fy + 1, K); if (n > 5) arm(29, y - 3, 27, fy, K);
    } else if (crack) {
      const mx = c.open ? 32 : 26, my = c.open ? Math.round(hy + 2 - chew) : Math.round(py - 1 - u); if (stone) { R(24, Math.round(py - 1), 5, 2, STONES[(c.stone ?? 1) - 1] ?? STONES[0]); R(25, Math.round(py - 2), 3, 1, '#c3c8cc'); }
      arm(31, y - 4, mx + 2, my, K); meal(c.meal, mx, my - (stone && !c.open ? 2 : 1), c.open); arm(30, y - 3, mx - 2, my, K);
    } else if (c.s === 'groom') { const gx = side ? 38 : 24, gy = side ? hy + 2 : py; arm(31, y - 4, gx + rub, gy, K); arm(29, y - 3, gx - 4 - rub, gy + 0.6, K); }
    else { arm(32, y - 4, 28.5, py - 0.6, K); arm(30, y - 2, 25, py + 0.6 - (sleep ? 0 : toes * 0.4), K); }     // las manitos sobre el pecho
  }, K.rim);
  return { img, ax: 25, ay: y, belly: [22, y - 7] };
}
// Se da vuelta como un tronco, sobre su largo (así también se enjuaga el pelo). u: 0 panza arriba, 1 panza abajo.
function rolling(c, s, u) {
  const K = c.young && (c.sz ?? 1) < 0.62 ? KID : OLD, n = Math.round(u * 10), q = n / 10, up = Math.cos(q * Math.PI), out = Math.sin(q * Math.PI), W = 50, H = 28, y = W0;
  const img = bake(s, `r${n}${K === KID ? 1 : 0}`, W, H, () => {
    limb(11, y + 1, 2, y + 2.6 - out * 1.6, 3, 1, K.belly, 3);
    for (const d of [1, 0]) { const fx = 7 - d * 2.4, fy = y - (4 + d) * up + out * (d ? -1.5 : 1.5); limb(13, y - 0.4, fx + 1.6, fy + 1, 2, 2, K.paw, 3); R(Math.round(fx) - 2, Math.round(fy) - 2, 3, 4, d ? K.paw : K.foot); }   // las patas de atrás pasan de arriba para abajo
    flesh([[12.5, y + 0.4, 3.8], [19, y + 0.2, 4.9 + out * 0.3], [26, y - out * 0.4, 5 + out * 0.4], [32, y - 1.2, 4]], q < 0.5 ? { base: K.base, back: K.back, belly: K.belly, backAt: -0.35 } : { base: K === KID ? K.back : '#6c4227', back: K === KID ? K.head : '#84502c', belly: K.base, backAt: -0.5 + out * 0.4 }, { fur: { n: 0.25, e: 0.4, s: 1.8 } });
    for (let i = 0; i < 4; i++) { const Y = Math.round(y - 1.5 + ((q * 9 + i * 2.6) % 7) - 3); R(16 + i * 4, Y, 3, 1, K.back); }   // el pelo mojado, que gira con ella
    const hx = 37.5, hy = y - 4.6 + q * 1.6;
    if (q < 0.25) face(hx, hy, 4.8, K, { shut: true, low: q * 5 });
    else {                                                                // de perfil, y al final con el hocico hacia adelante
      voval(hx, hy, 4.8, 4.3, { base: K.head, back: K.headT }, { seam: true }); voval(hx + 3.4, hy + 1.4 * up + 0.8, 2.5, 1.9, K.muz); R(Math.round(hx + 5), Math.round(hy + 1.2 * up), 2, 1, K.nose);
      if (up > -0.8) px(Math.round(hx + 1.5), Math.round(hy - 1 + up), '#0e0b0a'); R(Math.round(hx - 2), Math.round(hy - 3 * Math.abs(up) - 0.6), 2, 1, K.headT);
    }
    const ay = y - 4.6 * up + out * 0.8; if (q < 0.8) { arm(31, y - 2.5 * up, 28, ay, K); if (q < 0.45) arm(29, y - 2 * up, 25, ay + 0.8, K); }   // las manos, de la panza al costado
  }, K.rim);
  return { img, ax: 25, ay: y };
}
// En qué postura la dibujamos la última vez, y desde cuándo se está dando vuelta: { down, at, a }.
const TURNS = new WeakMap(), ROLL_MS = 650;
function rollOf(c, down, ms) {
  let T = TURNS.get(c); if (!T || ms < T.seen || ms - T.seen > 1500) { TURNS.set(c, T = { down, at: -1e9, a: 0, seen: ms }); } T.seen = ms;
  const dx = c.rx - (T.x ?? c.rx), dy = c.ry - (T.y ?? c.ry); if (dx * dx + dy * dy > 1e-5) T.a = Math.atan2(dy, dx); T.x = c.rx; T.y = c.ry;   // para dónde venía nadando
  const long = ROLL_MS * (c.s === 'flee' ? 0.5 : 1);
  if (T.down !== down) { const v = Math.max(0, 1 - (ms - T.at) / long); T.down = down; T.at = ms - v * long; }   // si cambia de idea a mitad de camino, vuelve desde donde iba
  const f = (ms - T.at) / long; if (f >= 1) return null; const u = f * f * (3 - 2 * f); return { u: down ? u : 1 - u, a: down ? 0 : T.a };
}
function walking(c, s, t) {
  const K = c.young && (c.sz ?? 1) < 0.62 ? KID : OLD, p = s.dist * 32 / 8, w = s.v > 0.02 ? Math.sin(p * Math.PI * 2) : 0, h = Math.round(w * 3) / 3, shut = blink(s, t, 2, 6), W = 48, H = 28, G = 25;
  const img = bake(s, [h, shut, K === KID].join('l'), W, H, () => {
    limb(10, G - 5, 2, G - 1.4, 3, 2, K.belly, 3);
    limb(15, G - 4, 13 - h * 2, G - 0.6, 2, 2, K.foot, 3); limb(30, G - 5, 31 + h * 2, G - 0.6, 2, 2, K.paw, 2);
    flesh([[10, G - 5, 3], [16, G - 7.6, 5.2], [23, G - 8.6, 5], [30, G - 7, 4], [35, G - 9.4, 2.8]], { base: K.base, back: K.back, belly: K.belly }, { fur: { n: 0.25, e: 0.35, s: 1.8 } });
    limb(18, G - 3.6, 18 + h * 2, G - 0.6, 2, 2, K.foot, 3); limb(28, G - 4.4, 27 - h * 2, G - 0.6, 2, 2, K.paw, 2);
    face(38, G - 11, 4.5, K, { shut, nose: c.nose && !c.young });
  }, K.rim);
  return { img, ax: 24, ay: G };
}

// ---- en el mapa ----
export function drawSeaOtter(ctx, c, grid, x, gy, y, S, t, timeMs, RIG, picked) {
  const lake = !c.aloft && c.s === 'land' && !!grid.lakeWet?.[Math.floor(c.y) * grid.w + Math.floor(c.x)], wetHere = !c.aloft && (c.s !== 'land' || lake), k = c.young ? 0.42 + 0.58 * (c.sz ?? 1) : 1, s2 = S * k, face = c.face ?? 1;
  if (c.s === 'belly' && c.mom && !c.mom.gone) return;                    // la dibuja la madre
  if (!wetHere) { const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); if (!c.aloft) ctx.globalAlpha = 0.2, ctx.fillStyle = '#000', ctx.beginPath(), ctx.ellipse(x, gy, 13 * s2, 2 * s2, 0, 0, 6.283), ctx.fill(), ctx.globalAlpha = 1; putRig(ctx, r, x, y, s2, face); return; }
  const turn = c.aloft || c.s === 'land' ? null : rollOf(c, prone(c) || c.s === 'dive' || c.s === 'flee', timeMs);
  if (turn) {                                                             // dándose vuelta: rueda sobre su largo; al volver panza arriba, sale del rumbo que traía
    let a = turn.a; if (Math.cos(a) * face < 0) a = Math.PI - a; a = Math.max(-1.35, Math.min(1.35, Math.atan2(Math.sin(a), Math.abs(Math.cos(a)))));
    RIG.roll = turn.u; const s3 = s2 * (1 - 0.1 * turn.u), r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.roll = null; const P = Math.max(1, Math.round(S)), cut = Math.round((r.img.height - r.ay - 1) * (1 - turn.u)), tilt = a * turn.u;   // va quedando toda a la vista, como se la ve desde arriba
    if (cut && Math.abs(tilt) < 0.2) putSunk(ctx, r, x, gy, s3, face, cut); ctx.globalAlpha = 1 - 0.12 * turn.u; putRig(ctx, r, x, gy, s3, face, cut, tilt); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(236,248,255,0.8)'; for (let i = 0; i < 12; i++) { const g = i / 12 * 6.283, d = 1 + Math.sin(turn.u * Math.PI) * 0.25 + (i % 3) * 0.05; ctx.fillRect(Math.round(x + Math.cos(g) * 17 * d * s2), Math.round(gy + (1.5 + Math.sin(g) * 5 * d) * s2), (i % 2 ? 2 : 1) * P, P); }   // el agua que revuelve
    return;
  }
  if (prone(c)) {                                                         // de viaje, panza abajo: el lomo y la cabeza clara afuera, y la estela
    const K = c.young && (c.sz ?? 1) < 0.62 ? KID : OLD; drawOtter(ctx, { sw: c }, { x, y: gy, p: s2 / 1.1, ms: timeMs, rx: c.rx, ry: c.ry, U: t, pick: picked, color: K === KID ? K.back : '#7d4622', face: K.head, fat: 1.25, ill: c.vt?.ill, fps: RIG.fps }); return;
  }
  if (c.s === 'dive' || c.s === 'flee') {
    const p = s2 / 1.1, r = otterAbove(c, c.rx, c.ry, timeMs, { U: t / p, pick: picked, fps: RIG.fps, color: c.young && (c.sz ?? 1) < 0.62 ? '#a88455' : '#5b4030', under: true, fast: c.s === 'flee' }), w = Math.ceil(r.img.width * p);
    ctx.globalAlpha = picked ? 1 : 0.9; ctx.drawImage(r.img, Math.round(x - r.ax * p), Math.round(gy - r.ay * p), w, w); ctx.globalAlpha = 1;
    const P = Math.max(1, Math.round(S)); ctx.fillStyle = 'rgba(230,245,255,0.75)';
    for (let i = 0; i < 3; i++) { const u = (timeMs / 900 + i * 0.37 + (c.ph ?? 0)) % 1; ctx.fillRect(Math.round(x + (i - 1) * 3 * P), Math.round(gy - (3 + u * 9) * P), P, P); }   // las burbujas del pelo
    if (c.dig > 1 && c.prey?.k === 'clam') { ctx.fillStyle = 'rgba(190,168,120,0.4)'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + timeMs / 500, d = 6 + (timeMs / 140 + i * 2) % 5; ctx.fillRect(Math.round(x + Math.cos(a) * d * P), Math.round(gy + Math.sin(a) * d * 0.6 * P), 2 * P, P); } }   // la arena que levanta
    return;
  }
  RIG.wet = lake; const r = critterRig(c, c.rx, c.ry, c.rz, timeMs, RIG); RIG.wet = false; const P = Math.max(1, Math.round(S)), bob = Math.round(Math.sin(timeMs / 700 + (c.ph ?? 0) * 5) * 0.9) * P, cut = r.img.height - r.ay - 1, Y = gy + bob;
  putSunk(ctx, r, x, Y, s2, face, cut); putRig(ctx, r, x, Y, s2, face, cut);
  ctx.fillStyle = 'rgba(232,246,255,0.6)'; const v = c.s === 'swim' || c.s === 'steal' || c.s === 'court';                       // el agua que la rodea
  for (let i = -5; i <= 5; i++) { const u = i / 5, o = Math.sin(timeMs / 420 + i * 1.6 + (c.ph ?? 0)); if (o < -0.35 && !v) continue; ctx.fillRect(Math.round(x + u * 17 * s2 - P), Math.round(Y + (1.2 + (1 - u * u) * 2 + o * 0.4) * s2), 2 * P, P); }
  if (v) for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.6 - i * 0.09; ctx.fillRect(Math.round(x - face * (17 + i * 3) * s2), Math.round(Y + (1 + Math.sin(timeMs / 130 + i) * 1.2) * s2), 2 * P, P); }
  ctx.globalAlpha = 1;
  const b = c.sex === 'F' ? babyOf(grid, c) : null;
  if (b) { b.rx = c.rx; b.ry = c.ry; b.rz = 0; owns('critter', b); const q = critterRig(b, c.rx, c.ry, 0, timeMs, RIG), kb = S * (0.32 + 0.5 * (b.sz ?? 0.4)); putRig(ctx, q, x - face * 3 * s2, Y - 4.6 * s2, kb, face, q.img.height - q.ay - 4); owns('critter', c); }
}
const babyOf = (grid, m) => { if ((m._kidAt ?? -1) !== (grid.tickNow ?? 0) >> 3) { m._kidAt = (grid.tickNow ?? 0) >> 3; m._kid = grid.critters.find(b => b.k === 'seaotter' && b.mom === m && !b.gone && b.s === 'belly') ?? null; } return m._kid && !m._kid.gone && m._kid.s === 'belly' ? m._kid : null; };

// ---- el erizo y la almeja ----
const LEGS = 14;
export function urchinBody(c, s, t) {                                     // seco o en la mano
  const w = Math.round(Math.sin(t * 2 + s.q * 6)), img = bake(s, `u${w}`, 15, 14, () => urchin(7, 7, w, x => x), '#2c1840'); return { img, ax: 7, ay: 11 };
}
function urchin(x, y, w, f, up = 1) {
  for (let i = 0; i < LEGS; i++) { const a = i / LEGS * Math.PI * 2 + (i % 2 ? w * 0.09 : -w * 0.05), l = (i % 2 ? 5.6 : 4.8) * up; line(x, y, Math.round(x + Math.cos(a) * l), Math.round(y + Math.sin(a) * l * 0.92), f(i % 3 ? '#7d4ba6' : '#a273c8')); }
  voval(x, y, 3.1, 2.8, f('#5f3782'));
}
export function clamBody(c, s, t) {
  const o = now(s, 'gape', t, 4, 9, 1.2) >= 0 ? 1 : 0, img = bake(s, `c${o}`, 14, 11, () => { voval(6.5, 6, 5, 3.6, { base: '#cbb78e', back: '#e2d3ae' }); for (const i of [-2, 1, 3]) R(6 + i, 3 + Math.abs(i >> 1), 1, 4, '#a8926a'); R(2, 7, 10, 1, o ? '#f0b9a0' : '#7e6b4a'); }, '#5b4c32'); return { img, ax: 6, ay: 9 };
}
// En el fondo, bajo el agua: van antes que los que nadan.
const tint = new Map(), sunk = (h, a) => { const k = h + a; let v = tint.get(k); if (!v) { const n = wet(h, 0.34)[3]; tint.set(k, v = `rgba(${n & 255},${n >> 8 & 255},${n >> 16 & 255},${a})`); } return v; };
export function drawShells(ctx, grid, cam, vw, vh, picked, timeMs) {
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 32));
  if (t < 9) return;
  for (const c of grid.critters ?? []) {
    if (!isShell(c) || c.gone || c.aloft || !seaAt(grid, c.x, c.y)) continue;
    const x = Math.round(cam.x + c.x * t), y = Math.round(cam.y + c.y * t); if (x < -20 || y < -20 || x > vw + 20 || y > vh + 20) { c.rx = null; continue; }
    owns('critter', c); c.rx = c.x; c.ry = c.y; c.rz = 0;
    const z = 0.55 + 0.45 * (c.sz ?? 1), hide = c.s === 'hide', far = t < 20, dot = (a, b, w, h, col, al = 0.85) => { ctx.fillStyle = sunk(col, al); ctx.fillRect(x + a * P, y + b * P, w * P, h * P); };
    if (c === picked) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = P; ctx.beginPath(); ctx.ellipse(x, y, 7 * P, 5.5 * P, 0, 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = 1; const em = c.em && tinyStage(c, grid.tickNow ?? 0); if (em && drawSettler(ctx, c, em, x, y, P, timeMs)) continue;   // baja al fondo (tiny-art.js)
    if (c.k === 'urchin') {
      if (far) { dot(-1, -1, 2, 2, '#5f3782'); continue; }
      const sway = Math.sin(timeMs / 600 + (c.ph ?? 0) * 5) * 0.08, len = (hide ? 5.6 : 4.9) * z, pest = pestOf(illLook(c, c.vt?.ill)), bald = Math.floor((c.ph ?? 0) * 12);
      for (let i = 0; i < 12; i++) { if (pest && ((i + bald) % 12 < 5 * pest || (pest > 0.6 && i % 4 === 0))) continue;   // enfermo se le caen las púas, de a parches, como a los de verdad
        const a = i / 12 * 6.283 + sway * (i % 2 ? 1 : -1); for (let d = 2; d <= len; d++) dot(Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d * 0.9), 1, 1, d > len - 1.2 ? '#b98ae0' : '#7d4ba6', 0.85); }
      const b = Math.max(1, Math.round(2.4 * z)); dot(-b, -b + 1, 2 * b + 1, 2 * b - 1, '#4c2a6b', 0.95); dot(-b + 1, -b, 2 * b - 1, 2 * b + 1, '#4c2a6b', 0.95); dot(-1, -b + 1, 2, 1, '#7d4ba6', 0.95);
      if (pest) { dot(-b + 1, -b + 1, 2 * b - 1, 2 * b - 1, '#a89aa8', 0.95); dot(0, 0, 1, 1, '#6a387c', 1); if (b > 1) dot(-1, -1, 1, 1, '#6a387c', 1); }
    } else {
      if (far) { if (!hide) dot(-1, 0, 1, 1, '#f0e2c0', 0.7); continue; }
      if (c.s === 'walk') { dot(-3, -1, 6, 3, '#cbb78e'); dot(-2, -2, 4, 1, '#e2d3ae'); dot(-3, 1, 6, 1, '#94805a'); continue; }
      dot(-4, 0, 8, 2, '#a08a5e', 0.35); dot(-3, -1, 6, 1, '#d8c79c', 0.3);                                   // el montoncito de arena
      if (hide || (c.deep ?? 0) > 0.85) { dot(-1, 0, 2, 1, '#6e5c3c', 0.6); continue; }                        // enterrada: queda un hoyito
      const o = Math.sin(timeMs / 900 + (c.ph ?? 0) * 7) > -0.6 ? 1 : 0, sick = pestOf(c.vt?.ill); for (const d of [-2, 1]) { dot(d, -1, 2, 2, sick ? '#b9b0a4' : '#f2ddb6', 0.95); if (sick) dot(d, 0, 1, 1, '#8a4f9c', 1); if (o) dot(d + (d < 0 ? 0 : 1), -1, 1, 1, '#5b3a34', 0.9); }     // los dos tubitos
      if (o) for (let i = 0; i < 2; i++) { const u = (timeMs / 1600 + i * 0.5 + (c.ph ?? 0)) % 1; ctx.fillStyle = `rgba(225,240,235,${(0.45 * (1 - u)).toFixed(2)})`; ctx.fillRect(x + (2 + Math.round(u * 4)) * P, y - (2 + Math.round(u * 3)) * P, P, P); }   // el agua que tira
    }
  }
  ctx.globalAlpha = 1; owns(null);
}
