// Madrigueras de los roedores (conejos y ratones de campo) y su despensa. Nada aparece hecho: cada uno decide en su
// cabeza cuándo cavar, cuánto guardar y cuándo comer de lo guardado, según su carácter y lo que le pasó.
// · Cavar lleva tiempo: primero se ve un raspón, después un pozo con la tierra afuera y al final la boca del túnel con
//   su montículo. En la tierra nevada, con el suelo helado, cuesta más. Si la despensa se llena, el previsor la agranda.
// · La despensa es comida de verdad que se saca del mundo: semillas del pasto alto, espigas del trigo de los campos y
//   bayas de las matas (ratones); pasto que se corta y se lleva (conejos). Se lleva en la boca, de a poco. Las bayas
//   se pudren en unos días y el pasto se seca y se pierde de a poco; las semillas duran.
// · Se come de la despensa cuando afuera no se puede: de noche (o de día, el ratón), con peligro cerca o
//   si no queda pasto a la vista.
// · Las crías nacen adentro, en un nido de pasto, y se quedan escondidas hasta que pueden salir; la madre entra a
//   amamantarlas.
// · El zorro escarba la entrada (los de adentro escapan por otra boca; a las crías no les da el tiempo) y la serpiente
//   se mete por el túnel. El jabalí y el cerdo suelto huelen la despensa bajo tierra: hozan hasta abrirla y se la comen. El agua inunda la madriguera; el fuego quema el pasto guardado cerca de la boca.
// · Lo que cada uno aprende: si pasó hambre con la despensa vacía, desde ahí guarda más; las crías
//   salen con la costumbre de la madre. Si se la asaltaron, puede mudarse a otra parte.
import { dozes } from '../ai/sleep.js';
import { dislike } from './habitat.js';
import { icy } from './ice-isle.js';
import { isSnake } from '../data/snake-kinds.js?v=905';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { B } from './biomes.js';
import { covered } from './drawn-room.js';
import { denRoom } from './on-den.js';
import { coldAt, coldFor } from './frost.js';
import { FARM, nibbleCrop } from './farm.js';
import { findPath } from '../ai/pathfinding.js';
import { tileOf } from '../ai/senses.js';
import { closeIn, bodyFood, spotFood, FEET } from '../ai/reach.js';
import { mindOf, remember, raiseAlarm, dangerAt, bestMemory, strength, aName as kindName } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText, burst } from '../core/fx.js';
import { clamp } from '../core/math.js';
import { denCard } from './fox-den.js';
import { ateCrop, troubleText } from './den-trouble.js';
import { unwelcome, lodgerLine, lodgerGrid } from '../ai/lodgers.js?v=905';
import { NEST_ZONE, nestTaken, marksNear, firstBreeder } from '../ai/territory.js';

// Cómo cava, guarda y cría cada especie. days: días de trabajo para terminar el túnel. carry: bocados que lleva en la
// boca por viaje. cap/room: lo que entra en la despensa (y cuánto suma cada cámara nueva). kitDays: días que las crías
// pasan adentro antes de salir.
export const KIND = {
  // La suricata y el tejón de la miel no guardan comida (cap 0). Las suricatas comparten una sola, con muchas bocas; el tejón se cava una por noche.
  meerkat: { name: 'Madriguera', who: 'suricatas', kids: ['suricatita', 'suricatitas'], days: 0.6, carry: 0, foods: [], cap: 0, room: 0, crowd: 16, kitDays: 1.2, r: 11, join: 0.95, joinR: 26 },
  ratel: { name: 'Madriguera', who: 'tejones de la miel', kids: ['tejoncito', 'tejoncitos'], days: 0.06, carry: 0, foods: [], cap: 0, room: 0, crowd: 1, kitDays: 3, r: 9, join: 0 },
  // La nutria: un túnel en la orilla, tapizado de pasto. La madre la usa con sus crías; el macho anda por la suya.
  otter: { name: 'Guarida', who: 'nutrias', kids: ['cría de nutria', 'crías de nutria'], days: 0.2, carry: 0, foods: [], cap: 0, room: 0, crowd: 1, kitDays: 3, r: 9, join: 0 },
  // El cerdo hormiguero se cava una grande cada pocos días; la que deja la usan los otros.
  aardvark: { name: 'Madriguera', who: 'cerdos hormigueros', kids: ['cerdito hormiguero', 'cerditos hormigueros'], days: 0.12, carry: 0, foods: [], cap: 0, room: 0, crowd: 1, kitDays: 2.5, r: 10, join: 0 },
  rabbit: { name: 'Madriguera', who: 'conejos', days: 0.7, carry: 3, foods: ['grass', 'berries'], cap: 36, room: 18, crowd: 7, kitDays: 1.6, r: 9 },
  mouse: { name: 'Ratonera', who: 'ratones', days: 0.3, carry: 2, foods: ['wheat', 'seeds', 'berries'], cap: 20, room: 10, crowd: 6, kitDays: 0.8, r: 7 },
};
// Lo que alimenta cada bocado guardado y cuánto se pierde por día.
export const FOOD = {
  seeds: { v: 0.1, one: 'semilla', many: 'semillas', rot: 0 },
  wheat: { v: 0.13, one: 'espiga de trigo', many: 'espigas de trigo', rot: 0 },
  grass: { v: 0.075, one: 'bocado de pasto', many: 'bocados de pasto', rot: 0.07 },
  berries: { v: 0.12, one: 'baya', many: 'bayas', rot: 0.3 },
};
const EAT_ORDER = ['berries', 'grass', 'wheat', 'seeds'];        // primero lo que se echa a perder
const GOOD = new Set([B.desert, B.meadow, B.savanna, B.hills, B.forest, B.cherry, B.jungle, B.frost]);
export const NAMES = ['del Trébol', 'del Sauce', 'de la Loma', 'del Claro', 'de las Piedras', 'del Pasto Alto', 'Vieja', 'Escondida', 'del Arroyo', 'de la Zarza', 'Honda', 'del Roble', 'del Cardo', 'de la Mata', 'del Espino', 'de la Cuesta'];
const need = v => (1 - v) ** 2;
const TPD = TICKS_PER_DAY;

export const isBurrower = id => !!KIND[id];
// ¿Está a salvo bajo tierra? (adentro de una madriguera terminada que nadie está asaltando): lo de afuera no lo despierta ni lo hace huir.
export const safeInside = (grid, b, tick) => { if (!b?.inDen || b.burrow == null) return false; const o = list(grid).find(x => x.id === b.burrow); return !!o && (o.prog ?? 1) >= 0.5 && !((o.raid?.until ?? 0) > tick); };
// Escondido en la madriguera con hambre: come de la despensa (si hay). Devuelve si comió.
export function snack(grid, b, n, tick) {
  const o = burrowById(grid, b.burrow);
  if (!o || n.hunger > 0.6 || tick % 15) return false;
  const k = EAT_ORDER.find(k => (o.larder?.[k] ?? 0) >= 1);
  if (!k) return false;
  o.larder[k] -= 1; o.eaten = (o.eaten ?? 0) + 1; n.hunger = Math.min(1, n.hunger + FOOD[k].v);
  return true;
}
let G = null;                                                     // la grilla de la partida (para textos y el mapa mental)
export const gridNow = () => G ?? {};
export const burrowOf = id => (G ? burrowById(G, id) : null);         // la madriguera por su número (con la grilla de la partida)
const list = grid => (grid.burrows ??= []);
const nameOfKind = sp => KIND[sp]?.name ?? 'Madriguera de zorros';      // la de los zorros vive en world/fox-den.js
export const burrowById = (grid, id) => id == null ? null : list(grid).find(b => b.id === id) ?? null;
export const larderTotal = b => Object.values(b?.larder ?? {}).reduce((t, n) => t + n, 0);
export const capOf = b => { const K = KIND[b.sp] ?? KIND.rabbit; return K.cap + (b.rooms ?? 0) * K.room; };
export const done = b => (b?.prog ?? 1) >= 1;
// Con el túnel a mitad de cavar ya es hondo: se puede meter a dormir o a esconderse (el nido y la despensa, cuando esté terminada).
export const hideable = b => (b?.prog ?? 1) >= 0.5;
// Cuánto miedo le tiene al cielo cerca de su cueva: lo que recuerda de aves de presa que vio u oyó por ahí estos días (de
// noche, el búho; de día, el águila). No sabe cuántas hay: sabe lo que vio y oyó. Anota cuál le da más miedo.
const SKY_AT = { night: new Set(['owl']), day: new Set(['eagle', 'hawk']) };
function skyFear(b, x, y, tick, night) {
  let s = 0, top = 0, k = null;
  for (const m of b.mem?.danger ?? []) {
    if (!m.k || !SKY_AT[night ? 'night' : 'day'].has(m.k)) continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d >= 9) continue;
    const v = strength(m, 'danger', tick) * (1 - d / 9);
    s += v; if (v > top) { top = v; k = m.k; }
  }
  b.holeK = k;
  return s;
}
// La madriguera a la que puede correr desde (x, y), a menos de R casillas: la suya si está cerca; con un ave encima
// (panic), la boca más cercana que haya, sea de quien sea. Tiene que estar terminada y sin nadie escarbándola.
export function refuge(grid, b, x, y, R, tick, panic = false) {
  const mine = burrowById(grid, b?.warren), ok = o => o && o.sp !== 'fox' && hideable(o) && !raided(o, tick) && (panic || !unwelcome(b, o, tick));   // con el ave encima entra igual, aunque lo hayan echado
  if (!panic && ok(mine) && Math.hypot(mine.x - x, mine.y - y) < R) return mine;
  let best = null, bd = R;
  for (const o of list(grid)) {
    if (!ok(o)) continue;
    const d = Math.hypot(o.x - x, o.y - y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
const raided = (b, tick) => (b.raid?.until ?? 0) > tick;
export function note(b, tick, txt) { (b.log ??= []).unshift({ t: tick, txt }); if (b.log.length > 5) b.log.length = 5; }
// Una madriguera vieja (de una partida anterior) se completa con lo nuevo.
function fix(grid, b) {
  if (b.id == null) b.id = nextBurrow(grid);
  b.sp ??= 'rabbit'; b.prog ??= 1; b.larder ??= {}; b.rooms ??= 0; b.dmg ??= 0;
  b.used ??= grid.tickNow ?? 0;
}

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const near = (ctx, e, b, r = 1.5) => { const p = ctx.w.get(e, 'Position'); return Math.hypot(b.x + 0.5 - p.x, b.y + 0.5 - p.y) <= r; };

// ---------------- quiénes viven en cada una (se cuenta una vez por tick) ----------------
let who = { tick: -1, w: null, m: new Map() };
// El número de una madriguera nueva. burrowSeq no se guarda con la partida: al abrirla empezaba de 1 y repetía el de otra que ya estaba.
export const nextBurrow = grid => (grid.burrowSeq = (grid.burrows ?? []).reduce((m, o) => Math.max(m, o.id ?? 0), grid.burrowSeq ?? 0) + 1);
export function residents(w, id, tick) {
  if (who.tick !== tick || who.w !== w) {
    const m = new Map(), nurse = new Map();
    for (const e of w.query('Brain', 'Species')) {
      const b = w.get(e, 'Brain');
      if (b.warren == null && b.burrow == null) continue;
      const add = (k, key) => { if (k == null) return; let r = m.get(k); if (!r) m.set(k, r = { home: [], inside: [], kits: [] }); if (!r[key].includes(e)) r[key].push(e); };
      const id = w.get(e, 'Species').id;
      if (w.has(e, 'Health') && (isBurrower(id) || id === 'fox')) { add(b.warren, 'home'); if (b.kit) { add(b.warren, 'kits'); const mom = w.get(e, 'Family')?.mother; if (mom != null) nurse.set(mom, b.warren); } }
      if (b.inDen && b.burrow != null) add(b.burrow, 'inside');
    }
    who = { tick, w, m, nurse };
  }
  return who.m.get(id) ?? { home: [], inside: [], kits: [] };
}

// En qué madriguera tiene a sus crías (las que todavía no salen), o null. La madre no se muda mientras tanto, y si quedó viviendo en otra vuelve igual a darles de mamar.
export function kitDen(w, e, tick) { residents(w, -1, tick); return who.nurse.get(e) ?? null; }

// ---------------- el carácter previsor ----------------
// Cuánto piensa en los días malos: los cautelosos y hogareños guardan más; los inquietos y curiosos viven al día. Suma lo
// que aprendió (pasó hambre) y la costumbre que le dejó la madre.
export function foresight(w, e) {
  const m = mindOf(w, e), b = w.get(e, 'Brain');
  return clamp(0.15 + 0.3 * m.nervous + 0.25 * (1 - m.curious) + 0.15 * (1 - m.active) + (b.hoardLearn ?? 0), 0.05, 1);
}
// Cuánto quiere tener guardado (bocados).
export function larderGoal(w, e, b) {
  return capOf(b) * Math.min(1, 0.55 * (0.45 + foresight(w, e))) + (w.has(e, 'Pregnancy') ? capOf(b) * 0.2 : 0);
}

// ---------------- dónde cavar ----------------
// ¿El dibujo de una piedra taparía la boca? Es más ancha y más alta que su casilla.
const stony = (grid, i) => !!grid.ore && [0, -1, 1, grid.w, grid.w - 1, grid.w + 1].some(d => grid.ore[i + d]);
export function siteScore(grid, w, e, x, y, sp, tick = 0) {
  if (!grid.inside(x, y) || !grid.passable(x, y)) return -1;
  const i = y * grid.w + x;
  if (!GOOD.has(grid.map.bio[i]) || icy(grid, i) || grid.brook?.[i] || grid.blocked[i] || grid.built[i] || grid.plan?.[i] || grid.farm?.[i] || grid.tree[i] || grid.road?.[i] || grid.bush?.[i] || stony(grid, i)) return -1;
  if ((grid.fire?.[i] ?? 0) > 0 || (grid.burnt?.[i] ?? 0) > 40) return -1;
  const gap = sp === 'mouse' ? 2.5 : 4;
  for (const o of list(grid)) if (Math.hypot(o.x - x, o.y - y) < (o.sp === 'fox' && sp !== 'fox' ? gap + 4 : gap)) return -1;   // al lado de los zorros, no
  if ((grid.anthills ?? []).some(a => Math.hypot(a.x - x, a.y - y) < 2)) return -1;
  if ((grid.bearDens ?? []).some(o => Math.hypot(o.x - x, o.y - y) < 4)) return -1;   // en la puerta de un oso, no
  for (const q of w.query('Structure', 'Position')) {                      // en medio del campamento o del almacén de la gente, tampoco: lo taparía
    const c = w.get(q, 'Position'); if (['stash', 'camp', 'storage'].includes(w.get(q, 'Structure').kind) && Math.abs(c.x - x) < 4 && Math.abs(c.y - y) < 4) return -1;
  }
  const dim = denRoom(grid, 'burrow', x, y, sp); if (dim < 0) return -1;   // su dibujo entero no pisa nada, ni lo tapa un árbol (on-den.js)
  let s = 1 - dim, cover = 0, water = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {   // cerca de matas o árboles (para esconderse) y lejos del agua (se inunda)
    const tx = x + dx, ty = y + dy;
    if (!grid.inside(tx, ty)) continue;
    const j = ty * grid.w + tx;
    if (grid.bush?.[j] || grid.tree[j]) cover++;
    if (!grid.passable(tx, ty, false)) water++;
  }
  if (sp === 'otter' && !water) return -1;                                // la nutria, al revés que todos: pegada al agua
  s += Math.min(3, cover) * 0.35 + (sp === 'otter' ? 0.6 : -water * 0.5);
  if (grid.map.bio[i] === B.hills) s += 0.3;                            // en la loma no se inunda
  s += (grid.grass[i] ?? 0) * 0.4;
  const b = w.get(e, 'Brain');
  s -= dangerAt(b, x, y) * 2;                                            // no donde lo asustaron
  if (NEST_ZONE[sp] && w.get(e, 'Sex')?.sex === 'F') s -= Math.min(3, marksNear(b, x, y, NEST_ZONE[sp], tick)) * 0.4;   // la ratona: no donde olió a otra que cría
  return s;
}
const evictedFrom = (b, tick) => (b.evicted && tick - b.evicted.at < 6 * TPD ? b.evicted : null);
// Cuánto se aleja del lugar que le taparon. El ratón se muda cerca (vive en unas pocas casillas); los demás, bien lejos, y el atrevido menos.
// El conejo cabeza dura vuelve una vez a abrir la misma boca, como los de verdad cuando la tierra quedó floja.
const reopens = (w, e) => w.get(e, 'Species').id === 'rabbit' && !w.get(e, 'Brain').stubborn && mindOf(w, e).bold > 0.62;
const evictGap = (w, e) => (reopens(w, e) ? 0 : w.get(e, 'Species').id === 'mouse' ? 8 - 3 * mindOf(w, e).bold : 15 - 6 * mindOf(w, e).bold);
const farmNear = (grid, x, y) => { for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (grid.inside(x + dx, y + dy) && grid.farm?.[(y + dy) * grid.w + x + dx]) return true; return false; };
const cropBy = (grid, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.farm?.[(y + dy) * grid.w + x + dx]) return true; return false; };   // ahí ya aran: la tierra se mueve todos los días y no vuelve a abrirla
function pickSite(ctx, e, sp) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain');
  const away = b.moveOut ? burrowById(grid, b.moveOut) : null;           // se muda: lejos de la que asaltaron
  const ev = evictedFrom(b, ctx.tick), gap = ev ? evictGap(w, e) : 0;     // la gente le tapó la suya: bien lejos de ahí y de los campos
  if (ev && !gap) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (!cropBy(grid, ev.x + dx, ev.y + dy) && siteScore(grid, w, e, ev.x + dx, ev.y + dy, sp, ctx.tick) >= 0) return [ev.x + dx, ev.y + dy];
  const [cx, cy] = away || ev ? [p.x, p.y] : b.home ?? [p.x, p.y];
  let best = null, bs = 0.2;
  for (let k = 0; k < (ev ? 90 : 40); k++) {
    const r = 1 + rng() * (ev ? 16 : 7), a = rng() * 6.283, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
    let s = siteScore(grid, w, e, x, y, sp, ctx.tick);
    if (s < 0) continue;
    if (ev) { const d = Math.hypot(x - ev.x, y - ev.y); if (d < gap) continue; s += Math.min(1, d / 20) - (farmNear(grid, x, y) ? 0.9 : 0); }
    if (away) s += Math.min(2, Math.hypot(x - away.x, y - away.y) / 6);
    s -= Math.hypot(x - p.x, y - p.y) * 0.05 + 4 * dislike(grid, sp, p.x, p.y, x, y, b.likes);   // el de la nieve cava en la nieve
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}

// La madriguera que dejó vacía un cerdo hormiguero, cerca y sin nadie: la aprovechan los demás (y él mismo, si pasa de nuevo por ahí).
function emptyHole(ctx, e, id) {
  if (id === 'mouse' || id === 'otter') return null;                                       // al ratón le queda enorme
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'); let best = null, bd = id === 'aardvark' ? 9 : 16;
  for (const o of list(grid)) {
    if (o.sp !== 'aardvark' || o.id === b.moveOut || o.id === b.warren || !hideable(o) || raided(o, tick) || dangerAt(b, o.x, o.y) > 0.6) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y); if (d >= bd) continue;
    const R = residents(w, o.id, tick); if (R.home.length || R.inside.length) continue;
    bd = d; best = o;
  }
  return best;
}
// Una madriguera que ya estaba cuando empezó la isla (main.js: el grupo de suricatas).
export const homeFits = (grid, x, y, sp = 'meerkat') => { const i = y * grid.w + x; if (!grid.inside(x, y) || !grid.passable(x, y) || !GOOD.has(grid.map.bio[i]) || grid.tree[i] || grid.bush?.[i] || grid.built?.[i] || grid.brook?.[i] || stony(grid, i) || denRoom(grid, 'burrow', x, y, sp) < 0) return false;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!grid.inside(x + dx, y + dy) || !grid.passable(x + dx, y + dy, false)) return false;
  return !(grid.anthills ?? []).some(a => Math.hypot(a.x - x, a.y - y) < 2) && !list(grid).some(o => Math.hypot(o.x - x, o.y - y) < 5); };
export function foundWarren(grid, sp, x, y, tick) {
  const id = nextBurrow(grid), o = { id, x, y, sp, name: NAMES[(id * 7) % NAMES.length], prog: 1, rooms: 0, dmg: 0, larder: {}, owner: null, dug: tick, used: tick, log: [] };
  list(grid).push(o); return o;
}

// ---------------- sus ganas (desde ai/utility.js) ----------------
// Suma al puntaje de cada tarea lo que piensa de su madriguera. Devuelve opciones especiales si es una cría escondida.
export function warrenOptions(ctx, e, sp, n, restTime, milk, o) {
  const { w, grid, tick } = ctx, id = w.get(e, 'Species').id, K = KIND[id];
  G = grid;
  const b = w.get(e, 'Brain');
  if (K) {
    const stage = lifeStage(w, e), own = burrowById(grid, b.warren), job = b.job?.type;
    if (b.warren != null && !own) b.warren = null;                     // se derrumbó o se inundó
    if (b.kit) {                                                        // cría adentro: no sale hasta que pueda
      const age = w.get(e, 'Age')?.ticks ?? 0;
      if (!own || age > K.kitDays * TPD) { b.kit = false; if (own) { floatText(own.x + 0.5, own.y - 0.2, 'Primera salida', '#e8dcc0'); note(own, tick, `${aName(e, w)} salió por primera vez`); } }
      else { for (const k of Object.keys(o)) o[k] = 0; o.StayIn = 4; return; }
    }
    if (stage === 'young' || w.get(e, 'Livestock')) return;
    const cradle = w.get(e, 'Sex')?.sex === 'F' ? kitDen(w, e, tick) : null; if (cradle != null) { b.moveOut = null; if (own?.id !== cradle && burrowById(grid, cradle)) b.warren = cradle; }
    const f = foresight(w, e), adult = true, fright = b.fledAt != null && tick - b.fledAt < 600;
    // La ratona sin lugar para su nido (junto a su cueva huele una y otra vez las marcas de otra que cría): después de
    // medio día así, en época de criar, se va a cavar la suya más allá, donde no huela a otra con cría.
    // O la cueva ya está llena de grandes (las crías no cuentan: están en el nido de su madre): la que no es la dueña,
    // después de medio día así en época de criar, se va a cavar la suya.
    const packed = w.get(e, 'Sex')?.sex === 'F' && own && done(own) && own.owner !== e && !b.moveOut
      && residents(w, own.id, tick).home.filter(o => lifeStage(w, o) === 'adult').length > K.crowd + 1;
    if (NEST_ZONE[id] && w.get(e, 'Sex')?.sex === 'F' && own && done(own) && !b.moveOut && nestTaken(b, own.x, own.y, id, tick, n.cond ?? n.hunger, firstBreeder(w, e))) {
      b.nestFull ??= tick;
      if (tick - b.nestFull > TPD * 0.5 && ctx.rng() < 0.05) { b.moveOut = own.id; b.moveWhy = 'porque al lado de la otra no había lugar para su nido'; b.nestFull = null; }
    } else if (packed) {
      b.nestFull ??= tick;
      if (tick - b.nestFull > TPD * 0.5 && ctx.rng() < 0.05) { b.moveOut = own.id; b.moveWhy = 'porque en la cueva ya no había lugar para otro nido'; b.nestFull = null; }
    } else b.nestFull = null;
    // Cavar: no tiene dónde vivir, la suya quedó a medio hacer o rota, se muda, o hay que agrandarla.
    let dig = 0;
    if (job === 'Dig') dig = 0.42;
    else if (own && (!done(own) || own.dmg > 0.3)) dig = 0.26 + 0.2 * f + (fright ? 0.1 : 0) + (w.has(e, 'Pregnancy') && !hideable(own) ? 0.35 : 0);   // preñada: necesita el túnel para el nido
    else if (!own || b.moveOut) {
      dig = 0.16 + 0.24 * f + (w.has(e, 'Pregnancy') ? 0.35 : 0) + (fright ? 0.12 : 0);
    } else if (residents(w, own.id, tick).home.length > K.crowd && own.owner !== e) dig = 0.15 + 0.2 * f;   // la cueva de la madre ya no da abasto: se independiza
    else if (done(own) && (own.rooms ?? 0) < 2 && larderTotal(own) > capOf(own) * 0.85) dig = 0.12 + 0.2 * f;   // la despensa no da abasto: otra cámara
    if (cradle != null && own && done(own) && own.dmg <= 0.3 && job !== 'Dig') dig = 0;   // con crías adentro no se va a cavar otra
    const roofless = !own || !hideable(own);                             // no tiene dónde meterse: lo primero es cavar
    if (roofless && job !== 'Dig') dig += 0.25;
    if (coldFor(w, grid, e)) dig *= 0.6;                                 // tierra helada
    if (restTime && job !== 'Dig') dig *= roofless ? 0.7 : 0.3;          // a su hora de dormir casi no cava (salvo que no tenga dónde)
    o.Dig = n.energy > 0.25 && n.hunger > 0.4 ? dig : 0;
    // Guardar comida: lleva lo que tiene en la boca, o sale a juntar si la despensa está más vacía de lo que quiere.
    let hoard = 0;
    if (own && done(own)) {
      if (b.carry?.n > 0) hoard = 0.7;
      else if (n.hunger > 0.5 && !restTimeFor(id, ctx)) {
        const goal = larderGoal(w, e, own), have = larderTotal(own);
        if (have < goal) hoard = (1 - have / goal) * (0.2 + 0.4 * f) + (job === 'Hoard' ? 0.2 : 0);
      }
    }
    o.Hoard = hoard;
    // Comer de la despensa: cuando afuera no conviene.
    // Tiene que quedar al menos una cosa entera: con medio trébol y media raíz (se van pudriendo) la suma daba 1 y no había nada para comer. Cuatro conejos
    // se murieron así, entrando a una despensa vacía una y otra vez con el pasto en la puerta.
    const homeFood = own && done(own) ? Math.max(0, ...Object.values(own.larder ?? {})) : 0;
    let eatIn = 0;
    if (homeFood >= 1) {
      const p = w.get(e, 'Position'), i = Math.floor(p.y) * grid.w + Math.floor(p.x);
      const bad = restTime || dangerAt(b, p.x, p.y) > 0.4 || fright || (grid.grass[i] ?? 0) < 0.1 || grid.weather === 'rain';
      const lim = job === 'EatLarder' ? 0.96 : bad ? 0.6 : 0.3;
      if (n.hunger < lim) eatIn = need(n.hunger) * 1.6 + (bad ? 0.35 : 0.1);
    }
    o.EatLarder = eatIn;
    // Quedarse adentro: con lluvia o nieve, o después de un susto, el que tiene dónde se mete (el miedoso, más).
    // También a su hora de descansar (el ratón de campo es de noche: de día duerme en el nido) y, bien comido, cuando sabe
    // que anda un ave cazando cerca de su cueva: lo vio o lo oyó estos días. Con la panza llena no vale la pena arriesgarse
    // (así hacen los ratones de verdad: salen menos donde hay búhos, y menos todavía si no tienen hambre).
    if (own && hideable(own) && n.hunger > 0.5 && (n.thirst ?? 1) > 0.4) {
      const m = mindOf(w, e), wet = grid.weather === 'rain';
      const sky = skyFear(b, own.x, own.y, tick, !!ctx.clock?.isNight), full = n.hunger > 0.7;
      const day = !restTime ? 0 : sp.nocturnal ? 0.62 + 0.2 * f : dozes(b, n) ? 0.32 + 0.2 * f : 0;   // el ratón de campo es de noche: de día se queda en el nido aunque no tenga sueño (si tiene hambre, come de su despensa)
      const fear = sky > 0.25 && full ? Math.min(0.55, 0.15 + 0.3 * m.nervous + 0.25 * Math.min(1, sky)) : 0;
      const felt = b.cal ?? 0, clime = Math.abs(felt) > 0.15 ? 0.32 + 0.6 * Math.abs(felt) : 0;   // abajo no hace ni frío ni calor
      const why = wet ? 0.28 : fright ? 0.2 + 0.4 * m.nervous : 0;
      const best = Math.max(why, day, fear, clime);
      b.holeWhy = best <= 0 ? null : best === clime ? felt > 0 ? 'calor' : 'frío' : best === why ? null : best === day ? 'día' : 'ave';
      o.HoleUp = job === 'HoleUp' ? Math.max(best, 0.3) : best;
    } else o.HoleUp = 0;
    // Parir adentro: la hembra preñada a punto se mete y arma el nido (con el túnel ya hondo le alcanza). Con hambre come hasta último momento: si no,
    // pasaba un tercio del día encerrada y salía muerta de hambre, con las crías recién nacidas.
    const preg = w.get(e, 'Pregnancy');
    o.Nest = preg && own && hideable(own) && preg.dueAt - tick < (job === 'Nest' || n.hunger > 0.5 ? 0.35 : 0.06) * TPD ? 2.2 : job === 'Nest' && own ? 2.2 : 0;
    // Amamantar a las crías que dejó adentro.
    if (own && w.get(e, 'Sex')?.sex === 'F') {
      const kits = residents(w, own.id, tick).kits.filter(k => w.get(k, 'Family')?.mother === e);
      const hungry = kits.length ? Math.min(...kits.map(k => w.get(k, 'Needs').hunger)) : 1;
      o.VisitKits = kits.length && hungry < (job === 'VisitKits' ? 0.95 : 0.6) ? need(hungry) * 1.5 + 0.45 : 0;
    }
    return;
  }
  // Saqueadores de despensas: el jabalí y el cerdo suelto huelen lo guardado bajo tierra y hozan hasta llegar.
  if ((id === 'boar' || id === 'pig' || id === 'cerdoli') && !milk && lifeStage(w, e) !== 'young' && !w.get(e, 'Livestock')) {
    const job = b.job?.type;
    if (job === 'RaidBurrow') { o.RaidBurrow = 0.9; return; }
    if (n.hunger > 0.6 || tick < (b.raidAt ?? 0)) { o.RaidBurrow = 0; return; }
    const t = raidTarget(ctx, e);
    o.RaidBurrow = t ? need(n.hunger) * 1.5 + 0.25 : 0;
    return;
  }
  // Cazadores de madriguera: el zorro escarba, la serpiente se mete. Solo con hambre y si no ve otra presa.
  if ((id === 'fox' || isSnake(id) && id !== 'boa') && !milk && lifeStage(w, e) !== 'young' && !w.get(e, 'Livestock')) {
    const job = b.job?.type;
    if (job === 'RaidBurrow') { o.RaidBurrow = 0.9; return; }
    if (n.hunger > 0.55 || (o.Hunt ?? 0) > 0 || tick < (b.raidAt ?? 0)) { o.RaidBurrow = 0; return; }
    const t = raidTarget(ctx, e);
    o.RaidBurrow = t ? need(n.hunger) * 1.6 + 0.22 : 0;
  }
}
const restTimeFor = (id, ctx) => SPECIES[id]?.nocturnal ? !ctx.clock?.isNight : !!ctx.clock?.isNight;
const aName = (e, w) => { const s = w.get(e, 'Sex')?.sex, sp = SPECIES[w.get(e, 'Species').id]; return lifeStage(w, e) === 'young' ? (s === 'F' ? sp.names.youngF : sp.names.youngM).toLowerCase() : (s === 'F' ? sp.names.F : sp.names.M).toLowerCase(); };

// Una madriguera con alguien adentro que huele o recuerda. Se mira cada tanto.
function raidTarget(ctx, e) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain');
  if (b.raidLook != null && tick < b.raidLookAt) return b.raidLook != null ? burrowById(grid, b.raidLook) : null;
  b.raidLookAt = tick + 120; b.raidLook = null;
  const p = w.get(e, 'Position'), sp = SPECIES[w.get(e, 'Species').id], r = sp.sight * 2.2;
  let best = null, bs = 0;
  const me = w.get(e, 'Species').id, rooter = me === 'boar' || me === 'pig' || me === 'cerdoli';
  for (const o of list(grid)) {
    if (!done(o) && (o.prog ?? 1) < 0.5) continue;
    if (rooter) {                                                       // el jabalí: lo que huele es la comida guardada
      const food = larderTotal(o), d = Math.hypot(o.x - p.x, o.y - p.y), mem = bestMemory(b, 'food', o.x, o.y, 3);
      if (food < 4 || (o.raid?.until ?? 0) > tick || (d > r && !(mem && d < 50))) continue;
      const s = food / 6 - d * 0.05 + (mem ? 1 : 0);
      if (s > bs) { bs = s; best = o; }
      continue;
    }
    if (me === 'fox' && o.sp === 'mouse') continue;                      // por una ratonera no vale la pena escarbar: el zorro busca conejitos
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    const mem = bestMemory(b, 'food', o.x, o.y, 3);
    if (d > r && !(mem && d < 60)) continue;                          // la huele cerca o recuerda que ahí cazó
    const R = residents(w, o.id, tick), inside = R.inside.filter(x => (sp.prey ?? []).includes(w.get(x, 'Species').id));
    if (!inside.length) continue;
    const s = inside.length + R.kits.length * 0.8 - d * 0.05 + (mem ? 1 : 0);
    if (s > bs) { bs = s; best = o; }
  }
  b.raidLook = best?.id ?? null;
  return best;
}

// ---------------- un plan de varios pasos (desde ai/inner.js) ----------------
export function warrenPlan(ctx, e, S, mk) {
  const { w, grid, tick } = ctx, id = w.get(e, 'Species').id;
  if (!KIND[id] || lifeStage(w, e) === 'young') return null;
  const b = w.get(e, 'Brain'), own = burrowById(grid, b.warren), n = w.get(e, 'Needs');
  if (!own && S.Dig > 0) return mk(['Dig', n.hunger < 0.85 && 'Graze'], 'Cavar mi propia madriguera', 0.4);
  if (own && w.has(e, 'Pregnancy') && done(own)) return mk(['Hoard', 'Nest'], 'Juntar comida y preparar el nido para las crías', 0.3);
  if (own && done(own) && S.Hoard > 0 && foresight(w, e) > 0.55) return mk(['Hoard', 'Hoard'], 'Ir guardando algo para cuando falte', 0.25);
  return null;
}
export const STEP_WORDS = { Dig: 'cavar la madriguera', Hoard: 'llevar comida a la despensa', EatLarder: 'comer de la despensa', Nest: 'preparar el nido', VisitKits: 'amamantar a las crías', RaidBurrow: 'asaltar una madriguera', HoleUp: 'quedarse en la madriguera' };

// ---------------- lo que piensa (desde ai/inner.js thoughtE) ----------------
export function warrenThought(w, e, tick) {
  const b = w.get(e, 'Brain'), cur = b.job?.type, own = G ? burrowById(G, b.warren) : null, fem = w.get(e, 'Sex')?.sex === 'F';
  if (b.kit) return b.asleep ? 'Zzz... calentito en el nido.' : 'Espero a mamá en el nido, sin hacer ruido.';
  switch (cur) {
    case 'Dig': return !own ? 'Busco dónde cavar mi madriguera.' : !done(own) ? `Cavo mi madriguera: ya va por ${Math.round(own.prog * 100)}%.` : own.dmg > 0.3 ? 'Arreglo la entrada que me rompieron.' : 'La despensa no da abasto: cavo otra cámara.';
    case 'Hoard': return b.carry?.n ? `Llevo ${b.carry.n} ${b.carry.n === 1 ? FOOD[b.carry.k].one : FOOD[b.carry.k].many} a mi despensa.` : 'Junto algo para guardar: nunca se sabe.';
    case 'EatLarder': return b.fledAt != null && tick - b.fledAt < 600 ? 'Me asustaron: mejor como adentro, de lo guardado.' : 'Como de mi despensa, tranquilo bajo tierra.';
    case 'Nest': return 'Ya nacen: armo el nido con pasto bien adentro.';
    case 'VisitKits': return 'Voy a amamantar a mis crías a la madriguera.';
    case 'StayIn': return 'Espero a mamá en el nido.';
    case 'HoleUp': { const y = b.job?.why; return y === 'calor' ? 'Afuera no se aguanta el calor. Acá abajo está fresco.' : y === 'frío' ? 'Afuera hiela: me quedo abajo, calentito.' : y === 'susto' ? 'Todavía tengo el susto: mejor me quedo adentro un rato.' : y === 'día' ? 'Es de día: duermo en el nido y salgo cuando oscurezca.' : y === 'ave' ? `Estos días anda ${kindName(b.job?.k ?? 'owl')} cazando por acá. Ya comí: me quedo adentro.` : 'Que pare de caer agua: acá abajo estoy seco.'; }
    case 'RaidBurrow': { const me = w.get(e, 'Species').id; return isSnake(me) ? 'Huelo ratones en ese agujero: me meto por el túnel.' : me === 'boar' || me === 'pig' || me === 'cerdoli' ? 'Huelo comida guardada ahí abajo: hozo hasta encontrarla.' : 'Ahí abajo hay conejos: escarbo la entrada.'; }
  }
  if (cur === 'Sleep' && b.inDen) return `Zzz... ${fem ? 'segura' : 'seguro'} en mi madriguera.`;
  return '';
}

// ---------------- su mapa mental: dónde vive ----------------
const DIRS = ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'];
export function warrenMapLine(b, x, y) {
  const own = G ? burrowById(G, b?.warren) : null;
  if (!own) return '';
  const d = Math.hypot(own.x - x, own.y - y), where = d < 2 ? 'acá' : `a ${Math.round(d)} casillas ${DIRS[(Math.round(Math.atan2(own.y - y, own.x - x) / (Math.PI / 4)) + 8) % 8]}`;
  return `su ${KIND[own.sp]?.name.toLowerCase() ?? 'madriguera'} ${own.name} ${where}${own.sp === 'fox' && done(own) ? '' : done(own) ? `${capOf(own) ? ` (despensa: ${larderText(own) || 'vacía'})` : ''}` : ` (a medio cavar, ${Math.round(own.prog * 100)}%)`}`;
}
export function larderText(b) {
  return Object.entries(b.larder ?? {}).filter(([, n]) => n >= 0.5).sort((a, c) => c[1] - a[1]).map(([k, n]) => `${Math.round(n)} ${Math.round(n) === 1 ? FOOD[k].one : FOOD[k].many}`).join(', ');
}
// Para la ficha del animal: su madriguera, lo que guarda y lo que aprendió.
export function warrenText(w, e, tick) {
  const id = w.get(e, 'Species')?.id;
  if (!KIND[id] || !G) return '';
  const b = w.get(e, 'Brain'), own = burrowById(G, b.warren), f = foresight(w, e);
  const fem = w.get(e, 'Sex')?.sex === 'F';
  const out = [];
  if (b.kit) out.push(`Todavía no salió del nido de la ${KIND[id].name.toLowerCase()} ${own?.name ?? ''}`);
  else if (!own) out.push('No tiene madriguera');
  else out.push(`Vive en la ${KIND[id].name.toLowerCase()} ${own.name}${own.owner === e ? ` (la cavó ${fem ? 'ella' : 'él'})` : ''}${done(own) ? !capOf(own) ? '' : ` · despensa ${Math.round(larderTotal(own))}/${capOf(own)}${larderText(own) ? `: ${larderText(own)}` : ''}` : ` · a medio cavar (${Math.round(own.prog * 100)}%)`}`);
  if (b.carry?.n) out.push(`lleva en la boca ${b.carry.n} ${b.carry.n === 1 ? FOOD[b.carry.k].one : FOOD[b.carry.k].many}`);
  if (KIND[id].cap) out.push(f > 0.65 ? (fem ? 'muy previsora: guarda mucho' : 'muy previsor: guarda mucho') : f > 0.4 ? (fem ? 'previsora' : 'previsor') : 'vive al día: guarda poco');
  if (b.hoardWhy) out.push(b.hoardWhy);
  return out.join(' · ');
}

// ---------------- las tareas ----------------
export const WARREN_JOBS = {
  // Cavar: elige un buen lugar (cerca de matas, lejos del agua y de donde lo asustaron), y cava de a ratos.
  Dig: {
    label: 'Buscando dónde cavar',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id;
      let own = burrowById(grid, b.warren);
      if (b.moveOut && own && own.id === b.moveOut) { own = null; }
      const fix2 = own && (!done(own) || own.dmg > 0.3 || ((own.rooms ?? 0) < 2 && larderTotal(own) > capOf(own) * 0.85));
      const mine = own && (own.owner === e || !done(own) || own.dmg > 0.3 || fix2) && (kitDen(w, e, tick) === own.id || residents(w, own.id, tick).home.length <= KIND[id].crowd + 1);   // las crías no la echan de su propia cueva
      if (own && mine) { job.id = own.id; job.ok = goTo(ctx, e, own.x, own.y, { maxNodes: 800 }); job.label = !done(own) ? 'Va a seguir cavando su madriguera' : own.dmg > 0.3 ? 'Va a arreglar la entrada' : 'Va a cavar otra cámara'; return; }
      if (!own && !b.moveOut) {                                          // ¿se suma a la de un vecino? el sociable sí; el arisco cava la suya
        const p = w.get(e, 'Position'), m = mindOf(w, e), K = KIND[id];
        const join = K.join ?? (id === 'rabbit' ? 0.25 + 0.6 * m.social : 0.1 * m.social);
        const ev = evictedFrom(b, tick);
        let best = null, bd = K.joinR ?? 10;
        for (const o of list(grid)) {
          if (ev && Math.hypot(o.x - ev.x, o.y - ev.y) < evictGap(w, e)) continue;
          if (o.sp !== id || dangerAt(b, o.x, o.y) > 0.6) continue;
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          if (d < bd && residents(w, o.id, tick).home.length < K.crowd) { bd = d; best = o; }
        }
        if (best && ctx.rng() < join) {
          b.warren = best.id; note(best, tick, `${aName(e, w)} se sumó a vivir acá`);
          job.id = best.id; job.ok = goTo(ctx, e, best.x, best.y, { maxNodes: 800 });
          job.label = done(best) ? 'Se muda a la madriguera de los vecinos' : 'Va a ayudar a cavar la madriguera de un vecino';
          if (done(best)) job.ok = false;                                 // ya está hecha: nada que cavar
          return;
        }
      }
      const old = !b.evicted && emptyHole(ctx, e, id);                     // una grande que dejó un cerdo hormiguero: ya está hecha
      if (old) {
        Object.assign(old, { was: old.was ?? old.sp, sp: id, owner: e, camp: false, since: tick, used: tick }); b.warren = old.id; b.moveOut = null; b.moveWhy = null; b.home = [old.x, old.y];
        note(old, tick, `${aName(e, w)} se quedó con la madriguera vacía${old.hand ? '' : ' de un cerdo hormiguero'}`); (grid.eth ??= {}).heredaMadriguera = (grid.eth.heredaMadriguera ?? 0) + 1;
        job.id = old.id; job.ok = goTo(ctx, e, old.x, old.y, { maxNodes: 800 }); job.label = old.hand ? 'Va a una madriguera vacía que encontró' : 'Va a una madriguera vacía que dejó un cerdo hormiguero';
        if (done(old)) job.ok = false;
        return;
      }
      const site = pickSite(ctx, e, id);
      if (!site) { job.ok = false; return; }
      job.site = site; job.ok = goTo(ctx, e, site[0], site[1], { maxNodes: b.evicted ? 3500 : 800 });
      job.label = 'Va a cavar su madriguera';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, K = KIND[id];
      let o = burrowById(grid, job.id);
      if (!o) {                                                          // primer palazo: ya queda el raspón
        const [x, y] = tileOf(w.get(e, 'Position'));
        if (siteScore(grid, w, e, x, y, id, tick) < 0) return 'FAIL';
        const l = list(grid), seq = nextBurrow(grid);
        o = { id: seq, x, y, sp: id, name: NAMES[(seq * 7) % NAMES.length], prog: 0, rooms: 0, dmg: 0, larder: {}, owner: e, dug: tick, used: tick, log: [] };
        l.push(o); job.id = o.id;
        if (b.moveOut) { note(o, tick, `${aName(e, w)} se mudó acá ${b.moveWhy ?? 'después de que le asaltaran la otra'}`); b.moveOut = null; b.moveWhy = null; }
        if (b.evicted && Math.hypot(b.evicted.x - x, b.evicted.y - y) < 2) {
          note(o, tick, `${aName(e, w)} volvió a abrir la boca que la gente le había tapado`); (grid.eth ??= {}).reabre = (grid.eth.reabre ?? 0) + 1;
          b.stubborn = true; b.home = [x, y]; b.evicted = null; grid.filled = grid.filled?.filter(f => f.x !== x || f.y !== y);
        } else if (b.evicted) { note(o, tick, `${aName(e, w)} vino a cavar acá después de que la gente le tapara la otra`); b.home = [x, y]; b.evicted = null; (grid.eth ??= {}).cavaDeNuevo = (grid.eth.cavaDeNuevo ?? 0) + 1; }
        note(o, tick, `${aName(e, w)} empezó a cavar`);
        b.warren = o.id;
      }
      if (b.warren !== o.id && o.owner === e) b.warren = o.id;
      const p = w.get(e, 'Position');
      p.face = (tick >> 5) % 2 ? 1 : -1;
      job.t = (job.t ?? 0) + 1;
      const speed = (1 / (K.days * TPD)) * (coldAt(grid, o.x, o.y) ? 0.5 : 1) * (0.8 + 0.4 * mindOf(w, e).active);
      w.get(e, 'Needs').energy = Math.max(0, w.get(e, 'Needs').energy - 0.00006);   // cavar cansa
      if (job.t % 14 === 0) burst(o.x + 0.5 + (rng() - 0.5) * 0.4, o.y + 0.75, 'soil', rng);
      o.used = tick;
      if (o.prog >= 0.5) { b.inDen = true; b.burrow = o.id; } else if (b.burrow === o.id) { b.inDen = false; b.burrow = null; }   // ya cava metido en su túnel
      if (!done(o)) {
        o.prog = Math.min(1, o.prog + speed);
        job.label = `Cavando su ${K.name.toLowerCase()} (${Math.round(o.prog * 100)}%)`;
        if (done(o)) { floatText(o.x + 0.5, o.y - 0.3, `¡Terminó su ${K.name.toLowerCase()}!`, '#e8dcc0'); note(o, tick, `${aName(e, w)} terminó el túnel`); return 'DONE'; }
      } else if (o.dmg > 0.3) {
        o.dmg = Math.max(0, o.dmg - speed * 1.5); job.label = 'Arreglando la entrada';
        if (o.dmg <= 0.3) { o.dmg = 0; note(o, tick, `${aName(e, w)} arregló la entrada`); return 'DONE'; }
      } else {
        o.roomProg = (o.roomProg ?? 0) + speed * 0.8; job.label = 'Cavando otra cámara para la despensa';
        if (o.roomProg >= 1) { o.roomProg = 0; o.rooms = (o.rooms ?? 0) + 1; floatText(o.x + 0.5, o.y - 0.3, 'Una cámara más', '#e8dcc0'); note(o, tick, `${aName(e, w)} cavó otra cámara: ahora entran ${capOf(o)} bocados`); return 'DONE'; }
      }
      return job.t > 260 + rng() * 200 ? 'DONE' : 'RUNNING';            // cava de a ratos: después come, toma agua, mira
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); if (b.burrow != null) { b.inDen = false; b.burrow = null; } },
  },

  // Juntar comida y llevarla a la despensa: sale, junta un bocado tras otro (se gasta del mundo), vuelve y lo guarda.
  Hoard: {
    label: 'Juntando comida para guardar',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), own = burrowById(grid, b.warren), id = w.get(e, 'Species').id;
      if (!own) { job.ok = false; return; }
      job.id = own.id;
      if (b.carry?.n > 0) { job.home = true; job.ok = goTo(ctx, e, own.x, own.y, { maxNodes: 1200 }); job.label = 'Lleva comida a la despensa'; return; }
      const src = findSource(ctx, e, id, own);
      if (!src) { job.ok = false; return; }
      job.src = src; job.label = { seeds: 'Junta semillas del pasto', wheat: 'Junta espigas del trigo', grass: 'Corta pasto para guardar', berries: 'Junta bayas para guardar' }[src.k];
      job.ok = goTo(ctx, e, src.x, src.y, { adjacent: src.k === 'berries', maxNodes: 1200 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), own = burrowById(grid, job.id), K = KIND[w.get(e, 'Species').id];
      if (!own) return 'FAIL';
      if (job.home) {                                                    // llegó: lo deja en la despensa
        if (!near(ctx, e, own)) return 'FAIL';
        const c = b.carry;
        if (c?.n) {
          const room = capOf(own) - larderTotal(own), put = Math.min(c.n, Math.max(0, room));
          own.larder[c.k] = (own.larder[c.k] ?? 0) + put;
          if (put) floatText(own.x + 0.5, own.y - 0.1, `+${put} ${put === 1 ? FOOD[c.k].one : FOOD[c.k].many}`, '#e8d8a8');
          own.used = tick; own.stored = (own.stored ?? 0) + put;
          job.stored = put;
        }
        b.carry = null;
        b.inDen = true; b.burrow = own.id;                               // entra a dejarlo
        job.inside = (job.inside ?? 0) + 1; job.label = 'Guardando en la despensa';
        if (job.inside < 25) return 'RUNNING';
        b.inDen = false; b.burrow = null;
        return 'DONE';
      }
      const s = job.src, i = s.y * grid.w + s.x;
      if (ctx.tick < (job.next ?? 0)) return 'RUNNING';
      job.next = ctx.tick + 12;
      let got = false;
      if (s.k === 'berries') { if (grid.berries[s.i] >= 1) { grid.berries[s.i] -= 1; got = true; } }
      else if (s.k === 'wheat') { if (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) { nibbleCrop(grid, i, 0.012); ateCrop(w, grid, e, 0.012); got = true; } }
      else if (s.k === 'seeds') { if (grid.grass[i] > 0.35) { grid.grass[i] -= 0.035; got = true; } }   // las espiguitas del pasto alto
      else if (grid.grass[i] > 0.25) { grid.grass[i] -= 0.05; got = true; }
      if (got) {
        const c = b.carry ?? (b.carry = { k: s.k, n: 0 });
        if (c.k !== s.k) { c.k = s.k; c.n = 0; }
        c.n++;
        if (!job.noted) { job.noted = true; remember(b, 'food', s.x, s.y, tick, 0.5, s.k === 'berries' ? 'bayas' : s.k === 'wheat' ? 'campo' : 'pasto'); }
      }
      if (!got || b.carry?.n >= K.carry) {                              // boca llena (o se acabó acá): a casa
        if (!b.carry?.n) return 'FAIL';
        job.home = true; job.label = `Lleva ${b.carry.n} ${b.carry.n === 1 ? FOOD[b.carry.k].one : FOOD[b.carry.k].many} a la despensa`;
        if (!goTo(ctx, e, own.x, own.y, { maxNodes: 1200 })) return 'FAIL';
      }
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); if (b.burrow != null && b.job?.type === 'Hoard') { b.inDen = false; b.burrow = null; } },
  },

  // Comer de la despensa, adentro (nadie lo ve).
  EatLarder: {
    label: 'Va a comer a su madriguera',
    start(ctx, e, job) {
      const own = burrowById(ctx.grid, ctx.w.get(e, 'Brain').warren);
      job.id = own?.id; job.ok = !!own && goTo(ctx, e, own.x, own.y, { maxNodes: 1200 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, own = burrowById(grid, job.id), b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!own || !near(ctx, e, own)) return 'FAIL';
      b.inDen = true; b.burrow = own.id; own.used = tick;
      job.label = 'Comiendo de la despensa';
      if (tick < (job.next ?? 0)) return 'RUNNING';
      job.next = tick + 15;
      const k = EAT_ORDER.find(k => (own.larder[k] ?? 0) >= 1);
      if (!k) return 'DONE';
      own.larder[k] -= 1; own.eaten = (own.eaten ?? 0) + 1;
      n.hunger = Math.min(1, n.hunger + FOOD[k].v);
      return n.hunger >= 0.96 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inDen = false; b.burrow = null; },
  },

  // Parir adentro: junta pasto para el nido en la boca y se queda hasta que nacen; después las acomoda en el nido.
  Nest: {
    label: 'Preparando el nido',
    start(ctx, e, job) {
      const own = burrowById(ctx.grid, ctx.w.get(e, 'Brain').warren);
      job.id = own?.id; job.ok = !!own && goTo(ctx, e, own.x, own.y, { maxNodes: 1200 }); job.bed = 0;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, own = burrowById(grid, job.id), b = w.get(e, 'Brain');
      if (!own || !near(ctx, e, own)) return 'FAIL';
      if (job.bed < 6) {                                                 // arranca pasto de al lado para forrar el nido (se gasta)
        if (tick % 10 === 0) {
          const i = own.y * grid.w + own.x;
          for (const j of [i, i + 1, i - 1, i + grid.w, i - grid.w]) if (grid.grass[j] > 0.1) { grid.grass[j] -= 0.04; job.bed++; break; }
          if (tick % 30 === 0) job.bed++;                                 // y se arranca pelo del pecho
        }
        job.label = 'Arranca pasto para el nido';
        return 'RUNNING';
      }
      b.inDen = true; b.burrow = own.id; b.asleep = true; own.used = tick;
      job.label = 'En el nido, a punto de parir';
      if (w.has(e, 'Pregnancy')) return tick - (job.since ??= tick) > 1.2 * TPD ? 'DONE' : 'RUNNING';
      if (!job.born) {                                                    // nacieron: quedan en el nido
        job.born = true;
        let n = 0;
        for (const k of w.query('Family', 'Brain', 'Age')) {
          if (w.get(k, 'Family').mother !== e || w.get(k, 'Age').ticks > 200) continue;
          const kb = w.get(k, 'Brain'), q = w.get(k, 'Position');
          kb.kit = true; kb.warren = own.id; kb.inDen = true; kb.burrow = own.id; q.x = own.x + 0.5; q.y = own.y + 0.5; n++;
          kb.hoardLearn = (b.hoardLearn ?? 0) * 0.6;                     // la costumbre de la madre
          if ((b.hoardLearn ?? 0) > 0.1) kb.hoardWhy = 'guarda como le enseñó su madre';
        }
        if (n) { note(own, tick, `Nacieron ${n} ${KIND[own.sp].kids ? KIND[own.sp].kids[n === 1 ? 0 : 1] : KIND[own.sp].who === 'conejos' ? (n === 1 ? 'conejito' : 'conejitos') : (n === 1 ? 'ratoncito' : 'ratoncitos')} en el nido`); job.label = 'Amamantando a sus recién nacidos'; }
        job.until = tick + 200;
      }
      return tick < job.until ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inDen = false; b.burrow = null; b.asleep = b.resting = false; },
  },

  // La madre entra a amamantar a las crías que dejó en el nido (los conejos, una o dos veces por día).
  VisitKits: {
    label: 'Va a amamantar a sus crías',
    start(ctx, e, job) {
      const own = burrowById(ctx.grid, ctx.w.get(e, 'Brain').warren);
      job.id = own?.id; job.ok = !!own && goTo(ctx, e, own.x, own.y, { maxNodes: own.sp === 'otter' ? 5000 : 1200 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, own = burrowById(grid, job.id), b = w.get(e, 'Brain'), mn = w.get(e, 'Needs');
      if (!own || !near(ctx, e, own)) return 'FAIL';
      b.inDen = true; b.burrow = own.id; job.label = 'Amamantando en el nido';
      const kits = residents(w, own.id, tick).kits.filter(k => w.get(k, 'Family')?.mother === e);
      if (!kits.length) return 'DONE';
      let full = true;
      for (const k of kits) { const kn = w.get(k, 'Needs'); if (kn.hunger < 0.97) { kn.hunger = Math.min(1, kn.hunger + 0.01); mn.hunger = Math.max(0.05, mn.hunger - 0.0025); full = false; } }
      return full || mn.hunger < 0.15 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inDen = false; b.burrow = null; },
  },

  // Pasar la lluvia, la nieve o el susto adentro: echado en la cámara, sale con hambre o sed, o cuando pasa.
  HoleUp: {
    label: 'Va a meterse en su madriguera',
    start(ctx, e, job) {
      const own = burrowById(ctx.grid, ctx.w.get(e, 'Brain').warren);
      job.id = own?.id; job.ok = !!own && goTo(ctx, e, own.x, own.y, { maxNodes: 1200 });
      const hw = ctx.w.get(e, 'Brain').holeWhy;
      job.k = ctx.w.get(e, 'Brain').holeK;
      job.why = hw ?? (ctx.grid.weather !== 'rain' ? 'susto' : coldFor(ctx.w, ctx.grid, e) ? 'nieve' : 'lluvia');
      job.until = ctx.tick + 300 + Math.floor(ctx.rng() * 400);
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, own = burrowById(grid, job.id), b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!own || !near(ctx, e, own)) return 'FAIL';
      b.inDen = true; b.burrow = own.id; own.used = tick; b.asleep = dozes(b, n); b.resting = !b.asleep;
      job.label = { lluvia: 'Espera que pare la lluvia adentro', nieve: 'Espera que pare la nieve adentro', susto: 'Se quedó adentro después del susto', día: 'Duerme en el nido hasta que oscurezca', ave: 'Se queda adentro: anda un ave cazando cerca', calor: 'Está abajo, al fresco, hasta que afloje el calor', frío: 'Está abajo, abrigado del frío' }[job.why]; if (job.why === 'día' && !b.asleep) job.label = 'Sin sueño, espera en el nido a que oscurezca';
      // El que no guarda comida y duerme de noche no gana nada con asomarse a oscuras: aguanta echado hasta que aclara, por más hambre que tenga. Las
      // suricatas flacas entraban y salían toda la noche sin dormir, y de día se caían de sueño en vez de buscar comida.
      const wait = !KIND[w.get(e, 'Species').id]?.cap && !SPECIES[w.get(e, 'Species').id].nocturnal && (ctx.clock.hour < 5 || ctx.clock.hour >= 20.5);
      if (wait ? tick > job.until : n.hunger < (KIND[w.get(e, 'Species').id]?.cap ? 0.45 : 0.15) || (n.thirst ?? 1) < 0.35 || tick > job.until) return 'DONE';
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inDen = false; b.burrow = null; b.asleep = b.resting = false; },
  },

  // La cría en el nido: quieta, abrigada; la madre viene a darle de mamar. Los ratoncitos más grandes ya comen semillas.
  StayIn: {
    label: 'Escondida en el nido',
    start(ctx, e, job) { const b = ctx.w.get(e, 'Brain'), own = burrowById(ctx.grid, b.warren); job.id = own?.id; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), own = burrowById(grid, job.id), n = w.get(e, 'Needs');
      if (!own || !b.kit) return 'DONE';
      const p = w.get(e, 'Position'); p.x = own.x + 0.5; p.y = own.y + 0.5; w.get(e, 'Mover').path.length = 0;
      b.inDen = true; b.burrow = own.id; b.asleep = dozes(b, n, 0.85); b.resting = !b.asleep;
      const age = w.get(e, 'Age')?.ticks ?? 0, K = KIND[own.sp];
      if (n.hunger < 0.5 && age > K.kitDays * TPD * 0.6 && tick % 20 === 0) {   // ya mordisquea lo de la despensa
        const k = EAT_ORDER.find(k => (own.larder[k] ?? 0) >= 1);
        if (k) { own.larder[k] -= 1; n.hunger = Math.min(1, n.hunger + FOOD[k].v); }
      }
      job.label = b.asleep ? 'Durmiendo en el nido' : 'Esperando a su madre en el nido';
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; if (!b.kit) { b.inDen = false; b.burrow = null; } },
  },

  // Zorro: escarba la entrada; los de adentro escapan corriendo (y él los persigue), las crías no. Serpiente: se mete
  // por el túnel y se traga lo que encuentra.
  RaidBurrow: {
    label: 'Va a una madriguera',
    start(ctx, e, job) {
      const t = raidTarget(ctx, e);
      job.id = t?.id; job.ok = !!t && goTo(ctx, e, t.x, t.y, { adjacent: ['fox', 'boar', 'pig', 'cerdoli'].includes(ctx.w.get(e, 'Species').id), maxNodes: 1500 });
      const me = ctx.w.get(e, 'Species').id;
      job.snake = isSnake(me); job.rooter = me === 'boar' || me === 'pig' || me === 'cerdoli'; job.t = 0;
      if (t) job.label = job.snake ? 'Se acerca a una cueva de ratones' : job.rooter ? 'Huele una despensa bajo tierra' : 'Olfatea una madriguera';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid, tick, rng } = ctx, o = burrowById(grid, job.id), b = w.get(e, 'Brain'), me = w.get(e, 'Species').id;
      if (!o) return 'FAIL';
      if (!arrived(ctx, e) && !job.near) return ++job.t > 900 ? 'FAIL' : 'RUNNING';
      if (!near(ctx, e, o, 2.3)) return 'FAIL';
      if (!job.snake) {                                                  // el hocico en la boca de la madriguera (o en lo que sacó)
        const at = closeIn(ctx, e, job.prey != null && w.has(job.prey, 'Carcass') ? bodyFood(w, job.prey) : spotFood(o.x + 0.5, o.y + 0.75), job);
        job.eat = at === 'there' && (job.prey != null || job.ate);
        if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      }
      job.t++;
      if (job.rooter) return rootLarder(ctx, e, job, o, b, me);
      const sp = SPECIES[me], R = residents(w, o.id, tick), inside = R.inside.filter(x => x !== e && w.has(x, 'Health') && (sp.prey ?? []).includes(w.get(x, 'Species').id));
      if (!job.started) {
        job.started = true; o.raid = { by: me, until: tick + 400 };
        note(o, tick, isSnake(me) ? 'Una serpiente se metió por el túnel' : 'Un zorro escarbó la entrada');
        for (const v of inside) remember(w.get(v, 'Brain'), 'danger', o.x, o.y, tick, 1.5, me);
      }
      o.raid = { by: me, until: Math.max(o.raid?.until ?? 0, tick + 100) };   // mientras dure el asalto
      if (job.snake) { b.inDen = true; b.burrow = o.id; job.label = 'Adentro del túnel'; }
      else {
        job.label = 'Escarbando la madriguera';
        o.dmg = Math.min(1.2, (o.dmg ?? 0) + 1 / 420);                     // la tierra es dura: escarbar hasta la cámara lleva un buen rato
        if (job.t % 12 === 0) burst(o.x + 0.5, o.y + 0.6, 'soil', rng);
      }
      if (job.t === 25 || job.t === 160) {                                 // los grandes de adentro escapan por otra boca (el ruido despierta al que dormía)
        for (const v of inside) {
          const vb = w.get(v, 'Brain');
          if (vb.kit || !w.has(v, 'Health') || !vb.inDen || (vb.asleep && job.t === 25 && rng() < 0.5)) continue;   // la cría no puede
          const m = mindOf(w, v);
          if (rng() < (job.snake ? 0.5 : 0.7) + 0.3 * m.nervous) bolt(ctx, v, o, e);
        }
      }
      const ready = job.snake ? job.t > 70 + (job.wait ??= Math.floor(rng() * 80)) : o.dmg >= 1;
      if (!ready) return job.t > 700 ? 'FAIL' : 'RUNNING';
      if (job.prey == null) {
        const left = inside.filter(v => w.has(v, 'Health') && w.get(v, 'Brain').inDen && w.get(v, 'Brain').burrow === o.id);
        const v = left.find(v => w.get(v, 'Brain').kit) ?? (rng() < (job.snake ? 0.6 : 0.3) ? left.find(v => w.get(v, 'Brain').asleep) ?? (job.snake ? left[0] : null) : null);   // en el túnel el adulto casi siempre se defiende o se escurre
        if (!v) {                                                           // se escaparon todos: no queda nada
          o.raid = { by: me, until: tick + 60 };
          if (!job.snake && o.dmg >= 1) { o.prog = 0.6; o.dmg = 0.5; spill(o, 0.3); note(o, tick, 'El zorro la dejó medio derrumbada y no atrapó a nadie'); }
          else note(o, tick, `${isSnake(me) ? 'La serpiente' : 'El zorro'} se fue sin nada`);
          b.raidAt = tick + 1500; return 'DONE';
        }
        const h = w.get(v, 'Health'); h.hp = 0; h.cause = sp.name.toLowerCase();
        w.get(v, 'Brain').inDen = false;                                   // el cuerpo queda en la boca (para comérselo)
        { const q = w.get(v, 'Position'); q.x = o.x + 0.5; q.y = o.y + 0.75 - FEET; w.get(v, 'Mover').path.length = 0; }
        job.prey = v;
        if (!job.snake) { o.prog = 0.6; o.dmg = 0.5; spill(o, 0.3); }
        note(o, tick, `${isSnake(me) ? 'La serpiente' : 'El zorro'} atrapó ${w.get(v, 'Brain').kit ? 'una cría' : 'a uno que dormía'}`);
        remember(b, 'food', o.x, o.y, tick, 1, w.get(v, 'Species').id);
        floatText(o.x + 0.5, o.y - 0.2, isSnake(me) ? '¡Sss!' : '¡Lo sacó!', '#f0d0a0');
        return 'RUNNING';
      }
      const c = w.get(job.prey, 'Carcass');
      if (!c) return w.has(job.prey, 'Health') ? 'RUNNING' : 'DONE';       // el cuerpo aparece en el próximo paso
      const n = w.get(e, 'Needs'), bite = Math.min(c.meat, 0.1);
      c.meat -= bite; n.hunger = Math.min(1, n.hunger + bite / (sp.meal ?? 6));
      job.label = job.snake ? 'Tragándose la presa en el túnel' : 'Comiendo';
      if (c.meat <= 0 || n.hunger >= 0.97) { b.raidAt = tick + 1500; return 'DONE'; }
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); if (b.burrow != null) { b.inDen = false; b.burrow = null; } },
  },
};

// El de adentro sale corriendo por otra boca, lejos del cazador.
export function bolt(ctx, v, o, hunter) {
  const { w, grid, tick } = ctx, vb = w.get(v, 'Brain'), p = w.get(v, 'Position'), q = w.get(hunter, 'Position');
  vb.inDen = false; vb.burrow = null; vb.asleep = false;
  const dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy) || 1;
  for (const r of [2, 1, 3]) {
    const x = Math.round(o.x + dx / d * r), y = Math.round(o.y + dy / d * r);
    if (grid.passable(x, y)) { p.x = x + 0.5; p.y = y + 0.5; break; }
  }
  vb.job = null; vb.nextThink = tick;
  raiseAlarm(ctx, v, q.x, q.y, w.get(hunter, 'Species').id);
  vb.fledAt = tick;
  floatText(p.x, p.y - 0.6, '¡Escapó por otra boca!', '#f0e0b0');
}
// Lo que se cae de la despensa cuando le rompen la entrada.
// El jabalí (o el cerdo suelto) en la madriguera: hoza la entrada con el hocico hasta abrir la cámara (los de adentro
// escapan por otra boca), y se come lo guardado bocado a bocado. Para él es poco: un puñado de semillas o de pasto.
function rootLarder(ctx, e, job, o, b, me) {
  const { w, tick, rng } = ctx, n = w.get(e, 'Needs'), who = me === 'pig' ? 'Un cerdo' : me === 'cerdoli' ? 'Un cerdolí' : 'Un jabalí';
  if (!job.started) {
    job.started = true; o.raid = { by: me, until: tick + 400 };
    note(o, tick, `${who} hoza la entrada: huele la despensa`);
    for (const v of residents(w, o.id, tick).inside) if (v !== e && w.has(v, 'Brain')) remember(w.get(v, 'Brain'), 'danger', o.x, o.y, tick, 1.2, me);
  }
  o.raid = { by: me, until: Math.max(o.raid?.until ?? 0, tick + 100) };
  if ((o.dmg ?? 0) < 1) {                                               // hozando: la tierra vuela
    o.dmg = Math.min(1.2, (o.dmg ?? 0) + 1 / 300);
    job.label = 'Hozando la madriguera';
    if (job.t % 10 === 0) burst(o.x + 0.5, o.y + 0.6, 'soil', rng);
    if (job.t === 30 || job.t === 150) for (const v of residents(w, o.id, tick).inside) {   // los de adentro salen corriendo por otra boca
      const vb = w.get(v, 'Brain');
      if (v === e || vb?.kit || !w.has(v, 'Health') || !vb?.inDen) continue;
      if (rng() < 0.8) bolt(ctx, v, o, e);
    }
    return job.t > 700 ? 'FAIL' : 'RUNNING';
  }
  if (!job.ate) { job.ate = true; floatText(o.x + 0.5, o.y - 0.2, '¡Encontró la despensa!', '#e8d8a0'); }
  job.label = `Se come la despensa de los ${KIND[o.sp]?.who ?? 'roedores'}`;
  if (job.t % 6) return 'RUNNING';
  const k = ['seeds', 'wheat', 'berries', 'grass'].find(k => (o.larder?.[k] ?? 0) >= 1);
  if (k) { o.larder[k] -= 1; n.hunger = Math.min(1, n.hunger + FOOD[k].v * (o.sp === 'mouse' ? 0.1 : 0.14)); if (job.t % 30 === 0) burst(o.x + 0.5, o.y + 0.6, 'soil', rng); }
  if (!k || n.hunger >= 0.97) {
    o.prog = Math.min(o.prog ?? 1, 0.6); o.dmg = 0.5;                  // la deja revuelta, medio derrumbada
    note(o, tick, k ? `${who} se comió parte de la despensa y la dejó revuelta` : `${who} se comió toda la despensa y la dejó revuelta`);
    remember(b, 'food', o.x, o.y, tick, 0.6, 'despensa');
    b.raidAt = tick + 2400; return 'DONE';
  }
  return 'RUNNING';
}
function spill(o, frac) { for (const k of Object.keys(o.larder ?? {})) o.larder[k] *= 1 - frac; }

// Dónde juntar comida para guardar, según lo que come cada uno, lo cerca y lo seguro.
function findSource(ctx, e, id, own) {
  const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), K = KIND[id], R = K.r;
  let best = null, bs = 0;
  const consider = (k, x, y, i, s) => {
    const d = Math.hypot(x - own.x, y - own.y);
    s = s - d * 0.06 - dangerAt(b, x, y) * 1.5;
    if (s > bs) { bs = s; best = { k, x, y, i }; }
  };
  for (let k = 0; k < 60; k++) {
    const x = Math.round(own.x + (rng() - 0.5) * 2 * R), y = Math.round(own.y + (rng() - 0.5) * 2 * R);
    if (!grid.inside(x, y)) continue;
    const i = y * grid.w + x;
    if (K.foods.includes('berries') && grid.berries?.[i] >= 1) consider('berries', x, y, i, 1 + grid.berries[i] * 0.1);
    if (!grid.passable(x, y)) continue;
    if (K.foods.includes('wheat') && (grid.farm?.[i] === FARM.SOWN || grid.farm?.[i] === FARM.RIPE)) consider('wheat', x, y, i, grid.farm[i] === FARM.RIPE ? 1.4 : 0.9);
    if (K.foods.includes('seeds') && grid.grass[i] > 0.6) consider('seeds', x, y, i, grid.grass[i]);   // el pasto alto ya echó semilla
    if (K.foods.includes('grass') && grid.grass[i] > 0.45) consider('grass', x, y, i, grid.grass[i] * 0.9);
  }
  return best;
}

// ---------------- cada tick (desde main.js) ----------------
// Revisa el agua, el fuego, el abandono y lo que se echa a perder.
export function warrenSystem(ctx, news) {
  const { w, grid, tick } = ctx;
  G = grid; lodgerGrid(grid);
  const l = grid.burrows;
  if (!l?.length || tick % 20) return;
  for (let k = l.length - 1; k >= 0; k--) {
    const o = l[k];
    fix(grid, o);
    const i = o.y * grid.w + o.x, R = residents(w, o.id, tick);
    if (!grid.passable(o.x, o.y, false) || grid.brook?.[i] || grid.surge?.[i] || grid.built[i] || grid.farm?.[i] || grid.road?.[i] || covered(grid, i) || grid.craterAt?.[i] || (icy(grid, i) && !R.kits.length)) {   // hielo (las de antes de la v474; si hay crías, cuando crezcan), agua, una obra o su dibujo, un campo, un camino o el cráter de una bomba
      const wet = !grid.passable(o.x, o.y, false) || !!grid.brook?.[i] || !!grid.surge?.[i];   // también el agua que desborda entre dos lagos (brook.js)
      let drowned = 0;
      for (const v of new Set([...R.inside, ...R.kits])) {
        const vb = w.get(v, 'Brain'); if (!vb) continue;
        vb.inDen = false; vb.burrow = null; vb.job = null; vb.nextThink = tick;
        if (wet && vb.kit && w.has(v, 'Health')) { const h = w.get(v, 'Health'); h.hp = 0; h.cause = 'ahogado'; drowned++; }
        vb.kit = false;
      }
      for (const v of R.home) { const vb = w.get(v, 'Brain'); if (vb) { remember(vb, 'danger', o.x, o.y, tick, wet ? 1 : 0.4, null); vb.warren = null; } }
      if (wet) burst(o.x + 0.5, o.y + 0.5, 'splash');
      if (wet) floatText(o.x + 0.5, o.y - 0.3, drowned ? `Se inundó la ${nameOfKind(o.sp).toLowerCase()}: se ahogaron ${drowned} crías` : `¡Se inundó la ${nameOfKind(o.sp).toLowerCase()}!`, '#a8d8ff');
      if (wet && news) news(`Se inundó y se rompió la ${nameOfKind(o.sp).toLowerCase()} ${o.name}${larderTotal(o) >= 1 ? `: se perdió la despensa (${larderText(o)})` : ''}${drowned ? ` y se ahogaron ${drowned} crías` : ''}`);
      l.splice(k, 1); continue;
    }
    if ((grid.fire?.[i] ?? 0) > 0 && !o.burnAt) {                         // el fuego en la boca: el pasto guardado cerca de la entrada se quema
      o.burnAt = tick;
      const lost = (o.larder.grass ?? 0) * 0.5;
      if (lost >= 1) { o.larder.grass -= lost; note(o, tick, `El fuego pasó por la boca: se quemaron ${Math.round(lost)} bocados de pasto`); }
      else note(o, tick, 'El fuego pasó por la boca: los de adentro, a salvo bajo tierra');
      if (!done(o)) o.prog = Math.max(0, o.prog - 0.2);
    }
    if (o.burnAt && (grid.fire?.[i] ?? 0) === 0 && tick - o.burnAt > 200) o.burnAt = 0;
    if (tick % 100 === 0) {                                               // se echa a perder de a poco
      for (const [k, f] of Object.entries(FOOD)) if (f.rot && o.larder[k]) { o.larder[k] = Math.max(0, o.larder[k] * (1 - f.rot / (TPD / 100))); if (o.larder[k] < 0.05) delete o.larder[k]; }
      if (!R.home.length && tick - (o.used ?? tick) > 3 * TPD) {          // abandonada: se va tapando
        o.prog -= 0.02;
        if (o.prog <= 0) { l.splice(k, 1); continue; }
      }
    }
    if (o.raid && o.raid.until <= tick) o.raid = null;
  }
  if (tick % 300 === 0) lessons(ctx);
}
// Lo que aprende cada uno con la despensa: si pasa hambre sin nada guardado, desde ahí guarda más;
// si le asaltaron la madriguera dos veces, se muda.
function lessons(ctx) {
  const { w, grid, tick } = ctx;
  for (const e of w.query('Brain', 'Species', 'Needs')) {
    if (!KIND[w.get(e, 'Species').id] || !w.has(e, 'Health')) continue;
    const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), own = burrowById(grid, b.warren);
    if (n.hunger < 0.25 && (!own || larderTotal(own) < 1) && (b.hungryWinter ?? -1e9) < tick - 2 * TPD) {
      b.hungryWinter = tick;
      b.hoardLearn = Math.min(0.4, (b.hoardLearn ?? 0) + 0.15);
      b.hoardWhy = 'pasó hambre con la despensa vacía: ahora guarda más';
    }
    if (own && !b.moveOut && own.log?.filter(x => /zorro|serpiente/.test(x.txt) && tick - x.t < 4 * TPD && /escarbó|se metió/.test(x.txt)).length >= 2 && dangerAt(b, own.x, own.y) > 0.8) {
      b.moveOut = own.id; b.hoardWhy = 'le asaltaron la madriguera dos veces: se va a mudar';
    }
  }
}
// ¿Esta madriguera la ve alguien desde afuera de cerca? (para el dibujo: la tierra fresca de las que se están cavando).
export function burrowLook(o, tick) {
  return { stage: done(o) ? 3 : o.prog < 0.25 ? 0 : o.prog < 0.6 ? 1 : 2, broken: (o.dmg ?? 0) > 0.3, fresh: tick - (o.used ?? 0) < 300, full: done(o) && larderTotal(o) > capOf(o) * 0.5, mouse: o.sp === 'mouse', big: (o.was ?? o.sp) === 'aardvark', fox: o.sp === 'fox', fed: o.sp === 'fox' && (o.meals ?? 0) > 0 };
}

// ---------------- la ficha de la madriguera ----------------
const DAY = t => Math.floor(t / TPD);
const when = (now, t) => DAY(now) - DAY(t) <= 0 ? 'hoy' : DAY(now) - DAY(t) === 1 ? 'ayer' : `hace ${DAY(now) - DAY(t)} días`;
export function burrowCard(w, grid, o, tick, nameOf) {
  fix(grid, o);
  if (o.sp === 'fox') return denCard(w, o, tick, nameOf, when);
  const K = KIND[o.sp] ?? KIND.rabbit, R = residents(w, o.id, tick);
  const inside = R.inside.filter(e => w.has(e, 'Health'));
  const guest = lodgerLine(w, o, tick), prey = inside.filter(e => isBurrower(w.get(e, 'Species').id) && w.get(e, 'Species').id === o.sp), raiders = inside.filter(e => !isBurrower(w.get(e, 'Species').id));
  const kits = R.kits.filter(e => w.has(e, 'Health'));
  const owner = o.owner != null && w.has(o.owner, 'Health') ? nameOf(o.owner) : null;
  let act;
  if (!done(o)) act = `A medio cavar (${Math.round(o.prog * 100)}%)${owner ? ` · la cava ${owner}` : ''}`;
  else if (raiders.length) act = `¡Hay ${raiders.some(e => isSnake(w.get(e, 'Species').id)) ? 'una serpiente' : 'alguien'} adentro del túnel!`;
  else if (o.raid?.by === 'human' && o.raid.until > tick) act = o.fill ? `La están tapando con tierra (${Math.round(o.fill * 100)}%)` : 'Hay gente en la entrada';
  else if (o.raid && o.raid.until > tick) act = '¡Un zorro está escarbando la entrada!';
  else act = prey.length ? `${prey.length - kits.length > 0 ? `${prey.length - kits.length} adentro` : ''}${prey.length - kits.length > 0 && kits.length ? ' · ' : ''}${kits.length ? `${kits.length} ${kits.length === 1 ? 'cría' : 'crías'} en el nido` : ''}` : `Vacía ahora: los ${K.who} andan afuera`;
  if (guest && done(o)) act = `${prey.length ? `${act} · ` : ''}${prey.length ? 'de visita' : 'De visita'}: ${guest.who}`;
  const folks = R.home.filter(e => w.has(e, 'Health') && !w.get(e, 'Brain')?.kit).map(nameOf);
  const food = larderText(o);
  const body = `<p>${o.sp === 'meerkat' ? 'Una madriguera con varias bocas, donde duerme todo el grupo de suricatas y nacen las crías. De día siempre queda alguien cerca cuidando. Si se mete un ratón o un conejo asustado, cada suricata decide si lo deja quedarse o lo echa.' : o.hand && o.sp === 'aardvark' ? 'Una madriguera ancha y honda, ya cavada. Mientras nadie viva acá, puede quedársela cualquiera que la encuentre: un conejo, una suricata, un zorro, un tejón o un cerdo hormiguero.' : o.sp === 'aardvark' ? 'Una madriguera ancha y honda que cavó un cerdo hormiguero. La usa unos días y se va a hacer otra; la vacía la aprovechan los demás animales.' : o.sp === 'otter' ? 'Un túnel corto en la orilla, tapizado de pasto seco, que cavó una nutria. Ahí duerme y ahí nacen las crías, que tardan unos días en salir.' : o.sp === 'ratel' ? 'Un pozo que cavó un tejón de la miel para pasar la noche. Casi nunca duerme dos veces en el mismo; después lo aprovechan otros.' : o.sp === 'mouse' ? 'Un túnel angosto que cavaron los ratones de campo, con una cámara para el nido y otra para la despensa.' : 'Un túnel con montículo de tierra que cavaron los conejos: adentro hay un nido y una despensa.'} Se esconden acá del zorro y de las aves; adentro el fuego no los alcanza, pero el agua sí la inunda.</p>`
    + `<p class="why">${done(o) ? !capOf(o) ? '' : `Despensa: ${food || 'vacía'} (entran ${capOf(o)} bocados${o.rooms ? `, con ${o.rooms} ${o.rooms === 1 ? 'cámara de más' : 'cámaras de más'}` : ''}).` : 'Todavía no tiene despensa: primero hay que terminar el túnel.'}${o.stored ? ` Llevaron ${Math.round(o.stored)} bocados en total y comieron ${Math.round(o.eaten ?? 0)}.` : ''}</p>`
    + (folks.length ? `<p class="why">Viven acá: ${folks.slice(0, 6).join(', ')}${folks.length > 6 ? ` y ${folks.length - 6} más` : ''}.</p>` : '')
    + (guest ? `<p class="why">Se metió ${guest.who}${guest.op ? `: ${guest.op}` : ''}.</p>` : '')
    + troubleText(o, tick)
    + (o.log?.length ? `<p class="why">Lo que pasó: ${o.log.slice(0, 4).map(x => `${when(tick, x.t)}, ${x.txt}`).join('; ')}.</p>` : '');
  const bars = [['Cavada', Math.min(1, o.prog), '#b08a5a']];
  if (done(o) && capOf(o)) bars.push(['Despensa', Math.min(1, larderTotal(o) / capOf(o)), '#e0c060']);
  if ((o.dmg ?? 0) > 0.05) bars.push(['Rota', Math.min(1, o.dmg), '#c0604a']);
  return { title: `${K.name} ${o.name}`, act, body, bars };
}
