// Cuerpo físico (body.js) de la tortuga de tierra. La columna va escondida: encima lleva el caparazón (carapace.js), una cúpula
// alta que se inclina con ella. Las patas son columnas que pisan de a una (los pies no resbalan) y el cuello entra y sale.
// · Con miedo se mete adentro: baja el cuerpo hasta apoyar el borde, guarda la cabeza y tapa el hueco con las manos.
// · Patas para arriba: la cúpula en el suelo se hamaca, las patas buscan de dónde agarrarse y estira el cuello para hacer palanca.
// · Enterrada: un montón de tierra con apenas un poco de caparazón a la vista.
// La tortuguita recién nacida tiene la cabeza grande, el caparazón más redondo y las placas más claras.
import { newBody, stepBody, bodyKey, px, R, voval, flesh } from './body.js?v=704';
import { bake, now, blink, origin, put, clamp } from './rig-kit.js?v=704';
import { tones } from './pixel-light.js?v=704';
import { tuft } from './flesh.js?v=704';
import { carapace, K } from './carapace.js?v=704';
import { lookOf } from './bodies.js?v=704';

const COL = { base: '#a8925c', back: '#7f6c42', belly: '#c4b07a', far: '#6e5e3e', scale: '#d8b45c', claw: '#e8dcb4', beak: '#5c4a30',
  plate: '#ecbc58', shell: '#a06a2c', seam: '#5a3a20', edge: '#d49c42', edgeD: '#7c5024', plastron: '#e0c684', plastronD: '#8c6a3a' };
const YOUNG = { ...COL, base: '#b8a468', scale: '#e8c870', plate: '#f4d47c', shell: '#bc8438', seam: '#80562c', edge: '#ecc468', edgeD: '#a87434' };
const DOME = { L: 13, H: 11.8, e: 2.4, n: 3 }, ROUND = { L: 12.6, H: 12.4, e: 2.1, n: 3 };
const W = 58, HH = 36, OX = 25, OY = 31, INK = '#17120e';                  // el lienzo y dónde se apoya

function head(c, x, y, a, h, o) {
  const nx = x + (2.3 + Math.cos(a) * 0.4) * h, ny = y + 0.7 + Math.sin(a) * 1.6;
  voval(nx, ny, 1.9 * h, 1.7 * h, { base: c.base, back: c.scale, belly: c.belly, backAt: -0.5, bellyAt: 0.35 });   // el hocico corto
  voval(x, y, 3 * h, 2.6 * h, { base: c.base, back: c.scale, belly: c.belly, backAt: -0.42, bellyAt: 0.5 }, { seam: true });   // la frente con escamas amarillas
  px(Math.round(x - 1), Math.round(y - 1.6 * h), c.back); px(Math.round(x + 1.4), Math.round(y - 1.5 * h), c.back);
  const bx = Math.round(nx), by = Math.round(ny + 0.8);
  R(bx - 1, by, 3, 1, c.beak); if (o.gape > 0.4) { R(bx - 1, by + 1, 2, 1, '#c87a6a'); px(bx + 1, by + 1, c.base); }   // el pico
  px(Math.round(nx + 1.1 * h), Math.round(ny - 0.8), c.beak);
  const ex = Math.round(x + 0.6 * h), ey = Math.round(y - 0.8);
  if (o.shut) R(ex, ey + 1, 2, 1, c.beak); else { R(ex, ey, 2, 2, INK); px(ex, ey, '#f4ecd0'); }
}
// Una pata: columna gruesa y escamosa, con las uñas claras.
function leg(c, x0, y0, x1, y1, near, claws = true, dy = 1) {
  const col = near ? { base: c.base, back: c.back, belly: c.base, bias: -0.1 } : c.far;
  flesh([[x0, y0, 2.7], [(x0 + x1) / 2 + 0.3, (y0 + y1) / 2, 2.4], [x1, y1 - 1.6 * dy, 2.2]], typeof col === 'string' ? { base: col } : col, { plain: !near });
  if (near) { px(Math.round(x1 - 1), Math.round(y1 - 3 * dy), c.scale); px(Math.round(x1 + 1), Math.round(y1 - 4 * dy), c.scale); px(Math.round(x1), Math.round(y1 - 5 * dy), c.scale); }
  if (claws) for (let i = 0; i < 3; i += 2) px(Math.round(x1 - 0.6 + i), Math.round(dy > 0 ? y1 - 1 : y1), near ? c.claw : c.scale);
}
const paw = (x, front, near, dx) => ({ x, front, near, dx, dy: 0.8, a: 1.9, b: 1.7, c: 0.8, w: 3, w2: 3, paw: 3 });
const TORT = {
  hipX: -4.6, shX: 4.4, hipH: 3.8, shH: 3.8, r: [2, 2.2, 2.2, 2], neck: [3, -0.9], neckR: 1.4, headR: 1.7,
  legs: [paw(-4, false, false, 0.6), paw(-5.4, false, true, -0.4), paw(6, true, false, 0.8), paw(4.8, true, true, 0.2)],
  gaits: { walk: { duty: 0.78, offs: [0, 0.5, 0.75, 0.25], stride: 3.4, lift: 1.3, bob: 0.35, beats: 2, rock: 0.22 }, run: { duty: 0.72, offs: [0, 0.5, 0.75, 0.25], stride: 4, lift: 1.4, bob: 0.4, beats: 2 } },
  tail: { root: [-3.6, 0.6], n: 1, len: 1.8, w: [1], rest: [2.6], k: 10, grav: 12 },
  pose: {
    stand: { h: 1, f: 1, head: [3, -0.8], snout: 0.05 },
    walk: { h: 1.3, f: 1.3, head: [3.6, -0.4], snout: 0.1 },
    look: { h: 1, f: 1.12, head: [3.2, -3], snout: -0.25 },
    graze: { h: 1, f: 0.85, head: [3.6, 3.2], snout: 0.6, ground: true },
    reach: { h: 1, f: 1.35, head: [3.4, -3.4], snout: -0.3 },              // estira el cuello hacia las bayas
    bask: { h: 0.55, f: 0.6, fx: [-1.6, 1.8], head: [4.2, -0.4], snout: 0 },
    rest: { h: 0.5, f: 0.5, legs: 'fold', head: [2.2, 0.8], snout: 0.2 },
    dig: { h: 0.7, f: 1.25, fx: [-1, 0.6], head: [2.6, -1.6], snout: 0 },   // cava con las patas de atrás, el frente en alto
    shell: { h: 0.42, f: 0.42, legs: 'fold', head: [-3.4, 0.6], snout: 0, fast: true },
    peek: { h: 0.45, f: 0.5, legs: 'fold', head: [1.2, 0.5], snout: 0.1 },
    ram: { h: 1, f: 0.95, head: [0.4, 0.6], snout: 0.2, fast: true },
    swim: { h: 1, f: 1, legs: 'paddle', head: [3.4, -2], snout: -0.2 },
    air: { h: 1, f: 1, legs: 'hang', head: [3.4, 0.6], snout: 0.3 },
  },
};
function paint(B, c, G, baby, soil) {
  const k = ([x, y]) => [x * K, y * K], [hx, hy] = k(B.spine[0]), [sx, sy] = k(B.spine[3]), a = Math.atan2(sy - hy, sx - hx), mx = (hx + sx) / 2, my = (hy + sy) / 2 + 2.4;
  const legs = near => B.legs.forEach((L, i) => { if (TORT.legs[i].near === near) leg(c, L.top[0] * K, L.top[1] * K, L.fx * K, L.fy * K, near); });
  legs(false);
  const t = k([B.tail[1].x, B.tail[1].y]); flesh([[hx - 5, hy + 1, 1.5], [t[0], t[1], 0.8]], { base: c.base });
  flesh([[hx - 3, hy + 1.2, 2.6], [mx, my - 0.6, 2.8], [sx + 3, sy + 1.2, 2.6]], { base: c.plastronD, back: c.plastronD, belly: c.plastron, bellyAt: 0.3 });   // la panza dura, debajo del borde
  if (B.tuck <= 0.55) {
    const [nx, ny] = k(B.nb), [x, y] = k(B.head), h = baby ? 1.3 : 1;
    flesh([[sx + 1, sy, 2.7], [nx, ny, 2.4], [x - 0.6, y + 0.3, 2]], { base: c.base, back: c.back, belly: c.belly, bellyAt: 0.35 });
    for (let q = 0.45; q < 0.9; q += 0.3) px(Math.round(nx + (x - nx) * q - 0.6), Math.round(ny + (y - ny) * q + 0.4), c.back);   // las arrugas
    head(c, x, y, B.ha, h, B);
  }
  legs(true);
  carapace(mx, my, a, 1, G, c);
  if (B.tuck > 0.55) {                                                    // el hueco de adelante, tapado con las manos escamosas; al fondo, el pico
    const fx = mx + G.L - 4, fy = my - 0.6;
    voval(fx + 0.4, fy - 0.4, 4.4, 3.4, c.seam, { bias: -0.9 });
    voval(fx - 0.6, fy + 0.8, 2.6, 2.4, { base: c.base, back: c.scale, belly: c.back }); voval(fx + 2.2, fy + 1, 1.8, 2, { base: c.base, back: c.scale, belly: c.back }, { seam: true });
    px(Math.round(fx - 1), Math.round(fy + 1), c.back); px(Math.round(fx + 1), Math.round(fy), c.scale); px(Math.round(fx - 2), Math.round(fy + 2), c.claw); px(Math.round(fx + 2), Math.round(fy + 2), c.claw);
  }
  if (soil) for (const [x, y, q] of [[-18, -6, '#8a6a42'], [-20, -10, '#a88a60'], [-15, -12, '#6e5236'], [-21, -4, '#6e5236'], [-17, -9, '#94744e']]) R(x, y, 2, 1, q);
}
export function tortoiseBody(c, s, t, o) {
  const B = (s.body ??= newBody(TORT)), baby = (c.sz ?? 1) < 0.45, col = baby ? YOUNG : COL, G = baby ? ROUND : DOME;
  if (c.s === 'hib') return buried(s, col);
  if (c.s === 'flip') return onBack(c, s, t, col, G, baby);
  const air = (c.z ?? 0) > 0.05 || c.s === 'carried', nap = c.s === 'sleep', knock = c.s === 'court' && o?.tick != null && o.tick - (c.knock ?? -99) < 4;
  let mode = c.s === 'shell' || nap ? 'shell' : air ? 'air' : c.swim ? 'swim' : c.s === 'graze' ? 'graze' : c.s === 'sip' ? 'graze' : c.s === 'eat' ? 'reach' : c.s === 'bask' ? 'bask' : c.s === 'rest' ? 'rest'
    : c.s === 'dig' || c.s === 'digin' ? 'dig' : c.s === 'ram' || knock ? 'ram' : s.v > 0.012 ? 'walk' : now(s, 'up', t, 3, 8, 1.6) >= 0 ? 'look' : 'stand';
  if ((s.mood === 'freeze' || s.mood === 'air') && mode === 'graze') mode = 'look';
  if (s.mood === 'sniff') mode = 'graze';
  const peek = c.s === 'shell' && (c.t ?? 0) < 45;                       // antes de salir asoma un poco la cabeza
  if (peek) mode = 'peek';
  const chew = mode === 'graze' || mode === 'reach' ? Math.max(0, Math.sin(t * 5 + s.q * 6)) : 0, thrust = knock ? Math.sin(t * 9) * 1.2 : 0;
  const look = mode === 'walk' || mode === 'stand' ? lookOf(s, t, 'stand').map(v => v * 0.5) : [0, 0];
  stepBody(B, TORT, { mode, step: s.step / ((0.34 + 0.66 * (c.sz ?? 1)) * ((c.sz ?? 1) < 0.45 ? 1.15 : 1)), v: air ? 0 : mode === 'walk' ? Math.max(3, s.v * 60) : s.v * 60, slope: air ? 0 : o?.slope ?? 0, look, gape: chew, tear: mode === 'graze' ? Math.max(0, Math.sin(t * 2.5 + s.q * 6)) * 0.6 : 0 }, s.dt);
  B.tuck = (B.tuck ?? 0) + ((mode === 'shell' ? 1 : 0) - (B.tuck ?? 0)) * Math.min(1, s.dt * 9);
  B.shut = nap || (mode === 'bask' && now(s, 'doze', t, 4, 10, 6) >= 0) || blink(s, t, 3, 8);
  const soil = (c.s === 'dig' || c.s === 'digin') && Math.sin(t * 6 + s.q * 4) > 0.5, th = Math.round(thrust * K);
  const key = bodyKey(B) + (B.shut ? 1 : 0) + Math.round(B.tuck * 4) + mode + (soil ? 1 : 0) + th + (baby ? 'b' : '');
  const img = bake(s, key, W, HH, () => { origin(OX + th, OY); paint(B, col, G, baby, soil); origin(0, 0); });
  return { img, ax: OX, ay: OY, k: K };
}
// Patas para arriba.
function onBack(who, s, t, c, G, baby) {
  if (who.dead) return { img: bake(s, 'dead', W, HH, () => { origin(OX, OY); paintBack(c, G, 0, 0.6, 0.6, true, baby); origin(0, 0); }), ax: OX, ay: OY, k: K };   // muerta: floja, con la cabeza caída (dead.js)
  const try1 = now(s, 'heave', t, 0.4, 2.2, 1.4), rock = try1 >= 0 ? Math.sin(try1 * Math.PI * 3) * 0.34 : Math.sin(t * 1.3 + s.q * 5) * 0.05, kick = try1 >= 0 ? 7 : 2.2;
  const a = Math.round((rock + (who.tip ?? 0) * 1.25) * 24) / 24, ph = Math.round(t * kick * 2) / 2, reach = try1 >= 0 ? 1 : 0, sh = blink(s, t, 3, 8);
  const img = bake(s, `f${a},${ph % 13},${reach},${sh}`, W, HH, () => { origin(OX, OY); paintBack(c, G, a, ph, reach, sh, baby); origin(0, 0); });
  return { img, ax: OX, ay: OY, k: K };
}
function paintBack(c, G, a, ph, reach, sh, baby) {
  const L = G.L, my = -G.H + 0.6, ca = Math.cos(a), sa = Math.sin(a), at = (x, y) => [x * ca - y * sa, my + x * sa + y * ca];
  const legs = near => [[-8, 0], [7.4, 1.7]].forEach(([x, k]) => {        // las patas al aire
    const [x0, y0] = at(x + (near ? 0 : 2.4), -0.4), w = Math.sin(ph + k + (near ? 0 : 2)) * 2.2, [x1, y1] = at(x + (x > 0 ? 2 : -1.8) + (near ? 0 : 2.4) + w, -7);
    leg(c, x0, y0, x1, y1, near, true, -1);
  });
  legs(false);
  const [nx, ny] = at(L - 2, 0), [hx, hy] = at(L + 4 + reach * 1.2, 1.6 + reach * 3);   // el cuello hace palanca contra el suelo
  flesh([[nx, ny, 2.4], [hx, hy, 2]], { base: c.base, back: c.belly, belly: c.back });
  carapace(0, my, a, -1, G, c);
  const T = tones(c.plastron), D = tones(c.plastronD);                    // la panza dura, plana, con sus placas
  for (let i = -L + 1.5; i <= L - 1.5; i += 0.5) for (let j = 0; j < 3; j++) { const [x, y] = at(i, -1 - j * 0.9 * (Math.abs(i) < L - 3 ? 1 : 0.3)), e = Math.abs(((i + 26) % 5.2) - 2.6) < 0.4; put(Math.round(x), Math.round(y), e ? D[3] : T[j > 1 ? 4 : 3 - (j < 1 ? 1 : 0)]); }
  legs(true);
  const h = baby ? 1.3 : 1;                                               // la cabeza dada vuelta: la garganta arriba, el ojo abajo
  voval(hx + 2 * h, hy - 0.4, 1.8 * h, 1.5 * h, { base: c.base, back: c.belly, belly: c.scale });
  voval(hx, hy, 3 * h, 2.5 * h, { base: c.base, back: c.belly, belly: c.scale, bellyAt: 0.45 }, { seam: true });
  R(Math.round(hx + 1.4), Math.round(hy - 1), 3, 1, c.beak);
  if (sh) R(Math.round(hx), Math.round(hy), 2, 1, c.beak); else { R(Math.round(hx), Math.round(hy), 2, 2, INK); px(Math.round(hx), Math.round(hy), '#f4ecd0'); }
}
// Enterrada: un montículo de tierra con la punta del caparazón afuera.
function buried(s, c) {
  const img = bake(s, 'hib', W, HH, () => {
    origin(OX, OY);
    carapace(0, -2, 0, 1, { ...DOME, H: 8.6 }, c);
    const E = tones('#7a5a3c'), q = (s.q || 0.4) * 97;
    for (let x = -17; x <= 17; x++) {                                    // la tierra amontonada contra el borde, más alta a los costados
      const u = x / 17, h = Math.round((1 - u * u) ** 0.7 * (4 + Math.abs(u) * 5 + tuft(x * 0.4 + q, 3) * 2.6));
      for (let j = 0; j < h; j++) put(x, -j - 1, E[clamp(Math.round(1.4 + j / Math.max(3, h) * 2.4 + tuft(x * 0.5 + q, j * 0.6) * 1.4), 0, 5)]);
    }
    for (let k = 0; k < 9; k++) { const x = Math.round(tuft(k * 3.1 + q, 1) * 13), y = -1 - Math.round(Math.abs(tuft(k * 1.7, q)) * 4); R(x, y, 2, 1, k % 3 ? '#a08058' : '#b08a3c'); px(x, y + 1, '#4a3424'); }   // terrones y hojas secas
    origin(0, 0);
  });
  return { img, ax: OX, ay: OY, k: K };
}
