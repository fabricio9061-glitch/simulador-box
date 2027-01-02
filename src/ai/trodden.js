// Que la pisen no es lo mismo que pasarle cerca (v766). Lo vio el dueño: un león le pasó por encima a una víbora cornuda enterrada y ella no hizo nada (30 dic).
//
// La que está quieta o enterrada confía en que no la ven, y al que solo pasa cerca lo deja pasar. Pero si le ponen una pata encima lo siente, esté despierta o dormida, y
// ahí decide ella: pica, avisa (la cornuda raspa las escamas; la cobra se para), se escapa o, si está bajo la arena y el otro no pesa mucho, aguanta quieta.
// La víbora cornuda es más bien mansa: avisa frotando las escamas antes de picar (animaldiversity.org/accounts/Cerastes_cerastes). A otras víboras, que las toquen cerca de la
// cabeza y el calor las hace picar más seguido (Alves-Nunes, 2024, con yararás; el estudio se retiró por un permiso, no por los datos: tomarlo con cuidado).
// Cuánto pesa cada cosa en la decisión lo pusimos nosotros.
//
// · treadTick: cada 3 pasos mira si alguien que camina le apoya el cuerpo encima a una serpiente. Lo llama systems/ai.js.
// · TRODDEN_JOB: lo que se le ve hacer después (se suma en JOBS, systems/ai.js; el puntaje, en ai/snakes.js).
import { isSnake, VENOMOUS } from '../data/snake-kinds.js?v=932';
import { SPECIES } from '../data/species.js';
import { halfOf, deep } from '../world/bodies-apart.js';
import { lifeStage } from '../entities/spawn.js';
import { dozing } from '../world/critter-mind.js';
import { floatText, burst } from '../core/fx.js';
import { mindOf, remember } from './mind.js';
import { learnerF, stepBite, HUGE, SLIGHT, GROUND } from './fight.js';
import { count, memoOf } from './ethology.js';

const isE = x => typeof x === 'number', at = (w, x) => (isE(x) ? w.get(x, 'Position') : x);
const TROD = new WeakMap();                                               // el Brain de la serpiente: quién la pisó, cuándo y qué decidió. No se guarda: dura segundos
export const trodOf = (b, tick) => { const T = TROD.get(b); return T && tick - T.at < 12 && T.how !== 'still' && !T.done ? T : null; };

const names = (job, x) => { if (job) for (const k in job) if (job[k] === x) return true; return false; };
// ¿Le apoya el cuerpo encima? El cuerpo es la misma elipse que en world/bodies-apart.js.
function onTop(w, s, p, o, q) {
  const a = halfOf(w, o), b = halfOf(w, s); return Math.hypot((q.x - p.x) / (a + b), (q.y - p.y) / (deep(a) + deep(b))) < 0.7;
}
export function treadTick(w, grid, rng, tick) {
  if (tick % 3 || grid.arena) return;
  let feet = null;
  for (const s of w.query('Species', 'Position', 'Brain', 'Health')) {
    if (!isSnake(w.get(s, 'Species').id) || w.has(s, 'Carcass')) continue;
    const b = w.get(s, 'Brain'), m = w.get(s, 'Mover'), p = w.get(s, 'Position');
    if (b.inDen || b.perched != null || b.held != null || b.mad || m?.swim || m?.aloft || w.get(s, 'Health').hp <= 0) continue;
    feet ??= walkers(w, grid);
    if (b.asleep && !b.buried) quake(w, grid, rng, tick, s, b, p, feet);
    for (const o of feet) {
      const q = at(w, o); if (o === s || Math.abs(q.x - p.x) > 2.5 || Math.abs(q.y - p.y) > 1) continue;
      if (!onTop(w, s, p, o, q) || b.job?.type === 'Hunt' && names(b.job, o) || (isE(o) ? names(w.get(o, 'Brain')?.job, s) : o.prey?.e === s)) continue;   // el que la caza, o el que ella caza, está en otra cosa
      const T = TROD.get(b); if (T && (T.foe === o ? tick - T.at < 45 : tick - T.at < 12)) continue;
      trodden(w, grid, rng, tick, s, o, T); break;
    }
  }
}
// Duerme al aire libre y pasa cerca uno enorme: no lo ve, pero el suelo tiembla y las serpientes lo sienten por la mandíbula y el cuerpo (Christensen, 2012, con pitones reales:
// pubmed.ncbi.nlm.nih.gov/22189777). La enterrada confía en su escondite. La que se despierta decide: la nerviosa se va, la tranquila lo mira pasar quieta. Hasta dónde se siente
// cada uno (QUAKE, en casillas) es nuestro.
const QUAKE = { elephant: 4, coloso: 6, atomo: 6, socavon: 5, encono: 4.5, raigon: 4.5, engendro: 4, sobek: 3.5, cow: 1.6, moose: 1.8, unicorn: 1.5, bear: 1.6 }, FELT = new WeakMap();
function quake(w, grid, rng, tick, s, b, p, feet) {
  const F = FELT.get(b); if (F && tick - F.at < 40) return;
  for (const o of feet) {
    if (!isE(o)) continue; const id = w.get(o, 'Species').id, R = (QUAKE[id] ?? 0) * (lifeStage(w, o) === 'young' ? 0.5 : 1), q = R && at(w, o); if (!R) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > R || F?.foe === o && tick - F.at < 900) continue;
    FELT.set(b, { foe: o, at: tick });
    const m = mindOf(w, s); if (rng() > (1.25 - d / R) * (0.45 + 0.6 * m.nervous)) return;   // de lejos, o si duerme profundo, ni se entera
    const run = rng() < (1 - 0.6 * d / R) * (0.25 + 0.9 * m.nervous) * (1 - 0.5 * m.bold) * (0.4 + 0.6 * (b.warm ?? 0.7));
    b.asleep = false; b.nextThink = tick; b.fight = { k: id, at: tick, role: run ? 'quake-flee' : 'quake-still' }; count(grid, `tiembla:${run ? 'flee' : 'still'}`);
    if (run) { b.resting = false; b.retreat = { x: q.x, y: q.y, until: tick + 90 }; }
    return;
  }
}
// Los que andan por el suelo y pesan algo.
function walkers(w, grid) {
  const out = [];
  for (const o of w.query('Species', 'Position', 'Mover', 'Health')) {
    const id = w.get(o, 'Species').id, m = w.get(o, 'Mover'), b = w.get(o, 'Brain');
    if (SLIGHT.has(id) || isSnake(id) || w.has(o, 'Carcass') || !m.path?.length || m.aloft || m.swim || b?.inside || b?.inDen || b?.canoe != null || b?.job?.aboard || w.get(o, 'Livestock')?.penned) continue;
    out.push(o);
  }
  for (const c of grid.critters ?? []) if (GROUND.has(c.k) && !c.gone && !((c.z ?? 0) > 0.1) && !dozing(c) && (c.k !== 'caiman' || c.s === 'trek')) out.push(c);
  return out;
}

// Cuánto pica según dónde la tocan (v775), como la yarará de ese estudio: 44 % la cabeza, 20 % el medio, 11 % la cola, y las crías el doble (el dueño lo aprobó el 31 dic).
// FIERCE: la culebra es más mansa y la boa un poco más brava. Es nuestro, igual que lo que suman los nervios, el calor, el peso del otro y que la pisen dos veces.
const BITE = { head: 0.44, mid: 0.2, tail: 0.11 }, FIERCE = { snake: 0.7, viper: 1, cobra: 1, boa: 1.1 };
function touched(b, p, q, half, rng) {
  if (b.asleep || b.buried) { const r = rng(); return r < 0.25 ? 'head' : r < 0.75 ? 'mid' : 'tail'; }   // enroscada o tapada: donde caiga la pata
  const f = (q.x - p.x) * (p.face ?? 1) / half; return f > 0.35 ? 'head' : f < -0.35 ? 'tail' : 'mid';
}
function trodden(w, grid, rng, tick, s, o, last) {
  const b = w.get(s, 'Brain'), sm = mindOf(w, s), p = w.get(s, 'Position'), q = at(w, o), id = isE(o) ? w.get(o, 'Species').id : o.k, slept = !!b.asleep, under = !!b.buried;
  const sid = w.get(s, 'Species').id, again = last && last.foe === o && tick - last.at < 300, part = touched(b, p, q, halfOf(w, s), rng);
  const chance = Math.min(0.95, BITE[part] * (FIERCE[sid] ?? 1) * (0.5 + sm.nervous) * (0.65 + 0.5 * (b.warm ?? 0.7)) * (HUGE.has(id) ? 1.15 : 1) * (lifeStage(w, s) === 'young' ? 2 : 1) * (again ? 2 : 1));
  let how = 'bite';
  if (rng() >= chance) {                                                  // no pica: avisa, se escapa o aguanta quieta
    const wish = {
      warn: again && last.how === 'warn' ? 0.05 : 0.2 + 0.25 * sm.bold,
      flee: 0.35 + 0.4 * sm.nervous * (1 - 0.5 * sm.bold),
      still: under && !again ? 0.45 * (1 - sm.nervous) * (HUGE.has(id) ? 0.2 : 0.6) : 0,
    };
    let r = rng() * (wish.warn + wish.flee + wish.still); how = 'flee'; for (const k in wish) if ((r -= wish[k]) < 0) { how = k; break; }
  }
  if (how === 'warn' && !VENOMOUS.has(sid)) how = 'flee';   // la culebra y la boa no tienen con qué asustar
  TROD.set(b, { foe: o, at: tick, how });
  b.asleep = false; b.fight = { k: id, at: tick, role: how === 'bite' ? 'trod' : `trod-${how}`, slept: slept || undefined };
  count(grid, `pisada:${how}`);
  if (how === 'still') return;
  if (under) burst(p.x, p.y, 'dust', rng);
  b.resting = false; b.nextThink = tick;
  if (how === 'bite') { stepBite(w, rng, tick, s, o, q, true); return; }
  if (how === 'warn') { floatText(p.x, p.y - 0.4, '¡Sss!', '#e0c890'); hush(w, rng, tick, o, p, sid); }
}
// El que oye el aviso debajo de la pata: casi todos pegan un salto. La gente se acuerda del lugar y sigue con lo suyo.
function hush(w, rng, tick, o, p, sid) {
  const L = learnerF(w, o); if (!L) return; remember(L, 'danger', Math.floor(p.x), Math.floor(p.y), tick, 0.6, sid);
  if (isE(o) && !w.has(o, 'Person') && !SPECIES[w.get(o, 'Species').id].mutant && rng() < 0.6 + 0.35 * mindOf(w, o).nervous) { L.retreat = { x: p.x, y: p.y, until: tick + 80 }; L.nextThink = tick; }
}

const SAYS = { bite: 'La pisaron: se da vuelta y pica', warn: 'La pisaron: avisa que la dejen en paz', flee: 'La pisaron: se escapa' };
export const TRODDEN_JOB = {
  label: 'La pisaron',
  start(ctx, e, job) { const { w } = ctx, T = TROD.get(w.get(e, 'Brain')); w.get(e, 'Mover').path = []; Object.assign(job, { t: 0, how: T?.how ?? 'flee', label: SAYS[T?.how] ?? SAYS.flee }); job.by = T?.foe; if (T) T.done = true; },
  step(ctx, e, job) {
    const { w } = ctx, p = w.get(e, 'Position'), q = job.by != null && (isE(job.by) ? w.has(job.by, 'Health') : !job.by.gone) ? at(w, job.by) : null; job.t++;
    if (!q || job.how === 'flee') return 'DONE';
    p.face = q.x >= p.x ? 1 : -1; job.strike = job.how === 'bite' && job.t < 14;
    return job.t < 14 || job.t < 110 && Math.hypot(q.x - p.x, q.y - p.y) < 2.2 ? 'RUNNING' : 'DONE';
  },
  end(ctx, e, job) {                                                      // ya la encontraron: se va y se entierra en otro lado
    const { w, tick } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), q = job.by != null && (isE(job.by) ? w.has(job.by, 'Position') : true) ? at(w, job.by) : p;
    b.retreat = { x: q.x, y: q.y, until: tick + (job.how === 'flee' ? 110 : 60) }; memoOf(b).noSand = tick + 90; job.by = null;
  },
};
// Lo que piensa después (ai/fight.js: fightThought). k: "un león".
export const trodSay = (f, k) => {
  if (f.role === 'quake-flee') return `Me despertó el suelo temblando: viene ${k}. Me voy antes de que me pise.`;
  if (f.role === 'quake-still') return `El suelo tiembla: pasa ${k}. Si no me muevo, no me ve.`;
  const K = k.charAt(0).toUpperCase() + k.slice(1), when = f.slept ? `¡Estaba dormida y me pisó ${k}!` : `¡${K} me pisó!`;
  return { trod: `${when} Me di vuelta y le clavé los colmillos.`, 'trod-warn': `${when} Le avisé que acá estoy yo.`, 'trod-flee': `${when} Me voy a otro lado.`, 'trod-still': `${when} No me moví: no se dio cuenta.` }[f.role] ?? null;
};
