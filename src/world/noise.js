import { hash } from '../core/rng.js';

const smooth = t => t * t * (3 - 2 * t);

// Ruido de valor 2D con interpolación suave.
export function valueNoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

// fBm: varias capas de ruido sumadas, cada una el doble de fina y la mitad de fuerte.
export function fbm(x, y, s, octaves) {
  let v = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    v += amp * valueNoise(x * freq, y * freq, s + i * 1013);
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return v / norm;
}
