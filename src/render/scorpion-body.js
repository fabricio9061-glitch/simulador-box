// El escorpión, de costado, armado por partes como los demás (critter-rig.js):
// · ocho patas de verdad, cuatro de cada lado, con la rodilla arriba; cada pie queda clavado donde pisó y se levanta cuando el
//   cuerpo lo dejó atrás, de a dos y dos, así nunca se cae;
// · la cola es una cadena de cinco anillos que sale de atrás y se arquea sobre el lomo, con la ampolla y el aguijón en la punta:
//   caminando va floja, en guardia sube y se tensa, y al picar pega el latigazo hacia adelante;
// · las pinzas van adelante, tanteando; se abren al correr a un bicho o en guardia, y al comer se turnan para llevarse el bocado.
// El lomo oscuro y las patas claras son los del escorpión gigante del desierto. En el lomo de la madre se ven las crías, blancas.
import { voval } from './flesh.js?v=431';
import { bake, blink, clamp, frac, line, now, px, R } from './rig-kit.js?v=431';

const ADULT = { back: '#6a5230', body: '#8a6c3a', belly: '#c79c50', leg: '#dcae52', legD: '#a67c38', claw: '#e0b358', clawL: '#f4d58c', tip: '#6e4420', tail: '#d0a048', tailL: '#efcc7c', sting: '#4a2616', eye: '#17120e', rim: '#46301a' };
const KID = { ...ADULT, back: '#a98d58', body: '#c4a566', belly: '#e2c788', leg: '#ecd08a', legD: '#bf9d5c', claw: '#efd490', tail: '#e2c37c', rim: '#6a5030' };
const HIP = [4.6, 2.6, 0.2, -2.2], REST = [12.4, 6, -4.6, -12];           // de adelante para atrás: dónde nace cada pata y dónde pisa
const HOLD = { rest: [0.5, 0.56], up: [1, 0.44], whip: [0.82, 0.6], low: [0.2, 0.46], ball: [0.3, 0.8] };   // la cola: ángulo del primer anillo y cuánto dobla cada uno

function knee(x0, y0, x1, y1, a, b) {                                    // dos tramos con la rodilla siempre arriba
  const dx = x1 - x0, dy = y1 - y0, d = Math.min(a + b - 0.05, Math.hypot(dx, dy) || 0.01), A = Math.atan2(dy, dx), k = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), s = dx >= 0 ? -1 : 1;
  return [x0 + Math.cos(A + s * k) * a, y0 + Math.sin(A + s * k) * a];
}
// De noche la caparazón de los escorpiones de verdad brilla verde azulada con la luz de la luna. Acá, apenas: alcanza para verlos sobre la arena oscura.
const glow = P => Object.fromEntries(Object.entries(P).map(([k, h]) => [k, k === 'rim' || k === 'eye' ? h : '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.5 + [150, 255, 225][n] * 0.5).toString(16).padStart(2, '0')).join('')]));
const ADULT_N = glow(ADULT), KID_N = glow(KID);
export function scorpionBody(c, s, t, o) {
  const dt = clamp(s.dt, 0, 0.05), C = o?.night ? (c.young ? KID_N : ADULT_N) : c.young ? KID : ADULT, tick = c._now ?? 0, whip = c.stingT != null && tick - c.stingT < 12;
  const guard = c.s === 'rear', run = c.s === 'dash', dance = c.s === 'dance', eat = c.s === 'eat', dig = c.s === 'dig', still = c.s === 'under';
  // las patas
  s.trk = (s.trk ?? 0) + (s.step ?? 0);
  if (!s.feet) s.feet = [0, 1].flatMap(near => REST.map((r, i) => ({ near, i, plant: s.trk + r, x: r, lift: 0, air: false, t: 0, from: 0 })));
  const v = Math.abs(s.step ?? 0) / Math.max(dt, 0.001); s.pace = (s.pace ?? 0) + (v - (s.pace ?? 0)) * Math.min(1, dt * 8);
  const haste = Math.max(0.05, 0.14 - s.pace * 0.003), lead = Math.min(5, 1.1 + s.pace * 0.09), group = F => (F.i + F.near) & 1, busy = g => s.feet.some(F => F.air && group(F) === g);
  for (const F of s.feet) {
    const want = s.trk + REST[F.i] + (F.near ? 0 : 2.6);
    if (Math.abs(F.plant - want) > 14) { F.plant = want; F.air = false; }    // apareció en otro lado
    if (!F.air) F.plant = clamp(F.plant, want - 4, want + 4);
    if (F.air) {
      F.t += dt / haste; const k = Math.min(1, F.t); F.x = F.from + (want + lead - F.from) * k * k * (3 - 2 * k) - s.trk; F.lift = Math.sin(Math.PI * k) * 1.7;
      if (k >= 1) { F.air = false; F.plant = F.x + s.trk; F.lift = 0; }
    } else { F.x = F.plant - s.trk; if (Math.abs(F.plant - want) > 1.4 && !busy(1 - group(F))) { F.air = true; F.t = 0; F.from = F.plant; } }
  }
  // la cola, con resorte
  const mode = whip ? 'whip' : guard ? 'up' : still ? 'ball' : run ? 'low' : 'rest', [a1, b1] = HOLD[mode], sway = Math.sin(t * (guard ? 5 : 1.3) + s.ph * 6) * (guard ? 0.05 : 0.025), kk = Math.min(1, dt * (whip ? 40 : 9));
  s.ta = (s.ta ?? a1) + (a1 - (s.ta ?? a1)) * kk; s.tb = (s.tb ?? b1) + (b1 + sway - (s.tb ?? b1)) * kk;
  // las pinzas
  const h = [[16.6, -9.4], [16, -3.6]], open = [0, 0], snap = now(s, 'snap', t, 3, 9, 0.4) >= 0;
  if (guard || run) { h[0] = [14.6, -12]; h[1] = [15.6, -7]; open[0] = open[1] = guard && Math.sin(t * 9) < -0.4 ? 0 : 1; }
  else if (dance) { h[0] = [17, -7.4]; h[1] = [16.4, -4.6]; }
  else if (eat) { const k = frac(t / 1.1 + s.q); h[k < 0.5 ? 0 : 1] = [11 + Math.abs(Math.sin(k * Math.PI * 2)) * 3, -3]; }
  else if (dig) { const k = Math.sin(t * 9); h[0] = [13.6 + k * 1.8, -2 - Math.max(0, k)]; h[1] = [13.6 - k * 1.8, -1.6 - Math.max(0, -k)]; }
  else { h[0][1] += Math.sin(t * 1.7 + s.q * 6) * 0.6; h[1][1] += Math.sin(t * 1.4 + s.ph * 6) * 0.5; if (snap) open[1] = 1; }
  s.h = s.h ?? h.map(p => [...p]); for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) s.h[k][j] += (h[k][j] - s.h[k][j]) * Math.min(1, dt * 14);
  const by = still ? 1 : guard ? -0.7 : dig ? 0.4 : 0, fat = c.preg != null ? 0.7 : c.sex === 'F' ? 0.3 : 0, kids = c.young ? 0 : Math.min(6, c.kids ?? 0), wig = kids ? Math.floor(t * 1.5) % 4 : 0;
  s.yy = (s.yy ?? by) + (by - (s.yy ?? by)) * Math.min(1, dt * 10);
  const y0 = Math.round(s.yy * 2) / 2, W = 56, H = 36, ox = 27, oy = 32, r1 = n => Math.round(n * 2) / 2;
  const segs = [], P = [-8, -5.8 + y0]; let a = Math.PI + s.ta;            // sale para atrás y se va cerrando sobre el lomo
  for (let k = 0; k < 5; k++) { const L = 3.2 + k * 0.34; P[0] += Math.cos(a) * L; P[1] += Math.sin(a) * L; segs.push([r1(P[0]), r1(P[1])]); a += s.tb; }
  const tip = [P[0] + Math.cos(a) * 2.4, P[1] + Math.sin(a) * 2.4], end = [tip[0] + Math.cos(a + 0.5) * 2.8, tip[1] + Math.sin(a + 0.5) * 2.8];
  const key = [c.young ? 'k' : 'a', y0, fat, kids, wig, open, eat && c.ate, segs, r1(tip[0]), r1(tip[1]), s.h.map(p => p.map(r1)), s.feet.map(F => [Math.round(F.x), Math.round(F.lift)]), blink(s, t, 4, 9) ? 1 : 0].join('|');
  const img = bake(s, key, W, H, () => {
    const leg = F => {
      const x0 = ox + HIP[F.i] + (F.near ? 0 : 0.8), yy = oy - 4.4 + y0, x1 = ox + F.x, y1 = oy - (F.near ? 0.5 : 2) - F.lift, back = F.i === 0 || F.i === 3 ? 0.9 : 0, [kx, ky] = knee(x0, yy, x1, y1, 2.9 + back * 1.6, 5 + back * 2.4);
      line(x0, yy, kx, ky, F.near ? C.leg : C.legD, 1); line(kx, ky, x1, y1, F.near ? C.legD : C.legD, 1);
    };
    const arm = k => {
      const [hx, hy] = s.h[k], x0 = ox + 6.4, yy = oy - 5 + y0, x1 = ox + hx, y1 = oy + hy + y0 * 0.5, near = k === 1, [kx, ky] = knee(x0, yy, x1 - 1.4, y1, 4.4, 4.8);
      line(x0, yy, kx, ky, near ? C.leg : C.legD, 1); line(kx, ky, x1 - 1, y1, near ? C.leg : C.legD, 1);
      voval(x1, y1, 2.4, 1.6, { base: near ? C.claw : C.tail, back: near ? C.clawL : C.claw, belly: C.legD, bellyAt: 0.6 });
      line(x1 + 1.6, y1 - 1, x1 + 5, y1 - 1.6 - open[k] * 1.6, near ? C.claw : C.legD, 1); line(x1 + 1.6, y1 + 1, x1 + 4.8, y1 + 1.4 + open[k], C.legD, 1); px(Math.round(x1 + 5), Math.round(y1 - 1.6 - open[k] * 1.6), C.tip); px(Math.round(x1 + 5), Math.round(y1 + 1.4 + open[k]), C.tip);
    };
    for (const F of s.feet) if (!F.near) leg(F);
    arm(0);
    let q = [-7.6, -5.6 + y0];                                               // la cola, de la base a la punta
    segs.forEach(([x, y], k) => { const mx = (q[0] + x) / 2, my = (q[1] + y) / 2, L = Math.abs(x - q[0]) > Math.abs(y - q[1]); voval(ox + mx, oy + my, L ? 2 : 1.25, L ? 1.25 : 2, { base: C.tail, back: C.tailL, belly: C.legD, bellyAt: 0.55 }); q = [x, y]; });
    voval(ox + tip[0], oy + tip[1], 1.9, 1.7, { base: C.tail, back: C.tailL, belly: C.tip, bellyAt: 0.5 }); line(ox + tip[0] + Math.cos(a) * 1.4, oy + tip[1] + Math.sin(a) * 1.4, ox + end[0], oy + end[1], C.sting, 1);
    voval(ox - 2.6, oy - 5.4 + y0, 6.2, 2.5 + fat, { base: C.back, back: C.body, belly: C.belly, backAt: -0.75, bellyAt: 0.45 });   // el lomo, en placas
    for (const x of [-7, -5, -3, -1]) R(ox + x, Math.round(oy - 7 + y0 - fat * 0.5), 1, 2, C.rim);
    voval(ox + 5, oy - 5.2 + y0, 3.4, 2.3, { base: C.body, back: C.back, belly: C.belly, backAt: -0.2, bellyAt: 0.5 });    // la cabeza, soldada al pecho
    px(ox + 5, Math.round(oy - 7 + y0), C.eye); px(ox + 7, Math.round(oy - 5.4 + y0), C.eye);                             // los ojos: dos arriba y otros adelante, chiquitos
    for (let k = 0; k < kids; k++) { const x = ox - 7 + k * 2.1 + (k === wig ? 1 : 0), y = oy - 9.4 + y0 - fat - (k % 2 ? 1.2 : 0) + Math.abs(k - 2.5) * 0.25; R(Math.round(x), Math.round(y), 3, 2, '#f1e8d0'); px(Math.round(x), Math.round(y) + 1, '#c9b78e'); px(Math.round(x) + 2, Math.round(y), '#fffaf0'); }   // las crías
    for (const F of s.feet) if (F.near) leg(F);
    if (eat) R(ox + 10, Math.round(oy - 4 + y0), 2, 2, c.ate === 'hopper' || c.ate === 'caterpillar' ? '#7aa03c' : '#3a2c22');   // el bocado
    arm(1);
  }, C.rim);
  return { img, ax: ox, ay: oy };
}
