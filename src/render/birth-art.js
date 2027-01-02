// Cómo se ve un parto (la simulación: world/birth.js y ai/jobs/birth-jobs.js).
// · La cría sale de atrás de la madre, de a empujones: se dibuja detrás de ella y recortada en la línea del anca, así aparece de a poco y
//   nunca se la ve encimada. La del elefante sale desde arriba, con la madre parada, y cae al suelo.
// · Recién salida está mojada (el pelo oscuro y pegado, con restos de la bolsa) y se seca de a poco; debajo queda el suelo mojado.
// · El bebé de la gente va envuelto, en brazos de su madre.
import { halfLong } from '../world/bodies-apart.js';
import { outBy, damp, birthOf } from '../world/birth.js';
import { hash } from '../core/rng.js';

const smooth = u => u * u * (3 - 2 * u);
// Dónde se dibuja la que está saliendo, o null. at: dónde se dibuja la madre. now: el paso, con lo que va del siguiente.
export function emerging(w, e, at, now) {
  const nb = w.get(e, 'Brain')?.nb, m = nb && !nb.hid ? w.get(e, 'Family')?.mother : null;
  if (m == null || nb.egg || !nb.out || now >= nb.at + nb.out || !w.has(m, 'Position')) return null;
  const q = at(m), f = nb.face, u = outBy(nb, now), k = halfLong(w, e), tall = birthOf(w.get(m, 'Species').id).how === 'stand', rump = q.x - f * halfLong(w, m) * (tall ? 0.7 : 0.92);
  const out = tall ? Math.min(1, u / 0.72) : u, fall = tall && u > 0.72 ? (u - 0.72) / 0.28 : 0;
  return { mom: m, line: rump, side: -f, x: rump - f * k * (2 * out - 1), y: q.y, lift: tall ? 0.42 * (1 - fall * fall) : 0, tip: tall ? 0.6 * (1 - fall) : 0, out };
}
// Mojada: el mismo cuadro, más oscuro y con brillos. Se repinta en el lienzo de cada uno, como lo chamuscado (burning.js).
const skins = new WeakMap(), SIDE = 64; let sheen = null;
function gloss() {
  if (sheen) return sheen;
  const c = sheen = document.createElement('canvas'), x = (c.width = c.height = SIDE, c.getContext('2d'));
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const v = hash(i >> 1, j, 71); if (v > 0.93) { x.fillStyle = v > 0.975 ? 'rgba(246,226,220,0.85)' : 'rgba(196,120,112,0.5)'; x.fillRect(i, j, v > 0.96 ? 2 : 1, 1); } }
  return c;
}
export function wetCoat(img, k) {
  if (k <= 0.03) return img;
  let c = skins.get(img); if (!c) skins.set(img, c = document.createElement('canvas'));
  if (c.width !== img.width || c.height !== img.height) { c.width = img.width; c.height = img.height; }
  const x = c.getContext('2d'); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.34 * Math.min(1, k * 1.6); x.fillStyle = '#4a2622'; x.fillRect(0, 0, c.width, c.height);
  if (k > 0.45) { x.globalAlpha = Math.min(1, (k - 0.45) * 2.4); x.drawImage(gloss(), 0, 0); }
  x.globalAlpha = 1; return c;
}
export const wetness = (w, e, now) => { const nb = w.get(e, 'Brain')?.nb; return nb && !nb.hid && !w.has(e, 'Person') ? damp(nb, now) : 0; };
// El suelo mojado, debajo.
export function wetGround(ctx, oval, x, y, r, s, k) { ctx.fillStyle = `rgba(74,42,34,${(0.3 * Math.min(1, k * 1.5)).toFixed(3)})`; oval(ctx, x, y, r, r * 0.3, s); }

// La postura: con cada dolor baja la cabeza y se encoge; la que prueba a pararse levanta primero el anca (los de pezuña).
export function birthPose(act, sp, t, q) {
  if (act === 'strain') {
    const v = (t * 0.42 + q) % 1, p = v < 0.55 ? Math.sin(v / 0.55 * Math.PI) : 0;
    if (sp === 'elephant') return { pose: { h: 0.93 - p * 0.05, f: 0.99, sag: -p * 1.2 }, look: [p * 2, p * 5, p * 0.3], gape: p > 0.6 ? 0.6 : 0, shut: p > 0.7 };
    return { pose: { sag: -p * 1.1, head: [2 + p * 2.4, -1.5 + p * 4.5], snout: 0.15 + p * 0.25 }, look: [0, p * Math.sin(t * 24) * 0.35, 0], gape: p > 0.45 ? 0.55 : 0, shut: p > 0.5 };
  }
  if (act === 'rise') { const p = smooth(Math.min(1, (Math.sin(t * 1.7 + q * 6) + 1) / 2)); return { pose: { h: 0.5 + p * 0.38, f: 0.36 + p * 0.12, head: [3, 2 - p], snout: 0.3 }, look: [Math.sin(t * 9) * 0.5, Math.sin(t * 7) * 0.6, 0] }; }
  if (act === 'wobble') return { pose: { h: 0.93 + Math.sin(t * 7.3 + q) * 0.045, f: 0.92 + Math.sin(t * 6.1 + q * 3) * 0.05, fx: [-1.6, 1.6] }, look: [Math.sin(t * 3) * 0.8, 1 + Math.sin(t * 5) * 0.7, 0] };
  return null;
}

// El bebé envuelto, contra el pecho de su madre. s: lo que mide un punto; pose: de frente, de espaldas o de costado.
const CLOTH = ['#e8dcc0', '#c9d8e0', '#e2c4b4', '#cfd9b4'], WRAPS = new Map();
function wrap(skin, hair, cloth, pick) {
  const key = skin + hair + cloth + pick; let c = WRAPS.get(key); if (c) return c;
  const M = ['  ooooo  ', ' ohhhso  ', 'ohsssscoo', 'ohsesecco', ' osssccco', ' occcccdo', '  oocddo ', '    ooo  '];
  c = document.createElement('canvas'); c.width = 9; c.height = 8; const x = c.getContext('2d'), C = { o: pick ? '#ffd83a' : '#3a2a22', h: hair, s: skin, e: '#2a1c18', c: cloth, d: '#00000000' };
  M.forEach((r, j) => [...r].forEach((k, i) => { if (k === ' ') return; x.fillStyle = k === 'd' ? cloth : C[k]; x.fillRect(i, j, 1, 1); if (k === 'd') { x.fillStyle = 'rgba(60,30,30,0.28)'; x.fillRect(i, j, 1, 1); } }));
  WRAPS.set(key, c); return c;
}
export function drawSwaddled(ctx, x, by, s, { skin, hair, face, back, lying, seed, picked, ms, swim }) {
  const img = wrap(skin, hair, CLOTH[seed % CLOTH.length], picked), rock = Math.round(Math.sin(ms / 700 + seed) * 0.6);
  if (back && !lying && !swim) return;                                              // de espaldas la tapa el cuerpo de la madre
  ctx.save(); ctx.translate(Math.round(x + (lying ? -6 : swim ? -5 : 2.5) * face * s), Math.round(by - (lying ? 7 : (swim ? 21 : 18) + rock) * s)); if (face < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, Math.round(-4.5 * s), 0, 9 * s, 8 * s); ctx.restore();
}
