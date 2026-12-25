// Cuerpo físico (body.js) de la tortuga de tierra. La columna va escondida: encima lleva el caparazón, una cúpula alta que se
// inclina con ella. Las patas son columnas que pisan de a una (los pies no resbalan) y el cuello entra y sale.
// · Con miedo se mete adentro: baja el cuerpo hasta apoyar el borde, guarda la cabeza y tapa el hueco con las manos.
// · Patas para arriba: la cúpula en el suelo se hamaca, las patas buscan de dónde agarrarse y estira el cuello para hacer palanca.
// · En invierno, enterrada: un montón de tierra con apenas un poco de caparazón a la vista.
// La tortuguita recién nacida tiene la cabeza grande, el caparazón más redondo y las placas más claras.
import { newBody, stepBody, paintBody, bodyKey, px, R, line, oval } from './body.js?v=255';
import { bake, now, blink, origin } from './rig-kit.js?v=255';
import { lookOf } from './bodies.js?v=255';

const COL = { base: '#a08c5c', back: '#847246', belly: '#c4b07a', far: '#6e5e3c', near: '#98845a', paw: '#847246', farPaw: '#5e5034',
  shell: '#a8742e', shellD: '#7c5222', shellL: '#c6923e', plate: '#e4b85c', seam: '#6a4620', edge: '#d0a04c', skin: '#caa84e', plastron: '#dcc07c', plastronD: '#b4924e', rim: '#4a3418' };
const YOUNG = { ...COL, shell: '#c08a3c', shellD: '#94662c', shellL: '#dca850', plate: '#f2d07a', seam: '#8a6030', edge: '#e6bc66' };
const L = 8.6, H = 7.4;                                                   // medio largo y alto de la cúpula

// Color de un punto de la cúpula (u de atrás a adelante, v de abajo a arriba): placas con el centro claro y la juntura oscura.
function dome(c, u, v) {
  if (v < 0.1) return c.edge;
  if (v < 0.2) return c.shellD;
  const top = v > 0.62, x = u * L + (top ? 2.5 : 0) + 20, k = ((x % 5) + 5) % 5, y = top ? (v - 0.62) / 0.38 : (v - 0.2) / 0.42;   // dos hileras de placas, corridas una de la otra
  if (k < 1 || (top && y < 0.3)) return c.seam;
  if (k >= 2 && k < 4 && y > 0.32 && y < 0.8) return c.plate;            // el centro claro de cada placa
  return top || (y > 0.7) ? c.shellL : u < -0.72 || y < 0.22 ? c.shellD : c.shell;
}
// Pinta la cúpula apoyada en (mx, my), girada a; up = -1: patas para arriba.
function paintShell(c, mx, my, a, up = 1, hh = H) {
  const ca = Math.cos(a), sa = Math.sin(a);
  const x0 = Math.floor(mx - L - 2), x1 = Math.ceil(mx + L + 2), y0 = Math.floor(my - L - 2), y1 = Math.ceil(my + L + 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x + 0.5 - mx, dy = y + 0.5 - my, i = dx * ca + dy * sa, j = (-dx * sa + dy * ca) * up, u = i / L, v = -j / hh;
    if (v < -0.13) continue;
    const w = v < 0.1 ? 1.06 : Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v), 2.3)), 0.5);   // cúpula alta, con el borde que sobresale
    if (Math.abs(u) > w || v > 1) continue;
    px(x, y, dome(c, u, v));
  }
}
function head(B, P, x, y, a) {
  if (B.tuck > 0.55) return;                                              // guardada
  const c = P.col, h = P.hs ?? 1;
  oval(x, y, 2 * h, 1.7 * h, c.base);
  R(Math.round(x - 1.4 * h), Math.round(y - 1.7 * h), Math.round(3 * h), 1, c.skin);   // las escamas amarillas de la frente
  oval(x + 1.7 * h, y + 0.4 + Math.sin(a) * 0.6, 1.1, 1.1, c.base);
  R(Math.round(x + 1.2 * h), Math.round(y + 1), 2, 1, B.gape > 0.4 ? '#c87a6a' : c.back);   // la boca, que muerde el pasto
  const ex = Math.round(x + 0.7), ey = Math.round(y - 0.5);
  if (B.shut) R(ex, ey, 2, 1, c.back); else { px(ex, ey, '#1a1410'); if (h > 1) px(ex + 1, ey, '#1a1410'); }
}
const leg = (x, front, near, dx) => ({ x, front, near, dx, dy: 0.8, a: 1.9, b: 1.7, c: 0.8, w: 3, w2: 3, paw: 3 });
const TORT = {
  hipX: -4.6, shX: 4.4, hipH: 3.4, shH: 3.4, r: [2, 2.2, 2.2, 2], neck: [3, -0.9], neckR: 1.4, headR: 1.7,
  legs: [leg(-4, false, false, 0.6), leg(-5.4, false, true, -0.4), leg(6, true, false, 0.8), leg(4.8, true, true, 0.2)],
  gaits: { walk: { duty: 0.78, offs: [0, 0.5, 0.75, 0.25], stride: 3.4, lift: 1.3, bob: 0.35, beats: 2 }, run: { duty: 0.72, offs: [0, 0.5, 0.75, 0.25], stride: 4, lift: 1.4, bob: 0.4, beats: 2 } },
  tail: { root: [-3.6, 0.6], n: 1, len: 1.8, w: [1], rest: [2.6], k: 10, grav: 12 },
  pose: {
    stand: { h: 1, f: 1, head: [3, -0.8], snout: 0.05 },
    walk: { h: 1.02, f: 1.02, head: [3.6, -0.4], snout: 0.1 },
    look: { h: 1, f: 1.12, head: [3.2, -3], snout: -0.25 },
    graze: { h: 1, f: 0.85, head: [3.6, 3.2], snout: 0.6, ground: true },
    reach: { h: 1, f: 1.35, head: [3.4, -3.4], snout: -0.3 },              // estira el cuello hacia las bayas
    bask: { h: 0.55, f: 0.6, fx: [-1.6, 1.8], head: [4.2, -0.4], snout: 0 },
    rest: { h: 0.5, f: 0.5, legs: 'fold', head: [2.2, 0.8], snout: 0.2 },
    dig: { h: 0.7, f: 1.25, fx: [-1, 0.6], head: [2.6, -1.6], snout: 0 },   // cava con las patas de atrás, el frente en alto
    shell: { h: 0.42, f: 0.42, legs: 'fold', head: [-3.4, 0.6], snout: 0, fast: true },
    ram: { h: 1, f: 0.95, head: [0.4, 0.6], snout: 0.2, fast: true },
    swim: { h: 1, f: 1, legs: 'paddle', head: [3.4, -2], snout: -0.2 },
    air: { h: 1, f: 1, legs: 'hang', head: [3.4, 0.6], snout: 0.3 },
  },
  head,
};
export function tortoiseBody(c, s, t, o) {
  const B = (s.body ??= newBody(TORT)), baby = (c.sz ?? 1) < 0.45;
  if (!s.P || s.baby !== baby) { s.baby = baby; s.P = baby ? { ...TORT, col: YOUNG, hs: 1.35 } : { ...TORT, col: COL }; }
  const P = s.P, col = P.col;
  if (c.s === 'hib') return buried(c, s, col);
  if (c.s === 'flip') return onBack(c, s, t, col, P);
  const air = (c.z ?? 0) > 0.05 || c.s === 'carried', nap = c.s === 'sleep', knock = c.s === 'court' && o?.tick != null && o.tick - (c.knock ?? -99) < 4;
  let mode = c.s === 'shell' || nap ? 'shell' : air ? 'air' : c.swim ? 'swim' : c.s === 'graze' ? 'graze' : c.s === 'sip' ? 'graze' : c.s === 'eat' ? 'reach' : c.s === 'bask' ? 'bask' : c.s === 'rest' ? 'rest'
    : c.s === 'dig' || c.s === 'digin' ? 'dig' : c.s === 'ram' || knock ? 'ram' : s.v > 0.012 ? 'walk' : now(s, 'up', t, 3, 8, 1.6) >= 0 ? 'look' : 'stand';
  if ((s.mood === 'freeze' || s.mood === 'air') && mode === 'graze') mode = 'look';
  if (s.mood === 'sniff') mode = 'graze';
  const peek = c.s === 'shell' && (c.t ?? 0) < 45;                       // antes de salir asoma un poco la cabeza
  const chew = mode === 'graze' || mode === 'reach' ? Math.max(0, Math.sin(t * 5 + s.q * 6)) : 0, thrust = knock ? Math.sin(t * 9) * 1.2 : 0;
  const look = mode === 'walk' || mode === 'stand' ? lookOf(s, t, 'stand').map(v => v * 0.5) : [0, 0];
  stepBody(B, P, { mode, step: s.step * 0.62 / Math.max(0.45, 0.34 + 0.66 * (c.sz ?? 1)), v: air ? 0 : s.v * 60, slope: air ? 0 : o?.slope ?? 0, look, gape: chew, tear: mode === 'graze' ? Math.max(0, Math.sin(t * 2.5 + s.q * 6)) * 0.6 : 0 }, s.dt);
  B.tuck = (B.tuck ?? 0) + ((mode === 'shell' ? (peek ? 0.4 : 1) : 0) - (B.tuck ?? 0)) * Math.min(1, s.dt * 9);
  B.shut = nap || (mode === 'bask' && now(s, 'doze', t, 4, 10, 6) >= 0) || blink(s, t, 3, 8);
  const soil = (c.s === 'dig' || c.s === 'digin') && Math.sin(t * 6 + s.q * 4) > 0.5;
  const W = 40, HH = 24, ox = 17, oy = 21, th = Math.round(thrust);
  const key = bodyKey(B) + (B.shut ? 1 : 0) + Math.round(B.tuck * 4) + mode + (soil ? 1 : 0) + th;
  const img = bake(s, key, W, HH, () => paintBody(B, P, ox + th, oy, { over: () => {
    const [hx, hy] = B.spine[0], [sx, sy] = B.spine[3], a = Math.atan2(sy - hy, sx - hx), mx = (hx + sx) / 2, my = (hy + sy) / 2 + 1.4;
    paintShell(col, mx, my, a, 1, baby ? H * 1.08 : H);
    if (B.tuck > 0.55) {                                                  // el hueco de adelante, tapado con las manos escamosas
      R(Math.round(mx + L - 3), Math.round(my - 2), 3, 1, col.rim); R(Math.round(mx + L - 3), Math.round(my - 1), 3, 3, col.base); px(Math.round(mx + L - 2), Math.round(my - 1), col.skin); px(Math.round(mx + L - 3), Math.round(my), col.back); px(Math.round(mx + L - 1), Math.round(my + 1), col.back);
    }
    if (soil) { px(-12, -4, '#8a6a42'); px(-13, -7, '#a88a60'); px(-10, -8, '#6e5236'); px(-14, -3, '#6e5236'); }
  } }), col.rim);
  return { img, ax: ox, ay: oy };
}
// Patas para arriba.
function onBack(c, s, t, col, P) {
  const try1 = now(s, 'heave', t, 0.4, 2.2, 1.4), rock = try1 >= 0 ? Math.sin(try1 * Math.PI * 3) * 0.34 : Math.sin(t * 1.3 + s.q * 5) * 0.05, kick = try1 >= 0 ? 7 : 2.2;
  const W = 40, HH = 24, ox = 17, oy = 21, a = Math.round(rock * 24) / 24, ph = Math.round(t * kick * 2) / 2, reach = try1 >= 0 ? 1 : 0, sh = blink(s, t, 3, 8);
  const img = bake(s, `f${a},${ph % 13},${reach},${sh}`, W, HH, () => {
    origin(ox, oy);
    const my = -H + 0.4, ca = Math.cos(a), sa = Math.sin(a), at = (x, y) => [x * ca - y * sa, my + x * sa + y * ca];
    const legs = near => [[-5.5, 0], [5, 1.7]].forEach(([x, k]) => {      // las patas al aire
      const [x0, y0] = at(x + (near ? 0 : 1.6), -0.4), w = Math.sin(ph + k + (near ? 0 : 2)) * 1.6, [x1, y1] = at(x + (x > 0 ? 1.4 : -1.2) + (near ? 0 : 1.6) + w, -4.4);
      line(x0, y0, x1, y1, near ? col.near : col.far, 3); R(Math.round(x1 - 1), Math.round(y1 - 1), 3, 1, near ? col.paw : col.farPaw);
    });
    legs(false);
    const [nx, ny] = at(L - 1, 0.2), [hx, hy] = at(L + 2.6 + reach * 0.8, 1.2 + reach * 2);   // el cuello hace palanca contra el suelo
    line(nx, ny, hx, hy, col.base, 3);
    paintShell(col, 0, my, a, -1);
    for (let i = -L + 1; i <= L - 1; i++) { const [x, y] = at(i, -0.9), [x2, y2] = at(i, -1.7); px(Math.round(x), Math.round(y), i % 4 === 0 ? col.plastronD : col.plastron); if (Math.abs(i) < L - 2) px(Math.round(x2), Math.round(y2), col.plastron); }
    legs(true);
    oval(hx, hy, 2 * (P.hs ?? 1), 1.7 * (P.hs ?? 1), col.base); R(Math.round(hx - 1), Math.round(hy + 0.8), 3, 1, col.skin);
    if (sh) R(Math.round(hx), Math.round(hy), 2, 1, col.back); else px(Math.round(hx + 0.6), Math.round(hy), '#1a1410');
    origin(0, 0);
  }, col.rim);
  return { img, ax: ox, ay: oy };
}
// Enterrada: un montículo de tierra con la punta del caparazón afuera.
function buried(c, s, col) {
  const W = 40, HH = 24, ox = 17, oy = 21;
  const img = bake(s, 'hib', W, HH, () => {
    origin(ox, oy);
    paintShell(col, 0, 0.6, 0, 1, H * 0.86);
    let q = Math.floor((s.q || 0.4) * 9973) + 3; const n = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 15; k++) { const u = k / 14 * 2 - 1, h = 3.1 - Math.abs(u) * 1.6 + n() * 1.1; oval(u * 10, -h / 2 + 0.4, 2.1, h / 2 + 0.6, ['#6a4c32', '#7a5a3c', '#5c422c'][Math.floor(n() * 3)]); }
    for (let k = 0; k < 9; k++) px(Math.round((n() * 2 - 1) * 9), -Math.round(n() * 2.6), n() < 0.5 ? '#94744e' : '#7f8a44');   // terrones y hojitas
    origin(0, 0);
  }, '#46301f');
  return { img, ax: ox, ay: oy };
}
