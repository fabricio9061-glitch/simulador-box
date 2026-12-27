// Cuerpos físicos (body.js) de los animales grandes de cuatro patas: lobo, zorro, vaca, oveja, cabra, ciervo, jabalí,
// cerdo y oso. Cada uno con sus medidas, su andar, sus posturas, su cabeza y su color (el de sus genes), y lo que hace en
// el mundo (su tarea) convertido en lo que intenta hacer su cuerpo.
// Medidas en píxeles del dibujo de 32x24 de siempre; las crías y las especies chicas se achican con el mismo píxel.
import { newBody, stepBody, paintBody, bodyKey, snout, rot, mix, shade, px, R, line, oval, voval, flesh, limb } from './body.js?v=424';
import { isSnake } from '../data/snake-kinds.js?v=424';
import { WOLF, W_TAIL, WOLF_MODE, wolfPal, scaled, lookOf } from './bodies.js?v=424';
import { motion, bake, now, blink, clamp } from './rig-kit.js?v=424';
import { babyScaled, chickPal } from './young.js?v=424';
import { activity } from './rig.js?v=424';
import { SPECIES } from '../data/species.js';

const CREAM = '#f1ead8';
const pal = (base, o = {}) => ({ base, back: shade(base, 0.76), belly: mix(base, CREAM, 0.45), far: shade(base, 0.74), near: mix(base, CREAM, 0.12),
  paw: '#2e2622', farPaw: '#221c1a', muzzle: mix(base, CREAM, 0.4), dark: shade(base, 0.42), rim: shade(base, 0.4), ...o });
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };

// ---- cabeza genérica: cráneo, hocico (con la mandíbula que se abre), nariz, ojo, orejas y lo que lleve (cuernos, astas) ----
// h: { sk: [rx, ry], sn: [dx, dy, largo, ancho base, ancho punta], nose, ear: tipo, earL, eye: [dx, dy], eyeC, extra(B, P, x, y, a) }
// Lo que el ratón o el conejo lleva en la boca para la despensa (world/warren.js): semillas, una espiga, bayas o pasto.
const MOUTH = {                                                         // [dx, dy, color] desde la punta del hocico (adelante = +x)
  seeds: [[-1, 0, '#ecdca2'], [0, 0, '#d8c48a'], [-1, 1, '#c9b478'], [0, 1, '#ecdca2']],                            // las mejillas llenas de semillas
  wheat: [[-2, 1, '#b8923e'], [-1, 0, '#c9a24a'], [0, 0, '#c9a24a'], [1, -1, '#d9b45a'], [2, -1, '#efd27a'], [2, -2, '#efd27a'], [3, -2, '#d9b45a']],   // una espiga atravesada
  berries: [[-1, 0, '#7a1e38'], [0, 0, '#c03a5a'], [-1, 1, '#9a2848'], [0, 1, '#d0506a']],                          // una baya roja
  litter: [[-2, 2, '#8a7a3c'], [-1, 1, '#b89a4e'], [0, 1, '#a88a44'], [1, 1, '#c8ac5c'], [2, 1, '#b07a3a'], [3, 2, '#d8c078'], [-1, 2, '#6f8a3c'], [1, 2, '#8a7a3c'], [2, 3, '#c8ac5c'], [0, 3, '#a86a34'], [-2, 3, '#b89a4e']],   // pasto seco y hojas para la cama
  grass: [[-2, 1, '#4f8a3c'], [-1, 0, '#5f9e45'], [0, 0, '#5f9e45'], [1, 0, '#86c460'], [2, 1, '#86c460'], [-2, 2, '#4f8a3c'], [2, 2, '#9ad470']],   // un manojo que le cuelga
};
// Todo en píxeles finales: una cabeza de 6 px es una cabeza de 6 px en la vaca y en el conejo.
// h: { sk: [rx, ry] cráneo, sn: [dx, dy, largo, ancho base, ancho punta] hocico, tip (cuánto de la punta es del color del
// hocico, 0..1), nose, ear: [tipo, largo, ancho], earAt, eye: [dx, dy], eyeC, glint, behind, mid, extra }
const EAR = { point: [-1.85, -2.7], side: [-2.75, -3.0], high: [-2.45, -2.9], droop: [2.75, 2.9], long: [-1.8, -2.65], flop: [0.35, -0.2] };   // ángulo tranquilo y al correr
function head(h) {
  return (B, P, x, y, a) => {
    const c = P.col, g = B.gape, bk = P.baby ? 0.68 : 1, [sx, sy, len0, w0, w1] = h.sn, len = len0 * bk, skin = c.head ?? c.base;
    const run = B.mode === 'run' || B.mode === 'flee', flick = B.earF ? 0.5 : 0, [kind, eL, eW] = h.ear ?? [];
    const [ex, ey] = rot(a * 0.4, h.earAt?.[0] ?? -1, h.earAt?.[1] ?? -h.sk[1] + 0.3), X = x + ex, Y = y + ey;
    const ear = far => {
      if (!kind) return;
      const col = far ? c.earFar ?? c.far : c.ear ?? c.back;
      if (kind === 'round') { voval(X + (far ? 2.2 : 0), Y - (far ? 0.4 : 0), eL, eL, col); if (!far) px(Math.round(X - 0.3), Math.round(Y), c.inEar ?? c.dark); return; }
      if (kind === 'big') { voval(X + (far ? 1.6 : -0.3), Y - (far ? 1.2 : 0.8), eL, eL, col); if (!far) voval(X - 0.1, Y - 0.6, eL * 0.55, eL * 0.55, c.inEar ?? c.belly); return; }
      let ea = EAR[kind][run ? 1 : 0] + (kind === 'droop' || kind === 'flop' ? -flick : flick) * (far ? 0.6 : 1) + (far ? (kind === 'long' ? 0.3 : 0.35) : 0) + (kind === 'long' && B.mode === 'alert' ? 0.15 : 0) + (kind === 'flop' ? a * 0.6 : 0);
      const x0 = X + (far ? 1.4 : 0), y0 = Y + (far ? 0.2 : 0), x1 = x0 + Math.cos(ea) * eL, y1 = y0 + Math.sin(ea) * eL;
      limb(x0, y0, x1, y1, eW, 1, col, far ? -1 : 0);
      if (!far && c.inEar && eW > 1) line(x0 + 0.6, y0 - 0.3, x0 + 0.6 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6, c.inEar, 1);
    };
    if (kind !== 'side' && kind !== 'droop' && kind !== 'flop') ear(true);
    h.behind?.(B, P, x, y, a);
    if (g > 0.15) { snout(x + sx - 0.5, y + sy + 1, a + g * 0.7, len * 0.85, w1, w1 * 0.8, c.jaw ?? c.muzzle, -0.5); }
    if (B.mode === 'sleep') voval(x - 0.9, y - 0.3, h.sk[0] + 0.5, h.sk[1] + 0.4, shade(skin, 0.74));   // la sombra que despega la cabeza del lomo: dormido, los dos son del mismo color
    voval(x, y, h.sk[0], h.sk[1], { base: skin, back: c.crown ?? skin, belly: c.cheek ?? skin, backAt: -0.45, bellyAt: 0.35 }, { seam: true });   // el cráneo
    // el hocico: nace del cráneo con su color y la punta es de otro (rosada, blanca, negra)
    const ha = a - g * 0.3, tk = h.tip ?? 0.6, mx = x + sx + Math.cos(ha) * len * (1 - tk), my = y + sy + Math.sin(ha) * len * (1 - tk);
    if (tk < 1) snout(x + sx, y + sy, ha, len * (1 - tk) + 0.4, w0, w0 + (w1 - w0) * (1 - tk), skin);
    const tip = snout(mx, my, ha, len * tk, w0 + (w1 - w0) * (1 - tk), w1, c.muzzle);
    if (h.nose) { const [nx, ny] = rot(ha, h.noseAt?.[0] ?? w1 / 2 - 0.6, h.noseAt?.[1] ?? -w1 / 2 + 0.5); px(Math.round(tip[0] + nx - 0.5), Math.round(tip[1] + ny - 0.5), h.nose); if (h.nose2) { const [n2, m2] = rot(ha, w1 / 2 - 0.6, 0.6); px(Math.round(tip[0] + n2 - 0.5), Math.round(tip[1] + m2 - 0.5), h.nose); } }
    h.mid?.(B, P, x, y, a, tip);
    const m = B.food && MOUTH[B.food];
    if (m) { const X = Math.round(tip[0]), Y = Math.round(tip[1] + 0.7); for (const [dx, dy, col] of m) px(X + dx, Y + dy, col); }   // la boca llena
    if (g > 0.15) { const m = rot(a + g * 0.2, len * 0.6, 1); px(Math.round(x + sx + m[0]), Math.round(y + sy + m[1]), '#6a2a2a'); }
    if (kind === 'big') ear(false);                                       // (el ratón: la oreja no le tapa el ojo)
    const [ix, iy] = rot(a * 0.5, h.eye[0], h.eye[1]), IX = Math.round(x + ix - 0.5), IY = Math.round(y + iy - 0.5);
    if (B.shut) R(IX - 1, IY, 2, 1, B.mode === 'sleep' ? shade(skin, 0.42) : c.lid ?? c.back);
    else { if (h.iris) px(IX - 1, IY, h.iris); px(IX, IY, h.eyeC ?? '#1d1712'); if (h.tall) { px(IX, IY + 1, h.eyeC ?? '#1d1712'); px(IX - 1, IY, h.glint ?? '#ffffff'); } }
    if (kind !== 'big') ear(false);
    h.extra?.(B, P, x, y, a, tip);
  };
}

// ---- posturas comunes (cada especie cambia lo que haga falta) ----
function poses(T, o = {}) {
  const gy = o.gy ?? 12;
  return {
    stand: { h: 1, f: 1, head: o.head ?? [2, -2], snout: o.sn ?? 0.2 },
    walk: { h: 1, f: 1, head: o.walkHead ?? [3, -1], snout: (o.sn ?? 0.2) + 0.1 },
    run: { h: 0.84, f: 0.82, head: [4, 0], snout: 0.15, tail: T.run, fast: true },
    flee: { h: 0.84, f: 0.82, head: o.fleeHead ?? [4, -1], snout: 0.1, tail: T.flee ?? T.run, fast: true },
    stalk: { h: 0.72, f: 0.66, head: [4, 2], snout: 0.3, sag: 0.6, tail: T.low ?? T.rest },
    alert: { h: 1, f: 1.06, head: o.alertHead ?? [1, -4], snout: -0.05, tail: T.up ?? T.rest },
    graze: { h: 1, f: o.gf ?? 0.92, fx: [0, 1.5], head: [3, gy], snout: 1.25, ground: true },
    root: { h: 1, f: 0.8, fx: [0, 2], head: [4, gy], snout: 0.9, ground: true },
    browse: { h: 1, f: 1, head: [4, 1], snout: 0.5 },
    eat: { h: 0.95, f: 0.8, fx: [0, 2.5], head: [4, gy], snout: 1.0, ground: true, tail: T.low ?? T.rest },
    dig: { h: 1, f: 0.78, fx: [0, 2], head: [4, gy - 1], snout: 1.1, ground: true, legs: 'dig', tail: T.up ?? T.rest },   // escarba con las manos y empuja la tierra con el hocico
    drink: { h: 0.95, f: o.df ?? 0.8, fx: [0, 2.5], head: [4, gy], snout: 1.3, ground: true },
    bite: { h: 0.9, f: 0.85, head: [5, 0], snout: 0.15, fast: true, tail: T.low ?? T.rest },
    butt: { h: 0.92, f: 0.84, head: [4, 3], snout: 0.8, fast: true },
    lie: { h: 0.3, f: 0.36, legs: 'fold', fx: [2, 4], head: o.lieHead ?? [1, -1], snout: 0.2, tail: T.lie ?? T.rest },
    // dormido: el anca más alta que los hombros, la cabeza apoyada en el suelo por delante del pecho y las manos estiradas al lado
    sleep: { h: o.sh ?? 0.5, f: o.sf ?? 0.3, legs: 'fold', fx: [2.5, 5], head: [o.sx ?? 5, 20], snout: 0.12, ground: true, sag: -0.4, tail: T.curl ?? T.lie ?? T.rest, tailFront: !!T.curl },
    // lo propio de cada especie (ai/ethology.js)
    low: { h: 0.27, f: 0.28, legs: 'fold', fx: [2, 4.5], head: [4, 3], snout: 0.15, tail: T.lie ?? T.rest },          // la cría escondida: chata, el cuello estirado
    listen: { h: 0.98, f: 1.02, head: [2.5, -2], snout: 0.65, tail: T.low ?? T.rest },                                // el zorro que oye un ratón: tieso, la nariz hacia el ruido
    leap: { h: 1, f: 1.12, legs: 'leap', head: [3.5, 0.5], snout: 0.55, tail: T.run, fast: true },
    rear: { h: 1, f: o.up ?? 1.95, dx: o.upx ?? [1.5, -7], legs: 'rear', hand: o.hand, head: o.upHead ?? [2.5, -2], snout: -0.35 },   // en dos patas contra un tronco
    lick: { h: 1, f: 1, head: [5, -2.5], snout: 0.1 },
    reach: { h: 1, f: 1.06, head: [3, -4], snout: -0.3 },                                                            // las hojas de las ramas bajas
    crow: { h: 1, f: 1.12, head: [1.2, -4.5], snout: -0.75, fast: true }, proud: { h: 1, f: 1.08, head: [0.6, -3.6], snout: -0.1 },
    wash: { h: 0.62, f: 1.5, dx: [0.5, -2.5], legs: 'rear', hand: [3, 0], head: [1.2, -1.2], snout: 0.75 },            // sentado: las manos a la cara
    held: { h: 1, f: 0.96, legs: 'hang', head: [1.6, 1], snout: 0.35, tail: T.low ?? T.rest },                        // por el aire: las patas colgando
    swim: { h: 0.55, f: 0.6, legs: 'paddle', head: [2, -3], snout: 0.05, tail: T.run },
  };
}
const quad = (o, sub = {}) => ({ a: o.a, b: o.b ?? o.a, c: o.c, w: o.w ?? 2, w2: o.w2 ?? Math.max(1, (o.w ?? 2) - 1), paw: o.paw ?? 2, ...sub });
const legs = (hipX, shX, H, F) => [
  { x: hipX, front: false, near: false, dx: 0.5, dy: H.dy ?? 1, ...quad(H) }, { x: hipX - 0.5, front: false, near: true, dx: -0.5, dy: H.dy ?? 1, ...quad(H) },
  { x: shX + 0.5, front: true, near: false, dx: 0.5, dy: F.dy ?? 1.5, ...quad(F) }, { x: shX, front: true, near: true, dx: -0.5, dy: F.dy ?? 1.5, ...quad(F) }];
const WALK = (stride, lift = 1.2) => ({ duty: 0.68, offs: [0, 0.5, 0.25, 0.75], stride, lift, bob: 0.5 });
const TROT = (stride, lift = 1.6) => ({ duty: 0.5, offs: [0, 0.5, 0.5, 0], stride, lift, bob: 0.7 });
const GALLOP = (stride, lift = 2.6, rock = 1.1) => ({ duty: 0.4, offs: [0, 0.1, 0.5, 0.6], stride, lift, bob: 1.2, beats: 1, flex: 1.6, rock });

// ---------------------------------------------------------------- especies
const HANG = [1.75, 1.6, 1.55, 1.55, 1.55, 1.55];
const B = {};
// lobo: lomo oscuro, cara clara con antifaz, pecho y patas claras, melena en el cuello y cola peluda de punta negra
B.wolf = { ...WOLF, W: 46, H: 26, r: [3.4, 3, 3.8, 4.4], bk: [0.04, 0.16, 0.02, 0.02], neckR: 3, fur: { n: 0.3, e: 0.45, s: 1.8 },
  tail: { ...WOLF.tail, w: [3, 4, 5, 4, 3], bush: true, col: (i, n, c) => (i === n ? c.dark : i <= 2 ? c.back : c.base) },
  head: head({ sk: [2.9, 2.6], sn: [1.4, 0.6, 4, 2.8, 1.7], tip: 0.8, nose: '#1a1618', ear: ['point', 3.4, 3], earAt: [-1.3, -1.5], eye: [1.4, -0.3], iris: '#e0b04a',
    mid: (B, P, x, y, a) => { const [dx, dy] = rot(a * 0.6, 0.2, 1.5); R(Math.round(x + dx - 1), Math.round(y + dy), 3, 1, P.col.muzzle); } }),
  neckCol: { bellyAt: 0.3 },
  pal: c => { const w = wolfPal(c), lt = mix(c, '#f0e6d4', 0.6); return { ...w, back: shade(c, 0.62), backAt: -0.25, belly: lt, bellyAt: 0.55, near: mix(c, lt, 0.25), limb: c, limb2: mix(c, lt, 0.5), sock: lt, far: shade(c, 0.62), farSock: shade(c, 0.72), paw: lt, farPaw: shade(c, 0.6), muzzle: lt, crown: shade(c, 0.78), ear: shade(c, 0.6), inEar: mix(c, '#d8b0a0', 0.4), dark: shade(c, 0.36) }; } };

// zorro: el mismo cuerpo que el lobo, más fino; anaranjado, pecho y punta de la cola blancos, medias oscuras, cola peluda
const F_TAIL = { rest: [2.5, 2.4, 2.35, 2.3, 2.3, 2.3], run: [2.9, 2.95, 3.0, 3.05, 3.1, 3.1], low: [2.8, 2.75, 2.7, 2.7, 2.7, 2.7], lie: [2.7, 3.0, 3.2, 3.4, 3.6, 3.8], curl: [2.2, 1.4, 0.6, 0.2, 0, 0] };
B.fox = { ...WOLF, W: 46, H: 26, r: [3.2, 2.7, 3.2, 3.7], bk: [0, 0.14, 0.02, 0], neckR: 2.3, fur: { n: 0.2, e: 0.25, s: 2 },
  legs: legs(-6, 6, { a: 3.6, c: 2.3 }, { a: 3.7, c: 1.8 }),
  tail: { root: [-2.6, -1.6], n: 6, len: 1.9, w: [3, 5, 6, 6, 5, 3], rest: F_TAIL.rest, k: 7, grav: 30, bush: true, col: (i, n) => (i >= n - 1 ? CREAM : null) },
  pose: poses(F_TAIL, { gy: 12 }),
  head: head({ sk: [2.7, 2.4], sn: [1.2, 0.5, 3.8, 2.4, 1.2], tip: 0.75, nose: '#1e1816', ear: ['point', 3.6, 3], earAt: [-1.2, -1.3], eye: [1.3, -0.2],
    mid: (B, P, x, y, a) => { const [dx, dy] = rot(a * 0.6, 0.6, 1.4); R(Math.round(x + dx - 1), Math.round(y + dy), 2, 1, CREAM); } }),   // la mejilla blanca
  neckCol: { bellyAt: 0.1 },
  pal: c => pal(c, { belly: CREAM, far: shade(c, 0.72), limb: c, limb2: '#4a332a', sock: '#33262a', farSock: '#2a2024', paw: '#241c1c', farPaw: '#1c1618', muzzle: CREAM, cheek: c, ear: shade(c, 0.86), inEar: '#3a2a26', earFar: '#5a3a28' }) };

// Lo que comparten el perro y el gato: el collar del que tiene familia (Bd.collar), y las posturas de estar con la gente.
function collar(B, P) {
  if (!B.collar) return;
  const [ax, ay] = B.nb, [hx, hy] = B.head, dx = hx - ax, dy = hy - ay, L = Math.hypot(dx, dy) || 1, k = -0.1, x = ax + dx * k, y = ay + dy * k, r = P.neckR + 0.2, nx = -dy / L, ny = dx / L;
  line(x - nx * r, y - ny * r, x + nx * r, y + ny * r, B.collar, 1); px(Math.round(x + (ny > 0 ? nx : -nx) * r), Math.round(y + Math.abs(ny) * r), '#f0d070');
}
const petPoses = T => ({
  sit: { h: 0.42, f: 1.06, dx: [1.5, -1.5], fx: [2.5, -1], head: [1.4, -3], snout: -0.15, tail: T.sit },               // sentado, mirando para arriba
  glad: { h: 0.96, f: 1, head: [2.2, -3], snout: -0.2, tail: T.up, tailK: 26, fast: true },
  bark: { h: 0.96, f: 1.04, head: [2.6, -2.8], snout: -0.2, tail: T.up, fast: true },
  arch: { h: 1.12, f: 1.02, dx: [1.6, -1.6], sag: -2.6, head: [1.6, -0.4], snout: 0.1, tail: T.puff ?? T.up, fast: true } });
// perro: un perro de pueblo, sin raza. Orejas caídas, pecho hondo, panza recogida, cola en alto que mueve al que quiere; el hocico, el
// pecho y las patas más claros y, según el perro, alguna mancha.
const DOG_TAIL = { rest: [-2.5, -2.2, -1.9, -1.6], run: [-2.9, -2.8, -2.7, -2.6], up: [-2.2, -1.9, -1.6, -1.3], low: [2.6, 2.6, 2.7, 2.8], flee: [2.0, 1.4, 1.0, 0.8], lie: [2.8, 3.0, 3.2, 3.3], sit: [2.7, 2.9, 3.1, 3.2], curl: [2.2, 1.4, 0.6, 0.2] };
B.dog = { ...WOLF, W: 48, H: 32, r: [3.4, 2.9, 3.6, 4.1], bk: [0, 0.14, 0.02, 0], neckR: 2.6, fur: { n: 0.12, e: 0.12, s: 1.4 },
  tail: { root: [-2.7, -1.8], n: 5, len: 1.7, w: [3, 2, 2, 2, 1], rest: DOG_TAIL.rest, k: 10, grav: 20, col: (i, n, c) => (i === n ? c.belly : null) },
  pose: { ...poses(DOG_TAIL, { head: [2, -2.6], gy: 12 }), ...petPoses(DOG_TAIL) },
  head: head({ sk: [2.8, 2.6], sn: [1.5, 0.7, 3.6, 2.7, 2], tip: 0.75, nose: '#1c1614', ear: ['droop', 3.2, 3], earAt: [-1.5, -1.3], eye: [1.3, -0.4], behind: collar }),
  neckCol: { bellyAt: 0.2 },
  spotsOf: q => (q * 13 % 1 < 0.5 ? patches(q, 3, 1.6, 2.8) : null),
  pal: (c, spot) => { const lt = mix(c, spot, 0.62); return pal(c, { belly: lt, bellyAt: 0.4, limb: c, limb2: mix(c, lt, 0.6), sock: lt, farSock: shade(lt, 0.74), far: shade(c, 0.72), paw: lt, farPaw: shade(lt, 0.66), muzzle: lt, cheek: mix(c, lt, 0.4), ear: shade(c, 0.66), earFar: shade(c, 0.54), spot: mix(c, spot, 0.72) }); } };
// gato: chico y flexible, cabeza redonda de hocico corto, orejas en punta, ojos verdes, cola larga y fina que para bien derecha cuando saluda;
// casi todos atigrados.
const CAT_TAIL = { rest: [2.7, 2.6, 2.7, 3.0, 3.4, 3.8, 4.2], run: [2.9, 2.9, 3.0, 3.1, 3.2, 3.2, 3.2], up: [-1.9, -1.65, -1.57, -1.57, -1.57, -1.4, -1.1], puff: [-2.3, -1.9, -1.6, -1.5, -1.5, -1.5, -1.5], low: [2.7, 2.8, 3.0, 3.1, 3.1, 3.1, 3.2], lie: [2.8, 3.0, 3.2, 3.3, 3.4, 3.6, 3.8], sit: [2.7, 2.9, 3.1, 3.2, 3.3, 3.5, 3.8], curl: [2.2, 1.4, 0.6, 0.2, 0, 0, -0.2] };
B.cat = { ...WOLF, W: 50, H: 34, hipX: -5.2, shX: 5, hipH: 8, shH: 7.8, r: [3.3, 3.1, 3.2, 3.2], bk: [0.02, 0.06, 0.02, 0], neck: [1.8, -2.2], neckR: 2.3, fur: { n: 0.1, e: 0.12, s: 1.4 },
  legs: legs(-5.2, 5, { a: 3.4, c: 2.1 }, { a: 3.3, c: 1.6 }),
  tail: { root: [-2.6, -1.6], n: 7, len: 1.7, w: [2, 2, 2, 2, 2, 2, 2], rest: CAT_TAIL.rest, k: 9, grav: 14, col: (i, n, c) => (i === n || (c.tabby && i % 2) ? c.spot : null) },
  pose: { ...poses(CAT_TAIL, { head: [1.8, -2], walkHead: [2.6, -1.2], gy: 11 }), ...petPoses(CAT_TAIL) },
  head: head({ sk: [2.8, 2.6], sn: [1.6, 0.9, 1.7, 2.2, 1.5], tip: 0.8, nose: '#c8747a', ear: ['point', 2.9, 3], earAt: [-1, -1.6], eye: [1.4, -0.3], iris: '#9ac84a', behind: collar }),
  neckCol: { bellyAt: 0.2 },
  spotsOf: q => (q * 7 % 1 < 0.7 ? [0, 1, 2, 3, 4, 5].map(i => [1.6 + i * 2.5 + (q * 11 % 1) * 0.6, -0.55, 0.85, null]) : null),   // las rayas
  pal: (c, spot) => { const lt = mix(c, spot, 0.6), dk = lum(c) < 70 ? mix(c, '#ffffff', 0.09) : shade(c, 0.68); return pal(c, { belly: lt, bellyAt: 0.45, limb: c, limb2: c, sock: lt, farSock: shade(lt, 0.74), far: shade(c, 0.74), paw: lt, farPaw: shade(lt, 0.68), muzzle: lt, cheek: mix(c, lt, 0.35), ear: shade(c, 0.8), inEar: '#d8a0a0', earFar: shade(c, 0.6), spot: dk, tabby: true }); } };

// vaca: grande y pesada, cabeza larga, hocico rosado, manchas al azar (propias de cada una), ubre, cola con borla
const C_TAIL = { rest: HANG, run: [2.4, 2.2, 2.0, 1.9, 1.9, 1.9], lie: [2.6, 2.9, 3.1, 3.2, 3.2, 3.2] };
B.cow = { W: 52, H: 32, hipX: -8, shX: 8, hipH: 10.5, shH: 10.5, r: [4.5, 4.4, 4.7, 4.8], bk: [0.1, 0, -0.06, 0.04], neck: [2, -2.5], neckR: 3, headR: 3,
  legs: legs(-8, 8, { a: 3.6, c: 2.6, w: 3 }, { a: 3.7, c: 2.2, w: 3 }),
  gaits: { walk: WALK(5), run: TROT(8) },
  tail: { root: [-3.5, -2.8], n: 6, len: 1.6, w: [1, 1, 1, 1, 1, 2], rest: C_TAIL.rest, k: 5, grav: 45, col: (i, n) => (i === n ? '#2e2620' : null) },
  pose: poses(C_TAIL, { head: [2, -1], walkHead: [3, 0], gy: 12, gf: 0.94 }),
  head: head({ sk: [2.8, 2.9], sn: [1.1, 1.1, 3.4, 3.6, 3.4], tip: 0.42, nose: '#a85c5a', noseAt: [0.6, -0.4], ear: ['side', 3.2, 2], earAt: [-1.3, -1.3], eye: [1.1, -0.5], tall: true, glint: '#ffffff',
    behind: (B, P, x, y) => {                                             // el cuerno del otro lado
      if (P.baby) return;
      const L = P.sex === 'M' ? 1 : 0.55; limb(x + 0.8, y - 2, x + 2.2, y - 2.6 - 2 * L, 1, 1, '#b8a888');
    },
    extra: (B, P, x, y, a) => {
      const T = P.col;
      if (P.sex === 'M') R(Math.round(x - 1), Math.round(y - 3), 2, 1, T.back);   // el toro, con el flequillo oscuro
      if (P.baby) return;
      const L = P.sex === 'M' ? 1 : 0.55;                                 // cuernos: salen de costado y suben, la punta oscura
      line(x - 0.6, y - 2.6, x - 1.5, y - 3 - 1.4 * L, '#efe4c8', L === 1 ? 2 : 1); px(Math.round(x - 1.4 + L), Math.round(y - 4 - 2 * L), L === 1 ? '#6a5a4a' : '#cfc0a0');
    } }),
  over: (B, P) => { if (P.sex === 'F' && B.mode !== 'lie' && B.mode !== 'sleep') { const [x, y] = B.spine[1], r = P.r[1]; if (P.baby) return; voval(x + 1, y + r - 0.2, 2.2, 1.6, '#eba898'); px(Math.round(x), Math.round(y + r + 1), '#c87a78'); px(Math.round(x + 2), Math.round(y + r + 1), '#c87a78'); } },   // ubre
  pal: (c, sp) => pal(c, { spot: lum(c) < 120 ? mix(sp, c, 0.25) : sp, back: c, belly: c, muzzle: '#f0bfae', near: c, far: shade(c, 0.74), paw: '#3a2e2a', farPaw: '#2a2224', hoof: true, ear: shade(c, 0.86), inEar: '#e0a090' }),
  spotsOf: q => patches(q, 5, 5, 13) };

// oveja: bollo de lana; cara y patas oscuras; el carnero con cuernos enrulados
const S_TAIL = { rest: [2.0, 1.8, 1.7], run: [2.4, 2.3, 2.2], lie: [2.4, 2.4, 2.4] };
B.sheep = { W: 46, H: 30, hipX: -6, shX: 6, hipH: 10, shH: 10.2, r: [5.2, 5.5, 5.5, 5], neck: [2, -3], neckR: 3.2, headR: 2.4, fur: { n: 0.1, e: 0.5, s: 1.6, wool: true }, neckCol: { bellyAt: 2 },
  legs: legs(-6, 6, { a: 3.4, c: 2.4, w: 2, w2: 1 }, { a: 3.4, c: 2.2, w: 2, w2: 1 }),
  gaits: { walk: WALK(4), run: TROT(6) },
  tail: { root: [-4, -1.5], n: 3, len: 1.4, w: [3, 3, 2], rest: S_TAIL.rest, k: 8, grav: 40 },
  pose: poses(S_TAIL, { head: [2, -1], gy: 12 }),
  head: head({ sk: [2.2, 2.3], sn: [0.9, 0.9, 2.6, 2.6, 2], tip: 0.5, nose: '#2a2224', ear: ['droop', 2.8, 2], earAt: [-0.8, -0.6], eye: [1, -0.4], iris: '#e8d9a8',
    extra: (B, P, x, y, a) => {
      if (B.mode !== 'eat' || a < 2) { voval(x - 1.1, y - 2, 2.2, 1.5, P.col.wool); }   // el copete de lana
      if (P.sex !== 'M' || P.baby) return;                                // el carnero: el cuerno da toda la vuelta
      const H = ['#8a7452', '#c4ac7c', '#e2d0a2'], X = Math.round(x - 1.5), Y = Math.round(y - 0.6);
      R(X - 1, Y - 2, 3, 1, H[2]); R(X - 2, Y - 1, 1, 3, H[1]); R(X - 1, Y + 2, 3, 1, H[0]); R(X + 2, Y, 1, 2, H[1]); R(X, Y, 1, 1, H[1]); px(X - 1, Y - 1, H[2]); px(X + 1, Y - 1, H[1]);
    } }),
  pal: c => { const dark = lum(c) < 120, face = dark ? '#6a5a50' : '#4a4044'; return { base: c, back: c, belly: shade(c, 0.9), backAt: -2, bias: -0.42, wool: mix(c, '#ffffff', dark ? 0.05 : 0.2), head: face, muzzle: mix(face, '#c0a890', 0.22), ear: face, inEar: '#8a6a68',
    far: '#3a3238', near: face, paw: '#241e20', farPaw: '#1a1618', dark: '#1e1a18', tail: c, rim: shade(c, 0.45) }; } };

// cabra: ágil, cuernos para atrás (el chivo más largos), barba, cola parada
const G_TAIL = { rest: [-2.2, -2.0], run: [-2.0, -1.8], lie: [-2.4, -2.4], flee: [-1.9, -1.7] };
B.goat = { W: 44, H: 28, hipX: -6, shX: 6, hipH: 9, shH: 9.2, r: [3.5, 3.5, 3.6, 3.7], bk: [0.12, -0.04, 0, 0.02], neck: [2, -3], neckR: 2.2, headR: 2.4, fur: { n: 0.22, e: 0.2, s: 1.8 },
  legs: legs(-6, 6, { a: 3.4, c: 2.3 }, { a: 3.5, c: 1.9 }),
  gaits: { walk: WALK(4.5), run: GALLOP(9, 2.4, 0.9) },
  tail: { root: [-3, -2.2], n: 2, len: 1.5, w: [2, 2], rest: G_TAIL.rest, k: 12, grav: 10 },
  pose: poses(G_TAIL, { head: [2, -2], gy: 12 }),
  head: head({ sk: [2.2, 2.2], sn: [1, 0.7, 3.4, 2.4, 1.7], tip: 0.4, nose: '#3a2a2a', ear: ['side', 3, 2], earAt: [-1, -0.6], eye: [0.9, -0.4], iris: '#e0b04a',
    behind: (B, P, x, y) => horn(P, x + 1, y, '#6a5e54'),
    extra: (B, P, x, y, a) => {
      horn(P, x, y, '#a89878');
      if (P.baby) return;
      const [bx, by] = rot(a, 2.6, 2.2), n = P.sex === 'M' ? 3 : 2; line(x + bx, y + by, x + bx - 0.4, y + by + n - 1, P.col.beard, 1); if (n > 2) px(Math.round(x + bx - 1), Math.round(y + by), P.col.beard);   // la barba
    } }),
  pal: c => pal(c, { back: lum(c) > 180 ? shade(c, 0.94) : shade(c, 0.72), belly: mix(c, CREAM, 0.6), muzzle: mix(c, '#fff4e0', 0.4), near: c, limb2: mix(c, shade(c, 0.7), 0.5), beard: lum(c) > 180 ? '#b8ac9c' : shade(c, 0.55), paw: '#2e2626', hoof: true, inEar: '#d8a090' }) };
function horn(P, x, y, c) {                                               // hacia arriba y atrás, en arco; los del chivo, casi hasta la cruz
  if (P.baby) return;
  const n = P.sex === 'M' ? 6 : 4;
  for (let k = 0; k < n; k++) { const u = k / 5, X = Math.round(x - 0.6 - u * u * 4.6), Y = Math.round(y - 2.4 - Math.sin(u * 2.2) * 3.4); R(X, Y, k < n / 2 ? 2 : 1, 1, k % 2 && k < n - 1 ? shade(c, 0.8) : c); }
}

// ciervo: patas largas y finas, cuello largo, orejas grandes; el macho con astas; colita blanca que levanta al huir;
// la hembra y el cervato con pintas claras
const D_TAIL = { rest: [2.0, 1.9], run: [-2.1, -1.9], flee: [-1.8, -1.5], lie: [2.4, 2.4], up: [-2.3, -2.2] };
B.deer = { W: 46, H: 34, hipX: -6.5, shX: 6.5, hipH: 11, shH: 11.5, r: [3.6, 3.1, 3.5, 3.8], bk: [0.1, 0.12, 0, 0], neck: [2.2, -4.5], neckR: 2, headR: 2.2,
  legs: legs(-6.5, 6.5, { a: 4.3, c: 3, w: 2, w2: 1, m: 4 }, { a: 4.6, c: 2.4, w: 2, w2: 1, m: 3 }),
  gaits: { walk: WALK(5.5, 1.5), run: GALLOP(12, 3.2, 1.3) },
  tail: { root: [-3.2, -2], n: 2, len: 1.6, w: [3, 2], rest: D_TAIL.rest, k: 12, grav: 15, col: () => CREAM },
  pose: { ...poses(D_TAIL, { head: [2, -3], walkHead: [3, -2], alertHead: [1, -5], gy: 14, df: 0.72 }), graze: { h: 1, f: 0.86, fx: [0, 2], head: [3, 14], snout: 1.3, ground: true } },
  head: head({ sk: [2.1, 2], sn: [1, 0.5, 3.6, 2.4, 1.5], tip: 0.35, nose: '#231c1e', ear: ['high', 4.2, 2], earAt: [-1.2, -1], eye: [0.9, -0.3], tall: true, glint: '#f6ead0',
    behind: (B, P, x, y) => antler(P, x + 1.2, y, 1, '#6e523a'), extra: (B, P, x, y) => antler(P, x - 0.4, y, -1, '#b08e62') }),
  neckCol: { bellyAt: 0.62 },
  pal: c => pal(c, { back: shade(c, 0.8), belly: mix(c, CREAM, 0.72), bellyAt: 0.66, muzzle: mix(c, CREAM, 0.55), near: c, limb2: mix(c, CREAM, 0.12), sock: mix(c, '#5a4236', 0.35), farSock: shade(c, 0.55), paw: '#2e2424', spot: '#f8eccc', inEar: '#f0d8b8', ear: shade(c, 0.88) }),
  spotsOf: (q, sex, young) => (sex === 'M' && !young ? null : dots(q, 9)) };
// alce: el más alto de todos, patas largas y claras, joroba en los hombros, hocico largo que cuelga y barba bajo la garganta; el macho con astas en pala. La cría, rojiza y sin pintas.
const MO_TAIL = { rest: [1.8, 1.7], run: [1.9, 1.8], lie: [2.3, 2.3] };
const ANTLER = ['....h....h', '.h..hh..hh', '.hh.hhh.hh', 'hhhhhhhhhh', 'dhhhhhhhh.', '.ddhhhhd..', '...dddd...'];
B.moose = { W: 58, H: 42, hipX: -7, shX: 7, hipH: 14, shH: 15.2, r: [4.2, 4.2, 4.9, 5.4], bk: [0.02, 0, 0.06, 0.34], neck: [2.6, -2.2], neckR: 3, headR: 2.6,
  legs: legs(-7, 7, { a: 5.1, c: 4.4, w: 2, w2: 2, m: 4.6 }, { a: 5.6, c: 4.6, w: 2, w2: 2, m: 4.6 }),
  gaits: { walk: WALK(6), run: TROT(11, 2.6) },
  tail: { root: [-3.6, -2.2], n: 2, len: 1.2, w: [2, 1], rest: MO_TAIL.rest, k: 12, grav: 25 },
  pose: { ...poses(MO_TAIL, { head: [2.6, -0.4], walkHead: [3.2, 0.4], alertHead: [2.2, -2.4], sn: 0.42, gy: 18, df: 0.7 }), graze: { h: 0.96, f: 0.74, fx: [0, 3], head: [4, 18], snout: 1.3, ground: true }, reach: { h: 1, f: 1.05, head: [3.4, -4.2], snout: -0.25 } },
  head: head({ sk: [2.4, 2.3], sn: [1.3, 0.7, 6.4, 3, 3.6], tip: 0.42, nose: '#1c1614', noseAt: [0.6, -0.4], ear: ['side', 3.8, 2], earAt: [-1.5, -1.2], eye: [1, -0.6], tall: true, glint: '#e8d8c0',
    behind: (B, P, x, y) => palm(P, x + 1.4, y, true),
    extra: (B, P, x, y, a) => {
      if (!P.baby) { const [bx, by] = rot(a * 0.3, 0.8, 2.4), n = P.sex === 'M' ? 4 : 2, sw = Math.round(Math.sin((B.ph ?? 0) * 6.283)); line(x + bx, y + by, x + bx + sw * 0.5, y + by + n, P.col.beard, P.sex === 'M' ? 2 : 1); }   // la barba
      palm(P, x - 1, y, false);
    } }),
  neckCol: { bellyAt: 0.8 },
  pal: c => pal(c, { back: shade(c, 0.72), belly: shade(c, 0.86), muzzle: mix(c, '#a89078', 0.34), near: c, limb: shade(c, 0.96), limb2: mix(c, '#cbb79c', 0.62), sock: mix(c, '#d8c8b0', 0.68), far: shade(c, 0.66), farSock: mix(c, '#8a7a68', 0.5), paw: '#241c1a', farPaw: '#1c1614', hoof: true, ear: shade(c, 0.9), inEar: mix(c, '#c8a890', 0.5), beard: shade(c, 0.55), dark: shade(c, 0.45) }) };
function palm(P, x, y, far) {                                             // el asta en pala: ancha, con las puntas para arriba y para adelante
  if (P.sex !== 'M' || P.baby) return;
  const h = far ? '#8a7050' : '#c8a878', d = far ? '#6a543a' : '#97794f', X = Math.round(x - (far ? 1 : 9)), Y = Math.round(y - 11);
  line(x, y - 2, x + (far ? 2 : -2.4), y - 5, d, 1);
  for (let r = 0; r < ANTLER.length; r++) for (let k = 0; k < 10; k++) { const ch = ANTLER[r][far ? k : 9 - k]; if (ch !== '.') px(X + k, Y + r, ch === 'h' ? (r < 3 ? shade(h, 1.12) : h) : d); }
}
function antler(P, x, y, s, c) {                                          // asta: un tronco que se arquea hacia adelante con sus puntas
  if (P.sex !== 'M' || P.baby) return;
  const L = shade(c, 1.2);
  line(x, y - 2, x + s * 1.2 - 0.6, y - 4.6, c, 1); line(x + s * 1.2 - 0.6, y - 4.6, x + s * 2 + 0.6, y - 8, c, 1);
  line(x + s * 0.8, y - 3.6, x + s * 0.8 + 2.4, y - 5, c, 1); line(x + s * 1.6, y - 6, x + s * 1.6 - 2, y - 8, c, 1);
  px(Math.round(x + s * 2 + 0.6), Math.round(y - 8), L); px(Math.round(x + s * 0.8 + 2.4), Math.round(y - 5), L); px(Math.round(x + s * 1.6 - 2), Math.round(y - 8), L);
}

// jabalí: macizo, más alto adelante, jeta larga, cerdas en el lomo, colmillos el macho
const BO_TAIL = { rest: [2.3, 1.7, 1.6], run: [2.7, 2.6, 2.5], lie: [2.6, 2.8, 2.9] };
B.boar = { W: 48, H: 28, hipX: -7, shX: 7, hipH: 7.6, shH: 8.4, r: [3.9, 4.1, 4.7, 5], bk: [-0.08, 0, 0.08, 0.12], neck: [2, -1], neckR: 3.4, headR: 2.8, fur: { n: 0.34, e: 0.35, s: 1.5 },
  legs: legs(-7, 7, { a: 2.6, c: 1.8, w: 2, w2: 2 }, { a: 2.7, c: 1.6, w: 2, w2: 2 }),
  gaits: { walk: TROT(4, 1), run: GALLOP(8, 2) },
  tail: { root: [-3.8, -1.8], n: 3, len: 1.4, w: [1, 1, 1], rest: BO_TAIL.rest, k: 8, grav: 30 },
  pose: poses(BO_TAIL, { head: [2, 0], walkHead: [3, 1], gy: 10, gf: 0.8 }),
  head: head({ sk: [2.9, 2.8], sn: [1.3, 0.9, 4.4, 3.4, 2.4], tip: 0.3, nose: '#4a3436', noseAt: [0.7, -0.5], nose2: true, ear: ['point', 2.8, 2], earAt: [-1.2, -1.8], eye: [0.9, -0.5], eyeC: '#120d0c',
    extra: (B, P, x, y, a) => { if (P.sex === 'M' && !P.baby) { const [tx, ty] = rot(a, 3.7, 1.6), X = Math.round(x + tx), Y = Math.round(y + ty); px(X, Y, '#d8ccb0'); px(X, Y - 1, '#f8f0dc'); px(X + 1, Y - 2, '#f8f0dc'); } } }),   // el colmillo, curvo
  over: (B, P) => {                                                      // la crin: mechones parados desde la nuca hasta el anca, más altos en la cruz
    const S = B.spine;
    if (P.baby) return;
    for (let k = 0; k < 9; k++) {
      const u = 0.75 + k * 0.28, i = Math.min(2, Math.floor(u)), f = u - i, x = S[i][0] + (S[i + 1][0] - S[i][0]) * f, y = S[i][1] + (S[i + 1][1] - S[i][1]) * f - (P.r[i] + (P.r[i + 1] - P.r[i]) * f) * (1 + (P.bk?.[i + 1] ?? 0) * 0.8);
      line(x, y + 1, x - 0.8, y - (k > 3 ? 1.4 : 0.5), k & 1 ? P.col.dark : P.col.mane, 1);
    }
  },
  pal: c => pal(c, { spot: '#c9a878', muzzle: '#a07c70', paw: '#241c1c', back: shade(c, 0.7), belly: mix(c, '#a08a72', 0.4), near: c, limb2: shade(c, 0.66), far: shade(c, 0.6), mane: shade(c, 0.6), dark: shade(c, 0.45), cheek: mix(c, '#b09a80', 0.35) }),
  spotsOf: (q, sex, young) => (young ? streaks(q) : null) };

// cerdo: rosado, panzón, jeta chata de disco, orejas caídas sobre la cara, cola en tirabuzón que no para
const P_TAIL = { rest: [3.6, 4.6, 5.6], run: [3.4, 4.4, 5.4], lie: [3.6, 4.6, 5.6] };
B.pig = { W: 48, H: 28, hipX: -7, shX: 7, hipH: 7.8, shH: 8, r: [4.6, 4.9, 5, 4.6], bk: [0.04, 0.02, -0.02, 0], neck: [2, -1], neckR: 3.4, headR: 3,
  legs: legs(-7, 7, { a: 2.5, c: 1.6, w: 2, w2: 2 }, { a: 2.5, c: 1.5, w: 2, w2: 2 }),
  gaits: { walk: TROT(3.6, 1), run: GALLOP(7, 1.8, 0.8) },
  tail: { root: [-4.4, -2], n: 3, len: 1.1, w: [1, 1, 1], rest: P_TAIL.rest, k: 14, grav: 5 },
  pose: poses(P_TAIL, { head: [2, 0], walkHead: [3, 1], gy: 10, gf: 0.78 }),
  head: head({ sk: [3, 2.9], sn: [1.6, 0.9, 2.8, 3.4, 3], tip: 0.3, nose: '#a85a62', noseAt: [0.8, -0.5], nose2: true, ear: ['flop', 3, 3], earAt: [-1.2, -2.2], eye: [1.3, -0.1] }),
  pal: c => pal(c, { back: c, belly: mix(c, '#fff0e4', 0.2), muzzle: mix(c, '#d07078', 0.4), ear: mix(c, '#c86a70', 0.4), far: mix(shade(c, 0.8), '#b06a70', 0.3), near: c, paw: '#7a5450', farPaw: '#5a3e40', hoof: true, rim: shade(c, 0.55) }) };

// cerdolí: la cruza. El cuerpo largo y panzón del cerdo con el pelo del jabalí: jeta a medio camino, orejas que se le doblan en
// la punta, crin corta, colmillo chico el macho, y manchas claras que cada uno tiene (o no) a su manera; de cría, rayas borrosas
const CE_TAIL = { rest: [2.7, 2.2, 3.4], run: [2.9, 2.8, 3.6], lie: [2.8, 3, 3.6] };
B.cerdoli = { W: 48, H: 28, hipX: -7, shX: 7, hipH: 7.8, shH: 8.3, r: [4.3, 4.6, 4.9, 4.8], bk: [-0.02, 0.01, 0.03, 0.06], neck: [2, -1], neckR: 3.4, headR: 2.9, fur: { n: 0.24, e: 0.28, s: 1.4 },
  legs: legs(-7, 7, { a: 2.6, c: 1.7, w: 2, w2: 2 }, { a: 2.6, c: 1.6, w: 2, w2: 2 }),
  gaits: { walk: TROT(3.8, 1), run: GALLOP(7.5, 1.9, 0.9) },
  tail: { root: [-4.1, -1.9], n: 3, len: 1.3, w: [1, 1, 1], rest: CE_TAIL.rest, k: 10, grav: 16 },
  pose: poses(CE_TAIL, { head: [2, 0], walkHead: [3, 1], gy: 10, gf: 0.79 }),
  head: head({ sk: [2.9, 2.8], sn: [1.4, 0.9, 3.6, 3.4, 2.7], tip: 0.3, nose: '#84525a', noseAt: [0.7, -0.5], nose2: true, ear: ['flop', 2.6, 2], earAt: [-1.2, -2.2], eye: [1.1, -0.3], eyeC: '#120d0c',
    extra: (B, P, x, y, a) => { if (P.sex === 'M' && !P.baby) { const [tx, ty] = rot(a, 3.2, 1.6), X = Math.round(x + tx), Y = Math.round(y + ty); px(X, Y, '#d8ccb0'); px(X, Y - 1, '#f8f0dc'); } } }),
  over: (B, P) => {                                                      // la crin, corta: solo en la nuca y la cruz
    const S = B.spine;
    if (P.baby) return;
    for (let k = 0; k < 5; k++) {
      const u = 1.7 + k * 0.28, i = Math.min(2, Math.floor(u)), f = u - i, x = S[i][0] + (S[i + 1][0] - S[i][0]) * f, y = S[i][1] + (S[i + 1][1] - S[i][1]) * f - (P.r[i] + (P.r[i + 1] - P.r[i]) * f);
      line(x, y + 1, x - 0.6, y - 0.4, k & 1 ? P.col.dark : P.col.mane, 1);
    }
  },
  pal: (c, sp) => pal(c, { spot: mix(c, sp, 0.75), muzzle: mix(c, '#d08a86', 0.55), ear: shade(c, 0.72), paw: '#33282a', farPaw: '#282022', hoof: true, back: shade(c, 0.8), belly: mix(c, '#d0a898', 0.35), near: c, limb2: shade(c, 0.76), far: shade(c, 0.64), mane: shade(c, 0.62), dark: shade(c, 0.48), cheek: mix(c, '#d8a898', 0.3), rim: shade(c, 0.45) }),
  spotsOf: (q, sex, young) => (young ? streaks(q).filter((_, i) => i % 3) : q < 0.55 ? patches(q, 3, 2.5, 6) : null) };

// oso: enorme, con joroba en los hombros, anda con las patas de un mismo lado casi juntas, cabeza redonda de orejas redondas
const BE_TAIL = { rest: [2.2, 2.0], run: [2.6, 2.4], lie: [2.6, 2.6] };
B.bear = { W: 54, H: 32, hipX: -8, shX: 8, hipH: 9.6, shH: 10, r: [5, 5, 5.3, 5.4], bk: [-0.04, 0, 0.04, 0.16], neck: [2, -1], neckR: 3.8, headR: 3, fur: { n: 0.3, e: 0.4, s: 2.1 },
  legs: legs(-8, 8, { a: 3.4, c: 2, w: 4, w2: 3, paw: 4, m: 6 }, { a: 3.6, c: 1.8, w: 4, w2: 3, paw: 4, m: 5 }),
  gaits: { walk: { duty: 0.66, offs: [0, 0.5, 0.12, 0.62], stride: 5, lift: 1.2, bob: 0.6 }, run: GALLOP(9, 2.2, 1) },
  tail: { root: [-4.6, -1.5], n: 2, len: 1.2, w: [2, 2], rest: BE_TAIL.rest, k: 10, grav: 20 },
  pose: poses(BE_TAIL, { head: [2, 1], walkHead: [3, 2], gy: 11, gf: 0.82, up: 2.35, upx: [2, -11], upHead: [1.5, -3], hand: [3, 5] }),
  head: head({ sk: [3.4, 3.2], sn: [1.9, 1, 3.2, 3.2, 2.2], tip: 0.72, nose: '#1c1516', nose2: false, ear: ['round', 1.7], earAt: [-1.8, -2.5], eye: [1.6, -0.5], eyeC: '#120d0c' }),
  pal: c => pal(c, { back: shade(c, 0.82), belly: shade(c, 0.86), muzzle: mix(c, '#d8b080', 0.55), near: c, limb2: shade(c, 0.84), far: shade(c, 0.62), paw: shade(c, 0.46), farPaw: shade(c, 0.38), ear: shade(c, 0.9), inEar: shade(c, 0.5), crown: c }) };

// oso polar: más largo que el pardo y sin joroba, cuello largo, cabeza chica y chata, orejas chiquitas. El pelo, blanco tirando a crema
B.polar = { ...B.bear, hipH: 10, r: [5.5, 5.3, 5, 4.6], bk: [0, 0, 0.02, 0.04], neck: [4.2, -0.8], neckR: 3.2, headR: 2.6, fur: { n: 0.22, e: 0.4, s: 2.1 },
  pose: poses(BE_TAIL, { head: [3, 1], walkHead: [4, 2.6], alertHead: [2, -3], gy: 11, gf: 0.82, up: 2.35, upx: [2, -11], upHead: [1.5, -3], hand: [3, 5] }),
  head: head({ sk: [3, 2.6], sn: [1.8, 0.7, 3.8, 2.8, 2], tip: 0.5, nose: '#14161c', nose2: true, ear: ['round', 1.2], earAt: [-1.8, -2], eye: [1.5, -0.5], eyeC: '#12141a' }),
  pal: () => ({ base: '#f1ecdc', back: '#fbf8ee', belly: '#d9d3c0', near: '#efe9d8', limb2: '#dcd6c4', far: '#bfbdb4', paw: '#cbc5b4', farPaw: '#a9a8a2', ear: '#dfd8c6', inEar: '#8a8680', crown: '#fbf8ee', muzzle: '#e6dfcc', dark: '#8d8a84', lid: '#8d8a84', rim: '#59656f' }) };

// elefante: un cuerpo de otro tamaño (sus medidas son a la mitad: data/species.js lo agranda al doble), patas como columnas,
// orejas grandes que abanica, colmillos y la trompa, que hace casi todo: arranca pasto, baja ramas, lleva agua a la boca, se
// tira tierra, huele el aire y toca a los suyos. Adónde va la punta lo decide trunkAt según lo que está haciendo.
const E_TAIL = { rest: [1.9, 1.7, 1.6, 1.55], run: [2.6, 2.5, 2.4, 2.4], lie: [2.6, 2.9, 3.1, 3.1], up: [-2.9, -2.8, 3.0, 2.8] };
const EPOSE = poses(E_TAIL, { head: [2.2, -0.6], walkHead: [2.4, -0.2], sn: 0, alertHead: [2.2, -2], gy: 2 });
const EHEAD = { ground: false, f: 1, fx: [0, 0], snout: 0 };             // no agacha la cabeza ni las manos: para eso está la trompa
B.elephant = { big: true, W: 60, H: 34, hipX: -5.2, shX: 5.6, hipH: 10.8, shH: 11.2, r: [3.8, 4.5, 4.6, 4.5], bk: [-0.04, 0.04, -0.02, 0.18], neck: [2.6, -2], neckR: 3.6, headR: 4, fur: { n: 0.12, e: 0, s: 2.6 },
  legs: legs(-5.8, 5.6, { a: 3.95, c: 2, w: 3, w2: 6, paw: 7, m: 9 }, { a: 3.95, c: 2, w: 3, w2: 6, paw: 7, m: 8 }).map(L => ({ ...L, pillar: true, m: L.front ? 9.5 : 11 })),
  gaits: { walk: { duty: 0.7, offs: [0, 0.5, 0.2, 0.7], stride: 3.6, lift: 0.9, bob: 0.4 }, run: { duty: 0.55, offs: [0, 0.5, 0.2, 0.7], stride: 5.4, lift: 1.4, bob: 0.7 } },   // no galopa: corre caminando rápido
  tail: { root: [-4.2, -1.8], n: 4, len: 1.7, w: [1, 0.6, 0.6, 1], rest: E_TAIL.rest, k: 5, grav: 40, col: (i, n) => (i === n ? '#2e2a2c' : null) },
  pose: { ...EPOSE, ...Object.fromEntries(['graze', 'eat', 'drink', 'root', 'browse', 'reach', 'dig', 'butt', 'bite'].map(k => [k, { ...EPOSE[k], ...EHEAD, h: 1, head: k === 'reach' ? [2.2, -1.6] : k === 'butt' || k === 'bite' ? [3, 1] : [2.4, 0.2] }])),
    run: { ...EPOSE.run, h: 0.97, f: 0.97, head: [2.8, -0.6], snout: 0, tail: E_TAIL.up }, flee: { ...EPOSE.flee, h: 0.97, f: 0.97, head: [2.8, -0.8], snout: 0, tail: E_TAIL.up },
    doze: { h: 0.98, f: 0.98, head: [2.2, 1], snout: 0 },                 // el grande duerme parado, con la trompa floja
    sleep: { ...EPOSE.sleep, h: 0.46, f: 0.44, head: [2.6, 1.6], ground: false, snout: 0, tail: E_TAIL.lie }, lie: { ...EPOSE.lie, h: 0.48, f: 0.52, head: [2.2, -0.4], snout: 0 },
    swim: { ...EPOSE.swim, h: 0.7, f: 0.72, head: [2.2, -1.6] } },
  head: elephantHead, neckCol: {},
  pal: c => pal(c, { back: shade(c, 1.04), belly: shade(c, 0.84), near: c, limb: c, limb2: shade(c, 0.93), far: shade(c, 0.68), sock: shade(c, 0.93), farSock: shade(c, 0.66), paw: mix(c, '#d8ccb8', 0.45), farPaw: shade(c, 0.6), hoof: false,
    ear: shade(c, 0.87), inEar: mix(c, '#b08a80', 0.28), earFar: shade(c, 0.64), muzzle: c, tusk: '#f2e8cf', tuskFar: '#c8bca0', dark: shade(c, 0.55), rim: shade(c, 0.36) }) };
// Lo que hace la trompa: [punta x, y, codo x, y] desde donde nace, en píxeles de un adulto; oreja: cuánto la abre (0 a 1).
const TRUNK = { hang: [3, 21, 4, 9], ground: [9, 23, 6, 8], mouth: [-2, 5, 12, 13], up: [9, -17, 14, 5], sniff: [15, 0, 6, 13], call: [11, -13, 15, 3], back: [-12, -19, 9, -15], run: [8, 14, 7, 5], touch: [14, 19, 9, 6], limp: [1, 23, 3, 10], floor: [13, 9, 6, 9] };
const wave = (t, q, per, on) => ((t / per + q) % 1) < on;
function trunkAt(act, mode, t, s, still) {
  const q = s.q ?? 0;
  let k = 'hang', ear = 0.32 + 0.3 * Math.max(0, Math.sin(t * 1.5 + q * 6)) ** 2;   // abanica: las orejas le sacan el calor
  if (act === 'dust' || act === 'spray') k = wave(t, q, 3.2, 0.5) ? 'ground' : 'back';
  else if (act === 'touch') k = 'touch';
  else if (mode === 'snarl' || act === 'snarl' || act === 'crow') { k = 'call'; ear = 1; }
  else if (mode === 'butt' || mode === 'bite') { k = 'run'; ear = 1; }
  else if (mode === 'graze' || mode === 'root' || mode === 'eat' || mode === 'dig') k = wave(t, q, 2.6, 0.62) ? 'ground' : 'mouth';
  else if (mode === 'drink') k = wave(t, q, 3.4, 0.55) ? 'ground' : 'mouth';
  else if (mode === 'browse' || mode === 'reach' || mode === 'rear') k = wave(t, q, 3, 0.6) ? 'up' : 'mouth';
  else if (mode === 'alert' || mode === 'listen') { k = wave(t, q, 5, 0.6) ? 'sniff' : 'hang'; ear = 0.9; }
  else if (mode === 'run' || mode === 'flee') { k = 'run'; ear = mode === 'flee' ? 0.5 : 0.8; }
  else if (mode === 'doze') { k = 'limp'; ear = 0.25; }
  else if (mode === 'sleep' || mode === 'lie') k = 'floor';
  else if (mode === 'swim') k = 'up';
  const T = TRUNK[k], sway = still ? 0 : Math.sin(t * 1.7 + q * 6) * (k === 'hang' || k === 'touch' ? 2 : k === 'limp' ? 0.5 : 1);
  return [T[0] + sway, T[1] - Math.abs(sway) * 0.3, T[2] + sway * 0.4, T[3], ear * 6];
}
function elephantHead(B, P, x, y) {
  const c = P.col, q = (P.k ?? 1) ** 2 / 2, T = B.tk ?? [...TRUNK.hang, 2.5], open = T[4] / 6, kid = !!P.baby, m = P.sex === 'M';
  const bx = x + 6.2 * q, by = y + 1.6 * q, floor = -1.2 * q;              // la trompa nace adelante, entre los ojos y la boca
  const erx = (5.4 + 3.2 * open) * q, ery = (8.8 + 1 * open) * q, ex = x - (4.4 + 2.2 * open) * q, ey = y + 1.6 * q;
  if (open > 0.7) flesh([[x + 1 * q, y - 3 * q, 3 * q], [x + 2.5 * q - 6 * open * q, y - 8 * q, 3.4 * q]], { base: c.earFar }, { plain: true });   // la otra oreja, abierta, asoma por arriba
  const tusk = far => {                                                  // el colmillo sale al lado de la trompa y sube en curva
    if (kid) return;
    const L = (m ? 1 : 0.62) * q, tx = x + (far ? 6.6 : 4.8) * q, ty = y + 6.4 * q, C = far ? c.tuskFar : c.tusk;
    limb(tx, ty, tx + 5 * L, ty + 4 * L, m ? 2 : 1.4, m ? 2 : 1, C, 0); limb(tx + 5 * L, ty + 4 * L, tx + 10 * L, ty + 2.6 * L, m ? 2 : 1, 1, C, 0);
  };
  tusk(true);
  if (B.gape > 0.2 || T[1] < 8) flesh([[x + 2.5 * q, y + 6 * q, 2 * q], [x + 5.4 * q, y + (7.4 + B.gape) * q, 1.1 * q]], { base: shade(c.base, 0.72) }, { plain: true });   // la boca, debajo de la trompa
  voval(x, y - 0.6 * q, 7 * q, 7.2 * q, { base: c.base, back: c.back, belly: c.belly, backAt: -0.5, bellyAt: 0.6 }, { seam: true });   // el cráneo
  voval(x + 2.6 * q, y + 2.8 * q, 4.6 * q, 4.6 * q, c.base, { plain: true });                                                        // la cara y la mejilla
  // la trompa: una curva que se afina, con sus arrugas
  const S = [], n = 9;
  for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, X = v * v * bx + 2 * u * v * (bx + T[2] * q) + u * u * (bx + T[0] * q), Y = v * v * by + 2 * u * v * (by + T[3] * q) + u * u * (by + T[1] * q), r = (3.1 - 1.9 * u) * q; S.push([X, Math.min(Y, floor - r * 0.4), Math.max(0.8, r)]); }
  flesh(S, { base: c.base, back: c.back, belly: c.belly, bellyAt: 0.5 }, { seam: true });
  for (let i = 1; i < n - 1; i++) { const [X, Y, r] = S[i], [X2, Y2] = S[i + 1], d = Math.hypot(X2 - X, Y2 - Y) || 1, ax = -(Y2 - Y) / d, ay = (X2 - X) / d; if (q > 0.6) line(X + ax * r * 0.2, Y + ay * r * 0.2, X + ax * r * 0.9, Y + ay * r * 0.9, shade(c.base, 0.8), 1); }
  tusk(false);
  const IX = Math.round(x + 2.6 * q), IY = Math.round(y - 0.6 * q);
  if (B.shut) R(IX - 1, IY, 2, 1, c.dark); else { R(IX - 1, IY - 1, 3, 1, shade(c.base, 0.78)); px(IX, IY, '#1a1412'); if (q > 0.6) px(IX + 1, IY, '#c89a5a'); }
  // la oreja, grande como un abanico: cuelga sobre el hombro; abierta, se ve entera
  flesh([[ex + erx * 0.3, ey - ery * 0.45, erx * 0.8], [ex, ey, erx], [ex + erx * 0.2, ey + ery * 0.55, erx * 0.55]], { base: c.ear, back: shade(c.ear, 1.08), belly: shade(c.ear, 0.86), backAt: -0.5, bellyAt: 0.5 }, { seam: true });
  if (q > 0.6) { line(ex + erx * 0.5, ey - ery * 0.3, ex - erx * 0.3, ey + ery * 0.1, c.inEar, 1); line(ex + erx * 0.5, ey - ery * 0.1, ex, ey + ery * 0.45, c.inEar, 1); }
}

// conejo: ancas grandes y redondas, patas de atrás largas (el pie entero apoyado), manos cortas, orejas largas, colita
// blanca; anda a saltos: las dos patas de atrás empujan juntas y las manos caen juntas adelante
const R_TAIL = { rest: [-2.6], run: [-2.4], lie: [-2.8] };
const HOP = (stride, lift, bob) => ({ duty: 0.42, offs: [0, 0, 0.5, 0.5], stride, lift, bob, beats: 1 });
B.rabbit = { W: 36, H: 28, hipX: -3.5, shX: 3, hipH: 6, shH: 6.6, r: [4.6, 4, 3.4, 3.2], neck: [1.6, -2], neckR: 2.2, headR: 2.4, fur: { n: 0.18, e: 0.2, s: 1.6 },
  legs: [{ x: -2.5, front: false, near: false, dx: 0.5, dy: 1.5, a: 2.6, b: 2.6, c: 3.4, w: 2, w2: 2, paw: 3 }, { x: -3, front: false, near: true, dx: -0.5, dy: 1.5, a: 2.6, b: 2.6, c: 3.4, w: 3, w2: 2, paw: 3 },
    { x: 3.5, front: true, near: false, dx: 0.5, dy: 1.5, a: 2, b: 2, c: 1.2, w: 1, w2: 1 }, { x: 3, front: true, near: true, dx: -0.5, dy: 1.5, a: 2, b: 2, c: 1.2, w: 1, w2: 1 }],
  gaits: { walk: HOP(5, 2, 2), run: HOP(10, 3, 4) },
  tail: { root: [-4, -1.5], n: 1, len: 1.2, w: [3], rest: R_TAIL.rest, k: 14, grav: 5, col: () => CREAM },
  pose: { ...poses(R_TAIL, { head: [2, -2], gy: 9, gf: 0.85 }), stand: { h: 0.78, f: 0.92, head: [2, -2], snout: 0.15 }, alert: { h: 1.05, f: 1.25, head: [1, -4], snout: 0 },
    tall: { h: 1.2, f: 2.3, fx: [0, -2.5], head: [0.5, -4], snout: -0.2 },   // parada en dos patas, de frente al zorro: "te vi"
    lie: { h: 0.55, f: 0.6, legs: 'fold', fx: [1, 2], head: [1, -1], snout: 0.2 }, sleep: { h: 0.5, f: 0.52, legs: 'fold', fx: [1, 2], head: [1, 0], snout: 0.3 } },
  head: head({ sk: [2.3, 2.1], sn: [1, 0.6, 1.3, 2.2, 1.7], tip: 0.6, nose: '#d8808e', ear: ['long', 5, 2], earAt: [-1, -1.6], eye: [0.9, -0.3] }),
  pal: c => pal(c, { belly: mix(c, CREAM, 0.6), muzzle: mix(c, CREAM, 0.5), near: c, far: shade(c, 0.8), paw: mix(c, CREAM, 0.4), farPaw: shade(c, 0.75), ear: shade(c, 0.85), inEar: '#e8a8b0' }) };

// ratón de campo: chiquito, corre a pasitos rápidos, orejas redondas grandes, cola larga y fina que se arrastra
const M_TAIL = { rest: [3.0, 3.1, 3.2, 3.3, 3.4, 3.5], run: [3.0, 3.05, 3.1, 3.1, 3.1, 3.1] };
B.mouse = { W: 40, H: 22, hipX: -5.5, shX: 4.5, hipH: 5.4, shH: 5, r: [5.6, 5.4, 4.6, 3.6], neck: [6, -2.5], neckR: 2.4, headR: 2.2,
  legs: legs(-4, 4, { a: 1.8, c: 1.4, w: 1, w2: 1, paw: 1 }, { a: 1.8, c: 1, w: 1, w2: 1, paw: 1 }),
  gaits: { walk: TROT(3, 1), run: { duty: 0.45, offs: [0, 0.05, 0.5, 0.55], stride: 5, lift: 1.4, bob: 1.2, beats: 1, flex: 1 } },
  tail: { root: [-3.6, 0.5], n: 6, len: 1.8, w: [1, 1, 1, 1, 1, 1], rest: M_TAIL.rest, k: 3, grav: 50, col: () => '#c98a8a' },
  pose: { ...poses(M_TAIL, { head: [2, 0], gy: 8, gf: 0.8 }), alert: { h: 1.6, f: 2.3, fx: [0, -2], head: [0, -2], snout: -0.2 } },   // vigila parado en dos patas
  head: head({ sk: [1.6, 1.4], sn: [0.8, 0.4, 1.6, 1.6, 0.8], tip: 0.5, nose: '#e88a9a', ear: ['big', 1.1], earAt: [-1.1, -1.4], eye: [0.9, 0] }),
  pal: c => pal(c, { belly: mix(c, CREAM, 0.6), paw: '#e8a8b0', farPaw: '#c88a90', far: shade(c, 0.8), near: c, inEar: '#e8a8b0' }) };

// suricata: cuerpo largo y fino, cabeza ancha de hocico afilado, antifaz oscuro, rayas en el anca y cola fina de punta negra. De centinela
// se para derecha sobre las patas de atrás, con la cola de apoyo y las manos colgando sobre la panza.
const K_TAIL = { rest: [2.6, 2.5, 2.5, 2.6, 2.7, 2.8], run: [3.0, 3.05, 3.1, 3.1, 3.1, 3.1], up: [2.1, 1.95, 1.85, 1.8, 1.8, 1.8], high: [-1.9, -1.7, -1.6, -1.6, -1.6, -1.6], lie: [2.7, 3, 3.1, 3.2, 3.3, 3.4], curl: [2.2, 1.4, 0.6, 0.2, 0, 0] };
B.meerkat = { W: 44, H: 40, hipX: -5, shX: 4.6, hipH: 8.6, shH: 8.2, r: [3.5, 3.2, 3, 2.8], bk: [0.04, 0.06, 0, 0], neck: [2, -2.6], neckR: 2.1, headR: 2.3, fur: { n: 0.2, e: 0.2, s: 1.6 },
  legs: legs(-5, 4.6, { a: 3.3, c: 2, w: 3, w2: 2, paw: 2 }, { a: 3.3, c: 1.4, w: 2, w2: 2, paw: 2 }),
  gaits: { walk: TROT(4, 1.2), run: GALLOP(9, 2) },
  tail: { root: [-2.9, -0.4], n: 6, len: 1.9, w: [2, 2, 1, 1, 1, 1], rest: K_TAIL.rest, k: 6, grav: 24, col: (i, n) => (i >= n - 1 ? '#2a211c' : null) },
  pose: { ...poses(K_TAIL, { head: [2.2, -2], gy: 8, gf: 0.85, sh: 0.55, sf: 0.42 }),
    tall: { h: 1.0, f: 2.35, dx: [0, -6.6], legs: 'rear', hand: [0.6, 3.2], head: [0.8, -3.4], snout: -0.05, tail: K_TAIL.up },
    mob: { h: 1.25, f: 1.3, head: [2.4, -1.5], snout: 0.2, tail: K_TAIL.high, fast: true } },
  head: head({ sk: [2.3, 2.1], sn: [1.2, 0.5, 2.9, 1.8, 0.9], tip: 0.7, nose: '#2a1c18', ear: ['big', 0.7], earAt: [-1.7, -0.2], eye: [1, -0.4], iris: '#3a2a20',
    mid: (B, P, x, y, a) => { const [dx, dy] = rot(a * 0.5, 0.9, -0.4), c = P.col.mask; R(Math.round(x + dx - 1.5), Math.round(y + dy - 0.5), 3, 2, c); } }),   // el antifaz
  spotsOf: q => [0, 1, 2, 3, 4].map(i => [1.4 + i * 1.7 + (q * 7 % 1) * 0.4, -0.75, 0.75, null]),   // las rayas del lomo, del medio para atrás
  neckCol: { bellyAt: 0.1 },
  pal: c => pal(c, { belly: mix(c, CREAM, 0.6), muzzle: mix(c, CREAM, 0.55), near: c, far: shade(c, 0.74), paw: shade(c, 0.8), farPaw: shade(c, 0.6), ear: '#3a2c24', inEar: '#2a201c', earFar: '#3a2c24', mask: '#3a2a22', spot: shade(c, 0.7) }) };

// cerdo hormiguero: lomo muy arqueado y ancas pesadas, cola gruesa de canguro que se afina, hocico larguísimo de punta chata, orejas de
// conejo, poco pelo y piel entre gris y rosada; las patas, más oscuras, con uñas como palas. Comiendo, saca la lengua.
const O_TAIL = { rest: [2.5, 2.4, 2.35, 2.35, 2.45, 2.6], run: [2.85, 2.85, 2.9, 3, 3.05, 3.1], up: [2.35, 2.25, 2.2, 2.3, 2.4, 2.6], lie: [2.7, 3, 3.15, 3.25, 3.3, 3.4], curl: [2.3, 1.5, 0.7, 0.25, 0.05, 0] };
B.aardvark = { W: 56, H: 38, hipX: -6.6, shX: 6.2, hipH: 9.4, shH: 7.8, r: [4.9, 5, 4.3, 3.4], bk: [0.12, 0.2, 0.06, 0], neck: [2.6, -0.4], neckR: 2.5, headR: 2.3, fur: { n: 0.14, e: 0.12, s: 1.7 },
  legs: legs(-6.2, 6, { a: 3.4, c: 2.3, w: 4, w2: 3, paw: 3, m: 6 }, { a: 2.9, c: 1.7, w: 3, w2: 3, paw: 4 }),
  gaits: { walk: WALK(4.6, 1.2), run: GALLOP(10, 2.4) },
  tail: { root: [-3.6, -0.2], n: 6, len: 2, w: [5, 4, 3, 3, 2, 1], rest: O_TAIL.rest, k: 7, grav: 18, col: (i, n, c) => (i >= n - 1 ? c.tip : null) },
  pose: { ...poses(O_TAIL, { head: [3, 0.8], walkHead: [3.4, 2.4], alertHead: [2.2, -2.6], sn: 0.55, gy: 8, gf: 0.86, sh: 0.62, sf: 0.42, up: 2.2, upx: [0.6, -7.6], hand: [3.4, 0.4], upHead: [2.6, -1.4] }), browse: { h: 1, f: 0.9, fx: [0, 1], head: [3.8, 3.4], snout: 0.42 } },
  head: head({ sk: [2.2, 2.1], sn: [1.1, 0.5, 5.6, 2.4, 1.5], tip: 0.22, nose: '#7a4f4a', ear: ['long', 4.6, 2], earAt: [-1.1, -1.4], eye: [0.9, -0.1],
    extra: (B, P, x, y, a, tip) => { if (B.food !== 'tongue') return; const u = 0.5 + 0.5 * Math.sin(B.br * 9), [dx, dy] = rot(a, 1.4 + u * 2.6, 0.4); line(tip[0], tip[1], tip[0] + dx, tip[1] + dy, '#e08a92', 1); } }),   // la lengua entra y sale
  neckCol: { bellyAt: 0.4 },
  pal: (c, spot) => pal(c, { back: shade(c, 0.86), belly: mix(c, '#e8c8b4', 0.45), muzzle: mix(c, '#e0b8a8', 0.5), cheek: mix(c, '#e8d0bc', 0.4), near: mix(c, spot, 0.3), limb: mix(c, spot, 0.25), limb2: mix(c, spot, 0.6), far: mix(shade(c, 0.72), spot, 0.35), sock: mix(c, spot, 0.7), farSock: mix(shade(c, 0.7), spot, 0.7), paw: '#d8c8b0', farPaw: '#a09080', ear: mix(c, '#c08a7c', 0.35), inEar: '#d8a294', earFar: shade(c, 0.7), tip: mix(c, '#efe6d8', 0.6) }) };

// nutria: larga y baja, la cabeza ancha y chata, orejas chiquitas, bigotes y una cola gruesa que se va afinando. En tierra anda agachada y a los saltos.
const N_TAIL = { rest: [2.6, 2.65, 2.75, 2.85, 2.95, 3.05, 3.1], run: [2.8, 2.8, 2.85, 2.9, 2.95, 3, 3], up: [2.5, 2.6, 2.8, 3, 3.1, 3.15, 3.2], lie: [2.8, 3, 3.15, 3.2, 3.3, 3.4, 3.5], curl: [2.3, 1.5, 0.7, 0.25, 0.05, 0, 0] };
B.otter = { W: 58, H: 32, hipX: -7.4, shX: 6.6, hipH: 5.8, shH: 5.4, r: [3.9, 3.9, 3.6, 3.3], bk: [0.1, 0.16, 0.06, 0.02], neck: [3, -1], neckR: 2.9, headR: 2.6, fur: { n: 0.08, e: 0.08, s: 1.6 },
  legs: legs(-7.2, 6.6, { a: 2.2, c: 1.4, w: 3, w2: 2, paw: 3 }, { a: 2.1, c: 1.2, w: 3, w2: 2, paw: 3 }),
  gaits: { walk: TROT(3.6, 1.2), run: GALLOP(9, 3) },
  tail: { root: [-3.4, -0.3], n: 7, len: 2, w: [5, 4, 4, 3, 3, 2, 1], rest: N_TAIL.rest, k: 8, grav: 16 },
  pose: { ...poses(N_TAIL, { head: [3.2, -0.6], walkHead: [3.8, 0.2], alertHead: [2.2, -3.4], gy: 7, gf: 0.86, sh: 0.62, sf: 0.52, up: 2.1, upx: [0.6, -7.4], hand: [3.2, 0.6], upHead: [2.4, -1.6] }) },
  head: head({ sk: [2.7, 2.1], sn: [1.5, 0.6, 2.6, 2.4, 2], tip: 0.5, nose: '#1a1412', ear: null, eye: [1.3, -0.5], glint: '#d8d0c4',
    mid: (B, P, x, y, a) => { const [dx, dy] = rot(a * 0.5, -1.6, -1.6); R(Math.round(x + dx - 0.5), Math.round(y + dy), 2, 2, P.col.inEar); px(Math.round(x + dx), Math.round(y + dy), P.col.back); },
    extra: (B, P, x, y, a, tip) => { if (P.baby) return; const [dx, dy] = rot(a, -1.6, 0.9), X = Math.round(tip[0] + dx), Y = Math.round(tip[1] + dy); px(X, Y, '#d8c8b0'); px(X - 2, Y + 1, '#d8c8b0'); } }),   // el nacimiento de los bigotes, con los que siente a los peces
  neckCol: { bellyAt: -0.15 },
  pal: (c, spot) => pal(c, { back: shade(c, 0.86), belly: mix(c, spot, 0.75), bellyAt: 0.3, muzzle: mix(c, spot, 0.65), cheek: mix(c, spot, 0.75), near: c, far: shade(c, 0.7), limb: shade(c, 0.94), limb2: shade(c, 0.86), paw: shade(c, 0.72), farPaw: shade(c, 0.55), inEar: shade(c, 0.6), tailCol: shade(c, 0.92) }) };

// tejón de la miel: bajo, ancho y chato, negro con un manto claro de la frente a la cola, patas cortas y fuertes con garras largas y
// orejas que casi no se ven. Enojado, eriza el manto y para la cola.
const Z_TAIL = { rest: [2.5, 2.6, 2.7, 2.8], run: [2.9, 2.9, 3, 3], up: [-2.0, -1.8, -1.7, -1.6], lie: [2.8, 3, 3.1, 3.2] };
B.ratel = { W: 48, H: 26, hipX: -6.4, shX: 6, hipH: 6.6, shH: 6.4, r: [4.1, 4.1, 4.1, 3.9], bk: [0.02, 0.04, 0.02, 0.02], neck: [2.6, -0.6], neckR: 3.2, headR: 2.6, fur: { n: 0.3, e: 0.3, s: 1.8 },
  legs: legs(-6.2, 6, { a: 2.5, c: 1.6, w: 3, w2: 3, paw: 3 }, { a: 2.5, c: 1.4, w: 3, w2: 3, paw: 3 }),
  gaits: { walk: TROT(4, 1.2), run: GALLOP(8, 2) },
  tail: { root: [-3.6, -1.2], n: 4, len: 1.7, w: [3, 3, 3, 2], rest: Z_TAIL.rest, k: 8, grav: 18, bush: true, col: (i, n) => (i >= n - 1 ? '#1c1817' : null) },
  pose: { ...poses(Z_TAIL, { head: [3, 0], walkHead: [3.6, 0.8], alertHead: [2.4, -2], gy: 8, gf: 0.86, sh: 0.6, sf: 0.5 }) },
  head: head({ sk: [2.8, 2.4], sn: [1.4, 0.7, 2.9, 2.6, 1.9], tip: 0.55, nose: '#15110f', ear: null, eye: [1.4, 0.2], glint: '#d8d0c4',
    mid: (B, P, x, y, a) => { const m = P.col.mantle, [dx, dy] = rot(a * 0.5, -0.6, -2); R(Math.round(x + dx - 1.5), Math.round(y + dy), 4, 1, m); R(Math.round(x + dx - 2), Math.round(y + dy + 1), 3, 1, P.col.mantle2); } }),
  neckCol: { backAt: -0.1 },
  pal: (c, spot) => pal(c, { back: spot, backAt: -0.12, base: c, belly: shade(c, 0.8), bellyAt: 0.8, muzzle: mix(c, '#4a403a', 0.3), near: c, far: shade(c, 0.7), limb: c, limb2: c, paw: shade(c, 0.85), farPaw: shade(c, 0.6), mantle: spot, mantle2: shade(spot, 0.8), rim: '#0f0c0c' }) };

// gallina: dos patas; el cuerpo es un huevo con el ala encima y la cola parada; la cabeza se queda quieta en el aire
// mientras el cuerpo avanza y después se adelanta de golpe (cabeceo); picotea el suelo; al huir aletea
const CH_TAIL = { rest: [-2.2, -2.0], run: [-2.6, -2.8], lie: [-2.4, -2.4] };
B.chicken = { W: 32, H: 30, biped: true, hipX: -2.5, shX: 3, hipH: 8.2, shH: 8.8, r: [4.2, 4.8, 4.4, 3.4], neck: [0.8, -3.5], neckR: 1.8, headR: 2, neckCol: { bellyAt: 2, backAt: -2, hackle: true },
  legs: [{ x: -0.5, front: false, near: false, dx: 1.5, dy: 3.4, a: 2.4, b: 2.6, c: 0.5, w: 1, w2: 1, paw: 3 }, { x: -1, front: false, near: true, dx: 1, dy: 3.4, a: 2.4, b: 2.6, c: 0.5, w: 1, w2: 1, paw: 3 }],
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 4, lift: 1.4, bob: 0.4 }, run: { duty: 0.5, offs: [0, 0.5], stride: 6, lift: 2, bob: 0.8 } },
  tail: { root: [-3.6, -2.4], n: 2, len: 2.2, w: [4, 3], rest: CH_TAIL.rest, k: 10, grav: 10 },
  pose: { ...poses(CH_TAIL, { head: [1.5, -2], gy: 10 }),
    peck: { h: 0.95, f: 0.9, head: [3, 10], snout: 1.3, ground: true, fast: true },
    lie: { h: 0.45, f: 0.45, legs: 'fold', head: [1, -1], snout: 0.1 }, sleep: { h: 0.42, f: 0.42, legs: 'fold', head: [-1, 1], snout: 0.6 },
    flat: { h: 0.36, f: 0.36, legs: 'fold', head: [3.5, 3.5], snout: 0.2 } },   // la clueca aplastada sobre el nido: el cuello estirado hacia adelante, pegado al suelo
  head: head({ sk: [1.9, 1.9], sn: [1.4, 0.3, 1.9, 1.4, 0.6], tip: 1, nose: null, ear: null, eye: [0.9, -0.2],
    extra: (B, P, x, y) => {
      if (P.baby) return;
      const X = Math.round(x), Y = Math.round(y), c = '#d8403c', d = '#a82c34', l = '#f0705c';
      if (P.sex === 'M') { R(X - 2, Y - 3, 4, 1, c); px(X - 2, Y - 4, c); px(X, Y - 4, l); px(X + 1, Y - 3, l); px(X - 3, Y - 2, d); R(X + 1, Y + 1, 1, 3, c); px(X + 2, Y + 2, d); }   // cresta de picos y barbilla larga
      else { R(X - 1, Y - 3, 2, 1, c); px(X, Y - 3, l); px(X + 1, Y + 1, c); }
    } }),
  over: (B, P) => {                                                      // la cola de plumas y el ala (aletea al huir)
    const [x, y] = B.spine[1], f = B.flap ?? 0, C = P.col, T = B.tail, X = Math.round(x), Y = Math.round(y);
    if (!P.baby) {
      if (P.sex === 'M') {                                                // el gallo: plumas largas en arco, verdes y azules
        const [a, b] = [T[0], T[2]];
        [['#1c3a4a', 0], ['#2a6a68', 1], ['#1e4a62', 2], ['#3f8f6a', 3]].forEach(([c, k]) => { line(a.x + k * 0.5, a.y, b.x - 0.6 + k, b.y - 1.4 - k * 0.3, c, 1); line(b.x - 0.6 + k, b.y - 1.4 - k * 0.3, b.x - 3 + k * 0.9, b.y + 1.2 - k * 1.1, c, 1); });
      } else { line(T[0].x + 1, T[0].y, T[2].x + 1.2, T[2].y - 0.6, C.back, 1); line(T[0].x, T[0].y + 1, T[2].x - 1, T[2].y + 0.8, C.wing, 1); }
    }
    if (f) { limb(x + 1, y - 1, x - 2.5, y - 4.5 - f * 2.5, 3, 1, C.wing, 0, true); limb(x + 0.6, y - 0.4, x - 4, y - 2.5 - f * 2, 2, 1, C.wing2, 0); return; }
    voval(x - 0.6, y + 0.1, 2.9, 1.9, C.wing, { seam: true });             // plegada, con las puntas más oscuras
    R(X - 3, Y + 1, 3, 1, C.wing2); px(X - 1, Y, C.wing2);
  },
  pal: c => ({ base: c, back: shade(c, 0.88), belly: mix(c, '#fff4e0', 0.2), hackleC: mix(c, '#f0b850', 0.55), far: '#b87c2a', near: '#e8b23a', paw: '#e8b23a', farPaw: '#b87c2a', muzzle: '#f0b840', wing: shade(c, 0.9), wing2: shade(c, 0.66), dark: shade(c, 0.5), rim: shade(c, 0.45) }) };

// manchas grandes al azar (vaca) y pintas chicas (cierva, cervato)
function rng(q) { let r = Math.floor(q * 1e6) || 7; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
function patches(q, n, a, b) { const r = rng(q), S = []; for (let i = 0; i < n; i++) S.push([r() * 18, -0.8 + r() * 1.3, a + r() * (b - a), null]); return S; }
function streaks(q) { const r = rng(q), S = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) S.push([2 + i * 4.4 + j * 2 + r(), -0.5 + j * 0.62, 1.5, null]); return S; }   // el jabalí bebé: pintas claras en hileras
function dots(q, n) { const r = rng(q), S = []; for (let i = 0; i < n; i++) S.push([3 + r() * 13, -0.55 + r() * 0.5, 0.5, null]); return S; }

const MODE = { ...WOLF_MODE, tall: 'tall', mob: 'mob', held: 'held', snarl: 'bite', graze: 'graze', root: 'root', eat: 'browse', butt: 'butt', peck: 'peck', flat: 'flat', low: 'low', listen: 'listen', leap: 'leap', rear: 'rear', rub: 'rear', scrape: 'stand', lick: 'lick', reach: 'reach', crow: 'crow', proud: 'proud', wash: 'wash', sit: 'sit', glad: 'glad', bark: 'bark', arch: 'arch', dust: 'lie', feed: 'eat', lap: 'browse' };
// El pelaje de invierno (world/winter-coat.js): '#rrggbb~n', de 1 a 8. Empieza por las patas, sigue por la cara y los flancos, y el
// lomo es lo último: a medio mudar tiene manchas blancas.
const WHITE = '#f4f5f4', SNOW_AT = { paw: 0, farPaw: 0, sock: 0, farSock: 0, limb2: 0.05, muzzle: 0.05, cheek: 0.15, belly: 0.1, limb: 0.2, near: 0.25, ear: 0.3, earFar: 0.3, inEar: 0.3, far: 0.3, crown: 0.35, head: 0.35, base: 0.4, back: 0.55 };
const SNOW_TO = { back: '#ffffff', belly: '#dfe4ea', far: '#c3cad4', farPaw: '#b7bfca', farSock: '#bcc4ce', earFar: '#c3cad4', ear: '#e3e7eb', inEar: '#d9b9b8', paw: '#e2e6ea' };
function hue(D0, sp, color, baby) {
  const [c, n] = (color ?? '#8a8a8c').split('~'); let col = D0.pal(c, SPECIES[sp]?.spot ?? '#2e2620');
  if (baby && sp === 'moose') col = D0.pal(mix(color, '#b0683a', 0.6));     // la cría del alce, rojiza
  if (baby && sp === 'chicken') col = chickPal(col);                     // el pollito, amarillo
  if (!n) return col;
  const u = n / 8; col = { ...col };
  for (const k in SNOW_AT) if (col[k]) col[k] = mix(col[k], SNOW_TO[k] ?? WHITE, clamp((u - SNOW_AT[k]) / 0.45, 0, 1));
  col.spot = WHITE; col.rim = mix(col.rim, '#66717f', u); col.dark = mix(col.dark, '#8b929c', u);
  return col;
}
const snowSpots = (color, q) => { const n = +(color?.split('~')[1] ?? 0); return n > 1 && n < 7 ? patches(q, n + 1, 1.5, 3)  : null; };
export const hasBody = sp => !!B[sp] || isSnake(sp);

// El cuadro del animal (con su borde: un tono oscuro de su color, o amarillo si está elegido), centrado en el animal y con
// el suelo en la última fila. o: { species, color, sex, young, shrink, x, y, run, brain, mover, mind, t (ms), pick, face, slope, wet }
const HOLD = new Map();
const isBaby = (sp, young, k) => !!young && (k < 0.9 || !!B[sp].big);
// El cuerpo a su tamaño. El elefante, tan grande, agranda también lo ancho de la caña y del pie (en los demás quedan en píxeles).
const BIG = new Map();
function sized(D0, k, sp, baby) {
  const P = baby ? babyScaled(D0, k, sp) : scaled(D0, k, sp);
  if (!D0.big) return P;
  let Q = BIG.get(P);
  if (!Q) { const m = v => Math.max(1, Math.round(v * k / 2)); BIG.set(P, Q = { ...P, legs: P.legs.map(L => ({ ...L, w2: m(L.w2), paw: m(L.paw), m: m(L.m), px: L.px * k })) }); }
  return Q;
}
let sweepAt = 0;
export function beastBody(e, o) {
  if (isSnake(o.species)) return snakeBody(e, o);
  const sp = o.species, D0 = B[sp], t = o.t / 1000, k = o.shrink ?? 1;
  let h = HOLD.get(e);
  if (!h) HOLD.set(e, h = { id: e });
  h.seen = t;
  if (t > sweepAt) { sweepAt = t + 3; for (const [id, v] of HOLD) if (t - v.seen > 5) HOLD.delete(id); }
  const baby = isBaby(sp, o.young, k), s = motion(h, o.x, o.y, 0, t), P = sized(D0, k, sp, baby);   // las crías con proporciones de bebé
  if (!s.body) s.q = (e * 0.6180339) % 1;                                // sus manchas son siempre las mismas: de cerca, de lejos y muerto
  if (!s.body || s.k !== k || s.sp !== sp) { s.body = newBody(P); s.k = k; s.sp = sp; s.Pc = null; }
  s.pick = !!o.pick; s.fps = o.fps ?? 30;
  const Bd = s.body, act = activity(sp, o.brain, o.mover);
  let mode = MODE[act] ?? 'stand';
  if (sp !== 'dog' && sp !== 'cat' && sp !== 'wolf' && sp !== 'fox' && sp !== 'bear' && sp !== 'ratel' && sp !== 'aardvark' && sp !== 'otter' && mode === 'eat') mode = 'browse';
  if (o.wet && act !== 'drink') mode = 'swim';
  const face = o.face ?? 1;
  if (s.face !== face) { s.face = face; Bd.legs.forEach((L, i) => { L.plant = Bd.trk + P.legs[i].x; L.air = false; }); }   // se dio vuelta: pisa de nuevo
  if (sp === 'elephant') { if (mode === 'sleep' && !baby) mode = 'doze'; else if (act === 'touch' || act === 'spray' || act === 'dust') mode = 'stand'; }   // el grande duerme parado; la cría, echada
  let gape = 0, tear = 0;
  if (act === 'snarl') { gape = Math.sin(t * 7 + s.q * 5) > -0.3 ? 0.7 : 0.35; if (sp === 'bear') mode = 'alert'; }   // gruñe mostrando los dientes, sin tirar el mordisco todavía
  else if (mode === 'bite') { if (t >= (s.lungeAt ?? 0)) { s.lungeU = t + 0.18; s.lungeAt = t + 0.35 + Math.random() * 0.6; } gape = t < s.lungeU ? 1 : 0.2; }
  else if (mode === 'eat') { tear = Math.max(0, Math.sin(t * 5 + s.q * 6)); gape = tear > 0.5 ? 0.6 : 0.2; }
  else if (mode === 'graze') tear = Math.sin(t * 7 + s.q * 4) > 0.5 ? 0.3 : 0;   // arranca el pasto a tirones
  else if (mode === 'root') tear = Math.max(0, Math.sin(t * 6 + s.q * 4));
  else if (mode === 'drink') tear = Math.sin(t * 9) > 0.6 ? 0.3 : 0;
  else if (mode === 'browse') gape = Math.sin(t * 7 + s.q * 4) > 0.3 ? 0.4 : 0;
  else if (mode === 'rear' && act === 'rear' || mode === 'reach') { gape = Math.sin(t * 8 + s.q * 4) > 0.2 ? 0.45 : 0; tear = gape; }
  else if (mode === 'crow') gape = 1;
  else if (mode === 'bark') gape = Math.sin(t * 15 + s.q * 5) > 0.35 ? 0.9 : 0.1;   // ladra de a golpes
  else if (mode === 'arch') gape = 0.6;                                  // bufa
  else if (mode === 'lick') gape = Math.sin(t * 6 + s.q * 4) > 0 ? 0.35 : 0;
  if ((sp === 'wolf' || sp === 'fox' || sp === 'dog') && (mode === 'run' || mode === 'flee')) gape = 0.35;   // jadea
  if (sp === 'bear' && act !== 'snarl' && mode === 'alert' && now(s, 'roar', t, 6, 14, 1.2) >= 0) gape = 1;
  // la mente manda: si vigila mientras pasta, levanta la cabeza
  const scan = o.brain?.job?.scan;
  if ((mode === 'graze' || mode === 'root') && scan) mode = 'alert';
  if (sp === 'meerkat' && mode === 'alert') mode = 'tall';                 // para mirar lejos, se para
  if (mode === 'alert' && o.brain?.job?.tall && P.pose.tall) mode = 'tall';   // la liebre se para en dos patas para que el cazador sepa que lo vio
  if (sp === 'chicken') {                                                // la gallina: picotea, cabecea y aletea al huir
    if (act === 'peck' || (mode === 'stand' && now(s, 'peck', t, 2, 7, 0.25) >= 0)) mode = now(s, 'pk', t, 0.3, 1.1, 0.22) >= 0 || act !== 'peck' ? 'peck' : 'stand';
    Bd.flap = mode === 'flee' && s.v > 0.3 ? Math.sin(t * 40) : act === 'dust' && Math.sin(t * 1.9 + s.q * 6) > 0.1 ? Math.sin(t * 26) : act === 'proud' && Math.sin(t * 3) > 0.5 ? Math.sin(t * 30) : act === 'bite' || o.brain?.job?.type === 'Charge' ? Math.sin(t * 34) : act === 'snarl' ? 0.55 + Math.sin(t * 9) * 0.3 : 0;   // bañándose en tierra, y antes de cantar
  }
  // El cuerpo por dentro (ai/vitality.js): el enfermo con la cabeza gacha y las orejas caídas; el de sarna se sienta a rascarse;
  // con fiebre tiembla; el viejo, el lomo hundido; con los nervios de punta, mira alrededor mucho más seguido.
  const V = o.vital, ill = V?.ill, sick = ill ? Math.min(1, ill.sev) : 0;
  let scratch = false;
  if (ill?.k === 'sarna' && (mode === 'stand' || mode === 'lie') && !o.mover?.path.length) {
    if (now(s, 'scr', t, 2.5, 8 - 5 * sick, 1.6) >= 0) { scratch = true; mode = 'stand'; }
  }
  const nervy = clamp((o.mind?.nervous ?? 0.5) + (V?.stress ?? 0) * 0.6 - sick * 0.4, 0, 1);
  const look = act === 'air' ? [0.5, -1.4 + (Math.sin(t * 22 + s.q * 5) > 0.35 ? -0.7 : 0), -0.4] : [...lookOf(s, t, mode, nervy)];   // (copia: lookOf guarda la suya)   // olfatea el aire: hocico arriba, a golpecitos
  if (mode === 'lick') { look[0] = Math.sin(t * 6 + s.q * 4) * 1.1; look[1] = Math.sin(t * 6 + s.q * 4 + 1) * 1.6; look[2] = 0; }   // lengüetazos de abajo hacia arriba
  if (mode === 'listen') { look[0] = 0; look[1] = Math.sin(t * 1.3) * 0.6; look[2] = Math.sin(t * 2.1) * 0.12; }   // ladea la cabeza para ubicar el ruido
  if (sick > 0.25 && !scratch && (mode === 'stand' || mode === 'walk' || mode === 'lie')) look[1] = (look[1] ?? 0) + Math.round(sick * 3.5);   // cabeza gacha
  if (sp === 'chicken' && s.v > 0.2 && mode !== 'peck') look[0] = (look[0] ?? 0) - ((Bd.ph * 2) % 1) * 3 + 1.5;   // la cabeza quieta en el aire, y después adelante de golpe
  if ((mode === 'stand' || mode === 'walk' || mode === 'graze') && t >= (s.swishAt ?? 0)) { Bd.swish = (Math.random() - 0.5) * (sp === 'cow' ? 2 : 1.2); s.swishAt = t + 2 + Math.random() * 6; }
  if (sp === 'pig' && Math.sin(t * 13 + s.q * 9) > 0.3) Bd.swish = 0.4;  // el cerdo no para de mover la colita
  if (sp === 'dog' && (mode === 'glad' || mode === 'sit')) Bd.swish = Math.sin(t * (mode === 'glad' ? 21 : 11) + s.q * 6) * (mode === 'glad' ? 0.95 : 0.4);   // mueve la cola
  Bd.collar = o.brain?.collar ?? null;                                   // el de una familia lleva collar (ai/jobs/pet-jobs.js)
  // Frío y calor (ai/herd.js): el que no transpira (lobo, zorro, oso, cerdo, jabalí, gallina) jadea con la boca abierta al
  // sol fuerte; sin los suyos y con nieve, tiembla; el chancho embarrado queda marrón un rato.
  if (V?.pant && (mode === 'stand' || mode === 'walk' || mode === 'lie')) gape = Math.max(gape, sp === 'chicken' ? 0.5 : 0.45 + Math.max(0, Math.sin(t * 13 + s.q * 5)) * 0.2);
  const shiver = Math.max(ill && (ill.k === 'fiebre' || ill.k === 'infeccion') && sick > 0.35 ? sick : 0, V?.cold ? 0.6 : 0);
  const roll = act === 'dust' || (o.brain?.job?.type === 'Wallow' && !o.mover?.path.length);
  const paws = mode === 'wash' && Bd.head ? P.legs.map((J, i) => (J.front ? [Bd.head[0] + (1.6 + Math.sin(t * 13) * 0.9) * k, Bd.head[1] + (0.6 + (i % 2 ? 0.5 : 0) + Math.cos(t * 13) * 1.5) * k] : null)) : null;   // las manos por la cara
  stepBody(Bd, P, { mode, step: s.step, v: s.v * 32 / k, run: !!o.run || mode === 'run' || mode === 'flee', slope: o.slope ?? 0, look: look.map(v => v * k), gape, tear, wet: mode === 'swim',
    limp: V?.limp ?? null, old: V?.old ?? 0, shiver, scratch, pant: !!V?.pant, roll, rub: act === 'rub' || act === 'scrape', reach: paws, z: act === 'rub' ? (1 + Math.sin(t * 5)) * 0.9 : 0 }, s.dt);
  if (sp === 'elephant') {                                               // la trompa va de a poco adonde tiene que ir
    const T = trunkAt(act, mode, t, s), f = Math.min(1, s.dt * (mode === 'run' || act === 'snarl' ? 9 : 4.5));
    Bd.tk = Bd.tk ? Bd.tk.map((v, i) => v + (T[i] - v) * f) : T;
  }
  Bd.shut = mode === 'sleep' || mode === 'doze' || blink(s, t, 2, 6) || (ill?.k === 'mixo' && sick > 0.4 && Math.sin(t * 0.7 + s.q * 6) > -0.3);   // los ojos hinchados, casi cerrados
  Bd.earF = !(sick > 0.4) && now(s, 'ear', t, 2, 7, 0.25) >= 0;
  Bd.food = (sp === 'mouse' || sp === 'rabbit') && o.brain?.carry?.n > 0 && mode !== 'sleep' ? o.brain.carry.k : sp === 'bear' && o.brain?.litter > 0 ? 'litter' : act === 'lap' ? 'tongue' : null;   // lo que lleva a la despensa
  const W = Math.ceil(D0.W * Math.max(k, 0.5)), H = Math.ceil((D0.H + (mode === 'rear' || (s.tallU ?? 0) > t ? 12 : 0)) * Math.max(k, 0.5));   // parado en dos patas no entra en el cuadro de siempre
  if (mode === 'rear') s.tallU = t + 0.8;
  const mange = ill?.k === 'sarna' ? Math.round(sick * 6) : 0, grey = Math.round((V?.old ?? 0) * 4), dull = Math.round(sick * 3), mud = V?.mud ? 1 : 0;
  const key = bodyKey(Bd) + (Bd.tk ? Bd.tk.map(v => Math.round(v * (P.k ** 2) / 2)) + '|' : '') + (Bd.shut ? 1 : 0) + (Bd.earF ? 1 : 0) + (o.color ?? '') + (o.sex ?? '') + (Bd.food ?? '') + (Bd.collar ?? '') + mange;
  const look2 = `${o.color}|${grey}|${dull}|${mud}`;
  if (!s.Pc || s.Pc.src !== P || s.colOf !== look2 || s.Pc.sex !== o.sex) {
    s.colOf = look2;
    let col = hue(D0, sp, o.color, baby);
    if (grey) col = { ...col, muzzle: mix(col.muzzle, '#d8d4cc', 0.15 * grey), rim: mix(col.rim, '#5a5650', 0.05 * grey) };   // el viejo, con el hocico canoso
    if (dull) col = { ...col, base: mix(col.base, '#8a8680', 0.07 * dull), back: mix(col.back, '#7a7670', 0.07 * dull) };   // el enfermo, con el pelo opaco
    if (mud) col = { ...col, base: mix(col.base, '#6a4e34', 0.55), back: mix(col.back, '#5a4028', 0.6), belly: col.belly && mix(col.belly, '#6a4e34', 0.5) };   // embarrado
    const spots = D0.spotsOf?.(s.q, o.sex, o.young) ?? snowSpots(o.color, s.q);
    s.Pc = { ...P, col, sex: o.sex, spots: spots ? spots.map(([u, v, r, c]) => [u * k, v, r * k * k, c]) : null, src: P };
  }
  const Pc = s.Pc;
  const over = D0.over || mange ? { over: () => { D0.over?.(Bd, Pc); if (mange) bald(Bd, Pc, mange, s.q); } } : null;
  return bake(s, key, W, H, () => paintBody(Bd, Pc, W / 2, H, over), Pc.col.rim);
}
// La sarna: se le cae el pelo a manchas (la piel gris rosada, con costras), primero en el lomo y la cola, después en todo
// el cuerpo. Cada animal con sus manchas en su lugar.
function bald(Bd, Pc, n, q) {
  const r = rng(q + 0.37), skin = mix(Pc.col.base, '#c8a49a', 0.7), crust = mix(Pc.col.base, '#6a5048', 0.6), S = Bd.spine;
  for (let i = 0; i < n; i++) {
    const u = r(), k = Math.min(2, Math.floor(u * 3)), f = u * 3 - k, a = S[k], b = S[k + 1];
    const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f - Pc.r[k] * (0.2 + r() * 0.6);
    px(Math.round(x), Math.round(y), skin); if (r() < 0.6) px(Math.round(x) + 1, Math.round(y), skin);
    if (r() < 0.4) px(Math.round(x), Math.round(y) + 1, crust);
  }
}

// ---------------------------------------------------------------- serpiente
// Sin patas: el cuerpo es una cadena que sigue el camino de la cabeza. Las curvas quedan quietas contra el suelo mientras
// el cuerpo se desliza por ellas (como una serpiente de verdad); al acechar o enojarse levanta el cuello en S, lista para
// tirar el mordisco; saca la lengua a ratos (más cuando huele presa); dormida, enroscada.
// Cada una con su forma: cuántos eslabones, qué gorda, y su dibujo en el lomo.
const SNAKE = {
  snake: { n: 16, fat: 0.92, mark: 'bars' },
  viper: { n: 13, fat: 1.3, mark: 'patches', horns: true, wedge: 1.25 },
  cobra: { n: 18, fat: 1, mark: 'plain', hood: true },
  boa: { n: 27, fat: 1.08, mark: 'saddles', wedge: 1.1 },
};
// Las manchas del lomo, a lo largo del cuerpo (u: desde la cola). len: su largo.
function snakeMarks(sp, len, c, spot, dk) {
  const m = SNAKE[sp].mark, out = [], g = Math.max(1, len / 23);
  if (m === 'bars') { for (let u = 2; u < len - 4; u += 3) out.push([u, 0.15, 1.5, dk]); out.push([len - 2.2, -0.1, 1.9, spot], [len - 3.8, -0.1, 1.6, '#2a2a1c']); }   // las rayitas del costado y el collar amarillo y negro
  else if (m === 'patches') for (let u = 2; u < len - 2; u += 3.6) out.push([u, -0.45, 2.2, spot]);
  else if (m === 'plain') for (let u = 5; u < len - 5; u += 6) out.push([u, 0, 1.7, mix(c, dk, 0.55)]);
  else for (let u = 2; u < len - 3; u += 5 * g) { out.push([u, -0.4, 3.3 * g, u < len * 0.28 ? '#7a3226' : spot]); out.push([u, -0.5, 1.4 * g, mix(c, '#e8d0a8', 0.45)]); }   // sillas de montar oscuras; en la cola, rojizas
  return out;
}
function snakeBody(e, o) {
  const t = o.t / 1000, k = o.shrink ?? 1, sp = o.species ?? 'snake', F = SNAKE[sp], G = Math.max(k / 0.55, 0.6);
  let h = HOLD.get(e);
  if (!h) HOLD.set(e, h = { id: e });
  h.seen = t;
  const s = motion(h, o.x, o.y, 0, t);
  s.pick = !!o.pick; s.fps = o.fps ?? 30;
  const act = activity(sp, o.brain, o.mover), asleep = act === 'sleep' || act === 'lie';
  s.trk = (s.trk ?? 0) + Math.min(s.step, s.dt * 60);
  const raise = act === 'hood' ? 2.1 : act === 'stalk' || act === 'bite' || act === 'snarl' || act === 'alert' || act === 'stare' || act === 'hes' || act === 'air' ? 1 : 0;   // (oliendo: la lengua más seguido)
  s.rs = (s.rs ?? 0) + (raise - (s.rs ?? 0)) * Math.min(1, s.dt * 6);
  if (act === 'bite' && t >= (s.lungeAt ?? 0)) { s.lungeU = t + 0.15; s.lungeAt = t + 0.4 + Math.random() * 0.8; }
  const lunge = t < (s.lungeU ?? 0) ? 1 : 0;
  if (t >= (s.tongueAt ?? 0)) { s.tongueU = t + 0.3 + Math.random() * 0.3; s.tongueAt = t + (1 + Math.random() * 3) / (raise ? 3 : 1); }
  const belly0 = act === 'belly', tongue = belly0 || (!asleep && t < s.tongueU && Math.sin(t * 45) > -0.3);
  const c = o.color ?? SPECIES[sp].colors[0], back = shade(c, 0.7), pale = mix(c, '#f0e0a0', 0.55), spot = SPECIES[sp].spot;
  if (act === 'buried') {                                                // hundida en la arena: se ven los ojos y los cuernitos
    const blink1 = Math.sin(t * 0.9 + (e % 7)) > 0.97, key = `bajo|${o.color}|${blink1}|${tongue}`, sand = '#c9974f';
    return bake(s, key, 26, 12, () => {
      const X = 12, Y = 9;
      px(X, Y - 1, c); px(X + 1, Y - 1, c); px(X + 2, Y - 1, c); px(X + 3, Y, back); px(X - 1, Y, c); px(X, Y, c); px(X + 1, Y, c); px(X + 2, Y, c);
      px(X, Y - 3, back); px(X, Y - 2, back); px(X + 2, Y - 3, back); px(X + 2, Y - 2, back);
      if (!blink1) { px(X, Y - 1, '#f4d860'); px(X + 2, Y - 1, '#f4d860'); }
      if (tongue) px(X + 4, Y, '#d23a4a');
    }, '#cb9653');
  }
  const N = F.n, seg = 1.5 * G * (sp === 'viper' ? 1.12 : 1), len = seg * (N - 1), pts = [], coil = act === 'coil', squeeze = act === 'squeeze', rolled = coil || squeeze || asleep, side = sp === 'viper';
  const moving = s.v > 0.02 || act === 'wriggle' || act === 'climb', tk = act === 'wriggle' ? t * 9 : act === 'climb' ? t * 6 : s.trk, fat = F.fat * Math.max(1, G * 0.85);
  for (let i = 0; i < N; i++) {
    const v = i / (N - 1), th = (v < 0.1 ? 2.6 : v < 0.24 ? 3 : v < 0.7 ? 3.7 : v < 0.84 ? 2.6 : v < 0.95 ? 1.6 : 0.8) * (i < 2 ? Math.min(fat, 1.15) : fat);
    let x = len * 0.42 - i * seg, y;
    if (rolled) { x = 0; y = 0; }                                         // enroscada: se dibuja por vueltas, más abajo
    else if (belly0) { x *= 0.8; y = -th / 2 - Math.max(0, Math.sin(i * 0.8 + 1)) * 1.6; }   // floja, retorcida
    else {
      const w = Math.sin((x + tk) * (side ? 0.62 : 0.42 / Math.max(1, G * 0.8))) * (moving ? 1 : 0.4);
      y = -th / 2 - Math.max(0, w) * (side && moving ? 3.2 : sp === 'boa' ? 2 : 1.2);        // la víbora de la arena anda de costado: levanta el cuerpo en lazos
      if (side && moving) x = x * 0.78 + w * 1.6;
      const up = act === 'hood' || s.rs > 1.05 ? 8 : 5;
      if (i < up && s.rs > 0.02) { const u = (up - i) / up; y -= s.rs * u * u * 7 * Math.min(1.35, G); x -= s.rs * (1 - u) * 2 - lunge * 3 * u + Math.max(0, s.rs - 1) * i * -0.9; }   // el cuello en S
    }
    pts.push([x, y, th]);
  }
  const W = Math.ceil((len * 1.15 + 14) / 2) * 2, H = Math.ceil(22 * Math.max(1, G * 0.9)) + (F.hood ? 6 : 0), pulse = squeeze ? Math.round(Math.sin(t * 3) * 1.4) : asleep || coil ? (Math.sin(t * 1.1) > 0.6 ? 1 : 0) : 0, key = act.slice(0, 2) + pulse + pts.map(p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2)).join(';') + (tongue ? 1 : 0) + (o.color ?? '');
  const hood = F.hood && s.rs > 1.2 ? Math.min(1, (s.rs - 1.2) / 0.7) : 0;
  return bake(s, key, W, H, () => {
    if (rolled) {                                                         // las vueltas: cada una un anillo; primero el medio de atrás y después el de adelante, de abajo para arriba
      const r = 1.95 * fat, base = H - r - (coil ? 2 : 0.4), R0 = (4.6 + fat * 1.2) * Math.max(1, G * 0.86) + pulse * 0.4, turns = squeeze ? 3 : sp === 'boa' ? 3 : 2, ring = snakeMarks(sp, 26, c, spot, back), dark = shade(c, 0.5);
      if (coil) for (let x = 1; x < W - 1; x++) { const y = H - 3 + Math.round(Math.sin(x * 0.2) * 0.7); px(x, y - 1, '#a87c4a'); px(x, y, '#8a6238'); px(x, y + 1, '#5e4024'); }   // la rama
      let top = base;
      for (let q = 0; q < turns; q++) {
        const R1 = squeeze ? R0 : R0 * (1 - q * 0.27), cy = base - q * r * (squeeze ? 1.45 : 1.05), arc = f => Array.from({ length: 9 }, (_, i) => { const a = f + i / 8 * Math.PI; return [W / 2 + Math.cos(a) * R1, cy - Math.sin(a) * R1 * 0.34, r * (sp === 'boa' && q === 0 ? 0.92 : 1)]; });
        flesh(arc(0), { base: back, back, belly: c, bellyAt: 0.8 }, { fur: { n: 0.1, s: 1.6 } });
        const f = arc(Math.PI); flesh(f, { base: c, back: c, belly: pale, bellyAt: 0.55, spot: back }, { spots: ring, seam: true, u: q * 9, fur: { n: 0.1, s: 1.6 } });
        if (q) for (let i = 1; i < 8; i++) { const [x, y] = f[i]; px(Math.round(x), Math.round(y + r + 0.4), dark); px(Math.round(x) + 1, Math.round(y + r + 0.4), dark); }
        top = cy;
      }
      if (coil) flesh([[W / 2 - R0 * 0.8, base + 1, r * 0.7], [W / 2 - R0 * 0.95, base + 4, r * 0.4]], { base: '#7a3226' }, {});   // la punta de la cola, colgando
      pts[0][0] = R0 * (squeeze ? 0.5 : 0.35); pts[0][1] = top - H - r * (squeeze ? 0.9 : 0.55) + (coil ? 1 : 0);
    }
    // el cuerpo de una sola pieza, con su luz; en el lomo, el dibujo de cada una
    const S = pts.slice().reverse().map(([x, y, th]) => [W / 2 + x, H + y - (coil ? 1 : 0), th / 2 + 0.15]);
    if (belly0) flesh(S, { base: pale, back: pale, belly: c, bellyAt: 0.7, spot: back }, { spots: Array.from({ length: 6 }, (_, i) => [3 + i * len * 0.14, 0, 1.2, shade(pale, 0.72)]), fur: { n: 0.08, s: 1.6 } });
    else if (!rolled) flesh(S, { base: c, back: c, belly: pale, bellyAt: 0.45, spot: back }, { spots: snakeMarks(sp, len, c, spot, back), fur: { n: 0.12, s: 1.6 } });
    const [hx, hy] = pts[0], X = Math.round(W / 2 + hx), Y = Math.round(H + hy - (coil ? 1 : 0)), wd = (F.wedge ?? 1) * Math.min(1.35, Math.max(1, G * 0.85));
    if (hood > 0) {                                                       // el capuchón: el cuello abierto, con sus dos rayas claras
      const r = 1.6 + hood * 2.3;
      flesh([[W / 2 + hx - 1, H + hy + 7, 1.8], [W / 2 + hx - 1, H + hy + 4, r], [W / 2 + hx - 0.6, H + hy + 1.4, r * 0.86], [W / 2 + hx, H + hy - 0.4, 1.7]], { base: c, back, belly: pale, bellyAt: 0.8 }, { seam: true });
      for (const d of [2, 3, 5]) { px(X, Y + d, pale); if (hood > 0.6) px(X + 1, Y + d, pale); }
      px(X - 2, Y + 3, spot); px(X + 2, Y + 3, spot);
    }
    flesh([[W / 2 + hx - 0.5, H + hy - (coil ? 1 : 0), 1.9 * wd], [W / 2 + hx + 2.2 * wd, H + hy + 0.3 - (coil ? 1 : 0), 1.3]], { base: belly0 ? pale : c, back: belly0 ? pale : back, belly: pale, bellyAt: 0.3 }, { seam: true });
    if (sp === 'boa') { px(X - 1, Y, spot); px(X, Y, spot); px(X + 1, Y, spot); }   // la raya que le cruza el ojo
    if (F.horns) { px(X, Y - 3, back); px(X, Y - 2, back); px(X + 1, Y - 3, back); }
    px(X + 1, Y - 1, asleep || belly0 ? back : '#f0d050'); if (!asleep && !belly0) px(X + 2, Y - 1, '#1a1410');
    if (tongue) { const q = Math.round(4 * wd); px(X + q, Y, '#d23a4a'); px(X + q + 1, Y - 1, '#d23a4a'); px(X + q + 1, Y + 1, '#d23a4a'); }
  }, shade(c, 0.4));
}

// El mismo cuerpo, para cuando se muere (dead.js): sus medidas y sus colores.
export function deadDef(sp, o) {
  const D0 = B[sp], k = o.shrink ?? 1;
  if (!D0) return null;
  const baby = isBaby(sp, o.young, k), P = sized(D0, k, sp, baby);
  const col = hue(D0, sp, o.color, baby);
  const spots = D0.spotsOf?.(o.seed, o.sex, o.young) ?? snowSpots(o.color, o.seed ?? 0.37);
  return { ...P, col, sex: o.sex, over: D0.over, spots: spots ? spots.map(([u, v, r, c]) => [u * k, v, r * k * k, c]) : null };
}

// Nadando: cuántas filas del cuerpo quedan bajo el agua (asoman el lomo, el cuello y la cabeza).
export const swimCut = (sp, k = 1) => (isSnake(sp) ? 0 : Math.max(1, Math.round((B[sp].hipH ?? 8) * 0.55 * k - 0.5)));

// Un cuadro quieto del mismo cuerpo: para verlo de lejos (a la mitad), para los íconos del menú y para el retrato de la ficha.
// o: { color, sex, young, shrink, pose: 'stand' | 'stepA' | 'stepB' | 'lie', q (sus manchas), pick }. Guardado: se pinta una vez.
const STILLS = new Map(), SPOTTED = new Set(['cow', 'deer', 'boar', 'cerdoli', 'dog', 'cat']);
export function beastFrame(sp, o = {}) {
  const k = o.shrink ?? 1, pose = o.pose ?? 'stand', q = SPOTTED.has(sp) ? Math.floor((o.q ?? 0.37) * 64) / 64 : 0, key = [sp, o.color, o.sex, o.young ? 1 : 0, k, pose, q, o.pick ? 1 : 0, o.zoom ?? 1].join('|');
  let c = STILLS.get(key);
  if (c) return c;
  if (STILLS.size > 700) STILLS.clear();
  if (isSnake(sp)) {
    c = snakeBody({}, { species: sp, color: o.color, shrink: k, x: 0, y: 0, t: 0, pick: o.pick, brain: pose === 'lie' ? { asleep: true } : null });
  } else {
    const D = deadDef(sp, { color: o.color, sex: o.sex, young: o.young, shrink: k, seed: q }), D0 = B[sp], P = { ...D, src: D }, Bd = newBody(P), step = pose === 'stepA' ? 0.1 : pose === 'stepB' ? 0.6 : 0, mode = pose === 'lie' ? 'lie' : step ? 'walk' : 'stand';
    Bd.ph = Bd.br = 0;
    for (let i = 0; i < 90; i++) { stepBody(Bd, P, { mode, step: step ? 0.4 : 0, v: step ? 12 : 0, look: [0, 0, 0] }, 1 / 30); if (step && i > 30 && Math.abs(((Bd.ph - step) % 1 + 1) % 1) < 0.08) break; }
    const W = Math.ceil(D0.W * Math.max(k, 0.5) / 2) * 2, H = Math.ceil(D0.H * Math.max(k, 0.5));
    c = bake({ pick: o.pick, t: 0, zoom: o.zoom }, key, W, H, () => paintBody(Bd, P, W / 2, H, P.over ? { over: () => P.over(Bd, P) } : null));
  }
  STILLS.set(key, c);
  return c;
}
