// La lagartija, armada por partes (critter-rig.js):
// · cuerpo largo y bajo, cabeza en cuña, patas que salen para los costados y dedos largos; la cola mide más que el resto y ondea al correr;
// · el color sale de cada una: parda, gris o verdosa, con manchitas irregulares y una franja oscura cortada en el costado. El macho lleva la panza y la
//   garganta anaranjadas y unas pintas azules al borde de la panza;
// · al sol se aplasta contra la piedra; en un duelo se para alta, infla la garganta y hace flexiones; en la grieta asoma solo la cabeza;
// · la cola que soltó (drawTails) queda en el suelo dando coletazos, y la que vuelve a crecer es más gris, más corta y lisa.
import { bake, clamp, frac, line, px, R, stepOn } from './rig-kit.js?v=829';
import { TILE } from './terrain-render.js?v=829';
import { hash } from '../core/rng.js';
import { cracksOf } from '../world/lizards.js';

// lomo, mancha, franja, borde claro, panza
const COATS = [['#8d6f4a', '#5c4430', '#4c3828', '#c9ad7c', '#e2d2ac'], ['#84806f', '#56524a', '#454139', '#bcb69c', '#dfdac4'], ['#74834a', '#4b5a30', '#424a2a', '#b8bd78', '#dfe0b0']];
const NEW_TAIL = '#8c867a', RIM = '#1f1812';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const lit = (h, l) => { const c = rgb(h), to = l > 0 ? [255, 248, 208] : [22, 18, 36], k = Math.abs(l) * (l > 0 ? 0.42 : 0.55); return hex(c.map((v, i) => v + (to[i] - v) * k)); };
const mix = (a, b, f) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * f)); };
export const coatOf = c => Math.floor((c.ph ?? 0) * 10) % 3;
const TAIL = 25;

export function lizardBody(c, s, t, o) {
  const W = 58, H = 27, ox = 35, oy = 20, S = c.dead ? 'still' : c.s, K = COATS[coatOf(c)], male = c.sex === 'M' && !c.young, kid = (c.sz ?? 1) < 0.6, r1 = v => Math.round(v * 2) / 2;
  const scale = S === 'up' || S === 'down', still = !c.dead && c._stiff, go = scale || (S === 'walk' && !still) || S === 'chase' || S === 'duel' || S === 'court', fast = S === 'chase' || (S === 'walk' && c.v > 0.1), moving = go && (scale || s.v > 0.02), row = stepOn(s, fast ? 15 : 11, 7);
  if (scale) s.ph += s.dt * 3;
  const show = S === 'duel' ? 1 : S === 'court' && c.sex === 'M' ? 0.6 : 0, flat = S === 'bask' ? 1 : 0, pump = S === 'duel' ? r1((Math.sin(t * 7 + s.q * 6) + 1) * 1.1) : 0, nod = S === 'court' && c.sex === 'M' ? r1(Math.sin(t * 9) * 1.4) : 0;
  const alert = still || S === 'still' && Math.sin(t * 0.7 + s.q * 9) > 0.2 ? 1 : 0, breath = r1(Math.sin(t * 2.2 + s.ph) * 0.4), beat = S === 'eat' ? Math.floor(t * 9) % 4 : 0, dig = S === 'dig' || S === 'nest' ? Math.floor(t * 8) % 4 : 0, den = S === 'den';
  const tail = Math.round((c.tail ?? 1) * 12) / 12, wag = r1(moving ? 0 : Math.sin(t * (show ? 5 : 0.8) + s.q * 6) * (show ? 1.6 : 0.6)), shut = !c.dead && (den ? c.slow || c._night : flat && Math.sin(t * 0.5 + s.q * 5) > 0.3), blink = shut || frac(t * 0.23 + s.q) < 0.03;
  // trepando va pegada a la corteza o a la piedra, y arriba del tronco se queda cabeza arriba
  const want = S === 'up' ? -1.35 : S === 'down' ? 1.3 : (c.z ?? 0) > 0.3 && !c.aloft ? (c._bark ? -1.35 : -0.34) : 0; s.lean = (s.lean ?? want) + (want - (s.lean ?? want)) * Math.min(1, s.dt * 7); const tilt = Math.abs(s.lean) < 0.04 ? 0 : Math.round(s.lean * 30) / 30;
  const key = [coatOf(c), c.sex, kid ? 1 : 0, S === 'walk' || scale ? 'w' : S, moving ? Math.round(frac(row) * 10) : 'q', show, pump, nod, alert, breath, beat, dig, tail, c.cut ? 1 : 0, wag, blink ? 1 : 0, S === 'eat' ? c.ate : ''].join('|');
  const img = bake(s, key, W, H, () => {
    const up = show * 3 + pump, low = flat ? 1.8 : 0, lift = moving ? 2.4 : 1.9, cy = oy - 2.9 - lift - up + low - breath * 0.2, ph = row * 6.283, wave = (f, a) => (moving ? Math.sin(ph - f * 5) * a : 0), ry = flat ? 2.5 : 2.8 + show * 0.7, rx = 8.4;
    const head = (hx, hy) => {                                            // la cabeza en cuña: hocico en punta, ojo con aro claro, boca larga
      const g = kid ? 0.9 : 1;
      for (let j = -3; j <= 3; j++) for (let i = -4; i <= 6; i++) { const top = -2.6 + Math.max(0, i) * 0.34 + (i < -2 ? 0.4 : 0), bot = 2.1 - Math.max(0, i) * 0.12; if (j < top * g || j > bot * g || (i === 6 && (j < 0 || j > 1))) continue; const jaw = j > 0.6; px(Math.round(hx + i), Math.round(hy + j), jaw ? lit(show && male ? '#e08a4a' : K[4], -0.05 - (j > 1 ? 0.15 : 0)) : lit(hash(i + 9, j + 9, 4) > 0.8 ? K[1] : K[0], 0.25 - j * 0.12)); }
      if (show) R(Math.round(hx - 3), Math.round(hy + 2), 5, 2, male ? '#e08a4a' : K[4]);   // la garganta inflada
      const e = [Math.round(hx + 1), Math.round(hy - 1)]; if (blink) R(e[0] - 1, e[1], 3, 1, lit(K[1], -0.2)); else { px(e[0] - 1, e[1], K[3]); px(e[0], e[1] - 1, K[3]); R(e[0], e[1], 2, 1, '#0f0c0a'); px(e[0], e[1], '#2a241c'); }
      px(Math.round(hx - 3), Math.round(hy), lit(K[1], -0.3));             // el oído
      if (S === 'eat') { const X = Math.round(hx + 6), Y = Math.round(hy + 1 + (beat % 2 ? 1 : -1)), col = c.ate === 'caterpillar' ? '#7aa84a' : c.ate === 'hopper' ? '#8a9a3c' : c.ate === 'maggot' ? '#efe4c4' : '#4a3628'; R(X, Y, 4, 2, col); px(X + 4, Y - 1, col); px(X + 2, Y + 2, col); }
    };
    if (den) { const hx = ox + 1.5, hy = oy - 2.4 - (blink ? 0 : breath * 0.4); for (let i = -7; i <= -3; i++) for (let j = -2; j <= 1; j++) px(Math.round(hx + i), Math.round(hy + j), lit(K[0], -0.2 - (-3 - i) * 0.22)); head(hx, hy); line(hx - 3, oy - 1, hx + 1, oy - 1, lit(K[0], -0.25), 1); return; }
    // la cola: gruesa en la base, en punta, y ondea de costado
    const n = Math.round(TAIL * tail * (c.cut ? 0.86 : 1)); let X = ox - rx + 1, Y = cy + 0.6 + wave(1, 0.5);
    if (n < 3) { px(Math.round(X - 1), Math.round(Y), '#a8574a'); px(Math.round(X - 1), Math.round(Y) - 1, lit(K[1], -0.2)); }
    for (let i = 0; i < n; i++) {
      const f = i / Math.max(8, n), w = Math.max(1, Math.round((4.4 - f * 4) * (kid ? 0.9 : 1))), fresh = c.cut && i > 1, col = fresh ? mix(NEW_TAIL, K[0], 0.2) : K[0], fleck = !fresh && w > 1 && hash(i, 3, 6) > 0.6;
      const drop = clamp((oy - w / 2 - Y) * 0.07, -0.3, 0.3), y = Y + wave(1 + f * 1.4, 1.1 + f * 1.8) + Math.sin(f * 3.6 + (show ? t * 4 : 0)) * wag * f; R(Math.round(X), Math.round(Math.min(y, oy) - w / 2), 1, w, lit(col, 0.2 - f * 0.2)); if (fleck) px(Math.round(X), Math.round(Math.min(y, oy) - w / 2) + (w > 2 ? 1 : 0), K[1]); if (w > 1) px(Math.round(X), Math.round(Math.min(y, oy) + w / 2 - 1), lit(col, -0.45)); X -= 1; Y += drop * (up ? 1.6 : 1);
    }
    // las patas: codo para afuera y dedos largos
    const leg = (x, off, near, fore) => {                                // se la ve un poco desde arriba: las de este lado pisan más abajo que el cuerpo; las del otro, asoman
      const u = frac(row + off), reach = fast ? 5 : 3.6, st = !moving ? (fore ? 0.35 : -0.35) : u < 0.55 ? 1 - u / 0.55 * 2 : (u - 0.55) / 0.45 * 2 - 1, li = !moving || u < 0.55 ? 0 : Math.sin((u - 0.55) / 0.45 * Math.PI) * 2.2, d = dig && fore ? (dig - 1.5) * 1.4 : 0;
      const X0 = ox + x, Y0 = cy + (near ? 1.2 : 0.6), X1 = X0 + st * reach + (fore ? 2.4 : -2) + d, Y1 = oy + (near ? 2 : -1.4) - li, col = lit(near ? K[0] : K[1], near ? 0.08 : -0.15), kx = (X0 + X1) / 2 + (fore ? -2 : 2.2), ky = (Y0 + Y1) / 2 - (show ? 0.4 : 1);
      line(X0, Y0, kx, ky, col, 2); line(kx, ky, X1, Y1 - 1, col, near ? 2 : 1); R(Math.round(X1) - 1, Math.round(Y1) - 1, 4, 1, lit(col, -0.2)); if (near) { px(Math.round(X1) + 2, Math.round(Y1) - 2, col); px(Math.round(X1) + 1, Math.round(Y1), lit(col, -0.2)); }
    };
    leg(-5, 0.5, false, false); leg(5.2, 0, false, true);
    for (let i = -Math.ceil(rx); i <= Math.ceil(rx); i++) {               // el cuerpo, columna por columna, con la onda de la corrida
      const u = i / rx; if (Math.abs(u) > 1.04) continue; const h = ry * (1 - 0.32 * Math.abs(u) ** 2.4) * (u < -0.7 ? 0.86 : 1), y0 = cy + wave(0.5 - u * 0.5, 0.7) - (show ? (u + 1) * 0.7 : alert && !moving ? Math.max(0, u) * 0.8 : 0);
      for (let j = Math.floor(-h); j <= Math.ceil(h); j++) { const v = j / h; if (Math.abs(v) > 1.05) continue; const spot = hash(i + 30, j + 12, 5) > 0.76, band = v > -0.12 && v < 0.34 && hash((i + 40) >> 1, 2, 8) > 0.24, edge = v < -0.12 && v > -0.42 && hash(i + 40, 7, 8) > 0.42, belly = v > 0.55;
        let col = belly ? (male ? '#d9935a' : K[4]) : band ? K[2] : edge ? K[3] : spot ? K[1] : K[0]; if (male && v > 0.34 && v < 0.75 && (i + 40) % 4 === 0) col = '#4a86b8'; px(Math.round(ox + i), Math.round(y0 + j), lit(col, clamp(-v * 0.5 + 0.06, -0.6, 0.6))); }
    }
    const hx = ox + rx + 2.4, hy = cy - 1 - (alert && !moving ? 1.4 : 0) - show * 1.4 - nod + wave(0, 0.5) + (flat ? 0.6 : 0) + (dig ? 1 : 0) + (S === 'eat' ? (beat % 2) * 1.4 : 0);
    line(ox + rx - 2, cy - 0.4, hx - 2, hy, K[0], 4); head(hx, hy);
    leg(-5.6, 0, true, false); leg(4.6, 0.5, true, true);
  }, RIM);
  return { img, ax: ox, ay: oy, tilt };
}

// ---- lo que queda en el suelo: las grietas donde viven y las colas que soltaron ----
const HOLE = ['#17110f', '#2a1f1a', '#4a382a', '#7a6248'];
export function drawCracks(ctx, grid, cam, vw, vh, size) {
  const t = TILE * cam.z, p = Math.max(0.5, size), box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  for (const [X, Y, kind] of cracksOf(grid)) {
    const x = cam.x + X * t, y = cam.y + Y * t; if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const seed = Math.floor(X * 16) + Math.floor(Y * 16) * 3;             // una rendija torcida, con el borde de abajo gastado de entrar y salir
    for (let i = -8; i <= 8; i++) { const h = Math.sqrt(Math.max(0, 1 - (i / 8.5) ** 2)), j = hash(i, seed, 5), top = 5.5 * h + j * 1.4; box(x + i * p, y - top * p, p * 1.02, top * p, HOLE[Math.abs(i) > 6 ? 1 : 0]); box(x + i * p, y - 0.4 * p, p * 1.02, (1 + j) * p, HOLE[2]); if (j > 0.55) box(x + i * p, y + (0.8 + j) * p, p, p, HOLE[kind === 'rock' ? 3 : 2]); }
  }
}
export function drawTails(ctx, grid, cam, vw, vh, size, timeMs) {
  const T = grid.critterState?.lizTails; if (!T?.length) return;
  const t = TILE * cam.z, now = (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0), u = Math.max(1, size);
  for (const q of T) {
    const x = cam.x + q.x * t, y = cam.y + q.y * t, age = now - q.at; if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const life = clamp(1 - age / 420, 0, 1), n = Math.round(TAIL * q.sz), dry = clamp(age / 1400, 0, 1), K = COATS[q.c ?? 0]; ctx.globalAlpha = age > 1400 ? 0.7 : 1;
    for (let i = 0; i < n; i++) { const f = i / n, w = 3.4 * (1 - f) + 0.8, a = Math.sin(age * 0.55 - f * 4.5) * life * 5 * Math.sin(f * 2.6 + 0.4) + Math.sin(f * 4 + q.x * 9) * 1.4; ctx.fillStyle = i < 2 ? '#a8574a' : mix(hash(i, 3, 6) > 0.72 ? K[1] : K[0], '#6a5c4c', dry * 0.6); ctx.fillRect(Math.round(x - (q.f ?? 1) * (i - n / 2) * size), Math.round(y + (a * 0.6 - w / 2) * size), Math.ceil(u), Math.max(1, Math.round(w * size))); }
  }
  ctx.globalAlpha = 1;
}
// El borde amarillo de la grieta elegida.
export function drawCrackPick(ctx, cam, X, Y, size) {
  const t = TILE * cam.z, x = cam.x + X * t, y = cam.y + Y * t, p = Math.max(1, Math.round(size)); ctx.fillStyle = '#f2c94c';
  for (let i = -10; i <= 10; i++) { const h = Math.sqrt(1 - (i / 10.5) ** 2) * 7; ctx.fillRect(Math.round(x + i * size), Math.round(y - h * size - p), Math.ceil(size), p); ctx.fillRect(Math.round(x + i * size), Math.round(y + 2.4 * size), Math.ceil(size), p); if (Math.abs(i) === 10) ctx.fillRect(Math.round(x + i * size), Math.round(y - h * size), p, Math.round((h + 2.4) * size)); }
}
