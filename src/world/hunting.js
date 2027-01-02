// Caza: los aldeanos salen a cazar animales salvajes para comer, según lo que le falte a la aldea (no es un oficio fijo).
// Con lanza (de madera endurecida al fuego o con punta de piedra) se animan con ciervos, jabalíes, cabras, ovejas,
// cerdos y vacas salvajes; sin lanza, solo conejos y gallinas. Acechan despacio y en silencio, la presa puede darse
// cuenta y escapar, a veces erran, un jabalí herido puede embestir. Con la presa muerta la carnean ahí mismo, traen
// la carne y el cuero al almacén y lo que queda es carroña (o lo vuelve a buscar otro). Cuidan la caza con lo que ven:
// no cazan crías, preñadas ni madres con cría, y de una especie de la que vieron pocos estos días no cazan.
import { lancer } from './armed.js';
import { plumpOf } from './reserves.js';
import { SPECIES } from '../data/species.js';
import { isNeander } from '../data/races.js?v=942';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { meatIn } from '../entities/meat.js';
import { meatOf } from '../data/meats.js';
import { taste } from '../ai/diet.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { opinion } from './social.js';
import { canShoot } from './bow.js?v=942';
import { foeDraw, spares } from '../ai/kith.js';
import { coverECS, inView } from './view.js';

export const GAME = new Set(['rabbit', 'chicken', 'sheep', 'cow', 'deer', 'moose', 'boar', 'goat', 'pig', 'cerdoli']);
export const SMALL_GAME = new Set(['rabbit', 'chicken']);           // se cazan sin lanza (a pedradas o con lazo)
// Qué tan fácil es darle (acercarse y acertar): el conejo es chico y rápido; la vaca, grande y lenta.
const HIT = { rabbit: 0.32, chicken: 0.5, deer: 0.42, moose: 0.5, boar: 0.45, goat: 0.45, sheep: 0.6, pig: 0.6, cerdoli: 0.5, cow: 0.55 };
// A lo grande se le va de a varios: cuántos, contando al que empezó. Y qué tan peligroso es ir solo (el alce y el toro se dan vuelta).
const BAND = { moose: 4, cow: 3, boar: 3, deer: 3, pig: 2, cerdoli: 2, goat: 2, sheep: 2 };
const PERIL = { moose: 1, cow: 0.5, boar: 0.5 };
const vilOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
// Los otros que van detrás de esa misma presa (sin contar al que ya se vuelve con la carne).
export const bandOf = (w, c, not) => { const out = []; for (const o of w.query('Person', 'Brain', 'Position')) { const j = o !== not && w.get(o, 'Brain').job; if (j && j.type === 'HuntGame' && j.prey === c && j.phase !== 'home') out.push(o); } return out; };
// ¿Le hacen lugar en esa cacería? Tienen que ser de los suyos, y que todavía no la hayan carneado.
export function canJoin(w, e, c) {
  const max = BAND[w.get(c, 'Species')?.id] ?? 1; if (max < 2 || !(w.get(c, 'Health')?.hp > 0)) return false;
  const b = bandOf(w, c, e); return b.length > 0 && b.length < max && vilOf(w, b[0]) === vilOf(w, e);
}
// Ve a un vecino salir detrás de algo grande y le dan ganas de ir con él: más al compañero, al valiente y al que se lleva bien con él.
function joinWish(w, e) {
  const p = w.get(e, 'Position'), m = mindOf(w, e); let best = 0;
  for (const o of w.query('Person', 'Brain', 'Position')) {
    const j = w.get(o, 'Brain').job, q = w.get(o, 'Position'); if (o === e || j?.type !== 'HuntGame' || j.prey == null || j.phase === 'home' || j.phase === 'butcher' || Math.hypot(q.x - p.x, q.y - p.y) > 20 || !canJoin(w, e, j.prey)) continue;
    best = Math.max(best, 0.22 + 0.2 * m.social + 0.15 * m.bold + 0.15 * opinion(w, e, o));
  }
  return best;
}
export const SPEAR_USES = 18;
export const THROW = { spear: 4, stone: 3.6, hands: 1.4 };         // alcance: la lanza se arroja; al bicho chico, una piedra; con las manos, encima
export const meatUnits = (w, c, sp) => Math.max(1, Math.round(sp.meat * (w.get(c, 'Genes')?.size ?? 1) / 3));   // carne útil que se lleva (en raciones)
export const hasSpear = (w, e) => (w.get(e, 'Spear')?.uses ?? 0) > 0;
// Las lanzas del almacén que nadie está yendo a buscar. Contando también las ajenas salían varios por la misma: uno se la llevaba y los demás largaban la cacería.
export function sparesFor(w, e, store) {
  let n = countOf(store, 'spear'); if (n <= 0) return 0;
  for (const o of w.query('Person', 'Brain')) { const j = o !== e && w.get(o, 'Brain').job; if (j && j.type === 'HuntGame' && j.phase === 'arm' && !hasSpear(w, o) && !lancer(w, o) && w.get(w.get(o, 'Home')?.storage, 'Inventory') === store) n--; }
  return Math.max(0, n);
}
export const huntingNow = (w, o) => w.has(o, 'Person') && w.get(o, 'Brain')?.job?.type === 'HuntGame' && w.get(o, 'Brain').job.phase !== 'home';

// Lo que la aldea sabe de la caza: los animales que alguno de sus aldeanos vio estos días (se anota en el animal cuándo
// lo vieron por última vez). Con eso cuentan adultos por especie y sexo, y las madres con crías. De lo que nadie vio, no
// saben nada.
const SEEN = 2 * TICKS_PER_DAY;
export const lastSeen = (w, c) => { const b = w.get(c, 'Brain'), p = w.get(c, 'Position'); return b?.seenX != null ? { x: b.seenX, y: b.seenY } : { x: p.x, y: p.y }; };   // dónde la vieron por última vez
export const knownGame = (w, c, tick) => tick - (w.get(c, 'Brain')?.seenBy ?? -1e9) < SEEN;
let census = { tick: -1, w: null };
function censusOf(w, tick) {
  if (census.w === w && tick - census.tick < 150) return census;
  const eyes = [], R = SPECIES.human?.sight ?? 8;
  for (const p of w.query('Person', 'Position', 'Health')) if (!w.get(p, 'Brain')?.inside && !w.get(p, 'Brain')?.asleep) eyes.push([p, w.get(p, 'Position')]);
  const adults = {}, total = {}, mothers = new Set();
  for (const c of w.query('Species', 'Health')) {
    const id = w.get(c, 'Species').id;
    if (!GAME.has(id) || w.has(c, 'Livestock')) continue;
    const b = w.get(c, 'Brain'), q = w.get(c, 'Position');
    if (b && q && !b.inDen && eyes.some(([e, p]) => Math.abs(p.x - q.x) < R && Math.abs(p.y - q.y) < R && inView(coverECS(w, e, c, p, q), Math.hypot(p.x - q.x, p.y - q.y), R))) { b.seenBy = tick; b.seenX = q.x; b.seenY = q.y; }   // y dónde estaba
    if (!knownGame(w, c, tick)) continue;
    total[id] = (total[id] ?? 0) + 1;
    if (lifeStage(w, c) === 'young') { const m = w.get(c, 'Family')?.mother; if (m != null) mothers.add(m); continue; }
    const s = w.get(c, 'Sex')?.sex ?? 'F';
    (adults[id] ??= { M: 0, F: 0 })[s]++;
  }
  census = { tick, w, adults, total, mothers };
  return census;
}
// ¿Se puede cazar esta especie sin ponerla en peligro? Que de los que vieron queden al menos 2 machos y 2 hembras adultos
// después, y que hayan visto bastantes (de lo que ven poco, no cazan: lo dejan crecer).
function sustainable(cs, id, sex) {
  const a = cs.adults[id] ?? { M: 0, F: 0 }, n = cs.total[id] ?? 0;
  if (n < 6) return false;
  return sex === 'M' ? a.M > 2 && a.F >= 2 : a.F > 3 && a.M >= 2;   // las hembras se cuidan más (de ellas salen las crías)
}
// Presa individual que le conviene: cerca, que valga la pena y que se pueda cazar con lo que tiene.
export function pickPrey(w, tick, from, center, armed, taken, maxDist = 42, bar = null, who = null) {      // bar: cuánto respeta lo que está en tierra de otro reino (claims.js)
  const cs = censusOf(w, tick), mind = who != null ? mindOf(w, who) : null, gut = who != null && isNeander(w, who) ? Math.max(0, 0.6 - (w.get(who, 'Needs')?.hunger ?? 1)) / 0.6 : 0;   // con hambre se anima a más
  let best = null, bs = -Infinity;
  for (const c of w.query('Species', 'Health', 'Position')) {
    const id = w.get(c, 'Species').id;
    if (!GAME.has(id) || w.has(c, 'Livestock') || !knownGame(w, c, tick)) continue;   // salen a buscar lo que vieron
    if (!armed && !SMALL_GAME.has(id)) continue;
    const join = taken.has(c); if (join && !(who != null && canJoin(w, who, c))) continue;   // ya va otro: solo si es de los suyos y hace falta ayuda
    if (lifeStage(w, c) === 'young' || w.has(c, 'Pregnancy') || cs.mothers.has(c)) continue;   // crías, preñadas y madres con cría, no
    const b = w.get(c, 'Brain'); if (b?.inDen || b?.inside) continue;
    const sex = w.get(c, 'Sex')?.sex ?? 'F';
    if (!sustainable(cs, id, sex)) continue;
    if ((b?.notHere ?? -1e9) >= (b?.seenBy ?? 0)) continue;              // ya fueron a donde la habían visto y no estaba
    const p = lastSeen(w, c), d = Math.hypot(p.x - from[0], p.y - from[1]);
    if (d > maxDist || (center && Math.hypot(p.x - center[0], p.y - center[1]) > maxDist + 8)) continue;
    const far = bar ? bar(p.x, p.y) : 0; if (far === Infinity) continue;
    if (who != null && spares(w.get(who, 'Brain'), c, tick, true)) continue;   // ese lo ayudó: no lo caza
    const sp = SPECIES[id], hp = w.get(c, 'Health');
    // vale más la presa grande, cercana, débil (vieja o herida) y el macho (así la manada sigue criando)
    const s = Math.log(1 + sp.meat) * 2 - (d + far) * 0.12 + (hp.hp < hp.max * 0.7 ? 1 : 0) + (lifeStage(w, c) === 'old' ? 0.8 : 0) + (sex === 'M' ? 0.6 : 0)
      + (who != null ? (taste(w.get(who, 'Brain'), meatOf(id), 'human') - 1) * 0.7 : 0)   // entre dos parecidas, va por la que más le gusta comer
      + (who != null ? foeDraw(w.get(who, 'Brain'), c, tick, mind.bold) : 0)   // a ese ya lo conoce (ai/kith.js)
      + (join ? 1 + mind.social : who != null ? -(PERIL[id] ?? 0) * 3 * (1 - mind.bold) * (1 - 0.7 * gut) : 0);   // al miedoso solo no lo tienta un alce; con otros sí
    if (s > bs) { bs = s; best = c; }
  }
  return best;
}
export function gameAround(w, tick, center, armed) {
  if (!center) return false;
  return pickPrey(w, tick, center, center, armed, new Set(), 45) != null;
}
// Probabilidad de acertar un golpe o un lanzazo.
export function hitChance(w, prey, d, skillHunt, spear, fleeing) {
  const id = w.get(prey, 'Species').id;
  let p = (HIT[id] ?? 0.4) * (0.7 + 0.6 * skillHunt) * (spear ? 1 : 0.75);
  p *= fleeing ? 0.6 : 1.2;                                          // quieto (no lo vio venir) es mucho más fácil
  p *= 1 - Math.max(0, d - 2) * 0.08;                                 // de lejos se erra más
  const hp = w.get(prey, 'Health'); if (hp.hp < hp.max * 0.6) p *= 1.25;   // herido, más lento
  return Math.max(0.05, Math.min(0.9, p));
}
export const spearDamage = (spear, stone) => spear ? (stone ? 62 : 48) : 14;

// Comida en el almacén y cuántos están cazando (para no mandar a todo el pueblo).
export function huntersOut(w, vid) {
  let n = 0;
  for (const e of w.query('Person', 'Brain')) if (w.get(e, 'Brain').job?.type === 'HuntGame' && (w.get(e, 'Home')?.village ?? 0) === vid) n++;
  return n;
}

// La presa que venía persiguiendo (Brain.quarry): si tuvo que dejarla por un susto, por sed o porque se hizo de noche, después retoma el rastro.
export function quarryOf(w, e, tick) {
  const q = w.get(e, 'Brain')?.quarry; if (!q) return null;
  const c = w.has(q.e, 'Position') && w.has(q.e, 'Species') && !w.has(q.e, 'Livestock') && (w.get(q.e, 'Health')?.hp ?? 0) > 0, p = c && w.get(q.e, 'Position'), m = w.get(e, 'Position');
  if (!c || tick - q.at > TICKS_PER_DAY || Math.hypot(p.x - m.x, p.y - m.y) > 60) { w.get(e, 'Brain').quarry = null; return null; }
  return q.e;
}
// El que tuvo que dejar una presa herida se lo cuenta al que tiene al lado. El que lo oye sabe dónde quedó; si va, lo decide según su hambre y su coraje.
export function hearsOf(w, e, tick) {
  const p = w.get(e, 'Position'), v = w.get(e, 'Home')?.village ?? 0;
  for (const o of w.query('Person', 'Brain')) {
    const B = w.get(o, 'Brain'), c = B.quarry; if (o === e || !c || c.by != null || w.get(c.e, 'Species')?.id === 'unicorn' || B.asleep || (w.get(o, 'Home')?.village ?? 0) !== v) continue;
    const m = w.get(o, 'Position'); if (Math.hypot(m.x - p.x, m.y - p.y) > 6 || quarryOf(w, o, tick) == null || !hurtPrey(w, c.e)) continue;
    w.get(e, 'Brain').quarry = { e: c.e, at: c.at, by: o }; return quarryOf(w, e, tick);
  }
  return null;
}
// Herida no la deja: la sigue aunque esté cansado, y apenas junta fuerzas vuelve.
export const hurtPrey = (w, c) => { const h = c != null && w.get(c, 'Health'); return !!h && h.hp > 0 && h.hp < h.max * 0.75; };
// Le clavó la lanza: se acuerda de ella desde ahora, y al animal la herida abierta no se le cura por un día (needs.js). Antes se reponía mientras el cazador dormía y había que empezar de nuevo.
export function pierced(w, e, c, tick) { const b = w.get(e, 'Brain'), h = w.get(c, 'Brain'); b.quarry = { e: c, at: tick }; if (h) h.speared = tick; }
export const bleeding = (b, tick) => b?.speared != null && tick >= b.speared && tick - b.speared < TICKS_PER_DAY;
// La que cayó cuando se le vino encima, y todavía hay que carnearla.
export const felled = (w, e) => { const b = w.get(e, 'Brain'), k = b?.felled; if (k == null) return false; if (leftOn(w, k)) return true; if (!w.has(k, 'Position')) b.felled = null; return false; };
const nearlyMine = (w, e, c) => { const p = w.get(e, 'Position'), q = w.get(c, 'Position'); return hurtPrey(w, c) && Math.hypot(p.x - q.x, p.y - q.y) < 9; };
// Ganas de salir a cazar (IA del aldeano): pesa más cuanto menos comida hay; con hambruna, mucho. De día, sin
// mandar a más de uno cada cinco aldeanos (salvo hambruna), y solo si hay presas que se puedan cazar sin dañar a la especie.
export function huntScore(ctx, e, o) {
  const { w, tick, clock } = ctx, v = ctx.village;
  if (!o.adult || o.busy) return 0;
  if (o.job !== 'HuntGame' && (v?.barren?.game ?? 0) > tick) return 0;   // recién vieron que la caza que queda es de otro reino
  if (o.job === 'HuntGame') return 0.62;                            // no larga una cacería a medias
  const Q = quarryOf(w, e, tick); if (Q != null && (clock?.hour ?? 12) >= 6 && (clock?.hour ?? 12) <= 18 && o.room >= 4 && o.energy > (nearlyMine(w, e, Q) ? 0.2 : 0.4)) return hurtPrey(w, Q) ? 0.7 : 0.6;   // la presa que tuvo que dejar a medias: vuelve por ella
  if (o.room >= 4 && o.energy > 0.15 && felled(w, e)) return 0.75;
  const famine = o.stored === 0 && o.carried === 0 && o.hunger < 0.45;
  const hour = clock?.hour ?? 12;
  if (!famine && (hour < 6 || hour > 17 || o.room < 4 || o.energy < 0.45)) return 0;  // de día, y con lugar para traer la carne
  const armed = hasSpear(w, e) || sparesFor(w, e, o.store) > 0 || canShoot(w, e, o.store) || lancer(w, e), k = armed ? 1 : 0;
  const c = v ? (v.game ??= {}) : {};
  if (tick - (c['t' + k] ?? -1e9) > 300) {
    c['t' + k] = tick;
    c['g' + k] = gameAround(w, tick, v?.center ?? [w.get(e, 'Position').x, w.get(e, 'Position').y], armed) || !!v?.kills?.some(x => leftOn(w, x));
  }
  if (!c['g' + k]) return 0;
  const go = armed && !famine ? joinWish(w, e) : 0; if (go > 0.35) return go;
  if (!famine && huntersOut(w, v?.id ?? 0) >= Math.max(1, Math.ceil(o.people / 5))) return 0;
  const meat = meatIn(o.store), low = v?.lowFood ?? 0;
  return famine ? 1.15 : low >= 2 ? 0.5 : low >= 1 || o.lowStock ? 0.33 : meat === 0 ? 0.14 : meat < o.people ? 0.08 : 0.02;
}

// Lo que da cada animal al carnearlo, además de la carne (y para qué sirve en la aldea):
//  cuero: abrigos para el frío · huesos: agujas para coser los abrigos y puntas de lanza · grasa: comida que no se
//  echa a perder · plumas: relleno de abrigos de plumón (los más calientes) · lana: abrigos de lana y velas de los botes.
//  Las astas del ciervo y los cuernos del toro y el chivo cuentan como huesos.
export const YIELD = {
  cow: { hide: 2, bones: 3, fat: 2, horn: 1 },
  deer: { hide: 2, bones: 2, fat: 1, horn: 2 },
  moose: { hide: 3, bones: 4, fat: 3, horn: 3 },
  boar: { hide: 1, bones: 2, fat: 3 },
  pig: { hide: 1, bones: 2, fat: 3 },
  cerdoli: { hide: 1, bones: 2, fat: 3 },
  sheep: { hide: 1, bones: 1, fat: 1, wool: 2, horn: 1 },
  goat: { hide: 1, bones: 1, fat: 1, horn: 1 },
  rabbit: { hide: 1, bones: 1 },
  unicorn: { hide: 2, bones: 2, uhorn: 1 },                            // el que lo mata es por el cuerno (world/unicorn-folk.js)
  chicken: { feather: 4, bones: 1 },
  bear: { hide: 3, bones: 3, fat: 3 }, lion: { hide: 2, bones: 2 }, wolf: { hide: 1, bones: 1 },   // los que vencen los orcos por un trofeo (world/orc-folk.js)
};
// Subproductos de un animal (los cuernos y astas, solo los machos, van como huesos).
export function partsOf(w, c) {
  const id = w.get(c, 'Species').id, y = YIELD[id]; if (!y) return {};
  const kid = w.get(c, 'Carcass')?.small, male = !kid && w.get(c, 'Sex')?.sex === 'M', out = {};   // (la cría no tiene cuernos)
  for (const [k, n] of Object.entries(y)) {
    if (k === 'horn') { if (male) out.bones = (out.bones ?? 0) + n; continue; }
    out[k] = (out[k] ?? 0) + (kid ? Math.ceil(n * kid * kid) : k === 'fat' ? Math.max(1, Math.round(n * plumpOf(w, c))) : n);   // (el gordo deja más grasa)
  }
  return out;
}
export const PART_ORDER = ['uhorn', 'hide', 'fat', 'wool', 'feather', 'bones'];
// ¿Quedó algo para ir a buscar en una presa ya cazada? (carne o cuero, huesos, grasa...)
export const leftOn = (w, k) => { const c = w.get(k, 'Carcass'); return !!c && (c.meat > 6 || Object.values(c.parts ?? {}).some(n => n > 0)); };
