// El cuerpo de Pie Grande (ai/bigfoot.js): una persona y media de alto, siempre en dos patas. Anda con las rodillas flojas y los brazos largos que
// van y vienen; no tiene cuello, la cabeza sale adelantada de los hombros y termina en punta; todo pelo menos la cara, las palmas y la planta del pie.
// Es un cuerpo físico como los demás (body.js): acá van sus medidas, sus posturas, cómo se pintan sus brazos y sus piernas, y adónde van las manos según
// lo que hace. Medidas en puntos del dibujo; una persona mide 21.
import { R, px } from './rig-kit.js?v=652';
import { flesh, limb, voval } from './flesh.js?v=652';
import { mix, shade, rot } from './body.js?v=652';
import { tickNow } from '../ai/mind.js';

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

// ---- qué hace con las manos ----
export const BIGFOOT_MODE = { bpeek: 'peek', bhide: 'hide', bsquat: 'squat', bmunch: 'sit', bsit: 'sit', bpick: 'reachup', bknock: 'knock', bthrow: 'throw', bhowl: 'howl', bloom: 'loom', bsmash: 'smash', bguard: 'guard', breel: 'reel', bsniff: 'sniff', bfish: 'tear', bcreep: 'stalk' };
const HIT = 7, WIND = 9;
const blow = j => { const T = tickNow(), u = T - (j?.hitAt ?? -99), v = T - (j?.next ?? 1e12); return u >= 0 && u < HIT ? u : v > -WIND && v < 3 ? Math.min(0, v) : null; };
// Cómo se lo ve haciendo cada cosa (rig.js).
export function bigfootAct(j, moving, brain) {
  const T = tickNow();
  if (!moving && brain?.reel != null && T >= brain.reel && T - brain.reel < 6 && blow(j) == null) return 'breel';
  if (!moving && brain?.fight?.role === 'def' && T >= brain.fight.at && T - brain.fight.at < 6) return 'bsmash';
  switch (j?.type) {
    case 'BfHide': return moving ? (j.creep ? 'bcreep' : null) : j.low ? 'bhide' : 'bpeek';
    case 'BfWatch': return moving ? 'bcreep' : 'bpeek';
    case 'BfKnock': return moving ? null : 'bknock';
    case 'BfThrow': return moving ? null : j.stoop ? 'bsquat' : 'bthrow';
    case 'BfHowl': return moving ? null : j.up ? 'bhowl' : 'bsniff';
    case 'BfForage': return moving ? null : j.sat ? 'bmunch' : 'bpick';
    case 'BfFish': return moving ? null : j.sat ? 'bmunch' : 'bfish';
    case 'BfNet': return moving ? (j.took ? null : 'bcreep') : j.sat ? 'bmunch' : 'bfish';
    case 'BfRest': return moving ? null : 'bsit';
    case 'EatBerries': return moving ? null : j.high ? 'bpick' : 'bsquat';
    case 'Threaten': return moving ? null : (j.t ?? 0) % 120 < 60 ? 'bloom' : 'bhowl';
    case 'Charge': case 'Frenzy': case 'Protect': case 'Arena': case 'Zombie': return moving ? null : blow(j) != null ? 'bsmash' : 'bguard';
    case 'Retreat': return moving ? null : 'bguard';
    case 'Investigate': return moving ? null : 'bsniff';
  }
  return undefined;
}
const KNOCK = 16;                                                        // un golpe cada tantos ticks (ai/bigfoot.js usa el mismo ritmo)
export const KNOCK_EVERY = KNOCK;
// Las manos: [la pierna lejana, la cercana, la mano lejana, la cercana]. B.ph es el paso: los brazos van al revés que las piernas.
export function bigfootMotion(act, j, k, t, q, going, run, foe, alpha) {
  const from = (B, dx, dy, a) => { const [x, y] = B.spine[3]; return a == null ? [x + dx * k, Math.min(-1, y + dy * k)] : [x + dx * k, Math.min(-1, y + dy * k), a]; };
  const breathe = Math.sin(t * 1.7 + q * 6) * 0.35, hang = B => [null, null, from(B, 1.6, 14.6 + breathe), from(B, -0.2, 14.8 + breathe)];
  if (going) {                                                            // andando: los brazos se hamacan, largos y sueltos
    return { reach: B => { const s = Math.sin(B.ph * PI * 2), w = act === 'bcreep' ? 2.2 : run ? 8.4 : 6.2, lift = v => (run ? 9.6 : 14.2) - Math.abs(v) * (run ? 1.4 : 1.7); return [null, null, from(B, 1.4 + s * w, lift(s)), from(B, 0.2 - s * w, lift(s))]; } };
  }
  const T = tickNow() + (alpha ?? 0);
  if (act === 'bknock') {                                                 // dos golpes secos con un palo, los dos brazos, y se queda escuchando
    const u = ((T - (j?.at0 ?? 0)) / KNOCK) % 1, on = !j?.listen, back = on ? (u < 0.62 ? soft(u / 0.62) : 1 - soft((u - 0.62) / 0.2)) : 0.15, h = [lerp(9.5, -7, back), lerp(4.6, 0.6, back)];
    return { gape: 0, stick: lerp(0.15, -2.2, back), pose: { dx: [-0.6, lerp(1.4, -2, back)] }, strike: 3, reach: B => [null, null, from(B, h[0] + 1.4, h[1] + 0.6), from(B, h[0], h[1])] };
  }
  if (act === 'bthrow') {                                                 // lleva la piedra atrás de la cabeza y la larga
    const u = T - (j?.letGo ?? 1e9), b = u < 0 ? soft((u + 14) / 9) : 1 - soft(u / 2.5), h = u < 0 ? [lerp(3, -9, b), lerp(4, -4.5, b)] : u < 7 ? [lerp(11, -9, b), lerp(-0.5, -4.5, b)] : [lerp(11, 1, (u - 7) / 6), lerp(-0.5, 14, (u - 7) / 6)];
    return { rock: u < 0, strike: 3, gape: u > -3 && u < 5 ? 0.4 : 0, pose: { dx: [-0.6, u < 0 ? lerp(0, -2.6, b) : 2.4] }, reach: B => [null, null, from(B, u < 0 ? 6 : 1, u < 0 ? 3 : 12), from(B, h[0], h[1], u < 0 ? -1.8 : 0.1)] };
  }
  if (act === 'bhowl') { const u = Math.sin(t * 7) * 0.12; return { gape: 0.85 + u, reach: B => [null, null, from(B, 4.4, 11.6), from(B, -3, 12.4)] }; }
  if (act === 'bloom') { const u = Math.sin(t * 4); return { gape: 0.5 + 0.3 * Math.max(0, Math.sin(t * 8)), reach: B => [null, null, from(B, 7.6, 6.5 + u), from(B, -6.4, 7.5 - u)] }; }
  if (act === 'bpick') { const u = ((t * 0.45 + q) % 1 + 1) % 1, m = soft(u < 0.4 ? 0 : u < 0.6 ? (u - 0.4) / 0.2 : u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2); return { hold: m > 0.1, gape: m > 0.9 ? 0.35 : 0, reach: B => [null, null, from(B, 6.4, -8.5 + Math.sin(t * 5) * 0.6), [lerp(B.spine[3][0] + 5.6 * k, B.head[0] + 3.4 * k, m), lerp(B.spine[3][1] - 7.4 * k, B.head[1] + 2.6 * k, m)]] }; }
  if (act === 'bmunch') { const u = ((t * 0.4 + q) % 1 + 1) % 1, m = soft(u < 0.3 ? u / 0.3 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3); return { hold: j?.food !== 'fish', fish: j?.food === 'fish', gape: m > 0.9 ? 0.2 + 0.25 * Math.sin(t * 9) : 0, reach: B => [null, null, from(B, 5.6, 8.6), [lerp(B.spine[3][0] + 6.4 * k, B.head[0] + 3.4 * k, m), lerp(B.spine[3][1] + 7.6 * k, B.head[1] + 2.8 * k, m)]] }; }
  if (act === 'bfish') { const u = Math.sin(t * 3.2 + q * 6), dip = T - (j?.hitAt ?? -99); return { reach: B => [null, null, from(B, 6 + u, 12), dip >= 0 && dip < 6 ? from(B, 10 - dip * 0.5, 13 - dip * 1.6) : from(B, 7.6 - u * 0.8, 11 + u * 0.5)] }; }
  if (act === 'bpeek') return { strike: null, reach: B => [null, null, from(B, 7, 1.5), from(B, 0.6, 13.6 + breathe)] };
  if (act === 'bhide') return { reach: B => [null, null, from(B, 5.6, 9), from(B, 3.4, 9.6)] };
  if (act === 'bsquat') { const u = Math.sin(t * 5 + q * 6); return { reach: B => [null, null, from(B, 6.6, 10), from(B, 6 + u, 11 - Math.max(0, u) * 2)] }; }
  if (act === 'bsit') return { reach: B => [null, null, from(B, 7, 8.4), from(B, 5.6, 9)] };
  if (act === 'bsmash') {                                                 // un manotazo de arriba para abajo, a la altura del otro
    const u = (blow(j) ?? 3) + (alpha ?? 0), low = Math.min(12, Math.max(-2, 25 - (foe?.tall ?? 20) * 0.7)), b = u < 0 ? soft((u + WIND) / 5) * (u > -2 ? 1 - soft((u + 2) / 2) : 1) : 0, h = u < 0 ? [lerp(11, -8, b), lerp(low, -5, b)] : [lerp(11, 6, u / HIT), lerp(low, 12, u / HIT)];
    return { gape: 0.85, strike: 3, pose: { dx: [-0.4, lerp(3.6, -2, b)], f: lerp(low > 6 ? 0.86 : 0.97, 1.03, b) }, reach: B => [null, null, from(B, 7, 4), from(B, h[0], h[1], Math.atan2(h[1], h[0]))] };
  }
  if (act === 'bguard') { const w = Math.sin(t * 4.4 + q * 6); return { gape: w > 0 ? 0.5 : 0.2, reach: B => [null, null, from(B, 9 + w, 2.4), from(B, 7.6 - w, 5.6)] }; }
  if (act === 'breel') return { gape: 1, reach: B => [null, null, from(B, 7, 1), from(B, 6, 3)] };
  if (act === 'idle' || act === 'alert' || act === 'stare' || act === 'hes' || act === 'air' || act === 'bsniff' || act === 'lick' || act === 'sniff') return { reach: hang };
  return null;
}
// Lo que lleva en la mano, encima de todo: el palo, la piedra, el bocado.
export function bigfootOver(B, P) {
  const L = B.legs[3], x = L.fx, y = L.fy, k = P.k ?? 1; if (!B.held) return;
  const { stick, rock, hold, fish } = B.held;
  if (stick != null) { const c = Math.cos(stick), s = Math.sin(stick); limb(x - c * 2, y - s * 2, x + c * 10 * k, y + s * 10 * k, 2, 2.4, '#7a5638'); }
  else if (rock) voval(x + 0.6, y - 1.6, 2.4 * k, 2 * k, { base: '#8d8a86', back: '#b0aca6', belly: '#5f5d60' });
  else if (fish) { flesh([[x - 2.6, y + 0.4, 0.7], [x, y - 0.6, 1.7], [x + 3, y - 1, 0.9]], { base: '#8a9aa0', back: '#5f7078', belly: '#d8dcd4' }); limb(x - 2.6, y + 0.4, x - 4.6, y + 1.6, 1, 2.2, '#5f7078'); }
  else if (hold) { R(Math.round(x - 1), Math.round(y - 2), 3, 2, '#6fa848'); px(Math.round(x + 2), Math.round(y - 3), '#a4d468'); px(Math.round(x - 2), Math.round(y - 1), '#4f8a3c'); }
}
