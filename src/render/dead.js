// Los animales muertos: cada especie con su propio cuerpo (las mismas medidas y colores que tenía viva), tirado de costado:
// las patas flojas hacia adelante, la cabeza en el suelo, el ojo cerrado. El cuerpo cuenta lo que le pasó:
// · al que mató un cazador se le ve la herida; el que murió de viejo, de hambre o de frío está entero, sin sangre;
// · a medida que lo comen se abre la panza, asoman las costillas y al final quedan los huesos;
// · con los días se apaga el color (se pudre).
// Y si el cazador lo guardó (ai/larder.js), el montón que le echó encima lo tapa por el medio: asoman la cabeza y las
// patas. Tierra, pasto y ramas (el oso), hojas del monte (el jaguar); lo que enterró el zorro no se ve: queda la tierra removida.
// El cuadro se pinta una sola vez y se guarda: un muerto no se mueve.
import { readPixels } from './read-pixels.js';
import { isSnake } from '../data/snake-kinds.js?v=937';
import * as KIT from './rig-kit.js?v=937';
import * as BODY from './body.js?v=937';
import * as BEASTS from './beasts.js?v=937';
import * as BIG from './bodies.js?v=937';
import * as PRI from './primate.js?v=937';
import { FISH_SP } from '../world/pond-life.js';
import { paintFish } from './fish.js?v=937';
import * as AVI from './avian.js?v=937';
import * as SHORE from './shore-bodies.js?v=937';
import { critterRig } from './critter-rig.js?v=937';
import { charred, flamesBehind, flamesFront, burnSmoke } from './burning.js?v=937';
import { snakeDead } from './snake-body.js?v=937';
import { flesh, limb, voval, tuft } from './flesh.js?v=937';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';

const { R, px, line, oval, bake, origin } = KIT, { mix, shade } = BODY;
let W = 72, H = 34, GX = 36, GY = 34;                                      // el lienzo y dónde se apoya el cuerpo
const room = (big, k = 1) => { [W, H, GX, GY] = big === 2 ? [260, 150, 130, 148] : big ? [150, 74, 75, 74] : k > 1.6 ? [92, 40, 46, 40].map(v => Math.ceil(v * k)) : [72, 34, 36, 34]; };   // ni el dragón ni los gigantes (world/mutagen.js) entran en el de los demás
const MEAT = '#a03a30', MEATD = '#6e221e', BONE = '#e6dcc2', BONED = '#b8ab8c';

const CACHE = new Map();
const lcg = seed => { let q = (Math.floor(seed * 7919) % 2147483646) + 1; return () => (q = (q * 16807) % 2147483647) / 2147483647; };

// Cuánto queda (0 entero .. 4 los huesos) y cuánto se pudrió (0..2).
export function stageOf(car) {
  const f = car.meat / Math.max(0.01, car.m0 ?? car.meat);
  return f > 0.93 ? 0 : f > 0.68 ? 1 : f > 0.38 ? 2 : f > 0.14 ? 3 : 4;
}
const BURNT = new Set(['lava', 'fuego', 'rayo', 'explosión', 'meteorito']), burntOf = car => BURNT.has(car.cause);
const giant = o => !!SPECIES[o.species ?? o.k]?.mutant;                   // los del Mutágeno (world/mutagen.js) tienen su propio cuerpo tirado, y quemado también
const rotOf = (car, tick) => { const d = (car.rotAt - tick) / TICKS_PER_DAY; return d < 0.6 ? 2 : d < 1.4 ? 1 : 0; };
const CALM = new Set(['sacrificio', 'explosión', 'meteorito', 'terremoto', 'ola', 'radiación', 'peste', 'mutágeno', 'zombie', 'vejez', 'edad', 'corazón', 'pulmones', 'branquias', 'panza', 'riñones', 'hambre', 'sed', 'frío', 'calor', 'enfermedad', 'ahogado', 'ahogada', 'fuego', 'hielo', 'sequía', 'sin agua', 'fuera del agua', 'agua dulce', 'huérfano', 'lava', 'parto', 'otra', 'rayo', 'caída', 'fiebre', 'infección', 'sarna', 'tristeza']);
export const bloody = car => car.cause !== 'sacrificio' && (!CALM.has(car.cause) || stageOf(car) > 0);

// El cuadro del muerto. o: { species o k, color, sex, young, shrink, seed, sp, sz, car, tick, pick }
// Devuelve { img, ax, ay }: el punto de apoyo en el lienzo (como critter-rig.js).
export function deadFrame(o) {
  const car = o.car, st = stageOf(car), rot = rotOf(car, o.tick ?? 0), hid = car.how === 'water' ? 0 : Math.round((car.hid ?? 0) * 6) / 6;
  const key = [o.species ?? o.k, o.color, o.sex, o.nest ? 2 : o.young ? 1 : 0, o.shrink ?? 1, o.sp ?? 0, Math.round((o.sz ?? 1) * 4), Math.floor(o.seed * 997), st, rot, hid, hid ? car.how : '', bloody(car) ? 1 : 0, o.pick ? 1 : 0, giant(o) && burntOf(car) ? 1 : 0].join('|');
  let f = CACHE.get(key);
  if (f) return f;
  if (CACHE.size > 260) CACHE.clear();
  room(o.k === 'kraken' || o.k === 'camazotz' ? 2 : o.k === 'dragon', SPECIES[o.species]?.mutant ? o.shrink : 1); const body = bodyFor(o, st, rot, bloody(car));
  const img = bake({ pick: o.pick, t: 0 }, key, W, H, () => {
    const under = car.how === 'buried' && hid > 0.6;                       // bajo tierra
    if (!under) body.paint();
    origin(GX, GY);
    if (hid > 0.05) heap(car.how ?? 'soil', hid, body.w, body.h, lcg(o.seed * 31 + 7));
    origin(0, 0);
  });
  CACHE.set(key, f = { img, ax: GX, ay: GY, w: body.w, h: body.h, k: body.k ?? 1 });
  return f;
}

// ---------------------------------------------------------------- el cuerpo tirado
const fade = (col, rot) => {                                              // sin vida: el color se apaga; podrido, se pone gris verdoso
  const k = [0.12, 0.3, 0.48][rot], out = {};
  for (const [n, c] of Object.entries(col)) out[n] = typeof c === 'string' && c[0] === '#' ? mix(c, '#6e6a54', k) : c;
  return out;
};
function bodyFor(o, st, rot, blood) {
  const id = o.species ?? o.k;
  if (isSnake(id)) return snake(id, o, st, rot, blood);
  if (id === 'pfish') return fish(o, st, rot);
  const D = BEASTS.deadDef?.(id, o) ?? critDef(id, o);
  if (D && giant(o)) return fallen(D, o, st, rot, blood);
  if (id === 'bigfoot' && D) return slumped(D, o, st, rot, blood);
  return D ? lying(D, o, st, rot, blood) : flipped(id, o, st, rot, blood);
}
function critDef(id, o) {
  const y = !!o.young;
  if (id === 'jaguar' && BIG.DEAD) return BIG.DEAD.jaguar(y, o.seed);
  if (id === 'caiman' && BIG.DEAD) return BIG.DEAD.caiman(y);
  if (id === 'anteater' && BIG.DEAD) return BIG.DEAD.anteater(y);
  if (id === 'monkey' && PRI.DEAD) return PRI.DEAD(y);
  if (id === 'duck' && AVI.DEAD) return AVI.DEAD(y, o.sex);
  if (id === 'frog' && SHORE.DEAD) return SHORE.DEAD();
  return null;
}
// Tumbado de costado, con el lomo hacia el que mira: la panza y las patas tiesas quedan del otro lado (arriba en el dibujo),
// la cabeza caída en el suelo y la cola floja. Así no se confunde con uno que duerme echado sobre las patas.
const LIE_OVER = new Set(['sheep', 'chicken', 'duck', 'anteater']);
function lying(P0, o, st, rot, blood) {
  const id = o.species ?? o.k;
  const c0 = fade(P0.col, rot), col = { ...c0, back: c0.belly, belly: c0.back, bellyAt: 0.4 }, P = { ...P0, col, pose: { ...P0.pose, flee: { h: 1, f: 1, head: [0, 0] } }, k: P0.k ?? 1 };
  if (P.spots) P.spots = P.spots.map(([u, v, r, c]) => [u, v, r, c && mix(c, '#6e6a54', 0.2)]);
  const r = P.r, rm = Math.max(...r), rnd = lcg(o.seed + 3), L0 = P.legs[P.legs.length - 1], len = L0.a + L0.b + L0.c;
  const drop = len * 0.5, y0 = -rm * 0.86;        // cuánto asoman las patas por debajo de la panza
  const hx = P.hipX, sx = P.shX, flat = 0.94;
  P.r = r.map(v => v * flat);
  const B = { mode: 'flee', breathe: 0, gape: st >= 3 ? 0.3 : 0.12, shut: true, flap: 0, earF: false, food: null, swish: 0, wet: false, tongue: false, ph: 0 };
  B.spine = [[hx, y0 + 0.3], [hx + (sx - hx) * 0.36, y0], [hx + (sx - hx) * 0.7, y0 + 0.2], [sx, y0 + 0.5]];
  const nl = Math.hypot(P.neck[0], P.neck[1]), reach = Math.max(1.8, nl * 0.85) + P.neckR * 0.35;
  B.nb = [sx + reach * 0.6, y0 + rm * 0.35];
  B.head = [sx + reach + P.headR * 0.75, Math.min(-P.headR * 0.8, y0 + rm * 0.35 + P.headR * 0.45)];
  B.ha = 0.32;
  const T = P.tail, tx = hx + T.root[0] * 0.9, ty = y0 + 0.4;               // la cola, caída
  B.tail = [{ x: tx, y: ty }];
  for (let i = 1; i <= T.n; i++) { const q = B.tail[i - 1], a = Math.PI - Math.min(0.9, 0.5 + i * 0.1) * (q.y < -1.6 ? 1 : 0); B.tail.push({ x: q.x + Math.cos(a) * T.len, y: Math.min(-0.8, q.y + Math.sin(a) * T.len) }); }
  B.legs = P.legs.map((J, i) => {                                         // tiesas: las de atrás un poco hacia atrás, las manos hacia adelante
    const fr = J.front, far = !J.near, top = [(fr ? sx - 0.5 : hx + 0.5) + J.dx, y0 - rm * 0.35];
    const span = len * (0.62 + rnd() * 0.08) * (far ? 0.86 : 1), a = -Math.PI / 2 + (fr ? 0.62 : -0.3) + (far ? 0.42 : 0) + (rnd() - 0.5) * 0.16;   // tiesas, apenas separadas
    return { top, fx: top[0] + Math.cos(a) * span, fy: top[1] + Math.sin(a) * span };
  });
  const legs = near => { P.legs.forEach((J, i) => { if (J.near !== near) return; const L = B.legs[i], [x, y] = L.top, mx = x + (L.fx - x) * 0.5 + (J.front ? 0.6 : -0.6), my = y + (L.fy - y) * 0.5;
    const w = J.w ?? 2, w2 = J.w2 ?? 1, up = near ? col.limb ?? col.near ?? col.base : col.far, low = near ? col.limb2 ?? col.near ?? col.base : col.far, sock = near ? col.sock ?? low : col.farSock ?? col.sock ?? low;
    limb(x, y, mx, my, (J.m ?? w * 1.6) * 0.85, w, up, near ? 0 : -1, near); limb(mx, my, mx + (L.fx - mx) * 0.6, my + (L.fy - my) * 0.6, w, w2, low, near ? 0 : -1); limb(mx + (L.fx - mx) * 0.6, my + (L.fy - my) * 0.6, L.fx, L.fy, w2, w2, sock, near ? 0 : -1);
    if (P0.giant) voval(L.fx, L.fy, w2 * 0.62, w2 * 0.5, near ? col.paw ?? low : col.farPaw ?? low);   // la mano o el pie de un gigante, redondo
    else R(Math.round(L.fx), Math.round(L.fy - 1), J.paw ?? 2, 1, near ? col.paw ?? low : col.farPaw ?? low); }); };
  P.legs = [];
  const own = B.legs; B.legs = [];
  const wide = sx - hx + rm * 2;
  return { w: wide, h: rm * 2.1, paint: () => {
    BODY.paintBody(B, P, GX, GY, { under: () => { B.legs = own; P.legs = P0.legs; legs(false); B.legs = []; P.legs = []; }, over: () => { if (LIE_OVER.has(id)) P0.over?.(B, P); B.legs = own; P.legs = P0.legs; legs(true); wounds(B, P, st, blood, y0, rm, hx, sx); } });
    origin(0, 0);
  } };
}
// Un gigante no queda patas para arriba: se desploma de panza, con la quijada en el suelo, un brazo por delante y las patas de atrás estiradas.
// Conserva lo que lo distingue (las placas, las esquirlas, la melena). Quemado se pinta con su propio negro, para que no quede hecho una mancha.
const COAL = { base: '#2b2125', bone: '#6d6058', hold: new Set(['shard', 'shardHi', 'shardTip', 'bone', 'boneLow', 'horn', 'tooth']) };
function fallen(P0, o, st, rot, blood) {
  const burnt = burntOf(o.car), rnd = lcg(o.seed + 5), col = fade(P0.col, rot), k = (P0.k ?? 1) ** 2, r = P0.r.map(v => v * 0.92), rm = Math.max(...r), [hx, sx] = P0.fallX ? P0.fallX.map(v => v * k) : [P0.hipX, P0.shX];   // fallX: el que vive parado (atomo-body.js) cae estirado
  if (burnt) for (const [n, c] of Object.entries(col)) if (typeof c === 'string' && c[0] === '#') col[n] = COAL.hold.has(n) ? mix(c, COAL.bone, 0.62) : mix(c, COAL.base, 0.76);
  const P = { ...P0, col, r, bk: [0, 0, 0, 0], legs: [], spots: burnt ? null : P0.spots, pose: { ...P0.pose, flee: { h: 1, f: 1, head: [0, 0] } } };
  const B = { mode: 'flee', breathe: 0, gape: 0.42, shut: true, flap: 0, glow: 0, legs: [], ph: 0, ha: 0.1 }, at = u => hx + (sx - hx) * u;
  B.spine = [0, 0.36, 0.7, 1].map((u, i) => [at(u), -r[i] * 0.96]);
  const reach = Math.max(Math.hypot(P.neck[0], P.neck[1]) * 0.9, r[3] * 0.5) + P.headR * 0.62;
  B.head = [sx + reach, -P.headR * 0.62]; B.nb = [sx + reach * 0.45, -Math.max(P.neckR * 0.8, r[3] * 0.62)];
  const T = P.tail; B.tail = [{ x: hx + T.root[0] * 0.9, y: -r[0] * 0.85 }];
  for (let i = 1; i <= T.n; i++) { const q = B.tail[i - 1], w = (T.w[Math.min(i, T.w.length - 1)] ?? 2) / 2; B.tail.push({ x: q.x - T.len * 0.96, y: Math.min(-w, q.y + T.len * 0.42) }); }
  // un brazo o una pata, blando: [de dónde sale, el codo, la mano]
  const part = (pts, near, L) => { const c = near ? col.limb ?? col.base : col.far, d = near ? col.limb2 ?? c : col.farSock ?? col.far, w = (L.w ?? 4) * 0.5, m = (L.m ?? 12) * 0.36, e = (L.w2 ?? 5) * 0.52, fur = P.fur;
    flesh([[...pts[0], m], [...pts[1], w * 1.15]], { base: c }, { fur, seam: near }); flesh([[...pts[1], w * 1.12], [...pts[2], w * 0.95]], { base: d }, { fur, seam: near }); voval(pts[2][0] + pts[3] * e * 0.6, pts[2][1], e * 1.15, e * 0.78, { base: near ? col.paw ?? d : col.farPaw ?? d }, { seam: near }); };
  const F = P0.legs.filter(L => L.front), H = P0.legs.filter(L => !L.front), of = (A, near) => A.find(L => !!L.near === near) ?? A[0], q = rnd() * 0.8 * k;
  const far = () => { if (P0.curl) return P0.curl(B, P, false); part([[sx, -r[3] * 0.8], [sx + 5 * k, -2.6 * k], [B.head[0] + 5.5 * k + q, -1.5 * k], 1], false, of(F, false)); part([[hx, -r[0] * 0.8], [hx - 4.6 * k, -2.8 * k], [hx - 9.4 * k - q, -1.8 * k], -1], false, of(H, false)); };
  const near = () => { if (P0.curl) return P0.curl(B, P, true); part([[sx - 0.4 * k, -r[3] * 0.72], [sx - 5 * k, -2.5 * k], [sx - 9.6 * k + q, -1.3 * k], -1], true, of(F, true)); part([[hx + 0.4 * k, -r[0] * 0.62], [hx - 3.4 * k, -2.3 * k], [hx - 7.6 * k + q, -1.2 * k], -1], true, of(H, true)); };
  const y0 = -rm * 0.96, wide = sx - hx + rm * 2;
  return { w: wide, h: rm * 2, paint: () => {
    origin(GX, GY); far(); origin(0, 0);
    BODY.paintBody(B, P, GX, GY, { under: () => P0.under?.(B, P), over: () => { P0.over?.(B, P); if (burnt) seared(B, P, k, rnd); gash(B, P, st, blood && !burnt, k, rnd); wounds(B, P, st, false, y0, rm, hx, sx); near(); } });
    origin(0, 0);
  } };
}
// Por dónde se le abrió el cuero al quemarse: grietas con la carne viva adentro.
function seared(B, P, k, rnd) {
  for (let i = 0; i < 6; i++) {
    const u = rnd() * 2.7, j = Math.floor(u), f = u - j, a = B.spine[j], b = B.spine[j + 1], r = P.r[j]; let x = a[0] + (b[0] - a[0]) * f, y = a[1] + (rnd() - 0.65) * r;
    for (let n = 0; n < 3; n++) { const X = x + (rnd() - 0.3) * 2.4 * k, Y = y + (0.3 + rnd()) * 1.1 * k; line(x, y - 1, X, Y - 1, '#120c0f', Math.max(2, Math.round(k * 0.8))); line(x, y, X, Y, n % 2 ? '#8e3322' : '#b8492a', Math.max(1, Math.round(k * 0.4))); x = X; y = Y; }
  }
}
// Las heridas del que cayó peleando: tajos en el costado, del tamaño del gigante, con la sangre que corrió.
function gash(B, P, st, blood, k, rnd) {
  if (!blood || st > 1) return;
  for (const [u, v, l] of [[2.45, -0.35, 1.7], [1.5, -0.1, 1.3], [0.5, -0.4, 1.1]]) {
    const j = Math.floor(u), f = u - j, a = B.spine[j], b = B.spine[j + 1], x = a[0] + (b[0] - a[0]) * f + (rnd() - 0.5) * k, y = a[1] + v * P.r[j];
    flesh([[x - l * k * 0.5, y - l * k * 0.7, 0.3 * k], [x, y, 0.8 * k], [x + l * k * 0.4, y + l * k * 0.7, 0.3 * k]], { base: MEATD }, { plain: true });
    flesh([[x - l * k * 0.2, y - l * k * 0.3, 0.2 * k], [x + l * k * 0.15, y + l * k * 0.3, 0.42 * k]], { base: '#c03c32' }, { plain: true });
    limb(x + 0.2 * k, y + l * k * 0.6, x + 0.3 * k, y + (1.6 + rnd() * 1.6) * k, 0.5 * k, 0.3 * k, MEATD);
  }
}
// El que anda en dos patas (Pie Grande): caído de costado, con un brazo adelante y las piernas flojas, como cuando duerme pero más chato.
function slumped(P0, o, st, rot, blood) {
  const P = { ...P0, col: fade(P0.col, rot), over: null }, B = BODY.newBody(P), rm = Math.max(...P.r);
  for (let i = 0; i < 60; i++) BODY.stepBody(B, P, { mode: 'sleep', step: 0, v: 0, look: [0, 0.6, 0.1], pose: { h: 0.27, f: 0.19, hand: [8.4, 4], fx: [-3.4, 0] } }, 1 / 30);
  B.shut = true; B.breathe = 0; B.gape = st >= 3 ? 0.3 : 0;
  const [hx] = B.spine[0], [sx, sy] = B.spine[3];
  return { w: sx - hx + rm * 2, h: rm * 2, paint: () => { BODY.paintBody(B, P, GX, GY, { over: () => wounds(B, P, st, blood, sy, rm, hx, sx) }); origin(0, 0); } };
}
// Lo que le comieron: la mordida en el cuello, la panza abierta, las costillas a la vista.
function wounds(B, P, st, blood, y0, rm, hx, sx) {
  const big = rm > 2.6, xm = (hx + sx) / 2;
  if (blood && st < 2) {                                                  // recién cazado: la herida en el cuello
    const [nx, ny] = [sx + 0.6, y0 + rm * 0.35];
    R(nx, ny, big ? 3 : 1, 1, MEAT); if (big) { px(Math.round(nx + 1), Math.round(ny + 1), MEATD); px(Math.round(nx), Math.round(ny + 1), MEAT); }
  }
  if (!st) return;
  const rx = [0, 0.26, 0.42, 0.56, 0.66][st] * (sx - hx + rm * 0.6), ry = rm * [0, 0.42, 0.62, 0.78, 0.86][st], cy = y0 + rm * [0, 0.08, 0.25, 0.1, 0.05][st];
  const c = P.col;
  // el hueco: el cuero levantado en el borde, hondo arriba (ahí no llega la luz) y carne con brillo abajo
  oval(xm, cy, rx + 0.9, ry + 0.6, mix(c.base, MEATD, 0.65));
  oval(xm, cy, rx, ry, st >= 4 ? '#3c2c2a' : '#54191c');
  if (st < 4) { voval(xm, cy + ry * 0.2, rx * 0.86, ry * 0.72, MEAT); if (big) R(Math.round(xm - rx * 0.4), Math.round(cy + ry * 0.05), Math.max(1, Math.round(rx * 0.3)), 1, '#c8584a'); }
  if (st >= 2) {                                                          // costillas curvas, separadas, con el espinazo arriba
    const g = P.giant ? (P.k ?? 1) ** 2 : 1, wide = Math.max(1, Math.round(g * 0.85)), step = wide > 1 ? wide * 2 + 1 : big ? 3 : 2, n = Math.max(1, Math.floor((rx * 2 - 1) / step));
    for (let i = 0; i < n; i++) {
      const x = Math.round(xm - (n - 1) * step / 2 + i * step), u = (x - xm) / rx, h = ry * Math.sqrt(Math.max(0, 1 - u * u));
      if (!big) { px(x, Math.round(cy), BONE); if (st >= 3) px(x, Math.round(cy - 1), BONED); continue; }
      line(x, cy - h * 0.85, x + 0.9, cy - h * 0.1, BONE, wide); line(x + 0.9, cy - h * 0.1, x + 0.2, cy + h * (st >= 3 ? 0.75 : 0.35), BONED, wide);
    }
    if (st >= 3 && P.giant) for (let i = 0; i < n; i++) { const x = xm - (n - 1) * step / 2 + i * step, u = (x - xm) / rx; if (Math.abs(u) < 0.86) voval(x + wide * 0.5, cy - ry * Math.sqrt(1 - u * u) * 0.86, step * 0.46, wide * 0.8, i % 2 ? BONED : BONE); }   // las vértebras, una por costilla
    else if (st >= 3 && big) for (let x = Math.ceil(xm - rx + 1); x < xm + rx - 1; x++) px(x, Math.round(cy - ry * 0.85), x % 3 ? BONED : BONE);
  }
  if (st >= 4) {                                                          // casi solo huesos: las ancas también
    if (P.giant) voval(hx - rm * 0.25, y0 + rm * 0.35, rm * 0.34, rm * 0.24, BONED); else oval(hx, y0 + rm * 0.2, rm * 0.5, rm * 0.4, BONED); R(Math.round(hx - 1), Math.round(y0 - 0.2), 2, 1, BONE);
  }
}
// La serpiente: floja, en curvas sueltas, con un tramo panza arriba. Se pinta con el punto fino, como viva (snake-body.js).
function snake(id, o, st, rot, blood) {
  const c = mix(o.color ?? SPECIES[id].colors[0], '#6e6a54', [0.12, 0.3, 0.48][rot]), k = o.shrink ?? 0.55, wide = Math.min(W - 14, 74 * k);
  return { w: wide, h: 12, k: 2, paint: () => {
    const { S } = snakeDead(id, c, k, o.seed, W, H, GX, GY, st >= 4), at = f => S[Math.round(f * (S.length - 1))];
    if (st >= 4) { bones(S); return; }
    if (st) for (let f = 0.42 - st * 0.07; f < 0.42 + st * 0.09; f += 0.02) { const [x, y, r] = at(f); oval(x, y, r * 0.8, r * 0.7, MEATD); oval(x, y + 0.4, r * 0.5, r * 0.4, MEAT); }
    if (st >= 2) for (let f = 0.42 - st * 0.065; f < 0.42 + st * 0.085; f += 0.035) { const [x, y, r] = at(f); line(x, y - r * 0.7, x + 0.6, y + r * 0.6, BONE, 1); }   // las costillas, a lo largo
    if (blood && st < 2) { const [x, y] = at(0.17); R(Math.round(x - 1), Math.round(y), 3, 2, MEAT); px(Math.round(x), Math.round(y + 1), MEATD); }
  } };
}
// Lo que queda de una serpiente: el espinazo entero, una costilla de cada lado por tramo y la calavera angosta con la mandíbula abierta.
function bones(S) {
  const n = S.length, way = i => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let run = 9;
  for (let i = 4; i < n * 0.86; i++) {
    run += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); if (run < 2.6) continue; run = 0;
    const [x, y, r] = S[i], [tx, ty] = way(i), L = Math.max(1.5, r * 1.15);
    for (const d of [-1, 1]) line(x, y, x - ty * L * d + tx * 1.1, y + tx * L * d + ty * 1.1, d < 0 ? BONE : BONED, 1);
  }
  for (let i = 3; i < n; i++) line(S[i - 1][0], S[i - 1][1], S[i][0], S[i][1], i % 2 ? BONE : BONED, 1);
  const [x, y] = S[2], [tx, ty] = way(2), q = Math.max(2.4, S.r0 * 1.25), P = (f, v) => [x - tx * f * q - ty * v * q, y - ty * f * q + tx * v * q];
  for (const d of [-1, 1]) line(...P(0, 0.5 * d), ...P(1.9, 0.62 * d), BONED, 1);                     // las dos ramas de la mandíbula
  oval(...P(0.4, 0), q * 0.62, q * 0.55, BONE); oval(...P(1.2, 0), q * 0.42, q * 0.38, BONE);
  for (const d of [-1, 1]) { const [a, b] = P(0.75, 0.32 * d); px(Math.round(a), Math.round(b), '#3a2c28'); }
}
// Un pez: de costado, panza para arriba.
function fish(o, st, rot) {
  const L = Math.max(5, Math.round(3 + 8 * (FISH_SP[o.sp ?? 0]?.len ?? 0.7) * (o.sz ?? 1))), h = L >= 10 ? 2.4 : 1.7, k = [0.08, 0.3, 0.5][rot];
  return { w: L, h: 4, paint: () => {
    origin(GX, GY - h);
    if (st >= 3) {                                                        // la raspa: cabeza, espinas y cola
      line(-L / 2, 0, L / 2 - 2, 0, BONE, 1); for (let x = Math.ceil(-L / 2) + 2; x < L / 2 - 2; x += 2) { const q = h * (0.5 + 0.5 * (x + L / 2) / L); line(x, -q, x + 0.6, q, BONED, 1); px(x, 0, BONE); }
      voval(L / 2 - 1.4, 0, 1.7, h * 0.8, BONE); px(Math.round(L / 2 - 1.4), -1, '#5a4a40'); line(-L / 2, 0, -L / 2 - 2, -1.6, BONED, 1); line(-L / 2, 0, -L / 2 - 2, 1.4, BONED, 1);
    } else { paintFish(L, h, { sp: o.sp, flip: true, dead: true, fade: c => mix(c, '#8a8468', k) }); if (st) voval(0, -h * 0.2, L * 0.17, h * 0.6, MEAT); }
    origin(0, 0);
  } };
}
// ('back': la especie ya sabe dibujarse patas para arriba, como las tortugas.)
// Los que tienen el cuerpo dibujado de otra manera (aves, tortuga, cangrejo, murciélago): el mismo cuerpo, patas para arriba
// o tumbado de costado, sin su contorno (el borde se vuelve a pintar con todo junto).
const POSE = { camazotz: ['back', 'dead', 0], fairy: ['lay', 'sleep', 0], dragon: ['lay', 'sleep', 0], kraken: ['flat', 'dead', 0], axolotl: ['flat', 'dead', 0], octopus: ['flat', 'dead', 0], seaotter: ['back', 'sleep', 0], orca: ['flip', 'dead', 0], seal: ['flip', 'rest', 0], leopard: ['flip', 'rest', 0], penguin: ['side', 'stand', 0], turtle: ['back', 'flip', 0], tortoise: ['back', 'flip', 0], scorpion: ['flip', 'home', 0], chameleon: ['flip', 'still', 0], lizard: ['flip', 'still', 0], squirrel: ['flip', 'dead', 0], hedgehog: ['flip', 'walk', 0], mole: ['flip', 'walk', 0], crab: ['flip', 'home', 0], heron: ['side', 'stand', 0], eagle: ['side', 'nest', 0], vulture: ['side', 'wait', 0], owl: ['side', 'perch', 0], parrot: ['side', 'perch', 0], toucan: ['side', 'perch', 0], sloth: ['flip', 'lost', 0], swallow: ['flip', 'roost', 0], bat: ['flip', 'fly', 0.5] };
function flipped(id, o, st, rot, blood) {
  const [how, s, z] = o.nest ? ['side', id === 'swallow' ? 'roost' : 'nest', 0] : POSE[id] ?? ['flip', 'walk', 0];   // el pichón: su bola de plumón, caída de costado
  const c = { k: id, s, x: 5, y: 5, z, ph: o.seed, face: 1, dead: true, sex: o.sex, young: !!o.young, vf: 1, sz: o.sz ?? 1, t: 0, sp: o.sp, ...(o.nest && { nest: true, inNest: true }) };
  let pts = [], dens = 1, x0 = 99, x1 = -99, y0 = 99, y1 = -99;
  try {
    let r; for (let i = 0; i < 12; i++) r = critterRig(c, 5, 5, z, 1000 + i * 50, { fps: 60, tick: 0 });
    dens = r.k ?? 1;
    const im = r.img, d = new Uint32Array(readPixels(im.getContext('2d')).data.buffer), w = im.width, h = im.height;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x] >>> 24 > 120 ? d[y * w + x] : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = at(x, y); if (!v || !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) continue;
      const X = how === 'side' ? -y : x, Y = how === 'back' || how === 'lay' ? y : how === 'flat' ? Math.round(y * 0.55) : how === 'flip' ? -y : Math.round(x * 0.62);     // patas para arriba, o caído hacia atrás sobre el lomo
      pts.push([X, Y, '#' + ((1 << 24) | ((v & 255) << 16) | (v >>> 8 & 255) << 8 | (v >>> 16 & 255)).toString(16).slice(1)]);
      x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
    }
  } catch { pts = []; }
  if (!pts.length) return { w: 8, h: 4, paint: () => { origin(GX, GY); oval(0, -2, 4, 2, '#7a6a54'); origin(0, 0); } };
  const mx = Math.round((x0 + x1) / 2), gap = dens > 1 ? 4 : 3, k = [0.14, 0.32, 0.5][rot], wide = x1 - x0 + 1, tall = y1 - y0 + 1;
  return { k: dens, w: wide, h: Math.min(tall, wide * 0.5), paint: () => {
    origin(GX, GY);
    const a = wide * [0, 0.13, 0.2, 0.28, 0.36][st], b = tall * [0, 0.2, 0.28, 0.36, 0.42][st];
    for (const [x, y, c0] of pts) {                                       // lo comido, siempre adentro del cuerpo
      const X = x - mx, Y = y - y1 - 1, d = st ? ((X + 0.5) / a) ** 2 + ((Y + tall / 2) / b) ** 2 : 9;
      const rib = st >= 2 && d < 0.72 && ((X + Math.round(Y * 0.35 / dens)) % gap + gap) % gap === 0;   // costillas finas y algo curvas, sobre la carne oscura
      px(X, Y, d < 1 ? (rib ? (Y + tall / 2 < 0 ? BONE : BONED) : st >= 4 ? '#3c2c2a' : d > 0.74 ? '#54191c' : Y + tall / 2 > b * 0.3 ? MEAT : MEATD) : mix(c0, '#6e6a54', k));
    }
    if (blood && !st) R(0, -Math.ceil(tall / 2), 2, 1, MEAT);
    origin(0, 0);
  } };
}

// ---------------------------------------------------------------- lo que le echó encima
const HEAP = {
  soil: { c: ['#46301f', '#5e4430', '#7a5a3c', '#94744e', '#a88a60'], bits: ['#4f7a34', '#6a9a44', '#3e2e20', '#8a6a42'] },
  buried: { c: ['#46301f', '#5a422c', '#76583a', '#8e7050', '#a08462'], bits: ['#5a422c', '#a08462', '#3e2e20', '#6a5034'] },
  leaves: { c: ['#33361a', '#4c4c22', '#6c6a2e', '#8c8a3c', '#a8a050'], bits: ['#b8843a', '#7aa048', '#6a4a28', '#c8a450'] },
};
// Un montón irregular (no un triángulo): terrones con su luz arriba y su sombra abajo, ramas cruzadas y pasto arrancado.
function heap(how, k, bw, bh, rnd) {
  const { c, bits } = HEAP[how] ?? HEAP.soil, bur = how === 'buried';
  const w = Math.max(5, bur ? Math.min(13, bw * 0.75) : bw * 0.86) * (0.45 + 0.55 * k), h = Math.max(2, bur ? Math.min(4, bh * 0.45) : bh * 0.92 + 1) * (0.3 + 0.7 * k);
  const n = Math.max(3, Math.round(w / 3)), L = [];
  for (let i = 0; i < n; i++) {                                           // terrones grandes: del borde al medio, cada uno tapa al de atrás
    const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, top = h * (1 - Math.abs(u) ** 3 * 0.55) * (0.84 + rnd() * 0.18);
    L.push([u * w * 0.4, top, Math.max(1.8, w / n * 0.95 + rnd() * 1.2)]);
  }
  const X0 = Math.floor(-w / 2 - 2), X1 = Math.ceil(w / 2 + 2), top = [];
  for (let x = X0; x <= X1; x++) {
    let t = 0;
    for (const [cx, ty, r] of L) { const d = (x + 0.5 - cx) / (r * 1.25); if (Math.abs(d) < 1) t = Math.max(t, ty * Math.sqrt(1 - d * d) ** 0.7); }
    top.push(Math.round(t));
  }
  for (let x = X0; x <= X1; x++) {
    const t = top[x - X0]; if (t < 1) continue;
    const sl = (top[x - X0 + 1] ?? 0) - (top[x - X0 - 1] ?? 0);           // la ladera que baja a la derecha queda más en sombra
    for (let j = 0; j < t; j++) {
      const f = (j + 0.5) / Math.max(3, h), g = f * 3.1 + 0.7 + (sl > 0 ? 0.35 : sl < 0 ? -0.35 : 0) + tuft(x * 0.45 + 7, j * 0.6 + 3) * 1.3 + (j === t - 1 ? 0.5 : 0);
      px(x, -j - 1, c[Math.max(0, Math.min(4, Math.floor(g)))]);
    }
  }
  const at = x => top[Math.max(0, Math.min(top.length - 1, Math.round(x) - X0))];
  if (how === 'leaves') for (let i = 0; i < w * 0.9 * k; i++) {           // hojas sueltas, cada una de dos píxeles y su sombra
    const x = Math.round((rnd() - 0.5) * w * 0.9), y = Math.floor(rnd() * at(x)); if (at(x) < 2) continue;
    const q = rnd() < 0.6 ? bits[i % bits.length] : c[3 + (i & 1)];
    px(x, -y - 1, q); px(x + (i & 1 ? 1 : -1), -y - 1 - (i % 3 === 0 ? 1 : 0), q); px(x, -y, c[0]);
  }
  if (!bur && k > 0.45) for (let i = 0; i < Math.max(2, w / 7); i++) {     // ramas cruzadas encima
    const x = (rnd() - 0.5) * w * 0.62, y = -at(x) * (0.45 + rnd() * 0.5), l = 2 + rnd() * Math.min(4, w * 0.16), a = (rnd() - 0.5) * 1.1;
    line(x - Math.cos(a) * l, y - Math.sin(a) * l + 1, x + Math.cos(a) * l, y + Math.sin(a) * l + 1, c[0], 1);
    line(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, how === 'leaves' ? '#7a5c38' : '#6a4a2c', 1);
  }
  if (how === 'soil') for (let i = 0; i < w * 0.42 * k; i++) {            // matas de pasto arrancado
    const x = Math.round((rnd() - 0.5) * w * 0.86), y = -Math.round(at(x) * (0.25 + rnd() * 0.75)), q = bits[i & 1]; if (at(x) < 2) continue;
    px(x, y, q); px(x + 1, y, bits[0]); px(x + (rnd() < 0.5 ? 1 : 0), y - 1, bits[1]);
  }
  for (let i = 0; i < 2 + w * 0.2; i++) {                                 // tierra desparramada alrededor
    const s = i & 1 ? 1 : -1; px(Math.round(s * (w / 2 + rnd() * 2.6)), -1, how === 'leaves' ? c[2 + (i % 3)] : c[2]);
  }
}

// ---------------------------------------------------------------- en el mundo
// Dibuja el muerto en (x, y) de la pantalla (el suelo). S: píxel de pantalla por píxel del dibujo. wet: flota.
export function drawDead(ctx, o, x, y, S, face, wet, timeMs, pxOval) {
  const f = deadFrame(o), car = o.car; S /= f.k;                          // (las tortugas se pintan con el píxel más fino)
  const up = wet ? Math.sin(timeMs / 900 + o.seed * 9) * 0.6 * S : 0, cut = wet ? 2 : 0;
  const hidden = (car.hid ?? 0) > 0.6 && car.how === 'buried';
  if (wet) { ctx.fillStyle = 'rgba(210,232,240,0.35)'; pxOval(ctx, x, y - S, f.w * 0.62 * S, 2.4 * S, S, false); }
  else if (!hidden && !o.hung) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; pxOval(ctx, x + S, y - 0.4 * S, f.w * 0.52 * S, 2 * S, S);
    if (bloody(car) && !(car.hid > 0.3) && o.species !== 'human') { ctx.fillStyle = 'rgba(112,28,24,0.5)'; pxOval(ctx, x + face * f.w * 0.16 * S, y - 0.2 * S, f.w * 0.26 * S, 1.6 * S, S); }
  }
  // Quemado: carbonizado; si todavía arde, con llamas.
  const tick = o.tick ?? 0, lit = !wet && car.aflame > tick, seed = Math.floor(o.seed * 97), img = burntOf(car) && !giant(o) ? charred(f.img, 1, o.seed) : f.img;
  if (lit) { flamesBehind(ctx, x, y, f.w, f.h, S, timeMs, seed); if (o.at) burnSmoke(car, o.at.x, o.at.y, f.w / 16, timeMs); }
  const w = f.img.width, h = f.ay + 2 - cut, sink = car.how === 'water' && car.hid ? 0.55 : 1;
  ctx.save();
  ctx.globalAlpha = sink;
  ctx.translate(Math.round(x), Math.round(y + up));
  if (face < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h, -Math.round((f.ax + 1) * S), -Math.round((h - 1) * S), Math.ceil(w * S), Math.ceil(h * S));
  ctx.restore();
  if (lit) flamesFront(ctx, x, y, f.w, f.h, S, timeMs, seed);
}
// Cuánto mide el cuerpo de una criatura chica respecto del de un grande: lo mismo que medía viva (critters.js). Los que ya tienen
// su cuerpo de cría dibujado aparte (jaguar, pato) van en 1; el osito polar se achica con sus proporciones (shrink).
const BY_SZ = { fairy: [0, 0.8], axolotl: [0.16, 0.84], octopus: [0.36, 0.64], chameleon: [0.4, 0.6], lizard: [0.4, 0.6], squirrel: [0.42, 0.58], hedgehog: [0.42, 0.58], mole: [0.5, 0.5], tortoise: [0.4, 0.6], scorpion: [0.5, 0.5], orca: [0, 1] };
const YOUNG = { crab: 0.6, heron: 0.75, anteater: 0.7, monkey: 0.75, caiman: 0.42, turtle: 0.45, shark: 0.5, sloth: 0.55, bat: 0.6, owl: 0.65, eagle: 0.65, vulture: 0.65, parrot: 0.65, toucan: 0.65, swallow: 0.7, penguin: 0.75 };
deadFrame.size = o => { const z = o.sz ?? 1, q = BY_SZ[o.k]; return q ? q[0] + q[1] * z : !o.young || o.nest ? 1 : o.k === 'seal' || o.k === 'leopard' || o.k === 'seaotter' ? Math.min(1, Math.max(0.6, z)) : YOUNG[o.k] ?? 1; };
deadFrame.shrink = o => (o.k === 'polar' && o.young ? Math.round(Math.min(0.85, Math.max(0.35, o.sz ?? 0.5)) * 20) / 20 : undefined);

// Solo el montón, para tapar a un aldeano (su cuerpo acostado lo dibuja rig-human.js).
const HEAPS = new Map();
export function heapFrame(how, hid, w, h, seed) {
  const k = Math.round(hid * 6) / 6, key = `${how}|${k}|${Math.round(w)}|${Math.floor(seed * 997)}`;
  let f = HEAPS.get(key);
  if (!f) { room(false); if (HEAPS.size > 60) HEAPS.clear(); HEAPS.set(key, f = { ax: GX, ay: GY, img: bake({ t: 0 }, key, W, H, () => { origin(GX, GY); heap(how, k, w, h, lcg(seed * 31 + 7)); origin(0, 0); }) }); }
  return f;
}
