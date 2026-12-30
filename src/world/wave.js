// La gran ola (pestaña Divinidad): un maremoto en la costa que se tocó. Vive en grid.wave poco más de un minuto y no se guarda: si se abre
// una partida guardada en el medio, el mar ya volvió a su lugar.
// Como en la realidad: primero el mar se retira y deja el fondo al aire, con los peces coleteando; después entra varias veces (la segunda
// es la más alta), sube por lo bajo y se frena cuesta arriba, y entre una y otra se vuelve arrastrando lo que encuentra.
// Acá está la cuenta del agua. A quién alcanza y qué rompe: wave-hits.js. Quién la presiente y qué hace: wave-mind.js. El dibujo: render/wave.js.
// · f: cada casilla cerca de esa costa tiene un número. En tierra, cuánto le cuesta al agua llegar (más, cuesta arriba); en el mar, menos la
//   distancia a la orilla. · tap: con cuánta fuerza le toca, que se apaga hacia los costados. · levelAt(t): hasta dónde está el mar en ese momento.
//   Hay agua donde levelAt * tap > f: la misma cuenta sirve para el mar que se retira y para el que entra.
// · Las casillas del fondo que quedan al aire tienen grid.lakeWet en 0, así todos saben solos que ahí no hay agua. Las de tierra tapadas van en grid.surge.
import { MinHeap } from '../core/heap.js';
import { isleTile } from './ice-isle.js';

export const REACH = 13, COAST = 17, OUT = 6, SEA = 18;                    // hasta dónde entra, media costa que toma, cuánto se retira y desde dónde se la ve venir (casillas)
// El nivel del mar, momento por momento (ticks): en el medio va parejo al entrar y suave al volver.
const KEYS = [[0, 0], [80, -OUT], [185, -OUT], [255, 8], [280, 7.6], [375, -4], [405, -4], [492, REACH], [522, REACH - 0.4], [640, -2], [662, -2], [700, 5], [718, 4.8], [790, 0]];
export const LONG = 790, FRONT = 185;                                     // cuánto dura, y cuándo llega la primera
const SURGES = [[185, 280], [405, 522], [662, 718]], SPEED = 0.19;        // cada entrada: cuándo empieza y cuándo afloja; y a cuánto se acerca desde mar adentro
export function levelAt(t) {
  if (t <= 0 || t >= LONG) return 0;
  let k = 1; while (KEYS[k][0] < t) k++;
  const [t0, a] = KEYS[k - 1], [t1, b] = KEYS[k], u = (t - t0) / (t1 - t0);
  return a + (b - a) * (b > a + 2 ? 1 - (1 - u) ** 1.35 : u * u * (3 - 2 * u));
}
export const surgeNow = t => SURGES.findIndex(([a, b]) => t >= a && t <= b);   // qué entrada es (-1: se está retirando)
// Dónde está la cresta de la ola que viene (en la medida de f), o null si no viene ninguna.
export function crestAt(t) {
  for (const [a, b] of SURGES) if (t <= b) { if (t >= a) return levelAt(t); const c = levelAt(a) - (a - t) * SPEED; return c > -SEA ? c : null; }
  return null;
}

const isSea = (grid, i) => { const L = grid.lakeId?.[i] ?? -1; return L >= 0 && !!grid.lakes[L].sea; };
const landy = (grid, i) => (grid.lakeId?.[i] ?? -1) < 0 || !grid.lakes[grid.lakeId[i]].sea ? !isleTile(grid.map, i) : false;
// La casilla de costa más cercana a ese lugar: tierra pegada al mar. null si queda lejos.
export function coastNear(grid, x, y, r = 24) {
  const W = grid.w, cx = Math.floor(x), cy = Math.floor(y); let best = null, bd = r;
  for (let ty = Math.max(1, cy - r); ty <= Math.min(grid.h - 2, cy + r); ty++) for (let tx = Math.max(1, cx - r); tx <= Math.min(W - 2, cx + r); tx++) {
    const d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y), i = ty * W + tx; if (d >= bd || !landy(grid, i)) continue;
    let sea = 0; for (const j of [i - 1, i + 1, i - W, i + W]) if (isSea(grid, j)) sea++;
    if (sea && openSea(grid, tx, ty)) { bd = d; best = [tx, ty]; }
  }
  return best;
}
const openSea = (grid, x, y) => { let n = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (grid.inside(x + a, y + b) && isSea(grid, (y + b) * grid.w + x + a)) n++; return n >= 8; };   // (una entradita de dos casillas no es mar para una ola)

// En el simulador de peleas el campo queda lejos de la orilla: ahí la ola sale de la costa más cercana y entra hasta donde se tocó (far: cuántas veces más lejos).
export function startWave(grid, x, y, tick, rng = Math.random) {
  if (grid.wave) return 'ya';
  const at = coastNear(grid, x, y, grid.arena ? Math.max(grid.w, grid.h) : 24); if (!at) return null;
  const far = grid.arena ? Math.max(1, Math.min(3.2, (Math.hypot(at[0] - x, at[1] - y) + 5) / (REACH - 3))) : 1, HALF = COAST * Math.min(2, far);
  for (const L of [grid.critters, grid.bugs]) for (const o of L ?? []) o.washed = 0;   // el que se guardó flotando en otra ola
  const [cx, cy] = at, W = grid.w, H = grid.h, pad = Math.ceil(HALF + SEA), x0 = Math.max(0, cx - pad), y0 = Math.max(0, cy - pad), x1 = Math.min(W - 1, cx + pad), y1 = Math.min(H - 1, cy + pad), w = x1 - x0 + 1, h = y1 - y0 + 1;
  const f = new Float32Array(w * h).fill(NaN), tap = new Float32Array(w * h), seed = Math.floor(rng() * 9999), el = grid.map.elev, land = [], bed = [];
  const at0 = k => (y0 + ((k / w) | 0)) * W + x0 + k % w, spread = (X, Y) => { const d = Math.hypot(X - cx, Y - cy) / HALF; return d >= 1 ? 0 : Math.cos(d * Math.PI / 2) ** 0.55 * (0.9 + 0.1 * Math.sin(X * 0.9 + seed) * Math.cos(Y * 0.8 + seed)); };
  const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]];
  const run = (dry, most) => {                                            // desde la orilla, tierra adentro o mar adentro
    const q = new MinHeap(), done = new Uint8Array(w * h), cost = new Float32Array(w * h).fill(1e9), from = new Float32Array(w * h);
    for (let k = 0; k < w * h; k++) {
      const i = at0(k), X = i % W, Y = (i / W) | 0; if (isSea(grid, i) === dry || (dry && !landy(grid, i))) continue;
      const s = spread(X, Y); if (!s) continue;
      for (const [a, b] of N8.slice(0, 4)) if (grid.inside(X + a, Y + b) && isSea(grid, (Y + b) * W + X + a) === dry) { cost[k] = 0.5; from[k] = s; q.push(k, 0.5); break; }
    }
    while (q.size) {
      const k = q.pop(); if (done[k]) continue; done[k] = 1;
      const c = cost[k], i = at0(k); f[k] = dry ? c / far : -c; tap[k] = from[k]; (dry ? land : c < OUT + 1 ? bed : []).push(i);
      if (c > most) continue;
      for (const [a, b, d] of N8) {
        const kx = k % w + a, ky = ((k / w) | 0) + b; if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
        const n = ky * w + kx, j = at0(n); if (done[n] || isSea(grid, j) === dry || (dry && !landy(grid, j))) continue;
        let step = d;
        if (dry) { step += Math.max(0, el[j] - el[i]) * 15; if (grid.height?.cliff[j]) step += 5; if (grid.blocked[j]) step += 0.8; if (grid.tree[j]) step += 0.25; if (grid.map.peak?.[j] || grid.cone?.[j]) step += 30; }
        if (c + step < cost[n]) { cost[n] = c + step; from[n] = from[k]; q.push(n, c + step); }
      }
    }
  };
  run(true, (REACH + 3) * far); run(false, SEA);
  if (!land.length || !bed.length) return null;
  grid.surge = new Uint8Array(W * H);
  return grid.wave = { x: cx + 0.5, y: cy + 0.5, born: tick, until: tick + LONG, seed, x0, y0, w, h, f, tap, land, bed, know: new Map(), hit: new Map(), took: new Set(), res: { plants: 0, trees: 0, people: 0, animals: 0, bugs: 0, fell: 0, homeless: 0, fish: 0 } };
}
const cell = (V, x, y) => { const a = Math.floor(x) - V.x0, b = Math.floor(y) - V.y0; return a < 0 || b < 0 || a >= V.w || b >= V.h ? -1 : b * V.w + a; };
// Cuánta agua de la ola hay en ese lugar (en casillas de empuje: 1 ya voltea a una persona). 0 en seco; en el mar de siempre, 0 también.
export function depthOf(V, x, y, tick) {
  const k = cell(V, x, y); if (k < 0 || !(V.f[k] > -OUT - 1)) return 0;
  return Math.max(0, levelAt(tick - V.born) * V.tap[k] - V.f[k]);
}
// Lo más que le va a llegar a esa casilla (de 0 para abajo: no la alcanza).
export const mostAt = (V, x, y) => { const k = cell(V, x, y); return k < 0 || Number.isNaN(V.f[k]) ? -9 : REACH * V.tap[k] - V.f[k]; };
export const shoreOf = (V, x, y) => { const k = cell(V, x, y); return k < 0 || Number.isNaN(V.f[k]) ? 99 : V.f[k]; };   // a cuánto está de la orilla (negativo: mar adentro)
export const tapOf = (V, x, y) => { const k = cell(V, x, y); return k < 0 ? 0 : V.tap[k]; };
// Para dónde es tierra adentro ahí.
export function inland(V, x, y) {
  const k = cell(V, x, y); if (k < 0) return [0, 0];
  const X = k % V.w, Y = (k / V.w) | 0, g = (a, b) => { const u = X + a, v = Y + b; if (u < 0 || v < 0 || u >= V.w || v >= V.h) return V.f[k]; const q = V.f[v * V.w + u]; return Number.isNaN(q) ? V.f[k] : q; };
  const dx = g(1, 0) - g(-1, 0) + (g(1, 1) - g(-1, 1) + g(1, -1) - g(-1, -1)) * 0.5, dy = g(0, 1) - g(0, -1) + (g(1, 1) - g(1, -1) + g(-1, 1) - g(-1, -1)) * 0.5, d = Math.hypot(dx, dy);
  return d < 0.05 ? [0, 0] : [dx / d, dy / d];
}
// Con cuánta fuerza empuja ahora (casillas por tick): para adentro si es positivo, mar afuera si es negativo.
export const pushAt = (V, tick) => { const t = tick - V.born; return Math.max(-0.075, Math.min(0.13, (levelAt(t + 3) - levelAt(t - 3)) / 6 * 0.8)); };

// Dónde hay agua: el fondo que quedó al aire y la tierra tapada.
export function flowWave(grid, V, tick) {
  const L = levelAt(tick - V.born), W = grid.w, k = i => ((i / W | 0) - V.y0) * V.w + i % W - V.x0;
  for (const i of V.bed) if (isSea(grid, i)) { const q = k(i); grid.lakeWet[i] = L * V.tap[q] > V.f[q] ? 1 : 0; }
  for (const i of V.land) { const q = k(i); grid.surge[i] = L * V.tap[q] > V.f[q] ? 1 : 0; }
}
export function endWave(grid, V) { for (const i of V.bed) if (isSea(grid, i)) grid.lakeWet[i] = 1;  grid.wave = null; grid.surge = null; }
// Cuánto ruge (0 a 1): un rumor grave cuando se acerca, y a todo lo que da mientras entra.
export function roar(t) {
  if (t < 0 || t > LONG) return 0;
  for (const [a, b] of SURGES) if (t < b) return t >= a ? 1 : Math.max(t > 280 ? 0.35 : 0, Math.min(1, 1 - (a - t) / 90));
  return 0.35 * (1 - (t - 718) / (LONG - 718));
}
