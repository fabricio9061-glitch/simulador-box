// El cuerpo de Pie Grande (ai/bigfoot.js): una persona y media de alto, siempre en dos patas. Anda con las rodillas flojas y los brazos largos que
// van y vienen; no tiene cuello, la cabeza sale adelantada de los hombros y termina en punta; todo pelo menos la cara, las palmas y la planta del pie.
// Es un cuerpo físico como los demás (body.js): acá van sus medidas, sus posturas, cómo se pintan sus brazos y sus piernas, y adónde van las manos según
// lo que hace. Medidas en puntos del dibujo; una persona mide 21.
import { R, px } from './rig-kit.js?v=663';
import { flesh, limb, voval } from './flesh.js?v=663';
import { mix, shade, rot } from './body.js?v=663';

const FUR = { n: 0.36, e: 0.8, s: 2.6 }, SHAG = { n: 0.42, e: 1.1, s: 2.4 }, TAIL = [2.2, 2.2], PI = Math.PI;
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// ---- los brazos y las piernas ----
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, b = near ? 0 : -0.55, c = near ? C.limb : C.far, c2 = near ? C.limb2 : C.far, a = Math.atan2(fy - ey, fx - ex), k = P.k ?? 1;
  flesh([[hx, hy, 3.5 * k], [lerp(hx, kx, 0.5), lerp(hy, ky, 0.5), 2.9 * k], [kx, ky, 2.4 * k]], { base: c, back: c, belly: shade(c, 0.9) }, { bias: b, fur: SHAG, u: 5, seam: near });
  flesh([[kx, ky, 2.4 * k], [lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 2.6 * k], [ex, ey, 1.7 * k]], { base: c2, back: c2, belly: shade(c2, 0.9) }, { bias: b, fur: SHAG, u: 14, seam: near });
  const skin = near ? C.paw : C.farPaw, X = ex + Math.cos(a) * 1.5 * k, Y = ey + Math.sin(a) * 1.5 * k;
  voval(X, Y, 1.75 * k, 1.7 * k, skin);                                    // la palma, y los dedos que siguen al brazo
  for (const [v, l] of [[-0.8, 2.6], [0.4, 2.9]]) limb(X - Math.sin(a) * v * k, Y + Math.cos(a) * v * k, X + Math.cos(a) * l * k - Math.sin(a) * v * k, Y + Math.sin(a) * l * k + Math.cos(a) * v * k, 1.2 * k, 1, skin, near ? 0 : -1);
}
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, b = near ? 0 : -0.55, c = near ? C.base : C.far, c2 = near ? C.limb2 : C.far, k = P.k ?? 1, up = L.air || L.lift > 0.2, skin = near ? C.paw : C.farPaw;
  // El pie, larguísimo y chato: al levantarlo sale primero el talón y se le ve la planta clara.
  const tilt = up ? Math.min(0.75, L.lift * 0.32) : 0, X = fx - 0.6 * k, Y = fy - 1.1 * k, ca = Math.cos(tilt), sa = Math.sin(tilt);
  const heel = [X - 2.4 * k * ca, Y - 2.4 * k * sa], toe = [X + 4.6 * k * ca, Y + 4.6 * k * sa * 0.4];
  flesh([[...heel, 1.35 * k], [X + 1 * k, Y - 0.25 * k, 1.5 * k], [...toe, 1 * k]], { base: skin }, { bias: b, plain: true });
  if (near) { if (up) limb(heel[0] - 0.4, heel[1] + 0.9 * k, toe[0] - 1, toe[1] + 0.8, 1, 1, C.sole); for (const i of [0, 1.5]) px(Math.round(toe[0] - 0.6 - i), Math.round(toe[1] - 0.9), C.nail); }
  flesh([[hx, hy, 4.1 * k], [lerp(hx, kx, 0.55), lerp(hy, ky, 0.55), 3.7 * k], [kx, ky, 2.9 * k]], { base: c, back: c, belly: shade(c, 0.92) }, { bias: b, fur: FUR, u: 9 });
  flesh([[kx, ky, 2.9 * k], [lerp(kx, ex, 0.45), lerp(ky, ey, 0.45), 3 * k], [fx - 1.6 * k, fy - 2.6 * k - L.lift * 0.1, 2 * k]], { base: c2, back: c2, belly: shade(c2, 0.9) }, { bias: b, fur: SHAG, u: 20, seam: near });   // el pelo de la pantorrilla le cae sobre el pie
}

// ---- la cabeza ----
function head(B, P, x, y, a) {
  const c = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 0.7) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; };
  const fur = { base: c.base, back: c.crown, belly: c.base, backAt: -0.2 };
  flesh([[...at(-1.9, -3.4), 1.3 * k], [...at(-0.9, -0.9), 3.4 * k], [...at(-0.9, 1.4), 3.5 * k]], fur, { fur: { n: 0.34, e: 0.7, s: 2 }, seam: true, u: 3 });   // el cráneo, en punta para atrás
  { const [u, v] = at(0.5, 2.5 + g * 1.3); voval(u, v, 2.5 * k, 1.8 * k, { base: c.beard, back: c.beard, belly: c.base }); }    // la mandíbula con su barba
  { const [u, v] = at(1.5, 0.35); voval(u, v, 1.95 * k, 2.5 * k, { base: c.muzzle, back: c.muzzle, belly: c.jaw }); }            // la cara pelada
  if (g > 0.12) { const [u, v] = at(1.9, 2 + g * 0.5); voval(u, v, 1.25 * k, (0.45 + g * 1.05) * k, '#4a1c20'); if (g > 0.4) { const [p, q] = at(2.1, 1.35); R(Math.round(p - 1), Math.round(q), 2, 1, '#e8dcc0'); } }
  else { const [u, v] = at(2.1, 2); R(Math.round(u - 1.2), Math.round(v), 3, 1, c.lip); }
  { const [u, v] = at(3.1, 0.7); voval(u, v, 1.15 * k, 0.85 * k, c.nose); px(Math.round(u), Math.round(v + 0.2), c.lip); }     // la nariz ancha y chata
  { const [u, v] = at(1.5, -1.5), [p, q] = at(3.2, -1.15); limb(u - 0.8, v, p, q, 1.6 * k, 1.2 * k, c.brow); }               // el arco de las cejas, salido
  { const [u, v] = at(2.2, -0.35), X = Math.round(u - 0.5), Y = Math.round(v - 0.5); if (B.shut) R(X - 1, Y, 2, 1, c.lip); else { px(X, Y, '#140e0c'); px(X - 1, Y, c.iris); } }
}
head.snout = [1.4, 1, 1.8, 3.4, 3];

// ---- las posturas: siempre en dos patas ----
const up = (o = {}) => ({ h: 1, f: 1, legs: 'rear', hand: [0.6, 14.4], head: [1.6, -2.4], snout: 0.05, tail: TAIL, ...o });
const POSE = {
  stand: up(),
  walk: up({ h: 0.965, f: 0.95, dx: [-0.4, 1.4], head: [2.2, -1.8], snout: 0.12 }),
  run: up({ h: 0.9, f: 0.86, dx: [-1, 4], head: [2.8, -1.4], snout: 0.05, fast: true }),
  flee: up({ h: 0.9, f: 0.84, dx: [-1, 4.4], head: [2.8, -1.6], snout: 0, fast: true }),
  stalk: up({ h: 0.8, f: 0.72, dx: [-1.6, 4], head: [2.6, -1], snout: 0.1 }),               // agachado, entre los árboles
  alert: up({ h: 1.01, f: 1.02, head: [1.8, -2.8], snout: -0.05 }),
  sniff: up({ h: 0.98, f: 1, head: [1.8, -2.9], snout: -0.45 }),
  peek: up({ h: 0.86, f: 0.84, dx: [-0.5, 3.4], head: [3, -1.8], snout: 0, hand: [4.6, 4] }),   // asomado, con una mano en el tronco
  hide: up({ h: 0.5, f: 0.52, dx: [-1.5, 2.6], fx: [1.6, 0], head: [2, -1], snout: 0.15, hand: [3, 7] }),
  squat: up({ h: 0.46, f: 0.56, dx: [-2.6, 1.2], fx: [2.8, 0], head: [2, -1.6], snout: 0.3, hand: [4.6, 7] }),
  reachup: up({ h: 1.02, f: 1.03, head: [1.4, -3], snout: -0.5, hand: [5, -7] }),
  tear: up({ h: 0.62, f: 0.62, dx: [-3, 4.2], fx: [1, 0], head: [2.4, -0.6], snout: 0.6, hand: [3.4, 9] }),
  drink: up({ h: 0.48, f: 0.42, dx: [-4, 5.4], fx: [0.6, 0], head: [2.6, 0.6], snout: 0.9, hand: [3.6, 8] }),
  sit: up({ h: 0.3, f: 0.6, dx: [-2.6, -1.4], fx: [7, 0], head: [1.8, -1.8], snout: 0.18, hand: [4, 9] }),
  lie: up({ h: 0.3, f: 0.58, dx: [-3, -2.2], fx: [7.5, 0], head: [1.6, -1.6], snout: 0.25, hand: [3.4, 9] }),
  sleep: { h: 0.32, f: 0.22, legs: 'rear', dx: [-6, 6.4], fx: [-1.4, 0], head: [2.4, 1.4], snout: 0.28, hand: [5.4, 3.6], tail: TAIL, sag: -0.8 },   // de costado, con la cabeza sobre el brazo
  knock: up({ h: 0.98, f: 0.99, dx: [-0.6, 0.6], head: [2, -2], hand: [5, 2], fast: true }),
  throw: up({ h: 0.97, f: 0.98, dx: [-0.6, 0.2], head: [2, -2.4], hand: [4, 4], fast: true }),
  howl: up({ h: 1.02, f: 1.03, dx: [0.2, -1.4], head: [0.6, -3.2], snout: -0.8, hand: [2.4, 12], fast: true }),
  loom: up({ h: 1.03, f: 1.05, dx: [0, 0.6], head: [1.8, -2.8], snout: 0, hand: [3.4, 8], fast: true }),   // se agranda para que se vayan
  smash: up({ h: 1, f: 1, head: [2.2, -2], hand: [5, 2], fast: true }),
  guard: up({ h: 0.95, f: 0.94, dx: [-0.4, 2], head: [2.4, -1.8], hand: [6, 5], fast: true }),
  reel: up({ h: 0.96, f: 0.98, dx: [-0.4, -2.6], head: [0.2, -2.4], snout: -0.35, hand: [5, 2], fast: true }),
  swim: { h: 0.5, f: 0.6, dx: [-3, 3], legs: 'paddle', head: [2, -2.4], snout: -0.05, tail: TAIL },
};
// Los modos comunes de los demás animales (rig.js), con la postura que le toca a él.
Object.assign(POSE, { graze: POSE.squat, root: POSE.squat, browse: POSE.reachup, reach: POSE.reachup, eat: POSE.tear, dig: POSE.tear, bite: POSE.smash, butt: POSE.smash, rear: POSE.reachup, lick: POSE.stand, listen: POSE.alert, held: { ...POSE.stand, legs: 'hang' }, sink: POSE.guard, cower: POSE.hide, low: POSE.hide, tall: POSE.alert, rub: POSE.stand, crow: POSE.howl, proud: POSE.alert });

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista.
export const bigfootDef = ({ legs, pal }) => ({
  W: 52, H: 46, hipX: -0.6, shX: 0.4, hipH: 13.4, shH: 25, r: [4.7, 4.7, 5.5, 5.3], bk: [0, 0.02, 0.04, 0.02], neck: [1.2, -2.8], neckR: 4.3, headR: 4, fur: FUR,
  legs: legs(-0.6, 0.4, { a: 5.6, c: 2.2, w: 5, w2: 4, paw: 7, m: 8, dy: 1 }, { a: 7.2, b: 6.8, c: 2.4, w: 4, w2: 3, paw: 3, m: 6, dy: 0.8 }).map(L => ({ ...L, dx: L.near ? (L.front ? -0.8 : -0.4) : (L.front ? 1.6 : 0.8), draw: L.front ? arm : leg })),
  gaits: { walk: { duty: 0.62, offs: [0, 0.5, 0.5, 0], stride: 8.4, lift: 2.2, bob: 0.8 }, run: { duty: 0.42, offs: [0, 0.5, 0.5, 0], stride: 12, lift: 4, bob: 1.6 } },
  tail: { root: [-1.5, 0], n: 1, len: 0.4, w: [1, 1], rest: TAIL, k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: POSE, head, neckCol: { bellyAt: 0.8 },
  pal: c => pal(c, { back: shade(c, 0.84), belly: mix(c, '#b08a62', 0.16), bellyAt: 0.45, limb: mix(c, '#b47a4a', 0.26), limb2: mix(c, '#b47a4a', 0.34), far: shade(c, 0.6), paw: '#5a453d', farPaw: '#3e302e', sole: '#b8937a', nail: '#c8b49a', muzzle: '#957868', jaw: '#7e6356', nose: '#5e463e', lip: '#33231f', brow: shade(c, 0.6), beard: shade(c, 0.86), crown: mix(c, '#a06a40', 0.25), iris: '#d8a24a', rim: shade(c, 0.34) }),
});

// Lo que lleva en la mano, encima de todo: el palo, la piedra, el bocado.
export function bigfootOver(B, P) {
  const L = B.legs[3], x = L.fx, y = L.fy, k = P.k ?? 1; if (!B.held) return;
  const { stick, rock, hold, fish } = B.held;
  if (stick != null) { const c = Math.cos(stick), s = Math.sin(stick); limb(x - c * 2, y - s * 2, x + c * 10 * k, y + s * 10 * k, 2, 2.4, '#7a5638'); }
  else if (rock) voval(x + 0.6, y - 1.6, 2.4 * k, 2 * k, { base: '#8d8a86', back: '#b0aca6', belly: '#5f5d60' });
  else if (fish) { flesh([[x - 2.6, y + 0.4, 0.7], [x, y - 0.6, 1.7], [x + 3, y - 1, 0.9]], { base: '#8a9aa0', back: '#5f7078', belly: '#d8dcd4' }); limb(x - 2.6, y + 0.4, x - 4.6, y + 1.6, 1, 2.2, '#5f7078'); }
  else if (hold) { R(Math.round(x - 1), Math.round(y - 2), 3, 2, '#6fa848'); px(Math.round(x + 2), Math.round(y - 3), '#a4d468'); px(Math.round(x - 2), Math.round(y - 1), '#4f8a3c'); }
}
