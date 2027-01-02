// La ardilla roja, armada por partes como los demás (critter-rig.js):
// · la cola es casi tan larga como el cuerpo: una cadena de ocho tramos que sube por la espalda en forma de S cuando se sienta, va estirada y
//   ondea cuando corre o salta, y da latigazos cuando reta a alguien;
// · corre a saltos: junta las patas debajo del cuerpo y se estira entera, como las de verdad. Por el tronco sube igual, y baja de cabeza;
// · sentada, sostiene la comida con las dos manos y la hace girar; caminando, la lleva en la boca;
// · los pinceles de las orejas se alargan y el pelo se agrisa con el frío. Cada una tiene su color: rojiza, castaña o casi negra.
// Las poses no saltan de una a la otra: cada parte va hacia donde le toca (s.P). Todo mira a la derecha, en puntos propios.
import { TILE } from './terrain-render.js?v=941';
import { hash } from '../core/rng.js';
import { hourOf } from '../core/calendar.js?v=941';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { flesh, limb, voval } from './flesh.js?v=941';
import { bake, clamp, frac, line, px, R } from './rig-kit.js?v=941';

const COATS = [
  { base: '#b4582c', back: '#8f3f20', tail: ['#7c3519', '#b85c2c', '#e0925a'] },
  { base: '#8c4c2c', back: '#663320', tail: ['#55291a', '#8a4a2a', '#bb7a4c'] },
  { base: '#574239', back: '#3a2b27', tail: ['#2e2220', '#574039', '#86685a'] },
];
const COLD = ['#a8684a', '#85594a', '#5d4f4c'], BELLY = '#f2e6d0', RIM = '#241411', PAW = ['#9c5632', '#7a452c', '#4a3934'];
export const FOOD = { walnut: ['#8a6238', '#c89a5c', '#5c3e22'], oak: ['#a8743a', '#dca85c', '#5e4426'], pine: ['#7a5232', '#a87a4c', '#4c3220'], birch: ['#8c8a4c', '#b8b468', '#5c5a30'], shroom: ['#c8503c', '#f0e4d0', '#8c2e26'], fruit: ['#c8443c', '#ee8070', '#8c2a2a'], bud: ['#6c9a44', '#9cc860', '#45682e'], twig: ['#80603f', '#b89866', '#4a3428'], moss: ['#6a7c44', '#95a860', '#4c5c34'] };
function food(x, y, k) {
  const [c, l, d] = FOOD[k] ?? FOOD.oak; x = Math.round(x); y = Math.round(y);
  if (k === 'twig') { line(x - 3, y + 1, x + 4, y - 1, c, 1); px(x + 4, y - 2, l); px(x - 1, y - 1, d); return; }
  if (k === 'shroom') { R(x - 2, y - 2, 5, 2, c); R(x - 1, y - 3, 3, 1, c); px(x - 1, y - 2, l); px(x + 1, y - 3, l); R(x, y, 1, 2, '#efe2cc'); return; }
  if (k === 'pine') { R(x - 1, y - 2, 3, 5, c); px(x, y - 3, c); px(x - 1, y - 1, l); px(x + 1, y, d); px(x - 1, y + 1, l); px(x, y + 2, d); return; }
  R(x - 1, y - 1, 3, 3, c); px(x - 1, y - 1, l); px(x + 1, y + 1, d); if (k === 'oak') R(x - 1, y - 2, 3, 1, d);
}
// [cadera x, y, pecho x, y, cabeza x, y, para dónde mira la cabeza, cuánto sube la cola (0 estirada, 1 por la espalda), abertura de las patas de atrás y de adelante]
const SIT = [-3, -4.4, 1, -9.6, 3.6, -13.8, 0, 1, 0, 0], STAND = [-5.6, -5.4, 2.6, -6.2, 7.6, -9, 0, 0.55, 0, 0], LOW = [-6, -4.2, 2.6, -4, 7.8, -5.4, 0.05, 0.1, 0.5, 0.6], DIG = [-5, -6.2, 2.4, -4.6, 7, -3.4, 0.75, 0.7, 0, 0];
// Adentro del nido, de día, cada tanto asoma la cabeza. La recién nacida, no: todavía no ve.
export const peeking = (c, tick) => { const h = hourOf(tick); return h > 6 && h < 19.5 && (c.s !== 'pup' || tick - (c.born ?? 0) > 1.2 * TPD) && Math.floor(hash(Math.floor(tick / 90), c.home ?? 0, 5) * 7) === (c.s === 'pup' ? (c.slot ?? 0) % 3 : 3); };   // de a una: por el agujero no entran dos cabezas
// La tierra removida donde enterró algo. Se borra en un día.
export function drawCaches(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, p = Math.max(1, t / 32), now = grid.tickNow ?? 0;
  for (const n of grid.nutCaches ?? []) {
    const age = (now - n.at) / TPD; if (age > 1) continue; const x = cam.x + n.x * t, y = cam.y + n.y * t; if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    ctx.globalAlpha = Math.min(1, (1 - age) * 1.6); for (let k = 0; k < 15; k++) { const a = hash(k, n.at, 3) * 6.283, e = Math.sqrt(hash(k, n.at, 4)); ctx.fillStyle = ['#5a4030', '#6e5038', '#8a6848', '#463024'][k % 4]; ctx.fillRect(Math.round(x + Math.cos(a) * e * 3.4 * p), Math.round(y + Math.sin(a) * e * 1.6 * p), Math.ceil(p), Math.ceil(p)); } ctx.globalAlpha = 1;
  }
}
// Un hongo colgado de la rama: fresco es rojo; seco, chico y marrón.
export function drawHung(ctx, x, y, S, age, seed) {
  const dry = Math.min(1, age / 2200), cap = dry > 0.66 ? ['#7a4a34', '#a87450'] : dry > 0.33 ? ['#9c4a36', '#c88468'] : ['#c8503c', '#f0c8b4'], dot = (a, b, w, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * S), Math.round(y + b * S), Math.ceil(w * S), Math.ceil(S)); }, f = seed % 2 ? 0 : -1;
  dot(f, -2, 1, dry > 0.5 ? '#b8a07c' : '#efe2cc'); dot(f, -1, 1, dry > 0.5 ? '#a08a68' : '#dccbb0'); dot(f - 1, 0, 3, cap[0]); if (dry < 0.66) dot(f - 2, 1, 5, cap[0]); dot(f - 1, dry < 0.66 ? 1 : 0, 1, cap[1]);
}
export function squirrelBody(c, s, t) {
  const W = 66, H = 56, ox = 32, oy = 46, S = c.dead ? 'lie' : c.s, kid = !!c.young && (c.sz ?? 1) < 0.72, now = c._now ?? 0, coat = clamp(c.coat ?? 0, 0, 2), K = COATS[coat], dt = Math.min(0.1, s.dt || 0.016);
  const run = S === 'go' && !c.wait, leap = run && c.mode === 3, climb = run && c.mode === 1, steep = climb || c.hug, scold = S === 'scold', still = S === 'hide' || s.mood === 'freeze';
  // el galope a saltos: u va de 0 (juntas las patas) a 1 (estirada) y vuelve
  const pace = climb ? 5 : 8.5; s.ph += Math.min((s.step ?? 0) / pace, dt * 4.5); const g = frac(s.ph), str = run ? (leap ? 1 : 0.5 - 0.5 * Math.cos(g * 6.283)) : 0;
  let T;
  if (leap) T = [-7.4, -5.2, 3.6, -7, 9.4, -9, -0.15, 0, -1.1, 1.3];
  else if (run) T = [-3.8 - str * 3.2, -6 - (1 - str) * 2, 2 + str * 2.2, -5.4 - str * 1.8, 6.8 + str * 2.6, -7.6 - str * 1.6, 0.25 - str * 0.3, steep ? 0.05 : 0.1 + (1 - str) * 0.3, 1.1 - str * 2.3, -1 + str * 2.3];
  else if (steep || still || S === 'sleep') T = LOW;
  else if (S === 'dig' || S === 'unearth') T = DIG.map((v, i) => v + (i === 5 ? Math.sin(t * 16) * 0.8 : 0));
  else if (S === 'lie') T = [-5.5, -3.8, 2.8, -3.6, 7.8, -3.6, 0.2, 0, -0.4, 0.5];
  else if (scold) T = STAND.map((v, i) => v + (i === 5 ? -0.8 : 0));
  else if (S === 'drink') T = [-5.4, -6, 2.4, -4.8, 7, -3.9, 0.7, 0.4, 0, 0];
  else if (S === 'sniff') T = [-5.6, -5.4, 2.6, -5.2, 7.6, -5 + Math.sin(t * 3) * 1.2, 0.5, 0.5, 0, 0];
  else T = SIT;
  const P = (s.P ??= [...T]), fast = run ? 26 : 12; for (let i = 0; i < 10; i++) P[i] += (T[i] - P[i]) * Math.min(1, dt * fast);
  const h2 = v => Math.round(v * 2) / 2, Q = P.map((v, i) => (i < 6 ? h2(v) : Math.round(v * 5) / 5));
  const beat = Math.floor(t * (S === 'eat' ? 9 : 5)), breath = h2(run ? 0 : Math.sin(t * 3.2 + s.q * 6) * 0.35), flick = scold ? Math.sin(t * 13) * 0.55 : run ? Math.sin(t * 9 + s.q) * 0.1 : Math.sin(t * 1.3 + s.q * 9) * 0.07, fl = Math.round(flick * 8) / 8;
  const turn = S === 'sit' && !c.got && Math.floor(t * 0.5 + s.q * 7) % 4 === 0 ? 1 : 0, blink = S === 'sleep' || !c.dead && frac(t * 0.23 + s.q) < 0.03, cold = c.cold ? 1 : 0, open = scold && beat % 2;
  // por el tronco va parada: el cuerpo entero gira (el lado de la cabeza lo da la cara, critters.js)
  const want = steep ? (c.down ? 1.42 : -1.42) : leap ? clamp(c.pitch ?? 0, -0.7, 0.7) : 0; s.lean = (s.lean ?? want) + (want - (s.lean ?? want)) * Math.min(1, dt * 11);
  const key = [kid ? 1 : 0, coat, cold, Q.join(), fl, breath, turn, blink ? 1 : 0, open ? 1 : 0, c.got ?? '', S === 'eat' ? beat % 4 : S === 'dig' || S === 'unearth' ? beat % 2 + 8 : '', c.dead ? 1 : 0].join('|');
  const img = bake(s, key, W, H, () => {
    const [hx, hy, cx, cy, kx, ky, ka, up, bl, fl2] = Q, X = v => ox + v, Y = v => oy + v, fur = { n: 0.14, e: 0.5, s: 1.8 }, fx = s2 => K.tail[s2];
    const col = { base: cold ? COLD[coat] : K.base, back: K.back, belly: BELLY, backAt: -0.45, bellyAt: 0.42 }, paw = PAW[coat], sitting = cy < -8;
    // la cola, por detrás de todo
    const A = up > 0.5 ? [3.5, 4.1, 4.75, 5.0, 4.9, 4.45, 3.8, 3.2] : [3.2, 3.3, 3.35, 3.3, 3.2, 3.1, 3.0, 2.95], n = kid ? 6 : 8, L = kid ? 2 : 2.55, seg = []; let tx = hx - 3.4, ty = hy + (up > 0.5 ? 1.6 : 0);
    for (let k = 0; k < n; k++) { const a = A[k] + fl * (k / n) * 1.6 + (up <= 0.5 ? up * 0.5 : 0), w = (kid ? 1.1 : 1.9) + Math.sin((k + 0.6) / n * 3.1) * (kid ? 0.9 : run ? 1.25 : 1.7); seg.push([X(tx), Y(ty), w]); tx += Math.cos(a) * L; ty += Math.sin(a) * L; }
    flesh(seg, { base: fx(1), back: up > 0.5 ? fx(1) : fx(2), belly: fx(0), backAt: -0.5, bellyAt: 0.45 }, { fur: { n: 0.34, e: 1.1, s: 1.5 } });
    for (let k = 1; k < n; k++) { const [a, b] = seg[k]; if (k % 2) px(Math.round(a), Math.round(b), fx(0)); else px(Math.round(a) - 1, Math.round(b), fx(2)); }   // los pelos largos
    const hind = (dx, near) => {                                            // la pata de atrás: muslo grande y pie largo
      const f = bl + (near ? 0 : 0.25), bx = hx - 0.5 + dx, foot = sitting ? [bx + 3.4, 0] : [bx + f * 4.2, Math.min(0, hy + 5.4 + (Math.abs(f) > 0.7 ? -1.2 : 0))];
      limb(X(bx), Y(hy + 1), X(foot[0] - 1), Y(foot[1] - 1), sitting ? 3 : 2.4, 1.6, near ? col.base : K.back, near ? 0 : -1); R(X(foot[0]) - 2, Y(foot[1]) - 1, 4, 1, near ? paw : K.back);
    };
    const fore = (near) => {
      const hold = sitting && (c.got || S === 'eat'), f = fl2 + (near ? 0 : 0.3), to = hold ? [cx + 4.4, cy + 0.8 + (S === 'eat' && beat % 2 ? 0.5 : 0)] : sitting ? [cx + 2.6, cy + 3.4] : [cx + 1 + f * 4 + (key.includes('|9|') && near ? 1 : 0), Math.min(0, cy + 5.6 + (Math.abs(f) > 0.7 ? -1 : 0))];
      limb(X(cx + 0.8), Y(cy + 1), X(to[0]), Y(to[1]) - 1, 2, 1.2, near ? col.base : K.back, near ? 0 : -1); px(X(to[0]), Y(to[1]) - 1, paw); if (!sitting) px(X(to[0]) + 1, Y(to[1]) - 1, paw);
    };
    hind(0.8, false); fore(false);
    const r0 = kid ? 3.6 : 4.1, r1 = kid ? 2.9 : 3.1;
    flesh([[X(hx), Y(hy - breath * 0.4), r0], [X((hx + cx) / 2), Y((hy + cy) / 2 - 0.3 - (run && !leap ? (1 - str) * 1.3 : 0)), (r0 + r1) / 2], [X(cx), Y(cy), r1]], sitting ? { ...col, belly: col.base } : col, { fur });
    if (sitting) { voval(X((hx + cx) / 2 + 2.2), Y((hy + cy) / 2 + 0.6), 1.9, 4.2, BELLY); px(X(cx + 2), Y(cy - 1), BELLY); }   // de sentada muestra el pecho blanco
    hind(0, true);
    // la cabeza
    const dir = turn ? -1 : 1, hr = kid ? 3.3 : 3, ca = Math.cos(ka), sa = Math.sin(ka), at = (f, v) => [X(kx + (f * ca - v * sa) * dir), Y(ky + f * sa + v * ca)];
    limb(X(cx), Y(cy), X(kx - 0.4), Y(ky + 0.6), 4, 3.6, col.base);
    const ear = (f, near) => { const [a, b] = at(f, -2.6), ex = Math.round(a), ey = Math.round(b), tuft = cold ? 3 : 2; R(ex - 1, ey - 2, 2, 3, near ? col.base : K.back); if (near) px(ex, ey - 1, '#d89a80'); if (!kid) for (let k = 0; k < tuft; k++) px(ex - 1 - (k > 1 ? dir : 0), ey - 3 - k, K.tail[0]); };
    ear(0.9, false); voval(...at(0, 0), hr + 0.2, hr - 0.2, { base: col.base, back: K.back, belly: BELLY, backAt: -0.5, bellyAt: 0.5 }, { seam: true });
    const [mx, my] = at(hr + 0.1, 0.9); voval(mx, my, 1.7, 1.3, { base: col.base, belly: BELLY, bellyAt: 0.1 }); const [nx, ny] = at(hr + 1.5, 0.5); px(Math.round(nx), Math.round(ny), '#2a1614');
    if (open) px(Math.round(mx), Math.round(my) + 1, '#7a2e2e'); ear(-0.9, true);
    const [ex, ey] = at(0.9, -0.5).map(Math.round); if (c.dead || blink) R(ex, ey, 2, 1, K.back); else { R(ex, ey - 1, 2, 2, '#160e0c'); px(ex + (dir > 0 ? 0 : 1), ey - 1, '#f4f4f0'); px(ex, ey + 1, '#e8cfae'); }
    if (c.got) { if (S === 'eat' || sitting) food(X(cx + 5.2), Y(cy + (S === 'eat' ? -1.6 - (beat % 4 > 1 ? 0.6 : 0) : 0)), c.got); else food(nx + 1, ny + 1.4, c.got); }
    fore(true);
    if (S === 'eat' && !c.dead) for (let k = 0; k < 2; k++) if ((beat + k) % 3 === 0) px(X(cx + 4 + k * 2), Y(cy + 4 + k * 2), FOOD[c.got]?.[1] ?? '#c89a5c');   // las cáscaras que caen
  }, RIM);
  return { img, ax: ox, ay: oy, tilt: Math.abs(s.lean) < 0.03 ? 0 : s.lean };
}
// Lo que asoma por la boca del nido: la cabeza y las manitos en el borde.
export function squirrelPeek(c, s, t) {
  const W = 20, H = 18, coat = clamp(c.coat ?? 0, 0, 2), K = COATS[coat], look = Math.floor(t * 0.7 + s.q * 5) % 3 - 1, blink = frac(t * 0.3 + s.q) < 0.05, kid = (c.sz ?? 1) < 0.72;
  const img = bake(s, `peek|${coat}|${look}|${blink}|${kid}`, W, H, () => {
    const x = 10 + look, y = 11, e = kid ? 1 : 2; R(x - 4, y - 5, 2, 3, K.base); R(x + 2, y - 5, 2, 3, K.base); for (let k = 0; k < e; k++) { px(x - 4, y - 6 - k, K.tail[0]); px(x + 3, y - 6 - k, K.tail[0]); }
    voval(x, y, 4, 3.6, { base: K.base, back: K.back, belly: BELLY, backAt: -0.5, bellyAt: 0.35 }); R(x - 1, y + 1, 2, 1, '#2a1614');
    if (blink) { R(x - 3, y, 2, 1, K.back); R(x + 1, y, 2, 1, K.back); } else { R(x - 3, y - 1, 2, 2, '#160e0c'); R(x + 1, y - 1, 2, 2, '#160e0c'); px(x - 3, y - 1, '#f4f4f0'); px(x + 1, y - 1, '#f4f4f0'); }
    R(5, 14, 2, 1, PAW[coat]); R(13, 14, 2, 1, PAW[coat]);
  }, RIM);
  return { img, ax: 10, ay: 15, tilt: 0 };
}
