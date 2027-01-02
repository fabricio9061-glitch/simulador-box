// El olfato de cada uno. Cada criatura (animales grandes, aldeanos, criaturas chicas, peces e insectos) deja su olor
// (world/scent.js) y cada una que tiene nariz huele lo que le llega con el viento, con su propio olfato:
// · Olfato por especie: el oso, el lobo, el jabalí, el zorro y el oso hormiguero huelen muchísimo; el ciervo y el conejo
//   bastante; las aves casi nada, salvo el buitre, que huele la carroña desde muy lejos; los aldeanos, poco. Bajo el agua
//   el olor de la tierra no llega.
// · Lo que huele lo entiende según quién es: el olor de un cazador que lo come (o que aprendió a temer) le da miedo; el de
//   una presa, ganas de seguirlo si tiene hambre; la carroña, al que come carroña; el humo, a todos. Reconoce el olor de
//   su madre, sus crías y su pareja, y el de un rival que marcó la zona.
// · En la mente: queda como un recuerdo más ("Olió un jaguar hacia el norte"), aunque no lo haya visto.
// · Con eso actúa: la presa que huele a su cazador se pone alerta mirando hacia el viento (o se esconde); el cazador con
//   hambre sigue el rastro de gotita en gotita, de lo viejo a lo fresco, hasta tener la presa a la vista (ai/jobs: Track).
// · En el cuerpo: levanta el hocico al aire hacia donde viene el olor; siguiendo un rastro, va con la nariz al suelo.
import { SPECIES } from '../data/species.js';
import { cada } from '../data/snake-kinds.js?v=952';
import { FOODWEB, FISH_ID } from '../data/foodweb.js';
import { remember, strength, aName, OTHER, alarmFresh, mindOf } from './mind.js';
import { fearOf } from './learning.js';
import { lifeStage } from '../entities/spawn.js';
import { EASY, easeOf, smeltQuiet } from './at-ease.js';
import { deposit, smellAround, windAt, dirWord, initScent, scentReady, scentWeather, BODY, MARK, CARRION, SMOKE, NEST, HEAT } from '../world/scent.js';
import { inHeat } from '../systems/reproduction.js';
import { crossable } from '../data/cerdoli.js';
import { attend } from '../world/critter-mind.js';
import { smellAir } from './body.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { TERRITORY, NEST_ZONE, noteMark } from './territory.js';
import { faceOf, KEEPER, KNOWN, lyingLow, smeltAgain } from './ethology.js';
import { samePride } from './pride.js';

// Hasta dónde huele (casillas, con un olor fuerte y sin viento). 0: no huele (o no le sirve).
export const NOSE = { camazotz: 14, dragon: 9,
  dog: 14, cat: 8, meerkat: 8, ratel: 13, otter: 11, aardvark: 15, bear: 14, wolf: 13, lion: 13, boar: 11, fox: 11, pig: 9, cerdoli: 10, deer: 9, moose: 13, unicorn: 12, gorilla: 6, sobek: 13, socavon: 5, encono: 6, raigon: 3, amasijo: 8, engendro: 4, lobizon: 16, aracne: 3, atomo: 9, coloso: 14, bigfoot: 13, goat: 7, snake: 6, ...cada(6), rabbit: 6, mouse: 6, cow: 6, elephant: 18, sheep: 6, chicken: 1.5, human: 2.5,
  parrot: 1, toucan: 1.2, sloth: 3, seal: 7, leopard: 7, seaotter: 4, kraken: 0.2, axolotl: 1, octopus: 0.6, urchin: 0.3, coral: 0.3, clam: 0.3, penguin: 6, polar: 9, anteater: 10, jaguar: 8, caiman: 6, monkey: 3, scorpion: 1, chameleon: 0.6, lizard: 0.4, fairy: 2, squirrel: 2, hedgehog: 2.5, mole: 1, crab: 3, turtle: 2.5, tortoise: 4, bat: 2, duck: 1.5, frog: 1.2, heron: 1.2, owl: 1, eagle: 1, swallow: 1, vulture: 18, whale: 0.1, orca: 0.1,
};
const ONLY = { vulture: [CARRION, SMOKE] };                              // el buitre: la carroña (y el humo)
const WORDS = [[16, 'huele muchísimo'], [10, 'huele muy bien'], [6, 'huele bien'], [2.5, 'huele poco'], [0.1, 'casi no huele']];
export const noseWord = r => (WORDS.find(([v]) => r >= v) ?? [0, 'no huele'])[1];

// Qué tan fuerte es su olor (los grandes huelen más fuerte).
const CRIT_S = { camazotz: 1, dragon: 1.6, polar: 1, seal: 0.5, leopard: 0.7, seaotter: 0.35, kraken: 0.1, axolotl: 0.1, octopus: 0.1, urchin: 0.05, coral: 0.02, clam: 0.05, penguin: 0.3, parrot: 0.4, toucan: 0.4, sloth: 0.35, scorpion: 0.15, chameleon: 0.15, lizard: 0.1, fairy: 0.1, squirrel: 0.3, hedgehog: 0.3, mole: 0.35, crab: 0.35, frog: 0.35, duck: 0.45, monkey: 0.6, jaguar: 0.85, anteater: 0.7, turtle: 0.5, tortoise: 0.3, caiman: 0.8, owl: 0.45, eagle: 0.5, vulture: 0.5,
  heron: 0.45, swallow: 0.25, bat: 0.3, pfish: 0.3, tadpole: 0.12, shark: 0.6, orca: 0.8, stranded: 0.5, whale: 0.9, krill: 0.04 };
const BUG_S = { ant: 0.22, termite: 0.18, bee: 0.12, butterfly: 0.1, fly: 0.1, mosquito: 0.04, wriggler: 0.03, hopper: 0.12, cricket: 0.12, caterpillar: 0.12, maggot: 0.05, beetle: 0.08, spider: 0.08, dragonfly: 0.08, nymph: 0.05, isoca: 0.06, worm: 0.06, torito: 0.1 };
// Los que marcan su territorio (orina, raspones en los árboles): olor fuerte que dura días.
const MARKERS = new Set(['dragon', 'lion', 'ratel', 'polar', 'wolf', 'fox', 'bear', 'jaguar', 'boar', 'cerdoli']);
// Las aves y los murciélagos en el aire no dejan rastro en el suelo.
const GROUNDED = new Set(['walk', 'eat', 'sit', 'idle', 'nest', 'wade', 'dabble', 'swim', 'forage', 'rest', 'sleep', 'brood', 'pick', 'float', 'go', 'graze', 'crawl', 'dig', 'hole', 'bask', 'stalk', 'play', 'climb', 'under', 'beached']);
const FLYERS = new Set(['camazotz', 'dragon', 'parrot', 'fairy', 'toucan', 'owl', 'eagle', 'vulture', 'swallow', 'bat', 'heron', 'duck']);

// La especie de una criatura para la cadena alimentaria (un pez del lago es "carpa" o "trucha").
export const foodKind = c => c.k === 'pfish' ? FISH_ID[c.sp] ?? 'carpa' : c.k === 'stranded' ? (c.src?.k === 'shark' ? 'shark' : 'sardina') : c.k;

// ---- qué es para él cada olor ----
// 1 su cazador · 2 su comida · 3 carroña que come · 4 humo · 0 nada.
const REL = new Map();
const NO_TRAIL = new Set(['fox', 'cat', 'bear']);                         // al bicho lo agarran cuando lo ven (ai/small-fare.js): nadie rastrea una hormiga
function relOf(me, k, t) {
  if (t === SMOKE) return 4;
  let m = REL.get(me);
  if (!m) REL.set(me, m = new Map());
  const key = k + '|' + t;
  let r = m.get(key);
  if (r != null) return r;
  const eats = FOODWEB[me]?.eats ?? [];
  if (t === CARRION) r = eats.includes('carroña') ? 3 : 0;
  else if (t === NEST) r = eats.includes('huevos') ? 2 : 0;
  else if (k === me) r = 0;
  else if ((FOODWEB[k]?.eats ?? []).includes(me) || (SPECIES[me]?.fears ?? []).includes(k) || (k === 'human' && me !== 'human' && !!FOODWEB.human.eats.includes(me))) r = 1;
  else if (eats.includes(k)) r = FOODWEB[k]?.bug && NO_TRAIL.has(me) ? 0 : 2;
  else r = 0;
  m.set(key, r);
  return r;
}
const T_NAME = { 1: 'pred', 2: 'prey', 3: 'carr', 4: 'smoke' };

// ---- cada tick (desde main.js, antes de la IA) ----
export function smellSystem(w, grid, tick) {
  if (!scentReady(grid)) initScent(grid);
  scentWeather(grid, tick);
  const wd = (grid.wind = windAt(grid, tick));
  if (tick % 3 !== 0) return;
  const slot = (tick / 3) | 0;
  // los animales grandes y los aldeanos: dejan olor cada ~45 ticks y huelen cada ~45 (escalonados, unos por vez)
  for (const e of w.query('Species', 'Position', 'Health')) {
    const b = w.get(e, 'Brain');
    if (b?.air && tick >= b.air.until) b.air = null;
    if ((e + slot) % 15 === 0) layECS(w, grid, e, tick);
    if ((e + slot) % 15 === 7) sniffECS(w, grid, e, tick, wd);
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.e == null) continue;
    if ((c.e + slot) % 20 === 0) layCritter(grid, c, tick);
    if ((c.e + slot) % 20 === 9 && NOSE[c.k] && c.mi) sniffCritter(w, grid, c, tick, wd);
  }
  if (slot % 5 === 0) for (const b of grid.bugs ?? []) {                // los insectos: un olor muy suave, de vez en cuando
    if (b.gone || b.e == null || (b.e + slot) % 100 !== 0 || b.z > 0.2) continue;
    deposit(grid, b.x, b.y, BUG_S[b.k] ?? 0.1, tick, b.e, b.k);
  }
  if (slot % 10 === 0) {
    for (const e of w.query('Carcass', 'Position')) {                    // la carroña: cuanto más podrida, más fuerte
      const c = w.get(e, 'Carcass'), p = w.get(e, 'Position');
      if (!(c.meat > 0)) continue;
      const rot = Math.max(0, Math.min(1, 1 - ((c.rotAt ?? tick) - tick) / (3 * TICKS_PER_DAY)));
      deposit(grid, p.x, p.y, 0.7 + rot * 0.9, tick, e, 'carroña', CARRION);
    }
    for (const e of w.query('Egg', 'Position')) {                         // huevos sueltos (el gallinero cercado también huele)
      const p = w.get(e, 'Position');
      deposit(grid, p.x, p.y, 0.5, tick, e, 'huevos', NEST);
    }
    for (const c of grid.critters ?? []) if (!c.gone && c.e != null && c.eggs > 0 && c.nx != null) deposit(grid, c.nx, c.ny, 0.55, tick, c.e, 'huevos', NEST);   // nido de pato
    (grid.anthills ?? []).forEach((a, k) => { if (!a.dead && a.ants > 0) deposit(grid, a.x + 0.5, a.y + 0.6, 0.6 + Math.min(0.8, a.ants / 60), tick, 30000000 + k, 'ant', MARK); });   // el hormiguero entero huele a hormiga
    const fl = grid.fireList ?? [];
    for (let n = 0; n < Math.min(14, fl.length); n++) {                   // humo de los incendios
      const i = fl[(n * 7919 + slot) % fl.length];
      if (grid.fire?.[i]) deposit(grid, (i % grid.w) + 0.5, ((i / grid.w) | 0) + 0.5, 1.5, tick, 20000000 + i, 'humo', SMOKE);
    }
  }
}

function layECS(w, grid, e, tick) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id], p = w.get(e, 'Position'), b = w.get(e, 'Brain');
  if (b?.inDen) return;
  const s = id === 'human' ? 0.8 : 0.45 + 0.45 * Math.min(1.4, sp?.heft ?? sp?.scale ?? 1);
  deposit(grid, p.x, p.y, lyingLow(w, e) ? s * 0.08 : s, tick, e, id);   // la cría escondida casi no huele
  if (id !== 'human' && NOSE[id] && !w.has(e, 'Livestock') && inHeat(w, e, tick)) deposit(grid, p.x, p.y, 1.3, tick, e, id, HEAT);   // en celo: su olor avisa a los machos (y llega lejos con el viento)
  if (MARKERS.has(id) && !w.has(e, 'Livestock') && lifeStage(w, e) === 'adult' && w.get(e, 'Mover')?.path.length && tick >= (b?.markAt ?? 0)) {
    deposit(grid, p.x, p.y, 1.6, tick, e, id, MARK);                    // marca su zona
    if (b) b.markAt = tick + 450 + (e % 7) * 40;
  }
  if (NEST_ZONE[id] && b && tick >= (b.markAt ?? 0) && w.get(e, 'Sex')?.sex === 'F' && lifeStage(w, e) === 'adult' && !w.has(e, 'Livestock')
    && (w.has(e, 'Pregnancy') || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick - TICKS_PER_DAY)) {   // la ratona que cría (preñada o amamantando)
    deposit(grid, p.x, p.y, 1.2, tick, e, id, MARK);                    // marca con orina alrededor de su nido
    b.markAt = tick + 120 + (e % 5) * 20;
  }
}
function layCritter(grid, c, tick) {
  if ((c.z ?? 0) > 0.3 || (FLYERS.has(c.k) && !GROUNDED.has(c.s))) return;   // volando no deja rastro
  if (c.k === 'ring' || c.k === 'fish' || c.k === 'pfish' || c.k === 'tadpole' || c.k === 'shark' || c.k === 'orca' || (c.k === 'stranded' && c.dead)) return;   // bajo el agua el olor no queda
  const k = foodKind(c);
  deposit(grid, c.x, c.y, (CRIT_S[c.k] ?? 0.4) * (c.young ? 0.6 : 1), tick, c.e, k);
  if (MARKERS.has(c.k) && !c.young && c.s === 'walk' && tick >= (c.markAt ?? 0)) { deposit(grid, c.x, c.y, 1.6, tick, c.e, k, MARK); c.markAt = tick + 500; }
}

// ---- oler ----
// Lo que le llegó (lo más fuerte de cada clase): { pred, prey, carr, smoke, kin, rival }.
function gather(grid, x, y, reach, me, myE, fam, tick, wd, learner, w, types, male = false) {
  const best = {}, tame = w.has(myE, 'Livestock');
  smellAround(grid, x, y, reach, tick, wd, o => {
    if (o.id === myE) return;
    let cls = null, rel = null;
    if (o.t === HEAT && o.k === me) { if (!male) return; cls = 'mate'; rel = 'hembra en celo'; }   // una hembra de su especie en celo
    else if (o.t === HEAT && crossable(o.k, me)) { if (!male) return; cls = 'cross'; }                  // la de una cerda, para el jabalí (y al revés)
    else if (o.k === me && o.t !== CARRION && o.t !== SMOKE && o.t !== NEST) {
      if (fam && o.id === fam.mother) { cls = 'kin'; rel = 'madre'; }
      else if (fam && o.id === fam.partner) { cls = 'kin'; rel = 'pareja'; }
      else if (o.t === BODY && w.get(o.id, 'Family')?.mother === myE) { cls = 'kin'; rel = 'cría'; }
      else if (o.t === MARK) { if (!rivalMark(w, myE, fam, o.id, me)) return; cls = 'rival'; rel = 'rival'; }
      else return;
    } else {
      let r = relOf(me, o.k, o.t);
      if (!r && learner && fearOf(learner, o.k, tick) > 0.15) r = 1;   // le aprendió a tener miedo
      if (!r) return;
      if (r === 1 && !tame && learner?.ease && easeOf(learner, o.id, tick) >= EASY) return;   // el libre, lo mismo con quien ya se acostumbró
      cls = T_NAME[r];
      if (r === 1 && tame && o.k === 'human') { const v = faceOf(learner, o.id); if (v >= KNOWN) { if (v < KEEPER) return; cls = 'keeper'; } }   // el del corral conoce a esa persona: no es un peligro
    }
    const cur = best[cls];
    if (!cur || o.i > cur.i || (o.id === cur.id && o.at > cur.at && o.i > cur.i * 0.6))
      best[cls] = { x: o.x, y: o.y, i: o.i, id: o.id, k: o.k, at: o.at, t: o.t, rel };
  }, 0.06, types);
  return best;
}
// La marca de un rival: del mismo sexo y que no es de su familia (la de su pareja, sus padres, sus hermanos o sus crías
// grandes no; las marcas también dicen si son de macho o de hembra). La de uno que ya murió no la defiende nadie.
function rivalMark(w, me, fam, o, id) {
  if (!SPECIES[id]) return true;
  if (w.get(o, 'Species')?.id !== id) return false;
  const ms = w.get(me, 'Sex')?.sex, os = w.get(o, 'Sex')?.sex;
  if (ms && os && ms !== os) return false;
  if ((id === 'lion' || id === 'gorilla') && samePride(w, me, o)) return false;                // la de su compañero de manada tampoco
  const f = w.get(o, 'Family');
  return !(f && (f.mother === me || f.father === me || o === fam?.father || (fam?.mother != null && f.mother === fam.mother)));
}
// Lo anota en la mente: un recuerdo de olor (con qué olió) y, si es de un cazador, un lugar peligroso.
function note(mind, cls, o, tick) {
  const k = cls === 'smoke' ? 'fuego' : cls === 'carr' ? 'carroña' : o.k;
  remember(mind, 'smell', o.x, o.y, tick, Math.min(1, 0.3 + o.i), k);
  const m = mind.mem.smell.find(q => Math.abs(q.x - Math.round(o.x)) <= 3 && Math.abs(q.y - Math.round(o.y)) <= 3);
  if (m) { m.s = cls; if (o.rel) m.r = o.rel; }
  if (cls === 'pred' && o.i > 0.2) remember(mind, 'danger', o.x, o.y, tick, 0.15 + o.i * 0.2, o.k);
  if (cls === 'smoke' && o.i > 0.3) remember(mind, 'danger', o.x, o.y, tick, 0.2, 'fuego');
}
const SAVED = ['pred', 'prey', 'carr', 'smoke', 'kin', 'rival', 'mate', 'keeper'];
function keep(mind, best, tick) {
  const list = SAVED.filter(k => best[k]).map(k => ({ c: k, k: best[k].k, x: Math.round(best[k].x * 10) / 10, y: Math.round(best[k].y * 10) / 10, i: Math.round(best[k].i * 100) / 100, ...(best[k].rel ? { r: best[k].rel } : {}) }));
  if (list.length) mind.smelt = { at: tick, list };
  else if (mind.smelt && tick - mind.smelt.at > 600) mind.smelt = null;
}
// El rastro a seguir: lo más fresco de la presa (o la carroña) que huele.
function trailOf(best, hungry) {
  const o = hungry ? (best.carr && (!best.prey || best.carr.i >= best.prey.i * 0.7) ? best.carr : best.prey) : null;
  return o ? { x: o.x, y: o.y, id: o.id, k: o.k, at: o.at, t: o.t, carr: o === best.carr } : null;
}

// El olor de un cazador que ya olió, buscó con la mirada y no vio: se acostumbra. Las marcas de un jaguar duran días, y alertarse de nuevo
// cada minuto por la misma no lo dejaba comer. Vuelve a asustarse si le llega bastante más fuerte (está más cerca) o al rato: el nervioso, antes.
const usedTo = (w, e, b, o, tick) => { const q = b.whiff?.[o.k]; return !!q && tick >= q.at && tick - q.at < 900 - 500 * (mindOf(w, e)?.nervous ?? 0.5) && o.i < q.i * 1.4 + 0.08; };

function sniffECS(w, grid, e, tick, wd) {
  const id = w.get(e, 'Species').id, reach0 = NOSE[id] ?? 0, b = w.get(e, 'Brain');
  if (!reach0 || !b) return;
  const p = w.get(e, 'Position'), asleep = b.asleep;
  const reach = reach0 * (asleep ? 0.5 : 1) * (b.job?.type === 'Track' || b.job?.type === 'Graze' ? 1.15 : 1);   // con la nariz al suelo, mejor
  const male = id !== 'human' && w.get(e, 'Sex')?.sex === 'M' && !w.has(e, 'Livestock');
  const fam = w.get(e, 'Family'), best = gather(grid, p.x, p.y, reach, id, e, fam, tick, wd, b, w, null, male);
  if (best.mate) b.heat = { x: Math.round(best.mate.x * 10) / 10, y: Math.round(best.mate.y * 10) / 10, id: best.mate.id, at: tick, dep: best.mate.at };   // le llegó el olor de una hembra en celo: sabe hacia dónde ir
  if (best.cross) b.heatX = { x: Math.round(best.cross.x * 10) / 10, y: Math.round(best.cross.y * 10) / 10, id: best.cross.id, at: tick, dep: best.cross.at };
  if (best.pred?.k === 'human' && best.pred.i > 0.12 && !asleep) (w.has(e, 'Livestock') ? smeltAgain : smeltQuiet)(w, e, best.pred.id, tick);
  for (const cls of SAVED) if (best[cls] && best[cls].i > 0.12) note(b, cls, best[cls], tick);
  if (best.rival && best.rival.i > 0.1 && (TERRITORY[id] || NEST_ZONE[id]) && !w.has(e, 'Livestock')) noteMark(b, best.rival.x, best.rival.y, tick, best.rival.id);   // dónde marcó un rival (ai/territory.js)
  keep(b, best, tick);
  const pr = best.pred ?? (best.smoke?.i > 0.25 ? { ...best.smoke, k: 'fuego' } : null);
  const wild = !w.has(e, 'Livestock') && id !== 'human';
  if (pr && pr.i > 0.22 && wild && !b.aware && !alarmFresh(b, tick, 60) && !(pr.k === 'human' && pr.i < 0.45) && !SPECIES[id]?.prey && !(pr.k !== 'fuego' && usedTo(w, e, b, pr, tick))) {
    (b.whiff ??= {})[pr.k] = { at: tick, i: Math.round(pr.i * 100) / 100 };
    // huele a su cazador: se pone alerta mirando hacia el viento (no sabe bien dónde está: hacia allá)
    const dx = pr.x - p.x, dy = pr.y - p.y, d = Math.hypot(dx, dy) || 1, r = Math.min(d, 10);
    b.alarm = { x: Math.round((p.x + dx / d * r) * 10) / 10, y: Math.round((p.y + dy / d * r) * 10) / 10, at: tick, k: pr.k, by: null, smell: true };
    b.nextThink = Math.min(b.nextThink ?? tick, tick + 3);
  }
  if (pr && pr.i > 0.15 && !asleep) b.air = { until: tick + 40 + (e % 20), x: pr.x, y: pr.y };   // levanta el hocico hacia el olor
  const n = w.get(e, 'Needs'), hungry = (n?.hunger ?? 1) < 0.7 && id !== 'human' && !w.has(e, 'Livestock');
  const tr = trailOf(best, hungry);
  if (tr && !tr.carr && (w.get(tr.id, 'Brain')?.inDen || w.get(tr.id, 'Livestock')?.penned)) tr.gone = true;   // metido en la madriguera o en el corral: el olor llega, pero no hay a quién seguir
  if (tr && !tr.gone) { tr.seen = tick; b.scent = tr; if (!asleep && !b.air && b.job?.type !== 'Track') b.air = { until: tick + 30, x: tr.x, y: tr.y }; }
  else if (b.scent && tick - b.scent.seen > 200) b.scent = null;
}
function sniffCritter(w, grid, c, tick, wd) {
  const me = foodKind(c), wet = grid.lakeId?.[Math.floor(c.y) * grid.w + Math.floor(c.x)] >= 0 && c.k !== 'caiman' && c.k !== 'duck' && c.k !== 'heron' && c.k !== 'turtle';
  if (wet || (c.z ?? 0) > 2) return;                                     // bajo el agua o muy alto en el aire, no le llega
  const reach = NOSE[c.k] * ((c.s === 'sleep' || c.s === 'roost' || c.s === 'hole') ? 0.5 : 1);
  const fam = w.get(c.e, 'Family'), F = fam ? { mother: fam.mother ?? c.mom?.e, partner: c.mate?.e } : { mother: c.mom?.e, partner: c.mate?.e };
  const best = gather(grid, c.x, c.y, reach, me, c.e, F, tick, wd, c, w, ONLY[c.k] ?? null);
  for (const cls of SAVED) if (best[cls] && best[cls].i > 0.12) note(c, cls, best[cls], tick);
  keep(c, best, tick);
  const pr = best.pred ?? (best.smoke?.i > 0.25 ? best.smoke : null);
  if (pr && pr.i > 0.15) {
    c.smellFear = { i: Math.round(pr.i * 100) / 100, x: pr.x, y: pr.y, at: tick, k: pr.k };
    attend(c, pr.x, pr.y, tick, 50);                                     // mira hacia el olor
    smellAir(c, pr.x, pr.y, tick);
  }
  const hungry = (c.vf ?? 1) < 0.7;
  const tr = trailOf(best, hungry);
  if (tr) { tr.seen = tick; c.scent = tr; if (!pr) smellAir(c, tr.x, tr.y, tick); }
  else if (c.scent && tick - c.scent.seen > 200) c.scent = null;
}
// Para el cerebro de las criaturas: cuánto miedo le da lo que huele ahora (0..1).
export const smellFear = (c, tick) => c.smellFear && tick - c.smellFear.at < 90 ? Math.min(1, c.smellFear.i * 1.3) : 0;
// El rastro que vale la pena seguir (fresco), o null.
export const scentTrail = (m, tick) => m?.scent && tick - m.scent.seen < 120 ? m.scent : null;

// Sigue el rastro: desde donde está, el olor más fresco de ese mismo individuo (o la carroña) que le llega cerca.
// Devuelve { x, y, at, i } o null si se le perdió.
export function nextScent(grid, x, y, tr, reach, tick, wd) {
  let best = null;
  smellAround(grid, x, y, Math.max(4, reach * 0.6), tick, wd, o => {
    if (tr.carr ? o.t !== CARRION : o.id !== tr.id) return;
    const sc = o.at + o.i * 200;                                        // lo más nuevo (y que se huele bien)
    if (o.at >= tr.at - 5 && (!best || sc > best.sc)) best = { x: o.x, y: o.y, at: o.at, i: o.i, sc, id: o.id };
  }, 0.04, tr.carr ? [CARRION] : [BODY, MARK, NEST]);
  return best;
}

// ---- en palabras (la ficha) ----
const FEMS = new Set(['fairy', 'isoca', 'worm', 'ant', 'termite', 'bee', 'fly', 'maggot', 'wriggler', 'spider', 'dragonfly', 'nymph', 'butterfly', 'caterpillar', 'carpa', 'trucha', 'piranha', 'sardina', 'caballa', 'lisa', 'heron', 'eagle', 'swallow', 'frog', 'turtle', 'tortoise', 'whale', 'orca']);
const nameOf = k => k === 'fuego' ? 'humo' : k === 'carroña' ? 'carroña' : k === 'huevos' ? 'un nido con huevos' : k === 'ant' ? 'un hormiguero' : k === 'human' ? 'un aldeano'
  : SPECIES[k] || OTHER[k] ? aName(k) : FOODWEB[k] ? `${FEMS.has(k) ? 'una' : 'un'} ${FOODWEB[k].name.toLowerCase()}` : 'algo';
const FRESH = i => i > 0.5 ? 'fuerte' : i > 0.22 ? 'claro' : 'apenas';
const SAY = {
  pred: (o, dir) => `${FRESH(o.i) === 'apenas' ? 'apenas ' : ''}${nameOf(o.k)} hacia ${dir} (le da miedo)`,
  prey: (o, dir) => `${nameOf(o.k)} hacia ${dir}${o.i > 0.3 ? ', rastro fresco' : ''}`,
  carr: (o, dir) => `carroña hacia ${dir}`,
  smoke: (o, dir) => `humo hacia ${dir}`,
  keeper: (o, dir) => `a quien le da de comer hacia ${dir}`,
  kin: (o, dir) => `a su ${o.r ?? 'familia'} hacia ${dir}`,
  rival: (o, dir) => `la marca de otro ${OTHER[o.k] ?? SPECIES[o.k]?.name.toLowerCase() ?? o.k} hacia ${dir}`,
};
// "Olió un jaguar hacia el norte (le da miedo) · carroña hacia el este". x, y: dónde está él.
export function smellText(m, x, y, tick) {
  if (!m?.smelt || tick - m.smelt.at > 400) return '';
  return m.smelt.list.map(o => SAY[o.c]?.(o, dirWord(Math.atan2(o.y - y, o.x - x)))).filter(Boolean).slice(0, 3).join(' · ');
}
// Lo que recuerda haber olido (para el resumen de la memoria).
export function smellMemory(m, tick) {
  return (m?.mem?.smell ?? []).filter(q => strength(q, 'smell', tick) > 0.1).length;
}
export const SMELL_KINDS = SAVED;
