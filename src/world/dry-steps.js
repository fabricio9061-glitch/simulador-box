// Cómo se arreglan con el agua los insectos que van a pie: hormigas y termitas.
// · El agua que ven venir la rodean: la hilera de hormigas dobla por la orilla y sigue (wayRound), y la que vuelve sola busca por dónde pasar.
// · Si el agua les cortó el camino y no hay por dónde, esperan en la orilla a que baje. Cuánto, según cómo es cada una: la inquieta y valiente se
//   larga antes; la nerviosa espera más.
// · La que queda en el agua flota (fly-water.js). La hormiga rema con las patas hasta la orilla: cerca de la mitad de las especies probadas en la selva de
//   Panamá sabe hacerlo (Yanoviak y Frederick, 2014). La termita no nada: cierra los agujeritos por donde respira y aguanta quieta (Forschler y Henderson,
//   1995: la mitad seguía viva después de 19 horas bajo el agua). Si el agua baja a tiempo, se levanta y vuelve.
// · Agua es también la que desborda entre dos lagos (brook.js) y la que deja la gran ola en tierra (wave.js): waterOn.
import { FIRST_LAND } from './biomes.js';
import { MinHeap } from '../core/heap.js';
import { mindOfC } from './critter-mind.js';

export const waterOn = (grid, i) => i >= 0 && (((grid.lakeId?.[i] ?? -1) >= 0 ? !!grid.lakeWet?.[i] : grid.map.bio[i] < FIRST_LAND) || !!grid.brook?.[i] || !!grid.surge?.[i]) && grid.built?.[i] !== 18;   // (18: un puente, se cruza en seco)
const tile = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
export const waterAt = (grid, x, y) => waterOn(grid, tile(grid, x, y));
// ¿Se va derecho sin mojarse?
export function dryLine(grid, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.05));
  for (let k = 0; k <= n; k++) { const i = tile(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n); if (i < 0 || waterOn(grid, i)) return false; }
  return true;
}
// Los puntos por donde rodear el agua, sin el destino: [] si se va derecho, null si no hay por dónde. far: cuántas casillas de más camina.
export function wayRound(grid, x0, y0, x1, y1, far = 9) {
  const from = tile(grid, x0, y0), to = tile(grid, x1, y1), W = grid.w; if (from < 0 || to < 0 || waterOn(grid, to)) return null;
  if (dryLine(grid, x0, y0, x1, y1)) return [];
  const tx = to % W, ty = (to / W) | 0, top = Math.hypot(x1 - x0, y1 - y0) + far, cost = new Map([[from, 0]]), prev = new Map(), done = new Set(), q = new MinHeap(); q.push(from, 0);
  while (q.size && done.size < 700) {
    const i = q.pop(); if (done.has(i)) continue; done.add(i); if (i === to) break;
    const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy || !grid.inside(x + dx, y + dy)) continue;
      const j = i + dy * W + dx; if (waterOn(grid, j) || (dx && dy && (waterOn(grid, i + dx) || waterOn(grid, i + dy * W)))) continue;
      const c = cost.get(i) + (dx && dy ? 1.414 : 1), f = c + Math.hypot(tx - x - dx, ty - y - dy); if (f > top || c >= (cost.get(j) ?? 1e9)) continue;
      cost.set(j, c); prev.set(j, i); q.push(j, f);
    }
  }
  if (!done.has(to)) return null;
  const tiles = []; for (let k = prev.get(to); k != null && k !== from; k = prev.get(k)) tiles.push([k % W + 0.5, ((k / W) | 0) + 0.5]); tiles.reverse(); tiles.unshift([from % W + 0.5, ((from / W) | 0) + 0.5]);
  const out = []; let cx = x0, cy = y0;
  for (let i = 0; i < tiles.length && !dryLine(grid, cx, cy, x1, y1);) { let j = tiles.length - 1; while (j > i && !dryLine(grid, cx, cy, ...tiles[j])) j--; [cx, cy] = tiles[j]; out.push([cx, cy]); i = j + 1; }
  return out;
}
// Está en seco y el paso que sigue moja.
export function edgeAhead(grid, b, x, y) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d < 1e-6) return false;
  const k = Math.min(1, 0.14 / d); return waterAt(grid, b.x + dx * k, b.y + dy * k) && !waterAt(grid, b.x, b.y);
}
// Parada en la orilla, sin por dónde pasar. true: sigue esperando; false: se cansó de esperar y se mete.
export function waitsAtEdge(b, tick) {
  const m = mindOfC(b); if (b.shoreAt == null || tick - b.shoreAt > 3000) b.shoreAt = tick;
  return tick - b.shoreAt < 250 + 900 * m.nervous + 300 * (1 - m.bold) - 200 * m.active;
}
// Un paso hacia (x, y), rodeando el agua. true cuando llegó.
export function stepDry(grid, b, x, y, v, tick) {
  if (b.via?.length && Math.hypot(b.viaX - x, b.viaY - y) > 0.6) b.via = null;
  let [px, py] = b.via?.[0] ?? [x, y];
  if (edgeAhead(grid, b, px, py)) {
    if (tick >= (b.viaAt ?? 0)) {
      b.via = wayRound(grid, b.x, b.y, x, y); b.viaX = x; b.viaY = y; b.viaAt = tick + 40;
      if (b.via && edgeAhead(grid, b, ...(b.via[0] ?? [x, y]))) { const cx = Math.floor(b.x) + 0.5, cy = Math.floor(b.y) + 0.5, way = wayRound(grid, cx, cy, x, y); b.via = way && [[cx, cy], ...way]; }   // en una esquina del agua: primero se aparta
      if (b.via) [px, py] = b.via[0] ?? [x, y];
    }
    if (edgeAhead(grid, b, px, py) && waitsAtEdge(b, tick)) return false;
  }
  const dx = px - b.x, dy = py - b.y, d = Math.hypot(dx, dy);
  if (Math.abs(dx) > 0.004) { b.face = dx > 0 ? 1 : -1; b.dir = b.face; }
  if (d <= v) { b.x = px; b.y = py; if (b.via?.length) { b.via.shift(); return false; } b.via = null; b.shoreAt = undefined; return true; }
  b.x += dx / d * v; b.y += dy / d * v; return false;
}

// ---- la hilera de un hormiguero ----
// Por dónde pasa: { P: los puntos desde el nido hasta la comida, L: cuánto mide }. null si no hay por dónde.
const same = (a, b) => a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1]), ways = new WeakMap();   // aparte del hormiguero, para que no vaya al guardado
export function trailOf(grid, a, mx, my, tick) {
  const t = a.target; if (!t) return null;
  let W = ways.get(a);
  if (W?.t !== t || tick >= W.next) {
    const via = wayRound(grid, mx, my, t.x, t.y); if (!via) return null;
    ways.set(a, W = { t, via, next: tick + 30, v: W?.t === t && same(W.via, via) ? W.v : (W?.v ?? 0) + 1 });   // v cambia cuando la hilera pasa por otro lado
  }
  W.P = [[mx, my], ...W.via, [t.x, t.y]]; W.L = 0; for (let i = 1; i < W.P.length; i++) W.L += Math.hypot(W.P[i][0] - W.P[i - 1][0], W.P[i][1] - W.P[i - 1][1]);
  return W;
}
// El lugar a tanto camino del nido: [x, y, y hacia dónde va ahí].
export function along(way, s) {
  const { P } = way;
  for (let i = 1; ; i++) { const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], d = Math.hypot(dx, dy) || 1e-6; if (s <= d || i === P.length - 1) { const k = Math.min(1, s / d); return [P[i - 1][0] + dx * k, P[i - 1][1] + dy * k, dx / d, dy / d]; } s -= d; }
}
