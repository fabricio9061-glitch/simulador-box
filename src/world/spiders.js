// Las arañas de jardín (Araneus diadematus): cada una con su vida, su carácter, su hambre y su tela. Cómo viven, de las de verdad
// (uwm.edu/field-station, Wikipedia «Araneus diadematus», britishspiders.org.uk; robo de telas: PMC4610219; hembras que comen al macho: Elgar y
// Nash 1988):
// · La hembra teje entre dos plantas o contra un tronco: primero los hilos de los costados y los rayos, después la espiral pegajosa. Espera cabeza
//   abajo en el centro, o escondida arriba con una pata en un hilo que tiembla. Antes de que aclare se come la tela gastada y hace otra.
// · Lo que vuela y no ve los hilos queda pegado y patalea. Ella lo siente, corre, lo envuelve y lo muerde. A lo peligroso (la abeja) lo envuelve
//   primero. Lo que no come queda guardado en la tela. El saltamontes, a veces, la rompe y se va.
// · Es territorial: la que no tiene tela prueba suerte en la de otra, y más si la ve llena de presas. Gana casi siempre la más pesada; la otra se va,
//   lastimada a veces, y si es mucho más chica puede terminar comida.
// · El macho grande deja su tela y busca hembras por el olor de la seda. Avisa con tironcitos del hilo. Ella puede aceptarlo o comérselo: con hambre
//   y con un macho chico, más.
// · Pone una sola bolsa de huevos y la cuida hasta morirse. Las crías nacen todas juntas y quedan en un ovillo hasta la primera muda. Después
//   trepan, sueltan un hilo y se las lleva el viento. Entre ellas se comen solo con hambre (regla del dueño). De chicas, parte de lo que
//   comen es el polen que se pega en la tela.
// Nadie les dice qué hacer: cada una pesa lo que siente (think) y lo deja en b.why.
// Las telas están en grid.webs; su dueña, por número (b.sid y web.own), así se guardan con la partida.
import { being, gnat } from './being.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { die, mindOfC, scared, notices } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { remember } from '../ai/mind.js';
import { lineDry, groundVia } from './ground-path.js';
import { hidesHome, treeAt } from './trees.js';
import { covered } from './drawn-room.js';
import { coldTile } from './bug-cold.js';
import { tileAt, wetAt, lavaOn } from './anywhere.js';
import { B } from './biomes.js';
import { windAt } from './scent.js';
import { SPECIES } from '../data/species.js';
import { hatchable } from './egg-fate.js';

const WALK = 0.016, SILK = 0.028, NEAR = 3;                             // cuánto camina por tick en el suelo y por la seda; a cuánto quiere tener a otra
const FOOD = { mosquito: 0.14, fly: 0.24, butterfly: 0.36, bee: 0.34, dragonfly: 0.45, hopper: 0.42, cricket: 0.4, termite: 0.12, ant: 0.06, spider: 0.35 };
const STRONG = { mosquito: 0.0004, fly: 0.0008, butterfly: 0.004, bee: 0.0022, dragonfly: 0.008, hopper: 0.007, cricket: 0.006, termite: 0.0004, ant: 0.0004, spider: 0.01 };   // por tick, que se suelte
const SEEN = { mosquito: 0.85, fly: 0.85, butterfly: 0.55, bee: 0.4, dragonfly: 0.2, hopper: 0.8, cricket: 0.85, termite: 0.9, ant: 0.9, spider: 0.5 };   // que no vea los hilos y choque
const DART = new Set(['fly', 'hunt', 'duel', 'court']);                    // la libélula, volando suelta (la pareja unida, no)
const HOLLOW = new Set(['mouse', 'chicken', 'rabbit', 'snake', 'cobra', 'viper', 'boa']);   // pasan por abajo sin romperla
const treeJitter = (x, y) => (hash(x, y, 77) - 0.5) * 5 / 16;             // el corrimiento del árbol al dibujarlo (insects.js)
const tally = (grid, k) => { const e = grid.eth ??= {}; e[k] = (e[k] ?? 0) + 1; };
const r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const snap = o => (o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null);

export const grown = b => (b.g ?? 1) >= 1;
export const bulk = b => (0.25 + 0.75 * (b.g ?? 1)) * (b.sz ?? 1) * (b.sex === 'M' && grown(b) ? 0.7 : 1);   // el tamaño: el macho, más chico
const weight = b => bulk(b) * (0.8 + 0.4 * (b.vf ?? 0.6));              // la bien comida pesa más
export const inOpen = b => b.k === 'spider' && !b.gone && (b.z ?? 0) < 0.3 && (b.s === 'walk' || b.s === 'rest' || b.s === 'drop');   // al alcance de un pico
export const webOf = (grid, b) => (b.web == null ? null : (grid.webs ?? []).find(q => q.id === b.web && !q.gone) ?? null);
export const ownerOf = (grid, q) => (q.own == null ? null : (grid.bugs ?? []).find(b => b.sid === q.own && !b.gone) ?? null);
const nextId = grid => { grid.webSeq ??= 1 + Math.max(0, ...(grid.webs ?? []).map(q => q.id), ...(grid.bugs ?? []).map(b => b.sid ?? 0)); return grid.webSeq++; };
export const makeSpider = (grid, x, y, tick, rng, o = {}) => (being({ k: 'spider', sid: nextId(grid), x, y, z: 0, s: 'rest', t: Math.floor(rng() * 60), face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex: rng() < 0.5 ? 'M' : 'F', c: Math.floor(rng() * 4),
  g: 0, sz: 0.85 + rng() * 0.3, web: null, young: true, born: tick, agemax: Math.round((9 + rng() * 3) * DAY), ...o }));

// ---- dónde se puede tejer ----
const soft = (grid, i) => !grid.tree[i] && !(grid.treeCutUntil?.[i] > 0) && !grid.bush[i] && !grid.farm?.[i] && !grid.built?.[i] && !grid.plan?.[i] && !grid.road?.[i] && !grid.blocked?.[i] && !grid.ore?.[i] && !grid.herb?.[i] && !grid.fire?.[i];
// A qué se ata del lado s: [dónde, hasta qué alto, si es un árbol]. Los hilos salen del tronco o de la mata, no del aire.
function hold(grid, x, y, s) {
  if (!grid.inside(x, y)) return null;
  const i = y * grid.w + x;
  if (grid.hives?.some(h => h.x === x && h.y === y)) return null;        // junto a un panal no
  if (grid.bush[i]) return [x + 0.5 - s * 0.36, 0.72, false];
  const k = grid.tree[i] && treeAt(grid, i)?.[0]; if (!k || k === 'saguaro' || k === 'bush' || k === 'fern') return null;
  return [x + 0.5 + treeJitter(x, y) - s * 0.12, 1, k !== 'palm' && k !== 'date' && k !== 'banana' && k !== 'pine'];
}
// La tela que entraría con el centro en la casilla (x, y), o null: que nada quede encimado y que nada de adelante la tape.
export function siteAt(grid, x, y, old = false) {
  if (!grid.inside(x, y) || !grid.inside(x - 1, y - 1) || !grid.inside(x + 1, y + 3)) return null;
  const W = grid.w, i = y * W + x;
  if (!soft(grid, i) || (!old && grid.flower?.[i]) || !grid.passable(x, y, false) || wetAt(grid, i) || lavaOn(grid, i) || coldTile(grid, x, y) || covered(grid, i) || hidesHome(grid, i)) return null;
  for (let dy = 1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * W + dx; if (grid.tree[j] || grid.built?.[j] || covered(grid, j) || (dy === 1 && dx === 0 && (grid.bush[j] || grid.ore?.[j]))) return null; }
  if ((grid.anthills ?? []).some(a => !a.dead && Math.abs(a.x - x) < 2 && Math.abs(a.y - y) < 2) || (grid.burrows ?? []).some(a => !a.gone && Math.abs(a.x - x) < 2 && Math.abs(a.y - y) < 2)) return null;
  const L = hold(grid, x - 1, y, -1), R = hold(grid, x + 1, y, 1);
  if (!L && !R) return null;
  const at = [];
  if (L) at.push(y * W + x - 1); if (R) at.push(y * W + x + 1);
  if (L && R) {
    const cx = (L[0] + R[0]) / 2, r = Math.min(0.42, (R[0] - L[0]) / 2 - 0.06), z = Math.min(0.54, Math.min(L[1], R[1]) * 0.5 + 0.12);
    return r < 0.25 ? null : { tx: x, ty: y, x: cx, y: y + 0.98, z, r, at, ties: [[L[0], L[1]], [L[0], 0.12], [R[0], R[1]], [R[0], 0.12]] };
  }
  const s = L ? 1 : -1, P = L ?? R; if (!P[2]) return null;              // contra un solo árbol: del tronco, de la rama de arriba y de un pasto
  return { tx: x, ty: y, x: P[0] + s * 0.5, y: y + 0.98, z: 0.54, r: 0.36, at, ties: [[P[0], 0.82], [P[0], 0.18], [P[0] + s * 0.62, 1.08], [P[0] + s * 0.86, 0.02]] };
}
const flyer = b => (gnat(b) && b.s !== 'rest') || b.k === 'butterfly' || b.k === 'bee';
// Los lugares que tiene cerca, del mejor al peor. Lo que cuenta: que ande algo volando, que haya flores, agua a mano, y que no haya otra pegada.
function sites(grid, b, R, tick) {
  const X = Math.floor(b.x), Y = Math.floor(b.y), out = [], air = (grid.bugs ?? []).filter(o => !o.gone && !o.net && flyer(o) && Math.abs(o.x - b.x) < R + 4 && Math.abs(o.y - b.y) < R + 4);
  for (let y = Y - R; y <= Y + R; y++) for (let x = X - R; x <= X + R; x++) {
    const q = siteAt(grid, x, y); if (!q) continue;
    let s = hash(x, y, b.sid) * 0.7 - Math.hypot(x - X, y - Y) * 0.06;
    for (const o of air) { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d < 3.5) s += 0.5 * (1 - d / 4); }
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = (y + dy) * grid.w + x + dx; if (!grid.inside(x + dx, y + dy)) continue; if (grid.flower?.[j]) s += 0.05; if (grid.lakeWet?.[j]) s += 0.07; }
    let bad = false; for (const o of grid.webs ?? []) { const d = Math.hypot(o.x - q.x, o.y - q.y); if (!o.gone && d < NEAR) { bad = true; break; } }
    if (bad) continue;
    for (const m of b.mem?.danger ?? []) if (Math.hypot(m.x - q.x, m.y - q.y) < 2 && tick - m.at < DAY) s -= 1;   // acá la corrieron
    out.push([s, q]);
  }
  return out.sort((a, c) => c[0] - a[0]);
}
const newWeb = (grid, q, b, tick, built = 0) => { const w = { id: nextId(grid), ...q, own: b.sid, built, tear: 0, dust: 0, caught: 0, woven: tick, got: tick, prey: [] }; if (b.g < 0.9) w.r = r2(q.r * (0.5 + 0.5 * b.g)); (grid.webs ??= []).push(w); b.web = w.id; return w; };

// ---- moverse ----
function step(b, x, y, z, v) {
  const dx = x - b.x, dy = y - b.y, dz = z - (b.z ?? 0), d = Math.hypot(dx, dy, dz);
  if (d <= v) { b.x = x; b.y = y; b.z = z; return true; }
  b.x += dx / d * v; b.y += dy / d * v; b.z += dz / d * v; if (Math.abs(dx) > d * 0.15) b.face = dx > 0 ? 1 : -1;
  b.dirx = dx / d; b.dirz = (dy - dz) / d; return false;
}
// Sale caminando hacia (x, y). then: qué hace al llegar. false si no hay por dónde.
function setOff(grid, b, x, y, then, o = {}) {
  let path = [[x, y]];
  if (!lineDry(grid, b.x, b.y, x, y)) { const via = groundVia(grid, b.x, b.y, x, y, 900); if (!via) return false; path = [...via.map(p => [p[0], p[1]]), [x, y]]; }
  b.go = { path, then, ...o }; b.s = 'walk'; b.t = 0; return true;
}
const speed = b => WALK * (0.55 + 0.45 * bulk(b)) * (b.hurry > 0 ? 1.8 : 1) * (b.sex === 'M' && grown(b) ? 1.5 : 1);
const nook = q => [q.x + (q.ties[0][0] - q.x) * 0.8, q.z + (q.ties[0][1] - q.z) * 0.8];   // su escondite: donde se ata el hilo de arriba
const hangSac = q => [q.x + (q.ties[0][0] - q.x) * 0.86, Math.max(0.3, q.z + (q.ties[0][1] - q.z) * 0.55)];
function leaveWeb(grid, b) { const q = webOf(grid, b); if (q && q.own === b.sid) q.own = null; b.web = null; b.guard = undefined; }
function drop(b, tick, n) { b.s = 'drop'; b.until = tick + n; b.go = null; }   // se deja caer colgada de un hilo

// ---- la tela y lo que cae ----
// Las telas por casilla, para mirar rápido a cada bicho que vuela.
function webMap(grid, tick) {
  if (grid._webAt?.tick === tick) return grid._webAt.map;
  const map = new Map();
  const put = (q, x, y) => { const k = y * grid.w + x, l = map.get(k); if (l) l.push(q); else map.set(k, [q]); };
  for (const q of grid.webs ?? []) if (!q.gone && q.built > 0.8) {
    const a = Math.floor(q.x - q.r), b = Math.floor(q.x), c = Math.floor(q.x + q.r), t = Math.floor(q.y - 0.25), u = Math.floor(q.y + 0.25);
    put(q, a, t); if (u !== t) put(q, a, u);
    if (b !== a) { put(q, b, t); if (u !== t) put(q, b, u); }
    if (c !== a && c !== b) { put(q, c, t); if (u !== t) put(q, c, u); }
  }
  Object.defineProperty(grid, '_webAt', { value: { tick, map }, writable: true, configurable: true, enumerable: false });
  return map;
}
// Cada tick, cada bicho suelto. true: está pegado en una tela y su propio paso no corre.
export function webCatch(grid, rng, b, tick) {
  if (b.net != null) return struggle(grid, rng, b, tick);
  if (!grid.webs?.length || STRONG[b.k] == null || b.s === 'in' || b.s === 'float' || b.sw) return false;   // (el enjambre que busca casa va todo junto y no cae)
  const air = b.k === 'hopper' || b.k === 'cricket' ? b.s === 'hop' : b.k === 'ant' || b.k === 'termite' ? b.s === 'wing' : b.k === 'spider' ? b.s === 'drift' : b.k === 'dragonfly' ? DART.has(b.s) : (b.z ?? 0) > 0.08;
  if (!air) return false;
  const l = webMap(grid, tick).get(Math.floor(b.y) * grid.w + Math.floor(b.x)); if (!l) { b.by = undefined; return false; }
  const q = l.find(q => !q.gone && Math.abs(b.y - q.y) < 0.5 && Math.hypot(b.x - q.x, (b.z ?? 0) - q.z) < q.r + 0.1);
  if (!q) { b.by = undefined; return false; }
  if (b.by === q.id) return false;                                       // ya la esquivó: hasta que salga de ahí no vuelve a chocar
  b.by = q.id;
  if (rng() > SEEN[b.k] * (1 - q.tear * 0.8) * (q.built < 1 ? 0.6 : 1) || (b.k === 'spider' && q.own === b.sid)) return false;
  if (b.k === 'dragonfly') { b.s = 'fly'; b.prey = b.foe = null; }
  b.net = q.id; b.ns = b.s; b.y = q.y; b.netAt = tick; q.got = tick; q.tear = Math.min(1, q.tear + (b.k === 'hopper' ? 0.14 : 0.05)); q.shake = tick + 60;
  return true;
}
function free(b) { b.net = undefined; b.by = undefined; b.wrap = undefined; if (gnat(b)) { b.s = 'buzz'; b.t = 0; } else if (b.k === 'butterfly') { b.s = 'fly'; b.alt = 0.9; b.tx = b.x + 2; b.ty = b.y + 1; b.f = -1; } else if (b.k === 'dragonfly') { b.s = 'fly'; b.t = 0; b.to = null; } else if (b.k === 'bee') b.s = 'back'; else if (b.k === 'spider') { b.s = 'rest'; b.z = 0; b.t = 20; } else if (b.k === 'hopper' || b.k === 'cricket') { b.s = 'sit'; b.z = 0; b.t = 30; } else b.s = b.ns ?? b.s; }
export { free as unstick };
function struggle(grid, rng, b, tick) {
  const q = (grid.webs ?? []).find(o => o.id === b.net && !o.gone);
  if (!q || q.built < 0.5) { free(b); return false; }
  if (tick % 25 === 0) q.shake = tick + 25;                              // patalea: la tela tiembla
  if (!b.wrap && rng() < STRONG[b.k] * (0.6 + q.tear)) { q.tear = Math.min(1, q.tear + (b.k === 'hopper' || b.k === 'cricket' ? 0.2 : 0.06)); tally(grid, 'telaEscapa'); scared(b, q.x, q.y, tick, 'spider', 0.6); free(b); b.by = q.id; return false; }
  return true;
}
// Terminó con un bicho: queda envuelto en la tela, y lo va comiendo.
function pack(grid, q, b, p, tick) {
  die(p, 'araña'); q.prey.push({ k: p.k, dx: r2(p.x - q.x), dz: r2((p.z ?? 0) - q.z), left: r2((FOOD[p.k] ?? 0.1) * (p.k === 'spider' ? bulk(p) : 1)) });
  if (q.prey.length > 6) q.prey.shift();
  q.caught++; b.kills = (b.kills ?? 0) + 1; remember(b, 'food', q.x, q.y, tick, 0.6, p.k); tally(grid, 'aranaCaza');
}
export function eat(b, n) { const k = 0.45 + 0.55 * bulk(b); fed(b, n / k); if ((b.g ?? 1) < 1) b.g = Math.min(1, b.g + n / k * 3); }   // lo que come la hace crecer: la vida entera le dura poco más de un año, y se hace grande antes de la mitad

// ---- pensar ----
const mine = (grid, b) => { const q = webOf(grid, b); return q && q.own === b.sid ? q : null; };
const stuckIn = (grid, q) => (grid.bugs ?? []).filter(o => o.net === q.id && !o.gone);
// Una hembra lista, por el olor de su seda.
function smellHer(grid, b) {
  let best = null, bd = 13;
  for (const o of grid.bugs) {
    if (o.k !== 'spider' || o.sex !== 'F' || o.gone || !grown(o) || o.mated || o.web == null || (b.no === o.sid)) continue;
    const q = mine(grid, o); if (!q) continue;
    const d = Math.hypot(o.x - b.x, o.y - b.y) * (q.suitor && q.suitor !== b.sid ? 1.6 : 1); if (d < bd) { bd = d; best = [o, q, d]; }
  }
  return best;
}
// La tela ajena que más le tienta de las que tiene cerca: la llena de presas, o la que quedó sola.
function prize(grid, b) {
  let best = null, bs = -9;
  for (const o of grid.webs ?? []) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (o.gone || o.built < 0.5 || o.sac || d > 8 || o.id === b.quit) continue; const s = Math.min(4, o.caught) * 0.25 + (o.own == null ? 1.5 : 0) - d * 0.05; if (s > bs) { bs = s; best = o; } }
  return best;
}
// Desde su tela siente que otra camina cerca: tira de los hilos y la corre. El macho que viene a cortejar no cuenta, ni una mucho más grande.
function chase(grid, b, q, tick) {
  for (const o of grid.bugs) {
    if (o.k !== 'spider' || o === b || o.gone || o.s !== 'walk' || o.go?.then === 'court' || o.go?.then === 'steal' || (o.foeAt ?? 0) > tick || Math.abs(o.x - q.x) > 1.6 || Math.abs(o.y - q.y) > 1.6 || weight(o) > weight(b) * 1.25) continue;
    o.foeAt = tick + 400; o.hurry = 200; b.foe = tick + 50; q.shake = tick + 50; b.s = 'hub'; b.px = q.x + Math.sign(o.x - q.x) * q.r * 0.6; b.pz = q.z - q.r * 0.3; b.t = 60;
    scared(o, q.x, q.y, tick, 'spider', 0.6); if (o.go?.then === 'spin' && Math.hypot(o.go.site.x - q.x, o.go.site.y - q.y) < NEAR + 1) { o.go = null; o.s = 'rest'; o.t = 5; } tally(grid, 'aranaEcha'); return;
  }
}
function think(grid, rng, b, tick, env) {
  const m = mindOfC(b), q = mine(grid, b), male = b.sex === 'M' && grown(b), S = {}, vf = b.vf ?? 0.6;
  if (q) {
    const left = q.prey.length > 0, worn = q.built < 1 || q.tear > 0.55, dawn = env.hour >= 3 && env.hour < 6.5, old = tick - q.woven > 0.7 * DAY;
    S.Rest = 0.25 + (1 - m.nervous) * 0.2; S.Hide = (env.night ? 0.05 : 0.22) + m.nervous * 0.3 + (env.wet ? 0.35 : 0);
    if (left && vf < 0.93) S.Eat = 0.35 + (1 - vf) * 1.4;
    if (!env.wet && !b.guard && (worn || (dawn && old))) S.Weave = worn ? (dawn || env.night || q.built < 0.5 ? 0.95 : 0.5) + (1 - vf) * 0.3 : 0.8;
    if (!b.guard && tick - q.got > (1 + (1 - m.curious)) * DAY && vf < 0.5) S.Move = 0.3 + (0.5 - vf) * 1.6;
    if (b.mated && !b.laid && vf > 0.5 && tick > b.layAt) S.Lay = 1.1;
    if (b.guard) S.Guard = 0.9;
    if (male) S.Call = 0.9;                                              // ya es grande: deja la tela y sale a buscar
  } else {
    S.Rest = 0.12 + (1 - (b.ve ?? 1)) * 0.5 + (env.wet ? 0.5 : 0) + (male && !env.night && b.s === 'rest' ? 0.45 : 0);
    S.Explore = 0.3 + m.curious * 0.2 + m.active * 0.15;
    if (!male) {
      S.Weave = 0.8 + (1 - vf) * 0.3;
      if ((b.beaten ?? 0) < tick && prize(grid, b)) S.Steal = 0.6 + m.bold * 0.6 + (1 - vf) * 0.5 - m.nervous * 0.4;   // al lado hay una ya hecha: la valiente o la hambrienta la quiere
    } else S.Call = 0.65 + m.social * 0.2;
  }
  return decide(b, tick, rng, { can: Object.keys(S), night: false, extra: S });
}
function act(grid, rng, b, want, tick, env) {
  const q = mine(grid, b), male = b.sex === 'M' && grown(b);
  b.t = 60 + Math.floor(rng() * 90);
  if (q) {
    const [nx, nz] = nook(q);
    if (want === 'Hide') { b.s = 'nook'; b.px = nx; b.pz = nz; } else if (want === 'Rest') { b.s = 'hub'; b.px = q.x; b.pz = q.z; }
    else if (want === 'Eat') b.s = 'eat';
    else if (want === 'Weave') { b.s = 'spin'; if (q.built >= 1 || q.tear > 0.3) { eat(b, 0.012 + Math.min(0.05, q.dust * (b.g < 0.7 ? 1 : 0.4))); if (q.dust > 0.02) tally(grid, 'aranaPolen'); q.built = 0; q.dust = 0; q.tear = 0; for (const o of stuckIn(grid, q)) free(o); if (rng() < 0.5) q.prey = []; } }   // primero se come la gastada
    else if (want === 'Lay') { b.s = 'lay'; b.t = 220; [b.px, b.pz] = hangSac(q); } else if (want === 'Guard') { b.s = 'guard'; [b.px, b.pz] = hangSac(q); b.px += (q.x - b.px) * 0.3; }
    else { if (want === 'Move') { tally(grid, 'aranaSeMuda'); remember(b, 'danger', q.x, q.y, tick, 0.4); b.quit = q.id; } leaveWeb(grid, b); b.s = 'climb'; }   // se va: baja por el tronco
    return;
  }
  if (want === 'Call') {
    const h = smellHer(grid, b);
    if (h && setOff(grid, b, h[1].x + (b.x < h[1].x ? -0.45 : 0.45), h[1].y, 'court', { web: h[1].id })) return;
    want = 'Explore';
  }
  if (want === 'Steal') {
    const best = prize(grid, b);
    if (best && setOff(grid, b, best.x + (b.x < best.x ? -0.4 : 0.4), best.y, 'steal', { web: best.id })) return;
    want = 'Weave';
  }
  if (want === 'Weave' && !male) {
    for (const [, s] of sites(grid, b, 7, tick).slice(0, 3)) if (setOff(grid, b, s.x, s.y, 'spin', { site: s })) return;
    b.lost = (b.lost ?? 0) + 1;                                          // acá no hay de dónde colgarla
    if (b.g < 0.5 && b.lost > 1 && !env.wet && !env.night) { b.lost = 0; b.s = 'drift'; b.t = 60 + Math.floor(rng() * 120); return; }
    want = 'Explore';
  }
  if (want === 'Explore') for (let k = 0; k < 6; k++) {
    const a = rng() * 6.283, r = 2 + rng() * 5, x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r, i = tileAt(grid, x, y);
    if (i >= 0 && !wetAt(grid, i) && !coldTile(grid, x, y) && grid.passable(Math.floor(x), Math.floor(y), false) && setOff(grid, b, x, y, 'rest')) return;
  }
  b.s = 'rest'; b.z = 0;
}

// ---- cada tick ----
export function spiderStep(w, grid, rng, b, tick, env) {
  if (b.sid == null) b.sid = nextId(grid);
  b.young = !grown(b);
  if (b.hurry > 0) b.hurry--;
  const q = b.web != null ? webOf(grid, b) : null;
  if (b.web != null && !q && b.s !== 'ball') { b.web = null; b.guard = undefined; if (!['walk', 'rest', 'drift', 'drop'].includes(b.s)) { b.s = 'climb'; } }   // se cayó la tela
  switch (b.s) {
    case 'ball': return ball(grid, rng, b, tick, env, q);
    case 'drift': return drift(grid, rng, b, tick);
    case 'drop': b.z = Math.max(0.02, b.z - 0.05); if (tick >= b.until) { if (q) { b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 40; } else { b.s = 'rest'; b.t = 10; b.z = 0; } } return;   // y vuelve a subir por el hilo
    case 'climb': b.z = Math.max(0, b.z - 0.02); if (b.z <= 0) { b.s = 'rest'; b.t = 5; } return;
    case 'rest': b.z = 0; if (wetAt(grid, tileAt(grid, b.x, b.y))) return afloat(grid, rng, b, tick); b.wt = undefined; if (--b.t <= 0) act(grid, rng, b, think(grid, rng, b, tick, env), tick, env); return;
    case 'walk': return walk(grid, rng, b, tick, env);
    case 'court': return court(grid, rng, b, tick);
    case 'mate': if (tick > (b.until ?? 0) || !q) { b.s = 'hub'; b.px = q?.x; b.pz = q?.z; b.t = 20; } return;   // quieta mientras él se acerca (court); si no llegó, sigue con lo suyo
    case 'duel': return duel(grid, rng, b, tick);
  }
  if (!q) { b.s = 'climb'; return; }
  const v = SILK * (0.5 + 0.5 * bulk(b));
  const hit = b.s !== 'lay' && b.s !== 'run' && b.s !== 'wrap' && (tick + b.sid) % 5 === 0 ? stuckIn(grid, q)[0] : null;   // siente temblar los hilos
  if (hit && ((b.vf ?? 1) < 0.96 || q.prey.length < 3)) { b.s = 'run'; b.at = hit.e ?? null; b.prey = null; }
  if ((b.s === 'hub' || b.s === 'nook' || b.s === 'guard') && (tick + b.sid) % 15 === 0) chase(grid, b, q, tick);
  switch (b.s) {
    case 'spin': {                                                       // los hilos de los costados, los rayos y la espiral, de afuera hacia el centro
      q.built = Math.min(1, q.built + 1 / 420); const p = q.built, a = p < 0.35 ? Math.floor(p * 40) * 2.4 : p * 70, r = p < 0.35 ? q.r * Math.abs(Math.sin(p * 63)) : q.r * (1 - (p - 0.35) / 0.65 * 0.85);
      step(b, q.x + Math.cos(a) * r, q.y, q.z + Math.sin(a) * r, 0.05);
      if (q.built >= 1) { q.woven = tick; q.got = Math.max(q.got, tick - DAY * 0.5); q.tear = 0; b.vf = Math.max(0.02, (b.vf ?? 0.5) - 0.02); b.spun = (b.spun ?? 0) + 1; b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 60; tally(grid, 'telaNueva'); }
      return; }
    case 'run': {
      const l = stuckIn(grid, q); let p = l.find(o => o.e === b.at) ?? l[0];
      if (!p) { b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 20; return; }
      if (!step(b, p.x, q.y, p.z, v * 1.5)) return;
      if (p.k === 'bee' && mindOfC(b).bold < 0.35 && rng() < 0.6) { tally(grid, 'aranaSuelta'); free(p); q.tear = Math.min(1, q.tear + 0.1); b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 60; return; }   // con ese aguijón, mejor cortarle los hilos
      p.wrap = 1; b.at = p.e; b.s = 'wrap'; b.t = gnat(p) || p.k === 'termite' || p.k === 'ant' ? 25 : 55; return; }
    case 'wrap': { const p = stuckIn(grid, q).find(o => o.e === b.at); if (!p) { b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 20; return; } if (--b.t <= 0) { pack(grid, q, b, p, tick); b.s = 'eat'; b.t = 80; } return; }
    case 'eat': {
      const p = q.prey[q.prey.length - 1]; if (!p) { b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 10; return; }
      if (step(b, q.x + p.dx, q.y, q.z + p.dz + 0.04, v) && tick % 10 === 0) { const n = Math.min(0.012, p.left); p.left = r2(p.left * 1000 - n * 1000) / 1000; eat(b, n); if (p.left <= 0.004) q.prey.pop(); }
      if ((b.vf ?? 0) > 0.985) b.t = 0; break; }
    case 'lay': if (step(b, b.px, q.y, b.pz, v) && b.t === 1) lay(grid, rng, b, q, tick); break;
    default: step(b, b.px ?? q.x, q.y, b.pz ?? q.z, v);
  }
  if (--b.t <= 0) act(grid, rng, b, think(grid, rng, b, tick, env), tick, env);
}
// Cayó al agua: es tan liviana que no se hunde enseguida. La chica suelta un hilo y vuela; la grande patalea hasta la orilla, si llega.
function afloat(grid, rng, b, tick) {
  b.wt = (b.wt ?? 0) + 1;
  if (b.g < 0.5 && b.wt > 60) { b.wt = undefined; b.s = 'drift'; b.t = 80 + Math.floor(rng() * 150); return; }
  if (b.wt > 900) { die(b, 'ahogada'); return; }
  if (b.wt % 40 === 1) {
    b.shore = null; let bd = 99; const X = Math.floor(b.x), Y = Math.floor(b.y);
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const d = Math.hypot(dx, dy); if (d < bd && grid.inside(X + dx, Y + dy) && !wetAt(grid, (Y + dy) * grid.w + X + dx) && grid.terrainPassable(X + dx, Y + dy)) { bd = d; b.shore = [X + dx + 0.5, Y + dy + 0.5]; } }
  }
  if (b.shore) step(b, b.shore[0], b.shore[1], 0, WALK * 0.7);
}
function walk(grid, rng, b, tick, env) {
  b.z = 0; const g = b.go, p = g?.path?.[0]; if (!p) { b.s = 'rest'; b.t = 5; return; }
  const x = b.x, y = b.y, there = step(b, p[0], p[1], 0, speed(b)), i = tileAt(grid, b.x, b.y);
  if (i < 0 || wetAt(grid, i) || lavaOn(grid, i)) { b.x = x; b.y = y; b.s = 'rest'; b.t = 20; b.go = null; return; }
  if (tick % 20 === 0) meet(grid, rng, b, tick);
  if (!there || b.s !== 'walk') return;
  g.path.shift(); if (g.path.length) return;
  b.go = null;
  const q = g.web != null ? (grid.webs ?? []).find(o => o.id === g.web && !o.gone) : null;
  if (g.then === 'spin') {
    const s = siteAt(grid, g.site.tx, g.site.ty);
    if (s && !(grid.webs ?? []).some(o => !o.gone && Math.hypot(o.x - s.x, o.y - s.y) < NEAR)) { newWeb(grid, s, b, tick); b.lost = 0; b.s = 'spin'; return; }
  } else if (g.then === 'court' && q?.own != null) { b.s = 'court'; b.cw = q.id; b.t = 160 + Math.floor(rng() * 160); q.suitor = b.sid; return; }
  else if (g.then === 'steal' && q) {
    if (q.own == null) { q.own = b.sid; b.web = q.id; b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 40; tally(grid, 'telaVacia'); return; }   // estaba sola: se la queda
    b.s = 'duel'; b.cw = q.id; b.t = 90; return;
  }
  b.s = 'rest'; b.t = 20 + Math.floor(rng() * 60);
}
// Dos que se cruzan en el suelo: la que tiene hambre se come a la que es mucho más chica. Entre hermanas también, pero solo con hambre.
function meet(grid, rng, b, tick) {
  if ((b.vf ?? 1) > 0.35) return;
  for (const o of grid.bugs) {
    if (o.k !== 'spider' || o === b || o.gone || o.net != null || o.z > 0.35 || Math.abs(o.x - b.x) > 0.35 || Math.abs(o.y - b.y) > 0.35 || weight(o) > weight(b) * (grown(b) ? 0.5 : 0.98) || rng() > 0.5) continue;
    devour(grid, b, o, tick, kin(b, o) ? 'aranaHermana' : 'aranaComeArana'); return;
  }
}
const kin = (a, o) => a.brood != null && a.brood === o.brood;
function devour(grid, b, o, tick, key) { leaveWeb(grid, o); die(o, 'araña'); b.kills = (b.kills ?? 0) + 1; eat(b, FOOD.spider * Math.max(0.35, bulk(o))); b.ateAt = tick; b.ate = key; tally(grid, key); }

// ---- las crías ----
// Recién nacidas: todas en un ovillo hasta la primera muda. La que nació con poco alimento y tiene hambre se come a una hermana.
function ball(grid, rng, b, tick, env, q) {
  const spread = tick < (b.boo ?? 0) ? 0.3 : 0.09;                        // si las tocan se desparraman, y vuelven a juntarse
  if ((tick + b.sid) % 40 === 0) { const a = rng() * 6.283, r = Math.sqrt(rng()) * spread; b.tx = b.bx + Math.cos(a) * r; b.tz = Math.max(0.05, b.bz + Math.sin(a) * r); }
  step(b, b.tx ?? b.bx, b.by0, b.tz ?? b.bz, 0.006);
  if ((tick + b.sid) % 60 === 0 && (b.vf ?? 1) < 0.3 && rng() < 0.12 + mindOfC(b).bold * 0.15) {
    const o = grid.bugs.find(o => o !== b && o.k === 'spider' && o.s === 'ball' && !o.gone && kin(b, o) && Math.hypot(o.x - b.x, o.z - b.z) < 0.25 && (o.vf ?? 1) <= (b.vf ?? 1) + 0.35);
    if (o) devour(grid, b, o, tick, 'aranaHermana');
  }
  if (tick >= b.out1 && !env.wet && env.hour >= 8 && env.hour < 18 && rng() < 0.004) { b.s = 'drift'; b.web = null; b.t = 40 + Math.floor(rng() * 120); tally(grid, 'aranaVuela'); }   // trepa, suelta un hilo y el viento se la lleva
}
function drift(grid, rng, b, tick) {
  const wd = grid.wind ?? windAt(grid, tick), v = 0.05 + wd.s * 0.09; b.t--;
  b.x += Math.cos(wd.a) * v + Math.sin(tick * 0.05 + b.ph) * 0.02; b.y += Math.sin(wd.a) * v + Math.cos(tick * 0.04 + b.ph) * 0.02; b.face = Math.cos(wd.a) >= 0 ? 1 : -1;
  const i = tileAt(grid, b.x, b.y);
  if (i < 0) { b.gone = true; tally(grid, 'aranaSeFue'); return; }        // se la llevó el viento, lejos de la isla
  const ok = !wetAt(grid, i) && !coldTile(grid, b.x, b.y) && grid.terrainPassable(i % grid.w, (i / grid.w) | 0) && !lavaOn(grid, i);
  b.z += clamp((b.t > 0 || !ok ? 1.7 : 0) - b.z, -0.02, 0.02);
  if (b.t < -500) { die(b, 'ahogada'); return; }                          // el viento la dejó mar adentro
  if (b.t <= 0 && ok && b.z <= 0.03) { b.z = 0; b.s = 'rest'; b.t = 30; }
}

// ---- el macho ----
function court(grid, rng, b, tick) {
  const q = (grid.webs ?? []).find(o => o.id === b.cw && !o.gone), f = q && ownerOf(grid, q);
  if (!f || f.sex !== 'F' || f.mated) { b.s = 'climb'; return; }
  const side = b.x < q.x ? -1 : 1, near = f.s === 'mate';
  if (f.net != null || f.s === 'wrap' || f.s === 'run' || f.s === 'drop') { b.t = Math.max(b.t, 40); return; }
  const rival = grid.bugs.find(o => o !== b && o.k === 'spider' && !o.gone && o.s === 'court' && o.cw === q.id);
  if (rival && b.sid > rival.sid && !near) { const lose = weight(b) * (0.8 + rng() * 0.4) < weight(rival) * (0.8 + rng() * 0.4) ? b : rival; lose.s = 'climb'; lose.no = f.sid; lose.hurry = 200; scared(lose, q.x, q.y, tick, 'spider', 0.4); tally(grid, 'machosPelean'); return; }
  if (!near) {
    step(b, q.x + side * q.r * 1.02, q.y, q.z + 0.1, SILK * 0.5);
    if (tick % 30 < 12) q.shake = tick + 6;                              // toca los hilos a su manera: así ella sabe que no es una mosca
    if (--b.t > 0) return;
    if (tempted(rng, f, b, 1)) { bite(grid, rng, f, b, tick); return; }
    if (rng() < 0.75) { f.s = 'mate'; b.s = 'court'; b.t = 90; b.close = 1; f.until = tick + 200; } else { b.t = 100; if (rng() < 0.4) { b.s = 'climb'; b.no = f.sid; } }
    return;
  }
  if (!step(b, f.x + side * 0.05, q.y, f.z - 0.08, SILK * 0.7) || --b.t > 0) return;
  f.mated = 1; f.dad = snap(b); f.layAt = tick + Math.round((0.4 + rng() * 0.5) * DAY); f.s = 'hub'; f.px = q.x; f.pz = q.z; f.t = 60; q.suitor = null; b.close = 0; b.wed = (b.wed ?? 0) + 1; b.no = f.sid; tally(grid, 'aranasSeAparean');
  if (tempted(rng, f, b, 0.8)) bite(grid, rng, f, b, tick); else { b.s = 'climb'; b.hurry = 200; }
}
// ¿Le gana el apetito? Con hambre y con un macho chico, más; el grande casi siempre se salva.
function tempted(rng, f, b, k) { const h = 1 - (f.vf ?? 0.6), size = bulk(b) / bulk(f); return rng() < k * clamp(0.06 + h * h * 0.9 + (mindOfC(f).bold - 0.5) * 0.25 + (0.7 - size) * 0.7, 0.02, 0.85); }
function bite(grid, rng, f, b, tick) {
  const q = mine(grid, f); f.s = 'hub'; if (q) { f.px = q.x; f.pz = q.z; q.suitor = null; } f.t = 60;
  if (rng() < 0.4 + mindOfC(b).nervous * 0.25) { drop(b, tick, 60); b.hurry = 300; b.no = f.sid; b.scares = (b.scares ?? 0) + 1; scared(b, f.x, f.y, tick, 'spider', 0.8); tally(grid, 'machoEscapa'); return; }
  devour(grid, f, b, tick, 'aranaComeMacho');
}

// ---- pelear por una tela ----
function duel(grid, rng, b, tick) {
  const q = (grid.webs ?? []).find(o => o.id === b.cw && !o.gone), o = q && ownerOf(grid, q);
  if (!q) { b.s = 'climb'; return; }
  step(b, q.x + (b.x < q.x ? -1 : 1) * q.r, q.y, q.z, SILK * 0.6);
  if (!o) { q.own = b.sid; b.web = q.id; b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 40; return; }
  q.shake = tick + 10; o.foe = tick + 20;
  if (o.s !== 'mate' && o.s !== 'lay') { o.s = 'hub'; o.px = q.x + (b.x < q.x ? -1 : 1) * q.r * 0.45; o.pz = q.z; o.t = 30; }   // la dueña sale a la orilla y sacude
  if (--b.t > 0) return;
  const wb = weight(b), wo = weight(o) * 1.12 * (o.guard ? 1.3 : 1), win = rng() < 1 / (1 + Math.exp(-(wb - wo) * 9)), a = win ? b : o, l = win ? o : b;
  tally(grid, win ? 'telaRobada' : 'telaDefendida'); a.won = (a.won ?? 0) + 1;
  if (weight(l) < weight(a) * 0.55 && (a.vf ?? 1) < 0.5 && rng() < 0.5) devour(grid, a, l, tick, 'aranaComeArana');
  else {
    if (Math.abs(wb - wo) < 0.12) { l.vh = Math.max(0.05, (l.vh ?? 1) - 0.3); a.vh = Math.max(0.05, (a.vh ?? 1) - 0.1); }   // parejas: llegan a morderse
    if (win) l.web = null; l.guard = undefined; drop(l, tick, 40); l.hurry = 300; l.beaten = tick + DAY / 2; scared(l, q.x, q.y, tick, 'spider', 0.8);
  }
  if (win) { q.own = b.sid; b.web = q.id; b.s = 'hub'; b.px = q.x; b.pz = q.z; b.t = 60; } else { o.px = q.x; o.t = 40; }
}

// ---- la bolsa de huevos ----
function lay(grid, rng, b, q, tick) {
  const n = 8 + Math.round((b.vf ?? 0.5) * 9), [sx, sz] = hangSac(q);
  q.sac = { n, laid: tick, hatch: tick + Math.round((2.5 + rng()) * DAY), dx: r2(sx - q.x), dz: r2(sz - q.z), par: [snap(b), b.dad ?? snap(b)], c: b.c, rich: r2(b.vf ?? 0.5) };
  b.laid = 1; b.guard = 1; b.vf = Math.max(0.15, (b.vf ?? 0.5) - 0.2); b.agemax = Math.min(b.agemax, (b.age ?? 0) + Math.round((3.2 + rng() * 2) * DAY)); tally(grid, 'aranaPone');   // la cuida hasta morirse
}
function hatch(grid, rng, q, tick) {
  const s = q.sac, brood = nextId(grid); q.sac = null; q.shed = tick;
  for (let k = 0, n = hatchable(rng, 'spider', s.n, 0.2 + Math.max(0, 0.4 - s.rich) * 0.5); k < n; k++) {   // con la madre mal comida, menos
    const x = q.x + s.dx, z = q.z + s.dz, b = makeSpider(grid, x + (rng() - 0.5) * 0.12, q.y, tick, rng, { z: z + (rng() - 0.5) * 0.1, s: 'ball', c: rng() < 0.75 ? s.c : Math.floor(rng() * 4), par: s.par, brood, bx: r2(x), bz: r2(z), by0: q.y, out1: tick + Math.round((0.7 + rng() * 0.3) * DAY), vf: clamp(0.32 + s.rich * 0.35 + rng() * 0.3, 0.32, 0.95) });   // lo que trae de yema depende de lo que comió la madre
    grid.bugs.push(b);
  }
  tally(grid, 'aranasNacen');
}

// ---- lo que las rodea ----
// Cada 10 ticks: quién pasa cerca. Un animal grande se lleva la tela por delante. La miedosa se deja caer de un hilo; la valiente sacude la tela.
export function spiderSense(w, grid, rng, b, near, tick, night, peck) {
  if (b.net != null || b.s === 'drift' || b.aloft) return;
  const X = Math.floor(b.x), Y = Math.floor(b.y), q = webOf(grid, b);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const e of near.get((Y + dy) * grid.w + X + dx) ?? []) {
    const p = w.get(e, 'Position'), id = w.get(e, 'Species').id, d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d > 1.1) continue;
    if (inOpen(b) && peck(e, id, d)) return;
    const saw = notices(w, b, { x: p.x, y: p.y, e }, d, night); if (!saw || tick - (b.scareAt ?? -1e9) < 80) continue;
    if (b.s === 'ball') { b.boo = tick + 120; b.scareAt = tick; continue; }
    if (q && b.z > 0.1) { if (d < 0.8 && !b.guard && mindOfC(b).nervous > mindOfC(b).bold && b.s !== 'lay') { scared(b, p.x, p.y, tick, id, 0.2); drop(b, tick, 120); } else { b.scareAt = tick; q.shake = tick + 40; } }
    else if (inOpen(b)) { scared(b, p.x, p.y, tick, id, 0.3); b.hurry = 60; if (b.s === 'rest') b.t = Math.min(b.t, 3); }
  }
}
export function tearWebs(w, grid, near, tick) {
  for (const q of grid.webs ?? []) {
    if (q.gone || !q.built) continue;
    for (const e of [...near.get(Math.floor(q.y - 0.3) * grid.w + Math.floor(q.x)) ?? []]) {
      const id = w.get(e, 'Species').id, p = w.get(e, 'Position'); if (HOLLOW.has(id) || (SPECIES[id]?.scale ?? 1) < 0.8 || Math.hypot(p.x - q.x, p.y + 0.3 - q.y) > 0.28) continue;
      q.built = 0; q.tear = 0; q.prey = []; q.dust = 0; tally(grid, 'telaRota'); for (const o of stuckIn(grid, q)) free(o);
      const o = ownerOf(grid, q); if (o && o.z > 0.1 && o.s !== 'ball' && !o.guard) { scared(o, p.x, p.y, tick, id, 0.4); drop(o, tick, 90); }
      break;
    }
  }
}
// Cada 50 ticks: el estado de las telas, los huevos y las que llegan.
export function spiderLife(grid, rng, tick) {
  const bl = grid.bugLife; if (!bl?.flyInit) return;
  const webs = grid.webs ??= [];
  if (!bl.spiderInit) { bl.spiderInit = 1; if (!grid.bugs.some(b => b.k === 'spider')) seed(grid, rng, tick); }
  const rain = grid.weather === 'rain';
  for (const q of webs) {
    const c = siteAt(grid, q.tx, q.ty, true);                            // ¿sigue estando de dónde cuelga?
    if (!c || q.at.some(i => !c.at.includes(i))) { drown(grid, q, tick); continue; }
    if (rain) q.tear = Math.min(1, q.tear + 0.012);
    else if (q.built > 0.8 && tick % 500 === 0) { let f = 0; const X = Math.floor(q.x), Y = Math.floor(q.y); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.inside(X + dx, Y + dy) && grid.flower?.[(Y + dy) * grid.w + X + dx]) f++; q.dust = Math.min(0.12, q.dust + 0.0025 + f * 0.0016); }   // el polen que trae el aire
    const o = ownerOf(grid, q); if (!o) q.own = null;
    if (q.own != null) q.hand = undefined;
    if (q.own == null) { q.tear = Math.min(1, q.tear + (q.hand ? 0.0035 : 0.012)); if (q.tear >= 1 && !q.sac && !grid.bugs.some(b => b.s === 'ball' && b.web === q.id && !b.gone)) drown(grid, q, tick); }   // abandonada: se deshace sola
    if (q.sac && tick >= q.sac.hatch) hatch(grid, rng, q, tick);
  }
  if (webs.some(q => q.gone)) grid.webs = webs.filter(q => !q.gone);
  const few = grid.bugs.reduce((n, b) => n + (b.k === 'spider' && !b.gone ? 1 : 0), 0) < 5 && !grid.webs.some(q => q.sac);
  if (few && tick - (bl.spiderCame ?? -1e9) > 3 * DAY) {                // casi no quedan: el viento trae unas crías de otro lado
    bl.spiderCame = tick;
    for (let k = 0; k < 12; k++) { const x = rng() * grid.w, y = rng() * grid.h, i = tileAt(grid, x, y); if (wetAt(grid, i) || coldTile(grid, x, y)) continue; grid.bugs.push(makeSpider(grid, x, y, tick, rng, { g: 0.3, z: 1.6, s: 'drift', t: 40, vf: 0.8 })); }
  }
}
function drown(grid, q, tick) {                                          // la tela se cae: cortaron la planta, se quemó o hicieron algo ahí
  q.gone = true; for (const o of stuckIn(grid, q)) free(o);
  for (const b of grid.bugs) if (b.k === 'spider' && b.web === q.id && b.s !== 'ball') { b.web = null; b.guard = undefined; if (!b.gone) drop(b, tick, 40); }
}
// Desde Terreno (nature-small.js). Poner: una tela entera y sin dueña donde haya de qué colgarla; dura unos cuatro días si no la encuentra ninguna. Devuelve la casilla, o -1.
export function putWeb(grid, tx, ty, reach, tick) {
  let best = null, bd = reach + 0.01;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const d = Math.hypot(dx, dy); if (d >= bd) continue; const s = siteAt(grid, tx + dx, ty + dy); if (!s || webClose(grid, s)) continue; bd = d; best = s;
  }
  if (!best) return -1;
  (grid.webs ??= []).push({ id: nextId(grid), ...best, own: null, built: 1, tear: 0, dust: 0, caught: 0, woven: tick, got: tick, prey: [], hand: 1 }); grid._webAt = undefined;
  return best.ty * grid.w + best.tx;
}
const webClose = (grid, s) => (grid.webs ?? []).some(o => !o.gone && Math.hypot(o.x - s.x, o.y - s.y) < NEAR);
export const whyNoWeb = (grid, x, y) => { const s = siteAt(grid, x, y); return s && webClose(grid, s) ? 'Muy cerca de otra tela: las arañas no quieren vecinas' : 'Ahí no hay de dónde colgarla: va entre dos plantas o contra el tronco de un árbol, con el claro libre adelante'; };
export const websSeen = grid => (grid.webs ?? []).filter(q => !q.gone && q.built > 0.1).map(o => ({ o, at: [[o.x, o.y - o.z]], r: 0.65 }));
// Sacar: la dueña baja por un hilo y lo que estaba pegado se suelta. Si hay huevos, la bolsa queda colgada de unas hebras y la madre la sigue cuidando.
export function cutWeb(grid, q, tick) {
  const o = ownerOf(grid, q), free1 = stuckIn(grid, q).length; grid._webAt = undefined;
  if (q.sac) { for (const b of stuckIn(grid, q)) free(b); q.built = 0; q.tear = 0; q.prey = []; q.dust = 0; return 'La bolsa de huevos quedó colgada de unos hilos' + (o ? ', y la madre la cuida' : ''); }
  for (const b of grid.bugs) if (b.k === 'spider' && b.s === 'ball' && b.web === q.id && !b.gone) { b.web = null; drop(b, tick, 40); }
  drown(grid, q, tick); grid.webs = grid.webs.filter(p => p !== q);
  return o ? 'La araña bajó por un hilo: ahora decide dónde tejer otra' : free1 ? 'Se soltó lo que estaba pegado' : '';
}
// Mundo nuevo (o partida de antes): unas cuantas ya instaladas, de edades distintas, donde hay de qué colgarse y algo que cazar.
function seed(grid, rng, tick) {
  let land = 0; for (let i = 0; i < grid.w * grid.h; i++) if (grid.map.bio[i] >= B.beach) land++;
  const want = clamp(Math.round(land / 550), 6, 24), pool = [];
  for (let k = 0; k < 9000 && pool.length < want * 14; k++) { const x = Math.floor(rng() * grid.w), y = Math.floor(rng() * grid.h), q = siteAt(grid, x, y); if (q) { let s = rng(); for (const o of grid.bugs) if (flyer(o) && Math.hypot(o.x - q.x, o.y - q.y) < 3) s += 0.3; pool.push([s, q]); } }
  pool.sort((a, b) => b[0] - a[0]);
  let n = 0;
  for (const [, q] of pool) {
    if (n >= want) break;
    if (grid.webs.some(o => Math.hypot(o.x - q.x, o.y - q.y) < NEAR)) continue;
    const kid = n % 3 === 2, age = kid ? 1 + rng() * 1.5 : 3 + rng() * 3, b = makeSpider(grid, q.x, q.y, tick, rng, { sex: 'F', g: kid ? 0.35 + rng() * 0.5 : 1, born: Math.round(tick - age * DAY), z: q.z, s: 'hub', px: q.x, pz: q.z, vf: 0.55 + rng() * 0.35 });
    if (kid && rng() < 0.5) b.sex = 'M';
    newWeb(grid, q, b, tick, 1); grid.bugs.push(b); n++;
    if (!kid && n % 4 !== 1) grid.bugs.push(makeSpider(grid, q.x + (rng() < 0.5 ? -1 : 1) * 0.3, q.y + 0.2, tick, rng, { sex: 'M', g: 1, born: Math.round(tick - age * DAY), vf: 0.8 }));   // y un macho que anda buscando cerca
  }
}
// Quien juega las suelta: una hembra, un macho y dos jóvenes, en el suelo. Buscan solas dónde tejer.
export function releaseSpiders(grid, x, y, tick, rng = Math.random) {
  for (const [sex, g] of [['F', 1], ['M', 1], ['F', 0.5], ['M', 0.4]]) (grid.bugs ??= []).push(makeSpider(grid, x + 0.5 + (rng() - 0.5) * 1.2, y + 0.5 + (rng() - 0.5) * 0.8, tick, rng, { sex, g, out: 1, born: Math.round(tick - (1 + g * 2.5) * DAY), vf: 0.6 + rng() * 0.3 }));
  return 'Soltaste arañas: cada una busca entre qué plantas tejer. Se corren de su tela, y el macho grande sale a buscar hembra';
}
export function spiderDown(b) { b.web = null; b.go = null; b.guard = undefined; b.net = undefined; b.s = 'rest'; b.z = 0; b.t = 20; b.out = 1; }   // la soltaron de la mano o de un tornado

// ---- guardar ----
const SAVED = ['sid', 'g', 'sz', 'web', 'mated', 'dad', 'layAt', 'guard', 'brood', 'bx', 'bz', 'by0', 'out1', 'kills', 'spun', 'won', 'wed', 'scares', 'beaten', 'no', 'quit', 'vw', 've'];
export const packSpider = b => { const o = { z: r2(b.z ?? 0), st: ['ball', 'drift'].includes(b.s) ? b.s : b.web != null ? 'hub' : 'rest' }; for (const k of SAVED) if (b[k] != null) o[k] = b[k]; return o; };
export const unpackSpider = b => ({ ...b, s: b.st ?? 'rest', st: undefined, px: undefined, pz: undefined, z: b.st === 'rest' ? 0 : b.z ?? 0 });

// ---- en palabras ----
const NAMES = { mosquito: ['mosquito', 'mosquitos'], fly: ['mosca', 'moscas'], butterfly: ['mariposa', 'mariposas'], bee: ['abeja', 'abejas'], dragonfly: ['libélula', 'libélulas'], hopper: ['saltamontes', 'saltamontes'], cricket: ['grillo', 'grillos'], termite: ['termita', 'termitas'], ant: ['hormiga con alas', 'hormigas con alas'], spider: ['araña', 'arañas'] };
const count = l => { const n = {}; for (const p of l) n[p.k] = (n[p.k] ?? 0) + 1; return Object.entries(n).map(([k, v]) => `${v} ${NAMES[k]?.[v === 1 ? 0 : 1] ?? k}`).join(', '); };
const doing = (b, q, tick) => {
  if (b.net != null) return '¡quedó pegada en la tela de otra!';
  if ((b.foe ?? 0) > tick) return '¡sacude la tela para echar a una intrusa!';
  switch (b.s) {
    case 'ball': return tick < (b.boo ?? 0) ? 'algo tocó el ovillo: se desparraman' : 'amontonada con sus hermanas hasta la primera muda';
    case 'drift': return 'volando con el viento, colgada de un hilo';
    case 'drop': return 'se dejó caer de un hilo: espera que pase el peligro';
    case 'climb': return 'bajando por un hilo';
    case 'rest': return b.wt ? '¡cayó al agua! Patalea para llegar a la orilla' : 'quieta entre el pasto';
    case 'walk': return b.go?.then === 'court' ? 'siguiendo el olor de la seda de una hembra' : b.go?.then === 'steal' ? 'yendo a la tela de otra: la quiere para ella' : b.go?.then === 'spin' ? 'yendo a donde va a tejer' : 'caminando, busca un lugar';
    case 'court': return b.close ? 'apareándose' : 'dándole tironcitos al hilo para que la hembra sepa que no es una mosca';
    case 'mate': return 'con un macho';
    case 'duel': return '¡peleando por una tela!';
    case 'spin': return !q || q.built < 0.35 ? 'tejiendo: tira los hilos de los costados y los rayos' : 'tejiendo la espiral pegajosa';
    case 'run': return '¡algo cayó! Corre por los hilos'; case 'wrap': return 'envolviendo a su presa en seda'; case 'eat': return 'comiendo lo que guardó en la tela';
    case 'nook': return 'escondida arriba, con una pata en el hilo que tiembla'; case 'lay': return 'haciendo la bolsa de seda para sus huevos'; case 'guard': return 'cuidando su bolsa de huevos';
    default: return 'cabeza abajo en el centro de su tela, esperando';
  }
};
export function spiderInfo(grid, b) {
  const tick = grid.tickNow ?? 0, q = mine(grid, b), male = b.sex === 'M', name = !grown(b) ? (b.g < 0.15 ? 'Arañita recién nacida' : 'Araña de jardín joven') : male ? 'Araña de jardín macho' : 'Araña de jardín';
  const did = [b.kills ? `Cazó ${b.kills}` : '', b.spun ? `Tejió ${b.spun} ${b.spun === 1 ? 'tela' : 'telas'}` : '', b.won ? `Ganó ${b.won} ${b.won === 1 ? 'pelea' : 'peleas'} por una tela` : '', b.wed ? 'Ya tuvo pareja' : '', b.scares ? 'Se salvó de una hembra que se lo quería comer' : '', b.ate === 'aranaComeMacho' ? 'Se comió a un macho' : b.ate === 'aranaHermana' ? 'Con hambre, se comió a una hermana' : ''].filter(Boolean).join('. ');
  const what = !grown(b) ? `Creció ${Math.round(b.g * 100)}%` : male ? 'De grande ya no teje: sale a buscar hembras, y alguna se lo puede comer' : b.guard ? 'Puso una sola vez y se queda con sus huevos hasta morirse' : 'No deja que otra se arrime a su tela';
  return `<strong>${name}</strong>${doing(b, q, tick)} · ${q?.prey.length ? `Guardado en la tela: ${count(q.prey)}. ` : ''}${what}${did ? `. ${did}` : ''}. Se la comen las gallinas, los patos, las ranas y los ratones cuando anda por el suelo, y los tucanes y los monos en su tela`;
}
export function spiderThought(b, tick) {
  if (b.net != null) return '¡Quedé pegada! Esta tela no es mía.';
  if ((b.foe ?? 0) > tick) return '¡Fuera de acá! Esta tela es mía.';
  const hungry = (b.vf ?? 1) < 0.4;
  if (b.ate === 'aranaHermana' && tick - (b.ateAt ?? -1e9) < 400) return 'Tenía tanta hambre que me comí a una hermana.';
  if (b.ate === 'aranaComeMacho' && tick - (b.ateAt ?? -1e9) < 400) return 'Tenía hambre, y él estaba ahí.';
  switch (b.s) {
    case 'ball': return hungry ? 'Tengo mucha hambre, y acá solo están mis hermanas...' : 'Nos quedamos todas juntas hasta cambiar la piel.';
    case 'drift': return '¡Me lleva el viento! A ver dónde caigo.'; case 'drop': return 'Me colgué de un hilo: que no me vea.';
    case 'walk': return b.go?.then === 'court' ? 'Huelo la seda de una hembra: voy con cuidado.' : b.go?.then === 'steal' ? 'Esa tela está llena de comida. La quiero.' : b.go?.then === 'spin' ? 'Ahí hay de dónde colgarme: voy a tejer.' : 'Busco un lugar que me guste.';
    case 'court': return b.close ? 'Que no se enoje, que no se enoje...' : 'Toco el hilo despacito: soy yo, no una mosca.'; case 'mate': return 'Este me gusta. Por ahora.'; case 'duel': return '¡Dame esa tela!';
    case 'spin': return 'Un hilo más, otra vuelta: tiene que quedar pareja.'; case 'run': return '¡Tiembla el hilo! Algo cayó.'; case 'wrap': return 'Quietito: te envuelvo y no te vas más.'; case 'eat': return 'Qué rico. El resto lo guardo.';
    case 'nook': return hungry ? 'Tengo hambre. No suelto el hilo: algo tiene que caer.' : 'Desde acá arriba nadie me ve, y si cae algo lo siento.'; case 'lay': return 'Los envuelvo bien en seda, que no pasen frío.'; case 'guard': return 'No me muevo de al lado de mis huevos.';
    case 'rest': return b.sex === 'M' && !b.young ? 'Descanso un rato y sigo buscando hembra.' : 'No tengo tela. Tengo que encontrar dónde hacerla.'; default: return hungry ? 'Hace rato que no cae nada. Tengo hambre.' : 'Espero quieta: algo va a caer.';
  }
}
// La ficha de una tela.
export function webInfo(grid, q) {
  const tick = grid.tickNow ?? 0, o = ownerOf(grid, q), l = stuckIn(grid, q), days = v => { const d = Math.max(0, v - tick) / DAY; return d < 1 ? 'menos de un día' : `${Math.round(d)} ${Math.round(d) === 1 ? 'día' : 'días'}`; };
  const act = q.sac ? `Con una bolsa de ${q.sac.n} huevos · nacen en ${days(q.sac.hatch)}` : !o ? 'Abandonada: se va deshaciendo' : q.built < 1 ? o.s === 'spin' ? 'La está tejiendo' : 'Rota: la tiene que hacer de nuevo' : l.length ? `¡Cayó ${count(l)}!` : q.tear > 0.4 ? 'Gastada y con agujeros' : 'Entera, lista para atrapar';
  return { act, body: `<p>${o ? 'Es de una araña de jardín, que no deja que otra se arrime' : 'Quien pase primero se la puede quedar'}. ${q.prey.length ? `Envuelto en seda hay: ${count(q.prey)}. ` : ''}${q.caught ? `Ya cayeron ${q.caught}. ` : ''}Se ata a las plantas de al lado: si las cortan, se cae. Antes de que aclare la araña se come los hilos viejos y teje otra.</p>` };
}
export const webNear = (grid, x, y, r) => { let best = null, bd = 1e9; for (const q of grid.webs ?? []) { const d = Math.hypot(q.x - x, q.y - q.z - y); if (!q.gone && (q.built > 0.1 || q.sac) && d < Math.max(q.r, r * 0.6) && d < bd) { bd = d; best = q; } } return best; };
