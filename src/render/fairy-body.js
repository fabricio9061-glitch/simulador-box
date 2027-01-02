// Las hadas (world/fairies.js): una persona de la mitad del alto de un aldeano, descalza, con vestido de hojas o de pétalos.
// · Como en las leyendas viejas, paradas, bailando o dormidas no tienen alas. Cuando vuelan les salen cuatro alas de luz, que se abren de a poco y se apagan al posarse.
// · Cada una tiene su color de vestido (tint) y de pelo (coat). Los varones llevan gorro rojo y túnica, como los de los cuentos irlandeses.
// · La que se hizo invisible se ve apenas (fairySeen), para que quien juega no la pierda.
// Las poses no saltan de una a la otra: cada parte va hacia donde le toca (s.P). Todo mira a la derecha, en puntos propios.
import { TILE } from './terrain-render.js?v=917';
import { clamp, frac, line, px, R, bake } from './rig-kit.js?v=917';
import { flesh, limb, voval } from './flesh.js?v=917';

const DRESS = [['#5e9a48', '#3f7438', '#a8d070'], ['#cf6f9c', '#a04c7c', '#f2b0c8'], ['#6a8fd0', '#4a68a8', '#b0d0f0'], ['#d09a3c', '#a06e2c', '#f0d078'], ['#8a6cc0', '#644a98', '#c4acea']];
const HAIR = [['#8a5230', '#b87a44'], ['#e0b050', '#f6dc8c'], ['#c0502c', '#e8804a'], ['#3e3038', '#66505c'], ['#d8d4e4', '#f8f6ff']], SKIN = ['#f0c8a4', '#dca880', '#c08a60'], CAP = ['#b83a34', '#e06a54'];
const WING = ['#e8f6ff', '#c4e4f8', '#a8c8f0', '#f4e0fa'], GLOW = [[1, 0.86, 0.6], [1, 0.72, 0.86], [0.66, 0.86, 1], [1, 0.84, 0.5], [0.84, 0.74, 1]];
// [cadera x, y, pecho x, y, cabeza x, y, mano de adelante x, y, mano de atrás x, y, pie de adelante x, y, pie de atrás x, y]
const P0 = {
  stand: [0, -6, 0.2, -9.6, 0.6, -13.6, 2.6, -6.4, -2.2, -6.4, 1.2, 0, -1, 0],
  hover: [-0.6, -6, 0.4, -9.4, 1.2, -13.2, 3.8, -7.4, -2.4, -6.6, -1.8, -0.8, -3.2, -1.6],
  fly: [-2, -6.4, 1, -8.8, 3.6, -11.8, 5.2, -7.4, 3.2, -6, -6, -4.4, -6.8, -3.2],
  sit: [0, -2.4, 0.2, -6, 0.6, -10, 2.2, -2.2, -2, -1.6, 3, 2.2, 1.6, 2.6],
  sleep: [3, -2, -0.6, -2.4, -4.2, -2.6, -3.2, -0.8, -2.4, -0.6, 6.4, -0.6, 5.4, -0.4],
  sip: [-0.6, -5, 1.2, -7.6, 3.2, -10.2, 4.6, -6.4, 3, -6, -2, -0.4, -3.2, -1.2],
  gift: [-0.6, -3, 0.2, -6.4, 1, -10.2, 4, -5.2, 3.2, -4.6, 2.4, -0.4, 1, 0],
  mend: [-0.6, -6, 0.6, -9.2, 1.8, -12.8, 5.6, -8.2, 5, -6.8, -1.8, -0.8, -3.2, -1.6],
};
const AIRY = new Set(['fly', 'hover', 'sip', 'mend', 'tangle', 'bite']);
export function fairyBody(c, s, t) {
  const W = 40, H = 36, ox = 19, oy = 28, S = c.dead ? 'sleep' : c.s, man = c.sex === 'M', D = DRESS[clamp(c.tint ?? 0, 0, 4)], K = HAIR[clamp(c.coat ?? 0, 0, 4)], sk = SKIN[Math.floor((c.ph ?? 0) * 7) % 3], dt = Math.min(0.1, s.dt || 0.016);
  const dance = S === 'dance', air = !c.dead && AIRY.has(S) && !(S === 'bite' && c.z < 0.1), T = [...(P0[dance ? 'stand' : S === 'tangle' ? 'mend' : S === 'bite' ? 'sip' : S] ?? P0.hover)];
  if (c.mad?.z) T[6] = 5, T[7] = -9;
  if (dance) { const a = t * 6.5 + s.q * 6, k = Math.sin(a); T[6] = 4.6; T[7] = -11.5 + k * 1.6; T[8] = -4.2; T[9] = -11.5 - k * 1.6; T[10] = 1.4 + Math.max(0, k) * 1.8; T[11] = -Math.max(0, k) * 2.2; T[12] = -1.2 - Math.max(0, -k) * 1.8; T[13] = -Math.max(0, -k) * 2.2; T[4] += k * 0.5; }
  if (S === 'sit') { const k = Math.sin(t * 2 + s.q * 5) * 0.8; T[10] += k; T[12] -= k; }
  if (S === 'mend' || S === 'tangle') { const k = Math.sin(t * (S === 'mend' ? 4 : 11)) * 0.9; T[7] += k; T[9] -= k; }
  if (S === 'gift' || S === 'bite') { const k = Math.sin(t * 5) > 0 ? 1 : 0; T[6] -= k * 1.4; T[7] -= k * 3; }
  const P = (s.P ??= [...T]); for (let i = 0; i < 14; i++) P[i] += (T[i] - P[i]) * Math.min(1, dt * (dance ? 20 : 11));
  const Q = P.map(v => Math.round(v * 2) / 2), open = (s.open = clamp((s.open ?? (air ? 1 : 0)) + (air ? dt * 4 : -dt * 3), 0, 1)), flap = open > 0.1 ? Math.round(Math.sin(t * (S === 'fly' ? 46 : 32) + s.q * 9) * 1.4) : 0, op = Math.round(open * 4) / 4;
  const shut = S === 'sleep' || frac(t * 0.21 + s.q) < 0.03, sway = Math.round(Math.sin(t * (dance ? 6.5 : 2.2) + s.q * 4) * (dance ? 1.4 : 0.6)), breath = Math.sin(t * 2.6 + s.q * 5) > 0 ? 0.4 : 0, lit = S === 'mend' ? Math.floor(t * 8) % 3 : -1;
  const img = bake(s, [Q.join(), c.tint, c.coat, sk, man, op, flap, shut, sway, breath, lit, c.dead ? 1 : 0].join('|'), W, H, () => {
    const X = v => ox + v, Y = v => oy + v, [hx, hy, cx, cy, kx, ky, ax, ay, bx, by, fx, fy, gx, gy] = Q, lying = S === 'sleep' && Math.abs(cy - hy) < 1.5 && cy > -5;
    if (op > 0) {                                                          // las alas: dos grandes para arriba y atrás, dos chicas abajo
      const wing = (dx, up, L, w, a, b) => { const px0 = X(cx - 1.2), py0 = Y(cy + 0.6), tx = px0 + dx * op, ty = py0 - up * op; flesh([[px0, py0, 0.7], [(px0 + tx) / 2, (py0 + ty) / 2 - 0.6, w * op], [tx, ty, w * 0.7 * op]], { base: a }, { plain: true, bias: 0.3 }); line(px0, py0, tx, ty, b); };
      wing(-3.4 + flap * 0.6, 7.6 + flap, 0, 1.9, WING[2], WING[1]); wing(-5.2, -2.2 + flap * 0.6, 0, 1.4, WING[3], WING[2]); wing(-7.2, 5.6 - flap, 0, 2.3, WING[1], WING[0]);
    }
    const leg = (x, y, n) => { const a = X(hx + (n ? 0.5 : -0.5)), b = Y(hy + 0.5); line(a, b, X(x), Y(y) - 1, n ? sk : '#b88862', 1); R(X(x), Y(y) - 1, 2, 1, n ? sk : '#b88862'); };
    leg(gx, gy, false);
    limb(X(cx - 0.6), Y(cy), X(bx), Y(by), 1.2, 1, '#c89870');
    if (!man) { const n = 5; for (let k = 0; k < n; k++) { const u = k / (n - 1), x = kx - 1.8 - u * (lying ? 2.4 : 1.1) - (air ? u * 1.8 : 0) + sway * u * 0.5, y = ky + (lying ? 0.6 + u * 1.6 : 0.4 + u * 5); voval(X(x), Y(y), 1.5 - u * 0.5, 1.5, { base: K[0], back: K[1], backAt: -0.1 }); } }
    // el vestido: angosto en el pecho y abierto abajo, con el borde en puntas de hoja
    const wide = man ? 2.1 : 2.8, ex = hx + (lying ? 2.4 : air && S === 'fly' ? -1.6 : sway * 0.3), ey = hy + (lying ? 0.3 : man ? 0.4 : 0.9);
    flesh([[X(cx), Y(cy - breath), 1.7], [X((cx + hx) / 2), Y((cy + hy) / 2), 1.8], [X(ex), Y(ey), wide]], { base: D[0], back: D[2], belly: D[1], backAt: -0.55, bellyAt: 0.45 });
    for (let k = -1; k <= 1; k++) { const x = lying ? X(ex + wide) : X(ex + k * 2), y = lying ? Y(ey + k * 1.6) : Y(ey + wide - 0.6); px(Math.round(x), Math.round(y), k ? D[0] : D[2]); }
    line(X(cx - 1.2), Y((cy * 1.2 + hy) / 2.2), X(cx + 1.4), Y((cy * 1.2 + hy) / 2.2), man ? '#6a4428' : D[2]);   // el lazo de la cintura
    leg(fx, fy, true);
    // la cabeza
    voval(X(kx), Y(ky), 2.9, 2.8, { base: sk, back: K[0], backAt: -0.25 });
    const hair = (a, b, w, h, q) => R(Math.round(X(kx + a)), Math.round(Y(ky + b)), w, h, q);
    hair(-3, -2, 2, 4, K[0]); hair(-2, -3, 4, 2, K[0]); hair(-1, -3, 3, 1, K[1]); hair(2, -2, 1, 1, K[0]);
    if (man) { flesh([[X(kx - 0.3), Y(ky - 2.4), 2.5], [X(kx - 1.2), Y(ky - 4.6), 1.5], [X(kx - 2.8 - (air ? 1 : 0)), Y(ky - 6), 0.7]], { base: CAP[0], back: CAP[1], backAt: -0.2 }); } else { px(Math.round(X(kx + 1)), Math.round(Y(ky - 3)), D[2]); px(Math.round(X(kx - 1)), Math.round(Y(ky - 4)), '#fff2d8'); px(Math.round(X(kx - 2)), Math.round(Y(ky - 3)), D[2]); }   // ella, una corona de flores
    px(Math.round(X(kx - 0.6)), Math.round(Y(ky + 0.3)), '#e0a880'); px(Math.round(X(kx - 1.6)), Math.round(Y(ky - 0.4)), sk);   // la oreja en punta
    const ey0 = Math.round(Y(ky)), ex0 = Math.round(X(kx + 0.7)); if (shut || c.dead) R(ex0, ey0, 2, 1, '#8a5a44'); else { R(ex0, ey0 - 1, 1, 2, '#2a2030'); px(ex0 + 1, ey0 - 1, '#f6f2ea'); px(Math.round(X(kx + 2)), ey0 + 1, '#e88c80'); }
    limb(X(cx + 0.5), Y(cy + 0.2), X(ax), Y(ay), 1.2, 1, sk);
    if (lit >= 0) { px(Math.round(X(ax + 1)), Math.round(Y(ay - lit)), '#fff6c8'); px(Math.round(X(ax + 2)), Math.round(Y(ay + 1 - lit)), '#ffe08a'); }
    if (S === 'gift' || S === 'bite') px(Math.round(X(ax + 1)), Math.round(Y(ay)), '#f0e0c0');
  });
  const want = S === 'fly' ? 0.12 : 0; s.lean = (s.lean ?? want) + (want - (s.lean ?? want)) * Math.min(1, dt * 8);
  return { img, ax: ox, ay: oy, tilt: c.dead ? 0 : Math.round(s.lean * 20) / 20 };
}
// Cuánto se la ve: entera, o apenas si se hizo invisible. Cambia de a poco.
const eased = new WeakMap();
export function fairySeen(c, tick, ms) {
  const want = (c.hush ?? 0) > tick && !c.dead ? 0.26 : 1, E = eased.get(c) ?? { v: want, ms }, d = clamp((ms - E.ms) / 500, 0, 1); E.v += clamp(want - E.v, -d, d); E.ms = ms; eased.set(c, E); return E.v;
}
// De noche brillan: un resplandor chico del color de cada una; las que bailan, más.
export function fairyLights(grid, ms, f = 1) {
  const L = []; for (const c of grid.critters ?? []) { if (c.k !== 'fairy' || c.gone || c.s === 'sleep') continue; const u = fairySeen(c, grid.tickNow ?? 0, ms), k = f * (c.s === 'dance' ? 1 : 0.85) * (u - 0.2) * (1 + Math.sin(ms / 260 + (c.ph ?? 0) * 5) * 0.12); if (k > 0.02) L.push([c.rx ?? c.x, (c.ry ?? c.y) - (c.rz ?? c.z ?? 0) - 0.25, 1.2, k, GLOW[clamp(c.tint ?? 0, 0, 4)]]); }
  return L;
}
// La carne que le dejan al dragón para que no baje (world/dragon-folk.js): un montón sobre hojas, que se achica a medida que come.
export function drawDragonGifts(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, p = Math.max(1, t / 32);
  for (const g of grid.dragonGifts ?? []) {
    const x = Math.round(cam.x + g.x * t), y = Math.round(cam.y + g.y * t); if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * p), Math.round(y + b * p), Math.ceil(w * p), Math.ceil(h * p)); };
    r(-8, 0, 17, 1, 'rgba(20,24,16,0.25)'); r(-8, -2, 16, 2, '#4f7c3a'); r(-6, -3, 12, 1, '#6f9c4c');
    for (const [a, b] of [[-6, -6], [1, -6], [-3, -8], [-2, -5]].slice(0, g.n)) { r(a, b, 6, 4, '#8f2f2c'); r(a, b, 6, 1, '#c65a4e'); r(a + 1, b + 1, 2, 1, '#e8b0a0'); r(a + 5, b + 1, 1, 2, '#f0e4cc'); }
  }
}
// Lo que les dejó la gente, en el pasto: un cuenco de leche, un pan, un tarro de miel o bayas en una hoja. Comido, queda el cuenco vacío o las migas.
export function drawFairyGifts(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, p = Math.max(1, t / 32);
  for (const g of grid.fairyGifts ?? []) {
    const x = Math.round(cam.x + g.x * t), y = Math.round(cam.y + g.y * t); if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * p), Math.round(y + b * p), Math.ceil(w * p), Math.ceil(h * p)); }, full = g.n > 0;
    r(-5, 0, 11, 1, 'rgba(20,24,16,0.25)');
    if (g.k === 'milk') { r(-4, -3, 8, 2, '#8a5638'); r(-3, -1, 6, 1, '#6a3e2a'); r(-4, -4, 8, 1, '#b87a50'); r(-3, -4, 6, 1, full ? '#f8f4ea' : '#5a3424'); if (full) r(-2, -4, 2, 1, '#ffffff'); }
    else if (g.k === 'honey') { r(-3, -5, 6, 5, '#a8683c'); r(-3, -5, 1, 5, '#7a4628'); r(1, -4, 1, 3, '#d09460'); r(-3, -6, 6, 1, full ? '#f0b030' : '#4a2c1c'); if (full) { r(2, -5, 1, 2, '#f0b030'); r(-1, -6, 2, 1, '#ffe08a'); } }
    else if (g.k === 'bread') { if (full) { r(-4, -3, 8, 3, '#b87438'); r(-3, -4, 6, 1, '#d89a54'); r(-4, -1, 8, 1, '#8a5028'); r(-2, -4, 1, 2, '#f0c888'); r(1, -4, 1, 2, '#f0c888'); } else { r(-2, -1, 1, 1, '#d89a54'); r(1, -1, 1, 1, '#b87438'); r(3, 0, 1, 1, '#d89a54'); } }
    else { r(-4, -2, 9, 2, '#5a8a40'); r(-3, -2, 7, 1, '#7cac54'); if (full) { r(-2, -4, 2, 2, '#b83a54'); r(1, -4, 2, 2, '#c84a60'); r(-1, -5, 2, 2, '#d8607a'); r(-1, -5, 1, 1, '#f4a8b4'); } }
  }
}
