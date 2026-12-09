// Cuerpos físicos (body.js) de los animales grandes de cuatro patas: lobo, zorro, vaca, oveja, cabra, ciervo, jabalí,
// cerdo y oso. Cada uno con sus medidas, su andar, sus posturas, su cabeza y su color (el de sus genes), y lo que hace en
// el mundo (su tarea) convertido en lo que intenta hacer su cuerpo.
// Medidas en píxeles del dibujo de 32x24 de siempre; las crías y las especies chicas se achican con el mismo píxel.
import { newBody, stepBody, paintBody, bodyKey, snout, rot, mix, shade, px, R, line, oval } from './body.js';
import { WOLF, W_TAIL, WOLF_MODE, wolfPal, wolfHead, scaled, lookOf } from './bodies.js';
import { motion, bake, now, blink } from './rig-kit.js';
import { activity } from './rig.js';
import { SPECIES } from '../data/species.js';

const CREAM = '#f1ead8';
const pal = (base, o = {}) => ({ base, back: shade(base, 0.76), belly: mix(base, CREAM, 0.45), far: shade(base, 0.74), near: mix(base, CREAM, 0.12),
  paw: '#2e2622', farPaw: '#221c1a', muzzle: mix(base, CREAM, 0.4), dark: shade(base, 0.42), rim: shade(base, 0.4), ...o });
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };

// ---- cabeza genérica: cráneo, hocico (con la mandíbula que se abre), nariz, ojo, orejas y lo que lleve (cuernos, astas) ----
// h: { sk: [rx, ry], sn: [dx, dy, largo, ancho base, ancho punta], nose, ear: tipo, earL, eye: [dx, dy], eyeC, extra(B, P, x, y, a) }
function head(h) {
  return (B, P, x, y, a) => {
    const c = P.col, g = B.gape, [sx, sy, len, w0, w1] = h.sn;
    const ears = () => {
      const [ex, ey] = rot(a * 0.4, h.earAt?.[0] ?? -1, h.earAt?.[1] ?? -h.sk[1] + 0.3), X = x + ex, Y = y + ey, L = h.earL ?? 2;
      const back = B.mode === 'run' || B.mode === 'flee', flick = B.earF ? 0.5 : 0;
      if (h.ear === 'point') { const ea = (back ? -2.75 : -1.9) + flick; line(X, Y, X + Math.cos(ea) * L, Y + Math.sin(ea) * L, c.ear ?? c.back, 2); }
      else if (h.ear === 'round') { oval(X, Y, 1.2, 1.1, c.back); px(Math.round(X), Math.round(Y), c.dark); }
      else if (h.ear === 'side') { const ea = (back ? -2.9 : -2.55) + flick; line(X, Y, X + Math.cos(ea) * L, Y + Math.sin(ea) * L, c.ear ?? c.back, 2); }
      else if (h.ear === 'droop') { const ea = 2.6 - flick; line(X, Y, X + Math.cos(ea) * L, Y + Math.sin(ea) * L, c.ear ?? c.back, 2); }
      else if (h.ear === 'flop') { const ea = -0.2 + (back ? -0.6 : 0) - flick; line(X, Y, X + Math.cos(ea + a) * L, Y + Math.sin(ea + a) * L + 1, c.ear ?? c.back, 2); }
    };
    if (h.ear !== 'flop') ears();
    h.behind?.(B, P, x, y, a);
    oval(x, y, h.sk[0], h.sk[1], c.head ?? c.base);
    if (g > 0.15) snout(x + sx - 0.5, y + sy + 1, a + g * 0.7, len * 0.85, w1, w1 * 0.8, c.jaw ?? c.belly);
    const tip = snout(x + sx, y + sy, a - g * 0.3, len, w0, w1, c.muzzle);
    if (h.nose) px(Math.round(tip[0]), Math.round(tip[1] - 0.4), h.nose);
    if (g > 0.15) { const m = rot(a + g * 0.2, len * 0.6, 1); px(Math.round(x + sx + m[0]), Math.round(y + sy + m[1]), '#6a2a2a'); }
    const [ix, iy] = rot(a * 0.5, h.eye[0], h.eye[1]);
    if (B.shut) R(Math.round(x + ix - 0.5), Math.round(y + iy), 2, 1, c.back);
    else px(Math.round(x + ix), Math.round(y + iy), h.eyeC ?? '#1d1712');
    if (h.ear === 'flop') ears();
    h.extra?.(B, P, x, y, a);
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
    drink: { h: 0.95, f: o.df ?? 0.8, fx: [0, 2.5], head: [4, gy], snout: 1.3, ground: true },
    bite: { h: 0.9, f: 0.85, head: [5, 0], snout: 0.15, fast: true, tail: T.low ?? T.rest },
    butt: { h: 0.92, f: 0.84, head: [4, 3], snout: 0.8, fast: true },
    lie: { h: 0.3, f: 0.36, legs: 'fold', fx: [2, 4], head: o.lieHead ?? [1, -1], snout: 0.2, tail: T.lie ?? T.rest },
    sleep: { h: 0.27, f: 0.29, legs: 'fold', fx: [2, 4.5], head: [2, 4], snout: 0.6, sag: -0.8, tail: T.curl ?? T.lie ?? T.rest, tailFront: !!T.curl },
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
B.wolf = { ...WOLF, W: 44, H: 26, pal: c => wolfPal(c) };

// zorro: el mismo cuerpo que el lobo, más fino; anaranjado, pecho y punta de la cola blancos, medias oscuras, cola peluda
const F_TAIL = { rest: [2.5, 2.4, 2.35, 2.3, 2.3, 2.3], run: [2.9, 2.95, 3.0, 3.05, 3.1, 3.1], low: [2.8, 2.75, 2.7, 2.7, 2.7, 2.7], lie: [2.7, 3.0, 3.2, 3.4, 3.6, 3.8], curl: [2.2, 1.4, 0.6, 0.2, 0, 0] };
B.fox = { ...WOLF, W: 46, H: 26, r: [3, 2.8, 3.2, 3.6], neckR: 2.2,
  legs: legs(-6, 6, { a: 3.6, c: 2.3 }, { a: 3.7, c: 1.8 }),
  tail: { root: [-2.6, -1.6], n: 6, len: 1.9, w: [3, 4, 4, 4, 3, 2], rest: F_TAIL.rest, k: 7, grav: 30, col: (i, n) => (i >= n - 1 ? CREAM : null) },
  pose: poses(F_TAIL, { gy: 12 }), head: wolfHead,
  pal: c => pal(c, { belly: CREAM, far: '#2e2420', near: '#3a2c24', paw: '#241c18', farPaw: '#1c1614', muzzle: CREAM, rim: shade(c, 0.4) }) };

// vaca: grande y pesada, cabeza larga, hocico rosado, manchas al azar (propias de cada una), ubre, cola con borla
const C_TAIL = { rest: HANG, run: [2.4, 2.2, 2.0, 1.9, 1.9, 1.9], lie: [2.6, 2.9, 3.1, 3.2, 3.2, 3.2] };
B.cow = { W: 52, H: 32, hipX: -8, shX: 8, hipH: 10.5, shH: 10.5, r: [4.4, 4.6, 4.7, 4.8], neck: [2, -2.5], neckR: 3.2, headR: 3,
  legs: legs(-8, 8, { a: 3.6, c: 2.6, w: 3 }, { a: 3.7, c: 2.2, w: 3 }),
  gaits: { walk: WALK(5), run: TROT(8) },
  tail: { root: [-3.5, -2.8], n: 6, len: 1.6, w: [1, 1, 1, 1, 1, 2], rest: C_TAIL.rest, k: 5, grav: 45, col: (i, n) => (i === n ? '#2e2620' : null) },
  pose: poses(C_TAIL, { head: [2, -1], walkHead: [3, 0], gy: 12, gf: 0.94 }),
  head: head({ sk: [2.6, 3], sn: [1.2, 1.2, 3, 3.4, 3.2], nose: '#b8605a', ear: 'side', earL: 2.6, earAt: [-1, -1.6], eye: [0.8, -0.8],
    extra: (B, P, x, y, a) => {
      const c = P.col;
      if (P.sex === 'M') { line(x - 0.5, y - 2.6, x - 1.2, y - 4.6, '#e8dcc0', 1); line(x + 1, y - 2.6, x + 1.6, y - 4.6, '#e8dcc0', 1); }   // cuernos
      else { px(Math.round(x - 0.5), Math.round(y - 3), '#e8dcc0'); }
    } }),
  over: (B, P) => { if (P.sex === 'F' && B.mode !== 'lie' && B.mode !== 'sleep') { const [x, y] = B.spine[1], r = P.r[1]; oval(x + 1, y + r - 0.2, 1.8, 1.2, '#e8a090'); } },   // ubre
  pal: (c, sp) => pal(c, { spot: sp, belly: c, muzzle: '#f2c6b4', near: c, far: shade(c, 0.8), paw: '#2e2622' }),
  spotsOf: q => patches(q, 7, 3.5, 8) };

// oveja: bollo de lana; cara y patas oscuras; el carnero con cuernos enrulados
const S_TAIL = { rest: [2.0, 1.8, 1.7], run: [2.4, 2.3, 2.2], lie: [2.4, 2.4, 2.4] };
B.sheep = { W: 46, H: 30, hipX: -6, shX: 6, hipH: 10, shH: 10.2, r: [5, 5.4, 5.4, 4.8], neck: [2, -3], neckR: 2.9, headR: 2.4,
  legs: legs(-6, 6, { a: 3.4, c: 2.4, w: 2, w2: 1 }, { a: 3.4, c: 2.2, w: 2, w2: 1 }),
  gaits: { walk: WALK(4), run: TROT(6) },
  tail: { root: [-4, -1.5], n: 3, len: 1.4, w: [3, 3, 2], rest: S_TAIL.rest, k: 8, grav: 40 },
  pose: poses(S_TAIL, { head: [2, -1], gy: 12 }),
  head: head({ sk: [2.1, 2.5], sn: [1, 0.8, 2.4, 2.4, 2], nose: '#1e1a18', ear: 'droop', earL: 2.2, earAt: [-1.2, -1], eye: [0.6, -0.6], eyeC: '#efe9da',
    behind: (B, P, x, y) => { if (P.sex === 'M') { oval(x - 1.4, y - 0.4, 1.7, 1.7, '#c8b48a'); px(Math.round(x - 1.4), Math.round(y - 0.4), '#a8946a'); } },
    extra: (B, P, x, y) => oval(x - 0.6, y - 2.2, 1.8, 1.2, P.col.wool) }),
  over: (B, P) => {                                                      // la lana: bollitos en el borde de arriba
    for (let k = 0; k < 4; k++) { const [x, y] = B.spine[k], r = P.r[k]; oval(x, y - r + 0.8, 2.2, 1.6, P.col.wool); px(Math.round(x - 1), Math.round(y - r + 1.5), P.col.back); px(Math.round(x + 1), Math.round(y + 0.5), P.col.back); }
  },
  pal: c => { const dark = lum(c) < 120; const wool = c; return { base: wool, back: shade(wool, 0.86), belly: shade(wool, 0.9), wool: mix(wool, '#ffffff', dark ? 0.05 : 0.25), head: '#3a3430', muzzle: '#4a4440', ear: '#3a3430',
    far: '#2a2624', near: '#3a3430', paw: '#1e1a18', farPaw: '#161312', dark: '#1e1a18', rim: shade(wool, 0.45) }; } };

// cabra: ágil, cuernos para atrás (el chivo más largos), barba, cola parada
const G_TAIL = { rest: [-2.2, -2.0], run: [-2.0, -1.8], lie: [-2.4, -2.4], flee: [-1.9, -1.7] };
B.goat = { W: 44, H: 28, hipX: -6, shX: 6, hipH: 9, shH: 9.2, r: [3.3, 3.2, 3.5, 3.7], neck: [2, -3], neckR: 2.3, headR: 2.4,
  legs: legs(-6, 6, { a: 3.4, c: 2.3 }, { a: 3.5, c: 1.9 }),
  gaits: { walk: WALK(4.5), run: GALLOP(9, 2.4, 0.9) },
  tail: { root: [-3, -2.2], n: 2, len: 1.5, w: [2, 2], rest: G_TAIL.rest, k: 12, grav: 10 },
  pose: poses(G_TAIL, { head: [2, -2], gy: 12 }),
  head: head({ sk: [2.3, 2.3], sn: [1, 0.6, 2.8, 2.2, 1.6], nose: '#2a2422', ear: 'side', earL: 2.4, earAt: [-1, -1.2], eye: [0.6, -0.7],
    behind: (B, P, x, y) => { const n = P.sex === 'M' ? 5 : 3; line(x - 0.4, y - 2, x - 1.5, y - 2 - n * 0.8, '#8a7e70', 1); line(x - 1.5, y - 2 - n * 0.8, x - 2.8, y - 1.8 - n * 0.8, '#8a7e70', 1); },
    extra: (B, P, x, y, a) => { const [bx, by] = rot(a, 1.6, 2.2); line(x + bx, y + by, x + bx - 0.3, y + by + 2.2, P.col.dark, 1); } }),
  pal: c => pal(c, { muzzle: mix(c, '#ffffff', 0.25), paw: '#2a2020' }) };

// ciervo: patas largas y finas, cuello largo, orejas grandes; el macho con astas; colita blanca que levanta al huir;
// la hembra y el cervato con pintas claras
const D_TAIL = { rest: [2.0, 1.9], run: [-2.1, -1.9], flee: [-1.8, -1.5], lie: [2.4, 2.4], up: [-2.3, -2.2] };
B.deer = { W: 46, H: 34, hipX: -6.5, shX: 6.5, hipH: 11, shH: 11.5, r: [3.4, 3.2, 3.4, 3.8], neck: [2.2, -4.5], neckR: 2.1, headR: 2.2,
  legs: legs(-6.5, 6.5, { a: 4.3, c: 3, w: 2, w2: 1 }, { a: 4.6, c: 2.4, w: 2, w2: 1 }),
  gaits: { walk: WALK(5.5, 1.5), run: GALLOP(12, 3.2, 1.3) },
  tail: { root: [-3.2, -2], n: 2, len: 1.6, w: [3, 2], rest: D_TAIL.rest, k: 12, grav: 15, col: () => CREAM },
  pose: { ...poses(D_TAIL, { head: [2, -3], walkHead: [3, -2], alertHead: [1, -5], gy: 14, df: 0.72 }), graze: { h: 1, f: 0.86, fx: [0, 2], head: [3, 14], snout: 1.3, ground: true } },
  head: head({ sk: [2.1, 2.1], sn: [1, 0.6, 3.2, 2, 1.4], nose: '#2a2422', ear: 'side', earL: 3, earAt: [-0.8, -1.6], eye: [0.5, -0.6],
    extra: (B, P, x, y) => {
      if (P.sex !== 'M') return;
      const c = '#8a6a48';                                                // astas ramificadas
      line(x - 0.5, y - 2, x - 1.5, y - 7, c, 1); line(x - 1.2, y - 4.5, x + 0.8, y - 6, c, 1); line(x - 1.4, y - 6, x - 3, y - 7.5, c, 1);
      line(x + 0.8, y - 2, x + 1.8, y - 6, c, 1); line(x + 1.5, y - 4.5, x + 3.2, y - 5.2, c, 1);
    } }),
  pal: c => pal(c, { belly: CREAM, muzzle: mix(c, CREAM, 0.3), paw: '#2a2020', spot: CREAM }),
  spotsOf: (q, sex, young) => (sex === 'M' && !young ? null : dots(q, 9)) };

// jabalí: macizo, más alto adelante, jeta larga, cerdas en el lomo, colmillos el macho
const BO_TAIL = { rest: [2.3, 1.7, 1.6], run: [2.7, 2.6, 2.5], lie: [2.6, 2.8, 2.9] };
B.boar = { W: 48, H: 28, hipX: -7, shX: 7, hipH: 7.6, shH: 8.4, r: [4, 4.2, 4.6, 5], neck: [2, -1], neckR: 3.2, headR: 2.8,
  legs: legs(-7, 7, { a: 2.6, c: 1.8, w: 2, w2: 2 }, { a: 2.7, c: 1.6, w: 2, w2: 2 }),
  gaits: { walk: TROT(4, 1), run: GALLOP(8, 2) },
  tail: { root: [-3.8, -1.8], n: 3, len: 1.4, w: [1, 1, 1], rest: BO_TAIL.rest, k: 8, grav: 30 },
  pose: poses(BO_TAIL, { head: [2, 0], walkHead: [3, 1], gy: 10, gf: 0.8 }),
  head: head({ sk: [2.8, 2.8], sn: [1.4, 0.8, 4, 3, 2.4], nose: '#3a2a24', ear: 'point', earL: 2, earAt: [-1, -2.2], eye: [0.6, -0.8],
    extra: (B, P, x, y, a) => { if (P.sex === 'M') { const [tx, ty] = rot(a, 3.6, 1.6); px(Math.round(x + tx), Math.round(y + ty), '#f2ead8'); px(Math.round(x + tx), Math.round(y + ty - 1), '#f2ead8'); } } }),
  over: (B, P) => { for (let k = 1; k < 4; k++) { const [x, y] = B.spine[k], r = P.r[k]; px(Math.round(x), Math.round(y - r - 0.6), P.col.dark); px(Math.round(x - 1), Math.round(y - r - 0.3), P.col.dark); } },   // cerdas
  pal: c => pal(c, { muzzle: '#8a6a5a', paw: '#241c18', back: shade(c, 0.66) }) };

// cerdo: rosado, panzón, jeta chata de disco, orejas caídas sobre la cara, cola en tirabuzón que no para
const P_TAIL = { rest: [3.6, 4.6, 5.6], run: [3.4, 4.4, 5.4], lie: [3.6, 4.6, 5.6] };
B.pig = { W: 48, H: 28, hipX: -7, shX: 7, hipH: 7.8, shH: 8, r: [4.6, 5, 5, 4.7], neck: [2, -1], neckR: 3.3, headR: 3,
  legs: legs(-7, 7, { a: 2.5, c: 1.6, w: 2, w2: 2 }, { a: 2.5, c: 1.5, w: 2, w2: 2 }),
  gaits: { walk: TROT(3.6, 1), run: GALLOP(7, 1.8, 0.8) },
  tail: { root: [-4.4, -2], n: 3, len: 1.1, w: [1, 1, 1], rest: P_TAIL.rest, k: 14, grav: 5 },
  pose: poses(P_TAIL, { head: [2, 0], walkHead: [3, 1], gy: 10, gf: 0.78 }),
  head: head({ sk: [3, 3], sn: [2, 0.8, 2.3, 3.2, 3.2], nose: '#b86868', ear: 'flop', earL: 2.6, earAt: [0, -2.4], eye: [1, -0.4] }),
  pal: c => pal(c, { back: shade(c, 0.9), belly: shade(c, 0.94), muzzle: mix(c, '#c06868', 0.3), ear: shade(c, 0.85), far: shade(c, 0.82), near: c, paw: '#5a4038', farPaw: '#4a3430', rim: shade(c, 0.55) }) };

// oso: enorme, con joroba en los hombros, anda con las patas de un mismo lado casi juntas, cabeza redonda de orejas redondas
const BE_TAIL = { rest: [2.2, 2.0], run: [2.6, 2.4], lie: [2.6, 2.6] };
B.bear = { W: 54, H: 32, hipX: -8, shX: 8, hipH: 9.6, shH: 10, r: [5, 5.1, 5.4, 5.4], neck: [2, -1], neckR: 3.4, headR: 3,
  legs: legs(-8, 8, { a: 3.4, c: 2, w: 3, w2: 3, paw: 3 }, { a: 3.6, c: 1.8, w: 3, w2: 3, paw: 3 }),
  gaits: { walk: { duty: 0.66, offs: [0, 0.5, 0.12, 0.62], stride: 5, lift: 1.2, bob: 0.6 }, run: GALLOP(9, 2.2, 1) },
  tail: { root: [-4.6, -1.5], n: 2, len: 1.2, w: [2, 2], rest: BE_TAIL.rest, k: 10, grav: 20 },
  pose: poses(BE_TAIL, { head: [2, 1], walkHead: [3, 2], gy: 11, gf: 0.82 }),
  head: head({ sk: [3.1, 3], sn: [1.6, 0.9, 2.8, 2.6, 2.2], nose: '#1e1816', ear: 'round', earAt: [-1.2, -2.6], eye: [0.8, -0.8] }),
  over: (B, P) => { const [x, y] = B.spine[3], r = P.r[3]; oval(x - 2, y - r + 0.8, 3, 1.8, P.col.base); R(Math.round(x - 4), Math.round(y - r - 0.5), 4, 1, P.col.back); },   // la joroba
  pal: c => pal(c, { muzzle: '#a8845c', paw: '#2a1e16', near: c }) };

// manchas grandes al azar (vaca) y pintas chicas (cierva, cervato)
function rng(q) { let r = Math.floor(q * 1e6) || 7; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
function patches(q, n, a, b) { const r = rng(q), S = []; for (let i = 0; i < n; i++) S.push([r() * 18, -0.8 + r() * 1.3, a + r() * (b - a), null]); return S; }
function dots(q, n) { const r = rng(q), S = []; for (let i = 0; i < n; i++) S.push([3 + r() * 13, -0.55 + r() * 0.5, 0.5, null]); return S; }

const MODE = { ...WOLF_MODE, graze: 'graze', root: 'root', eat: 'browse', butt: 'butt' };
export const hasBody = sp => !!B[sp];

// El cuadro del animal (con su borde: un tono oscuro de su color, o amarillo si está elegido), centrado en el animal y con
// el suelo en la última fila. o: { species, color, sex, young, shrink, x, y, run, brain, mover, mind, t (ms), pick, face, slope, wet }
const HOLD = new Map();
let sweepAt = 0;
export function beastBody(e, o) {
  const sp = o.species, D0 = B[sp], t = o.t / 1000, k = o.shrink ?? 1;
  let h = HOLD.get(e);
  if (!h) HOLD.set(e, h = { id: e });
  h.seen = t;
  if (t > sweepAt) { sweepAt = t + 3; for (const [id, v] of HOLD) if (t - v.seen > 5) HOLD.delete(id); }
  const s = motion(h, o.x, o.y, 0, t), P = scaled(D0, k, sp);
  if (!s.body || s.k !== k || s.sp !== sp) { s.body = newBody(P); s.k = k; s.sp = sp; s.Pc = null; }
  s.pick = !!o.pick; s.fps = o.fps ?? 30;
  const Bd = s.body, act = activity(sp, o.brain, o.mover);
  let mode = MODE[act] ?? 'stand';
  if (sp !== 'wolf' && sp !== 'fox' && sp !== 'bear' && mode === 'eat') mode = 'browse';
  if (o.wet && act !== 'drink') mode = 'swim';
  const face = o.face ?? 1;
  if (s.face !== face) { s.face = face; Bd.legs.forEach((L, i) => { L.plant = Bd.trk + P.legs[i].x; L.air = false; }); }   // se dio vuelta: pisa de nuevo
  let gape = 0, tear = 0;
  if (mode === 'bite') { if (t >= (s.lungeAt ?? 0)) { s.lungeU = t + 0.18; s.lungeAt = t + 0.35 + Math.random() * 0.6; } gape = t < s.lungeU ? 1 : 0.2; }
  else if (mode === 'eat') { tear = Math.max(0, Math.sin(t * 5 + s.q * 6)); gape = tear > 0.5 ? 0.6 : 0.2; }
  else if (mode === 'graze') tear = Math.sin(t * 7 + s.q * 4) > 0.5 ? 0.3 : 0;   // arranca el pasto a tirones
  else if (mode === 'root') tear = Math.max(0, Math.sin(t * 6 + s.q * 4));
  else if (mode === 'drink') tear = Math.sin(t * 9) > 0.6 ? 0.3 : 0;
  else if (mode === 'browse') gape = Math.sin(t * 7 + s.q * 4) > 0.3 ? 0.4 : 0;
  if ((sp === 'wolf' || sp === 'fox') && (mode === 'run' || mode === 'flee')) gape = 0.35;   // jadea
  if (sp === 'bear' && mode === 'alert' && now(s, 'roar', t, 6, 14, 1.2) >= 0) gape = 1;
  // la mente manda: si vigila mientras pasta, levanta la cabeza
  const scan = o.brain?.job?.scan;
  if ((mode === 'graze' || mode === 'root') && scan) mode = 'alert';
  const look = lookOf(s, t, mode, o.mind?.nervous);
  if ((mode === 'stand' || mode === 'walk' || mode === 'graze') && t >= (s.swishAt ?? 0)) { Bd.swish = (Math.random() - 0.5) * (sp === 'cow' ? 2 : 1.2); s.swishAt = t + 2 + Math.random() * 6; }
  if (sp === 'pig' && Math.sin(t * 13 + s.q * 9) > 0.3) Bd.swish = 0.4;  // el cerdo no para de mover la colita
  stepBody(Bd, P, { mode, step: s.step / k, v: s.v * 32 / k, run: !!o.run || mode === 'run' || mode === 'flee', slope: o.slope ?? 0, look: look.map(v => v * k), gape, tear, wet: mode === 'swim' }, s.dt);
  Bd.shut = mode === 'sleep' || blink(s, t, 2, 6);
  Bd.earF = now(s, 'ear', t, 2, 7, 0.25) >= 0;
  const W = Math.ceil(D0.W * Math.max(k, 0.5)), H = Math.ceil(D0.H * Math.max(k, 0.5));
  const key = bodyKey(Bd) + (Bd.shut ? 1 : 0) + (Bd.earF ? 1 : 0) + (o.color ?? '') + (o.sex ?? '');
  if (!s.Pc || s.Pc.src !== P || s.colOf !== o.color || s.Pc.sex !== o.sex) {
    s.colOf = o.color;
    const col = D0.pal(o.color ?? '#8a8a8c', SPECIES[sp]?.spot ?? '#2e2620'), spots = D0.spotsOf?.(s.q, o.sex, o.young);
    s.Pc = { ...P, col, sex: o.sex, spots: spots ? spots.map(([u, v, r, c]) => [u * k, v, r * k * k, c]) : null, src: P };
  }
  const Pc = s.Pc;
  return bake(s, key, W, H, () => paintBody(Bd, Pc, W / 2, H, D0.over ? { over: () => D0.over(Bd, Pc) } : null), Pc.col.rim);
}
