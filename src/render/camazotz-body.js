// Camazotz (world/camazotz.js): el murciélago que mutó, siempre de frente. De los de verdad: las orejas enormes, la hoja de la nariz, el collar de pelo, los dedos larguísimos que
// sostienen la piel del ala y el pulgar con uña, con el que camina en el suelo apoyado en las muñecas (como el vampiro). Todo sale de los mismos huesos:
// · volando, en picada o con alguien en las patas · colgado cabeza abajo, envuelto en las alas · en el suelo, agazapado · chillando con las alas abiertas · muerto.
import { bake, R, line, blink, clamp, stepOn, TAU } from './rig-kit.js?v=842';
import { flesh, limb, voval } from './flesh.js?v=842';
import { mix, shade } from './body.js?v=842';
import { web } from './dragon-body.js?v=842';
import { stature } from '../world/mutagen.js?v=842';
import { bitePhase, fed } from './zombie-acts.js?v=842';

const W = 200, H = 156, X = 100, G = 146;
const HUES = [['#6b4a3e', '#4b3233', '#a87a5c', '#5a2f3c'], ['#5d4c4a', '#3f3338', '#9a857a', '#4e3044'], ['#7a4a34', '#553026', '#c0895a', '#672f36']];
const coat = ([fur, back, ruff, skin], z) => { const f = c => (z ? mix(c, '#6d7350', 0.55) : c); return { fur: f(fur), back: f(back), ruff: f(ruff), skin: f(skin), bone: f(mix(skin, '#c89a86', 0.45)), nose: f('#b8776c'), ear: f('#8a5450'), claw: '#efe4cc', vein: z ? '#8a9a5a' : '#c65aa6', eye: z ? '#e6ecb4' : '#ff7ad0', rot: z }; };
const COATS = HUES.map(h => coat(h, 0)), ROT = HUES.map(h => coat(h, 1));
const lerp = (a, b, k) => a + (b - a) * k, soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// Un ala. S hombro, L codo, K muñeca, T las cuatro puntas (la primera es la del borde de adelante), A dónde se pega abajo (la pata).
function wing(S, L, K, T, A, C, k, dim) {
  const skin = dim ? shade(C.skin, 0.72) : C.skin, bone = dim ? shade(C.bone, 0.75) : C.bone;
  web(L, S, A, skin, 0.1); web(L, A, T[3], skin, 0.22); web(K, L, T[3], skin, 0);
  for (let i = 2; i >= 0; i--) web(K, T[i], T[i + 1], skin, 0.3);
  web(L, S, K, shade(skin, 1.08), 0.12);
  if (!dim && k > 0.45) for (const [a, b, u] of [[T[1], T[2], 0.62], [T[2], T[3], 0.5], [T[0], T[1], 0.55]]) { const x = lerp(K[0], (a[0] + b[0]) / 2, u), y = lerp(K[1], (a[1] + b[1]) / 2, u); line(lerp(K[0], x, 0.45), lerp(K[1], y, 0.45), x, y, C.vein, 1); }   // las venas del Mutágeno
  if (C.rot && !dim) { const m = [(K[0] + T[1][0] + T[2][0]) / 3, (K[1] + T[1][1] + T[2][1]) / 3]; R(m[0] - 2, m[1] - 1, 5, 4, '#2c2422'); }   // la piel agujereada
  for (let i = 3; i >= 0; i--) limb(K[0], K[1], T[i][0], T[i][1], i ? 1.7 * k + 0.4 : 2.4 * k, 1, bone);
  limb(S[0], S[1], L[0], L[1], 6 * k, 4 * k, C.fur); limb(L[0], L[1], K[0], K[1], 4 * k, 3 * k, bone);
  const sd = K[0] < X ? -1 : 1; limb(K[0], K[1], K[0] + sd * 1.5 * k, K[1] - 5 * k, 2.2 * k, 1, C.claw);   // el pulgar
}
// La cabeza. a: inclinación; open: la boca; up 1: derecha, -1: cabeza abajo.
function head(x, y, k, C, o) {
  const { open = 0, shut = false, tip = 0, up = 1, ears = 0, bite = 0 } = o, P = (u, v) => [x + (u + v * tip) * k, y + (v - u * tip * 0.4) * k * up];
  for (const sd of [-1, 1]) {                                              // las orejas: grandes, en punta, con el hueco rosado
    const b0 = P(sd * 3, -6), b1 = P(sd * 10, -3), t = P(sd * (12 + ears * 3), -23 + ears * 7), m = P(sd * 7, -5);
    web(m, b0, t, C.back, 0); web(m, t, b1, C.fur, 0); const i0 = P(sd * 5.4, -6), i1 = P(sd * 9, -5), it = P(sd * (11.2 + ears * 3), -18 + ears * 7); web(i0, it, i1, C.ear, 0);
  }
  voval(x, y, 10.5 * k, 9.5 * k, { base: C.fur, back: up > 0 ? C.back : C.fur, belly: C.fur, backAt: -0.35 }, {});
  const [mx, my] = P(0, 4.5); voval(mx, my, 6.6 * k, 5 * k, { base: C.nose, back: C.nose, belly: shade(C.nose, 0.85) }, {});
  if (open > 0.12) { const [ox, oy] = P(0, 7 + open * 2); voval(ox, oy, 5 * k, (1.2 + 5 * open) * k, '#3a1018', {}); const [tx, ty] = P(0, 9 + open * 4); if (open > 0.5) voval(tx, ty, 2.6 * k, 1.8 * k, '#b04a5a', {}); }
  for (const sd of [-1, 1]) { const a = P(sd * 3, 6), b = P(sd * 2.7, 10.5 + open * 1.5); limb(a[0], a[1], b[0], b[1], 2 * k, 1, C.claw); if (open > 0.5) { const c = P(sd * 2.4, 13.5 + open * 3), d = P(sd * 2.6, 10.5 + open * 3); limb(c[0], c[1], d[0], d[1], 1.6 * k, 1, C.claw); } }
  const n0 = P(-3, 2.6), n1 = P(3, 2.6), nt = P(0, -8); web([(n0[0] + n1[0]) / 2, n0[1]], n0, nt, shade(C.nose, 1.12), 0.08); web([(n0[0] + n1[0]) / 2, n0[1]], nt, n1, shade(C.nose, 0.86), 0.08);   // la hoja de la nariz: una lanza
  for (const sd of [-1, 1]) { const q = P(sd * 1.6, 3.6); R(q[0] - 0.5, q[1], Math.max(1, k), Math.max(1, k), '#3a1a1c'); const e = P(sd * 5.6, -1.6), w = Math.max(1.4, 2.6 * k); if (shut) R(e[0] - w / 2, e[1], w, 1, shade(C.back, 0.7)); else { R(e[0] - w / 2 - 0.5, e[1] - w / 2 - 0.5, w + 1, w + 1, '#1c1014'); R(e[0] - w / 2, e[1] - w / 2, w, w, C.eye); R(e[0] - 0.3, e[1] - w / 2, 1, w, '#2a0a20'); } const c0 = P(sd * 2.4, -3), c1 = P(sd * 9, -5.6); limb(c0[0], c0[1], c1[0], c1[1], 2.4 * k, 1.6 * k, C.back); }
  if (bite) { const q = P(0, 11); R(q[0] - 4 * k, q[1], 8 * k, 2 * k, '#8c1f22'); R(q[0] - 1, q[1] + 2 * k, 2, 3 * k, '#a62a2a'); }
}
// Una pata: muslo corto, pie con cuatro garras curvas.
function foot(x, y, a, b, k, C, grip = 0, dim = 0) {
  const c = dim ? shade(C.fur, 0.75) : C.fur; limb(x, y, a, b, 5 * k, 3 * k, c);
  for (const u of [-1.5, -0.5, 0.5, 1.5]) limb(a + u * 1.6 * k, b, a + u * (grip ? 1.2 : 2.6) * k, b + (grip ? 6 : 4.4) * k, 1.8 * k, 1, C.claw);
}
const torso = (x, y, k, C, br = 0, up = 1) => {                            // el pecho de barril, la panza y el collar claro
  voval(x, y + 14 * k * up, 9 * k, 13 * k, { base: C.fur, back: C.fur, belly: C.back, bellyAt: 0.5 }, {});
  voval(x, y, (14 + br * 0.5) * k, 14 * k, { base: C.fur, back: C.back, belly: C.fur, backAt: -0.5 }, {});
  flesh([[x - 9 * k, y - 6 * k * up, 3.6 * k], [x, y - 1 * k * up, 5.4 * k], [x + 9 * k, y - 6 * k * up, 3.6 * k]], { base: C.ruff, back: C.ruff, belly: shade(C.ruff, 0.9) }, { fur: { n: 0.3, s: 1.8, e: 1.6 * k } });
  if (k > 0.45) { line(x - 3 * k, y + 8 * k * up, x - 6 * k, y + 15 * k * up, C.vein, 1); line(x + 4 * k, y + 9 * k * up, x + 5 * k, y + 17 * k * up, C.vein, 1); }
  if (C.rot) for (let i = 0; i < 3; i++) { R(x - 7 * k, y + (5 + i * 4) * k, 14 * k, 1.6 * k, '#d8cfae'); R(x - 6 * k, y + (6.6 + i * 4) * k, 12 * k, 1.4 * k, '#5a2424'); }
};

export const upC = c => (c.mad?.z ? (c.z ?? 0) > 0.3 : !['hang', 'crawl', 'drink', 'land', 'roar', 'morph', 'claw', 'down'].includes(c.s) || (c.z ?? 0) > 0.6 && c.s !== 'hang');
export const hangs = c => c.s === 'hang' && !c.aloft && !c.mad?.z && !c.dead;
export function camazotzBody(c, s, t, o) {
  s.zoom = 1; const tick = o?.tick ?? 0, zed = !!c.mad?.z, k = o?.K ?? (c.kr ? stature(c.kr, tick) : 1), tint = Math.floor((c.ph ?? 0) * 10) % 3, C = (zed ? ROT : COATS)[tint], br = Math.round(Math.sin(t * (c.s === 'hang' ? 1.1 : 2.2) + s.q * 6) * 2) / 2, since = tick - (c.hitAt ?? -99), zu = zed ? s.zu : null, zp = zu != null ? bitePhase(zu) : null;
  if (c.dead) return dead(s, C, k, tint);
  if (hangs(c)) return hang(c, s, t, C, k, tint, br, tick);
  if (c.aloft || upC(c)) return fly(c, s, t, C, k, tint, br, tick, zed);
  return stand(c, s, t, C, k, tint, br, since, zed, zp);
}
function fly(c, s, t, C, k, tint, br, tick, zed) {
  const dive = c.s === 'dive', haul = c.hold != null, held = !!c.aloft, rate = dive ? 0 : held ? 2.6 : haul ? 1.9 : c.s === 'rise' ? 2 : 1.35;
  s.wing += s.dt * rate; s.beat = lerp(s.beat ?? 0, dive ? 0.95 : Math.sin(s.wing * TAU), Math.min(1, s.dt * 16)); s.lag = lerp(s.lag ?? 0, s.beat, Math.min(1, s.dt * 9));
  const e = Math.round(s.beat * 8) / 8, lag = Math.round((s.beat - s.lag) * 5) / 5, cry = tick - (c.cryAt ?? -99) < 16 || zed ? 1 : 0, tip = Math.round(clamp((s.vx ?? 0) * 0.12, -0.5, 0.5) * 4) / 4, shut = !zed && blink(s, t), grip = haul || dive ? 1 : 0;
  const img = bake(s, ['f', tint, zed, k, e, lag, cry, tip, shut, grip, dive, br].join(), W, H, () => {
    const cy = G - 60 * k - e * 3 * k, A = sd => [X + sd * 7 * k, cy + 24 * k];
    for (const sd of [-1, 1]) {
      const S = [X + sd * 11 * k, cy - 8 * k], L = dive ? [X + sd * 20 * k, cy - 22 * k] : [X + sd * 28 * k, cy + (-4 - 15 * e) * k], Kn = dive ? [X + sd * 28 * k, cy - 44 * k] : [X + sd * (50 - 5 * Math.abs(e)) * k, cy + (-12 - 24 * e) * k];
      const base = dive ? -1.35 : -0.5 * e - lag * 0.5 - 0.1, open = dive ? 0.16 : 0.5 + 0.06 * (1 - Math.abs(e)), len = [44, 45, 42, 36], Tp = len.map((l, i) => { const a = base + i * open; return [Kn[0] + sd * Math.cos(a) * l * k, Kn[1] + Math.sin(a) * l * k]; });
      wing(S, L, Kn, Tp, A(sd), C, k, false);
    }
    for (const sd of [-1, 1]) foot(X + sd * 5 * k, cy + 22 * k, X + sd * (grip ? 8 : 6) * k, cy + (grip ? 40 : 33) * k, k, C, grip);
    torso(X, cy, k, C, br); head(X + tip * 6 * k, cy - (dive ? 8 : 17) * k, k, C, { open: cry ? 1 : dive ? 0.6 : held ? 0.8 : 0, shut, tip: tip * 0.25, ears: dive ? 0.8 : 0 });
  });
  return { img, ax: X, ay: G - 14 * k };
}
// Cuelga de las patas, envuelto en las alas como en una capa. El punto de apoyo es el del suelo: hung (0 a 1) dice qué tan arriba está la rama.
function hang(c, s, t, C, k, tint, br, tick) {
  const wake = c.kr?.stir > tick ? 1 : 0, sway = Math.round(Math.sin(t * 0.8 + s.q * 8) * 2) / 2, shut = !wake;
  const img = bake(s, ['h', tint, k, br, sway, wake].join(), W, H, () => {
    const top = G - 100 * k, x = X + sway, cy = top + 40 * k;
    for (const sd of [-1, 1]) { limb(X + sd * 5 * k, top + 3 * k, x + sd * 6 * k, cy - 14 * k, 3 * k, 5 * k, C.fur); for (const u of [-1, 0, 1]) limb(X + (sd * 5 + u * 2) * k, top + 4 * k, X + (sd * 5 + u * 2.4) * k, top - 1 * k, 1.8 * k, 1.4, C.claw); }
    torso(x, cy + 6 * k, k, C, br, -1); head(x, cy + 32 * k, k * 0.96, C, { up: -1, shut, open: wake ? 0.5 : 0, ears: 0.15 });
    const o = wake ? 7 : 0;                                                 // las alas cruzadas por delante; al oír algo, las abre un poco y mira
    for (const sd of [-1, 1]) {
      const S = [x + sd * 13 * k, cy + 14 * k], K = [x + sd * (17 + br * 0.6 + o) * k, cy + 25 * k], low = [x - sd * (3 - o) * k, cy - 22 * k];
      web(S, [x + sd * 9 * k, cy - 24 * k], low, C.skin, -0.12); web(S, low, [x - sd * (4 - o) * k, cy + 20 * k], shade(C.skin, sd > 0 ? 1.1 : 0.94), -0.1); web(S, [x - sd * (4 - o) * k, cy + 20 * k], K, C.skin, -0.05);
      for (const [a, b] of [[low[0], low[1]], [x - sd * (1 - o) * k, cy - 4 * k], [x + sd * 9 * k, cy - 24 * k]]) limb(K[0], K[1], a, b, 1.8 * k, 1, C.bone);
      limb(K[0], K[1], K[0] + sd * 2 * k, K[1] + 5 * k, 2.2 * k, 1, C.claw);
    }
  });
  return { img, ax: X, ay: G };
}
// En el suelo: apoyado en las muñecas, con las alas plegadas. Avanza agazapado, bebe, da el manotazo, chilla o se retuerce.
function stand(c, s, t, C, k, tint, br, since, zed, zp) {
  const act = c.s, dir = c.face < 0 ? -1 : 1, going = act === 'crawl' && s.v > 0.08 || zed && s.v > 0.1; if (going) stepOn(s, 26, 3);
  const ph = going ? Math.round((s.ph % 1) * 12) / 12 : 0, roar = act === 'roar' ? 1 : 0, writhe = act === 'morph' ? Math.round(Math.sin(t * 9) * 3) / 3 : 0, drink = act === 'drink' ? Math.round((0.5 + 0.5 * Math.sin(t * 6)) * 3) / 3 : -1, hit = act === 'claw' || act === 'down' ? since : 99, left = Math.round(clamp(hit < 8 ? 1 - hit / 8 : 0, 0, 1) * 4) / 4, wind = act === 'claw' && hit >= 8 ? Math.round(soft((hit - 8) / 8) * 3) / 3 : 0, shut = !zed && !roar && blink(s, t), flick = Math.round(Math.sin(t * 7) * 2) / 2 * roar;
  const ow = s.flinch && s.flinch.u < 7 && !roar && !writhe && drink < 0 ? Math.round((s.flinch.u < 3 ? 1 : 1 - (s.flinch.u - 3) / 4) * 3) / 3 : 0;   // le pegaron: se cubre la cara con el ala, echa las orejas atrás y muestra los colmillos
  const img = bake(s, ['g', ow, tint, zed, k, dir, act, ph, writhe, drink, left, wind, shut, br, flick, zp ? Math.round(zp.on * 4) : ''].join(), W, H, () => {
    const low = act === 'crawl' ? 1 : drink >= 0 ? 1.25 : 0, cy = G - (roar ? 46 : 40 - low * 7) * k + Math.abs(Math.sin(ph * TAU)) * 1.2 * k, bow = zp ? zp.on * 14 - zp.back * 6 : drink >= 0 ? 14 + drink * 2 : low * 4 + left * 8;
    for (const sd of [-1, 1]) foot(X + sd * 7 * k, cy + 18 * k, X + sd * 11 * k, G - 4 * k, k, C, 0, 1);
    for (const sd of [-1, 1]) {
      const S = [X + sd * 12 * k, cy - 7 * k], st = going ? Math.sin((ph + (sd > 0 ? 0.5 : 0)) * TAU) : 0, up = Math.max(0, st), swing = sd === dir ? 1 : 0;
      if (roar) { const f = flick * 2, L = [X + sd * 30 * k, cy - 16 * k], K = [X + sd * 50 * k, cy - (38 + f) * k]; wing(S, L, K, [[K[0] + sd * 26 * k, K[1] - 24 * k], [K[0] + sd * 40 * k, K[1] + (2 + f) * k], [K[0] + sd * 28 * k, K[1] + (32 + f) * k], [K[0] - sd * 2 * k, K[1] + 46 * k]], [X + sd * 8 * k, cy + 22 * k], C, k, false); continue; }
      if (writhe !== 0 || act === 'morph') { const K = [X + sd * (15 + writhe * 3) * k, cy - (24 - writhe * sd * 3) * k], L = [X + sd * 27 * k, cy + writhe * 3 * k]; wing(S, L, K, [[K[0] + sd * 13 * k, K[1] - 7 * k], [K[0] + sd * 25 * k, K[1] + 10 * k], [K[0] + sd * 27 * k, K[1] + 26 * k], [K[0] + sd * 17 * k, K[1] + 42 * k]], [X + sd * 8 * k, cy + 20 * k], C, k, false); continue; }
      const strike = swing * (left || wind || ow), L = [X + sd * (27 + low * 3) * k, cy - (2 + 6 * low - st * 2) * k - strike * 8 * k], K = strike ? [X + sd * (left ? lerp(26, 40, left) : wind ? 40 : 24) * k, cy + (left ? lerp(-6, 22, left) : -34 * (wind || ow * 0.55)) * k] : [X + sd * (25 + low * 6 + st * 4) * k, G - (3 + up * 5) * k];
      const F = [[K[0] + sd * 13 * k, K[1] - 32 * k], [K[0] + sd * 17 * k, K[1] - 27 * k], [K[0] + sd * 18 * k, K[1] - 20 * k], [K[0] + sd * 14 * k, K[1] - 12 * k]]; wing(S, L, K, F, [X + sd * 9 * k, cy + 18 * k], C, k, false);   // los dedos plegados apuntan para atrás y arriba
    }
    torso(X, cy, k, C, br); const hx = X + (writhe * 4 + (zp ? zp.shake * 4 : 0)) * k;
    head(hx, cy - (17 - bow) * k, k, C, { open: roar || ow || (act === 'morph' ? 0.6 + 0.3 * writhe : zp ? zp.jaw : zed ? 0.4 : left ? 0.8 : drink >= 0 ? 0.25 : 0), shut: shut || act === 'morph' && writhe > 0, tip: writhe * 0.2, ears: ow ? 1 : act === 'crawl' ? 0.35 : left || writhe ? 0.8 : 0, bite: drink >= 0 || zed && fed(c.mad) ? 1 : 0 });
  });
  return { img, ax: X, ay: G };
}
// Tirado de espaldas, con las alas abiertas en el suelo.
function dead(s, C, k, tint) {
  const img = bake(s, ['d', tint, k].join(), W, H, () => {
    const cy = G - 16 * k;
    for (const sd of [-1, 1]) { const S = [X + sd * 11 * k, cy - 2 * k], L = [X + sd * 28 * k, cy + (sd > 0 ? -7 : -3) * k], K = [X + sd * 48 * k, cy + (sd > 0 ? 1 : -9) * k]; wing(S, L, K, [[K[0] + sd * 33 * k, K[1] - 4 * k], [K[0] + sd * 34 * k, K[1] + 5 * k], [K[0] + sd * 22 * k, K[1] + 13 * k], [K[0] - sd * 2 * k, K[1] + 14 * k]], [X + sd * 9 * k, cy + 11 * k], C, k, sd > 0); foot(X + sd * 5 * k, cy + 6 * k, X + sd * 10 * k, cy + 9 * k, k, C); }
    voval(X, cy + 2 * k, 13 * k, 10 * k, { base: C.fur, back: C.ruff, belly: C.back, backAt: -0.3 }, {}); head(X + 15 * k, cy - 1 * k, k * 0.95, C, { open: 0.45, shut: true, tip: 0.5, ears: 1.2 });
  });
  return { img, ax: X, ay: G };
}
