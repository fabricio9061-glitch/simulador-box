// Peleas. Cuando un cazador ataca a un animal que sabe defenderse —un jabalí con los colmillos, una víbora, un lobo con su
// manada, un búho con las garras, un oso hormiguero parado en dos patas—, el atacado se da vuelta y pelea. Cada uno decide
// con su propia cabeza: el valiente y la madre con cría pelean más; el chico, el miedoso o el que lo agarraron dormido,
// menos. Los suyos que andan cerca y despiertos lo ayudan (la manada de lobos, la piara de jabalíes, la tropa de monos).
// El cazador también decide: si le dolió mucho para lo que tiene (o lo picó una víbora) suelta la presa y se va herido; si
// se está muriendo de hambre, aguanta más. Y aprende (ai/learning.js): le toma miedo a esa clase de animal y no lo vuelve
// a buscar por un tiempo, salvo muerto de hambre. El atacado que lo hizo huir se anima un poco más.
// La víbora, además, pica a cualquiera que la pise o la moleste aunque no la quiera comer (un oso, un ciervo, un lobo, un
// jaguar): el veneno le sigue doliendo un rato y el que lo vivió, si después ve una, se aparta.
// Por la comida también se pelea: eso está en ai/spoils.js.
//
// Sirve igual para los animales grandes (entidades) y para las criaturas (grid.critters): la vida de todos se mide con la
// misma vara (un lobo tiene 80).
import { kinds } from '../core/kinds.js';
import { vigor } from '../world/mutant-kid.js?v=954';
import { feat, forceOf, gritOf, keen, skillOf } from '../world/mettle.js?v=954';
import { SPECIES } from '../data/species.js';
import { FOODWEB } from '../data/foodweb.js';
import { floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, remember, aName, perceives } from './mind.js';
import { mindOfC, die, dozing } from '../world/critter-mind.js';
import { isSnake, VENOMOUS, biterName } from '../data/snake-kinds.js?v=954';
import { fearOf, learnHurt, kindsName } from './learning.js';
import { driftE, driftC } from './inner.js';
import { trodSay } from './trodden.js';
import { kindred } from '../data/cerdoli.js';

// Cómo se defiende cada uno: daño por golpe (en vida: un lobo tiene 80), qué le hace al que lo ataca (did) y cuánto lo
// ayudan los suyos (ally: la chance de que cada uno de los que están cerca se meta). male: el macho pega más fuerte. spur: el macho da justo más seguido (world/mettle.js).
export const DEFENSE = {
  socavon: { hit: 95, did: 'salió de abajo de la tierra y me tiró por el aire' }, encono: { hit: 100, did: 'me llevó por delante con los cuernos' }, raigon: { hit: 85, did: 'me agarró con unas raíces que salieron del suelo y me apretó' }, amasijo: { hit: 95, did: 'me levantó sin tocarme y me estrelló contra el suelo' }, engendro: { hit: 95, did: 'me levantó ese puño enorme y me aplastó' }, lobizon: { hit: 70, did: 'me saltó encima y me abrió a zarpazos' }, aracne: { hit: 60, did: 'me clavó esos colmillos y me quiso envolver' }, sobek: { hit: 130, did: 'me agarró con esa boca y me hizo girar' }, atomo: { hit: 130, did: 'me agarró con esa bocaza' }, bigfoot: { hit: 40, did: 'me tiró de un manotazo' },
  coloso: { hit: 120, did: 'me revoleó de un manotazo' },
  gorilla: { hit: 18, did: 'me tiró un manotazo y me mordió', ally: 0.5, allyDid: 'se me vino encima toda la familia', male: 36, maleDid: 'me levantó por el aire y me mordió' },
  lion: { hit: 26, did: 'me dio un zarpazo', ally: 0.6 },
  wolf: { hit: 11, did: 'me mordió', ally: 0.6 },
  fox: { hit: 5, did: 'me mordió' }, dog: { hit: 8, did: 'me mordió', ally: 0.4 }, cat: { hit: 2, did: 'me arañó' },
  bear: { hit: 26, did: 'me dio un zarpazo' },
  snake: { hit: 0.8, did: 'me mordió' }, viper: { hit: 3, did: 'me picó', venom: 12 }, cobra: { hit: 4, did: 'me picó', venom: 20 }, boa: { hit: 7, did: 'me mordió y no me soltaba' },
  boar: { hit: 13, did: 'me clavó los colmillos', ally: 0.5 },
  pig: { hit: 6, did: 'me mordió', ally: 0.4, male: 10, maleDid: 'me clavó los colmillos' },   // el cerdo que se hace salvaje echa colmillos
  cerdoli: { hit: 9, did: 'me mordió', ally: 0.45, male: 12, maleDid: 'me clavó los colmillos' },
  cow: { hit: 8, did: 'me embistió', ally: 0.4 },
  ratel: { hit: 13, did: 'me mordió y no me soltaba' },
  aardvark: { hit: 12, did: 'se paró en dos patas y me clavó las garras' },
  elephant: { hit: 60, did: 'me tiró al suelo de un trompazo', ally: 0.7 },
  deer: { hit: 6, did: 'me pateó', male: 11, maleDid: 'me embistió con las astas' },
  moose: { hit: 24, did: 'me dio una patada con la pata de adelante', male: 28, maleDid: 'me levantó con las astas' },
  unicorn: { hit: 24, did: 'me clavó el cuerno', male: 27 },
  goat: { hit: 4, did: 'me dio con los cuernos', male: 6 },
  sheep: { hit: 2.5, did: 'me topó', male: 4 },
  rabbit: { hit: 0.6, did: 'me pateó' },
  mouse: { hit: 0.3, did: 'me mordió' },
  chicken: { hit: 0.3, did: 'me picoteó', male: 1.6, spur: 2, maleDid: 'me atacó con los espolones' },
  jaguar: { hit: 28, did: 'me dio un zarpazo' },
  caiman: { hit: 20, did: 'me mordió' },
  anteater: { hit: 16, did: 'se paró en dos patas y me clavó las garras' },
  eagle: { hit: 5, did: 'me clavó las garras' },
  owl: { hit: 4, did: 'me clavó las garras' },
  monkey: { hit: 2, did: 'me mordió', ally: 0.7, allyDid: 'la tropa me corrió a los gritos y a los mordiscos' },
  chameleon: { hit: 0.6, did: 'me mordió' }, lizard: { hit: 0.2, did: 'me mordió' },
  fairy: { hit: 0.6, did: 'me tiró del pelo' }, squirrel: { hit: 1.2, did: 'me mordió' }, hedgehog: { hit: 5, did: 'me clavó las púas' },
  scorpion: { hit: 0.4, did: 'me picó con la cola', venom: 6 }, crab: { hit: 0.6, did: 'me apretó con la pinza' },
  heron: { hit: 2, did: 'me tiró picotazos' },
  parrot: { hit: 2, did: 'me mordió con el pico' },
  toucan: { hit: 1, did: 'me tiró picotazos' },
  seaotter: { hit: 4, did: 'me mordió' }, camazotz: { hit: 55, did: 'me clavó los colmillos' }, kraken: { hit: 60, did: 'me apretó con los brazos' }, axolotl: { hit: 0.3, did: 'me chupó un dedo' }, octopus: { hit: 2, did: 'me picó con el pico' },
  seal: { hit: 7, did: 'me mordió' }, leopard: { hit: 17, did: 'me mordió' },
  penguin: { hit: 1.2, did: 'me dio picotazos y aletazos', ally: 0.4 },
  polar: { hit: 30, did: 'me dio un zarpazo' }, dragon: { hit: 46, did: 'me mordió' },
  sloth: { hit: 5, did: 'me clavó las garras' },
  whale: { hit: 60, did: 'me dio un coletazo', ally: 0.5 },
  vulture: { hit: 2, did: 'me picoteó' },
  orca: { hit: 55, did: 'me mordió', ally: 0.5 },
  shark: { hit: 40, did: 'me mordió' },
};
// La vida de las criaturas, con la misma vara.
export const BODY = { camazotz: 900, dragon: 700, seal: 90, leopard: 340, seaotter: 28, kraken: 1500, axolotl: 1, octopus: 3, urchin: 0.5, coral: 3, clam: 0.4, penguin: 9, polar: 240, jaguar: 140, caiman: 140, anteater: 70, eagle: 26, owl: 14, monkey: 18, scorpion: 1.2, chameleon: 2, lizard: 0.3, fairy: 4, squirrel: 2, hedgehog: 5, mole: 0.5, crab: 2, parrot: 6, toucan: 5, sloth: 22, heron: 12, whale: 3000, duck: 6, vulture: 26, shark: 300, orca: 1600, turtle: 90, tortoise: 40, frog: 1.5, bat: 0.6, swallow: 0.6 };
const ALLIED = { gorilla: 'su familia', lion: 'la manada', wolf: 'la manada', boar: 'la piara', chicken: 'el gallo', pig: 'los otros cerdos', cerdoli: 'la piara', cow: 'las otras vacas', elephant: 'la familia', monkey: 'la tropa', penguin: 'los otros pingüinos', whale: 'las otras ballenas', orca: 'la familia' };

let G = null;
export const fightGrid = grid => { G = grid; };
// Para las pruebas: quién peleó con quién y cómo terminó.
const LOG = (globalThis.__sbFights ??= {});
const note = (key, f) => { const r = (LOG[key] ??= { n: 0, quit: 0, dead: 0, hurt: 0 }); r.n++; if (f) f(r); };

// ---- el luchador: un animal grande (número de entidad) o una criatura (objeto) ----
const isE = x => typeof x === 'number';
const idF = (w, x) => isE(x) ? w.get(x, 'Species')?.id : x.k;
function lifeF(w, x) {
  if (isE(x)) { const h = w.get(x, 'Health'); return h ? [h.hp, h.max] : [0, 1]; }
  const m = bodyOf(x); return [x.gone ? 0 : (x.vh ?? 1) * m, m];
}
const posF = (w, x) => isE(x) ? w.get(x, 'Position') : x;
const youngF = (w, x) => isE(x) ? lifeStage(w, x) === 'young' : !!x.young;
const sizeF = (w, x) => (isE(x) ? (w.get(x, 'Genes')?.size ?? 1) : (x.sz ?? 1)) * forceOf(w, x);   // lo grande que es y lo fuerte que salió
export const spurOf = (w, x) => (femF(w, x) ? 1 : DEFENSE[idF(w, x)]?.spur ?? 1);   // spur: cuánto más seguido da justo el macho
// La vida entera de una criatura chica: la de su especie por su aguante (world/mettle.js).
export const bodyOf = c => (BODY[c.k] ?? 10) * gritOf(null, c);
const mindF = (w, x) => isE(x) ? mindOf(w, x) : mindOfC(x);
const asleepF = (w, x) => isE(x) ? !!w.get(x, 'Brain')?.asleep : dozing(x);
const femF = (w, x) => isE(x) ? w.get(x, 'Sex')?.sex === 'F' : x.sex === 'F';
const hungerF = (w, x) => isE(x) ? (w.get(x, 'Needs')?.hunger ?? 1) : (x.vf ?? 1);
export const learnerF = (w, x) => isE(x) ? w.get(x, 'Brain') : x;   // dónde guarda lo que vive (el Brain, o la criatura misma)
const causeOf = id => FOODWEB[id]?.name?.toLowerCase() ?? id;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Lo lastiman: devuelve true si murió.
export function hurtF(w, x, dmg, cause) {
  if (!(dmg > 0)) return false;
  if (isE(x)) {
    const h = w.get(x, 'Health'); if (!h || h.hp <= 0) return false;
    h.hp -= dmg; h.cause = cause; return h.hp <= 0;
  }
  if (x.gone) return false;
  const m = bodyOf(x) * vigor(x.kr);
  x.vh = Math.max(0, (x.vh ?? 1) - dmg / m); x.hitBy = cause;
  if (x.vh <= 0.001) { die(x, cause); return x.gone; }
  return false;
}
// El veneno: a los grandes les sigue doliendo un rato (systems/needs.js lo va descontando); a las criaturas, de una.
const TOUGH = { hedgehog: 0.05, ratel: 0.1, meerkat: 0.25 };                              // a estos el veneno les hace muy poco
function poisonF(w, x, v, by = 'serpiente') {
  v *= TOUGH[idF(w, x)] ?? 1;
  if (!(v > 0)) return false;
  if (isE(x)) { const h = w.get(x, 'Health'); if (h) { h.venom = Math.round(((h.venom ?? 0) + v) * 10) / 10; h.venomBy = by; } return false; }
  return hurtF(w, x, v, by);
}
// Cuánto veneno le queda por sentir (para la ficha y lo que piensa).
export const venomOf = (w, e) => w.get(e, 'Health')?.venom ?? 0;

// Los suyos que están cerca, grandes y despiertos (los que pueden meterse en la pelea).
function kinNear(w, x, r) {
  const id = idF(w, x), p = posF(w, x), out = [];
  if (isE(x)) {
    for (const o of w.query('Species', 'Position', 'Health')) {
      if (o === x || !kindred(w.get(o, 'Species').id, id) || w.has(o, 'Carcass') || w.get(o, 'Brain')?.asleep || lifeStage(w, o) === 'young') continue;
      const q = w.get(o, 'Position');
      if (Math.abs(q.x - p.x) <= r && Math.abs(q.y - p.y) <= r) out.push(o);
    }
  } else for (const c of G?.critters ?? []) {
    if (c === x || c.k !== id || c.gone || c.young || dozing(c)) continue;
    if (Math.abs(c.x - p.x) <= r && Math.abs(c.y - p.y) <= r) out.push(c);
  }
  return out;
}
// ¿Es madre y tiene la cría cerca, o empolla? (pelea como sea)
function withYoung(w, x) {
  if (!femF(w, x)) return false;
  if (!isE(x)) return (G?.critters ?? []).some(c => c.mom === x && !c.gone);
  if (w.get(x, 'Brain')?.nest) return true;                              // la clueca pelea por sus huevos como por sus pollitos
  const p = posF(w, x);
  for (const o of w.query('Family', 'Position')) {
    if (w.get(o, 'Family').mother !== x || lifeStage(w, o) !== 'young') continue;
    const q = w.get(o, 'Position');
    if (Math.hypot(q.x - p.x, q.y - p.y) < 7) return true;
  }
  return false;
}

// Las ganas de meterse a defender a otro: el valiente sí, el nervioso menos; el que está herido o ya le tiene miedo a esa clase de animal, casi nunca. Lo decide cada uno.
function dares(w, q, foe, tick) {
  const m = mindF(w, q), [hp, max] = lifeF(w, q); return Math.max(0, 0.1 + 0.9 * m.bold - 0.35 * m.nervous - 0.7 * fearOf(learnerF(w, q), foe, tick) - 0.6 * (1 - hp / max));
}
// El atacado se defiende. att: el cazador; vic: el que quiere cazar. o.surprise: lo agarró de sorpresa (un salto, una
// picada, un cocodrilo que sale del agua): le cuesta reaccionar. o.retaliate: no lo querían cazar; le devuelve el golpe a la
// víbora que lo picó. Devuelve null si no peleó, o lo que pasó:
// { dmg, venom, quit (el cazador suelta y se va), dead (el cazador murió), allies }.
export function fightBack(w, rng, tick, att, vic, o = {}) {
  const vid = idF(w, vic), aid = idF(w, att), D = DEFENSE[vid];
  if (!D || !aid || (isE(vic) && w.has(vic, 'Person'))) return null;
  if (lifeF(w, vic)[0] <= 0 || lifeF(w, att)[0] <= 0) return null;
  const m = mindF(w, vic), young = youngF(w, vic), male = !young && !femF(w, vic), mom = !young && withYoung(w, vic);
  let will = young ? 0.12 : 0.3 + 0.5 * m.bold - 0.15 * m.nervous + (mom ? 0.35 : 0) + (o.cornered ? 0.2 : 0);
  if (asleepF(w, vic)) will *= 0.35;                                     // lo despertó el ataque: casi no tiene tiempo
  if (o.surprise) will *= 0.6;
  let cock = null;                                                       // el gallo que está al lado de la gallina o del pollito: si lo ve, y si se anima
  if (vid === 'chicken' && !male) for (const q of kinNear(w, vic, 2.2)) {
    if (femF(w, q) || youngF(w, q) || asleepF(w, q)) continue; const pa = posF(w, att), pq = posF(w, q);
    if ((!isE(att) || perceives(w, q, att, Math.hypot(pa.x - pq.x, pa.y - pq.y), pa)) && rng() < dares(w, q, aid, tick)) { cock = q; break; }
  }
  const own = rng() < Math.min(0.95, Math.max(0.03, will)); if (!own && cock == null) return null;
  let dmg = !own ? 0 : (male && D.male ? D.male : D.hit) * sizeF(w, vic) * (young ? 0.3 : 1) * (mom ? 1.3 : 1) * (0.6 + 0.8 * rng());
  if (own && o.pinned) dmg *= 0.5; else if (own) dmg += keen(rng, skillOf(w, vic) * (young ? 0.4 : 1), lifeF(w, vic)[1], lifeF(w, att)[1], 1, spurOf(w, vic));   // el espolonazo que da justo
  let allies = 0, champ = vic;
  if (own && D.ally && !young) for (const q of kinNear(w, vic, 4)) {           // los suyos se meten
    if (allies >= 4) break;
    if (rng() < D.ally) { allies++; dmg += D.hit * 0.7 * sizeF(w, q) * (0.6 + 0.8 * rng()); }
  }
  if (cock != null) { allies++; champ = cock; dmg += D.male * sizeF(w, cock) * (0.6 + 0.8 * rng()) + keen(rng, skillOf(w, cock), lifeF(w, cock)[1], lifeF(w, att)[1], 1, spurOf(w, cock)); w.get(cock, 'Brain').fight = { k: aid, at: tick, role: 'def', won: true }; }
  const venom = D.venom ? D.venom * sizeF(w, vic) * (young ? 0.4 : 1) : 0;
  const [hp0, max] = lifeF(w, att), cause = causeOf(vid);
  const dead = hurtF(w, att, dmg, cause) || poisonF(w, att, venom, cause);
  if (dead) feat(learnerF(w, champ), aid, lifeF(w, champ)[1], max);
  // ¿Sigue? Lo decide con su cabeza: cuánto le dolió para lo que tiene (el veneno también), cómo quedó y cuánta hambre tiene.
  const am = mindF(w, att), starving = hungerF(w, att) < 0.15, frac = (dmg + venom) / max, left = (hp0 - dmg - venom) / max;
  const quit = dead || left < (starving ? 0.25 : 0.45 + 0.15 * am.nervous) || frac * (1.5 - am.bold) > (starving ? 0.3 : 0.1);
  const did = allies && D.allyDid ? D.allyDid : allies ? `${D.did}, y ${ALLIED[vid] ?? 'los suyos'} también` : male && D.maleDid ? D.maleDid : D.did;
  const La = learnerF(w, att), Lv = learnerF(w, vic);
  if (La && !dead) {                                                     // aprende: le toma miedo a esa clase de animal (un golpecito no le enseña nada)
    if (frac >= 0.04 || venom) learnHurt(La, vid, Math.min(0.8, 0.05 + frac * 2.2 + (quit ? 0.1 : 0)), tick, !!venom, !o.retaliate);
    La.fight = { k: vid, at: tick, role: o.retaliate ? 'hit' : 'att', quit, did, venom: venom > 0 || undefined };
  }
  if (Lv) {
    Lv.fight = { k: aid, at: tick, role: o.retaliate ? 'stomp' : 'def', won: quit, allies: allies || undefined };
    if (quit && !young) { if (isE(vic)) driftE(w, vic, 'bold', 0.02, 'se defendió y lo hizo huir', tick); else driftC(vic, 'bold', 0.02, 'se defendió y lo hizo huir', tick); }
  }
  const pv = posF(w, vic), pa = posF(w, att);
  if (dead) floatText(pa.x, pa.y - 1.2, `¡${cap(aName(aid))} murió peleando con ${aName(vid)}!`, '#ffd890');
  else if (quit) { floatText(pv.x, pv.y - 1.3, venom ? '¡Lo picó!' : allies ? '¡Lo corrieron entre todos!' : '¡Se defendió!', '#ffb070'); floatText(pa.x, pa.y - 0.9, 'Se va herido', '#c8c8c8'); }
  else if (rng() < 0.3) floatText(pv.x, pv.y - 1.3, '¡Se defiende!', '#ffb070');
  note(o.retaliate ? `devolvió:${vid}>${aid}` : `${aid}>${vid}`, r => { if (quit) r.quit++; if (dead) r.dead++; r.hurt = Math.round((r.hurt + frac) * 100) / 100; });
  return { dmg, venom, quit, dead, allies };
}

// Otro cazador (un zorro para el lobo, un lobo para el oso, una serpiente para el zorro) no es comida de todos los días: se
// defiende, muerde, y además se cuida. Lo intenta solo si tiene mucha hambre (o si se le cruza indefenso: para eso está
// la pelea). Así pasa en la naturaleza: los lobos casi nunca comen zorros; los ahuyentan.
export const risky = id => (FOODWEB[id]?.level ?? 0) >= 3;
export const RISKY_HUNGER = 0.35;
// ¿Le tiene miedo a esa presa? Si lo lastimó una de esas hace poco, ni la busca (salvo muerto de hambre); si el miedo es
// poco, la deja para lo último (la distancia, multiplicada).
export const SHUN = 0.45;
export const shunned = (L, id, tick, starving) => !starving && fearOf(L, id, tick) > SHUN;
export const fearCost = (L, id, tick) => 1 + 2.5 * fearOf(L, id, tick);
// La que dejó pasar por miedo (para lo que piensa).
export function passedBy(L, id, tick) { if (L && (!L.passed || tick - L.passed.at > 60)) L.passed = { k: id, at: tick }; }

// Un animal que no es su cazador pero que ya lo lastimó (una víbora, un jabalí): si lo ve, se aparta como de un cazador.
// Con mucha hambre, el hambre puede más que el miedo.
export function learnedThreat(w, e, o, tick) {
  const b = w.get(e, 'Brain');
  if (!b?.learn?.fear || w.has(e, 'Person')) return false;
  const id = w.get(o, 'Species')?.id, D = DEFENSE[id];
  if (!D || fearOf(b, id, tick) < 0.5 || (w.get(e, 'Needs')?.hunger ?? 1) < 0.15 || lifeStage(w, o) === 'young' || w.has(o, 'Carcass')) return false;
  return (D.hit + (D.venom ?? 0)) / (w.get(e, 'Health')?.max ?? 50) > 0.06;
}

// ---- la víbora pica al que la pisa o la molesta (cada 10 ticks, desde systems/ai.js) ----
export const HUGE = new Set(['sobek', 'aracne', 'lobizon', 'engendro', 'socavon', 'encono', 'raigon', 'amasijo', 'atomo', 'coloso', 'bigfoot', 'elephant', 'gorilla', 'cow', 'moose', 'unicorn', 'bear', 'lion']);
// Al chico que le pasa al lado y no la molesta casi nunca lo muerde: el veneno le cuesta días juntarlo y lo guarda para cazar o para el que la puede
// aplastar. La víbora cornuda se refriega las escamas, que suenan como una sierra, y el otro se aparta. A la suricata que la rodea sí le tira.
export const SLIGHT = new Set(['chicken', 'rabbit', 'mouse', 'meerkat']);
const bothers = (w, o, id) => !SLIGHT.has(id) || w.get(o, 'Brain')?.job?.type === 'Mob';
export const GROUND = new Set(['seal', 'leopard', 'seaotter', 'penguin', 'polar', 'jaguar', 'anteater', 'monkey', 'caiman', 'sloth']);
export function snakeGuard(w, rng, tick) {
  if (tick % 10) return;
  let snakes = null;
  for (const e of kinds(w, 'VENOMOUS', k => VENOMOUS.has(k), 'Position', 'Brain')) {
    if (w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain');
    if (b.asleep || b.inDen || b.buried) continue;                       // la enterrada confía en que no la ven: solo reacciona si la pisan (ai/trodden.js)
    (snakes ??= []).push(e);
  }
  if (!snakes) return;
  let ground = null;                                                     // las criaturas que andan por el suelo
  for (const c of G?.critters ?? []) if (GROUND.has(c.k) && !c.gone && (c.z ?? 0) < 0.3 && !dozing(c)) (ground ??= []).push(c);
  for (const s of snakes) {
    const p = w.get(s, 'Position'), sm = mindOf(w, s), sid = w.get(s, 'Species').id, prey = SPECIES[sid].prey ?? [];
    // Siente temblar el suelo: a algo tan enorme no lo muerde, se corre antes de que le pase por encima.
    const huge = kinds(w, 'HUGE', k => HUGE.has(k), 'Position', 'Mover', 'Health'); let big = null, bd = 2.6;
    for (const o of huge) { if (w.has(o, 'Carcass') || !w.get(o, 'Mover').path?.length) continue; const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; big = q; } }
    if (big) { const b = w.get(s, 'Brain'); if (!b.retreat && rng() < 0.6) { b.retreat = { x: big.x, y: big.y, until: tick + 70 }; b.nextThink = tick; } if (rng() < 0.85) continue; }
    for (const o of w.query('Species', 'Position', 'Mover', 'Health')) {
      if (o === s) continue;
      const q = w.get(o, 'Position');
      if (Math.abs(q.x - p.x) > 1.1 || Math.abs(q.y - p.y) > 1.1) continue;
      const id = w.get(o, 'Species').id, mv = w.get(o, 'Mover');
      if (isSnake(id) || prey.includes(id) || ((SPECIES[sid].preyYoung ?? []).includes(id) && lifeStage(w, o) === 'young') || w.has(o, 'Person') || w.has(o, 'Carcass') || w.get(o, 'Livestock')?.penned || w.get(o, 'Brain')?.asleep || !mv.path?.length) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y), saw = w.get(o, 'Brain') && perceives(w, o, s, d, p);
      if (rng() >= 0.06 * (0.6 + sm.nervous) * (mv.run ? 1.5 : 1) * (saw ? 0.3 : 1) * (bothers(w, o, id) ? 1 : 0.1)) continue;
      stepBite(w, rng, tick, s, o, q);
    }
    for (const c of ground ?? []) {
      if (c.gone || Math.abs(c.x - p.x) > 1.1 || Math.abs(c.y - p.y) > 1.1) continue;
      if (c.k === 'caiman' && c.s !== 'bask' && c.s !== 'trek' && c.s !== 'nest') continue;   // en el agua no la pisa
      if (rng() >= 0.05 * (0.6 + sm.nervous)) continue;
      stepBite(w, rng, tick, s, c, c);
    }
  }
}
export function stepBite(w, rng, tick, s, o, q, trod = false) {                // trod: la pisó de verdad (ai/trodden.js)
  const id = idF(w, o), size = sizeF(w, s), kind = w.get(s, 'Species').id, D = DEFENSE[kind], by = SPECIES[kind].name.toLowerCase();
  const dead = hurtF(w, o, D.hit * size, by) || poisonF(w, o, (D.venom ?? 0) * size, by);
  const L = learnerF(w, o), sp = w.get(s, 'Position');
  if (L && !dead) {
    learnHurt(L, kind, 0.55, tick, true);
    L.fight = { k: kind, at: tick, role: 'stepped' };
    remember(L, 'danger', Math.floor(sp.x), Math.floor(sp.y), tick, 1.2, kind);
    if (isE(o) && !w.has(o, 'Person')) { L.retreat = { x: sp.x, y: sp.y, until: tick + 120 }; L.nextThink = tick; }   // pega un salto y se aleja
  }
  const sb = w.get(s, 'Brain'); if (sb && !trod) sb.fight = { k: id, at: tick, role: 'warn' };
  floatText(q.x, q.y - 1.1, dead ? `¡${cap(biterName(by))} mató ${aName(id).replace(/^un /, 'a un ').replace(/^una /, 'a una ')}!` : `¡Lo ${D.venom ? 'picó' : 'mordió'} ${biterName(by)}!`, '#c8e07a');
  note(`pisó:${id}`, r => { if (dead) r.dead++; });
  // El grande y valiente a veces le devuelve el golpe (un zarpazo, una pisada): la víbora también se juega la vida.
  if (!dead && rng() < 0.12 * mindF(w, o).bold) {
    fightBack(w, rng, tick, s, o, { cornered: true, retaliate: true });
  }
}

// El escorpión que pisaron: pica y duele un buen rato. No mata a uno sano, por más chico que sea (nunca le saca más de un quinto de su vida).
export function stepSting(w, rng, tick, s, o) {
  const id = idF(w, o), D = DEFENSE.scorpion, max = lifeF(w, o)[1], v = Math.min(D.venom * (s.sz ?? 1), max * 0.2);
  if (hurtF(w, o, Math.min(D.hit, max * 0.02), 'escorpión') || poisonF(w, o, v, 'escorpión')) return;
  const L = learnerF(w, o);
  learnHurt(L, 'scorpion', 0.4, tick, true); remember(L, 'danger', Math.floor(s.x), Math.floor(s.y), tick, 0.5, 'scorpion');
  if (!w.has(o, 'Person')) { L.fight = { k: 'scorpion', at: tick, role: 'stepped' }; L.retreat = { x: s.x, y: s.y, until: tick + 80 }; }
  s.fight = { k: id, at: tick, role: 'warn' };
  note(`pisó:${id}`);
  if (rng() < 0.12 && hurtF(w, s, 0.9, FOODWEB[id]?.name?.toLowerCase() ?? 'pisado')) return;   // a veces el pisotón lo alcanza
}

// ---- lo que piensa después de una pelea (inner.js: thoughtE y thoughtC) ----
const g = (fem, m, f) => fem ? f : m;
// calm: está tranquilo (paseando, descansando): también le viene a la cabeza la presa que dejó pasar por miedo.
export function fightThought(L, tick, fem, venom = 0, calm = false, by = 'serpiente') {
  if (venom > 0.5) return `Me picó ${biterName(by)}: me duele todo el cuerpo. Me quedo ${g(fem, 'quieto', 'quieta')} hasta que se me pase.`;
  const f = L?.fight;
  if (!f || tick - f.at > 300) {
    const p = L?.passed, la = /^una /.test(aName(p?.k ?? '')) ? 'la' : 'lo';
    return calm && p && tick - p.at < 120 ? `Vi ${aName(p.k)}, pero ${kindsName(p.k)} ${VENOMOUS.has(p.k) || p.k === 'scorpion' ? 'pican' : 'se defienden fuerte'}: ${la} dejo pasar.` : null;
  }
  const k = aName(f.k), K = cap(k), them = kindsName(f.k);
  switch (f.role) {
    case 'att': return f.quit
      ? `¡${K} se defendió: ${f.did}! Me voy ${g(fem, 'herido', 'herida')}. Con ${them} no me meto más, salvo que me esté muriendo de hambre.`
      : `¡${K} se defiende: ${f.did}! Pero no ${/^una /.test(k) ? 'la' : 'lo'} suelto.`;
    case 'def': return f.won ? `¡${K} me quiso cazar y ${f.allies ? 'entre todos lo hicimos huir' : 'lo hice huir'}!` : null;
    case 'stepped': return f.k === 'scorpion' ? `¡Me picó un escorpión que no vi en la arena! Ahora miro dónde piso.` : `¡Me ${VENOMOUS.has(f.k) ? 'picó' : 'mordió'} ${aName(f.k)} que no vi! Ahora, si veo una, me aparto.`;
    case 'trod': case 'trod-warn': case 'trod-flee': case 'trod-still': case 'quake-flee': case 'quake-still': return trodSay(f, k);
    case 'warn': return `${K} casi me pisa: le piqué para que se fuera.`;
    case 'hit': return `¡${K} me pisó y ${f.did}! Me voy a esconder.`;
    case 'stomp': return `¡Me picó ${k}, pero me di vuelta y ${f.won ? 'la eché' : 'le devolví el golpe'}!`;
    case 'yield': return `Me planté frente a ${k}, pero ${/^una /.test(k) ? 'esa' : 'ese'} es más fuerte que yo: se la dejo.`;
    case 'beaten': return `¡${K} me ganó la pelea por la comida! Me voy ${g(fem, 'herido', 'herida')} a buscar otra cosa.`;
    case 'robbed': return `¡${K} me quitó la presa! Me voy antes de que me lastime.`;
    case 'took': return `Eché a ${k} de la presa: ahora como yo.`;
    case 'kept': return `${K} me quiso sacar la comida${f.blows ? ' y nos peleamos' : ''}: ${/^una /.test(k) ? 'la' : 'lo'} eché. Esto es mío.`;
    case 'scraps': return `${K} ya se llenó y se fue: ahora me tocan las sobras.`;
  }
  return null;
}
