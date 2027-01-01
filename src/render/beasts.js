// Cuerpos físicos (body.js) de los animales grandes de cuatro patas: lobo, zorro, vaca, oveja, cabra, ciervo, jabalí,
// cerdo y oso. Cada uno con sus medidas, su andar, sus posturas, su cabeza y su color (el de sus genes), y lo que hace en
// el mundo (su tarea) convertido en lo que intenta hacer su cuerpo.
// Medidas en píxeles del dibujo de 32x24 de siempre; las crías y las especies chicas se achican con el mismo píxel.
import { hurt, hurting, hurtOf, eyeInk } from './hurt-now.js?v=890';
import { MEAT, RAW } from './zombie-hurt.js?v=890';
import { birthPose } from './birth-art.js?v=890';
import { tickNow } from '../ai/mind.js';
import { newBody, stepBody, paintBody, bodyKey, snout, rot, mix, shade, px, R, line, oval, voval, flesh, limb } from './body.js?v=890';
import { isSnake } from '../data/snake-kinds.js?v=890';
import { WOLF, W_TAIL, WOLF_MODE, wolfPal, scaled, lookOf } from './bodies.js?v=890';
import { beastBite, biteOf, bitePhase, fed, gore } from './zombie-acts.js?v=890';
import { gripBy, gripOn } from '../world/clinch.js?v=890';
import { holdPose, posed } from './pose.js?v=890';
import { babyScaled, chickPal } from './young.js?v=890';
import { activity } from './rig.js?v=890';
import { snakeCanvas } from './snake-body.js?v=890';
import { hugs, motion, recall, bake, now, blink, clamp, origin, mirror } from './rig-kit.js?v=890';
import { embraced, hangs, teeth, fitsMouth, inJaws, anatomyOf, beastGesture, fitBlow, pickWay, strikeClock, beastPull, takeBlow, joltPose } from './gestures.js?v=890';
import { SPECIES } from '../data/species.js';
import { lionMotion, lionPoses, LION_MODE } from './lion-acts.js?v=890';
import { gorillaMotion, gorillaPoses, GORILLA_MODE } from './gorilla-acts.js?v=890';
import { colosoDef } from './coloso-body.js?v=890';
import { lobizonDef } from './lobizon-body.js?v=890';
import { socavonDef } from './socavon-body.js?v=890';
import { socavonMotion, SOCAVON_MODE, SOCAVON_RISES } from './socavon-acts.js?v=890';
import { enconoDef } from './encono-body.js?v=890';
import { enconoMotion, ENCONO_MODE, ENCONO_RISES } from './encono-acts.js?v=890';
import { raigonDef } from './raigon-body.js?v=890';
import { raigonMotion, RAIGON_MODE, RAIGON_RISES } from './raigon-acts.js?v=890';
import { amasijoMotion, AMASIJO_MODE, AMASIJO_RISES } from './amasijo-acts.js?v=890';
import { amasijoDef } from './amasijo-body.js?v=890';
import { engendroDef } from './engendro-body.js?v=890';
import { engendroMotion, ENGENDRO_MODE, ENGENDRO_RISES } from './engendro-acts.js?v=890';
import { lobizonMotion, LOBIZON_MODE, LOBIZON_RISES } from './lobizon-acts.js?v=890';
import { aracneDef } from './aracne-body.js?v=890';
import { aracneMotion, ARACNE_MODE, ARACNE_RISES } from './aracne-acts.js?v=890';
import { sobekDef } from './sobek-body.js?v=890';
import { sobekMotion, SOBEK_MODE, SOBEK_RISES } from './sobek-acts.js?v=890';
import { atomoDef } from './atomo-body.js?v=890';
import { atomoMotion, ATOMO_MODE, ATOMO_RISES } from './atomo-acts.js?v=890';
import { bigfootDef, bigfootOver } from './bigfoot-body.js?v=890';
import { bigfootMotion, BIGFOOT_MODE } from './bigfoot-acts.js?v=890';
import { INDIAN } from '../data/unicorn.js?v=890';
import { fareOf, fareKey, fareMotion, paintFare } from './mouthful.js?v=890';
import { fightMotion, fightPoses, FIGHT_MODE, FIGHTS, STANDS_UP } from './fight-acts.js?v=890';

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
  const draw = (B, P, x, y, a) => {
    const c = P.col, g = B.gape, bk = P.baby ? 0.68 : 1, [sx, sy, len0, w0, w1] = h.sn, len = len0 * bk, skin = c.head ?? c.base;
    const run = B.mode === 'run' || B.mode === 'flee', flick = B.earF ? 0.5 : 0, [kind, eL, eW] = h.ear ?? [];
    const [ex, ey] = rot(a * 0.4, h.earAt?.[0] ?? -1, h.earAt?.[1] ?? -h.sk[1] + 0.3), X = x + ex, Y = y + ey;
    const ear = far => {
      if (!kind) return;
      const col = far ? c.earFar ?? c.far : c.ear ?? c.back, Z = hurt(), cut = !!Z && Z.ear !== far;   // cut: la oreja rota del zombie
      if (cut && (kind === 'round' || kind === 'big')) { voval(X + (far ? 1.8 : -0.4), Y + 0.5, eL * 0.7, eL * 0.45, col); px(Math.round(X + (far ? 1.6 : -0.4)), Math.round(Y - 0.2), MEAT); return; }
      if (kind === 'round' && B.flat) { voval(X - 0.9 + (far ? 2 : 0), Y + 0.7, eL * 1.1, eL * 0.55, col); return; }   // aplastadas contra la nuca: enojado o al acecho
      if (kind === 'round') { voval(X + (far ? 2.2 : 0), Y - (far ? 0.4 : 0), eL, eL, col); if (!far) px(Math.round(X - 0.3), Math.round(Y), c.inEar ?? c.dark); return; }
      if (kind === 'big') { voval(X + (far ? 1.6 : -0.3), Y - (far ? 1.2 : 0.8), eL, eL, col); if (!far) voval(X - 0.1, Y - 0.6, eL * 0.55, eL * 0.55, c.inEar ?? c.belly); return; }
      let ea = EAR[kind][run ? 1 : 0] + (kind === 'droop' || kind === 'flop' ? -flick : flick) * (far ? 0.6 : 1) + (far ? (kind === 'long' ? 0.3 : 0.35) : 0) + (kind === 'long' && B.mode === 'alert' ? 0.15 : 0) + (kind === 'flop' ? a * 0.6 : 0);
      const x0 = X + (far ? 1.4 : 0), y0 = Y + (far ? 0.2 : 0), x1 = x0 + Math.cos(ea) * eL * (cut ? 0.5 : 1), y1 = y0 + Math.sin(ea) * eL * (cut ? 0.5 : 1);
      limb(x0, y0, x1, y1, eW, cut ? eW : 1, col, far ? -1 : 0);
      if (cut) { px(Math.round(x1 - 0.5), Math.round(y1 - 0.5), MEAT); px(Math.round(x1 + 0.5), Math.round(y1 - 0.5), RAW); return; }
      if (!far && c.inEar && eW > 1) line(x0 + 0.6, y0 - 0.3, x0 + 0.6 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6, c.inEar, 1);
    };
    if (kind !== 'side' && kind !== 'droop' && kind !== 'flop') ear(true);
    h.behind?.(B, P, x, y, a);
    if (g > 0.15) { snout(x + sx - 0.5, y + sy + 1 + (hurt() ? 0.6 : 0), a + g * (hurt() ? 1.05 : 0.7), len * 0.85, w1, w1 * 0.8, c.jaw ?? c.muzzle, -0.5); }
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
    else { if (h.iris || hurt() && h.sk[0] > 2.3) px(IX - 1, IY, eyeInk(h.iris)); px(IX, IY, eyeInk(h.eyeC ?? '#1d1712')); if (h.tall) { px(IX, IY + 1, h.eyeC ?? '#1d1712'); px(IX - 1, IY, h.glint ?? '#ffffff'); } }
    if (kind !== 'big') ear(false);
    h.extra?.(B, P, x, y, a, tip);
  };
  draw.snout = h.sn; return draw;                                         // el largo de la boca: de ahí sale hasta dónde muerde (gestures.js)
}

// Los cuernos y las astas van fijos a la cabeza: al embestir la agacha y apuntan para adelante (fight-acts.js). Gira un punto alrededor de (x, y).
const pivot = (B, x, y) => { const a = B.tilt ? B.ha * 0.85 : 0, c = Math.cos(a), s = Math.sin(a); return (X, Y) => [x + (X - x) * c - (Y - y) * s, y + (X - x) * s + (Y - y) * c]; };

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
    sink: { h: 0.6, f: 1, fx: [2.5, 1], head: [1.4, -4.6], snout: -0.4, sag: 0.9, fast: true, tail: T.low ?? T.rest },   // con un león prendido: se hunde de atrás y levanta la cabeza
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
  over: (B, P) => {                                                      // enojado: el pelo del lomo de punta, de la nuca al anca
    if (!B.bris || P.baby) return;
    const S = B.spine;
    for (let k = 0; k < 9; k++) { const u = 0.5 + k * 0.31, i = Math.min(2, Math.floor(u)), f = u - i, x = S[i][0] + (S[i + 1][0] - S[i][0]) * f, y = S[i][1] + (S[i + 1][1] - S[i][1]) * f - (P.r[i] + (P.r[i + 1] - P.r[i]) * f); line(x, y + 1, x - 1, y - (k > 4 ? 1.8 : 1), k & 1 ? P.col.dark : P.col.back, 1); }
  },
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
      const L = P.sex === 'M' ? 1 : 0.55, at = pivot(B, x, y); limb(...at(x + 0.8, y - 2), ...at(x + 2.2, y - 2.6 - 2 * L), 1, 1, '#b8a888');
    },
    extra: (B, P, x, y, a) => {
      const T = P.col;
      if (P.sex === 'M') R(Math.round(x - 1), Math.round(y - 3), 2, 1, T.back);   // el toro, con el flequillo oscuro
      if (P.baby) return;
      const L = P.sex === 'M' ? 1 : 0.55, at = pivot(B, x, y), [tx, ty] = at(x - 1.4 + L, y - 4 - 2 * L);   // cuernos: salen de costado y suben, la punta oscura
      line(...at(x - 0.6, y - 2.6), ...at(x - 1.5, y - 3 - 1.4 * L), '#efe4c8', L === 1 ? 2 : 1); px(Math.round(tx), Math.round(ty), L === 1 ? '#6a5a4a' : '#cfc0a0');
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
    behind: (B, P, x, y) => horn(B, P, x + 1, y, '#6a5e54'),
    extra: (B, P, x, y, a) => {
      horn(B, P, x, y, '#a89878');
      if (P.baby) return;
      const [bx, by] = rot(a, 2.6, 2.2), n = P.sex === 'M' ? 3 : 2; line(x + bx, y + by, x + bx - 0.4, y + by + n - 1, P.col.beard, 1); if (n > 2) px(Math.round(x + bx - 1), Math.round(y + by), P.col.beard);   // la barba
    } }),
  pal: c => pal(c, { back: lum(c) > 180 ? shade(c, 0.94) : shade(c, 0.72), belly: mix(c, CREAM, 0.6), muzzle: mix(c, '#fff4e0', 0.4), near: c, limb2: mix(c, shade(c, 0.7), 0.5), beard: lum(c) > 180 ? '#b8ac9c' : shade(c, 0.55), paw: '#2e2626', hoof: true, inEar: '#d8a090' }) };
function horn(B, P, x, y, c) {                                               // hacia arriba y atrás, en arco; los del chivo, casi hasta la cruz
  if (P.baby) return;
  const n = P.sex === 'M' ? 6 : 4, at = pivot(B, x, y);
  for (let k = 0; k < n; k++) { const u = k / 5, [X, Y] = at(x - 0.6 - u * u * 4.6, y - 2.4 - Math.sin(u * 2.2) * 3.4).map(Math.round); R(X, Y, k < n / 2 ? 2 : 1, 1, k % 2 && k < n - 1 ? shade(c, 0.8) : c); }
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
    behind: (B, P, x, y) => antler(B, P, x + 1.2, y, 1, '#6e523a'), extra: (B, P, x, y) => antler(B, P, x - 0.4, y, -1, '#b08e62') }),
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
    behind: (B, P, x, y) => palm(B, P, x + 1.4, y, true),
    extra: (B, P, x, y, a) => {
      if (!P.baby) { const [bx, by] = rot(a * 0.3, 0.8, 2.4), n = P.sex === 'M' ? 4 : 2, sw = Math.round(Math.sin((B.ph ?? 0) * 6.283)); line(x + bx, y + by, x + bx + sw * 0.5, y + by + n, P.col.beard, P.sex === 'M' ? 2 : 1); }   // la barba
      palm(B, P, x - 1, y, false);
    } }),
  neckCol: { bellyAt: 0.8 },
  pal: c => pal(c, { back: shade(c, 0.72), belly: shade(c, 0.86), muzzle: mix(c, '#a89078', 0.34), near: c, limb: shade(c, 0.96), limb2: mix(c, '#cbb79c', 0.62), sock: mix(c, '#d8c8b0', 0.68), far: shade(c, 0.66), farSock: mix(c, '#8a7a68', 0.5), paw: '#241c1a', farPaw: '#1c1614', hoof: true, ear: shade(c, 0.9), inEar: mix(c, '#c8a890', 0.5), beard: shade(c, 0.55), dark: shade(c, 0.45) }) };
// unicornio: cuerpo de caballo liviano, cuello en arco con crines largas, barba de chivo, pezuña partida y cola de león con mechón, como lo pintaban en la Edad Media.
// El cuerno, largo y en espiral, va fijo a la frente: si baja la cabeza, apunta adelante. El de la India (data/unicorn.js) tiene la cabeza roja oscura, los ojos azules y el cuerno blanco, negro y rojo.
const UN_TAIL = { rest: [2.5, 2.0, 1.75, 1.65, 1.75, 2.1, 2.5], run: [3.0, 2.95, 2.95, 3.05, 3.2, 3.4, 3.6], up: [-2.5, -2.7, 3.1, 2.7, 2.5, 2.6, 2.9], flee: [-2.7, -2.9, 3.1, 3.0, 3.1, 3.3, 3.5], lie: [2.8, 3, 3.15, 3.2, 3.3, 3.4, 3.5] };
B.unicorn = { W: 62, H: 46, hipX: -7.4, shX: 7, hipH: 13, shH: 13.2, r: [4.1, 3.7, 4, 4.3], bk: [0.06, 0.1, 0.02, 0.06], neck: [2.4, -5], neckR: 2.5, headR: 2.4,
  legs: legs(-7.4, 7, { a: 4.8, c: 3.8, w: 2, w2: 2, m: 4.6 }, { a: 5, c: 3.4, w: 2, w2: 2, m: 4.2 }),
  gaits: { walk: WALK(6, 1.6), run: GALLOP(13, 3, 1.2) },
  tail: { root: [-3.6, -2.4], n: 7, len: 1.7, w: [1, 1, 1, 1, 1, 2, 3], rest: UN_TAIL.rest, k: 7, grav: 18, col: (i, n, c) => (i >= n - 1 ? c.mane : null) },
  pose: { ...poses(UN_TAIL, { head: [2.2, -3.2], walkHead: [3, -2.2], alertHead: [1.2, -4.8], sn: 0.62, gy: 16, df: 0.74, lieHead: [1.4, -2.6] }), graze: { h: 0.98, f: 0.84, fx: [0, 2.5], head: [3.6, 16], snout: 1.2, ground: true }, reach: { h: 1, f: 1.05, head: [3.2, -5], snout: -0.2 },
    dip: { h: 0.96, f: 0.76, fx: [0, 3], head: [4.4, 13], snout: 1.5, ground: true }, inlap: { h: 0.3, f: 0.34, legs: 'fold', fx: [2, 4], head: [5.4, 2.2], snout: 0.5, tail: UN_TAIL.lie } },
  head: head({ sk: [2.3, 2.2], sn: [1.2, 0.6, 4.9, 2.9, 2.2], tip: 0.26, nose: '#8a7f8c', ear: ['high', 2.8, 2], earAt: [-1.3, -1.1], eye: [0.9, -0.4], tall: true, glint: '#ffffff',
    extra: (B, P, x, y, a) => {
      const c = P.col, sw = Math.round(Math.sin((B.ph ?? 0) * 6.283));
      const [bx, by] = rot(a, 3.4, 2.4), n = P.baby ? 0 : P.sex === 'M' ? 4 : 3; if (n) { line(x + bx, y + by, x + bx - 0.6 + sw * 0.4, y + by + n - 1, c.mane, 1); px(Math.round(x + bx - 1), Math.round(y + by), c.mane2); }   // la barba de chivo
      R(Math.round(x - 1.4), Math.round(y - 2.6), 2, 1, c.mane); px(Math.round(x), Math.round(y - 1.8), c.mane); px(Math.round(x + 0.4), Math.round(y - 1), c.mane2);   // el flequillo
      if (c.iris && !B.shut) { const [ex, ey] = rot(a * 0.5, 0.9, -0.4), X = Math.round(x + ex - 0.5), Y = Math.round(y + ey - 0.5); px(X, Y, c.iris); px(X, Y + 1, '#1d1712'); }   // los ojos azules del de la India
      spire(B, P, x, y, a);
    } }),
  over: (B, P) => {                                                       // las crines: caen a mechones por el lado de acá del cuello
    const c = P.col, [sx, sy] = B.spine[3], [hx, hy] = B.head, dx = hx - sx, dy = hy - sy, L = Math.hypot(dx, dy) || 1, k = P.baby ? 0.5 : 1, fast = B.mode === 'run' || B.mode === 'flee', N = P.baby ? 4 : 7, nx = dy / L, ny = -dx / L;   // (nx, ny): para el lado de la nuca
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = sx - 0.6 + dx * u + nx * (P.neckR + 0.5) * (1 - 0.15 * u), y = sy - 1.6 + dy * u + ny * (P.neckR + 0.5) * (1 - 0.15 * u) + 0.6, w = Math.sin((B.ph ?? 0) * 6.283 + i * 1.3) * 0.6, n = (i % 2 ? 4.4 : 3.2) * k;
      line(x, y, x - (fast ? n : 1 + w), y + (fast ? 0.4 + w : n), i % 2 ? c.mane : c.mane2, i % 3 === 1 && !P.baby ? 2 : 1);
    }
  },
  neckCol: { bellyAt: 0.55 },
  pal: c => { const I = c.split('~')[0] === INDIAN; return pal(c, { back: I ? '#fbf6f0' : '#fcfdff', belly: I ? '#d8cdc6' : '#d3d9e6', bellyAt: 0.42, near: c, limb: c, limb2: I ? '#e2d8d0' : '#dfe4ee', far: I ? '#b9aca6' : '#b3bccd', farSock: I ? '#a5988f' : '#9fa9bd', paw: I ? '#3a2c2e' : '#b9924e', farPaw: I ? '#2a2022' : '#8f6f3a', hoof: true,
    muzzle: I ? '#5e1f22' : '#ead8da', ear: I ? '#7a2a2a' : '#e2e6f0', earFar: I ? '#54191c' : '#b3bccd', inEar: I ? '#4a1518' : '#e0b4b8', mane: I ? '#4a2426' : '#aeb9d0', mane2: I ? '#6b3532' : '#d6ddec', rim: I ? '#7d6f6c' : '#7c879e', dark: '#6d7890', ...(I && { head: '#8a2f2e', crown: '#9c3b36', cheek: '#74262a', lid: '#54191c', iris: '#4f9be8' }),
    horn: I ? ['#f6efe2', '#2c2326', '#c8303a'] : ['#f6e6b8', '#f6e6b8', '#fff6dc'], horn2: I ? ['#d9ccb8', '#151013', '#8e1c2a'] : ['#c79a48', '#c79a48', '#e8c878'] }); } };
// El cuerno: derecho, largo y en espiral. at: gira con la cabeza, en cualquier postura. El potrillo nace con uno chiquito.
function spire(B, P, x, y, a) {
  const c = P.col, q = clamp(a - 0.62, -0.12, 1.5) * 0.9, C = Math.cos(q), S = Math.sin(q), at = (X, Y) => [x + X * C - Y * S, y + X * S + Y * C], n = P.baby ? 2 : 12;
  for (let i = 0; i < n; i++) {
    const u = i / n, [X, Y] = at(0.9 + i * 0.62, -2.1 - i * 0.8), t = P.baby ? 0 : u < 0.34 ? 0 : u < 0.68 ? 1 : 2, col = (i % 3 === 2 ? c.horn2 : c.horn)[t];
    if (i < n * 0.45 && !P.baby) R(Math.round(X - 0.5), Math.round(Y - 0.5), 2, 1, col); else px(Math.round(X - 0.5), Math.round(Y - 0.5), col);
  }
}
function palm(B, P, x, y, far) {                                             // el asta en pala: ancha, con las puntas para arriba y para adelante
  if (P.sex !== 'M' || P.baby) return;
  const h = far ? '#8a7050' : '#c8a878', d = far ? '#6a543a' : '#97794f', X = Math.round(x - (far ? 1 : 9)), Y = Math.round(y - 11);
  if (B.tilt && B.ha > 0.3) {                                             // con la cabeza gacha: el mismo dibujo, girado punto por punto
    const at = pivot(B, x, y), [cx, cy] = at(X + 5, Y + 3.5), a = B.ha * 0.85, c = Math.cos(a), s = Math.sin(a);
    line(...at(x, y - 2), ...at(x + (far ? 2 : -2.4), y - 5), d, 1);
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const u = Math.floor(i * c + j * s + 5), r = Math.floor(-i * s + j * c + 3.5), ch = r < 0 || r > 6 || u < 0 || u > 9 ? '.' : ANTLER[r][far ? u : 9 - u]; if (ch !== '.') px(Math.round(cx + i), Math.round(cy + j), ch === 'h' ? (r < 3 ? shade(h, 1.12) : h) : d); }
    return;
  }
  line(x, y - 2, x + (far ? 2 : -2.4), y - 5, d, 1);
  for (let r = 0; r < ANTLER.length; r++) for (let k = 0; k < 10; k++) { const ch = ANTLER[r][far ? k : 9 - k]; if (ch !== '.') px(X + k, Y + r, ch === 'h' ? (r < 3 ? shade(h, 1.12) : h) : d); }
}
function antler(B, P, x, y, s, c) {                                          // asta: un tronco que se arquea hacia adelante con sus puntas
  if (P.sex !== 'M' || P.baby) return;
  const L = shade(c, 1.2), at = pivot(B, x, y), seg = (a, b, u, v) => line(...at(a, b), ...at(u, v), c, 1), dot = (a, b) => { const [X, Y] = at(a, b); px(Math.round(X), Math.round(Y), L); };
  seg(x, y - 2, x + s * 1.2 - 0.6, y - 4.6); seg(x + s * 1.2 - 0.6, y - 4.6, x + s * 2 + 0.6, y - 8);
  seg(x + s * 0.8, y - 3.6, x + s * 0.8 + 2.4, y - 5); seg(x + s * 1.6, y - 6, x + s * 1.6 - 2, y - 8);
  dot(x + s * 2 + 0.6, y - 8); dot(x + s * 0.8 + 2.4, y - 5); dot(x + s * 1.6 - 2, y - 8);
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
      line(x, y + 1, x - 0.8, y - (k > 3 ? 1.4 : 0.5) - (B.bris ? 1.4 : 0), k & 1 ? P.col.dark : P.col.mane, 1);   // enojado, la eriza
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
      line(x, y + 1, x - 0.6, y - 0.4 - (B.bris ? 1.2 : 0), k & 1 ? P.col.dark : P.col.mane, 1);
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
  pose: { ...poses(BE_TAIL, { head: [2, 1], walkHead: [3, 2], gy: 11, gf: 0.82, up: 2.35, upx: [2, -11], upHead: [1.5, -3], hand: [3, 5] }),
    rub: { h: 0.96, f: 2.35, dx: [2, -14.5], legs: 'rear', hand: [3.5, 5], head: [1.5, -3], snout: -0.45, tail: BE_TAIL.rest } },   // el lomo derecho, apoyado en el tronco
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
// león: patas gruesas, el lomo derecho, las orejas redondas y la cola larga con un mechón oscuro en la punta. El macho grande lleva la
// melena: le tapa el cuello y el pecho y le hace un marco a la cara, más oscura para afuera. Las crías, manchadas (se les va al crecer).
const LI_TAIL = { rest: [2.3, 2.05, 1.9, 1.85, 2, 2.4, 2.9], run: [2.9, 2.85, 2.85, 2.95, 3.1, 3.3, 3.5], up: [2.6, 2.5, 2.6, 2.9, 3.3, 3.8, 4.2], low: [2.6, 2.6, 2.7, 2.8, 2.9, 3.1, 3.3], lie: [2.8, 3, 3.15, 3.2, 3.3, 3.4, 3.5], curl: [2.3, 1.5, 0.7, 0.25, 0.05, 0, 0] };
const maned = P => P.sex === 'M' && !P.baby;
B.lion = { W: 64, H: 36, hipX: -8.4, shX: 8.2, hipH: 10.6, shH: 10.8, r: [4.3, 4, 4.4, 4.7], bk: [0, 0.06, 0.02, 0.06], neck: [2.4, -1.8], neckR: 3.3, headR: 3, fur: { n: 0.1, e: 0.12, s: 1.8 },
  legs: legs(-8.4, 8.2, { a: 4, c: 2.4, w: 4, w2: 3, paw: 4, m: 5 }, { a: 4, c: 2, w: 4, w2: 3, paw: 4, m: 4 }),
  gaits: { walk: WALK(5.4, 1.2), run: GALLOP(11, 2.8) },
  tail: { root: [-3.6, -1.8], n: 7, len: 2, w: [2, 2, 2, 2, 2, 2, 3], rest: LI_TAIL.rest, k: 8, grav: 16, col: (i, n, c) => (i >= n ? c.tuft : null) },
  pose: { ...poses(LI_TAIL, { head: [2.6, -1.8], walkHead: [3.4, -0.4], alertHead: [1.8, -3.6], gy: 12, gf: 0.84, df: 0.78, sh: 0.5, sf: 0.34, up: 2.1, upx: [1.5, -9], hand: [3.4, 3], upHead: [2, -2.4] }), ...lionPoses(LI_TAIL) },
  head: head({ sk: [3.3, 3.1], sn: [2, 0.9, 2.8, 3, 2.4], tip: 0.7, nose: '#5a3230', ear: ['round', 1.6], earAt: [-1.5, -2.6], eye: [1.6, -0.4], iris: '#e0a83a',
    behind: (B, P, x, y) => { if (!maned(P)) return; const c = P.col; voval(x - 1.6, y - 0.1, 5.3, 5.8, { base: c.mane, back: c.mane2, belly: c.mane2, backAt: -0.5, bellyAt: 0.5 }); voval(x - 0.7, y - 0.2, 4.1, 4.2, c.mane1); } }),
  over: (B, P) => {                                                      // la melena del cuello y del pecho
    if (!maned(P)) return;
    const c = P.col, [sx, sy] = B.spine[3], [hx, hy] = B.head, mx = (sx + hx) / 2, my = (sy + hy) / 2;
    voval(sx + 0.6, sy + 0.4, 4.6, 5.3, { base: c.mane, back: c.mane2, belly: c.mane2, backAt: -0.6, bellyAt: 0.3 }); voval(mx + 0.2, my + 0.8, 4.4, 5, { base: c.mane1, back: c.mane, belly: c.mane, backAt: -0.4, bellyAt: 0.3 });
  },
  neckCol: { bellyAt: 0.25 },
  spotsOf: (q, sex, young) => (young ? patches(q, 9, 1.7, 2.3) : null),
  pal: (c, spot) => pal(c, { back: shade(c, 0.88), belly: mix(c, '#f4e6c8', 0.5), bellyAt: 0.45, muzzle: mix(c, '#f6ead2', 0.62), cheek: mix(c, '#f0dcb4', 0.35), near: mix(c, '#f0dcb4', 0.12), limb: c, limb2: mix(c, '#f0dcb4', 0.15), far: shade(c, 0.72), paw: mix(c, '#f4e6c8', 0.3), farPaw: shade(c, 0.64), ear: shade(c, 0.86), inEar: '#5a3a2a', earFar: shade(c, 0.66), spot, claw: '#f2ecdc', tuft: '#3a241a', mane: mix(shade(c, 0.62), '#7a3f1e', 0.5), mane1: mix(c, '#a8602a', 0.5), mane2: mix(shade(c, 0.4), '#3e2218', 0.55) }) };

// gorila: anda apoyado en los nudillos, con los hombros mucho más altos que el anca, los brazos largos y gruesos y las patas cortas. Cabeza grande,
// la cara pelada y oscura con el arco de las cejas salido, la coronilla rojiza. El macho grande tiene la cresta alta y el lomo plateado; la hembra,
// más chica, toda oscura; la cría, con un mechón blanco en la cola.
const GO_TAIL = { rest: [2.4, 2.4] };
const silver = P => P.sex === 'M' && !P.baby && !P.col.blackback;
B.gorilla = { W: 54, H: 40, hipX: -5.8, shX: 5.4, hipH: 8.2, shH: 12, r: [4.9, 5.2, 5.5, 5.5], bk: [-0.06, -0.02, 0.02, 0.1], neck: [2.2, -2], neckR: 4, headR: 3.4, fur: { n: 0.24, e: 0.34, s: 2 },
  legs: legs(-6, 5.6, { a: 2.9, c: 1.8, w: 4, w2: 3, paw: 4, m: 6 }, { a: 4.6, c: 1.8, w: 5, w2: 4, paw: 3, m: 6 }),
  gaits: { walk: WALK(4.8, 1.2), run: GALLOP(8.5, 2.2, 1.3) },
  tail: { root: [-3.6, -0.6], n: 1, len: 0.8, w: [2, 2], rest: GO_TAIL.rest, k: 12, grav: 10, col: (i, n, c) => c.tuft ?? c.back },
  pose: { ...poses(GO_TAIL, { head: [2.8, -1.4], walkHead: [3.4, -0.4], alertHead: [2.4, -2.8], gy: 11, gf: 0.8, df: 0.62, sh: 0.6, sf: 0.42, sx: 4, sn: 0.15 }), ...gorillaPoses(GO_TAIL) },
  head: head({ sk: [3.6, 3.5], sn: [1.9, 1.5, 0.9, 3.8, 3.4], tip: 1, nose: '#231c1b', noseAt: [0.2, -1.5], ear: ['round', 1], earAt: [-1.5, 0.1], eye: [2.4, -0.6], iris: '#9a6236', eyeC: '#120d0c',
    behind: (B, P, x, y) => { if (P.baby) return; const m = silver(P) || P.col.blackback; voval(x - (m ? 1.3 : 0.8), y - (m ? 2.3 : 1.2), m ? 2.9 : 2.8, m ? 3.1 : 2.6, { base: P.col.crown, back: P.col.crown, belly: P.col.base }); },   // la cresta de la coronilla, mucho más alta en el macho
    mid: (B, P, x, y, a) => { const f = P.baby ? 0.8 : 1, [dx, dy] = rot(a * 0.5, 1.9 * f, 0.1); voval(x + dx, y + dy, 1.7 * f, 2 * f, P.col.muzzle); const [bx, by] = rot(a * 0.5, 1.2, -1.7 * f); R(Math.round(x + bx), Math.round(y + by), P.baby ? 2 : 3, 1, P.col.brow); },
    extra: B => { if (!B.leaf) return; const X = Math.round(B.legs[3].fx), Y = Math.round(B.legs[3].fy); R(X, Y - 2, 2, 2, '#7fb84a'); px(X + 2, Y - 3, '#a4d468'); px(X - 1, Y - 1, '#4f8a3c'); px(X + 1, Y, '#4f8a3c'); } }),   // el manojo que lleva en la mano
  neckCol: { bellyAt: 0.7 },
  spotsOf: (q, sex, young, color) => (sex === 'M' && !young && !/~b$/.test(color ?? '') ? [[1, -0.95, 13, null], [4, -0.95, 15, null], [7, -1, 9, null], [-0.6, -0.4, 5, null]] : null),
  pal: (c, spot) => pal(c, { back: shade(c, 0.9), belly: shade(c, 0.86), bellyAt: 0.6, near: mix(c, '#ffffff', 0.04), limb: c, limb2: shade(c, 0.94), far: shade(c, 0.66), sock: shade(c, 0.88), farSock: shade(c, 0.6), paw: '#2a2526', farPaw: '#211d1e', muzzle: '#6b5d59', brow: '#2b2526', cheek: c, crown: mix(c, '#74462e', 0.26), ear: '#5a4d49', inEar: '#3a3130', earFar: '#3a3130', lid: '#4a3f3c', spot, rim: '#1b181b', jaw: '#554845' }) };

B.coloso = colosoDef({ legs, pal, poses, WALK, GALLOP, gorillaPoses });     // el gorila que mutó (coloso-body.js)
B.socavon = socavonDef({ legs, pal });                                       // el enano que mutó (socavon-body.js)
B.encono = enconoDef({ legs, pal });                                       // el orco que mutó (encono-body.js)
B.raigon = raigonDef({ legs, pal });                                       // el elfo que mutó (raigon-body.js)
B.amasijo = amasijoDef({ legs, pal });                                       // el alien que mutó (amasijo-body.js)
B.engendro = engendroDef({ legs, pal });                                     // la persona que mutó (engendro-body.js)
B.lobizon = lobizonDef({ legs, pal });                                       // el lobo que mutó (lobizon-body.js)
B.aracne = aracneDef({ pal, poses });                                       // la araña que mutó (aracne-body.js)
B.sobek = sobekDef({ legs, pal, poses });                                  // el cocodrilo que mutó (sobek-body.js)
B.atomo = atomoDef({ legs, pal, poses, WALK, GALLOP });                     // la lagartija que mutó (atomo-body.js)
B.bigfoot = { ...bigfootDef({ legs, pal }), over: bigfootOver };        // siempre en dos patas (bigfoot-body.js)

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
const TRUNK = { hang: [3, 21, 4, 9], ground: [9, 23, 6, 8], mouth: [-2, 5, 12, 13], up: [9, -17, 14, 5], sniff: [15, 0, 6, 13], call: [11, -13, 15, 3], back: [-12, -19, 9, -15], run: [8, 14, 7, 5], touch: [14, 19, 9, 6], limp: [1, 23, 3, 10], floor: [13, 9, 6, 9], curl: [1, 10, 10, 9], twine: [15, 7, 10, 15] };   // curl: enrollada contra la boca, para no lastimarla · twine: enredada con la del otro
const wave = (t, q, per, on) => ((t / per + q) % 1) < on;
function trunkAt(act, mode, t, s, still, L) {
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
  if (L?.trunk) { k = L.trunk; ear = L.ear ?? 1; }                        // peleando (fight-acts.js)
  const T = Array.isArray(k) ? k : TRUNK[k], sway = still ? 0 : Math.sin(t * 1.7 + q * 6) * (k === 'hang' || k === 'touch' ? 2 : k === 'limp' ? 0.5 : 1);
  return [T[0] + sway, T[1] - Math.abs(sway) * 0.3, T[2] + sway * 0.4, T[3], ear * 6];
}
elephantHead.trunk = true; elephantHead.snout = [5.4, 7, 0];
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
  if (B.shut) R(IX - 1, IY, 2, 1, c.dark); else { R(IX - 1, IY - 1, 3, 1, shade(c.base, 0.78)); px(IX, IY, eyeInk('#1a1412')); if (q > 0.6) px(IX + 1, IY, eyeInk('#c89a5a')); }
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
B.aardvark.head.tube = true;                                              // sin dientes adelante: pelea con las uñas (gestures.js)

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

for (const [sp, T] of Object.entries({ wolf: { ...W_TAIL, low: W_TAIL.stalk }, bear: BE_TAIL, polar: BE_TAIL, elephant: E_TAIL, cow: C_TAIL, sheep: S_TAIL, goat: G_TAIL, deer: D_TAIL, moose: MO_TAIL, unicorn: UN_TAIL, boar: BO_TAIL, pig: P_TAIL, cerdoli: CE_TAIL })) B[sp].pose = { ...B[sp].pose, ...fightPoses(sp, T) };   // las de pelea y de caza (fight-acts.js)

// manchas grandes al azar (vaca) y pintas chicas (cierva, cervato)
function rng(q) { let r = Math.floor(q * 1e6) || 7; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
function patches(q, n, a, b) { const r = rng(q), S = []; for (let i = 0; i < n; i++) S.push([r() * 18, -0.8 + r() * 1.3, a + r() * (b - a), null]); return S; }
function streaks(q) { const r = rng(q), S = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) S.push([2 + i * 4.4 + j * 2 + r(), -0.5 + j * 0.62, 1.5, null]); return S; }   // el jabalí bebé: pintas claras en hileras
function dots(q, n) { const r = rng(q), S = []; for (let i = 0; i < n; i++) S.push([3 + r() * 13, -0.55 + r() * 0.5, 0.5, null]); return S; }

const MODE = { ...WOLF_MODE, dip: 'dip', inlap: 'inlap', strain: 'lie', rise: 'stand', wobble: 'stand', tall: 'tall', mob: 'mob', held: 'held', snarl: 'bite', graze: 'graze', root: 'root', eat: 'browse', butt: 'butt', peck: 'peck', flat: 'flat', low: 'low', listen: 'listen', leap: 'leap', rear: 'rear', rub: 'rub', scrape: 'stand', lick: 'lick', reach: 'reach', crow: 'crow', proud: 'proud', wash: 'wash', sit: 'sit', glad: 'glad', bark: 'bark', arch: 'arch', dust: 'lie', feed: 'eat', lap: 'browse', sink: 'sink', ...LION_MODE, ...GORILLA_MODE, ...FIGHT_MODE, ...ATOMO_MODE, ...BIGFOOT_MODE };
// El pelaje de invierno (world/winter-coat.js): '#rrggbb~n', de 1 a 8. Empieza por las patas, sigue por la cara y los flancos, y el
// lomo es lo último: a medio mudar tiene manchas blancas.
const WHITE = '#f4f5f4', SNOW_AT = { paw: 0, farPaw: 0, sock: 0, farSock: 0, limb2: 0.05, muzzle: 0.05, cheek: 0.15, belly: 0.1, limb: 0.2, near: 0.25, ear: 0.3, earFar: 0.3, inEar: 0.3, far: 0.3, crown: 0.35, head: 0.35, base: 0.4, back: 0.55 };
const SNOW_TO = { back: '#ffffff', belly: '#dfe4ea', far: '#c3cad4', farPaw: '#b7bfca', farSock: '#bcc4ce', earFar: '#c3cad4', ear: '#e3e7eb', inEar: '#d9b9b8', paw: '#e2e6ea' };
function hue(D0, sp, color, baby) {
  const [c, n] = (color ?? '#8a8a8c').split('~'); let col = D0.pal(c, SPECIES[sp]?.spot ?? '#2e2620');
  if (baby && sp === 'moose') col = D0.pal(mix(color, '#b0683a', 0.6));     // la cría del alce, rojiza
  if (sp === 'gorilla' || sp === 'coloso') return baby ? { ...col, muzzle: '#8a7670', tuft: '#e6e2dc', crown: col.base } : n === 'b' ? { ...col, blackback: true } : col;   // (~b: el macho joven, que todavía no tiene el lomo plateado)
  if (baby && sp === 'chicken') col = chickPal(col);                     // el pollito, amarillo
  if (!n) return col;
  const u = n / 8; col = { ...col };
  for (const k in SNOW_AT) if (col[k]) col[k] = mix(col[k], SNOW_TO[k] ?? WHITE, clamp((u - SNOW_AT[k]) / 0.45, 0, 1));
  col.spot = WHITE; col.rim = mix(col.rim, '#66717f', u); col.dark = mix(col.dark, '#8b929c', u);
  return col;
}
const snowSpots = (color, q) => { const n = +(color?.split('~')[1] ?? 0); return n > 1 && n < 7 ? patches(q, n + 1, 1.5, 3)  : null; };
// Quien no tiene golpes propios para este momento usa los gestos de todos: elige uno al tomar envión y lo termina (s.way). Entre golpe y golpe, lo de siempre.
const STRIKING = new Set(['bite', 'snarl', 'butt', 'scrape', 'alert', 'idle', 'mob', 'sink', 'stare']);
function general(s, act, P, o, going, t) {
  const u = going || !FORCED && !STRIKING.has(act) && act !== 'kick' ? null : strikeClock(o.brain, tickNow() + (o.alpha ?? 0));
  if (u == null || o.brain.job?.eat) { s.way = null; return null; }
  if (!s.way || (u < 0 && s.wayU >= 0)) s.way = pickWay(anatomyOf(P), o.foe, tickNow() + s.q * 997, o.brain.job?.type === 'Hunt', o.mind);
  if (act === 'kick') s.way = 'kick'; s.wayU = u; if (FORCED) s.way = FORCED; return beastGesture(s.way, P, u, o.foe, t);
}
// Los mutantes tienen sus golpes, y además los de todos: en cada pelea va mezclando. El que lleva un garrote pega con el garrote.
const MELEE = { atomo: new Set(['snap']), sobek: new Set(['snap']), aracne: new Set(['lunge']), lobizon: new Set(['claw', 'maul']), engendro: new Set(['smash', 'sweep']), raigon: new Set(['smash', 'sweep']), amasijo: new Set(['smash', 'sweep']), encono: new Set(['smash', 'sweep', 'charge', 'pitch']), socavon: new Set(['smash', 'sweep']), coloso: new Set(['swing', 'slam', 'clinch']) };
function mixed(s, sp, P, o, t, own) {
  const u = o.foe ? strikeClock(o.brain, tickNow() + (o.alpha ?? 0)) : null; if (u == null) { s.mway = null; return own; }
  if (!s.mway || (u < 0 && s.mwayU >= 0)) { const n = tickNow() + s.q * 997, r = Math.abs(Math.sin(n * 12.9898)) * 43758.5453 % 1; s.mway = r < 0.36 || o.brain.eth?.club > 0 ? 'own' : pickWay(anatomyOf(P), o.foe, n, /Hunt$/.test(o.brain.job?.type), o.mind); }
  if (s.mway === 'own' && (sp === 'sobek' || sp === 'atomo') && fitsMouth(P, o.foe)) s.mway = 'grab';   // al que le entra en la boca no lo muerde y listo: lo levanta
  s.mwayU = u; return s.mway === 'own' ? own : { ...beastGesture(s.mway, P, u, o.foe, t), glow: own.glow ?? 0 };
}
// Para las pruebas (herramientas/gestos.mjs): los cuerpos, cómo se arma una cabeza, qué gesto hacer y cómo quedó uno.
let FORCED = null; export const forceWay = w => { FORCED = w; }, BEASTS = B, makeHead = head, bodyState = e => { const s = recall(HOLD.get(e)); return { ...s.body, P: s.Pc }; };
for (const id of ['sheep', 'deer', 'boar']) B[id].hoof = true;              // de pezuña: no agarran con las manos (gestures.js); los demás lo dicen con su color
// El alto de verdad de uno de esta especie, hasta la coronilla, en puntos del mundo.
export const heightOf = (sp, k = 1) => anatomyOf(B[sp]).tall * k;
export const hasBody = sp => !!B[sp] || isSnake(sp);

// El cuadro del animal (con su borde: un tono oscuro de su color, o amarillo si está elegido), centrado en el animal y con
// el suelo en la última fila. o: { species, color, sex, young, shrink, x, y, run, brain, mover, mind, t (ms), pick, face, slope, wet }
const MENACES = new Set(['bristle', 'loom', 'tower', 'champ', 'menace', 'beat', 'guard']), NOT_HITS = new Set([...MENACES, 'square', 'reel', 'cower', 'gsit', 'munch', 'groom', 'weave', 'strut', 'hoot', 'ride']);
const WET_HIT = act => act === 'bite' || act === 'snap' || act === 'butt' || (act in LION_MODE || act in GORILLA_MODE || act in FIGHT_MODE) && !NOT_HITS.has(act);
const HOLD = new Map();
const isBaby = (sp, young, k) => !!young && (k < 0.9 || !!B[sp].big);
// El cuerpo a su tamaño. El elefante, tan grande, agranda también lo ancho de la caña y del pie (en los demás quedan en píxeles).
const BIG = new Map(), wide = (p, k) => ({ ...p, ...(p.dx && { dx: p.dx.map(v => v * k) }), ...(p.hand && { hand: p.hand.map(v => v * k) }) }), grown = (O, k) => Object.fromEntries(Object.entries(O).map(([n, p]) => [n, wide(p, k)]));   // (un gigante corre también los hombros y las manos a su medida)
function sized(D0, k, sp, baby) {
  const P = baby ? babyScaled(D0, k, sp) : scaled(D0, k, sp);
  if (!D0.big) return P;
  let Q = BIG.get(P);
  if (!Q) { const m = v => Math.max(1, Math.round(v * k / 2)); BIG.set(P, Q = { ...P, legs: P.legs.map(L => ({ ...L, w2: m(L.w2), paw: m(L.paw), m: m(L.m), px: L.px * k })), ...(D0.giant && { pose: grown(P.pose, k) }) }); }
  return Q;
}
let sweepAt = 0;
export function beastBody(e, o) {
  if (isSnake(o.species)) return snakeBody(e, o);
  const sp = o.species, D0 = B[sp], t = o.t / 1000, k = o.shrink ?? 1;
  let h = HOLD.get(e);
  if (!h) HOLD.set(e, h = { id: e });
  h.seen = t;
  { const was = recall(h); if (was && holdPose(was, t, o.fps ?? 30, `${!!o.pick}|${o.face}|${k}`)) return was.held; }
  if (t > sweepAt) { sweepAt = t + 3; for (const [id, v] of HOLD) if (t - v.seen > 5) HOLD.delete(id); }
  const baby = isBaby(sp, o.young, k), s = motion(h, o.x, o.y, 0, t), P = sized(D0, k, sp, baby);   // las crías con proporciones de bebé
  if (!s.body) s.q = (e * 0.6180339) % 1;                                // sus manchas son siempre las mismas: de cerca, de lejos y muerto
  if (!s.body || s.k !== k || s.sp !== sp) { s.body = newBody(P); s.k = k; s.sp = sp; s.Pc = null; }
  s.pick = !!o.pick; s.fps = o.fps ?? 30;
  const Bd = s.body, act0 = o.fit ? 'idle' : activity(sp, o.brain, o.mover, o.sex), going = !o.fit && o.mover?.path.length > 0;
  // El zombie: camina, se queda parado o muerde (zombie-acts.js). No amenaza ni pelea como los de su especie.
  const zed = !!o.brain?.mad?.z && act0 !== 'sleep' && act0 !== 'held', zu = zed ? biteOf(o.brain, tickNow() + (o.alpha ?? 0), going) : null, act = !zed ? act0 : o.wet && zu > -3 && zu < 8 ? 'bite' : going ? 'walk' : 'idle';
  let mode = (sp === 'sobek' ? SOBEK_MODE[act] : sp === 'aracne' ? ARACNE_MODE[act] : sp === 'socavon' ? SOCAVON_MODE[act] : sp === 'encono' ? ENCONO_MODE[act] : sp === 'raigon' ? RAIGON_MODE[act] : sp === 'amasijo' ? AMASIJO_MODE[act] : sp === 'engendro' ? ENGENDRO_MODE[act] : sp === 'lobizon' ? LOBIZON_MODE[act] : null) ?? MODE[act] ?? 'stand';
  if (sp !== 'dog' && sp !== 'cat' && sp !== 'wolf' && sp !== 'fox' && sp !== 'bear' && sp !== 'lion' && sp !== 'ratel' && sp !== 'aardvark' && sp !== 'otter' && sp !== 'gorilla' && sp !== 'coloso' && sp !== 'atomo' && sp !== 'sobek' && sp !== 'aracne' && sp !== 'lobizon' && sp !== 'engendro' && sp !== 'raigon' && sp !== 'amasijo' && sp !== 'encono' && sp !== 'socavon' && sp !== 'bigfoot' && mode === 'eat') mode = 'browse';
  const hits = !!o.wet && WET_HIT(act);                                  // nadando también pega: saca el pecho del agua y se le tira encima; el anca queda abajo (wade.js: lift)
  const rises = !!o.wet && (sp === 'atomo' && ATOMO_RISES.has(act) || sp === 'sobek' && SOBEK_RISES.has(act) || sp === 'aracne' && ARACNE_RISES.has(act) || sp === 'socavon' && SOCAVON_RISES.has(act) || sp === 'encono' && ENCONO_RISES.has(act) || sp === 'raigon' && RAIGON_RISES.has(act) || sp === 'amasijo' && AMASIJO_RISES.has(act) || sp === 'engendro' && ENGENDRO_RISES.has(act) || sp === 'lobizon' && LOBIZON_RISES.has(act));         // el atomosaurio se endereza en el agua para rugir y largar el aliento
  if (o.wet && act !== 'drink' && act !== 'dip' && !hits && !rises) mode = 'swim';
  const face = o.face ?? 1;
  if (s.face !== face) { s.face = face; Bd.legs.forEach((L, i) => { L.plant = Bd.trk + P.legs[i].x; L.air = false; }); }   // se dio vuelta: pisa de nuevo
  if (sp === 'elephant') { if (act === 'strain') mode = 'stand'; if (mode === 'sleep' && !baby) mode = 'doze'; else if (act === 'touch' || act === 'spray' || act === 'dust') mode = 'stand'; }   // el grande duerme parado; la cría, echada
  if (zu != null && !o.wet) mode = 'bite';
  let gape = 0, tear = 0;
  if (act === 'snarl') { gape = Math.sin(t * 7 + s.q * 5) > -0.3 ? 0.7 : 0.35; if (sp === 'bear') mode = 'alert'; }   // gruñe mostrando los dientes, sin tirar el mordisco todavía
  else if (mode === 'bite' && o.brain?.job?.hitAt != null) gape = 1;          // el mordisco que llega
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
  if (o.brain?.reel != null && tickNow() - o.brain.reel < 4 && tickNow() >= o.brain.reel) gape = 1;   // le acaban de pegar: abre la boca, dolorido (world/melee.js)
  // la mente manda: si vigila mientras pasta, levanta la cabeza
  const scan = o.brain?.job?.scan;
  if ((mode === 'graze' || mode === 'root') && scan) mode = 'alert';
  if (sp === 'meerkat' && mode === 'alert') mode = 'tall';                 // para mirar lejos, se para
  if (mode === 'alert' && o.brain?.job?.tall && P.pose.tall) mode = 'tall';   // la liebre se para en dos patas para que el cazador sepa que lo vio
  if (sp === 'chicken') {                                                // la gallina: picotea, cabecea y aletea al huir
    if (act === 'peck' || (mode === 'stand' && now(s, 'peck', t, 2, 7, 0.25) >= 0)) mode = now(s, 'pk', t, 0.3, 1.1, 0.22) >= 0 || act !== 'peck' ? 'peck' : 'stand';
    Bd.flap = mode === 'flee' && s.v > 0.3 ? Math.sin(t * 40) : act === 'dust' && Math.sin(t * 1.9 + s.q * 6) > 0.1 ? Math.sin(t * 26) : act === 'proud' && Math.sin(t * 3) > 0.5 ? Math.sin(t * 30) : act === 'bite' || o.brain?.job?.type === 'Charge' || o.brain?.job?.type === 'Frenzy' ? Math.sin(t * 34) : act === 'snarl' ? 0.55 + Math.sin(t * 9) * 0.3 : 0;   // bañándose en tierra, y antes de cantar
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
  const shiver = Math.max(ill && (ill.k === 'fiebre' || ill.k === 'infeccion') && sick > 0.35 ? sick : (ill?.k === 'peste' || ill?.k === 'mutageno') && sick > 0.2 && Math.sin(t * 0.9 + s.q * 6) > -0.4 ? 0.5 + sick * 0.5 : 0, V?.cold ? 0.6 : 0);
  { const u = strikeClock(o.brain, tickNow() + (o.alpha ?? 0)); if (u > 0.5 && s.lf) o.foe = s.lf; else s.lf = o.foe ?? null; }   // el que lo mató de un golpe ya mira a otro: hasta que termina el gesto, sigue con el que agarró
  const roll = act === 'dust' || (o.brain?.job?.type === 'Wallow' && !o.mover?.path.length);
  let wetPose = null;
  let L0 = (FORCED || o.fit ? null : zed ? (zu != null && !o.wet ? beastBite(zu, P, o.prey, t) : null) : sp === 'lion' && mode !== 'swim' ? lionMotion(act, o.brain?.job, k, o.foe, t, o.alpha) : (sp === 'gorilla' || sp === 'coloso') && mode !== 'swim' ? gorillaMotion(act, o.brain?.job, k, t, s.q, o.foe, o.brain, o.alpha) : sp === 'bigfoot' && mode !== 'swim' && mode !== 'sleep' ? bigfootMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.foe, o.alpha) : sp === 'socavon' && mode !== 'swim' && mode !== 'sleep' ? socavonMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.alpha, o.brain, o.foe) : sp === 'encono' && mode !== 'swim' && mode !== 'sleep' ? enconoMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.alpha, o.brain, o.foe) : sp === 'raigon' && mode !== 'swim' && mode !== 'sleep' ? raigonMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.alpha, o.brain, o.foe) : sp === 'amasijo' && mode !== 'swim' && mode !== 'sleep' ? amasijoMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.alpha, o.brain, o.foe) : sp === 'engendro' && mode !== 'swim' && mode !== 'sleep' ? engendroMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.alpha, o.brain, o.foe) : sp === 'lobizon' && mode !== 'swim' && mode !== 'sleep' ? lobizonMotion(act, o.brain?.job, k, t, s.q, going, !!o.run || mode === 'run' || mode === 'flee', o.alpha) : sp === 'aracne' && mode !== 'swim' ? aracneMotion(act, o.brain?.job, k, t, s.q) : sp === 'sobek' && mode !== 'swim' ? sobekMotion(act, o.brain?.job, k, t, s.q) : sp === 'atomo' && mode !== 'swim' ? atomoMotion(act, o.brain?.job, k, t, s.q, o.brain?.eth?.charge) : FIGHTS.has(sp) && mode !== 'swim' ? fightMotion(act, sp, o.brain?.job, P, k, o.foe, t, o.alpha, o.brain, o.sex, s.q) : null) ?? (zed || o.wet ? null : general(s, act, P, o, going, t));   // sus golpes y cómo agarra (lion-acts.js); el que no los tiene, los gestos de todos (gestures.js)
  if (L0 && !zed && !FORCED && MELEE[sp]?.has(act) && !going && !o.wet) L0 = mixed(s, sp, P, o, t, L0);
  if (sp === 'sobek' && L0 && (act === 'roll' || act === 'haul' || act === 'tear') && o.foe && o.foe.d < 200 && !going && fitsMouth(P, o.foe)) inJaws(L0, o.foe, 1, Math.sin(t * 9));   // lo tiene en la boca mientras gira, lo arrastra o se lo come
  if (L0?.rest) { const G = zed || o.wet ? null : general(s, act, P, o, going, t); L0 = G ? { ...G, glow: L0.glow } : L0; }   // no es un golpe: puede hacer además uno de los de todos
  const G1 = zed || FORCED || going || o.wet || o.fit ? null : gripBy(e), G2 = zed || FORCED || o.wet || o.fit || G1 ? null : gripOn(e);
  if (G1 && o.foe && anatomyOf(P).front === 'hand') { const T = tickNow() + (o.alpha ?? 0), u = strikeClock(o.brain, T); if (u != null && (s.gu ?? 99) > 0 && u < 0) s.gn = (s.gn ?? 0) + 1; s.gu = u ?? 99; L0 = { ...beastGesture('clinch', P, u ?? 99, o.foe, t, { n: s.gn ?? 0 }), glow: L0?.glow ?? 0 }; }   // lo tiene con una mano y le pega con la otra (world/clinch.js)
  else if (G2 && (!L0 || L0.rest) && mode !== 'sleep' && !hits) { const T = tickNow() + (o.alpha ?? 0), K = P.shH / 11 * (anatomyOf(P).upright ? 0.5 : 1), k1 = 0.55 + 0.45 * Math.sin(T * 0.55), f = (G2.px - G2.qx) * (o.face ?? 1) >= 0 ? 1 : -1; L0 = { flat: true, sized: true, gape: 0.6, glow: L0?.glow ?? 0, pose: joltPose(P.pose[mode] ?? P.pose.stand, null, { r: k1, h: -0.14, f: 0.06, dx: [-2.4 * K * f, -2.2 * K * f], fx: [1.4 * K * f, 2.2 * K * f], head: [-1.4 * K * f, -1.8 * K], snout: -0.35, sag: 0 }) }; }   // sujetado: clava las patas y tironea para irse
  let L = L0?.rest ? { glow: L0.glow } : L0; if (L0 && !L0.sized && !zed && !FORCED && !s.way && !hits) { const now = tickNow() + (o.alpha ?? 0), u = strikeClock(o.brain, now); L = fitBlow(L0, act, P, u, o.foe, P.pose[mode], u == null ? 0 : Math.round(now - u), t); }   // contra uno más bajo o más alto, el golpe va a donde está
  const fare = zed || o.wet || o.fit || mode === 'sleep' || sp !== 'otter' && sp !== 'bear' ? null : fareOf(o.brain);   // lo que pescó, en la boca o entre las manos (mouthful.js)
  Bd.biting = true; if (fare && sp === 'otter') { const M = fareMotion(fare, P, k, t, s.q); L = { sized: fare.how === 'eat', gape: M.gape, pose: M.pose, reach: M.reach }; L0 = null; Bd.biting = M.bite; }
  if (!fare) Bd.fareAt = null;
  if (!L && mode === 'eat' && act === 'tear' && !going && !o.fit && !zed && !o.wet) { L = beastPull(P, P.pose.eat, t, s.q); if (L) gape = 0.15; }   // le arranca la carne a tirones
  if (hits) { const Q = L?.pose; if (Q) L.pose = { ...Q, h: Math.min(Q.h ?? 1, 1) * 0.66 }; else if (mode === 'bite' || mode === 'butt') wetPose = { h: 0.62, f: 1.04, dx: [0, 2 * k], head: [6 * k, (mode === 'butt' ? 0.5 : -1.5) * k] }; gape = Math.max(gape, mode === 'bite' ? 1 : 0); }
  else if (o.wet && act === 'snarl') { gape = Math.sin(t * 7 + s.q * 5) > -0.3 ? 0.7 : 0.35; }
  else if (o.wet && MENACES.has(act)) gape = Math.sin(t * 6 + s.q * 6) > -0.2 ? 0.6 : 0.2;   // entre golpe y golpe nada con los dientes a la vista
  if (D0.giant && L?.pose?.dx && !L.sized) L = { ...L, pose: { ...L.pose, dx: L.pose.dx.map(v => v * k) } };
  Bd.leaf = !!L?.hold; Bd.held = (sp === 'bigfoot' || sp === 'engendro') && L && (L.hold || L.rock || L.fish || L.stick != null) ? L : null; Bd.glow = L?.glow ?? 0;                           // glow: las esquirlas encendidas del atomosaurio
  if (L && !L0?.rest) { gape = L.sized ? L.gape ?? 0 : Math.max(L.gape ?? 0, gape === 1 ? 1 : 0); if (L.lash) Bd.swish = L.lash; }
  const hurt = o.hurt && !o.fit && act !== 'reel' && act !== 'held' && mode !== 'sleep' ? takeBlow(P, o.hurt, strikeClock(o.brain, tickNow() + (o.alpha ?? 0)), going) : null;   // le acaban de pegar: el cuerpo lo acusa (gestures.js)
  if (hurt) { gape = Math.max(gape, hurt.gape); if (sp === 'chicken') Bd.flap = Math.sin(t * 38); if (hurt.trunk && L && !L.trunk) L = { ...L, trunk: hurt.trunk }; }
  Bd.flat = !!L?.flat || !!hurt || sp === 'lion' && mode === 'stalk'; Bd.strike = L?.strike ?? null; Bd.tilt = !!L?.tilt; Bd.bris = !!L?.bris;
  const BP = act === 'strain' || act === 'rise' || act === 'wobble' ? birthPose(act, sp, t, s.q) : null;   // pariendo o parándose por primera vez (birth-art.js)
  if (BP) { gape = BP.gape ?? 0; for (let i = 0; i < 3; i++) look[i] = (look[i] ?? 0) * 0.3 + BP.look[i]; }
  if (zed && !L && mode !== 'swim') { const near = o.brain.mad.foe != null && (o.prey?.d ?? 99) < 90; look[0] = (look[0] ?? 0) * 0.3 + Math.sin(t * 1.7 + s.q * 6) * 0.8 + (near ? 1 : 0); look[1] = (look[1] ?? 0) * 0.3 + (near ? 1 : 2.6) + Math.sin(t * 1.1 + s.q * 4) * 0.5; look[2] = near ? 0 : 0.3; gape = near ? (Math.sin(t * 9 + s.q * 6) > 0 ? 0.8 : 0.2) : 0.35; }   // la cabeza colgando y la boca abierta; con alguien cerca, tira tarascones al aire
  if (mode === 'sink') gape = Math.sin(t * 4 + s.q * 6) > -0.4 ? 0.8 : 0.2;   // muge
  const paws = mode === 'wash' && Bd.head ? P.legs.map((J, i) => (J.front ? [Bd.head[0] + (1.6 + Math.sin(t * 13) * 0.9) * k, Bd.head[1] + (0.6 + (i % 2 ? 0.5 : 0) + Math.cos(t * 13) * 1.5) * k] : null)) : null;   // las manos por la cara
  const fitP = o.fit && P.pose.stand ? { head: [P.pose.stand.head[0], (Math.sin(t * 5.7 + s.q * 9) * 1.8 - 1) * k], sag: Math.sin(t * 6.5 + s.q * 5) * 1.7 * k } : null;   // el lomo se le arquea y tira la cabeza para atrás
  if (fitP) { look[0] = look[1] = 0; look[2] = -0.5; gape = Math.sin(t * 8 + s.q * 6) > -0.2 ? 0.9 : 0.3; }
  hurting(o.brain?.mad?.z ? hurtOf(s.q, sp) : null);                      // sus daños de zombie (zombie-hurt.js)
  stepBody(Bd, P, { fit: fitP ? t : 0, mode, step: L?.back ? -s.step : s.step, v: s.v * 32 / k, run: !!o.run || mode === 'run' || mode === 'flee', slope: o.slope ?? 0, look: look.map((v, i) => (L?.sized ? 0 : i === 2 ? v : v * k)), gape, tear, wet: mode === 'swim' || hits || rises,
    limp: V?.limp ?? null, old: V?.old ?? 0, shiver, scratch, pant: !!V?.pant, roll, rub: act === 'rub' || act === 'scrape', reach: hurt?.down ? null : paws ?? L?.reach, pose: fitP ?? BP?.pose ?? (hurt ? joltPose(P.pose[mode] ?? P.pose.stand, L?.pose ?? wetPose, hurt) : L?.pose ?? wetPose), z: act === 'rub' ? (1 + Math.sin(t * 5)) * 0.9 : 0 }, s.dt);
  if (sp === 'elephant') {                                               // la trompa va de a poco adonde tiene que ir
    const T = trunkAt(act, mode, t, s, false, L), f = Math.min(1, s.dt * (L?.trunk ? 14 : mode === 'run' || act === 'snarl' ? 9 : 4.5));
    Bd.tk = Bd.tk ? Bd.tk.map((v, i) => v + (T[i] - v) * f) : T;
  }
  Bd.shut = !!BP?.shut || !!hurt?.shut || mode === 'sleep' || mode === 'doze' || mode === 'inlap' && !!o.brain?.job?.zz || blink(s, t, 2, 6) || (ill?.k === 'mixo' && sick > 0.4 && Math.sin(t * 0.7 + s.q * 6) > -0.3) || ((ill?.k === 'peste' || ill?.k === 'mutageno') && sick > 0.2 && !o.mover?.path.length && Math.sin(t * 0.7 + s.q * 6) > 0.6 - sick);   // los ojos hinchados, casi cerrados; con la peste se le caen
  Bd.earF = !(sick > 0.4) && now(s, 'ear', t, 2, 7, 0.25) >= 0;
  Bd.food = (sp === 'mouse' || sp === 'rabbit') && o.brain?.carry?.n > 0 && mode !== 'sleep' ? o.brain.carry.k : sp === 'bear' && o.brain?.litter > 0 ? 'litter' : act === 'lap' ? 'tongue' : null;   // lo que lleva a la despensa
  const W = Math.ceil((D0.W + (FIGHT_MODE[act] || zu != null || s.way || hurt || s.hurtU > t ? 16 : 0) + (fare ? 34 : 0)) * Math.max(k, 0.5)), H = Math.ceil((D0.H + (STANDS_UP.has(mode) || mode === 'rear' || mode === 'rub' || mode === 'clinch' || mode === 'cling' || TALL.has(mode) || (L?.pose?.f ?? 0) > 1.2 || (s.tallU ?? 0) > t ? 12 : 0)) * Math.max(k, 0.5));   // parado en dos patas no entra en el cuadro de siempre
  if (STANDS_UP.has(mode) || mode === 'rear' || mode === 'rub' || mode === 'clinch' || mode === 'cling' || TALL.has(mode) || (L?.pose?.f ?? 0) > 1.2) s.tallU = t + 0.8;
  if (hurt) { s.hurtU = t + 0.5; if (hurt.r > 0.4) s.tallU = Math.max(s.tallU ?? 0, t + 0.8); }
  const gored = zed && fed(o.brain.mad), chunk = gored && zu != null ? Math.ceil(bitePhase(zu).chunk * 2) : 0;   // la sangre en el hocico y lo que arrancó
  const mange = ill?.k === 'sarna' ? Math.round(sick * 6) : 0, grey = Math.round((V?.old ?? 0) * 4), dull = Math.round(sick * 3), mud = V?.mud ? 1 : 0;
  const puff = sp === 'chicken' && !zed ? Math.max(0, Math.ceil(clamp((-(o.brain?.cal ?? 0) - 0.1) / 0.45, 0, 1) * 3 - 0.2)) : 0;   // la gallina con frío se esponja, como las otras aves (avian.js)
  const key = bodyKey(Bd) + (Bd.tk ? Bd.tk.map(v => Math.round(v * (P.k ** 2) / 2)) + '|' : '') + (Bd.shut ? 1 : 0) + (Bd.earF ? 1 : 0) + (o.color ?? '') + (o.sex ?? '') + (Bd.food ?? '') + (Bd.collar ?? '') + mange + (Bd.tilt ? 't' : '') + (Bd.bris ? 'b' : '') + (Bd.glow ? 'l' + Bd.glow : '') + (Bd.held ? `h${Bd.held.rock ? 'r' : Bd.held.fish ? 'f' : ''}${Bd.held.stick != null ? Math.round(Bd.held.stick * 8) : ''}` : '') + (gored ? `g${chunk}` : '') + (L?.turn ? 'v' : '') + (puff ? 'p' + puff : '') + (fare ? fareKey(fare, Bd) : '');
  const look2 = `${o.color}|${grey}|${dull}|${mud}`;
  if (!s.Pc || s.Pc.src !== P || s.colOf !== look2 || s.Pc.sex !== o.sex) {
    s.colOf = look2;
    let col = hue(D0, sp, o.color, baby);
    if (grey) col = { ...col, muzzle: mix(col.muzzle, '#d8d4cc', 0.15 * grey), rim: mix(col.rim, '#5a5650', 0.05 * grey) };   // el viejo, con el hocico canoso
    if (dull) col = { ...col, base: mix(col.base, '#8a8680', 0.07 * dull), back: mix(col.back, '#7a7670', 0.07 * dull) };   // el enfermo, con el pelo opaco
    if (mud) col = { ...col, base: mix(col.base, '#6a4e34', 0.55), back: mix(col.back, '#5a4028', 0.6), belly: col.belly && mix(col.belly, '#6a4e34', 0.5) };   // embarrado
    const spots = D0.spotsOf?.(s.q, o.sex, o.young, o.color) ?? snowSpots(o.color, s.q);
    s.Pc = { ...P, col, sex: o.sex, spots: spots ? spots.map(([u, v, r, c]) => [u * k, v, r * k * k, c]) : null, src: P };
  }
  const Pc = s.Pc;
  const over = D0.over || D0.under || mange || fare ? { under: () => D0.under?.(Bd, Pc), over: () => { D0.over?.(Bd, Pc); if (mange) bald(Bd, Pc, mange, s.q); if (fare) paintFare(Bd, Pc, fare, anatomyOf(P).tip); } } : null;
  hugs(hurt?.down || L?.turn ? null : embraced(L, act, o.foe), teeth(Bd, Pc, L));
  const img = bake(s, key, W, H, () => { paintBody(Bd, puff ? { ...Pc, r: Pc.r.map(v => v + puff * 0.4 * k), neckR: Pc.neckR + puff * 0.35 * k } : Pc, W / 2, H, over); if (gored && sp !== 'elephant') { origin(W / 2, H); gore(R, Bd.head[0], Bd.head[1], Bd.ha, anatomyOf(P).tip * 0.8, k, chunk, zu ?? 99); origin(0, 0); } if (L?.turn) mirror(); }, Pc.col.rim);
  hangs(img, Bd, Pc, L, W / 2, H); hurting(null); return posed(s, img);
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
// Sin patas y vista desde arriba: la postura y el dibujo están en snake-body.js.
function snakeBody(e, o) {
  const t = o.t / 1000, sp = o.species ?? 'snake';
  let h = HOLD.get(e);
  if (!h) HOLD.set(e, h = { id: e });
  h.seen = t;
  { const was = recall(h); if (was && holdPose(was, t, o.fps ?? 30, `${!!o.pick}|${o.face}|${o.act}`)) return was.held; }
  const s = motion(h, o.x, o.y, 0, t);
  s.pick = !!o.pick; s.fps = o.fps ?? 30;
  const zed = o.brain?.mad?.z && !o.brain.asleep, going = o.mover?.path.length > 0, zu = zed ? biteOf(o.brain, tickNow() + (o.alpha ?? 0), going) : null;
  if (zed) hurting(hurtOf(s.q ?? 0.37, sp));
  const img = snakeCanvas(s, o.fit ? 'writhe' : o.act ?? (zu != null ? 'bite' : zed ? (going ? 'walk' : 'stare') : activity(sp, o.brain, o.mover)), { ...o, species: sp, zu });
  if (zed) hurting(null); return posed(s, img);
}

// El mismo cuerpo, para cuando se muere (dead.js): sus medidas y sus colores.
export function deadDef(sp, o) {
  const D0 = B[sp], k = o.shrink ?? 1;
  if (!D0) return null;
  const baby = isBaby(sp, o.young, k), P = sized(D0, k, sp, baby);
  const col = hue(D0, sp, o.color, baby);
  const spots = D0.spotsOf?.(o.seed, o.sex, o.young, o.color) ?? snowSpots(o.color, o.seed ?? 0.37);
  return { ...P, col, sex: o.sex, over: D0.over, under: D0.under, spots: spots ? spots.map(([u, v, r, c]) => [u * k, v, r * k * k, c]) : null };
}

// Nadando: cuántas filas del cuerpo quedan bajo el agua (asoman el lomo, el cuello y la cabeza).
// hipOf: el alto de la cadera. Si el agua le llega ahí, ya no hace pie (wade.js).
// La boca de uno parado, de lejos: [adelante, arriba] en puntos del cuerpo.
export const mouthAt = (sp, k = 1) => { const P = B[sp], S = P.pose.stand.head, h = P.head.snout; return [(P.shX + P.neck[0] + S[0]) * k + h[0] + h[2], (P.shH - P.neck[1] - S[1]) * k - 1]; };
export const swimCut = (sp, k = 1) => (isSnake(sp) ? 1 : Math.max(1, Math.round((B[sp].hipH ?? 8) * 0.92 * k - 0.5)));
export const hipOf = (sp, k = 1) => (isSnake(sp) ? 0 : (B[sp].hipH ?? 8) * k);

// Echado, sentado o dormido (null si no): con qué postura se lo ve ahora en el mapa, para que la ficha muestre la misma.
const STILL_MODES = new Set(['lie', 'sleep', 'doze', 'sit', 'gsit', 'flat']);
export function restPose(sp, brain, mover, sex, young) {
  if (isSnake(sp)) return brain?.asleep ? 'lie' : null; if (mover?.path.length) return null; const m = MODE[activity(sp, brain, mover, sex)];
  return !STILL_MODES.has(m) ? null : sp === 'elephant' && m === 'sleep' && !young ? 'doze' : m;
}
// Un cuadro quieto del mismo cuerpo: para verlo de lejos (a la mitad), para los íconos del menú y para el retrato de la ficha.
// o: { color, sex, young, shrink, pose: 'stand' | 'stepA' | 'stepB' | 'swim' o una de STILL_MODES, q (sus manchas), pick }. Guardado: se pinta una vez.
const TALL = new Set(['beat', 'swing', 'slam', 'guard', 'reel']);          // el gorila parado (gorilla-acts.js)
const STILLS = new Map(), SPOTTED = new Set(['cow', 'deer', 'boar', 'cerdoli', 'dog', 'cat', 'lion']);
export function beastFrame(sp, o = {}) {
  const k = o.shrink ?? 1, pose = o.pose ?? 'stand', q = SPOTTED.has(sp) ? Math.floor((o.q ?? 0.37) * 64) / 64 : 0, key = [sp, o.color, o.sex, o.young ? 1 : 0, k, pose, q, o.pick ? 1 : 0, o.zoom ?? 1, o.zed ? 'z' + Math.floor((o.q ?? 0.37) * 997) : ''].join('|');
  let c = STILLS.get(key);
  if (c) return c;
  if (STILLS.size > 700) STILLS.clear();
  if (o.zed) hurting(hurtOf(o.q ?? 0.37, sp));                             // de lejos y en la ficha, los mismos daños que de cerca
  try { if (isSnake(sp)) {
    c = snakeBody({}, { species: sp, color: o.color, shrink: k, x: 0, y: 0, t: 0, pick: o.pick, act: pose === 'lie' ? 'sleep' : pose === 'pose' ? 'pose' : 'stand' });
  } else {
    const D = deadDef(sp, { color: o.color, sex: o.sex, young: o.young, shrink: k, seed: q }), D0 = B[sp], P = { ...D, src: D }, Bd = newBody(P), step = pose === 'stepA' ? 0.1 : pose === 'stepB' ? 0.6 : 0, mode = pose === 'swim' || STILL_MODES.has(pose) ? pose : step ? 'walk' : 'stand';
    Bd.ph = Bd.br = 0; Bd.shut = pose === 'sleep' || pose === 'doze';
    for (let i = 0; i < 90; i++) { stepBody(Bd, P, { mode, step: step ? 0.4 : 0, v: step ? 12 : 0, look: [0, 0, 0] }, 1 / 30); if (step && i > 30 && Math.abs(((Bd.ph - step) % 1 + 1) % 1) < 0.08) break; }
    const W = Math.ceil(D0.W * Math.max(k, 0.5) / 2) * 2, H = Math.ceil(D0.H * Math.max(k, 0.5));
    c = bake({ pick: o.pick, t: 0, zoom: o.zoom }, key, W, H, () => paintBody(Bd, P, W / 2, H, P.over || D0.under ? { under: () => D0.under?.(Bd, P), over: () => P.over?.(Bd, P) } : null));
  } } finally { hurting(null); }
  STILLS.set(key, c);
  return c;
}
