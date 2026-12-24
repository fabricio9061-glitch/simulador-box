// Peleas. Cuando un cazador ataca a un animal que sabe defenderse —un jabalí con los colmillos, una víbora, un lobo con su
// manada, un búho con las garras, un oso hormiguero parado en dos patas—, el atacado se da vuelta y pelea. Cada uno decide
// con su propia cabeza: el valiente y la madre con cría pelean más; el chico, el miedoso o el que lo agarraron dormido,
// menos. Los suyos que andan cerca y despiertos lo ayudan (la manada de lobos, la piara de jabalíes, la tropa de monos).
// El cazador también decide: si le dolió mucho para lo que tiene (o lo picó una víbora) suelta la presa y se va herido; si
// se está muriendo de hambre, aguanta más. Y aprende (ai/learning.js): le toma miedo a esa clase de animal y no lo vuelve
// a buscar por un tiempo, salvo muerto de hambre. El atacado que lo hizo huir se anima un poco más.
// La víbora, además, pica a cualquiera que la pise o la moleste aunque no la quiera comer (un oso, un ciervo, un lobo, un
// jaguar): el veneno le sigue doliendo un rato y el que lo vivió, si después ve una, se aparta.
// En la carroña también se pelea: el más fuerte (el oso, o la manada de lobos si son varios) echa al otro.
//
// Sirve igual para los animales grandes (entidades) y para las criaturas (grid.critters): la vida de todos se mide con la
// misma vara (un lobo tiene 80).
import { SPECIES } from '../data/species.js';
import { FOODWEB } from '../data/foodweb.js';
import { floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, remember, aName, perceives } from './mind.js';
import { mindOfC, die, dozing } from '../world/critter-mind.js';
import { learnFear, fearOf, learnHurt, kindsName } from './learning.js';
import { driftE, driftC } from './inner.js';

// Cómo se defiende cada uno: daño por golpe (en vida: un lobo tiene 80), qué le hace al que lo ataca (did) y cuánto lo
// ayudan los suyos (ally: la chance de que cada uno de los que están cerca se meta). male: el macho pega más fuerte.
export const DEFENSE = {
  wolf: { hit: 11, did: 'me mordió', ally: 0.6 },
  fox: { hit: 5, did: 'me mordió' },
  bear: { hit: 26, did: 'me dio un zarpazo' },
  snake: { hit: 3, did: 'me picó', venom: 14 },
  boar: { hit: 13, did: 'me clavó los colmillos', ally: 0.5 },
  pig: { hit: 6, did: 'me mordió', ally: 0.4, male: 10, maleDid: 'me clavó los colmillos' },   // el cerdo que se hace salvaje echa colmillos
  cow: { hit: 8, did: 'me embistió', ally: 0.4 },
  deer: { hit: 6, did: 'me pateó', male: 11, maleDid: 'me embistió con las astas' },
  goat: { hit: 4, did: 'me dio con los cuernos', male: 6 },
  sheep: { hit: 2.5, did: 'me topó', male: 4 },
  rabbit: { hit: 0.6, did: 'me pateó' },
  mouse: { hit: 0.3, did: 'me mordió' },
  chicken: { hit: 0.3, did: 'me picoteó', male: 0.8, maleDid: 'me atacó con los espolones' },
  jaguar: { hit: 28, did: 'me dio un zarpazo' },
  caiman: { hit: 20, did: 'me mordió' },
  anteater: { hit: 16, did: 'se paró en dos patas y me clavó las garras' },
  eagle: { hit: 5, did: 'me clavó las garras' },
  owl: { hit: 4, did: 'me clavó las garras' },
  monkey: { hit: 2, did: 'me mordió', ally: 0.7, allyDid: 'la tropa me corrió a los gritos y a los mordiscos' },
  crab: { hit: 0.6, did: 'me apretó con la pinza' },
  heron: { hit: 2, did: 'me tiró picotazos' },
  whale: { hit: 60, did: 'me dio un coletazo', ally: 0.5 },
  vulture: { hit: 2, did: 'me picoteó' },
  shark: { hit: 40, did: 'me mordió' },
};
// La vida de las criaturas, con la misma vara.
export const BODY = { jaguar: 140, caiman: 140, anteater: 70, eagle: 26, owl: 14, monkey: 18, crab: 2, heron: 12, whale: 3000, duck: 6, vulture: 26, shark: 300, turtle: 90, tortoise: 40, frog: 1.5, bat: 0.6, swallow: 0.6 };
const ALLIED = { wolf: 'la manada', boar: 'la piara', pig: 'los otros cerdos', cow: 'las otras vacas', monkey: 'la tropa', whale: 'las otras ballenas' };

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
  const m = BODY[x.k] ?? 10; return [x.gone ? 0 : (x.vh ?? 1) * m, m];
}
const posF = (w, x) => isE(x) ? w.get(x, 'Position') : x;
const youngF = (w, x) => isE(x) ? lifeStage(w, x) === 'young' : !!x.young;
const sizeF = (w, x) => isE(x) ? (w.get(x, 'Genes')?.size ?? 1) : (x.sz ?? 1);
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
  const m = BODY[x.k] ?? 10;
  x.vh = Math.max(0, (x.vh ?? 1) - dmg / m); x.hitBy = cause;
  if (x.vh <= 0.001) { die(x, cause); return true; }
  return false;
}
// El veneno: a los grandes les sigue doliendo un rato (systems/needs.js lo va descontando); a las criaturas, de una.
function poisonF(w, x, v) {
  if (!(v > 0)) return false;
  if (isE(x)) { const h = w.get(x, 'Health'); if (h) h.venom = Math.round(((h.venom ?? 0) + v) * 10) / 10; return false; }
  return hurtF(w, x, v, 'serpiente');
}
// Cuánto veneno le queda por sentir (para la ficha y lo que piensa).
export const venomOf = (w, e) => w.get(e, 'Health')?.venom ?? 0;

// Los suyos que están cerca, grandes y despiertos (los que pueden meterse en la pelea).
function kinNear(w, x, r) {
  const id = idF(w, x), p = posF(w, x), out = [];
  if (isE(x)) {
    for (const o of w.query('Species', 'Position', 'Health')) {
      if (o === x || w.get(o, 'Species').id !== id || w.has(o, 'Carcass') || w.get(o, 'Brain')?.asleep || lifeStage(w, o) === 'young') continue;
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
  if (rng() >= Math.min(0.95, Math.max(0.03, will))) return null;
  let dmg = (male && D.male ? D.male : D.hit) * sizeF(w, vic) * (young ? 0.3 : 1) * (mom ? 1.3 : 1) * (0.6 + 0.8 * rng());
  let allies = 0;
  if (D.ally && !young) for (const q of kinNear(w, vic, 4)) {           // los suyos se meten
    if (allies >= 4) break;
    if (rng() < D.ally) { allies++; dmg += D.hit * 0.7 * sizeF(w, q) * (0.6 + 0.8 * rng()); }
  }
  const venom = D.venom ? D.venom * sizeF(w, vic) * (young ? 0.4 : 1) : 0;
  const [hp0, max] = lifeF(w, att), cause = causeOf(vid);
  const dead = hurtF(w, att, dmg, cause) || poisonF(w, att, venom);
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
const GROUND = new Set(['jaguar', 'anteater', 'monkey', 'caiman']);
export function snakeGuard(w, rng, tick) {
  if (tick % 10) return;
  let snakes = null;
  for (const e of w.query('Species', 'Position', 'Brain')) {
    if (w.get(e, 'Species').id !== 'snake' || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain');
    if (b.asleep || b.inDen || b.hibernating) continue;
    (snakes ??= []).push(e);
  }
  if (!snakes) return;
  const prey = SPECIES.snake.prey ?? [];
  let ground = null;                                                     // las criaturas que andan por el suelo
  for (const c of G?.critters ?? []) if (GROUND.has(c.k) && !c.gone && (c.z ?? 0) < 0.3 && !dozing(c)) (ground ??= []).push(c);
  for (const s of snakes) {
    const p = w.get(s, 'Position'), sm = mindOf(w, s);
    for (const o of w.query('Species', 'Position', 'Mover', 'Health')) {
      if (o === s) continue;
      const q = w.get(o, 'Position');
      if (Math.abs(q.x - p.x) > 1.1 || Math.abs(q.y - p.y) > 1.1) continue;
      const id = w.get(o, 'Species').id, mv = w.get(o, 'Mover');
      if (id === 'snake' || prey.includes(id) || ((SPECIES.snake.preyYoung ?? []).includes(id) && lifeStage(w, o) === 'young') || w.has(o, 'Person') || w.has(o, 'Carcass') || w.get(o, 'Livestock')?.penned || w.get(o, 'Brain')?.asleep || !mv.path?.length) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y), saw = w.get(o, 'Brain') && perceives(w, o, s, d, p);
      if (rng() >= 0.06 * (0.6 + sm.nervous) * (mv.run ? 1.5 : 1) * (saw ? 0.3 : 1)) continue;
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
function stepBite(w, rng, tick, s, o, q) {
  const id = idF(w, o), size = sizeF(w, s), D = DEFENSE.snake;
  const dead = hurtF(w, o, D.hit * size, 'serpiente') || poisonF(w, o, D.venom * size);
  const L = learnerF(w, o), sp = w.get(s, 'Position');
  if (L && !dead) {
    learnHurt(L, 'snake', 0.55, tick, true);
    L.fight = { k: 'snake', at: tick, role: 'stepped' };
    remember(L, 'danger', Math.floor(sp.x), Math.floor(sp.y), tick, 1.2, 'snake');
    if (isE(o)) { const b = w.get(o, 'Brain'); if (b) b.retreat = { x: sp.x, y: sp.y, until: tick + 120 }; }   // pega un salto y se aleja
  }
  const sb = w.get(s, 'Brain'); if (sb) sb.fight = { k: id, at: tick, role: 'warn' };
  floatText(q.x, q.y - 1.1, dead ? `¡Una serpiente mató ${aName(id).replace(/^un /, 'a un ').replace(/^una /, 'a una ')}!` : '¡Lo picó una serpiente!', '#c8e07a');
  note(`pisó:${id}`, r => { if (dead) r.dead++; });
  // El grande y valiente a veces le devuelve el golpe (un zarpazo, una pisada): la víbora también se juega la vida.
  if (!dead && rng() < 0.35 * mindF(w, o).bold) {
    fightBack(w, rng, tick, s, o, { cornered: true, retaliate: true });
  }
}

// ---- en la carroña: el más fuerte se la queda (desde el trabajo de cazar, animal-jobs.js) ----
const SCAVS = new Set(['wolf', 'fox', 'bear']);
// Cuánto impone: su fuerza, cómo está de salud, su tamaño y cuántos de los suyos lo acompañan comiendo.
function clout(w, e, t) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id], h = w.get(e, 'Health'), p = w.get(e, 'Position');
  let n = 1;
  for (const o of w.query('Brain', 'Species', 'Position')) {
    if (o === e || w.get(o, 'Species').id !== id || w.get(o, 'Brain').job?.target !== t) continue;
    const q = w.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 4) n++;
  }
  return ((sp.attack ?? 0) + (DEFENSE[id]?.hit ?? 0)) * (w.get(e, 'Genes')?.size ?? 1) * Math.max(0.2, h.hp / h.max) * Math.sqrt(h.max / 50) * (1 + 0.8 * (n - 1)) * (0.7 + 0.6 * mindOf(w, e).bold);
}
// Llegó a comer y hay otro cazador (de otra especie) comiendo lo mismo. Devuelve 'FAIL' si se va, 'DONE' si murió en la
// pelea, o null si se queda (echó al otro o comparten).
export function carcassRival(w, rng, tick, e, t, q) {
  const me = w.get(e, 'Species').id;
  if (!SCAVS.has(me)) return null;
  let foe = null, fd = 2.5;
  for (const o of w.query('Brain', 'Species', 'Position')) {
    if (o === e) continue;
    const id = w.get(o, 'Species').id;
    if (id === me || !SCAVS.has(id) || w.get(o, 'Brain').job?.type !== 'Hunt' || w.get(o, 'Brain').job.target !== t) continue;
    const p = w.get(o, 'Position'), d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d < fd) { fd = d; foe = o; }
  }
  if (foe == null) return null;
  const fid = w.get(foe, 'Species').id, b = w.get(e, 'Brain'), fb = w.get(foe, 'Brain');
  const mine = clout(w, e, t), theirs = clout(w, foe, t), starving = (w.get(e, 'Needs')?.hunger ?? 1) < 0.15;
  const away = (B, x, y, k, role) => { B.retreat = { x, y, until: tick + 200 }; (B.cooldown ??= {}).Hunt = tick + 300; B.fight = { k, at: tick, role }; };
  if (theirs > mine * 1.25 && !starving) {                               // el otro es más fuerte: se va sin pelear
    away(b, q.x, q.y, fid, 'yield'); learnFear(b, fid, 0.08, tick);
    note(`carroña:${me}<${fid}`);
    return 'FAIL';
  }
  if (mine > theirs * 1.25 || (starving && mine > theirs * 0.8)) {      // lo echa: el otro se defiende un poco y se va
    const r = fightBack(w, rng, tick, e, foe, {});
    if (r?.dead) return 'DONE';
    if (r?.quit) { away(b, q.x, q.y, fid, 'att'); note(`carroña:${me}<${fid}`); return 'FAIL'; }
    away(fb, q.x, q.y, me, 'robbed'); learnFear(fb, me, 0.1, tick);
    b.fight = { k: fid, at: tick, role: 'took' };
    const p = w.get(foe, 'Position'); floatText(p.x, p.y - 1.2, `¡${cap(aName(me))} le quitó la presa!`, '#ffd890');
    note(`carroña:${me}>${fid}`);
  }
  return null;
}

// ---- lo que piensa después de una pelea (inner.js: thoughtE y thoughtC) ----
const g = (fem, m, f) => fem ? f : m;
// calm: está tranquilo (paseando, descansando): también le viene a la cabeza la presa que dejó pasar por miedo.
export function fightThought(L, tick, fem, venom = 0, calm = false) {
  if (venom > 0.5) return `Me picó una serpiente: me duele todo el cuerpo. Me quedo ${g(fem, 'quieto', 'quieta')} hasta que se me pase.`;
  const f = L?.fight;
  if (!f || tick - f.at > 300) {
    const p = L?.passed, la = /^una /.test(aName(p?.k ?? '')) ? 'la' : 'lo';
    return calm && p && tick - p.at < 120 ? `Vi ${aName(p.k)}, pero ${kindsName(p.k)} ${p.k === 'snake' ? 'pican' : 'se defienden fuerte'}: ${la} dejo pasar.` : null;
  }
  const k = aName(f.k), K = cap(k), them = kindsName(f.k);
  switch (f.role) {
    case 'att': return f.quit
      ? `¡${K} se defendió: ${f.did}! Me voy ${g(fem, 'herido', 'herida')}. Con ${them} no me meto más, salvo que me esté muriendo de hambre.`
      : `¡${K} se defiende: ${f.did}! Pero no ${/^una /.test(k) ? 'la' : 'lo'} suelto.`;
    case 'def': return f.won ? `¡${K} me quiso cazar y ${f.allies ? 'entre todos lo hicimos huir' : 'lo hice huir'}!` : null;
    case 'stepped': return `¡Me picó una serpiente que no vi entre el pasto! Ahora, si veo una, me aparto.`;
    case 'warn': return `${K} casi me pisa: le piqué para que se fuera.`;
    case 'hit': return `¡${K} me pisó y ${f.did}! Me voy a esconder.`;
    case 'stomp': return `¡Me picó una serpiente, pero me di vuelta y ${f.won ? 'la eché' : 'le devolví el golpe'}!`;
    case 'yield': return `Hay ${k} comiendo esa presa y es más fuerte que yo: me voy.`;
    case 'robbed': return `¡${K} me quitó la presa! Me voy antes de que me lastime.`;
    case 'took': return `Eché a ${k} de la presa: ahora como yo.`;
  }
  return null;
}
