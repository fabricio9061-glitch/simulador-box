// El simulador de peleas (Mundo nuevo → Pelea): de dos a seis bandos en un campo abierto, todos contra todos, y a ver quién queda en pie.
//
// No es un mundo: no se guarda, nadie nace, come ni envejece, y no da logros. Pero los que pelean son los mismos seres del juego, con su vida, su
// golpe (DEFENSE en ai/fight.js, las armas en military.js) y su carácter: acá no hay una tabla aparte que diga quién gana. Una especie nueva que
// tenga su herramienta en Vida y su línea en DEFENSE aparece sola en la lista. Las que pelean a su manera (razas, insectos, peces...) llevan una ficha en arena-kin.js.
//
// Cada uno (grid.arena.list) elige a quién ir, se busca un lugar libre alrededor (a uno grande lo rodean varios, pero no todos: los demás esperan su
// turno), pega cuando lo tiene a mano y se cansa. Los que pelean nadando o volando van aparte, en arena-free.js.
// Nadie pega de lejos salvo el arquero. A mano limpia a un animal grande se le hace muy poco: el cuero,
// el pelo y el músculo se comen la piña. El golpe del grande, en cambio, tira al que le da y puede alcanzar a más de uno.
//
// Escaparse no termina la pelea: nadie sale de la isla y no gana nadie mientras quede vivo alguien de otro bando. El que huye corre hasta que lo pierden de
// vista, se queda quieto a recuperar el aliento y, según su coraje, vuelve (rally). Cada rival decide si lo corre o si sale a buscarlo (wants).
import { forceOf, gritOf, keen, lifeFor, skillOf } from './mettle.js?v=930';
import { felt } from './felt.js';
import { being } from './being.js';
import { luckOf, times } from './luck.js';
import { SPECIES } from '../data/species.js';
import { spawnAnimal } from '../entities/spawn.js';
import { DEFENSE, BODY, spurOf } from '../ai/fight.js';
import { mindOf, setNow } from '../ai/mind.js';
import { muzzleOf } from '../ai/reach.js';
import { FOODWEB } from '../data/foodweb.js';
import { burst, floatText } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { fbm } from './noise.js';
import { B } from './biomes.js';
import { RAD_PAINTED } from './terrain.js?v=930';
import { halfLong } from './bodies-apart.js';
import { bout, fighter, pickMove } from '../ai/fight-moves.js?v=930';
import { attackOf, defenseOf } from './military.js';
import { SHIELD, guardHit } from './shield.js';
import { aim, shotLands, arrowDamage, bowOdds, RANGE } from './bow.js?v=930';
import { adopt, die, mindOfC, release } from './critter-mind.js';
import { bindCritters, sweepCritters } from './critter-view.js';
import { leaveRemains } from './remains.js';
import { FLAME, flaming } from './dragon.js?v=930';
import { singe } from './sear.js';
import { initLakes } from './lakes.js';
import { newCritterState } from './critter-life.js';
import { LAST } from '../core/slices.js?v=930';
import { KIN, kinOf, shape } from './arena-kin.js?v=930';
import { bitten, falls, fate, inShip, obey, weak } from './arena-god.js?v=930';
import { mutate, MUTATIONS, RACE_MUTATIONS } from './mutagen.js?v=930';
import { RACES } from '../data/races.js?v=930';
import { freeAct, freeMove, setWay, longOf, free, highUp, apart, gasps, inBounds, startHead, TOUGH } from './arena-free.js?v=930';

// Los bandos que puede haber. ink: el color de las letras que van encima. El número de un bando es su lugar acá, así que no cambia de color si se saca otro.
export const SIDES = [{ name: 'Rojo', color: '#d8483c', ink: '#fff' }, { name: 'Azul', color: '#3f7fd6', ink: '#fff' }, { name: 'Amarillo', color: '#e9bf2f', ink: '#2b1d05' }, { name: 'Violeta', color: '#9a56d2', ink: '#fff' }, { name: 'Verde', color: '#1f9d63', ink: '#fff' }, { name: 'Blanco', color: '#eef0ea', ink: '#2b1d05' }];
// Los de siempre y uno más, que no se elige: el que se hace zombie deja su bando (arena-god.js: ZOMBIES).
export const BANDS = [...SIDES, { name: 'Zombies', color: '#7fa64a', ink: '#141d10' }];
// No hay un máximo de peleadores (lo pidió el dueño): el campo crece con el ejército (fieldFor). LOTS: desde cuántos entre todos se avisa que puede ir lento.
export const LOTS = 2000;
// Dónde pelean: [id, nombre, color de la muestra].
export const PLACES = [['meadow', 'Pradera', '#6fb04a'], ['forest', 'Bosque', '#3f8a34'], ['jungle', 'Selva', '#1f6a4c'], ['cherry', 'Cerezal', '#eba6c0'], ['savanna', 'Sabana', '#c9b95a'], ['desert', 'Desierto', '#dca764'], ['beach', 'Playa', '#e8d58a'], ['mountain', 'Montaña', '#7b7f87'], ['frost', 'Nieve', '#dfe9f2'], ['waste', 'Tierra radiactiva', '#b9c43c'], ['sea', 'Mar', '#2459a0']];
// Hasta dónde llega el claro: donde hay monte o sierra es más chico, así se los ve alrededor. De ahí no se sale caminando (can).
const CLEAR = { forest: 0.68, jungle: 0.68, cherry: 0.68, waste: 0.68, mountain: 0.74 }, clearOf = place => CLEAR[place] ?? 0.9;
// La gente, con lo que lleva puesto. xp: ya pelearon antes.
export const PEOPLE = [
  { id: 'man', label: 'Hombre', many: 'hombres', sex: 'M' },
  { id: 'woman', label: 'Mujer', many: 'mujeres', sex: 'F' },
  { id: 'spear', label: 'Lancero', many: 'lanceros', sex: 'M', soldier: { xp: 40, weapon: 'lanza', shield: SHIELD.lasts } },
  { id: 'sword', label: 'Espadachín', many: 'espadachines', sex: 'M', soldier: { xp: 40, weapon: 'espada', shield: SHIELD.lasts } },
  { id: 'bow', label: 'Arquero', many: 'arqueros', sex: 'M', arrows: 24 },
  // Las otras razas, cada una con lo suyo (arena-kin.js).
  { id: 'orc', label: 'Orco', many: 'orcos', race: 'orc' },
  { id: 'neander', label: 'Neandertal', many: 'neandertales', race: 'neander', arms: 'spear' },
  { id: 'dwarf', label: 'Enano', many: 'enanos', race: 'dwarf', axe: true },
  { id: 'elf', label: 'Elfo', many: 'elfos', race: 'elf', arrows: 30 },
  { id: 'alien', label: 'Alien', many: 'aliens', race: 'alien' },
  // Y sus guerreros, con el arma propia de cada una. arms: lo que lleva en la mano (render/race-arms.js y ARMS, acá abajo).
  { id: 'orcclub', label: 'Orco con garrote', many: 'orcos con garrote', race: 'orc', sex: 'M', arms: 'club' },
  { id: 'orcspear', label: 'Orco lancero', many: 'orcos lanceros', race: 'orc', sex: 'M', arms: 'spear', hides: true },
  { id: 'dwarfhammer', label: 'Enano con martillo', many: 'enanos con martillo', race: 'dwarf', sex: 'M', arms: 'maul' },
  { id: 'dwarfcross', label: 'Enano ballestero', many: 'enanos ballesteros', race: 'dwarf', sex: 'M', arms: 'crossbow', arrows: 20 },
  { id: 'elfblades', label: 'Elfo de dos hojas', many: 'elfos de dos hojas', race: 'elf', arms: 'blades' },
  { id: 'elfglaive', label: 'Elfo con guja', many: 'elfos con guja', race: 'elf', arms: 'glaive' },
  { id: 'alienray', label: 'Alien con rayo', many: 'aliens con rayo', race: 'alien' },
];
// Los que mutaron con el Mutágeno (world/mutagen.js), ya crecidos.
export const MUTANTS = ['coloso', 'atomo', 'kraken', 'sobek', 'aracne', 'lobizon', 'camazotz', 'engendro', 'raigon', 'amasijo', 'encono', 'socavon'];
// arm: cómo se cuenta el golpe · act: el gesto · every: cada cuánto pega · wide: a cuántos alcanza · smash: el escudo casi no lo frena · bolt, load: la ballesta pega más fuerte que el arco, pero tarda en cargarse (un arquero tira de 6 a 12 flechas por minuto; un ballestero, 2 o 3)
const ARMS = { club: { arm: 'club', act: 'club', every: 25 }, spear: { arm: 'thrust', act: 'thrust', every: 19 }, maul: { arm: 'chop', act: 'maul', every: 24, smash: true }, crossbow: { arm: 'fists', bolt: 1.9, load: 34 }, blades: { arm: 'chop', act: 'blades', every: 11 }, glaive: { arm: 'sweep', act: 'glaive', every: 21, wide: 3 } };
const FOLK = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
const NOT_HERE = new Set(['human', 'alien', 'dwarf', 'orc', 'elf', 'neander']);                                       // la gente va aparte (PEOPLE)
export const canFight = t => t.cat === 'life' && !NOT_HERE.has(t.id) && (t.spawn ? !!SPECIES[t.spawn] : !!(KIN[t.bug] || DEFENSE[t.bug] && BODY[t.bug]));
// Lo que corre cada criatura chica en una pelea, en casillas por tick (una persona: 0,09). Las demás especies lo traen en SPECIES.
const RUN = { camazotz: 0.11, dragon: 0.08, polar: 0.11, jaguar: 0.15, caiman: 0.065, monkey: 0.11, anteater: 0.06, seal: 0.03, leopard: 0.03, penguin: 0.035, crab: 0.045, scorpion: 0.045, fairy: 0.1, squirrel: 0.08, hedgehog: 0.035, sloth: 0.01, chameleon: 0.01, lizard: 0.07, tortoise: 0.008 };
// La mitad del largo del cuerpo (bodies-apart.js tiene los de los grandes).
const LONG = { camazotz: 0.7, dragon: 1.3, polar: 0.46, seal: 0.36, leopard: 0.55, penguin: 0.14, sloth: 0.2, jaguar: 0.42, anteater: 0.4, caiman: 0.55, monkey: 0.15, scorpion: 0.09, chameleon: 0.1, lizard: 0.1, fairy: 0.08, squirrel: 0.12, hedgehog: 0.13, crab: 0.12, tortoise: 0.22 };
const ARM = { fists: 0.5, chop: 0.42, club: 0.5, thrust: 0.68, sweep: 0.76 };                      // lo mismo que en melee.js
const FIST = 6;                                                            // una piña, en vida (una persona tiene 100)
const HANDS = 90;                                                          // a uno con más vida que esto, la mano limpia le hace cada vez menos
// Las ganas de correr al que huye, de 0 a 1. El que caza no puede ver correr a alguien sin salir atrás; el gorila sigue al que escapa y lo muerde de atrás, en
// la pierna o donde lo agarra (berggorilla.org); el elefante, el toro y el jabalí cargan un trecho; los demás se conforman con que se vaya. La gente, según el arma.
const URGE = { camazotz: 0.92, socavon: 0.95, encono: 0.95, raigon: 0.95, amasijo: 0.95, engendro: 0.95, lobizon: 0.95, aracne: 0.9, sobek: 0.85, kraken: 0.9, bigfoot: 0.4, coloso: 0.8, atomo: 0.9, gorilla: 0.72, lion: 0.72, wolf: 0.8, dog: 0.7, bear: 0.66, polar: 0.72, jaguar: 0.68, caiman: 0.3, ratel: 0.7, elephant: 0.62, boar: 0.6, cerdoli: 0.5, cow: 0.42, moose: 0.45, unicorn: 0.5, human: 0.6, shark: 0.62, orca: 0.75, whale: 0.05, eagle: 0.5, seal: 0.2, leopard: 0.5, goat: 0.25, sheep: 0.15, deer: 0.12, rabbit: 0, mouse: 0, chicken: 0.15 };
// Lo que lo cansa cada paso de carrera: el lobo, el perro y la gente aguantan mucho; los pesados y los que cazan de un pique, poco.
const PUFF = { socavon: 0.0007, encono: 0.0007, raigon: 0.0007, amasijo: 0.0007, engendro: 0.0007, lobizon: 0.0006, aracne: 0.0007, sobek: 0.0007, bigfoot: 0.0013, coloso: 0.0006, atomo: 0.0006, wolf: 0.0006, dog: 0.0007, human: 0.0011, lion: 0.0026, jaguar: 0.0026, gorilla: 0.0016, bear: 0.0014, polar: 0.0016, elephant: 0.0016, caiman: 0.004 };
const AWAY = 8;                                                             // a esta distancia, en casillas, el que huye se siente a salvo y para a descansar
const REST = 10 * 60 * 3;                                                  // 3 minutos sin que nadie toque a nadie: empate. En «Cada uno decide», el triple, porque se escapan y se buscan

// ---- el campo ----
// Una isla ovalada y pareja, con árboles solo en el borde.
export const FIELD = { W: 96, H: 72, x: 48, y: 36, rx: 33, ry: 22, k: 1 };
// Con ejércitos enormes la isla es más grande, para que entren formados: k, cuántas veces más ancha. Lo que ocupa cada uno sale de su cuerpo, como en ranks.
const ROOM = 230;                                                          // las casillas que un bando puede ocupar formado en la isla de siempre
const plot = unit => { if (FOLK[unit]) return 0.44; const a = Math.max(KIN[unit]?.a ?? 0, longOf(unit, true) ?? 0) || LONG[unit] || (SPECIES[unit]?.scale ?? 0.7) * 0.42; return (a * 2 + 0.25) * (0.44 + a * 0.44); };
function fieldFor(sides) {
  const size = (sides ?? []).map(L => (L ?? []).reduce((s, [id, n]) => s + n * plot(id), 0)), k = Math.max(1, Math.sqrt(Math.max(Math.max(0, ...size) / ROOM, size.reduce((a, b) => a + b, 0) / (ROOM * 2))));
  Object.assign(FIELD, { k, rx: 33 * k, ry: 22 * k, W: Math.ceil((33 * k + 15) * 2), H: Math.ceil((22 * k + 14) * 2) }); FIELD.x = FIELD.W / 2; FIELD.y = FIELD.H / 2;
}
export function arenaTerrain({ seed, sea, place = 'meadow', arena }) {
  fieldFor(arena?.sides);
  const { W, H, x: cx, y: cy, rx, ry } = FIELD, n = W * H, elev = new Float32Array(n), moist = new Float32Array(n), painted = new Uint8Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - cx) / (rx + 6), (y - cy) / (ry + 6)) + (fbm(x * 0.09, y * 0.09, seed, 4) - 0.5) * 0.32, i = y * W + x, flat = sea + (1 - sea) * 0.2;
    elev[i] = Math.max(0, Math.min(flat, flat + (0.93 - d) * 1.1));
    moist[i] = place === 'savanna' ? 0.3 : place === 'forest' || place === 'jungle' || place === 'waste' ? 0.7 : 0.47;
    if (place === 'beach') elev[i] = Math.min(elev[i], sea + (1 - sea) * 0.04);
    if (place === 'mountain') { const r = Math.hypot((x - cx) / rx, (y - cy) / ry) + (fbm(x * 0.12, y * 0.12, seed + 5, 3) - 0.5) * 0.16; if (r > 0.8 && d < 0.95) elev[i] = sea + (1 - sea) * Math.min(0.95, 0.3 + (r - 0.8) * 3.6); }   // un valle cerrado por la sierra
    if (place === 'sea') elev[i] = sea * (0.35 + fbm(x * 0.05, y * 0.05, seed, 3) * 0.25);   // mar hondo hasta el borde
    if (place === 'desert' || place === 'frost' || place === 'jungle' || place === 'cherry') painted[i] = B[place];
  }
  const sick = place === 'waste' ? { rad: new Uint8Array(n).fill(RAD_PAINTED), radDays: new Uint8Array(n).fill(4) } : null;
  return { W, H, seed, elev, moist, bio: new Uint8Array(n), stats: null, painted, volcanoes: [], groves: [], ...sick };
}
const inField = (x, y, k = 0.9) => Math.hypot((x - FIELD.x) / FIELD.rx, (y - FIELD.y) / FIELD.ry) < k;
// Saca del medio todo lo que estorba: troncos, matas y piedras.
export function clearField(grid, place) {
  const k = clearOf(place);
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) {
    if (!inField(x, y, k)) continue;
    const i = y * grid.w + x;
    grid.tree[i] = 0; grid.cleared[i] = 1; grid.bush[i] = 0; grid.berries[i] = 0; if (grid.herb) grid.herb[i] = 0; if (grid.ore) grid.ore[i] = 0;
  }
  grid.bushList = grid.bushList.filter(i => grid.bush[i]); grid.treeVersion = (grid.treeVersion ?? 0) + 1;
}

// ---- los bandos ----
// setup: { sides: [[[unidad, cuántos, nombres?], …], […], null], place, mode: 'end' (hasta el final) | 'own' (cada uno decide si se escapa) }. Un bando null o vacío no juega.
// nombres: los que escribió quien juega, uno por criatura y en orden; las que no tienen quedan como siempre.
export function startArena(w, grid, rng, setup, tick) {
  if (setup.place === 'sea' && !grid.lakes) initLakes(grid);               // sin esto no saben que están en el agua, y se los dibuja caminando
  bindCritters(grid, w); grid.critterState ??= newCritterState(); grid.critters.length;
  const A = grid.arena = { setup, list: [], tally: [], from: tick, hitAt: tick, over: null, own: setup.mode === 'own', sea: setup.place === 'sea' };
  const teams = [];
  setup.sides.forEach((units, side) => {
    const all = (units ?? []).flatMap(([id, n, own]) => Array.from({ length: n }, (_, k) => { const f = enlist(w, grid, rng, id, side, k, tick); if (f && own?.[k]) baptize(w, f, own[k]); return f; })).filter(Boolean);
    if (all.length) teams.push({ side, all }); for (const f of all) A.list.push(f);
  });
  for (let i = A.list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [A.list[i], A.list[j]] = [A.list[j], A.list[i]]; }   // en cada paso va uno de cada bando, mezclados: si no, el primero pegaba siempre antes
  A.home = homes(teams, rng); lineUp(w, teams, A.home);
  if (!A.sea) makeRoom(w, grid, A.list);
  A.home[BANDS.length - 1] = [0, 0]; A.tally = BANDS.map((_, s) => { const n = A.list.filter(f => f.side === s).length; return { all: n, up: n, fled: 0, live: n, hp: 1 }; });
  return A;
}
// Un ejército grande no entra en el claro: donde arranca cada uno no puede haber un tronco.
function makeRoom(w, grid, list) {
  for (const f of list) { const p = at(w, f), r = f.a + 1; for (let y = Math.floor(p.y - 1); y <= p.y + 2; y++) for (let x = Math.floor(p.x - r); x <= p.x + r; x++) if (grid.inside(x, y)) { const i = y * grid.w + x; if (grid.tree[i] || grid.bush[i]) { grid.tree[i] = 0; grid.cleared[i] = 1; grid.bush[i] = 0; grid.berries[i] = 0; } } }
  grid.bushList = grid.bushList.filter(i => grid.bush[i]); grid.treeVersion++;
}
function baptize(w, f, name) { f.name = name; const p = f.c ? null : w.get(f.e, 'Person'); if (p) p.name = name; }
function enlist(w, grid, rng, unit, side, k, tick) {
  const F = FOLK[unit], K = KIN[unit], x = FIELD.x, y = FIELD.y, sex = F?.sex ?? (k % 2 ? 'F' : 'M');
  let e, c = null, kind = 'human';
  if (F) {
    e = spawnAnimal(w, rng, 'human', x, y, { ageFrac: 0.18 + rng() * 0.12, sex, race: F.race ?? null });
    w.get(e, 'Genes').color = shade(SIDES[side].color, rng);
    if (F.soldier) w.add(e, 'Soldier', { kills: 0, ...F.soldier });
    if (F.arms === 'spear') w.add(e, 'Spear', { uses: 1e6 }); else if (F.arms) w.add(e, 'Arms', { kind: F.arms });
    if (F.hides) w.get(e, 'Brain').gear = { k: 'escudo', left: 110 };
    if (F.axe) w.add(e, 'Tool', { kind: 'axe', uses: 1e6 });
    if (K) { const h = w.get(e, 'Health'); h.hp = h.max = lifeFor(K.life, w.get(e, 'Genes')); }
    if (F.arrows && !grid.arena.sea) w.add(e, 'Bow', { uses: 1e6, arrows: F.arrows });
  } else if (MUTANTS.includes(unit)) {                                      // nace como lo que era antes y muta en el acto: así el Antídoto lo puede devolver
    const race = Object.keys(RACE_MUTATIONS).find(q => RACE_MUTATIONS[q] === unit) ?? null, from = race ? 'human' : Object.keys(MUTATIONS).find(q => MUTATIONS[q] === unit), o = SPECIES[from] ? { e: spawnAnimal(w, rng, from, x, y, { ageFrac: 0.4 + rng() * 0.1, sex, race }) } : { c: being({ k: from, x, y, z: 0, s: 'walk', t: 0, sex, face: 1, ph: rng() * 6, tx: x, ty: y, sz: 1, born: tick - 1e5, first: 1, vh: 1, vf: 0.8, ve: 1, vw: 1, ...(from === 'spider' && { g: 1, c: k % 4, sid: 9000 + k, web: null }) }) };
    if (o.c) { const L = from === 'spider' ? grid.bugs ??= [] : grid.critters; L.push(o.c); adopt(w, o.c, L, tick); } mutate(w, grid, o, tick); e = o.e ?? o.c.e; kind = unit;
    if (o.c?.kr) { c = o.c; c.kr.morph = null; c.s = 'swim'; c.vh = 1; } else { w.get(e, 'Brain').morph = null; const h = w.get(e, 'Health'); h.hp = h.max; }   // el del mar sigue siendo una criatura chica
  } else if (SPECIES[unit]) { kind = unit; e = spawnAnimal(w, rng, unit, x, y, { ageFrac: 0.35 + rng() * 0.15, sex }); }
  else if (K || BODY[unit]) {
    kind = unit; c = being({ k: K?.k ?? unit, x, y, z: 0, s: 'walk', t: 0, sex, face: 1, ph: rng() * 6, tx: x, ty: y, sz: 1, born: tick - 1e5, first: 1, vh: 1, vf: 0.8, ve: 1, vw: 1, ...K?.make?.(k), ...(grid.arena.sea ? K?.wet : null) });
    if (c.k === 'pfish') c.L = grid.lakes?.findIndex(L => L.sea) ?? -1;
    if (K?.bug) { (grid.bugs ??= []).push(c); adopt(w, c, grid.bugs, tick); } else { grid.critters.push(c); adopt(w, c, grid.critters, tick); } e = c.e;
  } else return null;
  const f = { e, c, side, unit, kind, luck: Math.floor(rng() * 1e6), stun: 0,
    // luck: su número de la suerte. Reparte turnos y lugares; con el de la entidad, cada bando llevaba siempre los mismos y uno ganaba más
    foe: null, spot: null, next: 0, land: -1, tired: 0, kx: 0, ky: 0, vx: 0, vy: 0, think: 0, downs: 0, dose: 0, by: null, flee: false, dead: false, after: null, tire: 0, limp: 0, stand: 0, ran: 0, backs: 0, heart: 0, hide: false, seek: false };
  if (!c) w.get(e, 'Brain').job = { type: 'Arena' };
  return fit(w, grid, f);
}
// Las medidas y la fuerza con que pelea, según lo que es ahora. Se vuelve a llamar cuando algo lo cambia: mutó, es zombie, revivió (arena-god.js).
function fit(w, grid, f) {
  const { e, c, unit, kind } = f, sea = grid.arena.sea, F = FOLK[unit], K = KIN[unit], X = F && ARMS[F.arms], sex = c ? c.sex : w.get(e, 'Sex')?.sex;
  const D = DEFENSE[kind], S = F && w.get(e, 'Soldier'), a = c ? longOf(kind, sea) ?? K?.a ?? LONG[kind] ?? 0.3 : halfLong(w, e), size = c ? c.sz : w.get(e, 'Genes')?.size ?? 1, power = forceOf(w, c ?? e), arm = X ? X.arm : F ? (S ? S.weapon === 'lanza' ? 'thrust' : 'chop' : F.axe ? 'chop' : 'fists') : null;
  Object.assign(f, { a: F ? 0.2 : a * size, b: F ? 0.18 : K?.bug ? 0.03 : 0.07 + a * size * 0.22, bug: !!K?.bug, arm, bow: !!F?.arrows, reach: F ? ARM[arm] : (c ? a : muzzleOf(w, e)) * 0.9 * size * (K?.arm ?? 1),
    X, skill: skillOf(w, c ?? e), hit: power * (F ? (S ? attackOf(S) : K?.hit ?? FIST) : K ? K.hit * size : (sex === 'M' && D?.male ? D.male : D?.hit ?? 2) * size), venom: D?.venom ?? 0, max: c ? (K?.life ?? BODY[kind]) * gritOf(w, c) : w.get(e, 'Health').max,
    run: c ? K?.run ?? RUN[kind] ?? 0.09 : SPECIES[kind].run * (F ? K?.run ?? 1 : 1) * (w.get(e, 'Genes')?.speed ?? 1), bold: (c ? mindOfC(c) : mindOf(w, e))?.bold ?? 0.5, how: null });
  f.wide = X?.wide ?? (a >= 1.5 ? 8 : a >= 0.7 ? 4 : a >= 0.4 && f.hit >= 20 ? 2 : 1);                  // a cuántos alcanza de un golpe
  f.pace = Math.round(X?.every ?? (F ? (S || F.axe ? 19 : 15) : K?.every ?? 11 + a * 17));                    // cada cuánto pega, descansado
  f.bold = Math.min(1, f.bold + (RACES[F?.race]?.bold ?? 0)); K?.tune?.(f);
  if (f.zed) { f.X = null; f.bow = false; f.venom = 0; f.wide = 1; f.bold = 9; f.run *= 0.62; f.pace = Math.max(26, Math.round(f.pace * 1.2)); if (F) { f.arm = 'fists'; f.reach = 0.42; f.hit = 12; } else f.hit *= 0.8; }   // sin armas, lento y sin miedo: muerde
  setWay(f, sea);
  if (!c) { const m = w.get(e, 'Mover'); if (f.how === 'float') { m.swim = 2; m.stroke = true; } } else if (f.how === 'float') c.swim = 1;   // stroke: nada por su cuenta, flood.js no lo lleva a la orilla
  return f;
}
const shade = (hex, rng) => { const k = 0.86 + rng() * 0.26; return '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join(''); };
// En fila, mirando al centro: adelante los que pelean de cerca, atrás los arqueros. Los grandes ocupan más lugar.
// Con dos bandos, uno a cada lado. Con más, en ronda alrededor del centro, a la misma distancia uno del otro (gap cuenta un poco más lo vertical).
const START = { 3: Math.PI, 4: Math.PI * 1.25, 5: Math.PI, 6: Math.PI };    // nunca justo arriba o abajo: pelean de costado
function homes(teams, rng) {                                                    // hacia qué lado del campo está cada bando (y hacia dónde escapa)
  const n = teams.length, out = [], first = n < 3 ? 0 : Math.floor(rng() * n);   // en la ronda, el lugar de cada uno se sortea: los de arriba ganaban más seguido
  teams.forEach((T, i) => { const a = START[n] + (i + first) / n * Math.PI * 2; out[T.side] = n < 3 ? [i ? 1 : -1, 0] : [Math.cos(a), Math.sin(a) / 1.15]; });
  return out;
}
function lineUp(w, teams, home) {
  const few = teams.length < 3, blocks = teams.map(({ all, side }) => ({ h: home[side], ...ranks(all, FIELD.ry * (few ? 1.25 : 0.7)) }));
  if (few) { for (const b of blocks) for (const [f, x, y] of b.spots) place(w, f, FIELD.x + b.h[0] * (5 + x), FIELD.y + y, -b.h[0]); return; }
  let r = 6; const apart = () => blocks.every((p, i) => blocks.every((q, j) => j <= i || Math.max(Math.abs(p.h[0] - q.h[0]) * r - (p.wide + q.wide) / 2, Math.abs(p.h[1] - q.h[1]) * r - (p.tall + q.tall) / 2) >= 5));
  while (r < 19 * FIELD.k && !apart()) r += 0.5;
  for (const b of blocks) { const dir = b.h[0] < 0 ? -1 : 1; for (const [f, x, y] of b.spots) place(w, f, FIELD.x + b.h[0] * r + dir * (x - b.wide / 2), FIELD.y + b.h[1] * r + y, -dir); }
}
// Las filas de un bando: [quién, a cuánto del frente, a qué altura], y lo que ocupa.
function ranks(all, most) {
  const spots = [], tall = Math.min(most, Math.max(3, Math.sqrt(all.reduce((s, f) => s + (f.a * 2 + 0.25) * (f.b * 2 + 0.3), 0) * 2.6)));
  const order = [...all].sort((p, q) => p.bow - q.bow || q.a - p.a); let x = 0, y = 0, col = [], wide = 0, high = 0;
  const close = () => { const h = col.reduce((s, f) => s + f.b * 2 + 0.3, 0); let at = -h / 2; high = Math.max(high, h); for (const f of col) { const g = f.b + 0.15; at += g; spots.push([f, x + wide, at]); at += g; } x += wide * 2 + 0.25; col = []; y = 0; wide = 0; };
  for (const f of order) { const h = f.b * 2 + 0.3; if (col.length && (y + h > tall || f.bow !== col[0].bow)) close(); col.push(f); y += h; wide = Math.max(wide, f.a); }
  if (col.length) close();
  return { spots, wide: x, tall: high };
}
function place(w, f, x, y, face) {
  const p = at(w, f), j = hash(f.luck, 3, 9) - 0.5; p.x = x + j * 0.16; p.y = y + (hash(f.luck, 5, 9) - 0.5) * 0.1; p.face = face;
  if (f.c) { f.c.tx = p.x; f.c.ty = f.c.y; f.c.rx = null; if (free(f)) startHead(f, face); } else p.dir = 'side';
}
// Dónde está parado. Las criaturas chicas se dibujan justo en su punto y los grandes un poco más abajo: acá se miden todos igual.
const FEET = 0.35;
class Feet { constructor(c) { this.c = c; } get x() { return this.c.x; } set x(v) { this.c.x = v; } get y() { return this.c.y - FEET; } set y(v) { this.c.y = v + FEET; } get face() { return this.c.face; } set face(v) { this.c.face = v; } }
const at = (w, f) => f.c ? f.pt ??= new Feet(f.c) : w.get(f.e, 'Position');
// Quién hay cerca, por bando y por pedazos de campo: con miles peleando, mirar a todos los rivales uno por uno no termina nunca. Se arma una vez por paso.
const PATCH = 3;
class Crowd {
  constructor(w, live, sides) {
    this.w = w; this.sides = Array.from({ length: sides }, () => new Map()); this.flat = Array.from({ length: sides }, () => []); this.x0 = this.y0 = Infinity; this.x1 = this.y1 = -Infinity;
    for (const f of live) {
      if (f.flee || inShip(w, f)) continue; const p = at(w, f), x = Math.floor(p.x / PATCH), y = Math.floor(p.y / PATCH), m = this.sides[f.side], k = y * 4096 + x, c = m.get(k); if (c) c.push(f); else m.set(k, [f]); this.flat[f.side].push(f);
      if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
    }
  }
  // Los rivales de side que están a menos de r casillas (o un poco más: por pedazos enteros).
  within(p, r, side) {
    const out = [], x1 = Math.floor((p.x + r) / PATCH), y1 = Math.floor((p.y + r) / PATCH);
    for (let y = Math.floor((p.y - r) / PATCH); y <= y1; y++) for (let x = Math.floor((p.x - r) / PATCH); x <= x1; x++) for (let s = 0; s < this.sides.length; s++) if (s !== side) { const c = this.sides[s].get(y * 4096 + x); if (c) for (const f of c) out.push(f); }
    return out;
  }
  // El de menor cost(f, distancia), que nunca puede ser menos que la distancia menos slack: busca en anillos, de cerca a lejos, y para cuando ya nadie puede ganarle.
  best(p, side, slack, cost, reach = Infinity) {
    const cx = Math.floor(p.x / PATCH), cy = Math.floor(p.y / PATCH), far = Math.max(cx - this.x0, this.x1 - cx, cy - this.y0, this.y1 - cy); let best = null, bd = Infinity;
    let rivals = 0; for (let s = 0; s < this.flat.length; s++) if (s !== side) rivals += this.flat[s].length;
    if (rivals <= 12) {                                                    // miles contra uno: se los mira derecho, sin buscar por todo el campo
      for (let s = 0; s < this.flat.length; s++) if (s !== side) for (const f of this.flat[s]) { if (f.dead) continue; const q = at(this.w, f), r = Math.max(Math.abs(Math.floor(q.x / PATCH) - cx), Math.abs(Math.floor(q.y / PATCH) - cy)); if ((r - 1) * PATCH >= reach) continue; const d = cost(f, gap(p, q)); if (d < bd) { bd = d; best = f; } }
      return [best, bd];
    }
    const look = (x, y) => { for (let s = 0; s < this.sides.length; s++) if (s !== side) { const c = this.sides[s].get(y * 4096 + x); if (c) for (const f of c) { if (f.dead) continue; const d = cost(f, gap(p, at(this.w, f))); if (d < bd) { bd = d; best = f; } } } };
    for (let r = 0; r <= far && (r - 1) * PATCH < reach && (r - 1) * PATCH - slack < bd; r++) {
      if (!r) { look(cx, cy); continue; }
      for (let x = cx - r; x <= cx + r; x++) { look(x, cy - r); look(x, cy + r); } for (let y = cy - r + 1; y < cy + r; y++) { look(cx - r, y); look(cx + r, y); }
    }
    return [best, bd];
  }
}

// ---- un paso de la pelea ----
// En pedazos (cada yield es un lugar donde puede seguir en el cuadro que viene, ver core/slices.js): primero lo que decide cada uno, sin que nadie se mueva, y
// después de LAST, todo junto, los movimientos.
const MANY = 300;                                                          // desde cuántos el paso se reparte entre cuadros
export function* arenaParts(w, grid, rng, tick) {
  grid._w = w;                                                            // en la pelea no corre el paso de las criaturas, que es el que lo anota: sin esto el dibujo no sabe a quién le pegan
  const A = grid.arena, ctx = { w, grid, rng, tick, A, T: KIT }; grid.rays = []; w.arenaNow = tick; setNow(tick, false);
  let live = [];
  for (const f of A.list) {
    if (f.dead) continue;
    const hp = hpOf(w, f); if (hp <= 0) { fall(ctx, f); continue; }
    { const h = f.c ?? w.get(f.e, 'Brain'); if (h?.silk?.until <= tick) h.silk = undefined; }   // la tela de Aracne o las raíces del Raigón se sueltan solas, aunque el que las puso ya esté muerto
    f.hp = hp; if (f.dose > 0 && !A.over) { const v = Math.min(f.dose, 0.05); f.dose -= v; if (hurt(ctx, f, v, f.poisoner)) continue; }
    if (!A.over && gasps(ctx, f, KIT)) continue;
    live.push(f);
  }
  const many = live.length > MANY; if (!many) yield LAST;                  // pocos: va todo junto
  live = fate(ctx, live);                                                 // lo que les hizo quien juega (arena-god.js)
  const claims = new Map();                                                // a quién rodean, y en qué lugares
  for (const f of live) if (f.foe && !f.foe.dead && f.spot) (claims.get(f.foe) ?? claims.set(f.foe, []).get(f.foe)).push(f);
  // Para cada bando, todos los demás; y los rivales que se están escapando (loose). Solo de los bandos que tienen a alguien: son listas de a miles.
  const some = A.tally.map(() => false); for (const f of live) some[f.side] = true; const alone = some.filter(Boolean).length === 1;
  const foes = A.tally.map(() => []); if (!alone) for (let s = 0; s < foes.length; s++) if (some[s] || s === BANDS.length - 1) for (const f of live) if (!f.flee && f.side !== s) foes[s].push(f);
  const loose = A.tally.map(() => []); if (A.own) for (const f of live) if (f.flee) for (let s = 0; s < loose.length; s++) if (s !== f.side) loose[s].push(f);
  ctx.crowd = new Crowd(w, live, A.tally.length); ctx.loose = loose; ctx.worn = []; ctx.idle = Math.min(0.6, Math.max(0, tick - A.hitAt - 120) / 600);   // cuanto más hace que nadie toca a nadie, más ganas de terminar tiene cada uno
  if (many) yield; let n = 0; if (!A.over) for (const f of live) { if (!f.dead) act(ctx, f, foes[f.side], claims); if (++n % 200 === 0 && many) yield; }
  if (A.over) for (const f of live) if (f.flee) { f.wx = f.wy = 0; if (!airborne(w, f)) run(ctx, f, at(w, f)); } else rest(ctx, f);   // el que se escapaba no se para a mirar
  yield* settle(ctx, live, many);
  for (const f of live) if (!f.dead) shape(ctx, f);
  for (const f of A.list) if (!f.dead && hpOf(w, f) <= 0) fall(ctx, f);
  if (grid.bugs?.some(b => b.gone)) { for (const b of grid.bugs) if (b.gone) release(w, b); grid.bugs = grid.bugs.filter(b => !b.gone); }
  sweepCritters(c => { if (c._H && c._H.hp <= 0) { const e = leaveRemains(w, grid, c, tick), f = e != null && A.list.find(f => f.c === c); if (f) f.body = e; } release(w, c); });
  score(ctx);
}
const hpOf = (w, f) => f.c ? (f.c.gone ? 0 : (f.c.vh ?? 1) * f.max) : w.get(f.e, 'Health')?.hp ?? 0;
const airborne = (w, f) => f.c ? !!f.c.aloft : !!(w.get(f.e, 'Mover')?.aloft || (f.how !== 'float' && w.get(f.e, 'Mover')?.swim) || w.get(f.e, 'Mover')?.out);
// Por dónde puede ir. En los lugares con monte o sierra, solo adentro del claro: si uno se mete entre dos troncos, el que lo corre derecho no llega nunca.
const can = (ctx, f, x, y) => ctx.A.sea || f.how === 'fly' ? inBounds(ctx.grid, x, y) : ctx.grid.passable(Math.floor(x), Math.floor(y)) && (!CLEAR[ctx.A.setup.place] || inField(x, y, CLEAR[ctx.A.setup.place]));
const gap = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.15);

function act(ctx, f, foes, claims) {
  const { w, tick, rng, A } = ctx, p = at(w, f), job = f.c ? null : w.get(f.e, 'Brain')?.job;
  f.wx = f.wy = 0; if (airborne(w, f) || f.busyMorph) return; if (f.foe && inShip(w, f.foe)) f.foe = f.spot = null;
  if (f.how === 'float' && !f.c) { const m = w.get(f.e, 'Mover'); if (m.swim !== 2) { m.swim = 2; m.stroke = true; } } else if (f.how === 'float') f.c.swim = 1;
  if (!f.zed && !(tick < f.stun) && obey(ctx, f, p, job)) return;
  if (A.own && !f.order && !f.zed && tick % 15 === f.luck % 15 && !f.flee && tick >= f.stand && scared(ctx, f, foes)) { f.flee = true; f.ran = tick; f.heart = 0; f.way = null; }
  if (f.flee && f.order?.k !== 'run' && tick % 15 === f.luck % 15 && rally(ctx, f, p, foes)) {
    face(f, tick, 150); for (const m of A.list) if (m.side === f.side && m.hide && !m.dead && gap(p, at(w, m)) < 8) m.heart += 0.2;   // al verlo volver, los de al lado se animan
  }
  if (f.flee) { f.ride = null; if (f.c) { f.c.deep = undefined; if (f.how !== 'fly') f.c.z = 0; } f.under = false; return run(ctx, f, p); }
  if (tick < f.stun && !free(f)) { f.spot = null; f.land = -1; if (job) job.beam = null; pose(ctx, f, job, false); return; }   // lo dieron vuelta o lo tiraron: tarda en levantarse
  if (!f.zed && kinOf(f)?.act?.(ctx, f, foes, p, KIT)) return;
  if (free(f)) return freeAct(ctx, f, foes, claims, p, KIT);
  if (f.kind === 'dragon' && !f.zed && !ctx.A.sea && f.land < 0 && blaze(ctx, f, p, foes)) return;
  if (f.after && (f.foe !== f.after || f.after.dead || !f.after.flee)) f.after = null;
  if (f.land >= 0) { pose(ctx, f, job, true); if (f.after && !f.after.dead) { const q = at(w, f.after); if (Math.abs(q.x - p.x) > f.after.a * 0.85 + f.reach * 0.6) { f.wx = q.x - p.x; f.wy = q.y - p.y; } } if (tick >= f.land) { f.land = -1; lands(ctx, f, p, foes); } return; }   // el golpe ya salió
  if (f.shot) { const q = (f.foe && at(w, f.foe)) ?? p, r = shotLands(ctx, f.e, job, q.x, q.y); if (r == null) return; f.shot = false; f.next = tick + (f.X?.load ?? 12) + Math.round(f.tired * 10); if (r && f.foe && !f.foe.dead) strike(ctx, f, f.foe, arrowDamage(rng) * (f.X?.bolt ?? 1) * hide(f, f.foe), 0.05, true); return; }
  if (!f.foe || f.foe.dead || (f.foe.flee && f.after !== f.foe) || tick >= f.think) choose(ctx, f, p, foes, claims);
  const t = f.foe; if (t?.flee) f.after = t;
  if (!t) { f.spot = null; pose(ctx, f, job, false); return; }
  const q = at(w, t), d = gap(p, q);
  if (f.bow && w.get(f.e, 'Bow')?.arrows > 0 && d > 1.4) {                 // el arquero tira de lejos mientras le queden flechas
    if (d > RANGE) { f.wx = q.x - p.x; f.wy = q.y - p.y; pose(ctx, f, job, false); return; }
    pose(ctx, f, job, false); if (tick < f.next) { if (f.X?.load) job.act = 'crank'; return; }
    aim(ctx, f.e, job, q.x, q.y - (highUp(t) ? t.c.z : 0), rng() < bowOdds((kinOf(f)?.aim ?? 0.78) + Math.min(0.15, t.a * 0.2), d) * (highUp(t) ? 0.6 : 1) * (1 - f.tired * 0.2)); f.shot = true; f.tired = Math.min(1, f.tired + 0.02); return;
  }
  if (highUp(t) && (t.c.z > 1.1 || !near(f, p, t, q, t.a * 0.85 + f.reach, 1.1))) {   // está volando: lo espera abajo, en guardia
    f.spot = null; pose(ctx, f, job, true); look(f, p, q); if (d > 2.6) { f.wx = q.x - p.x; f.wy = q.y - p.y; f.walk = true; } return;
  }
  const L = t.a * 0.85 + f.reach;
  f.seek = !!f.after && d > 6;                                             // lejos: lo busca al paso y recupera el aire; cerca, a la carrera
  if (f.after && !near(f, p, t, q, L)) {                                   // corriéndolo: derecho a donde va a estar, por el lado del que viene
    const back = p.x < q.x ? -1 : 1, lead = Math.min(6, d * 3); pose(ctx, f, job, false); f.spot = null;
    f.wx = q.x + t.vx * lead + back * L * 0.7 - p.x; f.wy = q.y + t.vy * lead - p.y; if (f.seek) f.walk = true; else f.dash = true; return;
  }
  if (near(f, p, t, q, L, 1.1)) {
    look(f, p, q); f.busy = tick; pose(ctx, f, job, true);
    if (tick >= f.next) swing(ctx, f, job);
    return;
  }
  // todavía no le llega: va a su lugar, o espera que se haga uno
  if (!f.spot || tick % 8 === f.luck % 8) f.spot = freeSpot(ctx, f, p, t, q, L, claims);
  pose(ctx, f, job, false);
  if (f.spot) { const [ox, oy] = f.spot; f.wx = q.x + ox - p.x; f.wy = q.y + oy - p.y; const s = Math.hypot(f.wx, f.wy); if (s < 0.05) look(f, p, q); return; }
  const R = t.a + 0.95 + (f.luck % 6) * 0.28, k = d - R, turn = f.luck % 2 ? 0.35 : -0.35; look(f, p, q);
  if (Math.abs(k) > 0.25) { const m = k > 0 ? 1 : -0.6; f.wx = (q.x - p.x) / (d || 1) * m; f.wy = (q.y - p.y) / (d || 1) * m; } else if ((tick >> 5) % 3 === f.luck % 3) { f.wx = -(q.y - p.y) / d * turn; f.wy = (q.x - p.x) / d * turn; f.walk = true; }   // le da vueltas
}
// La llamarada del dragón, con la misma boca y el mismo fuego que en el mundo (dragon.js). Entre un mordisco y otro se planta, abre la boca y barre donde
// hay más rivales juntos, de lejos o a sus pies; mientras sopla no muerde, y después tarda en juntar otra. Pelea en el suelo: volando, el que no tiene arco no le haría nada.
const BLOW = { far: 5.2, wide: 1.45, rest: 170, burn: 14 };
function blaze(ctx, f, p, foes) {
  const { w, tick, rng } = ctx, c = f.c;
  if (!flaming(c, tick)) {
    if (tick < (f.blow ??= tick + 25 + f.luck % 30)) return false;
    let best = null, bs = 0;
    for (const t of ctx.crowd.within(p, BLOW.far, f.side)) { if (t.dead) continue; const q = at(w, t), d = gap(p, q); if (d > BLOW.far || Math.abs(q.x - p.x) < 0.7) continue; let n = 0; for (const o of ctx.crowd.within(q, BLOW.wide, f.side)) if (!o.dead && gap(q, at(w, o)) < BLOW.wide) n += Math.min(3, 0.6 + o.max / 200); if (n > bs) { bs = n; best = t; } }
    if (!best) return false;
    const q = at(w, best); c.flameAt = tick; c.aim = { x: q.x, y: q.y }; f.blow = tick + FLAME + BLOW.rest + Math.floor(rng() * 90); f.lit = best; f.spot = null; f.tired = Math.min(1, f.tired + 0.03);
    if (rng() < 0.4) floatText(c.x, c.y - 1.5, '¡Fuuush!');
  }
  const t = f.lit, q = t && !t.dead ? at(w, t) : null; look(f, p, c.aim); f.busy = tick; c.spo = null; c.s = 'walk'; c.ox = 0;
  if (q && gap(p, q) < BLOW.far + 1 && (q.x - p.x) * (p.face ?? 1) > 0.5) { const dx = q.x - c.aim.x, dy = q.y - c.aim.y, l = Math.hypot(dx, dy) || 1, v = Math.min(l, 0.035); c.aim.x += dx / l * v; c.aim.y += dy / l * v; }   // lo sigue, pero no tan rápido como corre uno
  if (tick - c.flameAt < 14 || (tick - c.flameAt) % 8) return true;
  for (const o of ctx.crowd.within(c.aim, BLOW.wide + 2, f.side)) {
    if (o.dead || highUp(o)) continue; const z = at(w, o); if (Math.hypot(z.x - c.aim.x, z.y - c.aim.y) > BLOW.wide + o.a * 0.4) continue;
    strike(ctx, f, o, BLOW.burn * (0.7 + 0.6 * rng()), 0, true); if (!o.c && !o.dead) { singe(w.get(o.e, 'Health'), tick, 0.2); w.add(o.e, 'OnFire', { until: tick + 30 }); }
  }
  return true;
}
// ¿Lo tiene a mano? De costado: a uno que está justo arriba o abajo no se le pega, salvo al que viene corriendo de atrás.
const near = (f, p, t, q, L, high = 0.75) => t.ride === f || !t.under && !(t.how === 'fly' && t.c.z > high) && Math.abs(p.x - q.x) <= L + 0.12 && (f.after === t || Math.abs(p.x - q.x) > Math.min(0.16, (t.a * 0.85 + f.reach) * 0.35)) && Math.abs(p.y - q.y) <= t.b + 0.3 + f.b;
const look = (f, p, q) => { if (Math.abs(q.x - p.x) > 0.04) p.face = q.x > p.x ? 1 : -1; if (!f.c) p.dir = 'side'; };
// A quién va: el más cercano, pero si a ese ya lo tienen rodeado prefiere otro. Al que le está pegando no lo suelta porque sí.
function choose(ctx, f, p, foes, claims) {
  let [best, bd] = ctx.crowd.best(p, f.side, 2.6, (t, d0) => {
    if (t.under) return Infinity;
    const room = 2 * Math.max(1, Math.round((t.b * 2 + 0.6) / 0.32)), n = claims.get(t)?.length ?? 0, mine = f.foe === t && f.spot;
    return d0 + (mine ? -0.6 : f.bow ? 0 : Math.max(0, n / room - 0.6) * 3 + (n >= room ? 3 : 0)) + (highUp(t) && !free(f) && !f.bow ? 5 : 0) - ((f.kind === 'orca' || kinOf(f)?.pack) && (t.stun > ctx.tick || ctx.tick - (t.packAt ?? -99) < 20) ? 2 : 0);   // las orcas van varias contra el mismo
  });
  if (bd > 4) for (const t of ctx.loose[f.side]) {                          // nadie que le haga frente ahí cerca: ¿corre al que se escapa?
    if (t.dead) continue;
    const d = gap(p, at(ctx.w, t)) + (f.after === t ? -1.5 : Math.min(4, (claims.get(t)?.length ?? 0) * 0.5));
    if (d < bd && wants(ctx, f, t, d)) { bd = d; best = t; }
  }
  if (best !== f.foe) { f.spot = null; f.foe = best; }
  f.think = ctx.tick + 14 + f.luck % 9;
}
// ¿Sale atrás del que huye? Lo decide él: las ganas de su especie, su coraje, lo entero que está y si le parece que lo alcanza. El que ya lo viene corriendo insiste más.
function wants(ctx, f, t, d) {
  if (ctx.tick < f.tire) return false;
  if (f.bow && ctx.w.get(f.e, 'Bow')?.arrows > 0 && d < RANGE) return true;   // al arquero le alcanza con tenerlo a tiro
  const urge = URGE[f.kind] ?? [0, 0.15, 0.25, 0.5, 0.65][FOODWEB[f.kind]?.level] ?? 0.3, on = f.after === t, pace = fast(ctx, f) / Math.max(0.005, fast(ctx, t));
  const will = urge + (f.bold - 0.5) * 0.4 + (hash(f.luck, t.luck, 7) - 0.5) * 0.12 + (on ? 0.12 : 0) + Math.max(-0.35, Math.min(0.15, (pace - 1) * 0.9));
  const go = will - f.tired * 0.4 - (1 - f.hp / f.max) * 0.35 - Math.min(0.3, Math.max(0, d - 2) * 0.018) + ctx.idle > 0.3;
  if (on && !go) f.tire = ctx.tick + 90;                                    // lo dejó ir: recupera el aire antes de correr a otro
  return go;
}
const fast = (ctx, f) => f.run * (1 - f.tired * 0.35) * (ctx.tick < f.limp ? 0.6 : 1);
// Un lugar libre alrededor del otro: de los dos costados, a distintas alturas. El más cercano que no tenga dueño.
function freeSpot(ctx, f, p, t, q, L, claims) {
  const R = t.b + 0.26 + f.b, step = Math.max(0.3, f.b * 1.9), rows = Math.max(0, Math.floor(R / step)), on = claims.get(t) ?? []; let best = null, bd = Infinity;
  for (const side of [1, -1]) for (let r = -rows; r <= rows; r++) {
    const oy = r * step, ox = side * L * Math.sqrt(Math.max(0.2, 1 - (oy / (R + 0.35)) ** 2));
    if (on.some(o => o !== f && o.spot && Math.abs(o.spot[0] - ox) < (o.a + f.a) * 0.85 && Math.abs(o.spot[1] - oy) < Math.max(0.27, (o.b + f.b) * 0.9))) continue;
    if (!can(ctx, f, q.x + ox, q.y + oy)) continue;
    const dx = q.x + ox - p.x, dy = q.y + oy - p.y, d = Math.hypot(dx, dy) + (Math.sign(p.x - q.x) !== side ? t.a * 1.6 : 0); if (d < bd) { bd = d; best = [ox, oy]; }
  }
  if (best && !f.spot) { if (claims.has(t)) claims.get(t).push(f); else claims.set(t, [f]); }
  return best;
}
// Empieza el golpe. Cansado tarda más en volver a pegar.
function swing(ctx, f, job) {
  const { w, tick, rng } = ctx, after = f.arm === 'thrust' ? 6 : f.arm === 'fists' ? 4 : f.arm ? 7 : 3;
  f.land = tick + after; f.next = tick + Math.round(f.pace * (0.85 + rng() * 0.3) * (1 + f.tired * 0.8)); f.tired = Math.min(1, f.tired + 0.014);
  if (f.c) { f.c.hitAt = f.land; if (fighter(w, f.c)) { f.didC = f.mvC ?? pickMove(ctx, f.c, f.foe?.c ?? f.foe?.e); f.mvC = pickMove(ctx, f.c, f.foe?.c ?? f.foe?.e); } return; }
  const b = w.get(f.e, 'Brain');
  if (f.zed) { /* la mordida la dibuja zombie-acts.js con hitAt y next */ } else if (f.arm === 'fists') b.swing = tick; else if (f.arm) b.strike = tick;
  job.foe = f.foe?.e ?? f.foe?.c?.e; job.move = 'swat'; job.hitAt = f.land; job.next = f.next;
}
// Llega: si en el medio el otro se corrió, pega en el aire.
function lands(ctx, f, p, foes) {
  const { w, rng } = ctx, t = f.foe, out = []; if (t && !t.dead && near(f, p, t, at(w, t), t.a * 0.85 + f.reach + 0.14)) out.push(t);
  const most = out[0]?.bug && out[0].how !== 'fly' ? Math.max(f.wide, 2 + Math.round(f.a * 9)) : f.wide;   // a los que son un puntito los aplasta de a varios
  if (most > 1 && !f.bug) for (const o of [...ctx.crowd.within(p, f.a + f.reach + 3, f.side), ...ctx.loose[f.side]]) { if (out.length >= most) break; if (o === t || o.dead || (most > f.wide && !o.bug)) continue; const q = at(w, o); if ((q.x - p.x) * (p.face ?? 1) > -0.1 && near(f, p, o, q, o.a * 0.85 + f.reach + 0.2)) out.push(o); }
  for (const o of out) {
    const nimble = kinOf(o)?.nimble ?? (o.a < f.a * 0.5 ? 0.12 : 0); if (rng() > (f.arm ? 0.84 : 0.88) - nimble - f.tired * 0.15) continue;
    let dmg = f.hit * (0.65 + 0.7 * rng()) * (1 - f.tired * 0.3) * weak(f); dmg = dmg * hide(f, o) + (MUTANTS.includes(f.unit) ? 0 : keen(rng, f.skill, f.max, o.max, f.arm === 'fists' ? 0.35 : 1, f.arm ? 1 : spurOf(w, f.c ?? f.e)));   // y cada tanto uno da justo (mettle.js)
    strike(ctx, f, o, dmg, Math.min(0.75, Math.max(0, (f.a - o.a * 0.6) * 1.1) * Math.min(1, dmg / 20)));
  }
}
// Cuánto pasa el cuero: la piña casi nada contra uno enorme, los dientes según lo grande que sea el que muerde, y el arma casi todo.
// La fuerza de cada animal (ai/fight.js: DEFENSE) ya está medida contra una persona: hasta HANDS de vida pega entero. Hasta la v591 al chico se le descontaba dos veces y diez pulpos no le hacían nada a un guerrero.
const scaly = k => k === 'dragon' || TOUGH.has(k);                         // y las escamas
const hide = (f, o) => { const own = f.bug ? f.max * 12 : f.kind === 'human' ? HANDS : scaly(o.kind) ? f.max * (o.kind === 'dragon' ? 0.75 : 1.2) : Math.max(HANDS, f.max * 1.2); const thin = f.bug && !o.bug ? 0.3 : 1; return thin * (o.max <= own ? 1 : (own / o.max) ** (f.arm === 'fists' ? 1.6 : f.arm || f.bow ? (o.kind === 'dragon' ? 1.05 : 0.4) : scaly(o.kind) ? 1.5 : 1)); };   // thin: el pelo, las plumas y la piel frenan al insecto
function strike(ctx, f, o, dmg, push, far = false) {
  const { w, rng, tick, A } = ctx, p = at(w, f), q = at(w, o); if (!q || o.dead || o.under) return;
  const G = kinOf(o)?.guard; if (G && !(tick < o.stun)) { dmg = G(ctx, o, f, dmg, far); if (!dmg) return; }
  push *= kinOf(o)?.steady ?? 1;
  const s = !o.c && w.get(o.e, 'Soldier');
  if (s || (!o.c && w.get(o.e, 'Brain')?.gear?.k === 'escudo')) { const got = guardHit(w, o.e, p, dmg, tick, rng); dmg = (f.X?.smash ? Math.max(got, dmg * 0.6) : got) * (1 - (s ? defenseOf(s) : 0)); }   // el martillazo pasa a través del escudo
  if (dmg > o.max * 0.003 || !(free(f) || free(o) || f.bug)) A.hitAt = tick;         // un águila picoteando a un tiburón no define nada: si no pasa otra cosa, es empate
  if (hurt(ctx, o, dmg, f)) return;
  if (f.zed && !far) bitten(ctx, f, o);
  if (!far && !f.zed) kinOf(f)?.on?.(ctx, f, o, dmg, KIT); if (o.dead) return;
  if (f.venom && !o.dead) { o.dose = Math.min(60, o.dose + f.venom); o.poisoner = f; }
  if (!o.c) { const b = w.get(o.e, 'Brain'); if (b) b.reel = tick; } if (!far) felt(o.c ?? o.e, f.c ?? f.e, p, tick);
  const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  if (push > 0.03) { o.kx += (q.x - p.x) / d * push * 0.42; o.ky += (q.y - p.y) / d * push * 0.3; if (push > 0.3) { o.land = -1; o.next = Math.max(o.next, tick + 12); burst(q.x, q.y + 0.2, A.sea ? 'splash' : 'dust', rng); } }
  if (o.flee) {                                                            // lo agarraron de atrás: renguea, y si no puede escapar capaz que se da vuelta y pelea
    o.limp = tick + 25;
    if (!far && fast(ctx, f) > fast(ctx, o) && rng() < 0.08 + o.bold * 0.35) { face(o, tick, 60); o.backs--; o.foe = f; o.think = tick + 30; o.next = Math.max(o.next, tick + 6); }
    return;
  }
  if (!far && rng() < 0.12) floatText(q.x, q.y - 0.9, '¡Zas!');
  if (!o.foe || (o.spot == null && rng() < 0.5)) { o.foe = f; o.spot = null; o.think = tick + 20; }   // se da vuelta contra el que le pegó
}
function hurt(ctx, o, dmg, by, why = null) {
  const { w } = ctx; dmg *= times(luckOf(w, o.c ?? o.e), 0.55, 1.4);          // bendecido o maldito por quien juega
  if (o.zed && by) dmg *= 0.6;                                             // no siente dolor: hay que pegarle más
  if (by?.zed && (o.hp = hpOf(w, o)) <= dmg && falls(ctx, o)) return false;   // no lo mata: se levanta zombie
  const cause = why ? why : !by ? 'pelea' : by.kind === 'human' ? 'pelea' : FOODWEB[by.kind]?.name?.toLowerCase() ?? 'pelea'; o.by = by ?? o.by;
  if (o.c) { o.c.vh = Math.max(0, o.c.vh - dmg / o.max); if (o.c.vh <= 0.001) { o.c.vh = 0; fall(ctx, o, cause); return o.dead; } return false; }
  const h = w.get(o.e, 'Health'); if (!h) return true; h.hp -= dmg; h.cause = cause; if (h.hp <= 0) { fall(ctx, o); return o.dead; } return false;
}
function fall(ctx, f, cause) {
  if (f.dead) return; if (f.c && !f.c.gone) { die(f.c, cause ?? 'pelea'); if (!f.c.gone) return; }   // bendecido: capaz que se salva de milagro
  f.dead = true; f.ride = null; if (f.c) f.c.deep = undefined; f.spot = f.foe = null;
  if (f.by && f.by.side !== f.side) f.by.downs++;
}
// ---- cada uno con su coraje ---- Aguanta según su carácter, lo herido y cansado que está, y cómo les va a los suyos. El que tiene al lado a uno mucho más grande, más miedo.
function scared(ctx, f, foes) {
  const T = ctx.A.tally[f.side], lost = 1 - T.up / T.all, hurtBy = 1 - f.hp / f.max, p = at(ctx.w, f); let big = 0, by = 0;
  for (const t of ctx.crowd.within(p, 4, f.side)) { const d = gap(p, at(ctx.w, t)); if (d < 4) { by++; if (t.max > f.max * 1.5 && t.hit > f.max * 0.15) big = Math.max(big, 1 - d / 5); } }
  return hurtBy * 0.75 + lost * 0.4 + f.tired * 0.12 + big * 0.22 + (T.all === 1 ? -0.1 : 0) - (by ? 0 : 0.25) - ctx.idle * 1.5 > 0.38 + f.bold * 0.75 + f.backs * 0.12 + ctx.rng() * 0.12;
}
// Nadie lo corre y ya tomó distancia: puede que vuelva, según su coraje, lo entero que está, lo que descansó, si ve volver a los suyos y si al otro se lo ve
// golpeado. El miedo se va pasando con el rato, y el que ya volvió una vez aguanta más antes de escaparse de nuevo (backs, en scared).
function rally(ctx, f, p, foes) {
  if (!f.hide || ctx.tick - f.ran < 60) return false;
  const worn = ctx.worn[f.side] ??= foes.reduce((s, t) => s + 1 - t.hp / t.max, 0);
  const T = ctx.A.tally[f.side], rested = Math.min(0.5, (ctx.tick - f.hidAt) * 0.0006);
  return f.bold * 0.7 + f.hp / f.max * 0.35 + T.up / T.all * 0.4 + worn / (foes.length || 1) * 0.45 + rested + f.heart + ctx.idle - f.tired * 0.3 > 0.95 + ctx.rng() * 0.2;
}
const face = (f, tick, hold) => { f.flee = f.hide = false; f.backs++; f.stand = tick + hold; f.think = 0; f.spot = f.foe = null; };   // deja de escapar y da la cara un rato
// Escaparse: cada medio segundo mira para dónde le queda más lejos el que lo asusta, sin meterse al agua. Si ya nadie está cerca, para a tomar aire mirando para atrás.
function run(ctx, f, p) {
  const { w, grid, tick, A } = ctx; f.spot = f.foe = f.after = null; f.land = -1; f.shot = false;
  if (!f.c) { const j = w.get(f.e, 'Brain').job; j.act = null; j.shot = null; }
  if (!f.way || tick % 5 === f.luck % 5) {
    const bad = []; let near = Infinity, who = null;
    for (const o of ctx.crowd.within(p, 12, f.side)) if (!o.dead && !o.flee) { const q = at(w, o), d = gap(p, q); if (d < near) { near = d; who = q; } if (d < 10) bad.push([q.x, q.y]); }
    const safe = near > (f.hide ? AWAY - 2 : AWAY);
    if (!f.hide && !A.over && ((near < 5 && f.tired > 0.9) || (near < AWAY && ctx.idle > 0.4)) && ctx.rng() < 0.03 + f.bold * 0.06) { face(f, tick, 120); f.wx = f.wy = 0; return; }   // no le dan más las piernas, o no se lo saca de encima: se planta
    if (safe && !f.hide) f.hidAt = tick;
    f.hide = safe;
    if (safe) { f.way = [0, 0]; if (who) look(f, p, who); }
    else {
      const [hx, hy] = A.home[f.side], home = A.sea || inField(p.x, p.y, 0.95) ? 0.5 : 0, old = f.way ?? [hx, hy]; let best = null, bs = -Infinity;
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), ok = m => can(ctx, f, p.x + x * m, p.y + y * m); if (!ok(0.6)) continue;
        const go = ok(1.4) ? ok(3) ? 3 : 1.4 : 0.6; let far = Infinity; for (const [bx, by] of bad) far = Math.min(far, Math.hypot(p.x + x * go - bx, (p.y + y * go - by) * 1.15));
        const v = far - near - (go < 3 ? 1.2 : 0) + (x * hx + y * hy) * home + (x * old[0] + y * old[1]) * 0.5; if (v > bs) { bs = v; best = [x, y]; }
      }
      if ((!best || bs < -0.6) && near < 1.6 && !A.over) { face(f, tick, 80); f.wx = f.wy = 0; return; }   // acorralado: no le queda otra que pelear
      f.way = best ?? [0, 0];
    }
  }
  f.wx = f.way[0]; f.wy = f.way[1]; if (!f.hide) f.dash = true;
}
// Cómo se lo ve: en guardia, con el arma lista o con los dientes a la vista.
function pose(ctx, f, job, close) {
  const { tick } = ctx; if (f.how === 'stuck') { f.c.s = f.c.k === 'pfish' ? 'flop' : 'beached'; return; } if (free(f)) return;
  { const K = f.c && kinOf(f); if (K?.s) { const hit = Math.abs(tick - (f.c.hitAt ?? -99)) < 5; f.c.s = K.s[close || hit ? 1 : 0]; f.c.spo = !K.bug && (close || hit) ? bout(ctx.w, f.c, f.foe && !f.foe.dead ? f.foe.c ?? f.foe.e : null, 'me', { hit, next: f.next + 3, hitAt: f.c.hitAt }) : null; f.c.ox = 0; return; } }
  if (f.c) { const u = tick - (f.c.hitAt ?? -99), hit = u >= -4 && u < 5; f.c.spo = close || hit ? bout(ctx.w, f.c, f.foe && !f.foe.dead ? f.foe.c ?? f.foe.e : null, 'me', { hit, move: f.mvC, did: f.didC, next: f.next + 3, hitAt: f.c.hitAt }) : null; f.c.s = f.c.k === 'caiman' ? 'trek' : f.c.k === 'octopus' || f.c.k === 'axolotl' || f.c.k === 'seaotter' ? 'land' : 'walk'; f.c.ox = 0; return; }   // el envión lo pone el dibujo (render/gestures.js)
  if (f.shot) return;
  if (f.zed) { job.act = null; return; }
  job.act = !close || !f.arm ? null : f.arm === 'fists' ? 'guard' : f.X ? f.X.act : f.arm === 'thrust' ? 'thrust' : FOLK[f.unit]?.axe ? 'chop' : 'slash';
}
function rest(ctx, f) {                                                     // terminó: los que ganaron festejan
  f.grip = null; if (free(f)) f.mode = 'idle';
  f.wx = f.wy = 0; f.land = -1; f.spot = f.foe = f.after = null; if (f.shot) { f.shot = false; }
  f.song = null; if (f.c) { f.c.spo = null; f.c.ox = 0; f.c.deep = undefined; f.under = false; if (f.ride) { f.ride = null; f.c.z = 0; } const K = kinOf(f); if (K?.s && !free(f)) f.c.s = K.s[0]; if (f.side === ctx.A.over.won) K?.win?.(ctx, f); return; }
  const b = ctx.w.get(f.e, 'Brain'); if (!b?.job) return; b.job.shot = b.job.beam = null; const won = f.side === ctx.A.over.won && ctx.tick - ctx.A.over.at < 200; b.job.act = won && f.kind === 'gorilla' ? 'beat' : won && f.kind === 'human' && f.luck % 3 ? 'shake' : null;   // el gorila que gana se golpea el pecho
}
// ---- moverse ---- En campo abierto se va derecho. Nadie se encima: los que ya están pegando no se corren y los demás los rodean.
const inside = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v)));
let pack = null;                                                           // las listas de settle: se guardan de un paso al otro para no crearlas cada vez
function packFor(n, cells) {
  if (!pack || pack.X.length < n) { const m = Math.max(256, n * 2); pack = { X: new Float64Array(m), Y: new Float64Array(m), A: new Float64Array(m), B: new Float64Array(m), spot: new Int32Array(m), SX: new Float64Array(m), SY: new Float64Array(m), who: [], from: pack?.from ?? new Int32Array(0) }; }
  if (pack.from.length !== cells + 1) pack.from = new Int32Array(cells + 1);
  return pack;
}
function* settle(ctx, live, many) {
  const { w, grid, tick, A } = ctx, W = grid.w, H = grid.h, N = packFor(live.length, W * H), { X, Y, A: AX, B: BY, who, from, spot } = N; let n = 0;
  // Todos en fila, casilla por casilla: los de un renglón de casillas quedan uno al lado del otro y se los recorre de un tirón. Apretados, cada uno mira a unos 200.
  from.fill(0);
  for (const f of live) { if (f.ride) { f.vx = f.vy = f.kx = f.ky = 0; continue; } const p = at(w, f); f.px = p.x; f.py = p.y; const k = inside(p.y, H) * W + inside(p.x, W); spot[n++] = k; from[k + 1]++; }
  for (let k = 0; k < W * H; k++) from[k + 1] += from[k];
  n = 0; for (const f of live) if (!f.ride) { const i = from[spot[n++]]++; who[i] = f; X[i] = f.px; Y[i] = f.py; AX[i] = f.a; BY[i] = f.b; }
  for (let k = W * H; k > 0; k--) from[k] = from[k - 1]; from[0] = 0; who.length = n;
  // Cuánto lo empujan los que tiene encima.
  const push = (f, loose, planted) => {
    let sx = 0, sy = 0; const r = Math.ceil(f.a + 0.85), cx = inside(f.px, W), cy = inside(f.py, H), x0 = Math.max(0, cx - r), x1 = Math.min(W - 1, cx + r), px = f.px, py = f.py, fa = f.a, fb = f.b;
    for (let y = Math.max(0, cy - r), y1 = Math.min(H - 1, cy + r); y <= y1; y++) for (let i = from[y * W + x0], end = from[y * W + x1 + 1]; i < end; i++) {
      const dx = px - X[i], dy = py - Y[i], rx = fa + AX[i], ry = fb + BY[i] + 0.05; if (dx >= rx || -dx >= rx || dy >= ry || -dy >= ry) continue;   // lejos: ni se pregunta quién es
      const o = who[i]; if (o === f || ((loose || free(o)) && apart(f, o))) continue;
      const d = Math.hypot(dx / rx, dy / ry); if (d >= 1) continue;
      const give = o.max / (o.max + f.max) * (planted ? 0.35 : 1), up = dy || (f.luck > o.luck ? 0.01 : -0.01), l = Math.hypot(dx, up * 2) || 1;   // se abre más hacia arriba o abajo, que es donde hay lugar
      sx += dx / l * (1 - d) * give; sy += up * 2 / l * (1 - d) * give;
    }
    return [sx, sy];
  };
  // De a muchos, la cuenta de los empujones se hace antes y en pedazos: sale de dónde estaba parado cada uno, y hasta LAST nadie se mueve. Con los que nadan o vuelan no se
  // puede: a quién rozan depende de cómo se van moviendo los demás.
  const early = many && !live.some(free); let at0 = -1;
  if (early) {
    if (N.SX.length < live.length) { N.SX = new Float64Array(live.length * 2); N.SY = new Float64Array(live.length * 2); }
    for (let i = 0; i < live.length; i++) {
      const f = live[i]; if (i % 200 === 199) yield; if (f.ride || airborne(w, f)) continue; const hold = f.order?.k === 'hold' && !f.flee;
      [N.SX[i], N.SY[i]] = push(f, false, tick - (f.busy ?? -9) < 3 && (hold || !(Math.hypot(f.wx, f.wy) > 0.04)));
    }
  }
  const { SX, SY } = N; if (many) yield LAST;
  for (const f of live) {
    at0++; if (f.ride) continue;
    const p = at(w, f), m = f.c ? null : w.get(f.e, 'Mover');
    if (m) { m.lx = p.x; m.ly = p.y; }
    if (airborne(w, f)) { f.vx = f.vy = f.kx = f.ky = 0; continue; }
    if (f.order?.k === 'hold' && !f.flee) { f.wx = f.wy = 0; f.dash = false; }
    const loose = free(f), wl = Math.hypot(f.wx, f.wy), go = wl > 0.04; let sx = 0, sy = 0; const planted = tick - (f.busy ?? -9) < 3 && !go;
    if (early) { sx = SX[at0]; sy = SY[at0]; } else { [sx, sy] = push(f, loose, planted); }
    if (loose) { freeMove(ctx, f, p, sx, sy); continue; }
    const dash = f.dash; f.dash = false; if (dash) f.tired = Math.min(1, f.tired + (PUFF[f.kind] ?? 0.0012));
    const slow = (1 - f.tired * 0.35) * (tick < f.limp ? 0.6 : 1), hurry = f.walk || (A.over && !f.flee) ? 0.45 : wl < 0.5 && !f.flee ? 0.6 : 1, v = f.run * slow * hurry * weak(f) * (f.zed ? 0.5 + 0.6 * Math.abs(Math.sin(tick * 0.12 + f.luck)) : 1); f.walk = false;
    const tx = go ? f.wx / wl * Math.min(v, wl) : 0, ty = go ? f.wy / wl * Math.min(v, wl) : 0;
    f.vx += (tx - f.vx) * 0.45; f.vy += (ty - f.vy) * 0.45;
    let nx = f.vx + f.kx + sx * 0.12, ny = f.vy + f.ky + sy * 0.12; f.kx *= 0.62; f.ky *= 0.62;
    const ok = (x, y) => can(ctx, f, x, y), stuck = !ok(p.x, p.y);
    if (!stuck && !ok(p.x + nx, p.y + ny)) { if (ok(p.x + nx, p.y)) ny = 0; else if (ok(p.x, p.y + ny)) nx = 0; else nx = ny = 0; }
    p.x = Math.max(1, Math.min(grid.w - 1, p.x + nx)); p.y = Math.max(1, Math.min(grid.h - 1, p.y + ny));
    if (go && wl > 0.12 && Math.abs(f.wx) > 0.05 && !f.keep) p.face = f.wx > 0 ? 1 : -1;
    if (m) { const far = go && Math.hypot(f.vx, f.vy) > 0.012; m.run = far && hurry === 1; m.vx = f.vx; m.vy = f.vy; if (far) m.path = [[Math.floor(p.x + f.wx / wl * 2.5), Math.floor(p.y + f.wy / wl * 2.5)]]; else if (m.path.length) m.path = []; }   // el camino es solo para el dibujo: hacia dónde va
    if (!go && f.tired > 0) f.tired = Math.max(0, f.tired - (planted ? 0.0004 : f.hide ? 0.002 : 0.0012)); else if (f.seek && f.tired > 0) f.tired = Math.max(0, f.tired - 0.0006);
  }
}
// Le caen encima a uno con espolones (el gallo): si no está escapando y se anima, salta y patea al que llega. Es el único momento en que alcanza a un ave de presa.
function meet(ctx, f, o) {
  const s = f.dead || f.flee || f.arm ? 1 : spurOf(ctx.w, f.c ?? f.e); if (s <= 1 || ctx.rng() > 0.2 + f.bold * 0.6) return;
  strike(ctx, f, o, f.hit * (0.65 + 0.7 * ctx.rng()) * hide(f, o) + keen(ctx.rng, f.skill, f.max, o.max, 1, s), 0.05);
}
export const KIT = { meet, fit, at, free, gap, can, look, pose, choose, strike, hide, hurt };                            // lo que usa arena-free.js
// ---- el tanteador ----
function score(ctx) {
  const { A, tick } = ctx;
  for (const T of A.tally) T.up = T.fled = T.live = T.hp = 0;
  for (const f of A.list) if (!f.dead) { const T = A.tally[f.side]; T.live++; T.hp += Math.max(0, f.hp ?? f.max) / f.max; if (f.flee) T.fled++; else T.up++; }
  for (const T of A.tally) T.hp /= T.all || 1;
  if (A.over) {                                                            // un poder volvió a dejar rivales en pie: la pelea sigue
    const now = A.tally.filter(T => T.live).length; if (now <= A.over.sides) return;
    A.over = null; A.stop = false; A.hitAt = tick; for (const f of A.list) if (!f.dead) { f.think = 0; f.next = Math.max(f.next, tick + 5); }
  }
  const left = A.tally.flatMap((T, s) => T.live ? [s] : []); if (left.length > 1 && !A.stop && tick - A.hitAt < REST * (A.own ? 3 : 1)) return;   // A.stop: la cortó quien juega
  const best = A.list.reduce((m, f) => (f.downs > (m?.downs ?? 0) ? f : m), null);
  A.over = { at: tick, sides: left.length, won: left.length === 1 ? left[0] : -1, cut: left.length > 1 && !!A.stop, took: tick - A.from, best };
}
export const fighterOf = (grid, e, c) => grid.arena?.list.find(f => (c ? f.c === c : (f.e === e || f.dead && f.body === e) && !(f.c && !f.dead))) ?? null;
