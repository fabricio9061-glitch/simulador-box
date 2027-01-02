// El genio: el enojo y el miedo de cada animal, y qué hace con ellos.
//
// Acá no hay reglas del tipo «la jabalina ataca al que se acerca». Cada uno siente dos cosas, y las dos salen de lo que él
// mismo percibe (lo que ve, lo que oye), de su carácter y de lo que recuerda:
//   · Enojo (ire.v, 0 a 1): sube cuando alguien se le arrima a su cría —más si es recién nacida, si el otro viene derecho o
//     si quedó entre los dos—, cuando le pisan su lugar, cuando le duele, cuando ve al que ya lo lastimó o cuando otro
//     macho ronda a la misma hembra. Se le pasa de a poco si lo dejan en paz, y pegando se descarga.
//   · Miedo (ire.fear): lo fuerte que ve al otro comparado con él y con los suyos, las armas, lo que aprendió de esa clase
//     de animal, lo herido que está. El valiente lo siente menos; el que cuida a su cría, también.
// De ahí salen sus ganas, que compiten con las demás (ai/utility.js): plantarse y avisar (Threaten), embestir (Charge) o
// irse despacio con la cría (LeadAway). Por eso dos jabalinas con cría hacen cosas distintas: una carga, otra bufa y
// otra se lleva a los suyos. Y cada uno aprende: al que lo lastimó le guarda rencor; al que ve todos los días sin que
// pase nada, se acostumbra (por eso la vaca del corral deja que se le acerquen y la salvaje no).
//
// Vale para todas las madres que cuidan a sus crías, no solo para el jabalí: osas, vacas, lobas, zorras, ciervas, cabras,
// ovejas, cerdas, gallinas con pollitos, patas con patitos, jaguares, cocodrilas, y las aves en su nido.
// La madre no pelea por pelear: quiere que el otro se vaya. Primero avisa y le da tiempo; embiste si el otro no hace caso y
// sigue encima de la cría, casi siempre amagando; y si ve que se va, afloja y vuelve con los suyos. Solo se salta el aviso
// cuando van por su cría o ya la lastimaron. El jabalí al que se le meten en su lugar es igual: bravo, pero lo que quiere es
// que lo dejen en paz; al que anda en lo suyo y no se le viene encima lo aguanta más cerca. Y la que sabe que no puede con el otro no se tira a pegarle.
// No están los que en la vida real no cuidan a la cría o la esconden y se van: conejos, ratones, serpientes, tortugas,
// ranas, cangrejos y peces.
import { careK } from './lived.js?v=934';
import { dozes } from './sleep.js';
import { feat, forceOf, keen, skillOf } from '../world/mettle.js?v=934';
import { halfOf } from '../world/bodies-apart.js';
import { FEET } from '../world/solid.js';
import { fighter, pickMove, spareFor, tuskers, shoulder, bout } from './fight-moves.js?v=934';
import { phaseOf, YEAR } from '../core/calendar.js?v=934';
import { SPECIES } from '../data/species.js';
import { FOODWEB } from '../data/foodweb.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { kindred } from '../data/cerdoli.js';
import { mindOf, aName, perceives, remember } from './mind.js';
import { mindOfC, dozing, notices } from '../world/critter-mind.js';
import { DEFENSE, BODY, bodyOf, spurOf, hurtF } from './fight.js';
import { fearOf, learnFear, learnHurt } from './learning.js';
import { driftE, driftC } from './inner.js';
import { armedOf, strikeBack } from '../world/armed.js';
import { noteDanger } from '../world/danger.js';
import { inHeat, rutting, eggsOf } from '../systems/reproduction.js';
import { remember1v1, view } from './rank.js';
import { findPath } from './pathfinding.js';
import { defenseOf } from '../world/military.js';
import { guardHit } from '../world/shield.js';
import { engage, jolt } from '../world/melee.js?v=934';
import { count, hurtFace } from './ethology.js';
import { harmed, grudge as sore, liking, hasFoe } from './kith.js';
import { dragonStruck, dragonYield } from '../world/dragon.js?v=934';
import { madOf, calmOf, anyMad, hooks } from '../world/mad.js';

// Cómo viene de fábrica cada especie (después, cada uno con su carácter). care: cuánto le importa la cría; dad: lo que
// siente el padre; irrit: cuánto le molesta que se le metan en su lugar, con cría o sin ella; bluff: cuánto más que otras
// amaga sin tocar (la osa, casi siempre).
export const TEMPER = {
  dog: { care: 0.7, irrit: 0.03 }, cat: { care: 0.7, irrit: 0.03 }, meerkat: { care: 0.5, dad: 0.4, irrit: 0.02 }, ratel: { care: 1, irrit: 0.6, bluff: 0.35 }, otter: { care: 1.1, irrit: 0.12 }, aardvark: { care: 0.5, irrit: 0.05 },
  boar: { care: 0.95, irrit: 0.7, duel: true }, cerdoli: { care: 0.9, irrit: 0.45, duel: true }, pig: { care: 0.8, irrit: 0.2, duel: true },
  bear: { care: 1, irrit: 0.35, bluff: 0.3 }, lion: { care: 0.95, dad: 0.5, irrit: 0.2, bluff: 0.2 }, cow: { care: 0.8, irrit: 0.12 }, wolf: { care: 0.7, dad: 0.6, irrit: 0.1 }, fox: { care: 0.55, dad: 0.4, irrit: 0.05 },
  socavon: { care: 0.1, irrit: 0.05, bluff: 0.3 }, encono: { care: 0.1, irrit: 0.05, bluff: 0.3 }, raigon: { care: 0.1, irrit: 0.05, bluff: 0.3 }, amasijo: { care: 0.1, irrit: 0.05, bluff: 0.3 }, engendro: { care: 0.1, irrit: 0.05, bluff: 0.3 }, lobizon: { care: 0.2, irrit: 0.05, bluff: 0.5 }, aracne: { care: 0.2, irrit: 0.05, bluff: 0.7 }, sobek: { care: 0.2, irrit: 0.05, bluff: 0.6 }, atomo: { care: 0.2, irrit: 0.05, bluff: 0.6 }, coloso: { care: 1, dad: 1, irrit: 0.04, bluff: 0.6 },                    // tan grande que casi nada le molesta; si lo lastiman es otra cosa (ai/coloso.js)
  bigfoot: { care: 1, irrit: 0.22, bluff: 0.75 },                       // amaga, y casi nunca toca: prefiere irse (ai/bigfoot.js)
  gorilla: { care: 1, dad: 1, irrit: 0.16, bluff: 0.5 },                 // amaga y frena a un metro: casi nunca toca a nadie
  unicorn: { care: 1.2, dad: 0.4, irrit: 0.03, bluff: 0.2 },             // manso con los otros animales; a la cría no la deja nunca (ai/unicorn.js)
  elephant: { care: 1, irrit: 0.18, bluff: 0.35 }, deer: { care: 0.45, irrit: 0.04 }, moose: { care: 1.15, irrit: 0.3, bluff: 0.25, brief: 50 }, goat: { care: 0.55, irrit: 0.1 }, sheep: { care: 0.4, irrit: 0.03 }, chicken: { care: 0.85, dad: 0.45, irrit: 0.1 },
  jaguar: { care: 1, irrit: 0.2 }, polar: { care: 1, irrit: 0.1 }, caiman: { care: 0.95, irrit: 0.2 }, anteater: { care: 0.7, irrit: 0.1 }, duck: { care: 0.75, irrit: 0.03 },
  monkey: { care: 0.6, irrit: 0.05 }, owl: { care: 0.75, dad: 0.5, irrit: 0.05 }, eagle: { care: 0.8, dad: 0.6, irrit: 0.05 }, vulture: { care: 0.4, dad: 0.3, irrit: 0 }, heron: { care: 0.5, dad: 0.4, irrit: 0.05 }, parrot: { care: 0.6, dad: 0.5, irrit: 0.05 }, fairy: { irrit: 0.1 }, toucan: { care: 0.45, dad: 0.4, irrit: 0.05 },
};
// Lo que pesa cada uno en una pelea (la misma vara que ai/spoils.js).
const HEFT = { camazotz: 260, socavon: 620, encono: 700, raigon: 640, amasijo: 480, engendro: 310, lobizon: 140, aracne: 130, sobek: 620, atomo: 640, bigfoot: 130, coloso: 700, dragon: 420, lion: 88, gorilla: 95, dog: 15, cat: 2.5, ratel: 26, otter: 9, aardvark: 34, meerkat: 0.8, elephant: 450, polar: 125, seal: 30, leopard: 110, seaotter: 12, kraken: 900, axolotl: 0.1, octopus: 2, penguin: 4, cow: 110, bear: 100, jaguar: 75, caiman: 75, boar: 40, wolf: 38, human: 36, deer: 36, moose: 115, unicorn: 105, cerdoli: 34, anteater: 30, pig: 28, goat: 18, sheep: 17, eagle: 11, fox: 10, vulture: 8, monkey: 7, snake: 6, viper: 4, cobra: 9, boa: 14, owl: 4, heron: 4, parrot: 2, fairy: 0.8, toucan: 1.5, sloth: 6, duck: 1.6, chicken: 1.5 };
const VOICE = { camazotz: '¡SKRIII!', socavon: '¡BRRRUM!', encono: '¡MUUAAARGH!', raigon: '¡KROOOAK!', amasijo: '¡UUUOOOOMM!', engendro: '¡GRAAAH!', lobizon: '¡GRRRAAU!', aracne: '¡KRRRSSS!', sobek: '¡GRRROOOM!', atomo: '¡SKRAAARK!', bigfoot: '¡GRUAAA!', coloso: '¡GRUOOOGH!', dragon: '¡GROAAAR!', lion: '¡Rroaar!', gorilla: '¡Uogh! ¡Uogh!', dog: '¡Grrr!', cat: '¡Jssss!', ratel: '¡Jrrrrak!', otter: '¡Fsss!', aardvark: '¡Mmmrrr!', meerkat: '¡Jjj! ¡Jjj!', boar: '¡Grrr-oinc!', cerdoli: '¡Grrr-oinc!', pig: '¡Grrr-oinc!', bear: '¡GRAAA!', cow: '¡Muuu!', elephant: '¡Pruuuh!', wolf: '¡Grrr!', fox: '¡Grrr!', deer: '¡Fff!', moose: '¡Bruuf!', unicorn: '¡Hrronk!', goat: '¡Beee!', sheep: '¡Beee!', chicken: '¡Cooo-co-co!',
  polar: '¡GRAAA!', jaguar: '¡Rrraaar!', caiman: '¡Jjjsss!', anteater: '¡Fff!', duck: '¡Cuac! ¡Cuac!', monkey: '¡Uh-uh-ah!', owl: '¡Craaa!', eagle: '¡Kiii!', vulture: '¡Craaa!', heron: '¡Craaa!', parrot: '¡Raaac!', fairy: '¡Fiú!', toucan: '¡Croc!' };
const SWINE = { pig: 0, cerdoli: 0.5, boar: 1 };
const BIRDS = new Set(['parrot', 'fairy', 'toucan', 'owl', 'eagle', 'vulture', 'heron']);
const SENSE_EVERY = 10, FORGET = 7 * TICKS_PER_DAY;

// ---- cada uno, sea animal grande (número de entidad) o criatura (objeto) ----
const isE = x => typeof x === 'number';
export const idOf = (w, x) => isE(x) ? w.get(x, 'Species')?.id : x.k;
export const at = (w, x) => isE(x) ? w.get(x, 'Position') : x;
const holder = (w, x) => isE(x) ? w.get(x, 'Brain') : x;
const mindX = (w, x) => isE(x) ? mindOf(w, x) : mindOfC(x);
const sexX = (w, x) => isE(x) ? w.get(x, 'Sex')?.sex : x.sex;
export const youngX = (w, x) => isE(x) ? lifeStage(w, x) === 'young' : !!x.young;
const sizeX = (w, x) => isE(x) ? w.get(x, 'Genes')?.size ?? 1 : x.sz ?? 1;
const hpX = (w, x) => { if (!isE(x)) return x.vh ?? 1; const h = w.get(x, 'Health'); return h ? Math.max(0, h.hp / h.max) : 0; };
export const aliveX = (w, x) => x != null && (isE(x) ? w.has(x, 'Health') && w.has(x, 'Position') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone && !x.away);
export const keyOf = x => isE(x) ? x : x.e;
export const byKey = (w, k) => w.has(k, 'Critter') ? w.get(k, 'Critter') : k;
const isP = (w, x) => isE(x) && w.has(x, 'Person');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// La sangre de jabalí que lleva (el cerdolí, según sus padres).
export const wildBlood = (w, e) => { const id = w.get(e, 'Species')?.id; return id in SWINE ? w.get(e, 'Genes')?.blood ?? SWINE[id] : 0; };
// El genio de este en particular: en cerdos, cerdolíes y jabalíes, según la sangre que tenga.
function temperOf(w, x) {
  const id = idOf(w, x), T = TEMPER[id];
  if (!T || !(id in SWINE) || !isE(x)) return T;
  const b = wildBlood(w, x);
  return { ...T, care: 0.8 + 0.15 * b, irrit: 0.2 + 0.5 * b };
}

// ---- lo que hay alrededor (se junta una vez para todos) ----
let V = { at: -1, w: null, list: [], kids: new Map() };
function survey(w, grid, tick) {
  if (V.at === tick && V.w === w) return V;
  const list = [], kids = new Map(), add = (p, x) => { if (p == null) return; const l = kids.get(p); if (l) l.push(x); else kids.set(p, [x]); };
  for (const e of w.query('Species', 'Position', 'Health')) {
    if (w.has(e, 'Carcass')) continue;
    const id = w.get(e, 'Species').id, b = w.get(e, 'Brain'), young = lifeStage(w, e) === 'young';
    if (young && !w.has(e, 'Person')) { const f = w.get(e, 'Family'); add(f?.mother, e); if (TEMPER[id]?.dad) add(f?.father, e); }
    if (id === 'chicken' && b?.nest && w.get(e, 'Sex')?.sex === 'F') add(e, { egg: true, x: b.nest.x + 0.5, y: b.nest.y + 0.5 });   // la clueca cuida sus huevos como a los pollitos
    if (HEFT[id] == null || b?.inside || b?.inDen || b?.burrow != null || (young && !w.has(e, 'Person'))) continue;
    list.push({ x: e, k: e, id, p: w.get(e, 'Position'), person: w.has(e, 'Person'), child: young });
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || !TEMPER[c.k]) continue;
    if (c.young) { if (c.mom?.e != null) add(c.mom.e, c); else if (c.nest && c.home != null) add(`${c.k}${c.home}`, c); continue; }
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null) add(c.e, { egg: true, x: c.nx, y: c.ny });
    if (c.eggs?.home != null) add(`${c.k}${c.home}`, { egg: true, x: c.x, y: c.y, sit: c });
    if (c.k === 'caiman' && c.nest && !c.nest.done && c.nest.x != null) add(c.e, { egg: true, x: c.nest.x, y: c.nest.y });
    list.push({ x: c, k: c.e, id: c.k, p: c, person: false });
  }
  // A la cría de elefante la cuidan todas las hembras grandes de la familia, no solo la madre.
  const cows = list.filter(o => o.id === 'elephant' && w.get(o.x, 'Sex')?.sex === 'F');
  if (cows.length) for (const e of w.query('Species', 'Position', 'Health', 'Family')) {
    if (w.get(e, 'Species').id !== 'elephant' || lifeStage(w, e) !== 'young') continue;
    const p = w.get(e, 'Position'), m = w.get(e, 'Family').mother;
    for (const o of cows) if (o.k !== m && dist(o.p, p) < 9) add(o.k, e);
  }
  // Y el gorila de lomo plateado, a todas las crías de su familia.
  const apes = list.filter(o => o.id === 'gorilla' && w.get(o.x, 'Sex')?.sex === 'M' && w.get(o.x, 'Brain')?.eth?.pride != null);
  if (apes.length) for (const e of w.query('Species', 'Position', 'Health', 'Family')) {
    if (w.get(e, 'Species').id !== 'gorilla' || lifeStage(w, e) !== 'young') continue;
    const p = w.get(e, 'Position'), id = w.get(e, 'Brain')?.eth?.pride, f = w.get(e, 'Family').father;
    for (const o of apes) if (o.k !== f && id != null && w.get(o.x, 'Brain').eth.pride === id && dist(o.p, p) < 9) add(o.k, e);
  }
  return V = { at: tick, w, list, kids };
}
function kidsOf(w, x) {
  const own = V.kids.get(keyOf(x));
  if (isE(x) || x.home == null || !BIRDS.has(x.k)) return own;
  return V.kids.get(`${x.k}${x.home}`);
}

// ---- lo que recuerda de cada cual ----
// H.folk[quién] = [costumbre 0..1, rencor 0..1, cuándo]
function folk(H, key, tick) {
  const f = H.folk?.[key]; if (!f) return [0, 0];
  const k = Math.exp(-Math.max(0, tick - f[2]) / FORGET); return [f[0] * k, f[1] * k];
}
function note(H, key, used, grudge, tick) {
  const [u, g] = folk(H, key, tick), F = (H.folk ??= {});
  F[key] = [Math.round(clamp(u + used, 0, 1) * 1000) / 1000, Math.round(clamp(g + grudge, 0, 1) * 100) / 100, tick];
  const ks = Object.keys(F); if (ks.length > 14) { let worst = null, s = Infinity; for (const k of ks) { const [a, b] = folk(H, k, tick); if (+k !== key && a + 2 * b < s) { s = a + 2 * b; worst = k; } } delete F[worst]; }
}
export const grudgeOf = (H, key, tick) => folk(H, key, tick)[1];

// ---- qué tan fuerte lo ve ----
function might(w, x) {
  const s = (HEFT[idOf(w, x)] ?? 5) * sizeX(w, x) * (0.5 + 0.5 * forceOf(w, x)) * (0.4 + 0.6 * hpX(w, x)) * (youngX(w, x) ? 0.45 : 1);
  return isP(w, x) ? s * (1 + 0.55 * armedOf(w, x)) : s;
}
function side(w, x, id) {                                                // con los suyos que andan al lado
  let s = might(w, x), n = 0; const p = at(w, x);
  if (id !== 'human' && !DEFENSE[id]?.ally || madOf(holder(w, x), V.at)) return s;                         // (al que está fuera de sí no lo ayuda nadie)
  for (const o of V.list) if (o.k !== keyOf(x) && n < 3 && !madOf(holder(w, o.x), V.at) && (id === 'human' ? o.person && !o.child : kindred(o.id, id)) && dist(o.p, p) < 4 && aliveX(w, o.x)) { n++; s += 0.4 * might(w, o.x); }
  return s;
}
export function fearFor(w, x, foe, tick, care) {
  const m = mindX(w, x), H = holder(w, x), r = side(w, foe, idOf(w, foe)) / Math.max(0.1, side(w, x, idOf(w, x))), hp = hpX(w, x);
  const preys = !isP(w, foe) && eats(idOf(w, foe), idOf(w, x)) && r > 0.9 ? 0.3 : 0;                       // uno grande que se come a los de su especie impone más
  const f = clamp(0.3 + preys + 0.28 * Math.log2(r), 0, 1.6) * (1.25 - 0.7 * m.bold) + 0.35 * fearOf(H, idOf(w, foe), tick) + (hp < 0.6 ? (0.6 - hp) * 1.5 : 0);
  return f * (1 - 0.6 * care) + Math.max(0, Math.log2(r) - 4.4) * 0.6;                         // contra uno enorme no hay cría que alcance: sabe que no puede
}

// ---- qué hace el otro, por lo que se ve de afuera ----
function closing(w, me, o) {                                             // -1: se va; 0: no viene; 0,5: viene caminando; 1: viene a la carrera
  let vx, vy, run;
  if (isE(o.x)) { const m = w.get(o.x, 'Mover'); if (!m?.path?.length) return 0; vx = m.vx ?? 0; vy = m.vy ?? 0; run = m.run; }
  else { if (o.x.s === 'dive' || o.x.s === 'swoop' || o.x.s === 'pounce' || o.x.s === 'lunge') return 1; if (o.x.s !== 'walk' && o.x.s !== 'stalk') return 0; vx = o.x.hx ?? 0; vy = o.x.hy ?? 0; }
  const p = at(w, me), dx = p.x - o.p.x, dy = p.y - o.p.y, v = Math.hypot(vx, vy); if (v < 0.001) return 0;
  const c = (vx * dx + vy * dy) / (v * (Math.hypot(dx, dy) || 1));
  return c > 0.5 ? (run ? 1 : 0.5) : c < -0.3 ? -1 : 0;
}
let dark = false;
function noticesX(w, x, o, d) {
  if (isE(x)) {
    if (isE(o.x)) return perceives(w, x, o.x, d, o.p);
    if (w.get(x, 'Brain').asleep) return d < 2 ? 2 : 0;
    const sp = SPECIES[idOf(w, x)]; return d < (sp.sight ?? 7) * (dark && !sp.nocturnal ? 0.7 : 1) * (o.x.s === 'stalk' || o.x.s === 'float' ? 0.5 : 0.9) ? 1 : 0;
  }
  return notices(w, x, isE(o.x) ? { e: o.x, x: o.p.x, y: o.p.y } : { x: o.p.x, y: o.p.y, noise: 2 }, d, dark);
}
const inWater = (grid, p) => { const x = Math.floor(p.x), y = Math.floor(p.y); return grid.inside(x, y) && !!grid.lakeWet?.[y * grid.w + x]; };
const eats = (hunter, prey) => !!FOODWEB[hunter]?.eats.includes(prey);
// ¿Está cazando a una de sus crías ahora mismo?
function huntsKid(w, o, kids) {
  if (!kids) return null;
  const mad = madOf(holder(w, o.x), V.at)?.foe; if (mad != null) return kids.find(k => !k.egg && keyOf(k) === mad) ?? null;   // fuera de sí, y se le tira a uno de los suyos
  const j = isE(o.x) ? w.get(o.x, 'Brain')?.job : null, t = j?.type === 'Hunt' ? j.target : !isE(o.x) ? o.x.prey?.c ?? o.x.prey?.e ?? o.x.prey?.q : null;
  return t == null ? null : kids.find(k => k === t) ?? null;
}

// ---- sentir ----
// Mira a su alrededor y actualiza su enojo y su miedo. Es lo único que decide de quién se cuida y cuánto.
function feel(w, grid, x, tick) {
  const H = holder(w, x); if (calmOf(H, tick) || madOf(H, tick)) { H.ire = null; return; }   // en paz no se enoja con nadie; fuera de sí ya se le tira a todo (world/frenzy.js)
  const T = temperOf(w, x), id = idOf(w, x), kids = kidsOf(w, x), p = at(w, x), adultM = sexX(w, x) === 'M';
  const rival = T.duel && adultM && isE(x) && lifeStage(w, x) === 'adult' && !w.has(x, 'Livestock');
  const loose = anyMad(tick);                                             // hay alguno fuera de sí: puede venírsele encima a cualquiera
  if (!kids && T.irrit < 0.15 && !H.ire && !H.folk && !loose && !hasFoe(H, tick)) return;
  const m = mindX(w, x), care = (adultM ? T.dad ?? 0 : T.care) * careK(H, tick), tame = isE(x) && w.has(x, 'Livestock'), asleep = isE(x) ? H.asleep : dozing(x);
  const sap = rival ? (phaseOf(tick) >= 2 ? 1.25 : 1.05) : 1;           // los machos, con más sangre en el ojo en su época
  let best = null, top = 0, why = null, kid = null, love = 0, gone = false; const me = keyOf(x);
  for (const o of V.list) {
    const dx = o.p.x - p.x, dy = o.p.y - p.y; if (dx > 13 || dx < -13 || dy > 13 || dy < -13) continue;   // primero lo barato: casi todos están lejos
    if (o.k === me || (o.person && H.pet?.who[o.k]?.v > 0.05)) continue;   // (al que lo trata bien, el perro o el gato no le gruñe)
    const same = !o.person && kindred(o.id, id), d = Math.hypot(dx, dy);
    const oH = holder(w, o.x), wild = loose && !!madOf(oH, tick);          // de los suyos se cuida solo si es un rival, o si está fuera de sí
    if (same && !wild && !(rival && d < 9 && isE(o.x) && sexX(w, o.x) === 'M' && lifeStage(w, o.x) === 'adult' && !w.has(o.x, 'Livestock'))) continue;
    if (d > 9 && !kids || !aliveX(w, o.x)) continue;                    // (la lista es de hace un momento: puede haber muerto)
    const how = noticesX(w, x, o, d); if (!how) continue;
    let v = 0, y = null, k0 = null, lv = 0, off = false;
    if (same && !wild) { v = rivalry(w, x, o.x, d, m, tick) * (0.5 + 0.7 * T.irrit) * sap; y = 'rival'; }
    else {
      const danger = wild ? 1 : o.person ? (o.child ? 0.5 : 0.8) : eats(o.id, id) ? 1 : tame ? 0 : FOODWEB[o.id]?.level >= 3 && HEFT[o.id] > HEFT[id] * 0.15 ? 0.6 : HEFT[o.id] > HEFT[id] * 1.1 ? 0.28 : 0;   // un cazador cualquiera cerca de los míos, mala espina
      const gr = o.person ? 0 : sore(H, o.k, tick);                      // ese mismo ya lo lastimó (ai/kith.js)
      if (!danger && gr < 0.1) continue;
      const way = closing(w, x, o), come = Math.max(0, way), out = isE(o.x) ? !!w.get(o.x, 'Brain')?.asleep : dozing(o.x), high = !isE(o.x) && (o.x.z ?? 0) > 1.6 && o.x.s !== 'dive' && o.x.s !== 'swoop';
      const [used, grudge] = o.person ? folk(H, o.k, tick) : [0, Math.max(gr, folk(H, o.k, tick)[1])];
      if (kids && care) {                                                // ¿qué tan cerca está de los míos?
        const prey = huntsKid(w, o, kids), R = 2.5 + 3.2 * care;
        for (const k of kids) {
          const q = isE(k) ? w.get(k, 'Position') : k; if (!q || dist(q, p) > 14 || (!isE(k) && k.gone)) continue;
          const dk = dist(q, o.p), near = prey === k ? 1 : clamp(1 - dk / R, 0, 1) ** 1.5; if (!near) continue;   // de lejos apenas la inquieta; pegado a la cría, mucho
          const s = care * danger * 1.9 * near * (1 + 0.45 * come) * freshness(w, k, tick) * (0.65 + 0.7 * m.bold) * (dk < d ? 1.15 : 1) * (prey === k ? 1.6 : 1);
          if (s > v) { v = s; k0 = k; lv = care * Math.min(1, near + 0.4); y = prey === k ? 'caza' : k.egg ? 'huevos' : 'cría'; }
        }
      }
      if (T.irrit) {                                                     // ¿se me metió en mi lugar?
        const s = T.irrit * 1.75 * clamp(1 - d / (1 + 6 * T.irrit), 0, 1) * (0.4 + 1.2 * m.bold) * (o.person ? 1 : eats(o.id, id) ? 0.8 : 0.3) * (1 + 0.45 * come) * sap * (o.person && !come ? 0.8 : 1);   // la persona que está en lo suyo y no se le viene encima le molesta menos
        if (s > v) { v = s; y = 'lugar'; k0 = null; lv = 0; }
      }
      if (grudge > 0.1 && d < 8) { const s = 0.75 * grudge * (1 - d / 9) * (0.4 + 1.2 * m.bold); if (s > 0.1) { v += s; if (s > v * 0.5) y = 'rencor'; } }
      if (wild && oH.mad.foe === me && d < 7) { const s = (0.35 + 0.55 * m.bold) * (1 - d / 14) * (1 + 0.45 * come); if (s > v) { v = s; y = 'encima'; k0 = null; lv = 0; } }   // viene por él
      off = way < 0 && y !== 'caza';
      if (off && (y === 'lugar' || kids && care)) v *= 0.4;                                  // ya se está yendo: era lo que quería
      if (out) v *= 0.3; else if (high) v *= 0.2;
      if (!o.person && id !== 'duck' && id !== 'caiman' && inWater(grid, o.p)) v *= y === 'caza' ? 1 : 0.35;   // el otro está en el agua, en lo suyo: mientras no salga, no es para tanto
      if (o.person) {
        v *= 1 - 0.85 * Math.max(used * (1 - grudge), tame ? 0.9 : 0);
        if (w.get(o.x, 'Brain')?.job?.type === 'Tame' && !w.get(o.x, 'Mover')?.run) v *= 0.35;   // viene despacio, con pasto en la mano
        if (d < 6 && !come && v < 0.5) note(H, o.k, 0.004 * (1 - used), 0, tick);                 // otra vez este, y no pasó nada: se va acostumbrando
      }
    }
    if (y !== 'caza' && !wild) v *= 1 - 0.8 * liking(H, o.k, tick);       // un amigo, o uno que lo ayudó, no le molesta
    if (calmOf(holder(w, o.x), tick)) v *= 0.3;                          // se lo ve en paz: no inquieta
    if (how === 2) v *= 0.8;                                             // lo oye y no lo ve: no sabe bien qué es
    if (v > top) { top = v; best = o; why = y; kid = k0; love = lv; gone = off; }
  }
  top = Math.min(1, top * (1 + 0.25 * (isE(x) ? w.get(x, 'Vital')?.stress ?? 0 : 0)));
  let I = H.ire;
  if (!I) { if (top < 0.15) return; I = H.ire = { foe: best.k, v: 0, fear: 0, why, kid: null, care: love, at: tick }; }
  if (best && (best.k === I.foe || top > I.v)) {                         // el que más le molesta ahora
    if (best.k !== I.foe) { I.at = tick; I.hurt = 0; I.told = 0; }
    if (best.k !== I.foe || top > I.v) { I.why = why; I.care = love; I.kid = kid != null && isE(kid) ? kid : kid?.e ?? null; }
    I.foe = best.k;
  }
  I.wild = loose && !!madOf(holder(w, byKey(w, I.foe)), tick) || undefined; I.mum = !!kids && care > 0; I.off = best?.k === I.foe ? gone : !best;   // ¿cuida a alguien? ¿el otro ya se va, o ni lo ve?
  if (top > I.v) I.v += (top - I.v) * 0.5; else I.v -= (I.off && patient(I) ? 3 : 1) * (0.03 + 0.03 * (1 - m.nervous)) * (isE(x) && H.job?.type === 'Charge' ? 0.45 : 1);   // lanzado a la carrera, le cuesta frenar
  const F = byKey(w, I.foe);
  if (I.v < 0.1 || !aliveX(w, F) || dist(at(w, F), p) > 16) { H.ire = null; return; }
  I.fear = fearFor(w, x, F, tick, I.care) + (I.hurt ?? 0);
  if (asleep && isE(x) && I.v > 0.45) { H.asleep = false; H.resting = false; }
  if (isE(x) && I.v > 0.3 && !busyWith(H)) H.nextThink = Math.min(H.nextThink, tick + 2);
}
const busyWith = b => b.job?.type === 'Threaten' || b.job?.type === 'Charge' || b.job?.type === 'LeadAway';
function freshness(w, k, tick) {                                          // la recién nacida lo desvela; la grandota, ya no tanto
  if (k.egg) return 0.85;
  const f = isE(k) ? (w.get(k, 'Age')?.ticks ?? 0) / ((SPECIES[idOf(w, k)].adultDays ?? 10) * TICKS_PER_DAY) : (tick - (k.born ?? tick)) / (YEAR / 4);
  return 1.2 - 0.55 * clamp(f, 0, 1);
}
// Otro macho: le molesta tenerlo cerca; mucho más si hay una hembra en celo. Al que ya le ganó no lo quiere ni ver.
function rivalry(w, x, o, d, m, tick) {
  const b = w.get(x, 'Brain'), ob = w.get(o, 'Brain');
  if (tick < (b.rutUntil ?? 0) || tick < (b.beatenUntil ?? 0) || tick < (ob.beatenUntil ?? 0) || ob.retreat) return 0;
  const f = w.get(x, 'Family'), g = w.get(o, 'Family'); if (f?.mother != null && f.mother === g?.mother) return 0;   // su hermano, con el que se crió
  return clamp(1 - d / 9, 0, 1) * (0.5 + m.bold) * (0.38 + (heatNear(w, x, tick) ? 0.95 : 0)) * (view(b.dom, o, tick) < -0.2 ? 0.55 : 1);
}
function heatNear(w, x, tick) {
  if (!rutting(w, x, tick)) return false;
  const p = w.get(x, 'Position'), id = idOf(w, x);
  if (w.get(x, 'Brain').mem?.smell?.some(q => q.s === 'mate' && tick - q.at < 300 && dist(q, p) < 9)) return true;
  return V.list.some(o => isE(o.x) && aliveX(w, o.x) && kindred(o.id, id) && sexX(w, o.x) === 'F' && dist(o.p, p) < 9 && !w.has(o.x, 'Livestock') && inHeat(w, o.x, tick));
}
// Algo se lo hizo sentir de golpe: le dolió, o ve que se le tiran encima a la cría.
export function provoke(w, x, foe, amount, tick, why, kid = null) {
  const T = temperOf(w, x), H = holder(w, x); if (!T || !H || youngX(w, x) || calmOf(H, tick) || madOf(H, tick)) return;
  const I = H.ire ??= { foe: keyOf(foe), v: 0, fear: 0, why, kid, care: 0, at: tick };
  if (I.foe !== keyOf(foe) && amount < I.v) return;
  I.foe = keyOf(foe); I.why = why; if (kid != null) { I.kid = kid; I.care = T.care; }
  I.v = Math.min(1, I.v + amount * (0.55 + 0.9 * mindX(w, x).bold)); I.at = tick;
  if (V.w === w) I.fear = fearFor(w, x, foe, tick, I.care ?? 0) + (I.hurt ?? 0);
  if (isE(x) && !busyWith(H)) { H.nextThink = tick; H.asleep = false; }
}
// Le acaban de pegar (ai/struck.js): suma el dolor y mira de nuevo cuánto miedo le da ese. Al que no le teme, un golpe de cualquiera le alcanza para darse vuelta.
export function stirred(w, x, foe, frac, tick, trapped = false) {
  const H = holder(w, x), T = temperOf(w, x); if (!T || !H || trapped && calmOf(H, tick)) return;
  const I = H.ire ??= { foe: keyOf(foe), v: 0, fear: 0, why: 'dolor', kid: null, care: 0, at: tick };
  if (I.foe !== keyOf(foe)) { I.foe = keyOf(foe); I.kid = null; I.care = 0; I.hurt = 0; } if (I.why !== 'caza') I.why = 'dolor';
  I.hurt = (I.hurt ?? 0) + frac; I.fear = fearFor(w, x, foe, tick, I.care ?? 0) + I.hurt;
  if (trapped) { I.v = 1; I.fear = Math.min(I.fear, 0.6); } else if (I.fear < 0.35) I.v = Math.max(I.v, 0.65 + 0.15 * mindX(w, x).bold);
}
// Lo hirió un cazador: le duele y le guarda rencor; los suyos que lo vieron, también.
export function wounded(w, e, by, tick) {
  hooks.struck?.(w, tick, e, by, 0.15);
  const b = w.get(e, 'Brain'); if (!b || !TEMPER[idOf(w, e)]) return;
  note(b, by, -1, 0.7, tick); learnFear(b, 'human', 0.12, tick);
  provoke(w, e, by, 0.25 + 1.5 * temperOf(w, e).irrit, tick, 'dolor');
  const p = w.get(e, 'Position'), id = idOf(w, e);
  for (const o of w.query('Species', 'Position', 'Brain')) {
    if (o === e || !kindred(idOf(w, o), id) || w.has(o, 'Person') || w.get(o, 'Brain').asleep || dist(w.get(o, 'Position'), p) > 7) continue;
    note(w.get(o, 'Brain'), by, -0.3, 0.35, tick);
  }
}

// Cada tick, antes de que piensen (systems/ai.js). Cada uno mira alrededor cada diez ticks, a su turno.
export function temperTick(w, grid, tick, night) {
  dark = !!night; let any = false;
  for (const e of w.query('Brain', 'Species', 'Health', 'Position')) {
    if ((tick + e) % SENSE_EVERY || !TEMPER[w.get(e, 'Species').id] || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'); if (b.inDen && !b.ire || w.get(e, 'Mover')?.aloft || lifeStage(w, e) === 'young') continue;
    if (!any) { any = true; refresh(w, grid, tick); }
    feel(w, grid, e, tick);
  }
}
function refresh(w, grid, tick) { if (V.w !== w || tick - V.at >= 6 || tick < V.at) survey(w, grid, tick); }

// ---- lo que tiene ganas de hacer con eso ----
const wantsWarn = I => I.v > 0.28 ? 0.75 + 1.5 * I.v - 0.6 * I.fear : 0;
// La madre a la que no le están atacando a nadie, y el que solo quiere que salgan de su lugar: les alcanza con que el otro se vaya.
const patient = I => !I.wild && !HOT.has(I.why) && (I.why === 'lugar' || I.mum && I.why !== 'caza' && I.why !== 'dolor' && I.why !== 'rival');   // (al que está fuera de sí no hay aviso que lo frene)
const HOT = new Set(['suyos', 'venganza', 'encima']);                      // atacan a uno de los suyos, se lo mataron, o se le vienen encima
const HEED = 80;                                                          // lo que espera, avisando, a que el otro haga caso
function wantsHit(I, m) {
  if (I.v <= 0.52 || I.off && patient(I)) return 0;
  const hit = 3.1 * I.v - 1.3 * I.fear - 0.4 * (1 - m.bold);
  return hit - (I.mum ? 1.5 * Math.max(0, I.fear - 0.9) : 0) - (patient(I) ? 2.2 * (1 - Math.min(1, (I.told ?? 0) / HEED)) : 0);   // sabe cuándo no puede, y primero avisa
}
// ¿Se le va a tirar encima a ese? (para el que recibe un golpe y el que lo ve: ai/witness.js)
export function standsUp(w, x, foe, tick) {
  const I = holder(w, x)?.ire; if (!I || I.foe !== keyOf(foe) || youngX(w, x) || madOf(holder(w, x), tick) || isE(x) && w.get(x, 'Livestock')?.penned || !isE(x) && !PACE[x.k]) return false;
  return wantsHit(I, mindX(w, x)) > 0.95;
}
// Cuánto le importa esa cría, si es de las que cuida (0: no la cuida).
export function cares(w, x, v) {
  const T = TEMPER[idOf(w, x)]; if (!T || !youngX(w, v) || youngX(w, x)) return 0;
  const care = sexX(w, x) === 'M' ? T.dad ?? 0 : T.care, k = keyOf(v);
  if (!care) return 0;
  return (isE(x) ? w.get(v, 'Family')?.mother === x || w.get(v, 'Family')?.father === x : v.mom === x) || kidsOf(w, x)?.some(q => !q.egg && keyOf(q) === k) ? care * careK(holder(w, x)) : 0;
}
export function temperScores(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), I = b.ire;
  if (!I || !aliveX(w, byKey(w, I.foe))) return;
  const m = mindOf(w, e), T = temperOf(w, e), F = byKey(w, I.foe), d = dist(at(w, F), w.get(e, 'Position')), penned = w.get(e, 'Livestock')?.penned;
  o.Threaten = d < 10 ? Math.max(0, wantsWarn(I)) : 0;
  o.Charge = d < 9 && !penned && !(!isE(F) && (F.z ?? 0) > 0.9) ? Math.max(0, wantsHit(I, m)) : 0;
  // Con el estómago vacío no se pasa el día haciendo guardia: si nadie va por su cría, avisa mucho menos y se va a comer. Sin comer no hay leche.
  const gut = I.wild || I.why === 'caza' || I.why === 'dolor' || HOT.has(I.why) ? 1 : clamp((Math.min(w.get(e, 'Needs')?.hunger ?? 1, w.get(e, 'Needs')?.thirst ?? 1) - 0.05) / 0.3, 0.25, 1);
  o.Threaten *= gut; if (patient(I)) o.Charge *= gut;
  // Le pesa más el miedo: ni avisa ni pelea, se va despacio y se lleva a la cría.
  if (!penned && I.fear > I.v && I.v > 0.2 && d < 8 && (I.kid != null || T.irrit > 0.3 || I.why === 'rencor')) o.LeadAway = (0.8 + 0.5 * Math.min(1, I.fear)) * gut;
  if (o.Threaten > 0.9 || o.Charge > 0.9) { if (o.Sleep < 2) o.Sleep = 0; if (o.Loaf) o.Loaf = 0; }
  if (o.Charge > 0.95 && (I.wild || I.why === 'dolor' || HOT.has(I.why))) { o.Flee = Math.min(o.Flee ?? 0, 1); o.Retreat = 0; }   // ya le ganó el enojo: no sale corriendo a la vez
  if (o.Charge > 0 && o.Alert > 0) o.Alert = Math.min(o.Alert, 1);
}
// ¿Ese animal le está haciendo frente a esta persona? (para que la gente se aparte: ai/senses.js)
export function menacing(w, o, person) {
  const b = w.get(o, 'Brain');
  if (b && !b.asleep && !w.has(o, 'Livestock') && chasedMe(w, person, o, V.at) && armedOf(w, person) < 1 && dist(w.get(o, 'Position'), w.get(person, 'Position')) < 5) return true;   // ya lo corrió una vez: no se le arrima de nuevo
  if (b?.ire?.foe !== person || !(b.job?.type === 'Charge' || b.job?.type === 'Threaten')) return false;
  const j = w.get(person, 'Brain')?.job;                                 // el cazador con lanza que lo venía a buscar aguanta el amague, no la embestida
  return !(j?.type === 'HuntGame' && b.job.type === 'Threaten' && armedOf(w, person) >= 1);
}
// ¿Ese bicho lo corrió hace poco? (la persona se acuerda y no lo elige para domar)
export const chasedMe = (w, person, animal, tick) => (w.get(person, 'Brain')?.ranFrom?.[animal] ?? -1e9) > tick - 3 * TICKS_PER_DAY;

// ¿Le tiene miedo a ese que anda fuera de sí? Lo compara con él, como siempre; el valiente lo aguanta más. Entre vecinos se asustan los chicos, los nerviosos y los lastimados.
export function dreads(w, e, o, tick) {
  if (w.get(o, 'Brain')?.mad?.z) return youngX(w, e) || hpX(w, e) < 0.5 || fearFor(w, e, o, tick, 0) + 0.3 > 0.3 * mindOf(w, e).bold + (w.has(e, 'Soldier') ? 0.6 : 0.1);   // un zombie asusta a casi todos
  if (w.has(e, 'Person') && w.has(o, 'Person')) return youngX(w, e) || mindOf(w, e).nervous > 0.62 || hpX(w, e) < 0.5;
  return youngX(w, e) || fearFor(w, e, o, tick, 0) > 0.18 + 0.25 * mindOf(w, e).bold;
}
// En paz con los que tiene cerca (world/whisper.js): se les pasa la bronca con él, y él se acostumbra a ellos.
export function befriend(w, x, o, tick) {
  const H = holder(w, x), O = holder(w, o), k = keyOf(x); if (!H || !O) return;
  if (O.ire?.foe === k) O.ire = null; if (O.aware?.e === k) O.aware = null;
  if (isP(w, o) !== isP(w, x)) { note(H, keyOf(o), 0.12, -0.25, tick); note(O, k, 0.12, -0.25, tick); }
}

// ---- andar solo ----
// Cuánto le pesa la compañía a un jabalí macho grande (0: nada, 1: quiere estar solo). Con la hembra en celo cerca se le
// pasa. Sale de su sangre, su edad y lo sociable que es: algunos andan de a dos, otros no aguantan a nadie.
export function soloWish(w, e) {
  const id = w.get(e, 'Species')?.id;
  if (id === 'elephant') {                                               // el macho grande deja a la familia; con una hembra en celo cerca, vuelve
    if (w.get(e, 'Sex')?.sex !== 'M' || lifeStage(w, e) === 'young') return 0;
    const t = V.w === w ? V.at : 0, want = w.get(e, 'Brain').mem?.smell?.some(q => q.s === 'mate' && t - q.at < 0.6 * TICKS_PER_DAY) ? 0.6 : 0;
    return clamp(0.62 + (0.5 - mindOf(w, e).social) * 0.8 - want, 0, 1);
  }
  if (id === 'unicorn') return lifeStage(w, e) === 'young' || SPECIES.unicorn.mateSeasons.includes(phaseOf(V.w === w ? V.at : 0)) ? 0 : 0.8;   // en su época, no le molesta la compañía
  if (id === 'ratel' || id === 'aardvark' || id === 'moose' || id === 'bigfoot') return lifeStage(w, e) === 'young' ? 0 : 0.8;   // el tejón de la miel, el cerdo hormiguero, el alce y Pie Grande andan solos
  if (!(id in SWINE) || w.get(e, 'Sex')?.sex !== 'M' || w.has(e, 'Livestock') || lifeStage(w, e) === 'young') return 0;
  const blood = wildBlood(w, e), a = w.get(e, 'Age'), old = clamp(a.ticks / ((SPECIES[id].adultDays ?? 16) * TICKS_PER_DAY) - 1, 0, 1), tick = V.w === w ? V.at : 0;
  const b = w.get(e, 'Brain'), want = b.mem?.smell?.some(q => q.s === 'mate' && tick - q.at < 0.4 * TICKS_PER_DAY) ? 0.5 : 0;
  return clamp(blood * (0.55 + 0.35 * old) + (0.5 - mindOf(w, e).social) * 0.9 - want, 0, 1);
}
export const LONER = 0.45;
// Un lugar para pasear lejos de los otros (o null si no le molesta nadie).
export function alonePlace(w, e, grid, rng) {
  if (soloWish(w, e) < LONER) return null;
  const p = w.get(e, 'Position'), id = idOf(w, e); let sx = 0, sy = 0, n = 0;
  for (const o of w.query('Species', 'Position', 'Health')) { if (o === e || !kindred(idOf(w, o), id)) continue; const q = w.get(o, 'Position'); if (dist(p, q) < 11) { sx += q.x; sy += q.y; n++; } }
  if (!n) return null;
  const a = Math.atan2(p.y - sy / n, p.x - sx / n);
  for (let k = 0; k < 6; k++) { const r = 8 + rng() * 5, b = a + (rng() - 0.5) * (0.6 + k * 0.5), x = Math.floor(p.x + Math.cos(b) * r), y = Math.floor(p.y + Math.sin(b) * r); if (grid.inside(x, y) && grid.passable(x, y)) return [x, y]; }
  return null;
}

// ---- la noche del jabalí ----
// El jabalí se mueve sobre todo de noche, y más donde le tiene miedo a la gente. Es su reloj: el hambre, la sed o un susto
// pueden más. blood: el cerdolí, la mitad; el cerdo de granja, nada.
export function nightClock(ctx, e, o, n) {
  const { w, clock, tick } = ctx, blood = wildBlood(w, e);
  if (!(blood > 0.15) || w.has(e, 'Livestock')) return;
  const b = w.get(e, 'Brain'), m = mindOf(w, e), pull = blood * clamp(0.62 + 0.35 * m.nervous + 0.4 * fearOf(b, 'human', tick) - 0.2 * m.active, 0.3, 1.1), h = clock.hour;
  if (h >= 7 && h < 17.5) {                                              // de día, echado en lo tupido
    if (n.hunger > 0.4 && (n.thirst ?? 1) > 0.35) {
      if (dozes(b, n)) o.Sleep = Math.max(o.Sleep ?? 0, 1.05 * pull);
      else if (tick >= (b.loafAt ?? 0)) o.Loaf = Math.max(o.Loaf ?? 0, 0.5 * pull);
      if (o.Graze) o.Graze *= 1 - 0.35 * pull;
    }
  } else if (h >= 18.5 || h < 5.5) {                                     // de noche, a andar y a hozar
    if (n.sleep > 0.12 && o.Sleep < 1.7) o.Sleep = b.job?.type === 'Sleep' && n.sleep < 0.35 ? o.Sleep : o.Sleep * (1 - 0.85 * pull);
    if (o.Loaf) o.Loaf *= 1 - 0.7 * pull;
    if (n.hunger < 0.93 && o.Graze != null) o.Graze = Math.max(o.Graze, 0.42 * pull);
  }
}

// ---- pegar ----
export const hurtMax = (w, x) => (isE(x) ? w.get(x, 'Health').max : bodyOf(x));
export function strike(w, grid, rng, tick, x, foe, I) {
  const id = idOf(w, x), fid = idOf(w, foe), D = DEFENSE[id] ?? { hit: (HEFT[id] ?? (BODY[id] ?? 2) * 0.4) * 0.12, did: 'me pegó' }, male = sexX(w, x) === 'M', duel = I.why === 'rival', q = at(w, foe), p = at(w, x), H = holder(w, x);
  // Entre machos se pegan en la paleta, donde tienen el cuero grueso como un escudo: duele, pero casi nunca mata.
  const max = hurtMax(w, foe), lucky = duel || I.dmg != null || !isE(x) && !BODY[x.k] ? 0 : keen(rng, skillOf(w, x), hurtMax(w, x), max, isP(w, foe) ? 0.5 : 1, spurOf(w, x));
  const dmg = I.dmg ?? (male && D.male ? D.male : id === 'boar' && male ? D.hit * 1.25 : D.hit) * sizeX(w, x) * forceOf(w, x) * (0.6 + 0.7 * rng()) * (duel ? 0.34 : 1) + lucky,  frac = dmg / max, fem = !male, own = isE(x) && SPECIES[id]?.names?.[fem ? 'F' : 'M'], who = own && !/ (hembra|macho)$/.test(own) ? `${fem ? 'una' : 'un'} ${own.toLowerCase()}` : aName(id);
  const dead = hurtF(w, foe, isP(w, foe) && w.has(foe, 'Soldier') ? guardHit(w, foe, at(w, x), dmg * (1 - defenseOf(w.get(foe, 'Soldier'))), tick, rng) : dmg, I.cause ?? (isP(w, foe) || duel ? (duel ? 'una pelea entre machos' : FOODWEB[id]?.name?.toLowerCase() ?? id) : `${who}${I.kid != null ? ' que defendía a su cría' : I.why === 'locura' ? ' fuera de sí' : ''}`));
  burst(q.x, q.y - 0.3, 'dust'); floatText(q.x, q.y - 0.9, '¡Zas!', '#ffb070');
  count(grid, `${duel ? 'duelo' : 'embiste'}:${id}>${fid}`); if (dead) { count(grid, `mata:${id}>${fid}`); feat(H, fid, hurtMax(w, x), max); }
  if (!isE(x)) x.hitAt = tick; else if (H.job) H.job.hitAt = tick;
  if (isE(x) && isP(w, foe)) H.gored = tick;                              // le acaba de dar a una persona (ai/stand.js)
  I.v -= duel ? 0.05 : (patient(I) ? 0.5 : I.wild ? 0.08 : 0.26) + 0.1 * (1 - mindX(w, x).bold);   // se descarga (al que solo quería que se fuera, un golpe le alcanza)
  if (patient(I)) I.told = 0;                                             // y vuelve a darle tiempo a irse
  if (!duel) hooks.saw?.(w, grid, tick, x, foe, dead);                     // los que lo vieron (ai/witness.js)
  if (!duel) harmed(w, tick, foe, x, frac);                               // también si lo mató: al que ese estaba atacando le hizo un favor (ai/kith.js)
  if (dead) { H.ire = null; return; }
  if (isP(w, foe)) { hooks.struck?.(w, tick, foe, x, frac); hurtPerson(w, grid, tick, x, foe, I); }
  else hurtBeast(w, grid, rng, tick, x, foe, I, frac, duel);
}
function hurtPerson(w, grid, tick, x, foe, I) {
  const q = w.get(foe, 'Position'), b = w.get(foe, 'Brain'), id = idOf(w, x), a = armedOf(w, foe);
  noteDanger(grid, Math.floor(q.x), Math.floor(q.y), id, tick, true); spook(w, grid, foe, x, tick, true);
  if (b) { remember(b, 'danger', Math.floor(q.x), Math.floor(q.y), tick, 1, id); learnHurt(b, id, 0.35, tick, false, false); (b.ranFrom ??= {})[keyOf(x)] = tick; }
  if (a > 0 && b?.job?.type !== 'Stand' && b?.job?.type !== 'Defend') {                                // con algo en la mano, le devuelve el golpe
    const hit = strikeBack(a) * 0.4, H = holder(w, x), h = isE(x) ? w.get(x, 'Health') : null;
    hurtF(w, x, hit * forceOf(w, foe) * (h ? h.max : bodyOf(x)), 'una persona'); I.hurt = (I.hurt ?? 0) + hit * 1.4;
    note(H, foe, -1, 0.5, tick); learnFear(H, 'human', 0.15, tick);
  }
}
// La persona grita, los que oyen se ponen alerta y, si la corre una criatura, sale disparada para el otro lado.
export function spook(w, grid, e, x, tick, hurt) {
  const p = w.get(e, 'Position'), b = w.get(e, 'Brain'), q = at(w, x); if (!b || b.asleep || b.inside) return;
  if (tick >= (b.shoutAt ?? 0)) { floatText(p.x, p.y - 1, hurt ? '¡Auxilio!' : '¡Cuidado!', '#ff8a7a'); b.shoutAt = tick + 300;
    for (const o of w.query('Person', 'Brain', 'Position')) if (o !== e && dist(w.get(o, 'Position'), p) < 10) { const ob = w.get(o, 'Brain'); ob.alertUntil = tick + 200; ob.alertAt = [Math.floor(q.x), Math.floor(q.y)]; } }
  (b.ranFrom ??= {})[keyOf(x)] = tick;
  if (!isE(x)) runFrom(w, grid, e, q);
}
function runFrom(w, grid, e, q) {
  const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), a = Math.atan2(p.y - q.y, p.x - q.x); if (!m) return;
  for (const k of [0, 0.6, -0.6, 1.2, -1.2]) {
    const x = Math.floor(p.x + Math.cos(a + k) * 7), y = Math.floor(p.y + Math.sin(a + k) * 7); if (!grid.inside(x, y) || !grid.passable(x, y)) continue;
    const path = findPath(grid, Math.floor(p.x), Math.floor(p.y), x, y, { maxNodes: 500 }); if (path?.length) { m.path = path; m.run = true; return; }
  }
}
// Al que le pegaron también decide con su cabeza: devuelve, aguanta o se va.
function hurtBeast(w, grid, rng, tick, x, foe, I, frac, duel) {
  if (madOf(holder(w, foe), tick)) return;                                // fuera de sí no siente ni miedo ni dolor
  if (isE(foe) && SPECIES[idOf(w, foe)]?.mutant) { hooks.struck?.(w, tick, foe, x, frac); return; }   // un mutante tampoco se va: se da vuelta (ai/mutant-mind.js)
  const m = mindX(w, foe), F = holder(w, foe), id = idOf(w, x), p = at(w, x), q = at(w, foe), J = F.ire?.foe === keyOf(x) ? F.ire : null;
  if (duel) {
    provoke(w, foe, x, 0.16, tick, 'rival'); const R = F.ire; if (!R) return;
    R.hurt = (R.hurt ?? 0) + frac * 1.6;
    if (R.hurt > 0.3 + 0.35 * m.bold || hpX(w, foe) < 0.5 || fearFor(w, foe, x, tick, 0) + R.hurt > R.v + 0.15) loseDuel(w, grid, tick, x, foe);
    return;
  }
  const wild = I.why === 'locura' || I.why === 'zombie';
  const prowls = !wild && isE(foe) && F.job?.type === 'Hunt' || !wild && !isE(foe) && !!foe.prey, kx = keyOf(x);
  const hunting = prowls && (isE(foe) ? F.job.target === kx : foe.prey.c === x || foe.prey.e === kx || foe.prey.q === kx);   // aguanta el golpe solo si es de la presa que tiene agarrada; si le pega otro, larga lo que hacía (v667)
  F.foeHit = { k: kx, at: tick };
  if (TEMPER[idOf(w, foe)] && !hunting) { provoke(w, foe, x, 0.1 + frac * 3, tick, 'dolor'); if (F.ire?.why !== 'caza' || F.ire.foe === kx) stirred(w, foe, x, frac, tick); }
  const stays = !hunting && F.ire && F.ire.foe === keyOf(x) && F.ire.v > F.ire.fear + 0.25 && J;
  if (!hunting && F.ire && (F.ire.wild = wild || undefined, F.ire.fear = fearFor(w, foe, x, tick, F.ire.care ?? 0) + (F.ire.hurt ?? 0), standsUp(w, foe, x, tick))) {   // le ganó el enojo: devuelve el golpe
    learnHurt(F, id, Math.min(0.4, 0.06 + frac), tick, false, false); if (isE(foe)) { F.retreat = null; F.nextThink = tick; F.asleep = F.resting = false; } else letGo(foe); count(grid, `devuelve:${idOf(w, foe)}>${id}`); return;
  }
  const dying = !isE(foe) && hpX(w, foe) < 0.5;                           // con media vida menos nadie se queda a aguantar otro golpe
  if (!dying && !wild && (stays || hunting && rng() > 0.3 + frac * 3 + 0.35 * m.nervous - ((isE(foe) ? w.get(foe, 'Needs')?.hunger ?? 1 : foe.vf ?? 1) < 0.2 ? 0.3 : 0))) return;   // aguanta
  learnHurt(F, id, Math.min(0.7, 0.12 + frac * 2), tick, false, prowls);
  F.fight = { k: id, at: tick, role: prowls ? 'att' : 'hit', quit: true, did: I.why === 'locura' ? 'me atacó fuera de sí' : I.kid != null ? 'me atacó para defender a su cría' : 'me corrió de su lugar' };
  F.ire = null; giveWay(w, grid, foe, p, tick);
  floatText(q.x, q.y - 1.4, '¡Huye!', '#c8c8c8');
  if (wild) return;
  if (!isE(foe) && !AWAY.has(foe.k)) hooks.flee?.(foe, { x: p.x, y: p.y, k: id }, tick);   // los demás chicos, cada uno con su manera de escapar
  if (isE(x)) driftE(w, x, 'bold', 0.015, 'corrió a uno que lo molestaba', tick); else driftC(x, 'bold', 0.015, 'corrió a uno que la molestaba', tick);
}
const AWAY = new Set(['dragon', 'eagle', 'vulture', 'owl', 'jaguar', 'polar', 'caiman', 'anteater', 'heron']);   // (a estos ya los manda giveWay)
// Una persona le devolvió el golpe (ai/stand.js): le duele, le toma miedo y le guarda rencor. true: se va.
export function handled(w, grid, rng, x, person, frac, tick) {
  if (madOf(holder(w, x), tick)) return false;                             // fuera de sí no se va por más que le peguen
  if (x?.k === 'dragon') return dragonStruck(w, grid, rng, x, person, frac, tick);
  const H = holder(w, x), p = at(w, person), kid = H.ire?.kid != null; hooks.struck?.(w, tick, x, person, frac);
  if (isE(x) && SPECIES[idOf(w, x)]?.mutant) return false;                 // un mutante no se va: se da vuelta
  learnFear(H, 'human', 0.1, tick); note(H, person, -1, 0.25, tick); if (isE(x)) hurtFace(w, x, person, tick);
  provoke(w, x, person, 0.25 + frac * 3, tick, 'dolor');                  // cada golpe lo enoja más: por eso el que aguanta termina embistiendo
  const I = H.ire; if (!I) { giveWay(w, grid, x, p, tick); return true; }   // el chico, o el que no sabe pelear, se escapa
  I.foe = person; I.hurt = (I.hurt ?? 0) + frac * 1.8;
  I.fear = fearFor(w, x, person, tick, I.care ?? 0) + I.hurt;
  if (I.fear < I.v + (kid ? 0.2 : 0) && hpX(w, x) > 0.35 || rng() < 0.15) { if (isE(x) && H.job?.type !== 'Charge') H.nextThink = tick; if (isE(x) || H.wrath || H.prey?.e === person || canTurn(x)) return false; }   // no espera a terminar lo que hacía: lo piensa ahora
  H.ire = null; giveWay(w, grid, x, p, tick); return true;
}
// El jaguar entiende el aviso: si la que se le planta (una elefanta, una osa, el gorila) puede más que él, se va antes de que lo embista. En la
// naturaleza no se juega el cuerpo por nada: herido no caza. Muerto de hambre, o si ya se plantó él también, no.
function heed(w, grid, x, foe, tick) {
  if (isE(foe) || foe?.k !== 'jaguar' || foe.young || foe.wrath || foe.clash || foe.bolt > tick || (foe.z ?? 0) > 0.3 || foe.cp || (foe.vf ?? 1) < 0.2 || holder(w, x).ire?.why === 'caza') return;
  if (might(w, x) < might(w, foe) * 1.1 || dist(at(w, x), foe) > 9) return;
  foe.meal = null; giveWay(w, grid, foe, at(w, x), tick); count(grid, `seAparta:${idOf(w, x)}>jaguar`);
}
// Suelta lo que tenía entre manos para ocuparse del que lo ataca.
export function letGo(c) { if (c.k !== 'polar' && c.k !== 'jaguar' && c.k !== 'anteater' || (c.z ?? 0) > 0.3 || c.cp || c.nb || c.lab) return; c.prey = null; c.meal = null; c.panic = null; if (!FREE[c.k].includes(c.s) || c.s === 'rest') { c.s = 'walk'; c.t = 30; c.tx = c.x; c.ty = c.y; } }
export const canTurn = c => !!FREE[c.k]?.includes(c.s) && !!PACE[c.k];     // ¿puede dejar lo que hace para plantarse? (el que está con la presa en la boca, bajo el agua o volando, no)
function giveWay(w, grid, foe, p, tick) {                                 // suelta lo que hacía y se aleja
  if (isE(foe)) { const b = w.get(foe, 'Brain'); b.retreat = { x: p.x, y: p.y, until: tick + 200 }; b.protect = null; (b.cooldown ??= {}).Hunt = tick + 600; b.nextThink = tick; return; }
  if (foe.k === 'dragon') { dragonYield(w, grid, foe); return; }
  foe.prey = null; foe.wrath = null; foe.spo = null; foe.look = { x: p.x, y: p.y, until: tick + 90 };
  if (foe.k === 'eagle' || foe.k === 'vulture') foe.s = 'climb'; else if (foe.k === 'owl') foe.s = 'hunted';
  else if (foe.k === 'jaguar' || foe.k === 'polar') {
    const a = Math.atan2(foe.y - p.y, foe.x - p.x); foe.s = 'walk'; foe.t = 160; if (foe.k === 'jaguar') foe.bolt = tick + 160;
    for (const k of [0, 0.7, -0.7, 1.4, -1.4]) { const x = foe.x + Math.cos(a + k) * 8, y = foe.y + Math.sin(a + k) * 8; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y))) { foe.tx = x; foe.ty = y; break; } }
  } else if (foe.k === 'caiman') { foe.s = grid.lakeWet?.[Math.floor(foe.y) * grid.w + Math.floor(foe.x)] ? 'float' : 'trek'; foe.t = 200; foe.tx = foe.x; foe.ty = foe.y; }
  hooks.bolt?.(foe, p, tick);                                             // y corre, si es de los que no tenían cómo (ai/witness.js)
}
function loseDuel(w, grid, tick, win, lose) {
  const a = w.get(win, 'Brain'), b = w.get(lose, 'Brain'), p = w.get(win, 'Position'), q = w.get(lose, 'Position');
  a.ire = b.ire = null; a.rutUntil = tick + TICKS_PER_DAY * 0.3; a.rutWonAt = tick; a.rutWins = (a.rutWins ?? 0) + 1;
  b.rutUntil = tick + TICKS_PER_DAY; b.beatenUntil = tick + TICKS_PER_DAY * 0.8; b.retreat = { x: p.x, y: p.y, until: tick + 220 }; a.nextThink = b.nextThink = tick;
  remember1v1(a, win, b, lose, tick); learnFear(b, idOf(w, win), 0.05, tick);
  driftE(w, win, 'bold', 0.02, 'ganó una pelea con otro macho', tick); driftE(w, lose, 'bold', -0.015, 'perdió una pelea con otro macho', tick);
  floatText(p.x, p.y - 1.5, '¡Ganó!', '#f2c94c'); floatText(q.x, q.y - 1.5, 'Se retira', '#c8c8c8'); count(grid, 'dueloTermina');
}

// ---- los grandes: tareas (systems/ai.js) ----
const walkTo = (ctx, e, x, y, opt) => { const p = ctx.w.get(e, 'Position'), m = ctx.w.get(e, 'Mover'), path = findPath(ctx.grid, Math.floor(p.x), Math.floor(p.y), Math.floor(x), Math.floor(y), opt); m.path = path ?? []; return path != null; };
const calls = (w, e, tick, job) => { if (tick < (job.callAt ?? 0)) return; job.callAt = tick + 90 + (e * 7 + tick) % 70; const p = w.get(e, 'Position'); floatText(p.x, p.y - 1.2, VOICE[idOf(w, e)] ?? '¡Ey!', '#ffb070'); };
// Para las cuentas de grid.eth: quién contra quién.
const versus = (w, x) => { const I = holder(w, x)?.ire, F = I && byKey(w, I.foe); return `${idOf(w, x)}>${F != null ? idOf(w, F) ?? '' : ''}`; };
export const TEMPER_JOBS = {
  // Se planta, lo mira de frente, bufa y rasca el suelo: el aviso antes de embestir.
  Threaten: {
    label: 'Le hace frente',
    start(ctx, e, job) { const m = ctx.w.get(e, 'Mover'); m.path.length = 0; m.run = false; job.t = 0; count(ctx.grid, `avisa:${versus(ctx.w, e)}`); },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), I = b.ire, F = I && byKey(w, I.foe), mv = w.get(e, 'Mover'), p = w.get(e, 'Position');
      if (!I || !aliveX(w, F)) return 'DONE';
      const q = at(w, F), who = aName(idOf(w, F)); job.foe = I.foe; I.told = (I.told ?? 0) + 1;
      if (job.t % 30 === 20) heed(w, grid, e, F, tick);
      if (++job.t > 420) { if (I.why !== 'rival') I.v *= 0.5; (b.cooldown ??= {}).Threaten = tick + 200; return 'DONE'; }   // el otro ni se movió: se cansa de avisar
      job.label = I.kid != null || I.why === 'huevos' ? `Se planta entre ${who} y ${I.why === 'huevos' ? 'sus huevos' : 'su cría'}` : I.why === 'rival' ? 'Le muestra los colmillos a otro macho' : `Le avisa a ${who} que no se acerque más`;
      const k = I.kid != null && w.has(I.kid, 'Position') ? w.get(I.kid, 'Position') : null, d = dist(p, q);
      if (k && dist(k, q) < d - 0.6 && d > 1.6) {                          // la cría le quedó del otro lado: se mete en el medio
        if (!mv.path.length && tick >= (job.pathAt ?? 0)) { job.pathAt = tick + 30; walkTo(ctx, e, (k.x + q.x) / 2, (k.y + q.y) / 2, { adjacent: true, maxNodes: 300 }); mv.run = true; }
      } else { mv.path.length = 0; mv.run = false; }
      if (!mv.path.length && Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;
      calls(w, e, tick, job);
      job.paw = job.t % 110 > 70;                                         // rasca el suelo
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
  // Embiste. Si no está del todo convencido, amaga y frena antes de tocarlo.
  Charge: {
    label: '¡Embiste!',
    start(ctx, e, job) {
      const { w, rng, grid, tick } = ctx, I = w.get(e, 'Brain').ire, m = mindOf(w, e); job.t = 0; job.next = 0; if (!I) return;
      heed(w, grid, e, byKey(w, I.foe), tick);
      job.bluff = !I.wild && !HOT.has(I.why) && I.why !== 'rival' && I.why !== 'caza' && I.why !== 'dolor' && I.v - 0.5 * I.fear + (rng() - 0.5) * 0.3 < 0.62 + (patient(I) ? 0.15 + (TEMPER[idOf(w, e)]?.bluff ?? 0) : 0) - 0.2 * (m.bold - 0.5) - 0.12 * (I.feint ?? 0);
      count(grid, `${job.bluff ? 'amaga' : 'carga'}:${versus(w, e)}`);
      if (fighter(w, e)) job.move = pickMove(ctx, e, byKey(w, I.foe));      // con qué va a pegar (ai/fight-moves.js)
    },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, b = w.get(e, 'Brain'), I = b.ire, F = I && byKey(w, I.foe), mv = w.get(e, 'Mover'), p = w.get(e, 'Position');
      if (!I || !aliveX(w, F) || I.v < 0.3) return 'DONE';
      const q = at(w, F), d = dist(p, q), rival = I.why === 'rival'; job.foe = I.foe;
      if (d > 11 || (!isE(F) && (F.z ?? 0) > 0.9)) return 'DONE';
      if (!isP(w, F) && inWater(grid, q) && !inWater(grid, p) && I.why !== 'caza') { I.v *= 0.6; return 'DONE'; }   // se le metió al agua: ahí no lo sigue
      if (I.off && patient(I) && job.t > 10) { I.v *= 0.5; mv.path.length = 0; return 'DONE'; }   // se fue: no lo persigue, vuelve con su cría
      if (I.off && !I.wild && I.why !== 'caza' && job.t > (TEMPER[idOf(w, e)]?.brief ?? Infinity)) { I.v *= 0.5; mv.path.length = 0; return 'DONE'; }   // brief: la embestida del alce es corta; al que ya se va, lo deja
      if (++job.t > (patient(I) ? 140 : 320)) { I.v *= 0.5; return 'DONE'; }                    // no lo alcanza: ya lo corrió bastante
      job.label = rival ? 'Pelea a colmillazos con otro macho' : `¡Embiste a ${aName(idOf(w, F))}!`;
      calls(w, e, tick, job);
      if (job.t === 4 && isP(w, F)) { spook(w, grid, F, e, tick, false); w.get(F, 'Brain').nextThink = tick; }
      if (job.bluff && d < 2.2) { I.feint = (I.feint ?? 0) + 1; I.v = Math.min(I.v * 0.75, 0.5); mv.path.length = 0; return 'DONE'; }
      const fj = rival && tuskers(w, e, F) ? w.get(F, 'Brain').job : null, both = fj?.type === 'Charge' && fj.foe === keyOf(e);   // los dos quieren pelea
      const near = both && job.grip && tick - job.grip < 30 && d < 1.8 ? 'there' : engage(ctx, e, F, job, { gap: fighter(w, e) ? spareFor(w, F) : 0 });                // hasta tocarlo (world/melee.js)
      if (near === 'there' && both) { mv.path.length = 0; mv.run = false; shoulder(ctx, e, F, job); }   // paleta contra paleta (ai/fight-moves.js)
      if (near === 'no' && d > 2) return 'FAIL';
      if (near !== 'there') return 'RUNNING';
      if (!job.next && job.move) job.next = tick + 4;                     // recién llega: toma impulso, y el primer golpe se ve venir
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 20 + Math.floor(rng() * 8);
      strike(w, grid, rng, tick, e, F, I); if (aliveX(w, F)) jolt(ctx, F, e, 0.12);
      if (fighter(w, e)) { job.did = job.move; job.move = pickMove(ctx, e, F); }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
  // Le puede el miedo: junta a la cría y se va para el otro lado.
  LeadAway: {
    label: 'Se lleva a su cría lejos de ahí',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, I = w.get(e, 'Brain').ire, p = w.get(e, 'Position'), F = I && byKey(w, I.foe); job.t = 0; if (!I || !aliveX(w, F)) return;
      const q = at(w, F), a = Math.atan2(p.y - q.y, p.x - q.x); if (I.kid == null) job.label = `Se aparta de ${aName(idOf(w, F))}`;
      for (let k = 0; k < 7 && !job.ok; k++) { const b = a + (rng() - 0.5) * (0.5 + k * 0.5), x = Math.floor(p.x + Math.cos(b) * 8), y = Math.floor(p.y + Math.sin(b) * 8); job.ok = grid.inside(x, y) && grid.passable(x, y) && walkTo(ctx, e, x, y, { maxNodes: 500 }); }
      count(grid, `seAparta:${versus(w, e)}`);
    },
    step(ctx, e, job) { const m = ctx.w.get(e, 'Mover'), I = ctx.w.get(e, 'Brain').ire; if (!job.ok) return 'FAIL'; m.run = !!I && I.fear > 0.75 && I.kid == null; return !m.path.length || ++job.t > 500 ? 'DONE' : 'RUNNING'; },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};

// ---- las criaturas (world/critters.js, antes de su paso de siempre) ----
// En qué puede dejar lo que hace para ocuparse del que se arrimó. Lo que tenía entre manos lo retoma después: se acuerda de
// dónde estaba y vuelve ahí.
const FREE = { duck: ['idle', 'dabble', 'swim', 'forage', 'rest', 'brood', 'go'], jaguar: ['walk', 'rest', 'sit', 'lie'], polar: ['walk', 'rest'], caiman: ['bask', 'nest', 'float', 'trek', 'climb'], anteater: ['walk', 'dig', 'idle'], monkey: ['sit', 'idle', 'walk', 'eat', 'rest'],
  owl: ['perch', 'roost'], parrot: ['perch', 'roost', 'eat'], fairy: ['sit', 'sleep', 'hover', 'stand'], toucan: ['perch', 'roost', 'eat'], eagle: ['nest', 'soar'], vulture: ['nest', 'roost'], heron: ['nest', 'roost', 'wade', 'walk'] };
const PACE = { polar: 0.08, duck: 0.05, jaguar: 0.09, caiman: 0.06, anteater: 0.032, owl: 0.13, eagle: 0.15, vulture: 0.12, heron: 0.1, parrot: 0.12, fairy: 0.1, toucan: 0.1 };
const WING = { parrot: 'fly', fairy: 'fly', toucan: 'fly', owl: 'fly', eagle: 'climb', vulture: 'climb', heron: 'fly' };
const LEASH = { caiman: 3.5, duck: 4, anteater: 2.5 };
const hot = I => !!I && (I.wild || I.why === 'dolor' || HOT.has(I.why));   // lo atacan de verdad: no hay tiempo para avisos
export const raging = c => !!c.wrath;
export function temperStep(w, grid, rng, c, tick) {
  if (!TEMPER[c.k] || c.young || c.flock) return false;
  if (calmOf(c, tick)) { c.ire = null; if (!c.wrath) return false; }        // en paz: si estaba corriendo a alguno, lo deja y vuelve
  if (!c.wrath && (tick + c.e) % SENSE_EVERY && !c.ire) return false;
  if ((tick + c.e) % SENSE_EVERY === 0) { refresh(w, grid, tick); if (c.wrath || c.ire || kidsOf(w, c) || TEMPER[c.k].irrit > 0.15) feel(w, grid, c, tick); }
  const I = c.ire, m = mindOfC(c); let W = c.wrath;
  if (!W) {
    if (!I || !FREE[c.k]?.includes(c.s) || dozing(c) && I.v < 0.6 || (c.k === 'jaguar' && ((c.z ?? 0) > 0.3 || c.cp)) || (c.k === 'polar' && !grid.terrainPassable(Math.floor(c.x), Math.floor(c.y)))) return false;
    const F = byKey(w, I.foe); if (!aliveX(w, F)) { c.ire = null; return false; }
    const hit = wantsHit(I, m), warn = wantsWarn(I); if (Math.max(hit, warn) < 0.95 || tick < (c.calmAt ?? 0)) return false;
    W = c.wrath = { st: 'face', t: 0, x: c.x, y: c.y, z: c.z ?? 0, s: c.s, n: 0 }; count(grid, `avisa:${versus(w, c)}`);
  }
  W.t++;
  const F = I ? byKey(w, I.foe) : null, ok = I && aliveX(w, F), bird = BIRDS.has(c.k), v = PACE[c.k] ?? 0.04, p0 = ok ? at(w, F) : null, q = p0 && isE(F) && !bird ? { x: p0.x, y: p0.y + FEET } : p0;   // a la altura de sus patas
  if (hot(I) && ok && W.st !== 'back' && wantsHit(I, m) < 0.5 && I.fear > I.v) { c.wrath = null; c.spo = null; c.calmAt = tick + 40; c.ire = null; giveWay(w, grid, c, at(w, F), tick); return true; }   // le pudo el miedo: no vuelve caminando con el otro encima
  if (W.st !== 'back' && (!ok || I.v < 0.25 || W.t > 500)) go(c, W, 'back', tick);
  if (W.st === 'face') {
    if (Math.abs(q.x - c.x) > 0.08) c.face = q.x > c.x ? 1 : -1;
    if (W.t % 110 === 5) floatText(c.x, c.y - 1, VOICE[c.k], '#ffb070');
    c.spo = bout(w, c, F, 'face', { hit: false }); c.look = { x: q.x, y: q.y, until: tick + 20 };
    I.told = (I.told ?? 0) + 1;
    if (W.t > (hot(I) ? 6 : 25) && PACE[c.k] && dist(q, W) < (LEASH[c.k] ?? 6) + 1 && wantsHit(I, m) > (hot(I) ? 0.95 : 1.15)) { W.st = 'charge'; W.t = 0; count(grid, `carga:${versus(w, c)}`); if (isP(w, F)) spook(w, grid, F, c, tick, false); }
    return true;
  }
  if (W.st === 'charge') {
    const d = dist(q, c); if (!W.mv && fighter(w, c)) W.mv = pickMove({ w, rng }, c, F);
    c.spo = bout(w, c, F, d < 1.2 ? 'fight' : 'come', { hit: tick - (c.hitAt ?? -99) < 12, move: W.mv, next: d < 1.2 ? W.next : undefined, hitAt: c.hitAt, did: W.did });
    if (dist(c, W) > (LEASH[c.k] ?? 6) || wantsHit(I, m) < 0.5 || W.t > 260) { go(c, W, 'back', tick); return true; }
    if (Math.abs(q.x - c.x) > 0.08) c.face = q.x > c.x ? 1 : -1;
    if (bird) { c.s = WING[c.k]; c.z += clamp(0.7 - c.z, -0.09, 0.09); }
    if (W.mv) {                                                           // de costado y a la distancia justa: los golpes se tiran para adelante
      const L = halfOf(w, c) + halfOf(w, F) + 0.1, tx = q.x + (c.x < q.x ? -L : L), off = Math.hypot(tx - c.x, q.y - c.y);
      if (off > 0.12) { const x0 = c.x, y0 = c.y; step(grid, c, tx, q.y, Math.min(v, off), bird); if (d < 1.4 && Math.abs(q.x - c.x) > 0.08) c.face = q.x > c.x ? 1 : -1; W.stuck = c.x === x0 && c.y === y0 ? (W.stuck ?? 0) + 1 : 0; if (off > 0.3 && !(d < 1 && W.stuck > 10)) return true; }
    } else if (d > 0.75) { step(grid, c, q.x, q.y, v, bird); return true; }
    if (W.mv && W.next == null) W.next = tick + 8;                        // toma impulso: el primer golpe también se ve venir
    if (tick < (W.next ?? 0)) return true;
    W.next = tick + 24 + Math.floor(rng() * 10); W.n++;
    strike(w, grid, rng, tick, c, F, I);
    if (W.mv) { W.did = W.mv; W.mv = pickMove({ w, rng }, c, F); }
    return true;
  }
  c.spo = null;                                                          // vuelve adonde estaba
  if (bird) c.z += clamp(W.z - c.z, -0.06, 0.06);
  const there = step(grid, c, W.x, W.y, bird ? 0.1 : Math.min(0.03, v), bird);
  if ((there && Math.abs((c.z ?? 0) - W.z) < 0.07) || W.t > 500) { c.x = W.x; c.y = W.y; c.z = W.z; c.s = W.s; c.t = Math.max(c.t ?? 0, 20); c.wrath = null; c.calmAt = tick + 120; }
  return true;
}
function go(c, W, st) { W.st = st; W.t = 0; c.spo = null; }
function step(grid, c, x, y, v, fly) {
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); if (d < 0.02) return true;
  const k = Math.min(1, v * (c.sk ?? 1) / d), nx = c.x + dx * k, ny = c.y + dy * k, tx = Math.floor(nx), ty = Math.floor(ny);
  if (!fly) { const wet = grid.inside(tx, ty) && grid.lakeWet?.[ty * grid.w + tx]; if (!grid.inside(tx, ty) || !(grid.terrainPassable(tx, ty) || (wet && (c.k === 'duck' || c.k === 'caiman')))) return true; }
  c.x = nx; c.y = ny; if (c.k !== 'jaguar') { c.hx = dx / d; c.hy = dy / d; } if (Math.abs(dx) > d * 0.2) c.face = dx > 0 ? 1 : -1;
  return d <= v;
}

// ---- lo que piensa y lo que dice la ficha ----
const g = (fem, m, f) => fem ? f : m;
const the = id => aName(id).replace(/^un /, 'ese ').replace(/^una /, 'esa ');
export function temperThought(w, x, tick) {
  w ??= V.w; if (!w) return null;
  const H = holder(w, x), I = H?.ire; if (!I) return null;
  const ty = isE(x) ? H.job?.type : H.wrath ? (H.wrath.st === 'charge' ? 'Charge' : H.wrath.st === 'face' ? 'Threaten' : null) : null;
  if (ty !== 'Threaten' && ty !== 'Charge' && ty !== 'LeadAway') return null;
  const F = byKey(w, I.foe), id = aliveX(w, F) ? idOf(w, F) : null; if (!id) return null;
  const fem = sexX(w, x) === 'F', o = the(id), eggs = I.why === 'huevos', mine = eggs ? 'mis huevos' : 'mi cría', cared = I.kid != null || eggs || I.why === 'caza';
  if (I.why === 'venganza') return ty === 'Charge' ? `¡Mató a uno de los míos! ¡Que no se me escape!` : `Mató a uno de los míos. No le saco los ojos de encima.`;
  if (I.why === 'suyos') return ty === 'Charge' ? '¡Está atacando a los míos! ¡Voy!' : `${cap(o)} está atacando a los míos.`;
  if (I.why === 'encima' && ty === 'Charge') return '¡Se me viene encima! ¡No me voy a dejar!';
  if (ty === 'LeadAway') return I.kid != null ? `No me gusta ${o} tan cerca, pero no me animo a enfrentar${/^esa/.test(o) ? 'la' : 'lo'}. Me llevo a mi cría de acá.` : `No quiero líos con ${o}: me voy para otro lado.`;
  if (I.why === 'rival') return ty === 'Charge' ? '¡Acá no hay lugar para los dos! ¡A ver quién aguanta más!' : 'Otro macho. Le muestro los colmillos: que se busque otro lugar.';
  if (ty === 'Charge') return I.why === 'caza' ? `¡Va por ${mine}! ¡Antes va a tener que pasar por arriba mío!` : cared ? `¡Fuera de acá! ¡A ${mine} no se le acerca nadie!` : I.why === 'dolor' ? '¡Me lastimó! ¡Ahora va a ver!' : I.why === 'rencor' ? `¡A ${o} no me lo olvido! ¡Esta vez no se la dejo pasar!`.replace('no me lo', /^esa/.test(o) ? 'no me la' : 'no me lo') : `¡Se me metió encima! ¡Fuera!`;
  return cared ? `${cap(o)} está demasiado cerca de ${mine}. Le aviso: un paso más y cargo.` : I.why === 'rencor' ? `Me acuerdo de ${o}. Que ni se arrime.` : `${cap(o)} se me arrima mucho. Estoy ${g(fem, 'listo', 'lista')} para cargar.`;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// Para la ficha: con quién tiene cuentas pendientes y a quién se acostumbró.
export function temperText(w, x, tick) {
  const H = holder(w, x), out = [], fem = sexX(w, x) === 'F'; if (!H) return '';
  if (H.ire && H.ire.v > 0.3) { const F = byKey(w, H.ire.foe); if (aliveX(w, F)) out.push(`${g(fem, 'Enojado', 'Enojada')} con ${aName(idOf(w, F))} (enojo ${Math.round(H.ire.v * 100)}%, miedo ${Math.round(Math.min(1, H.ire.fear) * 100)}%)`); }
  let bad = 0, used = 0;
  for (const k in H.folk ?? {}) { if (!w.has(+k, 'Person')) continue; const [u, r] = folk(H, +k, tick); if (r > 0.25) bad++; else if (u > 0.3) used++; }
  if (bad) out.push(`Le guarda rencor a ${bad === 1 ? 'una persona que lo lastimó' : `${bad} personas que lo lastimaron`}`.replace(/lo lastim/, fem ? 'la lastim' : 'lo lastim'));
  if (used) out.push(`Se acostumbró a ver a ${used === 1 ? 'una persona' : `${used} personas`} cerca`);
  if (isE(x) && soloWish(w, x) >= LONER) out.push('Prefiere andar solo');
  return out.join(' · ');
}
// Para la ficha de las criaturas: qué está haciendo, o null.
export function temperDoing(c) {
  const w = V.w; if (!c.wrath || c.wrath.st === 'back' || !c.ire || !w) return null; const F = byKey(w, c.ire.foe); if (!aliveX(w, F)) return null;
  const who = aName(idOf(w, F)); return c.wrath.st === 'charge' ? `¡corriendo a ${who} que se acercó demasiado!` : `haciéndole frente a ${who}`;
}
// Para los sentimientos de la ficha (world/feelings.js): si le gana el enojo o el miedo por el que se le arrimó, y por qué. O null.
export function temperFelt(w, x) {
  w ??= V.w; const H = w && holder(w, x), I = H?.ire; if (!I || I.v < 0.2) return null;
  const F = byKey(w, I.foe); if (!aliveX(w, F)) return null;
  const who = aName(idOf(w, F)), now = isE(x) ? busyWith(H) : !!H.wrath, much = v => now ? Math.max(0.85, v) : v;   // si ya le está haciendo frente, es lo que más siente
  if (I.fear > I.v) return { k: 'miedo', s: much(0.35 + 0.5 * Math.min(1, I.fear)), why: `no le gusta tener cerca a ${who}` };
  const why = I.why === 'rival' ? 'otro macho anda por su lugar' : I.why === 'huevos' ? `${who} está cerca de sus huevos` : I.why === 'caza' ? `${who} va por su cría` : I.kid != null ? `${who} está cerca de su cría` : I.why === 'dolor' ? `${who} le hizo daño` : I.why === 'venganza' ? `${who} mató a uno de los suyos` : I.why === 'suyos' ? `${who} atacó a uno de los suyos` : I.why === 'encima' ? `se le viene encima ${who}` : I.why === 'rencor' ? `se acuerda de lo que le hizo ${who}` : `${who} se le arrimó mucho`;
  return { k: 'enojo', s: much(0.35 + 0.6 * I.v), why };
}
