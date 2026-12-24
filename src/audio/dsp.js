// Las herramientas con que se fabrica cada sonido del juego: nada viene grabado, todo se calcula (así cada individuo
// tiene su propia voz, el juego no pesa más y no hay licencias de nadie). Son cuentas puras, sin navegador: corren en un
// hilo aparte (worker.js) y también en Node (herramientas/escuchar.mjs).
//
// La voz se arma como en un cuerpo de verdad: las cuerdas vocales zumban (fuente) y la garganta y la boca realzan ciertos
// tonos (formantes). Un animal grande tiene cuerdas más lentas y una garganta más larga: suena más grave por las dos cosas.
export const SR = 32000;
const TAU = Math.PI * 2;

export function dice(seed) {                                            // azar con semilla: el mismo individuo suena siempre igual
  let a = (seed * 2654435761) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.in = (a, b) => a + (b - a) * r();
  r.pick = l => l[Math.floor(r() * l.length)];
  return r;
}
// Una curva por puntos [[t, v], ...] (t en segundos), o un número fijo.
export function curve(c) {
  if (typeof c === 'number') return () => c;
  let i = 0;
  return t => {
    if (t <= c[0][0]) return c[0][1];
    if (t < c[i][0]) i = 0;
    while (i < c.length - 1 && c[i + 1][0] <= t) i++;
    if (i >= c.length - 1) return c[c.length - 1][1];
    const [t0, a] = c[i], [t1, b] = c[i + 1], u = (t - t0) / (t1 - t0);
    return a + (b - a) * u * u * (3 - 2 * u);
  };
}
// Puntos repartidos parejo en `dur` segundos.
export const spread = (dur, vals) => vals.map((v, i) => [dur * i / (vals.length - 1), v]);
// Ataque y caída.
export const env = (dur, a = 0.02, r = 0.08, top = 1, end = 0.8) => [[0, 0], [a, top], [Math.max(a + 0.001, dur - r), end], [dur, 0]];

// Un filtro de dos polos (RBJ). kind: 'bp' (realza una banda), 'lp', 'hp'.
export class Biquad {
  constructor(kind, f, q = 0.707) { this.kind = kind; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(f, q); }
  set(f, q) {
    const w = TAU * Math.min(0.47, Math.max(0.0004, f / SR)), s = Math.sin(w), c = Math.cos(w), al = s / (2 * q), a0 = 1 + al;
    if (this.kind === 'bp') { this.b0 = al / a0; this.b1 = 0; this.b2 = -al / a0; }
    else if (this.kind === 'lp') { this.b0 = (1 - c) / 2 / a0; this.b1 = (1 - c) / a0; this.b2 = this.b0; }
    else { this.b0 = (1 + c) / 2 / a0; this.b1 = -(1 + c) / a0; this.b2 = this.b0; }
    this.a1 = -2 * c / a0; this.a2 = (1 - al) / a0;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = Math.abs(y) < 1e-20 ? 0 : y; return y;
  }
}
const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };

// Una voz. o: { dur, f0, amp, formants: [[Hz, ancho, fuerza], ...] (Hz: número o curva), tilt: brillo de la fuente (Hz),
//   breath: aire (0-1 o curva), rough: aspereza (0-1), jitter, trem: [Hz, hondura], vib: [Hz, hondura], direct, sub }
export function voice(o, r) {
  const n = Math.ceil(o.dur * SR), out = new Float32Array(n);
  const f0 = curve(o.f0), amp = curve(o.amp ?? env(o.dur)), breath = curve(o.breath ?? 0.05), rough = curve(o.rough ?? 0);
  const F = (o.formants ?? []).map(([f, bw, g]) => ({ f: curve(f), bw, g: curve(g), b: new Biquad('bp', 500, 5), k: 0 }));
  const jit = o.jitter ?? 0.012, [th, td] = o.trem ?? [0, 0], [vh, vd] = o.vib ?? [0, 0], direct = o.direct ?? (F.length ? 0.06 : 1);
  const lpk = 1 - Math.exp(-TAU * (o.tilt ?? 1800) / SR), lpk2 = 1 - Math.exp(-TAU * Math.min(12000, (o.tilt ?? 1800) * 3) / SR), hp = new Biquad('hp', o.low ?? 60, 0.7);
  let ph = r(), lp = 0, lp2 = 0, per = 1, shim = 1, odd = false, f = 100, a = 0, br = 0, ro = 0, drift = 0;
  const vp = r() * TAU, tp = r() * TAU;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 32 === 0) {
      drift += (r() - 0.5) * 0.004 - drift * 0.02;
      f = Math.max(20, f0(t) * (1 + vd * Math.sin(TAU * vh * t + vp) + drift)); a = amp(t); br = breath(t); ro = rough(t);
      if (td) a *= 1 - td * (0.5 + 0.5 * Math.sin(TAU * th * t + tp));
      for (const q of F) { const c = q.f(t); q.b.set(c, c / q.bw); q.k = q.g(t); }
    }
    const dt = f * per / SR;
    ph += dt;
    if (ph >= 1) { ph -= 1; odd = !odd; per = 1 + (r() - 0.5) * 2 * (jit + ro * 0.16); shim = 1 - (odd ? ro * 0.55 : 0) - r() * (0.06 + ro * 0.35); }
    const saw = 1 - 2 * ph + blep(ph, dt), nz = r() * 2 - 1;
    lp += (saw * shim - lp) * lpk; lp2 += (lp - lp2) * lpk2;
    const src = lp2 * (1 - br * 0.6) + nz * br * (0.35 + 0.65 * (1 - ph)) * 0.6;
    let y = src * direct;
    for (const q of F) y += q.b.run(src) * q.k;
    out[i] = hp.run(y) * a;
  }
  return out;
}
// Un silbido o canto casi puro (aves, ballena, grillo): seno con algunos armónicos. am: [Hz, hondura] lo corta en pulsos.
export function tone(o, r) {
  const n = Math.ceil(o.dur * SR), out = new Float32Array(n), f0 = curve(o.f0), amp = curve(o.amp ?? env(o.dur)), H = o.harm ?? [1];
  const [vh, vd] = o.vib ?? [0, 0], [ah, ad] = o.am ?? [0, 0], fuzz = o.fuzz ?? 0, vp = r() * TAU;
  let ph = 0, f = 0, a = 0, wob = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 16 === 0) { wob += (r() - 0.5) * fuzz - wob * 0.1; f = f0(t) * (1 + vd * Math.sin(TAU * vh * t + vp) + wob); a = amp(t); if (ad) a *= 1 - ad * (0.5 - 0.5 * Math.cos(TAU * ah * t)); }
    ph += TAU * f / SR; if (ph > TAU) ph -= TAU;
    let y = 0; for (let k = 0; k < H.length; k++) if (H[k] && f * (k + 1) < SR * 0.46) y += H[k] * Math.sin(ph * (k + 1));
    out[i] = y * a * (1 - (o.air ?? 0) * r());
  }
  return out;
}
// Aire, agua, roce: ruido por una o más bandas. bands: [[Hz, q, fuerza], ...]
export function hiss(o, r) {
  const n = Math.ceil(o.dur * SR), out = new Float32Array(n), amp = curve(o.amp ?? env(o.dur));
  const B = (o.bands ?? [[2000, 0.7, 1]]).map(([f, q, g]) => ({ f: curve(f), q: curve(q), g: curve(g), b: new Biquad(o.kind ?? 'bp', 1000, 1), k: 0 }));
  let a = 0, brown = 0; const br = o.brown ?? 0;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) { const t = i / SR; a = amp(t); for (const q of B) { q.b.set(q.f(t), q.q(t)); q.k = q.g(t); } }
    const w = r() * 2 - 1; brown = brown * 0.985 + w * 0.12;
    const x = w * (1 - br) + brown * br; let y = 0;
    for (const q of B) y += q.b.run(x) * q.k;
    out[i] = y * a;
  }
  return out;
}
// Un golpe: modos que se apagan (madera, piedra, metal, cuero). modes: [[Hz, segundos, fuerza], ...], bend: el tono cae al principio.
export function strike(o, r) {
  const dur = o.dur ?? 0.4, n = Math.ceil(dur * SR), out = new Float32Array(n);
  for (const [f, d, g] of o.modes) {
    const p = r() * 0.5, ff = f * r.in(0.985, 1.015), be = o.bend ?? 0; let ph = p;
    for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * ff * (1 + be * Math.exp(-t * 45)) / SR; out[i] += Math.sin(ph) * g * Math.exp(-t / d * 3) * Math.min(1, t * 1500); }
  }
  if (o.click) { const [f, q, d, g] = o.click, b = new Biquad('bp', f, q); for (let i = 0; i < n; i++) out[i] += b.run(r() * 2 - 1) * g * Math.exp(-i / SR / d * 3); }
  const end = Math.floor(n * 0.9); for (let i = end; i < n; i++) out[i] *= (n - i) / (n - end);
  return out;
}
// Junta piezas: [[segundo, sonido, fuerza], ...]
export function mix(parts) {
  let n = 0; for (const [t, b] of parts) n = Math.max(n, Math.ceil(t * SR) + b.length);
  const out = new Float32Array(n);
  for (const [t, b, g = 1] of parts) { const s = Math.floor(t * SR); for (let i = 0; i < b.length; i++) out[s + i] += b[i] * g; }
  return out;
}
// Lleva el sonido a una fuerza pareja (por lo que se oye, no por el pico), sin saturar.
export function level(b, rms = 0.16, peak = 0.92) {
  let top = 0, sum = 0, cnt = 0, w = 0, best = 0; const win = Math.floor(SR * 0.05);
  for (let i = 0; i < b.length; i++) { if (!Number.isFinite(b[i])) b[i] = 0; top = Math.max(top, Math.abs(b[i])); sum += b[i] * b[i]; if (++w === win) { best = Math.max(best, sum / win); sum = 0; w = 0; cnt++; } }
  if (!cnt) best = sum / Math.max(1, w);
  const k = Math.min(peak / (top || 1), rms / (Math.sqrt(best) || 1));
  for (let i = 0; i < b.length; i++) b[i] *= k;
  return b;
}
// Hace que un ruido pueda repetirse sin que se note la costura: el final se funde con el principio.
export function loop(b, fade = 1) {
  const f = Math.floor(fade * SR), n = b.length - f, out = b.slice(0, n);
  for (let i = 0; i < f; i++) { const u = i / f; out[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); }
  return out;
}
export function filter(b, kind, f, q) { const q2 = new Biquad(kind, f, q); for (let i = 0; i < b.length; i++) b[i] = q2.run(b[i]); return b; }
