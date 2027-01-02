// Pueblos vacíos y ruinas. Cuando muere o se va el último habitante, el pueblo deja de existir y sale de la lista: se borran su cartel, su territorio y sus
// planos, y lo que construyó queda ahí, sin dueño, cayéndose de a poco. También queda la ruina de lo que se quema o se destruye.
// · Una ruina es un edificio con kind 'ruin' (así nada la toma por una casa en uso): was, qué era; level, cómo era; how, qué le pasó
//   ('old', 'fire', 'blast' o 'wind'); wear, cuánto se deshizo (0 a 1). Con 1 desaparece. El dibujo sale de esos datos (render/ruins.js).
// · Las cercas, murallas y empalizadas son casillas: lo que queda de cada una está en grid.stubs: { i, k, how, at }.
// · Una casa que el fuego alcanzó y se apagó a tiempo queda chamuscada (st.char, 0 a 1) hasta que su dueño la arregla (la tarea Mend).
import { BRICK_HOUSE } from './pottery.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { BUILD, KINDS, bigKind, demolish } from './build.js';
import { countOf } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { allVillages, factionOf } from './kingdoms.js';
import { realmId, joinRealm } from './realm.js?v=932';
import { LEVELS } from './housing.js';
import { burst } from '../core/fx.js';
import { anOf, female, isRace, layFlat, lookOf } from './race-remains.js';

const TPD = TICKS_PER_DAY, STEP = 100;
export const RUBBLE = 0.72;                                              // desde acá son escombros: se camina por encima
const LASTS = { hut: 11, hall: 34, smithy: 20, press: 20, storage: 14, camp: 5, rack: 4, plaza: 26, well: 24, dock: 9 };   // días que tarda en deshacerse sola, sin contar la lluvia
const STUB = { [BUILD.WALL]: 24, [BUILD.PALISADE]: 9, [BUILD.FENCE]: 5, [BUILD.GATE]: 6 };
const START = { old: 0, fire: 0.5, blast: 0.62, wind: 0.6, beast: 0.6 };             // cuánto falta de la construcción apenas pasó
const lasts = st => (LASTS[st.was] ?? 13) * (st.was === 'hut' ? [1, 1, 1.25, 1.9][st.level ?? 1] : 1);
const FLAT = new Set(['dock', 'plaza']), THINGS = new Set(['leanto', 'shrine', 'memorial', 'pile', 'stash']);                   // las tumbas quedan como están; lo apilado se pierde

const flat = st => FLAT.has(st.was) || (!!st.look && layFlat(st.look));
const tileOf = (w, grid, e) => { const p = w.get(e, 'Position'); return Math.floor(p.y) * grid.w + Math.floor(p.x); };
// Lo que queda de un edificio. Es otra entidad, en el mismo lugar: quien guardaba el edificio (v.smithy, Home.hut) ve que ya no está. El que llama
// destruye el edificio. Uno abandonado sigue ocupando su casilla hasta que se viene abajo; el quemado o volteado no estorba: se levanta otro encima.
export function leaveRuin(w, grid, e, how, tick, town = null) {
  const st = w.get(e, 'Structure'), p = w.get(e, 'Position'), again = st.kind === 'ruin', i = tileOf(w, grid, e), was = again ? st.was : st.hall ? 'hall' : st.kind === 'camp' && st.level ? 'hut' : st.kind;   // el campamento que creció deja los restos de una casa
  if (st.cave != null) return null;                                       // la cueva queda como estaba
  if (isRace(st) && !st.loose) return raceRemains(w, grid, e, how, tick, town);
  if (THINGS.has(st.kind)) return null;
  if (st.loose || st.igloo || st.kind === 'igloo') { grid.blocked[i] = 0; grid.buildVersion++; return null; }   // la nieve se desarma y no deja nada
  for (const o of [...w.query('Structure', 'Position')]) if (o !== e && w.get(o, 'Structure').kind === 'ruin' && tileOf(w, grid, o) === i) w.destroy(o);
  const wear = Math.min(0.95, Math.max(START[how], again ? st.wear + 0.3 : (st.char ?? 0) * 0.3)), r = w.create();
  w.add(r, 'Position', { x: p.x, y: p.y, face: 1 });
  w.add(r, 'Structure', { kind: 'ruin', name: st.name ?? 'Edificio', was, level: st.level ?? 1, ...(st.brick && { brick: 1 }), ...(st.kind === 'camp' && { center: 1 }), color: st.color ?? grid.terrColors?.[st.village ?? 0] ?? null, how, wear, since: tick, village: -1, town: town ?? st.town ?? null, seed: i % 97 });
  grid.blocked[i] = how === 'old' && !FLAT.has(was) ? 1 : 0; grid.buildVersion++;
  return r;
}
// Lo que hizo otra raza: el dibujo roto sale del suyo (`look`: race-remains.js). Lo que estaba a medio hacer queda como escombros. Nadie más lo arregla.
function raceRemains(w, grid, e, how, tick, town) {
  const st = w.get(e, 'Structure'), p = w.get(e, 'Position'), i = tileOf(w, grid, e), half = st.kind === 'work' || st.kind === 'melt', look = lookOf(st);
  for (const o of [...w.query('Structure', 'Position')]) if (o !== e && w.get(o, 'Structure').kind === 'ruin' && tileOf(w, grid, o) === i) w.destroy(o);
  const r = w.create(); w.add(r, 'Position', { x: p.x, y: p.y, face: 1 });
  w.add(r, 'Structure', { kind: 'ruin', name: st.name ?? 'Edificio', was: 'race', look, how, wear: Math.min(0.95, Math.max(half ? RUBBLE + 0.05 : 0, START[how] ?? 0.6, (st.char ?? 0) * 0.3)), since: tick, village: -1, town: town ?? null, seed: i % 97 });
  grid.blocked[i] = how === 'old' && !half && !layFlat(look) ? 1 : 0; grid.buildVersion++;
  return r;
}
export function stub(grid, i, k, how, tick) {                             // lo que queda de un tramo de cerca o de muralla
  if (!STUB[k]) return;
  grid.stubs = (grid.stubs ?? []).filter(s => s.i !== i); grid.stubs.push({ i, k, how, at: tick });
}
export const stubLeft = (s, tick) => 1 - (tick - s.at) / (STUB[s.k] * 0.5 * TPD);   // 1 recién caído, 0 ya no queda nada

// ---- el pueblo que quedó sin nadie ----
function die(w, grid, root, v, tick) {
  const id = v.id ?? 0, name = factionOf(v).name, others = allVillages(root).filter(t => t !== v);
  let homes = 0;
  for (const e of [...w.query('Structure', 'Position')]) {
    const st = w.get(e, 'Structure'); if (e !== v.storage && (st.village ?? 0) !== id) continue;
    if (st.kind === 'memorial' || st.kind === 'shrine' || st.kind === 'ruin') continue;
    if (THINGS.has(st.kind) && !isRace(st)) { const p = w.get(e, 'Position'); if (st.kind !== 'pile' || Math.hypot(p.x - v.center[0], p.y - v.center[1]) < 40) { grid.blocked[tileOf(w, grid, e)] = 0; w.destroy(e); } continue; }
    if (st.kind === 'hut') homes++;
    leaveRuin(w, grid, e, 'old', tick, name); w.destroy(e);
  }
  for (const e of [...w.query('Boat')]) if ((w.get(e, 'Boat').village ?? 0) === id) w.destroy(e);
  const W = grid.w, left = [];
  for (let i = 0; i < grid.built.length; i++) {
    const near = Math.hypot(i % W - v.center[0], ((i / W) | 0) - v.center[1]) < 48; if (!near || (grid.terr && (grid.terr[i] ?? -1) >= 0 && grid.terr[i] !== id)) continue;
    if (grid.plan[i] && (grid.planOwner[i] ?? 0) === id) { const b = grid.built[i]; demolish(grid, i % W, (i / W) | 0); if (b) { grid.built[i] = b; grid.buildVersion++; } }
    if ((grid.built[i] && grid.built[i] !== BUILD.BRIDGE) || grid.farm[i]) left.push(i);   // el puente queda: le sirve a cualquiera
  }
  if (left.length) (grid.deserted ??= []).push({ tiles: left, at: tick });
  for (const m of grid.coalMines ?? []) if (m.v === id) m.empty = tick;
  for (const t of others) {                                               // los demás dejan de contar con él
    if (t.raid?.target === id) t.raid = null;
    if (t.relations) delete t.relations[id];
  }
  const mine = others.filter(t => realmId(t) === id);
  let heir = null;
  if (mine.length) {                                                      // era la capital: sigue el pueblo más grande
    const folk = t => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (t.id ?? 0)).length;
    heir = mine.reduce((a, b) => (folk(b) > folk(a) ? b : a));
    heir.realm = heir.id ?? 0; heir.mother = null; heir.relations = { ...v.relations, ...heir.relations };
    for (const t of mine) if (t !== heir) joinRealm(root, t, heir);
    (heir.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${name} quedó vacío: la capital del reino pasa a ser ${factionOf(heir).name}` });
  }
  if (v.center) (grid.ghosts ??= []).push({ name, x: v.center[0], y: v.center[1], at: tick });   // se acuerdan de dónde estaba: otros lo pueden levantar de nuevo
  if (grid.terr) for (let i = 0; i < grid.terr.length; i++) if (grid.terr[i] === id) grid.terr[i] = -1;
  grid.terrKey = null; grid.lastTown = Math.max(grid.lastTown ?? 0, id);
  // el pueblo que lleva la lista (root) puede ser justo este: la toma otro
  let next = root;
  if (v !== root) root.rivals = root.rivals.filter(t => t !== v);
  else if (others.length) {
    next = heir ?? others[0]; next.rivals = others.filter(t => t !== next);
    for (const k of ['godStart', 'rivalsCame', 'strangersFree', 'brokeOk']) if (root[k] != null) next[k] = root[k];
  } else next = null;
  return { name, homes, heir, root: next };
}

// Cada 100 ticks. Devuelve los pueblos que se quedaron sin nadie: [{ name, homes, heir, root }] (root: quién lleva ahora la lista de pueblos, o null).
export function ruinSystem(w, grid, root, rng, tick) {
  if (tick % STEP) return [];
  const out = [], wet = grid.weather === 'rain' || grid.weather === 'snow';
  if (root) {
    const pop = {}; for (const e of w.query('Person', 'Health')) { const k = w.get(e, 'Home')?.village ?? 0; pop[k] = (pop[k] ?? 0) + 1; }
    for (const v of allVillages(root)) {
      if (pop[v.id ?? 0]) { v.emptyAt = null; continue; }
      v.emptyAt ??= tick;
      if (tick - v.emptyAt >= 300 && v.center) { out.push(die(w, grid, root, v, tick)); break; }   // de a uno: puede cambiar quién lleva la lista
    }
  }
  const real = [], ruins = [];
  for (const e of w.query('Structure', 'Position')) (w.get(e, 'Structure').kind === 'ruin' ? ruins : real).push(e);
  for (const e of ruins) {
    const st = w.get(e, 'Structure'), i = tileOf(w, grid, e), was = st.wear, stood = st.how === 'old' && !flat(st) && was < RUBBLE;
    if (builtOver(w, grid, e, real)) { clear(w, grid, e, i, false); continue; }   // empezaron a levantar otra cosa: sacan los restos
    st.wear += STEP / (lasts(st) * TPD) * (wet ? 1.8 : 1);
    if (was < RUBBLE && st.wear >= RUBBLE) { if (stood) { grid.blocked[i] = 0; const p = w.get(e, 'Position'); for (let k = 0; k < 4; k++) burst(p.x + rng() * 2 - 1, p.y - rng(), 'dust'); } grid.buildVersion++; }
    if (st.wear >= 1) clear(w, grid, e, i, stood);
  }
  grid.saveSpots = ruins.filter(e => w.has(e, 'Structure') && savable(w.get(e, 'Structure'))).map(e => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; });   // lo que todavía se salva: las obras nuevas no van encima
  for (const D of grid.deserted ?? []) {                                  // las cercas se pudren, las murallas se desmoronan y el campo se vuelve pasto
    const days = (tick - D.at) / TPD;
    D.tiles = D.tiles.filter(i => {
      const k = grid.built[i]; if (!k && !grid.farm[i]) return false;
      const own = grid.terr?.[i] ?? -1; if (own >= 0) return false;       // ahora es de otro pueblo: decide él
      const life = k ? STUB[k] ?? 10 : 5; if (days < life * 0.25 || rng() > STEP / TPD / (life * 0.5)) return true;
      if (k) stub(grid, i, k, 'old', tick);
      demolish(grid, i % grid.w, (i / grid.w) | 0);
      return false;
    });
  }
  if (grid.deserted?.length) grid.deserted = grid.deserted.filter(D => D.tiles.length);
  if (grid.stubs?.length) grid.stubs = grid.stubs.filter(s => stubLeft(s, tick) > 0 && !grid.built[s.i] && !grid.farm[s.i] && !(grid.planHave?.[s.i] > 0) && grid.terrainPassable(s.i % grid.w, (s.i / grid.w) | 0));
  return out;
}
function builtOver(w, grid, e, real) {
  const p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(x + dx, y + dy)) { const j = (y + dy) * grid.w + x + dx; if (grid.planHave[j] > 0 && bigKind(grid.plan[j])) return true; }
  return real.some(o => { const q = w.get(o, 'Position'); return Math.abs(q.x - p.x) < 3 && Math.abs(q.y - p.y) < 3 && !THINGS.has(w.get(o, 'Structure').kind); });
}
export function clearRuinAt(w, grid, x, y) {                              // la goma de quien juega
  if (!grid.inside(x, y)) return false;
  let changed = false;
  for (const e of [...w.query('Structure', 'Position')]) {
    const p = w.get(e, 'Position'), st = w.get(e, 'Structure');
    if (st.kind === 'ruin' && Math.abs(p.x - x - 0.5) < 1.6 && p.y - y - 0.5 > -1 && p.y - y - 0.5 < 2.6) {
      clear(w, grid, e, tileOf(w, grid, e), st.how === 'old' && !flat(st) && st.wear < RUBBLE);
      changed = true;
    }
  }
  if (grid.stubs) grid.stubs = grid.stubs.filter(s => s.i !== y * grid.w + x);
  return changed;
}
function clear(w, grid, e, i, free) {
  const p = w.get(e, 'Position'); burst(p.x, p.y, 'dust');
  if (free) grid.blocked[i] = 0;
  w.destroy(e); grid.buildVersion++;
}
export const nextTownId = (grid, root) => Math.max(grid.lastTown ?? 0, ...allVillages(root).map(t => t.id ?? 0)) + 1;   // cuenta también los que ya no existen: el número no se repite

// ---- arreglar ---- (la tarea Mend, ai/jobs/ruin-jobs.js)
// Mientras no sean escombros, los restos se pueden levantar: cuesta menos que hacerlo nuevo, y más cuanto más deshecho está. El castillo y el almacén no:
// esos los arma cada pueblo en su centro.
const REPAIR = { hut: BUILD.HUT, mill: BUILD.MILL, smithy: BUILD.SMITHY, healer: BUILD.HEALER, granary: BUILD.GRANARY, barracks: BUILD.BARRACKS, apiary: BUILD.APIARY, plaza: BUILD.PLAZA, tavern: BUILD.TAVERN, press: BUILD.PRESS, lookout: BUILD.LOOKOUT, rack: BUILD.RACK, market: BUILD.MARKET, dock: BUILD.DOCK, well: 0 };
const SAVE = 0.66, FULL = [6, 6, 11, 16];                                 // hasta qué desgaste se salva; lo que costó una casa de cada nivel, en madera
export const savable = st => st.kind === 'ruin' && REPAIR[st.was] != null && st.wear < SAVE;
export function repairCost(st) {
  const K = KINDS[REPAIR[st.was]], full = st.was === 'hut' ? FULL[st.level ?? 1] : K?.need ?? 8, item = st.was === 'hut' ? 'wood' : K?.item ?? 'stone';
  return { item, n: Math.max(2, Math.ceil(full * (0.3 + st.wear * 0.7))) };
}
const own = (w, v, was) => v[was] != null && w.has(v[was], 'Structure');
const MENDS = { orc: 'hide', neander: 'hide', elf: 'sap' };
// Qué arreglaría: su casa chamuscada; si no tiene techo, una casa que todavía se salve; y si no, un edificio que al pueblo le falta.
// { hut, item, n, old, was } o null.
export function toMend(ctx, e) {
  const { w, grid, village: v } = ctx; if (!v || !w.has(v.storage, 'Inventory')) return null;
  const h = w.get(e, 'Home')?.hut, housed = h != null && w.has(h, 'Structure'), inv = w.get(v.storage, 'Inventory');
  const busy = o => [...w.query('Person', 'Brain')].some(x => x !== e && w.get(x, 'Brain').job?.type === 'Mend' && w.get(x, 'Brain').job.hut === o);
  if (housed && !v.race) { const st = w.get(h, 'Structure'); if (st.char > 0.06) { const n = st.char > 0.4 ? 2 : 1; return countOf(inv, 'wood') >= n && !busy(h) ? { hut: h, item: 'wood', n } : null; } }
  if (!v.center) return null;
  if (v.race) {                                                            // cada raza con lo suyo: cuero, madera o, los elfos, con las manos, para que rebrote
    const p = w.get(e, 'Position'); let best = null, bd = 1e9;            // primero lo suyo; después, lo que le queda más cerca
    for (const o of w.query('Structure', 'Position')) { const st = w.get(o, 'Structure'); if (!(st.char > 0.06) || !isRace(st) || (st.village ?? 0) !== (v.id ?? 0) || grid.fire?.[tileOf(w, grid, o)]) continue; const item = MENDS[v.race] ?? 'wood', n = item === 'sap' ? 0 : st.char > 0.4 ? 2 : 1; const q = w.get(o, 'Position'), d = o === h ? -1 : Math.hypot(q.x - p.x, q.y - p.y); if (d < bd && (!n || countOf(inv, item) >= n) && !busy(o)) { bd = d; best = { hut: o, item, n, was: 'race', name: anOf(st), char: st.char, own: o === h }; } }
    return best;
  }
  for (const o of w.query('Structure', 'Position')) {                      // un edificio del pueblo que el fuego tiznó y sigue en pie
    const st = w.get(o, 'Structure'); if (!(st.char > 0.06) || st.kind === 'hut' || st.kind === 'ruin' || (st.village ?? 0) !== (v.id ?? 0) || grid.fire?.[tileOf(w, grid, o)]) continue;
    const n = st.char > 0.4 ? 2 : 1; if (countOf(inv, 'wood') >= n && !busy(o)) return { hut: o, item: 'wood', n, was: st.kind };
  }
  const p = w.get(e, 'Position'), people = [...w.query('Person', 'Home')].filter(o => (w.get(o, 'Home').village ?? 0) === (v.id ?? 0)).length; let best = null, bd = 40;
  for (const o of w.query('Structure', 'Position')) {
    const st = w.get(o, 'Structure'); if (!savable(st) || st.left === (v.id ?? 0)) continue;   // de la que se fueron por peligrosa, no
    const q = w.get(o, 'Position'), i = tileOf(w, grid, o); if (Math.hypot(q.x - v.center[0], q.y - v.center[1]) > 26 || grid.plan[i]) continue;
    if (grid.terr && (grid.terr[i] ?? -1) >= 0 && grid.terr[i] !== (v.id ?? 0)) continue;                          // está en tierra de otro pueblo
    if (st.was === 'hut' ? housed : people < 3 || own(w, v, st.was)) continue;                                       // casa, el que no tiene; lo demás, uno por pueblo
    const c = repairCost(st); if (countOf(inv, c.item) < c.n) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y) + (st.was === 'hut' ? 0 : housed ? 0 : 15); if (d < bd && !busy(o)) { bd = d; best = { hut: o, item: c.item, n: c.n, old: true, was: st.was }; }
  }
  return best;
}
// Las ganas de hacerlo. Un techo para uno, muchas; un edificio del pueblo, según lo suyo: al que construye y al curioso les tira más.
export function mendWish(w, e, T) {
  const m = mindOf(w, e);
  if (T.was === 'race') return 0.48 + 0.25 * T.char + 0.2 * m.active + (T.own ? 0.15 : 0);   // cuánto se quemó, qué tan hacendoso es y si es su casa
  if (!T.old) return 0.45;
  return T.was === 'hut' ? 0.75 + 0.3 * m.curious : 0.45 + 0.25 * m.active + 0.15 * m.curious + (w.get(e, 'Brain').task === 'builder' ? 0.3 : 0);
}
const THE = { storage: 'el almacén', camp: 'el campamento', hut: 'una casa', mill: 'el molino', smithy: 'la herrería', healer: 'la casa de sanación', granary: 'el granero', barracks: 'el cuartel', apiary: 'el colmenar', plaza: 'la plaza', tavern: 'la taberna', press: 'la prensa de aceite', lookout: 'la torre de vigía', rack: 'el secadero', market: 'el puesto de mercado', dock: 'el muelle', well: 'el pozo' };
export const theRuin = was => THE[was] ?? 'un edificio';
export function mended(ctx, e, hut) {
  const { w, grid, village: v, tick } = ctx, st = w.get(hut, 'Structure'), id = v.id ?? 0;
  if (st.kind !== 'ruin') { st.char = 0; return 'casa'; }
  const p = { ...w.get(hut, 'Position') }, i = tileOf(w, grid, hut), from = st.town && st.town !== factionOf(v).name ? ` de ${st.town}` : '', who = w.get(e, 'Person').name;
  w.destroy(hut); grid.buildVersion++;
  if (st.was === 'hut') {
    const L = LEVELS[st.level] ?? LEVELS[1], n = w.create();
    w.add(n, 'Position', { x: p.x, y: p.y, face: 1 });
    w.add(n, 'Structure', { kind: 'hut', name: st.brick ? BRICK_HOUSE.name : L.name, beds: L.beds, level: st.level, ...(st.brick && { brick: 1 }), owners: [e], village: id });
    w.get(e, 'Home').hut = n; if (!v.huts.includes(n)) v.huts.push(n);
    grid.blocked[i] = 1;
  } else if (st.was === 'well') {
    const n = w.create(); w.add(n, 'Position', { x: p.x, y: p.y, face: 1 }); w.add(n, 'Structure', { kind: 'well', name: 'Pozo', owners: [], beds: 0, village: id });
    grid.blocked[i] = 1; v.well = n;
  } else {                                                                // como una obra recién terminada: la recibe housing.js, que sabe armar cada edificio
    grid.blocked[i] = 0; grid.built[i] = REPAIR[st.was]; grid.planOwner[i] = id; (grid.newHuts ??= []).push(i);
  }
  (grid.eth ??= {}).arreglaRuina = (grid.eth.arreglaRuina ?? 0) + 1;
  const how = st.how === 'old' ? 'abandonad' : 'destruid', F = /^(la|una) /.test(theRuin(st.was)) ? 'a' : 'o';
  (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: st.was === 'hut' ? `${who} arregló una casa ${how}a${from} y se quedó a vivir` : `${who} arregló ${theRuin(st.was)} ${how}${F}${from}: ya se puede usar` });
  return 'vieja';
}

// ---- volver a levantar una aldea ----
// Las aldeas vacías que todavía valen la pena: con dos construcciones que se salven, o más, y sin que otro pueblo haya tomado el lugar. { name, x, y, n }
export function ghostTowns(w, grid, root) {
  if (!grid.ghosts?.length) return [];
  const left = [...w.query('Structure', 'Position')].filter(o => savable(w.get(o, 'Structure'))).map(o => w.get(o, 'Position'));
  return grid.ghosts.filter(g => !allVillages(root).some(t => t.center && Math.hypot(t.center[0] - g.x, t.center[1] - g.y) < 24) && !((grid.terr?.[g.y * grid.w + g.x] ?? -1) >= 0))
    .map(g => ({ ...g, n: left.filter(p => Math.hypot(p.x - g.x, p.y - g.y) < 20).length })).filter(g => g.n >= 2);
}
// Se instalaron ahí: el lugar recupera su nombre. Devuelve el nombre o null.
export function reviveGhost(w, grid, root, at) {
  const g = grid.ghosts?.find(q => Math.hypot(q.x - at[0], q.y - at[1]) < 14); if (!g) return null;
  grid.ghosts = grid.ghosts.filter(q => q !== g);
  for (const o of [...w.query('Structure', 'Position')]) {                 // lo que quedaba del campamento o del almacén lo usan para armar el suyo
    const st = w.get(o, 'Structure'), p = w.get(o, 'Position'); if (st.kind === 'ruin' && (['camp', 'storage'].includes(st.was) || st.center) && Math.hypot(p.x - g.x, p.y - g.y) < 6) clear(w, grid, o, tileOf(w, grid, o), st.how === 'old' && st.wear < RUBBLE);
  }
  return allVillages(root).some(t => factionOf(t).name === g.name) ? null : g.name;
}

// ---- para la ficha ----
const WAS = { hut: ['', 'Choza', 'Casa de madera', 'Casa de piedra'], hall: 'Castillo', storage: 'Almacén', camp: 'Campamento', barracks: 'Cuartel', mill: 'Molino', smithy: 'Herrería', healer: 'Casa de sanación', granary: 'Granero', apiary: 'Colmenar', tavern: 'Taberna', press: 'Prensa de aceite', lookout: 'Torre de vigía', rack: 'Secadero', market: 'Puesto de mercado', plaza: 'Plaza', well: 'Pozo', dock: 'Muelle' };
export function ruinText(st, tick) {
  const name = st.look ? st.name : st.brick ? BRICK_HOUSE.name : st.was === 'hut' ? WAS.hut[st.level ?? 1] : WAS[st.was] ?? st.name, F = st.look ? female(name) : /^(Choza|Casa|Herrería|Taberna|Prensa|Plaza|Torre)/.test(name), d = Math.floor((tick - st.since) / TPD);
  const state = st.wear >= RUBBLE ? 'en ruinas' : st.how === 'fire' ? (F ? 'quemada' : 'quemado') : st.how !== 'old' ? (F ? 'destruida' : 'destruido') : F ? 'abandonada' : 'abandonado';
  const act = { fire: 'Se incendió', blast: 'La destruyó una explosión', wind: 'La volteó el viento', beast: 'La rompió a golpes un coloso', sobek: 'La rompió Sobek, el cocodrilo mutado, a coletazos', socavon: 'La hundió un socavón, desde abajo', encono: 'La volteó un encono, a los cornazos', raigon: 'La levantó un raigón, con las raíces', amasijo: 'La desarmó un amasijo, sin tocarla', engendro: 'La rompió un engendro a golpes', lobizon: 'La rompió un lobizón a zarpazos', aracne: 'La rompió Aracne, la araña mutada', camazotz: 'La rompió Camazotz, el murciélago mutado, con las garras', kraken: 'La rompió un Kraken desde el mar', atom: 'La derritió el aliento de un atomosaurio', old: st.town ? `Era de ${st.town}, que se quedó sin gente` : 'Ya no vive nadie' }[st.how];
  const left = Math.max(1, Math.ceil((1 - st.wear) * lasts(st))), many = st.look && /^\S+[aeo]s(\s|$)/.test(name) ? 's' : '';
  return { title: `${name} ${state}${st.wear >= RUBBLE ? '' : many}`, act, body: `<p>${d < 1 ? 'Pasó hoy.' : `Hace ${d} ${d === 1 ? 'día' : 'días'}.`} ${savable(st) ? (st.was === 'hut' ? 'Todavía se salva: alguien sin techo la puede arreglar y quedarse a vivir. ' : `Todavía se salva: si a un pueblo cercano le hace falta, ${F ? 'la' : 'lo'} puede arreglar. `) : ''}Sin nadie que la cuide se va cayendo; la lluvia la apura. En unos ${left} ${left === 1 ? 'día' : 'días'} no va a quedar nada.</p>`, wear: st.wear };
}

