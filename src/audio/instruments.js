// Los instrumentos de la música, también calculados: cuerda pulsada, kalimba, flauta de caña, cuerdas suaves, campanita,
// piano apagado y tambores. Cada nota se fabrica una vez y se guarda.
import { SR, dice, hiss, strike, mix, env, spread, Biquad } from './dsp.js';
const TAU = Math.PI * 2;
const parts = (dur, f, P, atk = 0.004) => {                               // suma de armónicos, cada uno se apaga a su ritmo: [veces, segundos, fuerza]
  const n = Math.ceil(dur * SR), out = new Float32Array(n);
  for (const [m, d, g] of P) { const w = TAU * f * m / SR; if (f * m > SR * 0.45) continue; const c = 2 * Math.cos(w), k = Math.exp(-3 / (d * SR)); let a = 0, b = -Math.sin(w), e = g; for (let i = 0; i < n; i++) { const y = c * a - b; b = a; a = y; out[i] += y * e; e *= k; } }
  const at = Math.floor(atk * SR); for (let i = 0; i < at; i++) out[i] *= i / at;
  const s = Math.floor(n * 0.85); for (let i = s; i < n; i++) out[i] *= (n - i) / (n - s);
  return out;
};
const I = {
  kalimba: (f, r) => mix([[0, parts(2.2, f, [[1, 1.5, 0.8], [2.01, 0.5, 0.1], [5.4, 0.16, 0.13], [8.9, 0.06, 0.05]])], [0, hiss({ dur: 0.03, amp: env(0.03, 0.002, 0.025), bands: [[1900, 1, 1]] }, r), 0.09]]),
  piano: f => parts(4, f, [[1, 2.6, 0.7], [2.002, 1.8, 0.28], [3.006, 1.2, 0.12], [4.01, 0.8, 0.06], [5.02, 0.5, 0.03], [1.003, 2.4, 0.3]], 0.008),
  bell: f => parts(4.5, f, [[1, 3.2, 0.6], [2.76, 1.6, 0.16], [5.4, 0.7, 0.07], [0.5, 2.5, 0.12]], 0.006),
  harp(f, r) {                                                            // cuerda pulsada (Karplus-Strong): un soplo de ruido que da vueltas y se va apagando
    const n = Math.ceil(3 * SR), out = new Float32Array(n), D = SR / f - 0.72, M = Math.ceil(D), fr = M - D, line = new Float32Array(M); let p = 0, y1 = 0;   // 0.72: lo que demora el filtro (para que afine)
    for (let i = 0; i < M; i++) { p += ((r() * 2 - 1) - p) * 0.42; line[i] = p; }
    const damp = Math.pow(0.001, 1 / (f * (2.2 + 160 / f))); let k = 0, dc = 0;
    for (let i = 0; i < n; i++) { const x = line[k] * (1 - fr) + line[(k + 1) % M] * fr; y1 = y1 * 0.42 + x * 0.58; line[k] = y1 * damp; k = (k + 1) % M; dc += (x - dc) * 0.002; out[i] = x - dc; }
    const s = Math.floor(n * 0.85); for (let i = s; i < n; i++) out[i] *= (n - i) / (n - s);
    return out;
  },
  flute(f, r) {
    const dur = 2.6, n = Math.ceil(dur * SR), out = new Float32Array(n), b = new Biquad('bp', f * 1.5, 1.2); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, v = Math.sin(TAU * 4.9 * t) * 0.006 * Math.min(1, t * 1.6); ph += TAU * f * (1 + v - 0.03 * Math.exp(-t * 40)) / SR; const a = Math.min(1, t / 0.07) * (1 + v * 14); out[i] = (Math.sin(ph) * 0.75 + Math.sin(ph * 2) * 0.13 + Math.sin(ph * 3) * 0.05 + b.run(r() * 2 - 1) * (0.16 + 0.35 * Math.exp(-t * 28))) * a; }
    return out;
  },
  strings(f, r) {                                                          // tres arcos apenas desafinados entre sí
    const dur = 5.6, n = Math.ceil(dur * SR), out = new Float32Array(n), lp = new Biquad('lp', Math.min(1500, f * 3.2 + 260), 0.6);
    const V = [-0.0035, 0.0004, 0.0038].map(d => ({ d, p: r() * TAU, v: r.in(4.2, 5.6), q: r() * 6 }));
    for (let i = 0; i < n; i++) { const t = i / SR; let y = 0; for (const o of V) { o.p += TAU * f * (1 + o.d + Math.sin(TAU * o.v * t + o.q) * 0.0022) / SR; y += Math.sin(o.p) + 0.5 * Math.sin(2 * o.p) + 0.32 * Math.sin(3 * o.p) + 0.2 * Math.sin(4 * o.p) + 0.12 * Math.sin(5 * o.p); } out[i] = lp.run(y) * 0.2; }
    return out;
  },
};
const DRUM = {
  hand: r => strike({ dur: 0.5, modes: [[92, 0.22, 1], [168, 0.1, 0.4]], bend: 0.35, click: [700, 0.7, 0.02, 0.4] }, r),
  tap: r => strike({ dur: 0.18, modes: [[340, 0.05, 0.7], [620, 0.03, 0.4]], bend: 0.1, click: [2300, 0.8, 0.015, 0.8] }, r),
  shaker: r => hiss({ dur: 0.09, amp: spread(0.09, [0, 1, 0]), bands: [[6400, 0.9, 1]] }, r),
  war: r => strike({ dur: 1.4, modes: [[52, 0.6, 1.3], [81, 0.35, 0.6], [139, 0.15, 0.3]], bend: 0.5, click: [260, 0.6, 0.05, 0.9] }, r),
};
export const isDrum = id => id in DRUM;
export function renderNote(id, midi) {
  const r = dice(midi * 13 + id.length * 101), b = DRUM[id] ? DRUM[id](r) : I[id](440 * 2 ** ((midi - 69) / 12), r);
  let top = 0; for (const x of b) top = Math.max(top, Math.abs(x));
  const k = 0.8 / (top || 1); for (let i = 0; i < b.length; i++) b[i] *= k;
  return b;
}
