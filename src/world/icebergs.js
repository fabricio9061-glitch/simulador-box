// Los icebergs: pedazos de hielo que se desprenden de la costa nevada y se van flotando. Cómo son los de verdad, y qué se tomó de ahí:
// · Nacen cuando el hielo de la tierra llega al mar y se parte. Son de agua dulce, y casi todo el hielo (nueve de cada diez partes) está
//   abajo: por eso no pueden arrimarse a lo bajito. Si tocan fondo quedan encallados hasta que se achican.
// · Los lleva la corriente, y el viento un poco. Se derriten sobre todo por abajo, más rápido cuanto más lejos del frío; a veces se parten y
//   alrededor quedan flotando pedazos chicos.
// · Las focas y los pingüinos los usan para descansar y para salvarse de lo que caza en el agua; los osos polares se suben a esperar focas.
// Un iceberg es piso de verdad: onIce() hace que para focas, pingüinos y osos (cold-shore.js) ahí no haya mar. Cuando se mueve, lleva a los
// que tiene encima. Las placas del mar helado (ice-sea.js) son lo mismo pero chatas (b.flat): no salen de él, y ahí se vuelven a congelar.
// Las bombas los rompen: ice-break.js. Lo que queda suelto son esquirlas (b.bit), y donde estalló el agua tarda en volver a helarse (cs.thaw).
// b: { id, x, y, r (radio, en casillas, el día que nació), m (cuánto queda, 0 a 1), q (qué tan chato), sd (su forma), vx, vy, rock }.
import { TICKS_PER_DAY } from '../core/time.js';
import { burst } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { windAt } from './scent.js';
import { seaWetAt, openSpot, tileI } from './sea.js';
import { farAt } from './plankton.js';
import { coldShore, ENOUGH } from './cold-shore.js';
import { icyAt } from './ice-sea.js';

const DAY = TICKS_PER_DAY, LIFE = 13 * DAY, FIRM = 0.75;                 // cuánto dura en agua helada; desde qué radio aguanta a alguien encima
export const ICE_KINDS = new Set(['seal', 'penguin', 'polar']);
export const radius = b => b.r * Math.sqrt(b.m);
export const firm = b => radius(b) >= FIRM;
export const bergsOf = grid => grid.critterState?.bergs ?? NONE;
const NONE = [];
export const bergById = (grid, id) => bergsOf(grid).find(b => b.id === id) ?? null;

// El borde: hasta dónde llega el hielo en esa dirección (en casillas, antes de achatar). Cada uno tiene su forma.
export function rim(b, a) {
  const s = b.sd;
  if (b.flat) {                                                          // una placa: lados casi derechos y esquinas, cada una distinta
    const n = 5 + Math.floor(s * 10) % 3, w = Math.PI * 2 / n, u = (((a + s + 0.22 * Math.sin(a + s * 3)) % w) + w) % w - w / 2;
    return radius(b) * (0.1 + 0.9 * Math.cos(w / 2) / Math.cos(u)) * (1.1 + 0.12 * Math.sin(2 * a + s) + 0.05 * Math.sin(3 * a + s * 2.3));
  }
  return radius(b) * (1 + 0.13 * Math.sin(2 * a + s) + 0.08 * Math.sin(3 * a + s * 2.3) + 0.045 * Math.sin(5 * a + s * 4.1));
}
// Qué tan adentro está ese punto: 0 en el medio, 1 en el borde, más de 1 en el agua.
export function depthIn(b, x, y) {
  const dx = x - b.x, dy = (y - b.y) / b.q, d = Math.hypot(dx, dy);
  return d < 1e-6 ? 0 : d / rim(b, Math.atan2(dy, dx));
}
// Los que pueden estar cerca de cada pedazo de 8x8 casillas: se pregunta miles de veces por tick si algo es hielo. Se rehace cada 20 ticks o
// cuando aparece o se va uno; en ese rato ninguno se corre más que el margen.
function nearBy(grid, x, y) {
  const L = bergsOf(grid), T = Math.floor((grid.tickNow ?? 0) / 20), W = Math.ceil(grid.w / 8); let C = grid._bergCells;
  if (!C || C.L !== L || C.n !== L.length || C.T !== T) {
    C = { L, n: L.length, T, cells: new Map() };
    for (const b of L) { const r = b.r * 1.4 + 0.8; for (let v = Math.floor((b.y - r) / 8); v <= Math.floor((b.y + r) / 8); v++) for (let u = Math.floor((b.x - r) / 8); u <= Math.floor((b.x + r) / 8); u++) { const k = v * W + u, c = C.cells.get(k); if (c) c.push(b); else C.cells.set(k, [b]); } }
    Object.defineProperty(grid, '_bergCells', { value: C, writable: true, configurable: true, enumerable: false });
  }
  return C.cells.get(Math.floor(y / 8) * W + Math.floor(x / 8)) ?? NONE;
}
export function bergAt(grid, x, y, pad = 1) {
  for (const b of nearBy(grid, x, y)) if (Math.abs(x - b.x) < b.r * 1.4 && Math.abs(y - b.y) < b.r * 1.4 && firm(b) && depthIn(b, x, y) <= pad) return b;
  return null;
}
export const onIce = (grid, x, y) => bergAt(grid, x, y) != null;
// Un lugar para pararse arriba: cerca del borde que le queda a mano (from) o en cualquier lado. Atrás está el pico, si tiene: ahí no.
export function spotOn(b, rng, from = null) {
  let best = null, bs = 1e9;
  for (let k = 0; k < 9; k++) {
    const a = rng() * Math.PI * 2, f = 0.25 + rng() * 0.45, R = rim(b, a) * f, x = b.x + Math.cos(a) * R, y = b.y + Math.sin(a) * R * b.q;
    if (y < b.y - b.r * 0.1 && k < 7) continue;
    const s = from ? Math.hypot(x - from.x, y - from.y) : 0; if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
// Entra ahí: todo el borde en el mar, sin tocar la costa, un muelle ni otro iceberg.
export function fits(grid, b, x, y, self = b) {
  const R = radius(b), deep = R > 1.6 && !b.flat ? 2 : 1;               // el grande necesita más hondo
  if (!seaWetAt(grid, x, y) || farAt(grid, x, y) < R + 0.4) return false;
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2, X = x + Math.cos(a) * (R + 0.35), Y = y + Math.sin(a) * (R * b.q + 0.35), i = tileI(grid, X, Y);
    if (i < 0 || !seaWetAt(grid, X, Y) || farAt(grid, X, Y) < deep || grid.built?.[i]) return false;
  }
  for (const o of bergsOf(grid)) if (o !== self && Math.hypot(o.x - x, (o.y - y) / 0.85) < radius(o) + R + 0.25) return false;
  return true;
}
// El agua que una explosión dejó sin hielo: { x, y, r, at, until }. Se cierra de a poco, desde el borde hacia el medio.
const opened = (o, tick) => o.r * Math.sqrt(Math.max(0, (o.until - tick) / (o.until - o.at)));
const thawed = (cs, x, y, tick) => !!cs.thaw?.some(o => Math.hypot(o.x - x, o.y - y) < opened(o, tick));
const newId = cs => (cs.bergId = (cs.bergId ?? 0) + 1);
export const make = (cs, x, y, r, m, rng, tick, o = {}) => ({ id: newId(cs), x, y, r, m, q: 0.66 + rng() * 0.14, sd: Math.round(rng() * 6283) / 1000, vx: 0, vy: 0, rock: 0, born: tick, ...o });
export const bergRoom = grid => { const { land, ice } = coldShore(grid), n = land.length; return (n < ENOUGH ? 0 : Math.max(2, Math.min(6, 1 + Math.round(n / 16)))) + Math.min(16, Math.round(ice.length / 70)); };
export const floeRoom = grid => Math.min(120, Math.round(coldShore(grid).ice.length / 14));
export const isBerg = b => !b.flat && firm(b);
const bergs = cs => cs.bergs.filter(isBerg).length;

// Se desprende uno de la costa nevada: aparece pegado a la orilla y se va para afuera.
function calve(grid, rng, tick, cs, m = 1, far = false) {
  const { land, sea, ice } = coldShore(grid); if (!sea) return null;
  if (ice.length && (!land.length || rng() < 0.6)) { const b = adrift(grid, rng, tick, cs, m); if (b) return b; }
  if (!land.length) return null;
  for (let k = 0; k < 90; k++) {
    const i = land[Math.floor(rng() * land.length)], x0 = i % grid.w + 0.5, y0 = ((i / grid.w) | 0) + 0.5, r = 1.5 + rng() * 1.5 - (k > 50 ? 0.5 : 0), a = rng() * Math.PI * 2, b = make(cs, 0, 0, r, m, rng, tick);
    for (let d = r + 0.6; d < (far ? 15 : 6); d += far ? 1.5 + rng() * 2 : 0.4) {
      const x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d; if (!seaWetAt(grid, x, y) && d > r + 2) break;
      if ((far && d < 4 + rng() * 6) || thawed(cs, x, y, tick) || !fits(grid, b, x, y)) continue;
      b.x = x; b.y = y; b.vx = Math.cos(a) * 0.006; b.vy = Math.sin(a) * 0.006; b.rock = far ? 0 : 1; cs.bergs.push(b);
      return b;
    }
  }
  return null;
}
// Uno que ya anda flotando por el mar helado, o una placa (flat).
function adrift(grid, rng, tick, cs, m, flat = false) {
  const { ice } = coldShore(grid);
  for (let k = 0; k < 24; k++) {
    const i = ice[Math.floor(rng() * ice.length)], r = (flat ? 1.1 + rng() ** 1.7 * 1.9 : 1.7 + rng() * 1.6) * (k > 14 ? 0.7 : 1), b = make(cs, i % grid.w + rng(), ((i / grid.w) | 0) + rng(), r, m, rng, tick, flat ? { flat: true, q: 0.76 + rng() * 0.12 } : {});
    if (thawed(cs, b.x, b.y, tick) || !fits(grid, { ...b, m: 1 }, b.x, b.y, b)) continue;             // que entre también cuando termine de crecer
    cs.bergs.push(b); return b;
  }
  return null;
}
// Pone las placas que faltan, de a unas pocas. fresh: la isla recién hecha, con las placas ya grandes. brush: lo están pintando.
export function freezeSea(grid, rng, tick, cs, max = 3, fresh = false, brush = false) {
  cs.bergs ??= []; let room = floeRoom(grid);
  if (cs.thaw?.length) { cs.thaw = cs.thaw.filter(o => o.until > tick); const { ice } = coldShore(grid); room = Math.round(room * (1 - ice.filter(i => thawed(cs, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, tick)).length / (ice.length || 1))); }   // las que faltan por una bomba no se amontonan en otro lado
  let n = cs.bergs.reduce((s, b) => s + (b.flat ? 1 : 0), 0); if (n >= room) return;
  const bare = brush || (n < room * 0.4 && !cs.thaw?.length);                                  // lo acaban de poner: ya vienen algo crecidas, y con sus icebergs
  if (bare && !fresh && bergs(cs) < bergRoom(grid)) adrift(grid, rng, tick, cs, 0.6 + rng() * 0.4);
  for (let k = 0; k < max && n < room; k++) if (adrift(grid, rng, tick, cs, fresh ? 0.7 + rng() * 0.3 : bare ? 0.5 : 0.12, true)) n++;
}
// Los pedazos chicos que quedan flotando alrededor.
function crumbs(grid, b, rng, tick, cs, n) {
  for (let k = 0; k < n; k++) {
    const a = rng() * Math.PI * 2, d = radius(b) + 0.7 + rng() * 0.9, c = make(cs, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * b.q, 0.22 + rng() * 0.3, 1, rng, tick, { vx: Math.cos(a) * 0.004, vy: Math.sin(a) * 0.004 });
    if (cs.bergs.reduce((s, o) => s + (o.flat || o.bit ? 0 : 1), 0) < 30 && fits(grid, c, c.x, c.y)) cs.bergs.push(c);
  }
}
export function initBergs(grid, rng, tick, cs) {
  cs.bergs ??= [];
  for (let k = bergRoom(grid); k > 0; k--) { const b = calve(grid, rng, tick, cs, 0.5 + rng() * 0.5, true); if (b) crumbs(grid, b, rng, tick, cs, 2); }
  freezeSea(grid, rng, tick, cs, 99, true);
}
// Suelta uno donde se toca (Vida: Iceberg).
export function releaseBerg(grid, x, y, rng, tick) {
  const cs = grid.critterState; cs.bergs ??= [];
  if (!seaWetAt(grid, x, y)) return 'Un iceberg flota en el mar: tocá el agua salada';
  if (bergs(cs) >= 26) return 'Ya hay muchos icebergs: esperá a que se derrita alguno';
  for (const r of [2.6, 2.1, 1.6, 1.2]) for (let k = 0; k < 14; k++) {
    const d = k * 0.25, a = rng() * Math.PI * 2, b = make(cs, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.9 + rng() * 0.2), 1, rng, tick);
    if (!fits(grid, b, b.x, b.y)) continue;
    b.rock = 1; cs.bergs.push(b); crumbs(grid, b, rng, tick, cs, 3); burst(b.x, b.y, 'splash');
    const C = coldShore(grid), i = tileI(grid, b.x, b.y), far = Math.min(C.far[i] ?? 255, C.chill[i] ?? 255);
    return far > 30 ? 'Un iceberg: acá el agua no es tan fría y se va a derretir en pocos días' : 'Un iceberg: lo lleva la corriente, y ahí se suben las focas, los pingüinos y los osos polares';
  }
  return 'Ahí el agua es muy baja para un iceberg: casi todo el hielo va por debajo';
}
// Un golpe (la ola de las orcas): se sacude y pierde hielo.
export function hitBerg(grid, b, rng, tick, much) {
  b.rock = 1; b.m = Math.max(0.02, b.m - much); if (much > 0.05) crumbs(grid, b, rng, tick, grid.critterState, 2);
}

// ---- cada paso ----
export function bergTick(w, grid, rng, tick, cs) {
  if (tick % 120 === 7 && coldShore(grid).ice.length) freezeSea(grid, rng, tick, cs);
  const L = cs.bergs; if (!L?.length) return;
  const riders = grid.critters.filter(c => ICE_KINDS.has(c.k) && !c.gone && !c.under && !c.aloft && !c.away), C = coldShore(grid), cold = i => Math.min(C.far[i] ?? 255, C.chill[i] ?? 255);
  const wd = grid.wind ?? windAt(grid, tick), u = tick / (3 * DAY), seed = (grid.map?.seed ?? 0) % 97, ca = (hash(seed, 3, 9) + Math.sin(u) * 0.35) * Math.PI * 2;
  let gone = false;
  for (const b of L) {
    if (b.flat && (tick + b.id) % 4) continue;                           // las placas son muchas y van despacio: cada una, un paso cada 4 ticks
    const i = tileI(grid, b.x, b.y), away = cold(i), big = firm(b), R = radius(b);
    if (b.bit) b.m -= 1.7 / DAY;                                         // las esquirlas se deshacen en medio día
    else if (b.flat) b.m = C.chill[i] === 0 ? Math.min(1, b.m + 6.4 / DAY) : b.m - 5.6 / DAY;   // la placa crece en su mar y afuera se deshace en menos de un día
    else b.m -= (away > 60 ? 3 : 1 + Math.max(0, away - 14) * 0.08) * (big ? C.chill[i] === 0 ? 0.6 : 1 : 9) / LIFE * (b.stuck > DAY ? 1.4 : 1);
    if (b.m <= 0.03 || i < 0 || !seaWetAt(grid, b.x, b.y)) { b.gone = gone = true; if (big) burst(b.x, b.y, 'splash'); continue; }
    if (big && !b.flat && tick % 400 === 0 && rng() < 0.05) crumbs(grid, b, rng, tick, cs, 1);
    if (b.rock > 0) b.rock = b.rock < 0.02 ? 0 : b.rock * 0.988;
    // la corriente, el viento, y la costa fría que lo tiene cerca (los que se van lejos se derriten)
    let tx = Math.cos(ca) * 0.0007 + wd.x * 0.0008, ty = Math.sin(ca) * 0.0007 + wd.y * 0.0008;
    if (b.flat) { const a = u * 5 + b.sd * 7 + Math.sin(tick / DAY + b.sd * 3) * 2; tx = Math.cos(a) * 0.0036 + wd.x * 0.0008; ty = Math.sin(a) * 0.0036 + wd.y * 0.0008; }   // cada placa va a su aire: si todas fueran para el mismo lado, se amontonarían en una punta
    else if (away > 11 && away < 60) { const e = (x, y) => Math.min(60, cold(tileI(grid, x, y))), gx = e(b.x + 2, b.y) - e(b.x - 2, b.y), gy = e(b.x, b.y + 2) - e(b.x, b.y - 2), g = Math.hypot(gx, gy); if (g) { tx -= gx / g * 0.0011; ty -= gy / g * 0.0011; } }
    if (w && !b.flat && tick % 10 === 0) { b.push = null; for (const e of w.query('Boat', 'Position')) { const p = w.get(e, 'Position'), dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d < R + 2.6 && w.get(e, 'Boat').moving) b.push = [dx / (d || 1) * 0.03, dy / (d || 1) * 0.03]; } }   // el barco lo aparta con la proa
    if (b.push) { tx = b.push[0]; ty = b.push[1]; }
    const k = b.push ? 0.2 : 0.006; b.vx += (tx - b.vx) * k; b.vy += (ty - b.vy) * k;
    const x0 = b.x, y0 = b.y, stay = b.flat && C.chill[i] === 0, can = (x, y) => (!stay || icyAt(grid, x, y)) && fits(grid, b, x, y);   // la placa no sale de su mar
    if (can(b.x + b.vx, b.y + b.vy)) { b.x += b.vx; b.y += b.vy; b.stuck = 0; }
    else if (can(b.x + b.vx, b.y)) { b.x += b.vx; b.vy *= 0.5; } else if (can(b.x, b.y + b.vy)) { b.y += b.vy; b.vx *= 0.5; }
    else { b.vx *= -0.2; b.vy *= -0.2; b.stuck = (b.stuck ?? 0) + 1; }
    const dx = b.x - x0, dy = b.y - y0; if (!big || (!dx && !dy)) continue;
    for (const c of riders) if (Math.abs(c.x - x0) < b.r * 1.5 && Math.abs(c.y - y0) < b.r * 1.5 && depthIn(b, c.x + dx, c.y + dy) <= 1.02) { if (c.tx != null && depthIn(b, c.tx + dx, c.ty + dy) <= 1) { c.tx += dx; c.ty += dy; } c.x += dx; c.y += dy; }
    if (w) for (const e of w.query('Carcass', 'Position')) { const p = w.get(e, 'Position'); if (Math.abs(p.x - x0) < b.r * 1.5 && Math.abs(p.y - y0) < b.r * 1.5 && depthIn(b, p.x + dx, p.y + dy) <= 1) { p.x += dx; p.y += dy; } }
  }
  if (gone) cs.bergs = L.filter(b => !b.gone);
}
// Una vez por día: si faltan, la costa larga otro.
export function bergDay(grid, rng, tick, cs) {
  cs.bergs ??= [];
  if (bergs(cs) >= bergRoom(grid) || tick - (cs.bergNew ?? -1e9) < 1.5 * DAY) return null;
  const b = calve(grid, rng, tick, cs); if (!b) return null;
  cs.bergNew = tick; crumbs(grid, b, rng, tick, cs, 3); burst(b.x, b.y, 'splash');
  return b.rock ? 'Se desprendió un iceberg de la costa helada' : null;
}

// ---- la ficha ----
export function bergInfo(grid, b) {
  const now = grid.tickNow ?? 0, on = {}; for (const c of grid.critters ?? []) if (ICE_KINDS.has(c.k) && !c.gone && !c.under && depthIn(b, c.x, c.y) <= 1) on[c.k] = (on[c.k] ?? 0) + 1;
  const NAME = { seal: ['foca', 'focas'], penguin: ['pingüino', 'pingüinos'], polar: ['oso polar', 'osos polares'] }, up = Object.entries(on).map(([k, n]) => `${n} ${NAME[k][n > 1 ? 1 : 0]}`).join(', ');
  return { left: Math.round(b.m * 100), days: Math.floor((now - b.born) / DAY), up, stuck: (b.stuck ?? 0) > 60, big: firm(b), flat: !!b.flat, split: b.crk > 0 };
}
