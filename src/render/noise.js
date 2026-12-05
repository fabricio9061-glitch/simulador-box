// Ayudas de dibujo compartidas: tramado Bayer 4x4, ruido suave y mezcla de casillas vecinas.
import { hash } from '../core/rng.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
export const bayer = (X, Y) => BAYER[(Y & 3) * 4 + (X & 3)];

// Ruido suave (interpolado entre puntos de una grilla): manchas y vetas sin aspecto de "estática".
export function vnoise(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
// Valor de una casilla mezclado con las vecinas en el punto (fx, fy) medido en casillas.
export function bilerp(grid, fx, fy, f) {
  const W = grid.w, H = grid.h;
  fx = Math.max(0, Math.min(W - 1.001, fx - 0.5)); fy = Math.max(0, Math.min(H - 1.001, fy - 0.5));
  const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = y0 * W + x0;
  return (f(i) * (1 - ax) + f(i + 1) * ax) * (1 - ay) + (f(i + W) * (1 - ax) + f(i + W + 1) * ax) * ay;
}
// Lo mismo sobre un arreglo plano de W x H.
export function lerpArr(a, W, H, fx, fy) {
  fx = Math.max(0, Math.min(W - 1.001, fx - 0.5)); fy = Math.max(0, Math.min(H - 1.001, fy - 0.5));
  const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = y0 * W + x0;
  return (a[i] * (1 - ax) + a[i + 1] * ax) * (1 - ay) + (a[i + W] * (1 - ax) + a[i + W + 1] * ax) * ay;
}
