// La gente a bordo: cómo va cada uno en su bote y el remo que lleva en las manos.
// Quien va embarcado se mueve porque lo lleva el bote: no camina (rig-human.js no cuenta ese avance como pasos). rideOf dice cómo va:
// · row: sentado, remando. El cuerpo se estira adelante, hunde la pala, tira hacia atrás y la trae de vuelta por el aire;
// · rest: sentado, con el remo cruzado; · sit: sentado sin remo (pesca, o va a vela); · jab: a golpes de remo contra un tiburón;
// · stand: parado en la cubierta, o de pie en el bote con lo que esté haciendo (el arpón, la lanza).
// El remo sale de las manos del cuerpo pintado (canvas.grip): así nunca se mueve por su cuenta. Un bote nuevo a remo: sumalo acá.
import { R, line, bake } from './rig-kit.js?v=880';
import { half } from './plants.js?v=880';

// Medidas en puntos del dibujo de la persona (32 por casilla, los pies en 29): seat, a qué altura va la cadera; water, dónde está el agua; dx, cuánto más atrás del medio se sienta.
const SEATS = { umiak: { seat: 25, water: 34, dx: 0 }, skiff: { seat: 28, water: 37, dx: 0 }, boat: { seat: 25, water: 35, dx: -12 }, raft: { seat: 26, water: 35, dx: -16 } };
const beat = (ms, per, e) => { const u = ms / per + e * 0.618; return u - Math.floor(u); };

export function rideOf(w, e, brain, ms) {
  if (brain?.march && brain.canoe != null) e = brain.canoe;                 // en el bote de guerra reman todos a la vez
  const j = brain?.job; if (j?.type === 'SitLap' && j.sit && !(brain.mad?.z)) return { how: 'sit', seat: 27, lap: true, dx: 0 };   // en el suelo, con las piernas estiradas (ai/unicorn.js)
  if (!brain || brain.over != null || brain.mad?.z) return null;
  if (j?.type === 'WhaleHunt' && j.aboard) return j.row ? { how: 'row', u: beat(ms, 1500, e), ...SEATS.skiff } : { how: 'stand' };
  const b = brain.canoe ?? (j?.type === 'FishBoat' && j.aboard ? j.boat : null), bt = b != null ? w.get(b, 'Boat') : null; if (!bt) return null;
  const S = SEATS[bt.kind]; if (!S) return { how: 'stand' };
  if (bt.oar) return { how: 'jab', u: Math.max(0, Math.sin(ms / 170)), ...S };
  if (j?.act || j?.toss) return { ...S, how: 'stand' };
  if (brain.trade?.lead != null) return { how: 'sit', ...S };            // va con otro que rema (world/refuge.js)
  if (bt.kind !== 'umiak' || j?.phase === 'fish') return { how: 'sit', rod: j?.phase === 'fish', ...S };
  return bt.moving && !brain.march?.turn ? { how: 'row', u: beat(ms, bt.shark ? 950 : 1500, e), ...S } : { how: 'rest', ...S };
}
export const rideKey = r => (r ? r.how + (r.rod ? 'r' : r.lap ? 'l' : '') + Math.round((r.u ?? 0) * 24) + ',' + (r.seat ?? '') : '');

// El cuerpo en cada momento de la remada: inclinación, y desde el hombro, la mano de arriba (top) y hacia dónde apunta el remo (a). La de abajo agarra a LOW puntos.
const LOW = 5.5, ease = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
export function stroke(r) {
  if (r.how === 'jab') return { lean: 1 + Math.round(r.u * 2), top: [1 + r.u * 2, 3], a: 0.05 + r.u * 0.6, len: 21 };
  if (r.how !== 'row') return { lean: 0, top: [1, 4], a: 0.42, len: 19 };
  const pull = r.u < 0.55, k = ease(pull ? r.u / 0.55 : 1 - (r.u - 0.55) / 0.45), up = pull ? 0 : Math.sin((r.u - 0.55) / 0.45 * Math.PI) * 4;   // k: 0 adelante, 1 atrás; up: la pala por el aire
  return { lean: mix(3, -1, k), top: [mix(3, 1.5, k), 1 - up * 0.5], a: mix(1.02, 1.98, k), len: 19 - up * 0.6, dry: up > 1.2 };
}
export const gripAt = (r, shX, shY) => { const s = stroke(r), x = shX + s.top[0], y = shY + s.top[1], c = Math.cos(s.a), n = Math.sin(s.a); return { top: [x, y], low: [x + c * LOW, y + n * LOW], tip: [x + c * s.len, y + n * s.len], dry: !!s.dry }; };

// El remo solo, con las dos manos encima, en un lienzo con lugar alrededor (PX a los costados, PY abajo). Se pinta por delante del costado del bote.
const PX = 16, PY = 12, OARS = new Map();
function oarArt(g, far) {
  const n = v => v.map(Math.round), T = n(g.top), L = n(g.low), P = n(g.tip), key = [T, L, P, g.skin, g.pick ? 1 : 0, far ? 1 : 0].join('|'); let c = OARS.get(key); if (c) return c;
  if (OARS.size > 600) OARS.clear();
  const s = { t: 0, pick: g.pick, fps: 1000 }, k = 0.7, mx = T[0] + (P[0] - T[0]) * k, my = T[1] + (P[1] - T[1]) * k;
  c = bake(s, key, 32 + PX * 2, 32 + PY, () => {
    const A = (x0, y0, x1, y1, col, w) => line(x0 + PX, y0, x1 + PX, y1, col, w);
    A(T[0], T[1], P[0], P[1], '#8a5a34', 1); A(mx, my, P[0], P[1], '#a67c52', 3); A(mx, my, P[0], P[1], '#c89a66', 1);
    for (const [x, y] of [T, L]) { R(x - 1 + PX, y - 1, 2, 2, g.skin[0]); R(x - 1 + PX, y - 1, 2, 1, g.skin[1]); }
  });
  if (far) c = half(c); OARS.set(key, c); return c;
}
// El que va sentado con otro vuelve a pintar el costado del bote por delante suyo: el remo del que rema se repite encima.
const HELD = new Map();
export function holdOar(boat, ms, args) { if (HELD.size > 40) HELD.clear(); const h = HELD.get(boat); if (h?.ms === ms) h.all.push(args); else HELD.set(boat, { ms, all: [args] }); }
export function againOar(ctx, boat, ms) { const h = HELD.get(boat); if (h?.ms === ms) for (const a of h.all) drawOar(ctx, ...a); }
// x, by: el medio y los pies de la persona; u: cuánto mide un punto de su dibujo; water: la fila donde empieza el agua. Lo que está hundido se ve apagado.
export function drawOar(ctx, g, x, by, u, face, water, far) {
  const c = oarArt(g, far), q = far ? 2 : 1, w = c.width, row = Math.min(c.height, Math.round((water + 1) / q)), U = u * q;
  ctx.save(); ctx.translate(x, by); if (face < 0) ctx.scale(-1, 1);
  const X = -(16 + PX) * u - U / q, Y = -32 * u - U / q, a = ctx.globalAlpha;
  ctx.drawImage(c, 0, 0, w, row, X, Y, w * U, row * U);
  if (row < c.height) { ctx.globalAlpha = a * 0.3; ctx.drawImage(c, 0, row, w, c.height - row, X, Y + row * U, w * U, (c.height - row) * U); }
  if (!g.dry && g.tip[1] > water) { ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#e6f2fc'; const at = (g.tip[0] - 16) * u, y = (water - 32) * u; ctx.fillRect(at - 4 * u, y, 3 * u, u); ctx.fillRect(at + 2 * u, y, 4 * u, u); ctx.fillRect(at - u, y + u, 4 * u, u); }   // la espuma donde entra
  ctx.restore();
}
