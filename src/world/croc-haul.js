// El cocodrilo come en el agua. En la vida real casi nunca se queda a comer en la orilla: agarra a la presa, la arrastra
// marcha atrás hasta el agua y la despedaza ahí, donde nadie lo molesta y puede sacudirla. Acá hace lo mismo:
//   · la presa grande (cabra, ciervo, cerdo, una persona) no la puede levantar: la muerde y tira para atrás, a tirones; lo
//     pesado va más lento. En el agua sigue tirando hasta donde está hondo.
//   · la chica (conejo, gallina, ratón) la lleva en la boca, caminando de frente.
//   · si la había dejado en tierra (se asustó, lo corrieron, o es de una partida vieja), sale a buscarla si está cerca.
// El estado es 'drag' (o 'fetch', yendo a buscarla) y el camino queda en o.haul. El cuerpo se mueve de verdad: si a mitad de
// camino lo suelta, queda ahí. Los restos de lo que se come de una vez (grid.scraps, world/remains.js) también viajan.
import { logTo } from './steer.js';
import { mouthOf, meatAt, afloat } from './bite.js';
import { FEET } from '../ai/reach.js';
import { KG } from '../ai/diet.js';
import { claim, uncover } from '../ai/larder.js';
import { groundVia } from './ground-path.js';
import { burst } from '../core/fx.js';

const FAR = 9, CARRY = 8;                                                 // hasta dónde sale a buscarla (casillas); hasta cuántos kilos la lleva en la boca
const LEFT = 3000;                                                        // si en este tiempo no llegó, come donde esté

const tile = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
const wetIn = (grid, L, x, y) => { const i = tile(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] === L.id; };
const mid = (grid, i) => [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5];

// Lo que tiene en la boca: un cuerpo (Carcass) o los restos de una criatura chica. x, y: dónde se lo ve apoyado.
function load(w, grid, o) {
  if (o.meal != null) {
    const car = w?.get(o.meal, 'Carcass'); if (!car) return null;
    const f = meatAt(w, o.meal), q = w.get(o.meal, 'Position'), up = car.crit ? 0 : FEET;
    return { ...f, id: car.kid, car, kg: (KG[car.id] ?? 30) * (car.meat / Math.max(1, car.m0 ?? car.meat)), put(x, y, face, tick) { car.pull = { x: q.x, y: q.y, at: tick }; q.x = x; q.y = y - up; if (face) q.face = face; } };
  }
  const s = grid.scraps?.find(s => s.by === o.e) ?? grid.scraps?.find(s => s.by == null && s.cause === 'cocodrilo' && Math.hypot(s.x - o.x, s.y - o.y) < 1);
  if (!s) return null;
  s.by = o.e;
  return { x: s.x, y: s.y, r: 0.05, id: s.at, kg: KG[s.k] ?? 1, put(x, y, face) { s.x = x; s.y = y; if (face) s.face = face; s.at++; s.until++; } };   // (mientras la lleva no la come)
}
// Un lugar hondo cerca de esa entrada al agua: rodeado de agua, para que la presa no quede tocando la orilla.
function deep(grid, L, x, y) {
  let best = null, bs = 1e9;
  for (const i of L.tiles) {
    if (!grid.lakeWet[i]) continue;
    const [px, py] = mid(grid, i), d = Math.hypot(px - x, py - y);
    if (d > 5) continue;
    let dry = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!wetIn(grid, L, px + a, py + b)) dry++;
    const s = Math.abs(d - 2.2) + dry * 0.8;
    if (s < bs && [0.25, 0.5, 0.75].every(k => wetIn(grid, L, x + (px - x) * k, y + (py - y) * k))) { bs = s; best = [px, py]; }
  }
  return best ?? [x, y];
}
// Por dónde se sale (o se entra) del agua más cerca de ese punto de tierra: { wet, via }, con el camino por tierra desde el punto.
function shoreOf(grid, L, x, y) {
  const c = [];
  for (const i of L.tiles) {
    if (!grid.lakeWet[i]) continue;
    const [px, py] = mid(grid, i), d = Math.hypot(px - x, py - y);
    if (d > FAR) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (grid.passable(Math.floor(px + a), Math.floor(py + b), false)) c.push({ d: d + Math.hypot(px + a - x, py + b - y), wet: [px, py], land: [px + a * 0.7, py + b * 0.7] });
  }
  c.sort((a, b) => a.d - b.d);
  let best = null, bl = FAR * 1.5;                                        // el camino más corto de verdad: lo más cercano puede quedar detrás de un paredón
  for (const s of c.filter((_, k) => k < 4 || (k < 40 && k % 9 === 0))) {
    if (s.d / 2 >= bl) break;
    const p = groundVia(grid, x, y, ...s.land, 500); if (!p) continue;
    const via = [...p.map(q => [q[0], q[1]]), s.land], l = via.reduce((t, q, k) => t + Math.hypot(q[0] - (k ? via[k - 1][0] : x), q[1] - (k ? via[k - 1][1] : y)), 0);
    if (l < bl) { bl = l; best = { wet: s.wet, via }; }
  }
  return best;
}

// ¿La presa está en tierra (o en la orillita)? Empieza a llevarla al agua. false: ya está donde va, o no hay forma.
export function haulStart(w, grid, o, L, tick) {
  const b = load(w, grid, o);
  if (!b || o.ashore === b.id || Math.hypot(b.x - o.x, b.y - o.y) > 1.3) return false;
  const inWater = wetIn(grid, L, o.x, o.y);
  if (inWater && wetIn(grid, L, b.x, b.y)) return false;
  let via;
  if (inWater) via = [deep(grid, L, o.x, o.y)];
  else {
    const s = shoreOf(grid, L, o.x, o.y);
    if (!s) { o.ashore = b.id; return false; }
    via = [...s.via, s.wet, deep(grid, L, ...s.wet)];
  }
  o.haul = { via, left: LEFT }; o.s = 'drag'; o.toKill = false; o.sv = 0;
  if (b.car) { uncover(b.car); claim(w, o.meal, o, o.e, 'caiman', tick); }   // es suya: si la suelta por un susto, se acuerda y vuelve por ella
  (grid.eth ??= {}).cocoArrastra = (grid.eth.cocoArrastra ?? 0) + 1;
  return true;
}
// Un tick llevándola. Al llegar a lo hondo pasa a comer.
export function haulStep(w, grid, rng, o, L, tick, env) {
  const H = o.haul, b = load(w, grid, o);
  if (!H || !b || Math.hypot(b.x - o.x, b.y - o.y) > 2.5) { o.haul = null; o.meal = null; o.s = 'float'; o.t = 30; return; }   // ya no la tiene
  if (--H.left <= 0) { o.haul = null; o.ashore = b.id; o.s = 'eat'; return; }
  const [tx, ty] = H.via[0], big = b.kg >= CARRY, was = wetIn(grid, L, o.x, o.y), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy), reach = mouthOf(o) + b.r;
  o.tx = tx; o.ty = ty;                                                  // (para rodear piedras y árboles: solid.js)
  const tug = big && !was ? 0.45 + 1.1 * Math.max(0, Math.sin(tick * 0.3 + (o.ph ?? 0))) : 1;   // en tierra, a tirones
  H.back = big;                                                           // (marcha atrás el cuerpo va derecho: from-above.js)
  const v = (was ? 0.015 : 0.016) / (big ? 1 + b.kg / 70 : 1) * tug * (o.sk ?? 1);
  let there = d <= Math.max(v, H.via.length > 1 ? 0.12 : 0.05);
  if (!there && was && !big) there = logTo(o, tx, ty, v, 0.6, (x, y) => wetIn(grid, L, x, y));
  else if (!there) { o.x += dx / d * v; o.y += dy / d * v; }
  if (there) { H.via.shift(); if (!H.via.length) { o.haul = null; o.s = 'eat'; return; } }
  const wet = wetIn(grid, L, o.x, o.y);
  if (wet && !was) { burst(o.x, o.y, 'splash'); env.splash?.(o.x, o.y, true); }
  if (!wet) {                                                            // en tierra se lo ve de costado: la presa, delante del hocico
    if (Math.abs(dx) > d * 0.25) o.face = (dx > 0 ? 1 : -1) * (big ? -1 : 1);
    if (big) { o.hx = o.face; o.hy = 0; } else if (!there) { o.hx = dx / d; o.hy = dy / d; }
    const px = o.x + o.face * reach, py = o.y - 0.03;
    b.put(b.x + (px - b.x) * 0.2, b.y + (py - b.y) * 0.2, 0, tick);
    if (big && tick % 7 === 0 && tug > 1 && rng() < 0.5) burst(b.x, b.y, 'dust');
    return;
  }
  const a = afloat(b), hold = mouthOf(o) + a.r;
  if (big) {                                                             // tira para atrás y la presa lo sigue, como un acoplado
    const qx = a.x - o.x, qy = a.y - o.y, q = Math.hypot(qx, qy) || 1;
    o.hx = qx / q; o.hy = qy / q; if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1;
  }
  const px = o.x + (o.hx ?? o.face) * hold, py = o.y + (o.hy ?? 0) * hold + (b.y - a.y);
  b.put(b.x + (px - b.x) * 0.5, b.y + (py - b.y) * 0.5, 0, tick);
  if (tick % 40 === 0) env.splash?.(b.x, b.y);
}

// Dejó una presa en tierra, cerca del agua: sale a buscarla. true si va.
export function fetchStart(w, grid, o, L, own, tick) {
  if (tick < (o.fetchNo ?? 0) || o.ashore === own.car.kid) return false;
  const f = meatAt(w, own.e), s = shoreOf(grid, L, f.x, f.y);
  if (!s) { o.fetchNo = tick + 3000; return false; }
  o.haul = { via: [s.wet, ...s.via.reverse(), [f.x, f.y]], left: LEFT, e: own.e };
  o.s = 'fetch'; o.toKill = false;
  return true;
}
export function fetchStep(w, grid, o, L, tick, move) {
  const H = o.haul, f = H?.e != null ? meatAt(w, H.e) : null;
  if (!f || --H.left <= 0) { o.haul = null; o.fetchNo = tick + 3000; o.s = 'float'; o.t = 30; return; }
  if (Math.hypot(f.x - o.x, f.y - o.y) < 1.1) { o.haul = null; o.meal = H.e; o.s = 'eat'; o.t = 600; return; }
  const [tx, ty] = H.via[0], wet = wetIn(grid, L, o.x, o.y);
  o.tx = tx; o.ty = ty;
  if (move(o, tx, ty, wet ? 0.025 : 0.018) || (H.via.length > 1 && Math.hypot(tx - o.x, ty - o.y) < (wet ? 0.9 : 0.15))) { if (H.via.length > 1) H.via.shift(); else H.left -= 20; }
}
