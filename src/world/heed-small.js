// «Andá a un lugar» para los que se mueven con su propio paso: las criaturas chicas, las aves, los del agua y los insectos. Los grandes y la gente: ai/jobs/heed-jobs.js.
// Cada uno va como va de verdad:
// · el de tierra camina y, si hace falta, nada (voyage.js), y se queda a vivir por ahí: ese pasa a ser su lugar;
// · el que vive entre el agua y la tierra (foca, pingüino, cocodrilo, rana, tortuga marina, oso polar) hace las dos cosas a su paso. La rana no entra al mar: la sal la mata;
// · el del agua va por donde haya agua, y si el lugar está en tierra llega hasta la orilla más cercana. La ballena y la orca no se arriman tanto: se varan;
// · el que vuela va derecho por arriba de todo, da unas vueltas ahí y sigue con lo suyo: el que tiene nido o colmena, vuelve;
// · el insecto que camina no sabe nadar: llega hasta donde haya tierra.
// Quedan afuera los que no andan por el mundo: pegados al fondo, enterrados (lombriz, isoca), la larva de mosca, y el krill.
// · el dragón va alto y da vueltas grandes sobre el lugar, y después vuelve a su guarida. Con una presa en las garras, primero la lleva.
import { begin, GO, stuck } from './frenzy.js';
import { hooks } from './mad.js';
import { wetAt } from './otter-swim.js?v=944';
import { ashore, swimSpeed, swimStep, voyage, wetTile } from './voyage.js?v=944';
import { burst } from '../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

const WALK = new Set(['jaguar', 'monkey', 'sloth', 'anteater', 'tortoise', 'crab', 'scorpion', 'mole', 'squirrel', 'hedgehog', 'chameleon', 'lizard']);
const POINTS = new Set(['mole', 'squirrel', 'hedgehog', 'scorpion', 'chameleon', 'lizard', 'crab']);   // en estos hx, hy es hacia dónde mira; en los demás, el centro de su territorio
const BOTH = new Set(['frog', 'turtle', 'seal', 'leopard', 'penguin', 'caiman', 'polar']);
const SEA = new Set(['kraken', 'pfish', 'tadpole', 'shark', 'octopus', 'whale', 'orca', 'seaotter', 'nymph']), ROOMY = new Set(['kraken', 'whale', 'orca', 'shark']);
const CRAWL = new Set(['ant', 'termite', 'caterpillar', 'beetle', 'spider', 'torito', 'hopper', 'cricket']);   // insectos que van por el suelo
const TURN = { whale: 0.035, orca: 0.05, shark: 0.07, caiman: 0.08, seal: 0.1, leopard: 0.08 };   // cuánto puede doblar por paso el que es largo
// Los que vuelan: [estado, casillas por tick, a qué altura].
const WING = { camazotz: ['soar', 0.09, 2.4], duck: ['fly', 0.1, 1.2], bee: ['back', 0.1, 0.5], butterfly: ['fly', 0.05, 0.6], fly: ['buzz', 0.09, 0.5], mosquito: ['buzz', 0.07, 0.5], dragonfly: ['fly', 0.1, 0.5], bat: ['out', 0.1, 1.2], swallow: ['fly', 0.12, 1.2] };
Object.assign(WING, { owl: ['fly', 0.11, 1.6], eagle: ['climb', 0.13, 2], vulture: ['climb', 0.1, 2], heron: ['fly', 0.09, 1.5], parrot: ['fly', 0.1, 1.5], fairy: ['fly', 0.08, 1.3], toucan: ['fly', 0.08, 1.4], dragon: ['soar', 0.1, 3.6] });   // (nada de GO acá arriba: los módulos se importan en círculo)
const hasNest = c => c.young && c.k !== 'bee' && WING[c.k];                // el pichón todavía no vuela
export const canGo = c => !!c && (WALK.has(c.k) || BOTH.has(c.k) || SEA.has(c.k) || CRAWL.has(c.k) || !!WING[c.k] && !hasNest(c)) && !c.sw && c.hold == null && !(c.mom && !c.mom.gone);   // la cría va con su madre, y el enjambre, con su reina
// Para contar cómo le fue si no pudo llegar justo ahí: 'camina' (no cruza el agua) | 'agua' (no sale del agua) | null.
export const boundTo = c => (CRAWL.has(c?.k) ? 'camina' : SEA.has(c?.k) ? 'agua' : null);
const trips = new WeakMap();                                               // el viaje de cada uno (no se guarda: al abrir la partida vuelve a buscar el camino)
export const heedDoing = c => { const v = c.whisp; return v?.k === 'go' && v.yes && !v.done && trips.has(c) ? (v.home ? 'nadando de vuelta a la orilla' : WING[c.k] ? 'volando adonde le dijo una voz' : c.swim || SEA.has(c.k) || BOTH.has(c.k) && trips.get(c).s ? 'nadando adonde le dijo una voz' : 'yendo adonde le dijo una voz') : null; };
const modeOf = k => (SEA.has(k) ? ROOMY.has(k) ? 'hondo' : 'agua' : CRAWL.has(k) ? 'tierra' : k === 'frog' || k === 'axolotl' ? 'dulce' : null);
const wetSpeed = c => GO[c.k].wet?.[1] * 0.7 || swimSpeed(c.k);
// Sale de lo que estaba haciendo (o termina el viaje): el que no es de WALK retoma su vida desde acá, como cuando lo suelta la mano (powers.js).
function resume(grid, c, tick) {
  trips.delete(c); if (c.k === 'mole') c.stroke = false;
  if (WALK.has(c.k)) return;
  if (c.k === 'dragon') { c.s = 'home'; c.t = 0; c.prey = c.wx = null; return; }
  c.z = CRAWL.has(c.k) || BOTH.has(c.k) || SEA.has(c.k) ? 0 : c.z; const z = c.z; hooks.landed?.(grid, c, tick); if (WING[c.k]) c.z = z;
}

function route(grid, c, T) {
  const v = c.whisp, R = voyage(grid, Math.floor(c.x), Math.floor(c.y), v.x, v.y, { id: c.k, walk: T.v, swim: GO[c.k].wet && wetSpeed(c), mode: modeOf(c.k) });
  if (!T.from || Math.hypot(T.from[0] - c.x, T.from[1] - c.y) > 2) { T.from = [c.x, c.y]; T.tries = 0; }
  T.way = R.path; v.short = R.short; T.tries++; T.near = 1e9; T.still = 0;
}
// ¿Desfallece y para a comer, tomar o dormir antes de seguir? food: lo peor entre comida y agua. A lo sumo medio día por parada: si no encontró, sigue igual.
export function rests(v, food, energy, tick) {
  if (v.pause ? food < 0.35 || energy < 0.35 : (food < 0.08 || energy < 0.03) && (v.pauseTo == null || tick > v.pauseTo + TPD / 2)) { if (!v.pause) { v.pause = true; v.pauseTo = tick + TPD / 2; } if (tick < v.pauseTo) return true; }
  v.pause = false; return false;
}
// Un paso. true: lo usó en obedecer. arrived: qué hacer al llegar (whisper.js).
export function heedStep(grid, rng, c, tick, arrived) {
  const v = c.whisp; let T = trips.get(c);
  if (!(v?.yes && !v.done && v.k === 'go' && canGo(c)) || c.nb || c.lab) { if (T) resume(grid, c, tick); return false; }
  if (!T) {
    if (stuck(c) || SEA.has(c.k) && !wetAt(grid, c.x, c.y)) return false;   // recién nacido, varado, o adentro de algo de donde no puede salir: apenas pueda
    begin(c, {}, rng); c.mv = null; T = { v: (GO[c.k]?.dry ?? GO[c.k]?.wet ?? WING[c.k])[1] * (c.k === 'jaguar' ? 0.45 : 0.6), look: 0, s: null, beat: 0 }; trips.set(c, T); if (!WING[c.k]) route(grid, c, T);
  }
  if (WING[c.k]) return fly(grid, c, T, tick, arrived);
  const wet = wetAt(grid, c.x, c.y) && (SEA.has(c.k) || !grid.passable(Math.floor(c.x), Math.floor(c.y), false));   // (sobre un puente va caminando)
  if (SEA.has(c.k) && !wet) { resume(grid, c, tick); return false; }        // el agua se fue de donde estaba
  const own = !WALK.has(c.k), K = GO[c.k];                                 // own: el agua (o el suelo) es lo suyo, no se tira a nadar por obligación
  if ((!wet || SEA.has(c.k)) && (!T.s || SEA.has(c.k)) && T.way.length > 3 && rests(v, Math.min(c.vf ?? 1, c.vw ?? 1), 1, tick)) { resume(grid, c, tick); return false; }   // desfallece: primero come o toma, y después sigue
  c.s = (wet && K.wet || !K.dry ? K.wet : K.dry)[0]; c.t = Math.max(c.t ?? 0, 5);
  if ((c.z ?? 0) > 0.05 && !K.hop) { c.z = Math.max(0, c.z - 0.06); return true; }   // baja del árbol
  c.z = 0;
  const to = T.way[0];
  if (to && (wet || T.s || wetTile(grid, to))) {
    const s = T.s ??= { x: c.x, y: c.y, hx: own ? c.hx ?? c.face ?? 1 : c.face ?? 1, hy: own ? c.hy ?? 0 : 0, sv: 0 }, r = swimStep(grid, s, T.way, wetSpeed(c) * ((c.ve ?? 1) < 0.03 ? 0.45 : 1), TURN[c.k]);
    if (SEA.has(c.k) && !wetAt(grid, s.x, s.y)) { s.x = c.x; s.y = c.y; s.sv = 0; T.dry = (T.dry ?? 0) + 1; if (T.dry % 8 === 0) { route(grid, c, T); } if (T.way.length) { const [X, Y] = T.way[0], a = X + 0.5 - c.x, b = Y + 0.5 - c.y, d = Math.hypot(a, b) || 1, q = Math.min(d, wetSpeed(c) * 0.5); if (wetAt(grid, c.x + a / d * q, c.y + b / d * q)) { s.x += a / d * q; s.y += b / d * q; } } }   // la curva lo sacaba del agua: va derecho y despacio
    c.x = s.x; c.y = s.y; if (Math.abs(s.hx) > 0.25) c.face = s.hx > 0 ? 1 : -1; if (POINTS.has(c.k) || own && c.k !== 'polar') { c.hx = s.hx; c.hy = s.hy; }
    if (own) { T.stay = Math.hypot(c.x - (T.lx ?? -9), c.y - (T.ly ?? -9)) > 0.4 ? (T.lx = c.x, T.ly = c.y, 0) : (T.stay ?? 0) + 1; if (T.stay > 200) { if (T.tries < 10) route(grid, c, T); else { T.way = []; v.short = true; } T.stay = 0; T.s = null; return true; } }
    const now = r !== 'land' && wetAt(grid, c.x, c.y); if (now !== (own ? T.in ?? now : !!c.swim) && !SEA.has(c.k)) burst(c.x, c.y, 'splash', rng); T.in = now;
    if (!own) c.swim = now ? 2 : 0; if (c.k === 'orca' || c.k === 'whale') c.dp = (c.dp ?? 0.2) + (0.08 - (c.dp ?? 0.2)) * 0.05; if (FISHY.has(c.k)) { const L = grid.lakeId?.[Math.floor(c.y) * grid.w + Math.floor(c.x)]; if (L >= 0) c.L = L; } if (c.k === 'mole') c.stroke = now; c.tx = c.x; c.ty = c.y;
    if (now && !own) c.ve = Math.max(0, (c.ve ?? 0.8) - 0.00016); if (r === 'land') T.s = null;
    return true;
  }
  if (to) {
    const X = to[0] + 0.5, Y = to[1] + 0.5, dx = X - c.x, dy = Y - c.y, d = Math.hypot(dx, dy), k = Math.min(d, T.v * (c.sk ?? 1));
    if (d < (T.way.length > 1 ? 0.4 : 0.15)) { T.way.shift(); T.near = 1e9; T.still = 0; return true; }
    if (d < T.near - 0.02) { T.near = d; T.still = 0; } else if (++T.still > 50) { if (T.tries < 10) route(grid, c, T); else { T.way = []; v.short = true; } return true; }
    if (!grid.passable(to[0], to[1], false)) { route(grid, c, T); return true; }
    if (K.hop) { T.beat += 0.24; c.z = Math.abs(Math.sin(T.beat)) * K.hop; }
    c.x += dx / d * k; c.y += dy / d * k; c.tx = X; c.ty = Y; if (Math.abs(dx) > 0.1) c.face = dx > 0 ? 1 : -1; if (POINTS.has(c.k) || own && c.k !== 'polar') { c.hx = dx / d; c.hy = dy / d; }
    return true;
  }
  c.tx = c.x; c.ty = c.y; if (K.hop) c.z = 0;                                // ya está ahí
  if (!v.home && ++T.look < 90) { if (T.look % 30 === 0) c.face = -(c.face || 1); return true; }
  const s = wet && !own && !v.home && ashore(grid, c.x, c.y);
  if (s) { v.home = true; v.sx = v.x; v.sy = v.y; [v.x, v.y] = s; route(grid, c, T); return true; }
  if (own) { resume(grid, c, tick); arrived(c, tick); return true; }
  trips.delete(c); c.t = 20; if (c.k === 'mole') c.stroke = false; if (!wet) c.swim = 0; if (!POINTS.has(c.k)) { c.hx = c.x; c.hy = c.y; }   // su territorio empieza acá
  arrived(c, tick); return true;
}
const FISHY = new Set(['pfish', 'tadpole', 'shark']);
// El que vuela: levanta vuelo, va derecho por arriba de todo, da unas vueltas sobre el lugar mirando y sigue su vida desde ahí.
function fly(grid, c, T, tick, arrived) {
  const v = c.whisp, [st, v0, alt] = WING[c.k], X = v.x + 0.5, Y = v.y + 0.5, i = Math.floor(c.y) * grid.w + Math.floor(c.x);
  if (T.there == null && !grid.lakeWet?.[i] && Math.hypot(X - c.x, Y - c.y) > 4 && rests(v, Math.min(c.vf ?? 1, c.vw ?? 1), 1, tick)) { resume(grid, c, tick); return false; }
  if (T.there == null && Math.hypot(X - c.x, Y - c.y) < 0.8) T.there = Math.atan2(c.y - Y, c.x - X);
  const big = c.k === 'dragon' || c.k === 'camazotz', R = big ? 4 : alt > 1 ? 1.6 : 0.6; let tx = X, ty = Y;
  if (T.there != null) { T.there += v0 * 0.7 / R; T.look++; tx = X + Math.cos(T.there) * R; ty = Y + Math.sin(T.there) * R * 0.6; }
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, v0 * (T.there != null ? 0.8 : 1) * Math.min(1, 0.3 + (T.up = (T.up ?? 0) + 1) / 40) * ((c.ve ?? 1) < 0.05 ? 0.6 : 1));
  const down = T.look > (big ? 420 : 90), w = tick * 0.05 + (c.ph ?? 0), goal = down && !big ? 0.15 : alt + Math.sin(w) * 0.12;
  c.x = Math.max(0.5, Math.min(grid.w - 0.5, c.x + dx / d * k)); c.y = Math.max(0.5, Math.min(grid.h - 0.5, c.y + dy / d * k));
  c.z = (c.z ?? 0) + Math.max(-0.035, Math.min(0.035, goal - (c.z ?? 0)));
  c.s = st; c.tx = tx; c.ty = ty; c.t = Math.max(c.t ?? 0, 5); c.hx = dx / d; c.hy = dy / d; c.hd = Math.atan2(dy, dx); if (Math.abs(dx) > d * 0.15) c.face = dx > 0 ? 1 : -1;
  if (c.k === 'duck') { c.land = false; c.dur = 60; c.p = 0; c.sx = c.x; c.sy = c.y; c.z0 = c.z; c.hz = 0; }   // (si algo lo interrumpe, se posa desde donde está)
  if (c.k === 'butterfly') { c.alt = c.z; c.ph = (c.ph ?? 0) + 0.3; }
  if (!down || !big && c.z > 0.3 && T.look < 200) return true;
  resume(grid, c, tick); arrived(c, tick); return true;
}
