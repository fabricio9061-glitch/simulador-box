// Lo que una explosión le hace al hielo del mar: los icebergs y las placas (icebergs.js). Cómo se rompe el de verdad, y qué se tomó de ahí:
// · El hielo es duro pero quebradizo: no se achica parejo, se raja y se parte en pedazos que se separan. Lo delgado (la placa) se hace añicos
//   con un golpe que a un iceberg, mucho más grueso, apenas lo raja.
// · Los pedazos salen para afuera, y el agua que quedó abierta tarda en volver a helarse: se cierra desde el borde (cs.thaw).
// Según la fuerza que le llega contra lo grande que es, cada uno se rompe todo (quedan esquirlas), se parte en dos a cuatro, se raja o solo se
// sacude. Así la dinamita parte una placa, la bomba parte un iceberg y la gigante limpia todo lo que tiene cerca.
import { TICKS_PER_DAY } from '../core/time.js';
import { burst } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { B } from './biomes.js';
import { isleTile } from './ice-isle.js';
import { seaFrozen } from './ice-sea.js';
import { bergsOf, radius, rim, firm, fits, make, depthIn } from './icebergs.js?v=881';

const MAX_BITS = 90;
// La isla de hielo (ice-isle.js) también se rompe: donde pega se abre un boquete de mar, con el borde quebrado, y el hielo que estaba ahí sale
// flotando. No se vuelve a cerrar: es hielo viejo. Devuelve si le sacó algo (hay que rehacer el terreno).
const cracked = grid => { (grid.eth ??= {}).hieloRoto = (grid.eth.hieloRoto ?? 0) + 1; };
export function breakIsle(grid, rng, tick, x, y, S) {
  const { map, w } = grid, left = seaFrozen(map) ? B.icesea : 0, R = S.hole * 1.15; let n = 0;
  for (let ty = Math.floor(y - R - 1); ty <= y + R + 1; ty++) for (let tx = Math.floor(x - R - 1); tx <= x + R + 1; tx++) {
    const i = ty * w + tx; if (!grid.inside(tx, ty) || !isleTile(map, i) || Math.hypot(tx + 0.5 - x, ty + 0.5 - y) > R + (hash(tx, ty, 77) - 0.5) * 1.2) continue;
    map.painted[i] = left; map.elev[i] *= 0.5; n++;
  }
  if (n) { cracked(grid); shed(grid, rng, tick, x, y, R, Math.min(24, 4 + n), x, y); for (let k = 0; k < Math.min(8, 2 + n); k++) burst(x + (rng() - 0.5) * R * 1.5, y + (rng() - 0.5) * R, 'ice'); }
  return n > 0;
}
// La lava sobre el hielo (volcano.js y elements.js). En los experimentos de verdad corre arriba casi flotando sobre su propio vapor, el agua
// derretida la bordea, se enfría mucho más rápido que en la tierra y termina hundiéndose por el agujero que abrió: no deja roca encima.
export const ICE_COOL = 4, SINK = 120;                                    // cuántas veces más rápido se enfría ahí, y cada cuántos ticks se abren los agujeros (de a varios: rehacer el terreno es caro)
export function meltIsle(grid, cells, tick) {
  const { map, w } = grid, left = seaFrozen(map) ? B.icesea : 0; let x = 0, y = 0;
  for (const i of cells) {
    map.painted[i] = left; map.elev[i] = Math.min(map.elev[i] * 0.5, 0.25); map.bio[i] = B.shallow; if (grid.basalt) grid.basalt[i] = 0; if (grid.ash) grid.ash[i] = 0;
    const X = i % w + 0.5, Y = ((i / w) | 0) + 0.5; x += X; y += Y; burst(X, Y, 'steam'); if (hash(i, tick, 7) < 0.4) burst(X, Y, 'splash');
  }
  const n = cells.length, cs = grid.critterState; (grid.eth ??= {}).hieloDerretido = (grid.eth.hieloDerretido ?? 0) + n;
  if (cs) openWater(cs, x / n, y / n, Math.sqrt(n / Math.PI) + 0.5, tick);
}
// Un chorro de lava que cae sobre un iceberg o una placa: lo derrite de a poco, y el chico no aguanta. Devuelve si había hielo ahí.
export function meltBerg(grid, x, y, tick) {
  const b = bergsOf(grid).find(b => Math.abs(x - b.x) < b.r * 1.4 && Math.abs(y - b.y) < b.r * 1.4 && depthIn(b, x, y) <= 1.05); if (!b) return false;
  b.m = Math.max(0.02, b.m - (b.flat ? 0.6 : 0.4) / (b.r * b.r)); b.rock = Math.max(b.rock, 0.5); if (firm(b) && b.m < 0.75) b.crk = Math.max(b.crk ?? 0, b.m < 0.5 ? 2 : 1);
  burst(x, y, 'steam'); burst(b.x + (hash(tick, b.id, 3) - 0.5) * radius(b), b.y + (hash(tick, b.id, 4) - 0.5) * radius(b), 'steam');
  if (b.m <= 0.05) { burst(b.x, b.y, 'splash'); openWater(grid.critterState, b.x, b.y, b.r, tick); }
  return true;
}
// Hasta dónde llega la fuerza y cuánta es en el centro, para una bomba de BOMBS (bombs.js). Se compara con el radio del hielo.
export const iceForce = S => ({ reach: S.r * 0.85, power: S.hole * (S.rad ? 2.2 : 1.5) });
// Cuánta fuerza le llega: del punto de la explosión al borde más cercano. Si cayó encima, toda.
function forceAt(b, x, y, F) {
  const dx = x - b.x, dy = (y - b.y) / b.q, d = Math.max(0, Math.hypot(dx, dy) - rim(b, Math.atan2(dy, dx)));
  return d >= F.reach ? 0 : F.power * (1 - d / F.reach);
}
// Esquirlas alrededor de un punto, que salen para afuera desde (x0, y0).
export function shed(grid, rng, tick, x, y, r, n, x0 = x, y0 = y) {
  const cs = grid.critterState; cs.bergs ??= []; let room = MAX_BITS - cs.bergs.filter(b => b.bit).length;
  for (let k = 0; k < n * 3 && n > 0 && room > 0; k++) {
    const a = rng() * Math.PI * 2, d = r * Math.sqrt(rng()), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.75, out = Math.atan2(Y - y0, X - x0), v = 0.006 + rng() * 0.012;
    const b = make(cs, X, Y, 0.16 + rng() ** 1.6 * 0.42, 1, rng, tick, { bit: true, vx: Math.cos(out) * v, vy: Math.sin(out) * v, rock: 1 });
    if (fits(grid, b, X, Y)) { cs.bergs.push(b); n--; room--; }
  }
}
// La placa o el iceberg se parte en n pedazos de verdad, que juntos tienen menos hielo que el entero.
function split(grid, b, rng, tick, x, y, n, keep) {
  const cs = grid.critterState, R = radius(b), turn = Math.atan2(b.y - y, b.x - x) + Math.PI / 2 + (rng() - 0.5) * 0.6;
  for (let k = 0; k < n; k++) {
    const a = turn + k / n * Math.PI * 2; let r = R * Math.sqrt(keep / n) * (0.82 + rng() * 0.3);
    for (let t = 0; t < 7 && r > 0.3; t++, r *= 0.86) {
      const d = Math.max(R * 0.5, r / Math.sin(Math.PI / n) * 1.04 + 0.14), X = b.x + Math.cos(a) * d, Y = b.y + Math.sin(a) * d * 0.86, v = 0.006 + rng() * 0.004;
      const c = make(cs, X, Y, r, 1, rng, tick, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, rock: 1, born: b.born, ...(b.flat ? { flat: true, q: b.q } : {}) });
      if (r < 0.75) { delete c.flat; c.bit = true; }                      // una placa tan chica ya no crece: se deshace
      if (fits(grid, c, X, Y)) { cs.bergs.push(c); break; }
    }
  }
}
// Un golpe de cuerpo en un solo pedazo (un mutante, ice-meet.js), no una onda: lo raja, y al rajado lo parte. k: la fuerza contra lo grande que es. Devuelve si se partió.
export function strikeIce(grid, rng, tick, b, k, x, y) {
  const cs = grid.critterState, R = radius(b), c = b.crk ?? 0; b.rock = 1;
  for (let j = 0; j < 2 + R; j++) burst(b.x + (x - b.x) * 0.4 + (rng() - 0.5) * R, b.y + (y - b.y) * 0.3 + (rng() - 0.5) * R * 0.6, 'ice');
  if (k + c * 0.12 < 0.34) { b.crk = Math.min(3, c + 1); b.m = Math.max(0.05, b.m * (1 - k * 0.3)); return false; }
  cs.bergs = bergsOf(grid).filter(o => o !== b); split(grid, b, rng, tick, x, y, k > 0.6 ? 3 : 2, 0.7); shed(grid, rng, tick, b.x, b.y, R * 1.2, Math.round(R * R) + 1, x, y); openWater(cs, b.x, b.y, R, tick); return true;
}
// Una explosión en (x, y). Devuelve cuántos rompió.
export function blastIce(grid, rng, tick, x, y, S) {
  const cs = grid.critterState, all = bergsOf(grid); if (!all.length) return 0;
  const F = iceForce(S), hurt = []; let broke = 0;
  for (const b of all) {
    const f = forceAt(b, x, y, F), k = f / (Math.max(0.3, radius(b)) * (b.flat ? 0.8 : 1.25)); if (f <= 0) continue;
    b.rock = 1;
    const out = Math.atan2(b.y - y, b.x - x), v = Math.min(0.014, 0.012 * k); b.vx += Math.cos(out) * v; b.vy += Math.sin(out) * v;   // la onda lo empuja
    if (k >= 0.34) hurt.push([b, k]); else if (k > 0.08 && firm(b)) { b.crk = Math.min(3, (b.crk ?? 0) + 1); b.m = Math.max(0.05, b.m * (1 - k * 0.5)); }
  }
  // primero se sacan todos los rotos, así los pedazos tienen lugar
  if (hurt.length) { const gone = new Set(hurt.map(h => h[0])); cs.bergs = all.filter(b => !gone.has(b)); }
  for (const [b, k0] of hurt) {
    const R = radius(b), k = k0 + (b.crk ?? 0) * 0.12, big = firm(b); if (big) broke++;   // el que ya estaba rajado aguanta menos
    for (let j = 0; j < Math.min(5, 1 + R * 2); j++) burst(b.x + (rng() - 0.5) * R * 1.4, b.y + (rng() - 0.5) * R, 'ice');
    if (k < 1 && big) split(grid, b, rng, tick, x, y, k > 0.75 ? 4 : k > 0.55 ? 3 : 2, 0.95 - k * 0.45);
    if (big) shed(grid, rng, tick, b.x, b.y, R * (k < 1 ? 1.3 : 1), Math.round(R * R * (k > 2.6 ? 0.35 : 1.5)) + 1, x, y);   // en el medio de la gigante casi no queda ni eso
  }
  if (broke) cracked(grid);
  if (broke) openWater(cs, x, y, F.power * 0.7 + 0.8, tick);
  return broke;
}
// Ahí no se hiela por un tiempo: una dinamita, medio día; la gigante, seis.
export function openWater(cs, x, y, r, tick) {
  (cs.thaw ??= []).push({ x, y, r, at: tick, until: tick + Math.round(TICKS_PER_DAY * Math.min(6, 0.2 + r * 0.6)) });
  if (cs.thaw.length > 40) cs.thaw.shift();
}
