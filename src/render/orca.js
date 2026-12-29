// La orca en pantalla. Nadando, desde arriba (orcaAbove, en from-above.js), más tapada por el agua cuanto más hondo; al respirar asoman el lomo y la
// aleta y suelta el soplido. Fuera del agua, de costado (orcaDraw, en rig-water.js): parada para mirar, saltando, varada o muerta.
import { orcaAbove } from './from-above.js?v=602';
import { critterRig, putRig } from './critter-rig.js?v=602';
import { hash } from '../core/rng.js';

const blowAt = new WeakMap();
export const grownMale = c => c.sex === 'M' && (c.sz ?? 1) > 0.8;
export function drawOrca(ctx, c, x, y, S, t, timeMs, RIG, picked) {
  const p = S * (c.sz ?? 1) * (grownMale(c) ? 1.12 : 1), face = c.face ?? 1;
  if (c.s === 'spy') return spy(ctx, critterRig(c, 5, 5, 0, timeMs, RIG), c, x, y, p, face, timeMs);
  if (c.aloft || c.s === 'beached') {
    const k = Math.floor(timeMs / 300 + (c.ph ?? 0) * 3) % 4; if (!c.aloft) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(Math.round(x - 26 * p), Math.round(y + 2 * p), Math.round(52 * p), Math.ceil(3 * p)); }
    putRig(ctx, critterRig(c, 5, 5, 0, timeMs, RIG), x, y - (k === 1 ? p : 0), p, face, 0, (k === 0 ? -0.04 : k === 2 ? 0.05 : 0)); return;
  }
  const z = c.rz ?? 0;
  if (c.s === 'breach' && z > 0.04) {                                    // sale de punta y cae de costado
    const u = Math.max(0, Math.min(1, ((c.jp ?? 0) - 0.3) / 0.7)); ctx.fillStyle = 'rgba(12,32,54,0.25)'; ctx.fillRect(Math.round(x - 20 * p), Math.round(y - 2 * p), Math.round(40 * p), Math.ceil(4 * p));
    putRig(ctx, critterRig(c, 5, 5, 0, timeMs, RIG), x, y - z * t, p, face, 0, (u - 0.42) * 1.9);
    ctx.fillStyle = 'rgba(235,246,255,0.85)'; for (let k = 0; k < 16; k++) { const f = hash(k, 1, 3), q = (u * 1.6 + hash(k, 2, 3)) % 1; ctx.fillRect(Math.round(x + (f - 0.5) * 44 * p), Math.round(y - (q * (1 - q) * 60 * f) * p), Math.ceil(2 * p), Math.ceil(2 * p)); }
    return;
  }
  const depth = Math.max(0, c.dp ?? 0), surf = Math.max(0, Math.min(1, (0.16 - depth) / 0.12));
  const r = orcaAbove(c, c.rx, c.ry, timeMs, { U: t / p, pick: picked, tint: Math.min(0.62, 0.16 + depth * 0.75), surf, bull: grownMale(c), fps: RIG.fps }), w = Math.ceil(r.img.width * p), X = v => Math.round(x + v * p), Y = v => Math.round(y + v * p);
  ctx.globalAlpha = picked ? 1 : Math.max(0.62, 1 - depth * 0.45);
  ctx.drawImage(r.img, X(-r.ax), Y(-r.ay), w, w); ctx.globalAlpha = 1;
  if (c.spout != null) puff(ctx, c, X(r.blow[0]), Y(r.blow[1]), p, timeMs);
  if (c.s === 'slap') { const f = timeMs / 170 % 4, q = Math.ceil(2 * p); ctx.fillStyle = 'rgba(235,246,255,0.8)'; for (let k = 0; k < 9; k++) ctx.fillRect(X(r.tail[0] + (k - 4) * 2.6), Y(r.tail[1] - f * 2 - (k % 3) * 2), q, q); }
}
// El soplido: una nubecita sola, baja y tupida (la de la ballena franca se abre en dos).
function puff(ctx, c, x, y, P, timeMs) {
  let b = blowAt.get(c); if (!b || b.at !== c.spout) blowAt.set(c, b = { at: c.spout, ms: b ? timeMs : -1e9 });
  const age = (timeMs - b.ms) / 1000; if (age < 0 || age > 1.8) return;
  const H = 19 * P * Math.min(1, age * 4), a = age < 0.5 ? 0.85 : Math.max(0, 0.85 - (age - 0.5) / 1.5);
  for (let k = 0; k < 34; k++) { const f = hash(k, 3, 7), q = Math.ceil(P * (1 + f * 1.7)); ctx.fillStyle = `rgba(240,246,252,${(a * (1 - f * 0.45)).toFixed(2)})`; ctx.fillRect(Math.round(x + (hash(k, 5, 7) - 0.5) * (3 + f * 9) * P), Math.round(y - f * H), q, q); }
}
// Parada en el agua, con la cabeza y las aletas del pecho afuera. Sube, mira y se hunde derecha.
function spy(ctx, r, c, x, y, P, face, timeMs) {
  const u = c.jp ?? 0, k = u < 0.2 ? u / 0.2 : u > 0.8 ? (1 - u) / 0.2 : 1, out = 27 * k * (2 - k) * P;
  ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x - 40 * P), Math.round(y - 80 * P), Math.round(80 * P), Math.round(80 * P)); ctx.clip();
  ctx.translate(Math.round(x), Math.round(y - out)); if (face < 0) ctx.scale(-1, 1); ctx.rotate(-Math.PI / 2 + 0.1 + Math.sin(timeMs / 800) * 0.05);
  ctx.drawImage(r.img, Math.round(-(r.nose + 1) * P), Math.round(-(r.ay + 1) * P), Math.ceil(r.img.width * P), Math.ceil(r.img.height * P)); ctx.restore();
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(235,246,255,0.85)' : 'rgba(180,214,236,0.65)'; ctx.fillRect(Math.round(x + (i - 4.5) * 3 * P + Math.sin(timeMs / 220 + i) * P), Math.round(y - P + (i % 3) * P), Math.ceil(3 * P), Math.ceil(P)); }
}
