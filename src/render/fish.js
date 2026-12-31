// El pez de costado: el varado, el muerto y el del ícono son todos este mismo dibujo. (El que salta o coletea: fish-leap.js.)
// (Bajo el agua, visto desde arriba, lo pinta swimmers.js.)
import { R, px, line, put, bake, origin } from './rig-kit.js?v=849';
import { tones } from './pixel-light.js?v=849';
import { flesh } from './flesh.js?v=849';

// mojarra, trucha, sardina, caballa y lubina, cada una con su lomo, su costado, su panza y su dibujo
export const FISHES = [
  { back: '#4f6b5c', base: '#a3bfae', belly: '#eef0e4', fin: '#c98f5a', mark: 'bars', dark: '#5f7c6a' },
  { back: '#4c5a34', base: '#a69a5c', belly: '#efe6c8', fin: '#b87a48', mark: 'spots', dark: '#3c4426' },
  { back: '#2f5a8c', base: '#b4cbdc', belly: '#f4f6f4', fin: '#7f9cb4', mark: 'line', dark: '#3f6c9c' },
  { back: '#1f5f74', base: '#8fc0c8', belly: '#f0f4ee', fin: '#d9b84c', mark: 'tiger', dark: '#1d4858' },
  { back: '#4a5862', base: '#aab6ba', belly: '#eceeea', fin: '#74838c', mark: 'line', dark: '#5c6a74' },
  { back: '#47525e', base: '#98a4aa', belly: '#e0552f', fin: '#c83a26', mark: 'spots', dark: '#2c343e' },
  { back: '#7c4a40', base: '#c08468', belly: '#e8c4a4', fin: '#c4604a', mark: 'tiger', dark: '#5e3630', beak: 1, tall: 1.15 },
  { back: '#7c783e', base: '#cfc88c', belly: '#f4f0dc', fin: '#dcb040', mark: 'spots', dark: '#4c4526', beak: 1, tall: 1.3 },
  { back: '#8c7650', base: '#b49c6e', belly: '#c8b48a', fin: '#a08a60', mark: 'spots', dark: '#70593a', tall: 1.35 },
  { back: '#4c3828', base: '#8c6a48', belly: '#c8a880', fin: '#7c5c3c', mark: 'spots', dark: '#34261c', tall: 1.2 },
  { back: '#3f7f78', base: '#e0a040', belly: '#f08a2c', fin: '#d8a844', mark: 'bars', dark: '#2c7080', tall: 1.5 },
  { back: '#3e443e', base: '#7c8270', belly: '#d8d4bc', fin: '#5c6258', mark: 'spots', dark: '#343a34', barbs: 1 },
  { back: '#1f8f98', base: '#5cc8a8', belly: '#f0d080', fin: '#f07aa0', mark: 'tiger', dark: '#f0a04a', beak: 1, tall: 1.15 },
];
// Pinta el pez con el medio del cuerpo en (0, 0). L: largo sin la cola; h: medio alto. o: { arch (curva del cuerpo), flick (la cola),
// flip (panza arriba), dead, sp }. fade: cómo cambia cada color (los muertos se apagan).
export function paintFish(L, h, o = {}) {
  const F = FISHES[o.sp ?? 0] ?? FISHES[0]; h *= F.tall ?? 1;
  const f = o.fade ?? (c => c), C = { back: f(F.back), base: f(F.base), belly: f(F.belly), fin: f(F.fin), dark: f(F.dark) }, s = o.flip ? -1 : 1, n = 8;
  const Y = u => s * ((o.arch ?? 0) * 3 * (1 - u) ** 2 + (u < 0.2 ? (o.flick ?? 0) * (1 - u * 5) : 0)), X = u => -L / 2 + u * L;   // u: 0 cola … 1 boca
  const rad = u => h * Math.max(0.28, Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.92) ** 0.86) ** 0.8);
  // la cola en abanico y las aletas, con sus rayos
  const T = tones(C.fin), tx = X(0) + 0.6, ty = Y(0), tl = Math.max(2, h * 1.25);
  for (let k = -1; k <= 1; k += 0.25) { const m = Math.ceil(tl * 1.6); for (let q = 0; q <= m; q++) { const t = q / m, len = tl * (0.62 + 0.38 * Math.abs(k)); put(tx - t * len, ty + s * (o.flick ?? 0) * t * 0.6 + k * t * tl * 0.95, T[Math.abs(k) === 0.5 || k === 0 ? 2 : 3]); } }
  if (h > 1.6) {
    for (let u = 0.36; u < 0.72; u += 0.7 / L) { const up = h * (0.62 - Math.abs(u - 0.6) * 1.1); for (let q = 0; q <= up; q++) put(X(u) - q * 0.5, Y(u) - s * (rad(u) + q), T[(Math.round(u * L) & 1) ? 2 : 3]); }   // la de arriba
    line(X(0.3), Y(0.3) + s * rad(0.3), X(0.2), Y(0.3) + s * (rad(0.3) + 1), C.fin, 1); line(X(0.52), Y(0.52) + s * rad(0.52), X(0.44), Y(0.52) + s * (rad(0.52) + 0.8), C.fin, 1);
  }
  const S = []; for (let i = 0; i <= n; i++) S.push([X(i / n) + (i === n ? -h * 0.4 : 0), Y(i / n), rad(i / n)]);
  flesh(S, s > 0 ? { base: C.base, back: C.back, belly: C.belly, backAt: -0.35, bellyAt: 0.3 } : { base: C.base, back: C.belly, belly: C.back, backAt: -0.3, bellyAt: 0.35 }, { bias: 0.08 });
  if (h > 1.3) {
    if (F.mark === 'bars') for (const u of [0.32, 0.48, 0.62]) line(X(u), Y(u) - s * rad(u) * 0.8, X(u) + 0.3, Y(u) + s * rad(u) * 0.1, C.dark, 1);
    if (F.mark === 'spots') for (const [u, v] of [[0.25, -0.3], [0.4, -0.6], [0.46, 0], [0.6, -0.4], [0.7, -0.75], [0.33, 0.2]]) px(Math.round(X(u)), Math.round(Y(u) + s * v * h), C.dark);
    if (F.mark === 'tiger') for (let u = 0.2; u < 0.75; u += 3 / L) { px(Math.round(X(u)), Math.round(Y(u) - s * h * 0.75), C.dark); px(Math.round(X(u) + 1), Math.round(Y(u) - s * h * 0.35), C.dark); }
    if (F.mark === 'line') for (let u = 0.14; u < 0.72; u += 1 / L) if (Math.round(u * L) % 4) px(Math.round(X(u)), Math.round(Y(u) - s * 0.1), C.dark);
    const g = 0.7; line(X(g), Y(g) - s * rad(g) * 0.55, X(g) - 0.5, Y(g) + s * rad(g) * 0.5, C.dark, 1);   // la tapa de las branquias
    line(X(0.7), Y(0.7) + s * h * 0.25, X(0.58), Y(0.6) + s * h * 0.6, C.fin, 1);   // la aleta del costado
  }
  if (F.barbs) for (const [dx, dy] of [[2.5, 1.5], [0.5, 2.8]]) line(X(0.98) - 1, Y(1) + s * h * 0.3, X(0.98) + dx, Y(1) + s * (h * 0.3 + dy), C.dark, 1);   // los bigotes del bagre
  if (F.beak && h > 1.6) px(Math.round(X(1) - h * 0.4), Math.round(Y(1)), '#f0e8d0');   // el pico
  const ex = Math.round(X(0.84) - 0.6), ey = Math.round(Y(0.84) - s * h * 0.3 - 0.4);
  if (o.dead) px(ex, ey, '#efeadc'); else { if (h > 1.6) px(ex - 1, ey, '#f0e2a0'); px(ex, ey, '#141018'); }
}
// Lienzo con el pez, guardado: quieto o en unas pocas posturas de la cola. Sirve para el que está fuera del agua.
const KEPT = new Map();
export function fishFrame(sp, L, h, o = {}) {
  const key = [sp, L, h, o.flick ?? 0, o.arch ?? 0, o.flip ? 1 : 0, o.pick ? 1 : 0, o.dead ? 1 : 0].join('|');
  let img = KEPT.get(key);
  if (!img) {
    if (KEPT.size > 300) KEPT.clear();
    const W = Math.ceil(L + h * 3 + 4) | 1, H = Math.ceil(h * 4 + 6 + Math.abs(o.arch ?? 0) * 6) | 1;
    img = bake({ pick: o.pick, t: 0 }, key, W, H, () => { origin((W + h) / 2, H / 2); paintFish(L, h, { ...o, sp }); origin(0, 0); });
    KEPT.set(key, img);
  }
  return img;
}
