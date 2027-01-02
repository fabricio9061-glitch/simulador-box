import { slayer } from '../world/unicorn-curse.js?v=950';
import { SPECIES } from '../data/species.js';
import { KIND } from './mutant-kinds.js?v=950';
import { SNAKES } from '../data/snake-kinds.js?v=950';
import { canBreed } from '../systems/reproduction.js';
import { GAME, huntingNow } from '../world/hunting.js';
import { lifeStage } from '../entities/spawn.js';
import { hash } from '../core/rng.js';
import { fovOf, heading, sightOf, perceives, tickNow, remember, dangerAt, hearRange, noiseOf } from './mind.js';
import { cover, coverECS, inView, tallOf, viewGrid } from '../world/view.js';
import { coverAt, shelterAt } from '../world/animal-life.js';
import { wariness, huntSkill, fearOf } from './learning.js';
import { DEFENSE, learnedThreat, shunned, fearCost, passedBy, risky, RISKY_HUNGER } from './fight.js';
import { taste } from './diet.js';
import { frailty } from './vitality.js';
import { dareHard, isHard } from './big-game.js?v=950';
import { kin } from './herd.js';
import { foreign } from './pride.js';
import { smellMul, KEEP } from './larder.js';
import { blockedFrom } from './spoils.js';
import { lyingLow, faceOf } from './ethology.js';
import { menacing, dreads, fearFor } from './temper.js';
import { foeCost, grudge, hasFoe, knownFoe, liking, spares, FOND } from './kith.js';
import { anyMad, calmOf, FED, madOf } from '../world/mad.js';
import { crossable, tempted } from '../data/cerdoli.js';
import { tucked } from './craft-moves.js';
import { showsUp } from '../world/winter-coat.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { mindOf } from './mind.js';
import { EASY, easeK, easeOf } from './at-ease.js';
import { roll, rollOf } from '../core/roll.js';
import { freshness, track } from './shook.js?v=950';

// Entidad más cercana dentro del radio que cumpla el filtro. Devuelve { e, d } o null.
export function nearest(w, from, radius, filter, like = null) {
  const p = w.get(from, 'Position');
  let best = null, bd = radius, bs = Infinity;
  const all = roll(w);
  for (let i = 0; i < all.length; i += 2) {
    const e = all[i], q = all[i + 1], dx = q.x - p.x, dy = q.y - p.y;
    if (dx >= radius || dx <= -radius || dy >= radius || dy <= -radius || e === from) continue;
    const d = Math.hypot(dx, dy);
    if (d >= radius || !w.has(e, 'Position') || !filter(e)) continue;
    const s = like ? d / like(e) : d;                                   // (con gustos: lo que le gusta, aunque esté más lejos)
    if (s < bs) { bs = s; bd = d; best = e; }
  }
  return best == null ? null : { e: best, d: bd };
}

const alive = (w, e) => w.has(e, 'Health');
// Quién come a quién (1: siempre, 2: solo a los chicos, 4: con mucha hambre), sacado una vez de data/species.js.
const DIET = new Map();
function eats(hunter, prey) {
  let m = DIET.get(hunter); if (!m) DIET.set(hunter, m = new Map());
  let v = m.get(prey);
  if (v === undefined) { const sp = SPECIES[hunter]; m.set(prey, v = +!!sp.prey?.includes(prey) | !!sp.preyYoung?.includes(prey) << 1 | !!sp.hungryPrey?.includes(prey) << 2); }
  return v;
}
export const isPredatorOf = (w, hunter, prey) => {
  if (w.get(hunter, 'Brain')?.owes?.includes(prey)) return false;             // lo curó: a ese no lo caza (world/elf-folk.js)
  const how = eats(w.get(hunter, 'Species').id, w.get(prey, 'Species').id);
  if (!how) return false;
  if (how & 1 || (how & 2 && lifeStage(w, prey) === 'young')) return true;   // 2: de esa especie, solo los chicos (la víbora: pollitos)
  return !!(how & 4) && (w.get(hunter, 'Needs')?.hunger ?? 1) < 0.3;   // el oso hambriento ataca aldeanos (si no encuentra bayas)
};
// ¿Le tiene miedo? Las presas temen a sus depredadores; los aldeanos, además, a los lobos.
// ¿Un k podría asustar alguna vez a un animal id? Lo mismo que fears, mirando solo la especie: el que da false no hace falta ni mirarlo (salvo por lo que aprendió).
const mayScare = (id, k) => k === 'human' || !!eats(k, id) || !!SPECIES[id].fears?.includes(k);
const learned = (b, id, now) => { for (const k in b.learn?.fear) if (SPECIES[k] && DEFENSE[k] && !mayScare(id, k) && fearOf(b, k, now) >= 0.5) return true; return false; };   // le quedó miedo a alguno que por su especie no asusta: hay que mirar a todos
export function fears(w, e, o) {
  const id = w.get(e, 'Species').id, folk = w.has(o, 'Person'), oB = w.get(o, 'Brain'), now = tickNow();
  if (anyMad(now) && madOf(oB, now)) return dreads(w, e, o, now);          // anda fuera de sí: se le tira a cualquiera, sea lo que sea
  if (folk && id === 'unicorn' && slayer(w, o)) return true;               // mató a uno: no se le olvida a ninguno, ni aunque sea un elfo o lo haya ayudado (world/unicorn-curse.js)
  if (folk && w.get(o, 'Person').race === 'elf' && !w.has(e, 'Person') && !(faceOf(w.get(e, 'Brain'), o) <= -0.5) && !(oB.struck && now - oB.struck.at < 200)) return false;   // un elfo no caza ni corre a nadie: no le tienen miedo
  if ((!w.has(e, 'Person') || !folk) && oB?.job?.target !== e && oB?.ire?.foe !== e && !(faceOf(w.get(e, 'Brain'), o) <= -0.5) && liking(w.get(e, 'Brain'), o, now) > FOND) return false;   // ese lo ayudó, o es su amigo: no le teme (ai/kith.js)
  if (calmOf(oB, now) && (w.get(o, 'Needs')?.hunger ?? 1) >= FED && oB.job?.type !== 'Hunt') return false;   // está en paz, y se le nota
  if ((w.has(e, 'Person') && menacing(w, o, e)) || (folk && faceOf(w.get(e, 'Brain'), o) <= -0.5) || isPredatorOf(w, o, e)) return true;
  if (folk && (GAME.has(id) || id === 'unicorn' && oB.job?.prey === e) && !w.has(e, 'Livestock') && huntingNow(w, o)) return true;
  if (SPECIES[id].prey && w.has(o, 'Soldier') && w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.65) return true;
  if (!folk && knownFoe(w, e, o, now) && fearFor(w, e, o, now, 0) > 0.45) return true;   // ESE ya lo lastimó, y puede más que él
  return !!SPECIES[id].fears?.includes(w.get(o, 'Species').id) || learnedThreat(w, e, o, tickNow());   // (o uno que ya lo lastimó: una víbora, un jabalí)
}

// Peligro cerca. Cada uno —aldeano o animal— usa sus propios sentidos (ai/mind.js): lo ve si está a la vista y hacia
// donde mira, o lo oye; y lo que ya vio lo sigue teniendo presente un rato aunque se le pierda de vista (y se acuerda
// del lugar: su propia memoria). Lo que la aldea sabe de peligros (world/danger.js) se lo cuentan los otros.
// Devuelve { e, d, seen } o null.
export function threatNear(w, e) {
  if (!w.has(e, 'Person')) return animalThreat(w, e);
  if (!w.has(e, 'Genes') || !w.get(e, 'Brain')) return personThreat(w, e);
  return animalThreat(w, e);
}
function personThreat(w, e) {                                           // (sin carácter: el de antes, todo alrededor)
  const sp = SPECIES[w.get(e, 'Species').id], asleep = w.get(e, 'Brain').asleep, r = asleep ? sp.sight * (sp.alert ?? 0.5) : sp.sight, p = w.get(e, 'Position');
  return nearest(w, e, r, o => {
    if (!alive(w, o) || w.get(o, 'Brain').asleep || !fears(w, e, o)) return false;
    const st = SPECIES[w.get(o, 'Species').id].stealth;               // la serpiente entre el pasto se ve recién de cerca
    const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    return (!st || d <= r * st) && inView(coverECS(w, e, o, p, q), d, r);
  });
}
// Qué está haciendo el cazador que tiene a la vista, por lo que se ve de afuera: si viene derecho hacia él (y si corre), si
// está agazapado y quieto, si camina para otro lado, si está echado, tomando agua o comiendo lo que cazó. Las presas de
// verdad no huyen de cualquier cazador que ven: miran qué hace. Huyen antes del que se acerca rápido y derecho, y al que
// come o descansa lo dejan estar más cerca y lo vigilan de reojo sin dejar de comer (huir cada vez las mataría de hambre).
// how: cómo lo percibe (2: solo lo oye, no sabe qué hace).
const BUSY = new Set(['Drink', 'Loaf', 'EatBerries', 'RaidHive', 'Root', 'NabBug', 'OpenAnts', 'BearGraze', 'PawFish', 'Mate', 'Nurse', 'Play', 'Rut', 'Graze', 'Brood', 'Shelter', 'Sleep']);
export function intentOf(w, e, o, how = 1) {
  if (how === 2) return 'oído';
  const ob = w.get(o, 'Brain'), j = ob?.job, m = w.get(o, 'Mover');
  if (SPECIES[w.get(o, 'Species').id].mutant && !ob?.resting && (j?.foe != null || j?.type === KIND[w.get(o, 'Species').id]?.wreck)) return j.foe === e ? 'carga' : 'acecha';   // un mutante que ataca o rompe asusta aunque esté parado o mire a otro (v713: juntaban fruta con uno al lado)
  if (m?.path?.length && Math.abs(m.vx ?? 0) + Math.abs(m.vy ?? 0) > 0.002) {
    const p = w.get(e, 'Position'), q = w.get(o, 'Position'), dx = p.x - q.x, dy = p.y - q.y;
    const cos = (m.vx * dx + m.vy * dy) / ((Math.hypot(dx, dy) || 1) * Math.hypot(m.vx, m.vy));
    return cos > 0.55 ? (m.run ? 'carga' : 'viene') : 'pasa';         // derecho hacia él (a menos de ~55°) o de largo
  }
  if (j?.type === 'Hunt' && j.target != null && w.has(j.target, 'Carcass')) return 'come';   // con la cabeza en lo que cazó
  if (j?.type === 'Hunt' || j?.type === 'Track' || j?.type === 'RaidBurrow') return 'acecha';   // agazapado, mirando fijo
  if (ob?.resting || BUSY.has(j?.type)) return 'ocupado';
  return 'quieto';
}
// Qué tan peligroso se ve cada cosa que hace (para fijarse primero en el que más asusta, no en el más cerca).
const MENACE = { carga: 4, viene: 2.2, acecha: 2, oído: 1.4, quieto: 1.2, pasa: 1, ocupado: 0.7, come: 0.6 };
// Algo se lo tapó: no sabe dónde está ahora, se cuida de donde lo vio por última vez.
const lostSight = (a, p, intent) => ({ e: a.e, d: Math.hypot(a.x - p.x, a.y - p.y), seen: false, intent, x: a.x, y: a.y });
// Cuánto lo sigue teniendo presente después de perderlo de vista. Del que se acaba de escapar, bastante más: correr es darle la espalda, y no por eso se olvida de que está ahí.
const inMind = (w, e, b, o, now) => 40 + (b.shook?.e === o && !w.has(e, 'Person') && freshness(b, now) ? 50 + 110 * mindOf(w, e).nervous : 0);
// Mira para donde lo vio y ahí no hay nadie: se fue.
function emptySpot(w, e, a, p, now) {
  const d = Math.hypot(a.x - p.x, a.y - p.y), q = w.get(a.e, 'Position'); if (Math.hypot(q.x - a.x, q.y - a.y) < 2 || d > sightOf(w, e) || d < 0.5) return false;
  let off = Math.abs(Math.atan2(a.y - p.y, a.x - p.x) - heading(w, e)) % (2 * Math.PI); if (off > Math.PI) off = 2 * Math.PI - off;
  return off <= fovOf(SPECIES[w.get(e, 'Species').id], w.get(e, 'Brain').job) && inView(cover(p.x, p.y, a.x, a.y, tallOf(w, e), tallOf(w, a.e)), d, sightOf(w, e));
}
// El oído se comprueba antes que la vista. Si lo oye correr, puede verlo también.
function noteThreat(w, e, o, q, d, intent, now) {
  const b = w.get(e, 'Brain'), same = b.aware?.e === o;
  if (same && b.aware.identified) return true;
  if (intent === 'oído' && perceives(w, e, o, d, q, true)) intent = intentOf(w, e, o);
  const visible = intent !== 'oído';
  if (MENACE[intent] < 2 && easeOf(b, o, now) >= EASY) return visible;      // lo conoce y no hace nada raro: no es un lugar peligroso
  if (!same || visible) remember(b, 'danger', q.x, q.y, now, MENACE[intent] >= 2 ? 0.5 : 0.25, w.get(o, 'Species').id, visible ? o : null);
  return visible;
}
function animalThreat(w, e) {
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), sp = SPECIES[w.get(e, 'Species').id], now = tickNow();
  const a = b.aware, keep = a && now < a.until && alive(w, a.e) && w.has(a.e, 'Position') && !w.get(a.e, 'Brain')?.asleep && !b.asleep;
  if (keep && now < (a.scan ?? 0)) {                                   // ya lo tenía visto
    const q = w.get(a.e, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d <= sp.sight * 1.3) {
      const how = perceives(w, e, a.e, d, q), intent = how ? intentOf(w, e, a.e, how) : a.i ?? 'quieto';
      if (how && !a.identified) a.identified = noteThreat(w, e, a.e, q, d, intent, now);
      if (how) { a.until = now + inMind(w, e, b, a.e, now); a.seenAt = now; a.x = q.x; a.y = q.y; a.i = intent; track(b, mindOf(w, e), a.e, q.x, q.y, now); }
      return how ? { e: a.e, d, seen: true, intent } : lostSight(a, p, intent);
    }
  }
  // Mira alrededor (también cada tanto mientras vigila a uno: puede aparecer otro que asusta más).
  const R = Math.max(sp.sight * 1.2, 12);
  let best = null, bd = Infinity, bs = Infinity, bi = null;
  const id = w.get(e, 'Species').id, all = w.has(e, 'Person') || anyMad(now) || learned(b, id, now) || hasFoe(b, now) ? roll(w) : rollOf(w, id, k => mayScare(id, k));
  for (let i = 0; i < all.length; i += 2) {
    const o = all[i], q = all[i + 1], dx = q.x - p.x, dy = q.y - p.y;
    if (dx > R || dx < -R || dy > R || dy < -R || o === e) continue;
    const d = Math.hypot(dx, dy);
    if (d > R || d >= bs * 4 || !alive(w, o) || w.get(o, 'Brain')?.asleep) continue;
    // Dormido solo oye. Si ya lo oyó, usar ese resultado sin repetir la percepción.
    let how;
    if (b.asleep) {
      how = perceives(w, e, o, d, q);
      if (!how || !fears(w, e, o)) continue;
    } else {
      if (!fears(w, e, o)) continue;
      how = perceives(w, e, o, d, q);
      if (!how) continue;
    }
    const intent = intentOf(w, e, o, how), sc = d / MENACE[intent];
    if (sc < bs) { bs = sc; best = o; bd = d; bi = intent; }
  }
  if (best == null) {
    if (keep) {                                                         // se le perdió de vista: lo sigue teniendo presente un rato
      const q = w.get(a.e, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      const late = now - (a.seenAt ?? now) > 40;                          // hace rato que no lo ve: ya no sabe si viene
      if (late && emptySpot(w, e, a, p, now)) { b.aware = null; return null; }
      if (d <= sp.sight * 1.3 || late) return lostSight(a, p, late ? 'quieto' : a.i ?? 'quieto');
    }
    if (a && now >= a.until) b.aware = null;
    return null;
  }
  const q = w.get(best, 'Position'), kind = w.get(best, 'Species').id; track(b, mindOf(w, e), best, q.x, q.y, now);
  const identified = noteThreat(w, e, best, q, bd, bi, now);
  b.aware = { e: best, identified, x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10, until: now + inMind(w, e, b, best, now), seenAt: now, k: kind, i: bi, scan: now + (MENACE[bi] >= 2 ? 40 : 12) };
  return { e: best, d: bd, seen: true, intent: bi };
}
// Cuánto deja acercarse a un cazador según lo que lo ve hacer, como fracción de su distancia de huida: [huye, se pone
// alerta]. Más allá, sigue con lo suyo y lo vigila de reojo (levanta la cabeza más seguido, mirando para ese lado).
// Al que viene a la carrera, ni lo piensa. Lo que le pasó con esa clase de cazador lo hace más asustadizo.
const REACT = { carga: [99, 99], viene: [1, 99], acecha: [0.85, 99], oído: [0.7, 99], quieto: [0.6, 1.4], pasa: [0.5, 1.05], ocupado: [0.4, 0.8], come: [0.35, 0.65] };
export function reactTo(w, e, t, fd, tick) {
  const [f, a] = REACT[t.intent ?? 'viene'], m = w.get(e, 'Brain'), kind = w.get(t.e, 'Species')?.id;
  const jumpy = 1 + (m ? 0.8 * fearOf(m, kind, tick) + 0.7 * grudge(m, t.e, tick) + (m.shook?.e === t.e ? 0.5 * freshness(m, tick) : 0) : 0);   // y más si es justo el que lo atacó
  fd *= easeK(w, e, t, tick);                                             // a ese ya lo cruzó muchas veces y nunca le hizo nada (ai/at-ease.js)
  return t.d <= fd * f * jumpy ? 'flee' : t.d <= fd * a * jumpy ? 'alert' : 'watch';
}
// Un cadáver a la vista o al olfato. El tapado o enterrado (ai/larder.js) solo se encuentra de cerca, salvo el propio: el
// dueño se acuerda de dónde lo dejó.
export function carcassNear(w, e, r) {
  const p = w.get(e, 'Position'), mine = w.get(e, 'Brain')?.kill, skip = w.get(e, 'Brain')?.denSkip, gulps = KEEP[w.get(e, 'Species')?.id] === 'whole';
  let best = null, bd = r;
  for (const o of w.query('Carcass', 'Position')) {
    const q = w.get(o, 'Position'), car = w.get(o, 'Carcass'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d >= bd || car.meat <= 0 || o === e || !(w.has(o, 'Species') || (car.crit && car.meat >= 1.5))) continue;   // (también un pato o un mono muerto; la ballena, no: es de otra medida)
    if (blockedFrom(e, o, tickNow())) continue;                               // se lo dejó a otro más fuerte: espera, o ya no lo busca (ai/spoils.js)
    if (gulps && ((car.m0 ?? car.meat) > 12 || w.get(o, 'Species')?.id === 'human')) continue;   // la serpiente no muerde: solo lo que se traga entero
    if (skip != null && car.den === skip) continue;                     // es lo que les dejó a sus cachorros (world/fox-den.js)
    if (car.hid && !(mine && mine.kid === car.kid) && d >= r * smellMul(car)) continue;
    bd = d; best = o;
  }
  return best == null ? null : { e: best, d: bd };
}
// En grupo se está más seguro: un lobo o un oso no se anima con un aldeano que tiene a otro adulto al lado
// (salvo que se esté muriendo de hambre).
export function guarded(w, prey) {
  if (!w.has(prey, 'Person')) return false;
  const p = w.get(prey, 'Position');
  for (const o of w.query('Person', 'Health', 'Position')) {
    if (o === prey || w.has(o, 'Mood') && w.get(o, 'Mood').break) continue;
    if (lifeStage(w, o) === 'young') continue;                       // un niño no espanta a nadie
    const q = w.get(o, 'Position');
    if (Math.hypot(q.x - p.x, q.y - p.y) <= 3) return true;
  }
  return false;
}
// Ariscos: el que se asustó hace poco donde anda (vio u olió a su cazador, vio cazar a uno de los suyos) y el que ya se
// salvó de uno o vio cómo cazaban a los suyos (le quedó miedo: ai/learning.js) anda con cuidado. Quieto donde tiene
// reparo (bajo un árbol, entre los arbustos o en el monte; los chicos, entre el pasto alto), buena parte del rato se queda
// agachado y callado, y a un cazador le cuesta verlo. Cuanto más miedo, más se esconde; caminando o en campo abierto se lo
// ve igual. El que vive en grupo y anda solo, sin ninguno de los suyos a la vista, también se cuida más: en grupo vigilan
// muchos ojos; solo, tiene que estar atento él. No sabe cuántos quedan de los suyos: sabe lo que le pasó y lo que ve. Por eso, cuando
// los cazadores abundan, los que quedan son los que más saben esconderse.
let G = null;
export const senseGrid = grid => { G = grid; viewGrid(grid); };
const LOW = new Set(['meerkat', 'mouse', 'rabbit', ...SNAKES, 'chicken']);
export const wary = (w, o, tick) => {
  const b = w.get(o, 'Brain'), p = w.get(o, 'Position');
  return b && p ? dangerAt(b, p.x, p.y, tick) + 0.8 * wariness(b, tick) : 0;
};
// ¿Ve a alguno de los suyos cerca? (los de cada especie se juntan una vez cada tanto; las posiciones, las de ahora)
let flock = { slot: -1, w: null, by: null };
function alone(w, o, id, p, tick) {
  const slot = Math.floor(tick / 300);
  if (flock.slot !== slot || flock.w !== w) {
    const by = new Map();
    for (const e of w.query('Species', 'Position', 'Health')) { if (w.has(e, 'Livestock')) continue; const s = w.get(e, 'Species').id; let l = by.get(s); if (!l) by.set(s, l = []); l.push(e); }
    flock = { slot, w, by };
  }
  const r = SPECIES[id]?.sight ?? 7;
  for (const q of flock.by.get(id) ?? []) {
    if (q === o || !w.has(q, 'Position')) continue;
    const s = w.get(q, 'Position');
    if (Math.abs(s.x - p.x) < r && Math.abs(s.y - p.y) < r) return false;
  }
  return true;
}
// ¿Está echada sobre su nido? (la clueca)
export function sitting(w, e) {
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  return b?.job?.type === 'Brood' && !!b.nest && !!p && Math.floor(p.x) === b.nest.x && Math.floor(p.y) === b.nest.y;
}
// Por qué está escondido ahora ('solo' o 'susto'), o null si se lo puede ver.
export function hideWhy(w, o, tick) {
  if (tick == null || !G || w.has(o, 'Livestock') || w.has(o, 'Person') || w.get(o, 'Mover')?.path?.length) return null;
  const id = w.get(o, 'Species').id, p = w.get(o, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y);
  if (lyingLow(w, o)) return hash(o, Math.floor(tick / 900), 93) < 0.85 ? 'cría' : null;   // el cervato chato entre el pasto: casi nadie lo encuentra
  const br = w.get(o, 'Brain');
  if (br?.job?.type === 'Brood' && br.nest && br.nest.x === x && br.nest.y === y) {   // la clueca, chata e inmóvil sobre el nido: se confunde con las matas y el pasto
    const tall = G.inside(x, y) && G.grass[y * G.w + x] >= 0.4;         // debajo de las ramas casi no se la ve; al lado de una mata y entre el pasto,
    const c = coverAt(G, SPECIES[id], x, y) ? 0.93 : tall && shelterAt(G, x, y) >= 0.6 ? 0.75 : tall ? 0.55 : 0.2;   // bastante; en lo pelado, poco
    return hash(o, Math.floor(tick / 900), 91) < c ? 'clueca' : null;   // no se mueve en horas: o la descubren o no (cambia con la luz y el lado de donde la miran)
  }
  if (tucked(br) && (coverAt(G, SPECIES[id], x, y) || shelterAt(G, x, y) >= 0.6)) return hash(o, Math.floor(tick / 300), 77) < 0.8 ? 'susto' : null;   // aprendió a meterse entre las matas (ai/craft-moves.js)
  if (!coverAt(G, SPECIES[id], x, y) && !(LOW.has(id) && G.inside(x, y) && G.grass[y * G.w + x] >= 0.4)) return null;   // en campo abierto no hay dónde
  const fear = wary(w, o, tick), solo = (SPECIES[id]?.herd || id === 'mouse' || id === 'rabbit') && alone(w, o, id, p, tick), f = fear + (solo ? 0.6 : 0);   // (los que viven en grupo)
  if (f < 0.3 || hash(o, Math.floor(tick / 300), 77) >= Math.min(0.65, (f - 0.25) * 0.7)) return null;
  return solo && fear < 0.5 ? 'solo' : 'susto';
}
export const hidden = (w, o, tick) => hideWhy(w, o, tick) != null;
// Las gallinas duermen trepadas a una rama: de noche ni el zorro ni la serpiente las alcanzan. Tampoco se agarra desde tierra a la nutria que está nadando (sw).
const roosting = (w, o) => w.get(o, 'Brain')?.sw != null || w.get(o, 'Brain')?.perched != null || w.get(o, 'Brain')?.asleep && SPECIES[w.get(o, 'Species').id].roosts && !w.has(o, 'Livestock');
// Cada cazador elige con sus gustos (los suyos, los que copió de la madre y de los de su manada): la presa que le gusta
// la busca aunque esté un poco más lejos.
const atMeat = (w, q) => { for (const c of w.query('Carcass', 'Position')) { const p = w.get(c, 'Position'); if (w.get(c, 'Carcass').meat > 0 && Math.hypot(p.x - q.x, p.y - q.y) < 6) return true; } return false; };
export const preyNear = (w, e, r, tick) => {
  const hunger = w.get(e, 'Needs')?.hunger ?? 1, starving = hunger < 0.15, b = w.get(e, 'Brain'), me = w.get(e, 'Species').id, t = tick ?? 0;
  const mine = b && !w.has(e, 'Person');
  // Lo que le gusta, lo que mejor le sale y lo que no le da miedo (lo que se le defendió y lo lastimó lo deja para lo último).
  // Y nota quién está flojo (rengo, enfermo, viejo, cría): ese le cuesta menos (ai/vitality.js), como los lobos que prueban la manada.
  const like = mine ? o => { const id = w.get(o, 'Species').id; return Math.max(0.15, Math.min(1.8, taste(b, id, me) || 0.4) * (0.75 + 0.5 * huntSkill(b, id, 0.4)) / fearCost(b, id, t) / foeCost(b, o, t)) * frailty(w, o) * showsUp(w, G, o); } : null, at = w.get(e, 'Position');
  let pals = null;                                                       // cuántos de los suyos tiene cerca para una presa que solo cae entre varios
  const few = () => { if (pals == null) { pals = 1; for (const o of w.query('Species', 'Brain', 'Health')) if (o !== e && w.get(o, 'Species').id === me && !foreign(w, e, o) && lifeStage(w, o) !== 'young' && !w.get(o, 'Brain').asleep && Math.hypot(w.get(o, 'Position').x - at.x, w.get(o, 'Position').y - at.y) < 12) pals++; } return pals < 3; };
  const tooBig = o => me === 'lion' && w.get(o, 'Species').id === 'elephant' ? few() : mine && isHard(w, e, o) && !dareHard(w, e, o, t);   // el lobo mide si puede con ese alce (ai/big-game.js); un león solo no se mete con la cría de un elefante
  const notices = (o, q) => { const d = Math.hypot(q.x - at.x, q.y - at.y); return d < 1.8 || inView(coverECS(w, e, o, at, q), d, r) || d <= hearRange(w, e, noiseOf(w, o)); };
  return nearest(w, e, r, o => {
    if (!alive(w, o) || !isPredatorOf(w, e, o) || tooBig(o) || w.get(o, 'Livestock')?.penned || w.get(o, 'Brain')?.inDen || w.get(o, 'Brain')?.inside || roosting(w, o)) return false;
    if (mine && shunned(b, w.get(o, 'Species').id, t, starving)) { passedBy(b, w.get(o, 'Species').id, t); return false; }   // le tomó miedo: la deja pasar
    if (mine && spares(b, o, t, starving)) return false;                  // a esa la quiere, o esa misma lo lastimó (ai/kith.js)
    if (mine && !starving && b.spotted?.some(s => s.e === o && t < s.until)) return false;   // esa lo vio venir hace un rato: la deja
    const seen = showsUp(w, G, o);
    if (seen < 1 && !starving) { const q = w.get(o, 'Position'); if (Math.hypot(q.x - at.x, q.y - at.y) > r * seen) return false; }   // blanco sobre la nieve: recién de cerca
    const q = w.get(o, 'Position'), rival = me === 'wolf' && w.get(o, 'Species').id === 'fox' && Math.hypot(q.x - at.x, q.y - at.y) < 7 && (atMeat(w, q) || hash(o, e, Math.floor(t / 3600)) < 0.06);   // al zorro que encuentra rondando una presa lo mata aunque no tenga hambre; al que cruza en otro lado casi siempre lo deja pasar, como los de verdad
    if (!notices(o, q)) return false;                                   // detrás de algo, y sin hacer ruido: no sabe que está ahí
    if (!rival && risky(w.get(o, 'Species').id) && hunger > RISKY_HUNGER) return false;   // otro cazador: solo con mucha hambre
    return starving ? hash(o, e, Math.floor(t / 600)) < 0.35 || !hidden(w, o, tick) : !guarded(w, o) && !hidden(w, o, tick);
  }, like);
};
export const tileOf = p => [Math.floor(p.x), Math.floor(p.y)];

const CROSSES = new Set(['boar', 'pig', 'cerdoli']);
// ¿Está durmiendo, o metida en otro lado? Salía a buscarla igual y volvía sin nada, una y otra vez, toda la noche: en vez de eso, se va a acostar con ella.
const abed = (w, e, o) => { const b = w.get(o, 'Brain'); return !!b && (b.asleep || (b.inside && b.inside !== w.get(e, 'Brain')?.inside)); };
// Hembra de la misma especie lista para aparearse, dentro del doble de la vista.
export function mateNear(w, e, tick) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id];
  const no = w.get(e, 'Brain')?.turnedDown;                           // la que lo rechazó hace poco no la vuelve a buscar
  const fit = (o, k) => k && w.get(o, 'Sex')?.sex === 'F' && canBreed(w, o, tick)
    && (id !== 'human' || (w.get(e, 'Family')?.partner === o && !abed(w, e, o)))   // los aldeanos, solo con su pareja, y si está despierta
    && (id === 'human' || w.has(e, 'Livestock') || (!kin(w, e, o) && !((no?.[o] ?? 0) > tick)));   // no con su madre, hija o hermana (se reconocen)
  const ok = o => fit(o, w.get(o, 'Species').id === id);
  return nearest(w, e, Math.max(sp.sight * 2, w.has(e, 'Livestock') ? 0 : sp.trail ?? 0), ok)   // trail: el que en celo sigue rastros de lejos (la víbora, el macho de suricata que visita a otros grupos)
    ?? (id === 'human' || w.has(e, 'Livestock') ? null : scentedMate(w, e, tick, ok))   // si no la ve: la que le trajo el viento (el olor de su celo)
    ?? (CROSSES.has(id) ? cousinNear(w, e, id, sp, tick, fit) : null);
}
// Sin ninguna de las suyas a mano, el jabalí y el cerdo pueden fijarse en la del otro (data/cerdoli.js), si no hay una cerca
// de por medio. El que no tiene a nadie de los suyos alrededor no se hace el difícil, y también sigue el olor de su celo.
function cousinNear(w, e, id, sp, tick, fit) {
  const alone = !nearest(w, e, 20, o => w.get(o, 'Species').id === id && w.has(o, 'Health'));
  if (!alone && !tempted(e, mindOf(w, e), Math.floor(tick / TICKS_PER_DAY))) return null;
  const penned = !!w.get(e, 'Livestock')?.penned, ok = o => fit(o, crossable(id, w.get(o, 'Species').id) && !!w.get(o, 'Livestock')?.penned === penned);
  return nearest(w, e, sp.sight * 2, ok) ?? (alone && !w.has(e, 'Livestock') ? scentedMate(w, e, tick, ok, 'heatX') : null);
}
// La hembra en celo que olió hace poco (ai/smell.js), si sigue en celo: lo que sabe es hacia dónde le llegó el olor.
function scentedMate(w, e, tick, ok, key = 'heat') {
  const h = w.get(e, 'Brain')?.[key];
  if (!h || tick - h.at > 600 || !w.has(h.id, 'Position') || !ok(h.id)) return null;
  const p = w.get(e, 'Position');
  return { e: h.id, d: Math.hypot(h.x - p.x, h.y - p.y), scent: h };
}

// Huevos sueltos al alcance (zorros y serpientes se los comen). Los del gallinero cercado quedan a salvo.
// Solo los huevos que sabe dónde están: los olió (el olor del nido le llega con el viento: ai/smell.js) o los ve de cerca.
export function eggNear(w, e, r) {
  const p = w.get(e, 'Position'), smelt = w.get(e, 'Brain')?.mem?.smell?.filter(m => m.k === 'huevos') ?? [];
  let best = null, bd = r;
  for (const g of w.query('Egg', 'Position')) {
    if (w.get(g, 'Egg').penned || w.get(g, 'Egg').species === w.get(e, 'Species').id) continue;
    const q = w.get(g, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d >= bd || (d > 3 && !smelt.some(m => Math.abs(m.x - q.x) <= 3 && Math.abs(m.y - q.y) <= 3))) continue;
    bd = d; best = g;
  }
  return best == null ? null : { e: best, d: bd };
}
