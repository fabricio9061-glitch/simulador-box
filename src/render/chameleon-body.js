// El camaleón, armado por partes (critter-rig.js), y su color:
// · en calma lleva los colores de donde está parado (GROUND: el suelo, la mata, la corteza; chameleons.js dice cuál en `on`). SKIN tiene la piel de
//   los ánimos que se imponen: el duelo, el cortejo, la preñez. Al cambiar, el dibujo mezcla la de antes con la nueva durante unos segundos, y el cambio corre de la cabeza a la cola, como en los de verdad;
// · cuerpo chato y alto, casco en la cabeza, crestita en el lomo, patas de pinza y la cola enroscada;
// · los ojos son torrecitas que miran cada una por su lado; al apuntar quedan fijas en el bicho;
// · la lengua se dibuja aparte (drawTongue), porque sale del cuadro. La rama donde está agarrado es de su árbol (in-trees.js).
import { bake, clamp, frac, line, px, R, stepOn } from './rig-kit.js?v=790';
import { hash } from '../core/rng.js';
import { BIOMES } from '../world/biomes.js';

// base, banda, mancha, panza, labio
const SKIN = {
  calm: ['#4e9a45', '#2f7f62', '#7cc06a', '#a9cf8a', '#cfe6b0'], calmF: ['#8f9a5a', '#7a7a4c', '#c79a72', '#cdc79a', '#e4dcb8'],
  blaze: ['#e8a828', '#d8432c', '#fff0b0', '#f6d25a', '#fff4d0'], blazeF: ['#b98a4a', '#7a3a2a', '#f0c890', '#e0b880', '#f4e0c0'],
  beaten: ['#5a4632', '#46362a', '#6e5840', '#7a6650', '#8a765e'], afraid: ['#38352c', '#24231f', '#b8a63c', '#54503e', '#7a745a'],
  gravid: ['#33241f', '#e07a34', '#4a332a', '#6a4836', '#e8a060'], rosy: ['#dc9482', '#c87468', '#f4c4b0', '#f0c0a8', '#fbe0d0'],
  pale: ['#b8c89a', '#a4b688', '#cdd8b4', '#d6dfc0', '#e6ecd6'], dusky: ['#3f5a38', '#2f4430', '#5a7048', '#6c7c58', '#8a9870'],
  keen: ['#5cb848', '#2f9a7a', '#b8e070', '#c4e498', '#e4f4c0'], kid: ['#8a7a5c', '#6e6048', '#a89874', '#b8aa88', '#ccc0a0'],
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), RGB = {}; for (const [k, v] of Object.entries(SKIN)) RGB[k] = v.map(rgb);
const hex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''), blend = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
// De qué color es cada lugar donde puede estar. La nieve y la roca, como se ven en ground.js.
const GROUND = { ...Object.fromEntries(BIOMES.map(b => [b.id, rgb(b.color)])), frost: [222, 231, 243], mountain: [112, 109, 116], bush: rgb('#3f8a3c'), tree: rgb('#7c5a3e'), ash: [58, 52, 52] };
const cover = g => [blend(g, [30, 26, 30], 0.06), blend(g, [40, 32, 36], 0.3), blend(g, [255, 250, 225], 0.24), blend(g, [255, 250, 225], 0.3), blend(g, [255, 250, 225], 0.42)], COVER = {}; for (const k in GROUND) COVER[k] = cover(GROUND[k]);
// Cuánto deja ver de su ánimo sobre el color del lugar: [cuánto de SKIN, luz de más o de menos].
const MOOD = { calm: [0, 0], calmF: [0, 0.05], keen: [0, 0.12], kid: [0, 0.06], pale: [0, 0.24], dusky: [0, -0.34], afraid: [0, -0.12], beaten: [0.25, -0.42], gravid: [0.38, 0] };
const SKINS = new Map();
function skinOf(tone, sex, on) {
  const own = (sex === 'F' && RGB[tone + 'F']) || RGB[tone] || RGB.calm, m = MOOD[tone], g = COVER[on]; if (!m || !g) return own;
  const key = tone + sex + on; let k = SKINS.get(key); if (!k) SKINS.set(key, k = g.map((c, i) => { const v = blend(c, own[i], m[0]); return m[1] > 0 ? blend(v, [255, 250, 225], m[1]) : blend(v, [24, 20, 28], -m[1]); }));
  return k;
}
const lit = (c, l) => hex(l > 0 ? blend(c, [255, 250, 215], l * 0.42) : blend(c, [18, 16, 34], -l * 0.55));
const TURN = 70;                                          // TURN: cuántos ticks tarda en cambiar del todo
// Cuánto cambió ya la piel a la altura f del cuerpo (0 la nariz, 1 la cola): la cabeza va primero.
const turned = (k, f) => clamp(k * 1.7 - f * 0.7, 0, 1);

export function chameleonBody(c, s, t, o) {
  const W = 72, H = 56, ox = 41, oy = 38, S = c.dead ? 'still' : c.s, up = (c.z ?? 0) > 0.3 || S === 'up' || S === 'down', scale = S === 'up' || S === 'down', cl = scale ? c.cl ?? 0 : 0, trunk = cl && cl !== 3 && cl !== 4, walk = scale || S === 'walk' && !c._stiff, r1 = v => Math.round(v * 2) / 2, now = c._now ?? 0;
  const k = c.dead ? 1 : Math.round(clamp((now - (c.toneAt ?? -1e9)) / TURN, 0, 1) * 10) / 10, A = skinOf(c.tone0 ?? c.tone, c.sex, c.on0 ?? c.on), B = skinOf(c.tone ?? 'calm', c.sex, c.on), P = (i, f) => blend(A[i], B[i], turned(k, f));
  // trepando: el cuerpo gira de a poco hasta quedar parado contra el tronco (en una mata, inclinado); las patas se mueven según lo que subió
  if (scale) s.step = Math.hypot(s.step, s.vz * s.dt * 32 / (o?.size ?? 1));
  const slow = clamp((c.rz ?? c.z ?? 0) / 0.2, 0, 1), want = !scale ? 0 : !cl ? (S === 'up' ? -0.85 : 0.75) : cl === 1 ? -1.45 * slow : cl === 2 ? -1.45 : cl === 5 ? 1.45 : cl === 6 ? 1.45 * slow : (cl === 3 ? -0.7 : 0.7) * clamp((0.62 - (c.rz ?? c.z)) / 0.2, 0, 1) ** 0.5;   // por la rama, inclinado como ella
  s.lean = (s.lean ?? want) + (want - (s.lean ?? want)) * Math.min(1, s.dt * 4); const tilt = Math.abs(s.lean) < 0.04 ? 0 : Math.round(s.lean * 30) / 30, hold = Math.min(1, Math.abs(s.lean) / 1.2);
  const big = S === 'display' ? 1 : S === 'court' && c.sex === 'M' ? 0.7 : S === 'bask' ? 0.5 : 0, row = stepOn(s, 9), sleep = S === 'sleep', gape = S === 'display' || (c.fearAt != null && now - c.fearAt < 90 && !c.dead);
  const sway = r1(scale ? Math.sin(row * 6.283) * 0.7 : walk ? Math.sin(t * 5) * 0.9 : S === 'court' ? Math.sin(t * 6) * 1.2 : Math.sin(t * 0.9 + s.q * 6) * 0.4), breath = r1(Math.sin(t * 1.6 + s.ph) * 0.35), curl = sleep || !walk ? 1 : 0.55, wrap = trunk || hold > 0.5;   // wrap: la cola abraza el tronco
  const aim = S === 'aim' || S === 'tongue', eye = q => (aim ? [1, 0] : sleep ? null : [Math.round(Math.sin(Math.floor(t * 0.7 + q * 3.1 + s.q * 9) * 12.9) * 1.4), Math.round(Math.cos(Math.floor(t * 0.9 + q * 5.3 + s.q * 4) * 7.7) * 1.4)]), e1 = eye(0), e2 = eye(1);
  const key = [wrap ? 'w' : '', Math.round(hold * 3), c.tone0, c.tone, c.on0, c.on, c.sex, k, big, gape ? 1 : 0, walk ? Math.round(frac(row) * 8) : up ? 'u' : 'g', sway, breath, curl, S === 'eat' ? Math.floor(t * 6) % 3 : 0, S === 'tongue' ? 1 : 0, S === 'dig' ? Math.floor(t * 7) % 4 : 0, e1, e2].join('|');
  const img = bake(s, key, W, H, () => {
    const cx = ox - 1 + sway * 0.5, cy = oy - 10.4 + hold * 2 - big * 0.8, rx = 10.5, ry = 5.4 + big * 1.9 + breath * 0.4;
    // la cola: sale del anca y se enrosca para abajo
    let a = Math.PI * (wrap ? 1.16 : 0.98), X = cx - rx + 1.5, Y = cy + 1.2; const n = 46;
    for (let i = 0; i < n; i++) { const f = i / n, w = Math.max(1, Math.round(3.6 * (1 - f))), col = Math.floor(i / 4) % 2 ? P(1, 1) : P(0, 1); R(Math.round(X), Math.round(Y - w / 2), Math.max(1, w - 1), w, lit(col, 0.25 - f * 0.4)); X += Math.cos(a) * 0.82; Y -= Math.sin(a) * 0.82; a += wrap ? (f < 0.3 ? -0.035 : (f - 0.3) * 0.5 + Math.sin(row * 6.283) * 0.012) : (0.06 + f * f * 0.42) * curl * (up ? 1 : 0.9); }   // trepando va derecha por la corteza y la punta da la vuelta: es su ancla
    const leg = (x, off, near) => {                                       // pata flaca, con codo y pinza
      const u = frac(row + off), st = !walk ? 0 : u < 0.6 ? 1 - u / 0.6 * 2 : (u - 0.6) / 0.4 * 2 - 1, li = !walk || u < 0.6 ? 0 : Math.sin((u - 0.6) / 0.4 * Math.PI) * 2.6, dig = S === 'dig' && x > 0 ? (Math.floor(t * 7) % 4) - 1.5 : 0, X0 = ox + x + sway * 0.4, X1 = ox + x + st * (3 + hold * 1.6) + dig, Y1 = oy - (near ? 0 : 1) - li, col = lit(P(near ? 0 : 1, 0.5), near ? 0.1 : -0.35), kx = (X0 + X1) / 2 + (x > 0 ? 2.4 : -2.4);
      line(X0, cy + 2, kx, oy - 5 - li * 0.6, col, 2); line(kx, oy - 5 - li * 0.6, X1, Y1 - 1.4, col, 2); R(Math.round(X1) - 2, Math.round(Y1) - 1, 2, 2, col); R(Math.round(X1) + 1, Math.round(Y1) - 1, 2, 2, col);
    };
    leg(-5.5, 0.5, false); leg(6, 0, false);
    // el cuerpo: bandas verticales, una raya clara al costado y puntitos
    for (let j = Math.floor(-ry - 1); j <= ry + 1; j++) for (let i = -Math.ceil(rx); i <= rx; i++) {
      const u = i / rx, v = j / (ry * (1 - 0.14 * u * u + (j < 0 ? 0.08 * Math.cos(u * 2) : 0))); if (u * u + v * v > 1) continue;
      const f = 0.62 - u * 0.36, band = Math.sin(i * 0.92 + v * 1.1) > 0.35, side = v > -0.12 && v < 0.12 && Math.abs(u) < 0.82, dot = hash(i + 40, j + 40, 7) > 0.88;
      const col = v > 0.62 ? P(3, f) : side ? P(3, f) : dot ? P(2, f) : band ? P(1, f) : P(0, f); px(Math.round(cx + i), Math.round(cy + j), lit(col, clamp(-v * 0.62 + 0.04 - Math.max(0, u * u + v * v - 0.8) * 0.8, -1, 1)));
    }
    for (let i = -8; i <= 7; i += 2) { const u = i / rx, y = cy - ry * Math.sqrt(1 - u * u) * 1.04; px(Math.round(cx + i), Math.round(y - 0.6), lit(P(4, 0.62 - u * 0.36), -0.05)); }   // la crestita del lomo
    // la cabeza: hocico en punta, casco para atrás
    const hx = cx + 12.2, hy = cy - 1.6 + (S === 'eat' ? Math.floor(t * 6) % 3 * 0.4 : 0);
    for (let j = -11; j <= 6; j++) for (let i = -8; i <= 9; i++) {
const top = i < -5 ? -7.6 + (-5 - i) * 2.2 : i < 3 ? -7.6 + (i + 5) * 0.42 : -4.2 + (i - 3) ** 2 * 0.2, low = 4 - Math.max(0, i - 3) ** 2 * 0.13 - Math.max(0, -3 - i) * 0.9; if (j < top || j > low || i > 7.6) continue;
      const jaw = j > 1.2 + i * 0.02, col = jaw ? P(3, 0) : j < top + 2 ? P(2, 0) : (i + j * 2 + 40) % 7 < 2 ? P(1, 0) : P(0, 0); px(Math.round(hx + i), Math.round(hy + j), lit(col, clamp(-j * 0.07 - 0.02 - (jaw ? 0.25 : 0), -0.7, 0.6)));
    }
    if (gape || S === 'tongue') { for (let i = 0; i < 7; i++) { px(Math.round(hx + 1 + i), Math.round(hy + 1), '#8a2834'); if (i > 1) px(Math.round(hx + 1 + i), Math.round(hy + 2), '#e88a8a'); } R(Math.round(hx + 2), Math.round(hy + 3), 5, 1, lit(P(3, 0), -0.1)); } else line(hx - 1, hy + 2, hx + 7, hy + 1.2, lit(P(1, 0), -0.55), 1);
    const ex = hx + 1.2, ey = hy - 1.6;                                    // el ojo: la torrecita y la pupila; el del otro lado asoma por arriba
    R(Math.round(ex), Math.round(ey - 4), 4, 2, lit(P(1, 0), -0.1)); if (e2) px(Math.round(ex + 1 + (e2[0] > 0 ? 1 : 0)), Math.round(ey - 4 + (e2[1] > 0 ? 1 : 0)), '#0e0c0a');
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = i * i + j * j; if (d < 10.5) px(Math.round(ex + i), Math.round(ey + j), d > 6 ? lit(P(1, 0), -0.35 - j * 0.06) : lit(P(j < 0 ? 4 : 2, 0), -(i + j) * 0.12 - 0.05)); }
    if (e1) { const a1 = Math.round(ex + e1[0]), b1 = Math.round(ey + e1[1]); px(a1, b1, '#0e0c0a'); px(a1 - 1, b1, '#0e0c0a'); px(a1, b1 - 1, '#3a3428'); } else line(ex - 1.5, ey, ex + 1.5, ey, '#2a241c', 1);
    leg(-7, 0, true); leg(4.5, 0.5, true);
  }, hex(blend(P(0, 0.5), [16, 18, 18], 0.74)));
  return { img, ax: ox, ay: oy, tilt };
}
// La lengua: sale de golpe y vuelve con el bicho en la punta. (x, y): el pie del camaleón; (tx, ty): adónde apuntó.
export function drawTongue(ctx, c, x, y, S, face, tx, ty) {
  const f = c.t > 5 ? (9 - c.t + 1) / 4 : c.t / 5, x0 = x + face * 18 * S, y0 = y - 10 * S, X = x0 + (tx - x0) * clamp(f, 0, 1), Y = y0 + (ty - y0) * clamp(f, 0, 1), n = Math.max(2, Math.ceil(Math.hypot(X - x0, Y - y0) / S)), u = Math.max(1, Math.round(S));
  for (let i = 0; i <= n; i++) { const q = i / n; ctx.fillStyle = q > 0.86 ? '#f0a0a4' : '#c85a68'; const w = q > 0.86 ? 3 * u : 2 * u; ctx.fillRect(Math.round(x0 + (X - x0) * q - w / 2), Math.round(y0 + (Y - y0) * q - w / 2 + Math.sin(q * 3.1) * S * 1.5), w, w); }
  if (c.got && c.t <= 5) { ctx.fillStyle = '#1e1a18'; ctx.fillRect(Math.round(X - 2 * u), Math.round(Y - u), 4 * u, 2 * u); ctx.fillStyle = '#d8dce0'; ctx.fillRect(Math.round(X - u), Math.round(Y - 2 * u), 2 * u, u); }
}
