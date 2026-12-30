// Lo que hace el cuerpo enfermo, lastimado o viejo (ai/vitality.js).
// Convalesce: se aparta de los suyos a un lugar con reparo (una mata, un árbol), lejos de donde recuerda peligro, y se
// echa. Así hacen los animales enfermos de verdad: se mueven poco, duermen más y se alejan del grupo (eso además protege
// a la manada del contagio). El rengo hace lo mismo para descansar la pata; el viejo, para recuperar el aliento.
// Se levanta si tiene hambre o sed de verdad, o si se curó.
import { dryFor } from '../dry-bed.js';
import { findPath } from '../pathfinding.js';
import { SPECIES } from '../../data/species.js';
import { tileOf } from '../senses.js';
import { dangerAt } from '../mind.js';
import { shelterAt } from '../../world/animal-life.js';
import { vitalOf, senescence } from '../vitality.js';
import { waterFor } from '../utility.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { kindred } from '../../data/cerdoli.js';
import { restPlace } from '../../world/sick-ways.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const gates = ctx.w.get(e, 'Mover').gates ?? !!SPECIES[ctx.w.get(e, 'Species').id].opensGates;
  const path = findPath(ctx.grid, x, y, tx, ty, { gates, ...opts });
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};

// El lugar: con reparo, sin peligro recordado y lejos de los otros de su especie (el enfermo; el rengo y el viejo no se
// apartan tanto: la manada los protege).
// La peste, cada especie a su manera (P, world/sick-ways.js): el conejo junto a su cueva, el elefante con los suyos, la víbora al sol.
function spot(ctx, e, apart, P) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), [x, y] = tileOf(p), b = w.get(e, 'Brain'), id = w.get(e, 'Species').id;
  const others = [];
  for (const o of w.query('Species', 'Position')) {
    if (o === e || !kindred(w.get(o, 'Species').id, id)) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) < 12 && Math.abs(q.y - p.y) < 12) others.push(q);
  }
  const dry = dryFor(w, e, grid);
  let best = null, bs = -Infinity;
  for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
    const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy);
    if (d > 7 || !grid.inside(tx, ty) || !grid.passable(tx, ty) || !dry(tx, ty)) continue;
    let near = 0;
    for (const q of others) { const k = Math.hypot(q.x - tx, q.y - ty); if (k < 4) near += (4 - k) / 4; }
    const s = shelterAt(grid, tx, ty) * 1.2 * (P?.shade ?? 1) - dangerAt(b, tx, ty) * 1.5 - d * 0.08 - (P?.near < 0 ? Math.min(1.5, near) : near) * (P ? P.near : apart ? 0.6 : 0.05) - (P?.home ? Math.min(12, Math.hypot(P.home[0] - tx, P.home[1] - ty)) * 0.4 : 0);
    if (s > bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}

const GOING = { cueva: 'Con fiebre: vuelve a su madriguera', junto: 'Con fiebre: busca a los suyos', sol: 'Con fiebre: busca el sol', mata: 'Con fiebre: busca dónde esconderse' };
const LYING = { cueva: 'Con fiebre, en una bola junto a su madriguera', junto: 'Con fiebre, descansa al lado de los suyos', sol: 'Con fiebre, descansa al sol', mata: 'Con fiebre, se esconde y tiembla' };
export const VITAL_JOBS = {
  Convalesce: {
    label: 'Descansando, enfermo',
    start(ctx, e, job) {
      const { w } = ctx, v = vitalOf(w, e), b = w.get(e, 'Brain'), fem = w.get(e, 'Sex')?.sex === 'F';
      const ill = (v?.ill?.sev ?? 0) > 0.25;
      job.why = ill ? 'ill' : (v?.injury?.sev ?? 0) > 0.25 ? 'leg' : 'old';
      const P = ill && (v.ill.k === 'peste' || v.ill.k === 'mutageno') ? restPlace(w, e, w.get(e, 'Species').id) : null, s = spot(ctx, e, ill, P); job.way = P?.way;
      job.ok = !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 600 });
      job.t = 0; job.lying = false;
      job.label = job.why === 'ill' ? GOING[job.way] ?? 'Se aparta de los suyos, enfermo' : job.why === 'leg' ? 'Renqueando, busca dónde echarse' : `${fem ? 'Vieja' : 'Viejo'} y cansado: busca dónde echarse`;
      if (job.why === 'old' && fem) job.label = 'Vieja y cansada: busca dónde echarse';
      b.resting = false;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), v = vitalOf(w, e), fem = w.get(e, 'Sex')?.sex === 'F';
      if (!job.ok) return 'FAIL';
      if (++job.t > 900) return 'DONE';
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      if (!job.lying) { job.lying = true; b.resting = true; }
      const ill = v?.ill?.sev ?? 0, hurt = v?.injury?.sev ?? 0;
      if ((n?.hunger ?? 1) < 0.3 || (n?.thirst ?? 1) < 0.3) return 'DONE';
      if (job.why === 'ill' && ill < 0.15) return 'DONE';
      if (job.why === 'leg' && hurt < 0.2) return 'DONE';
      if (job.why === 'old' && (n?.energy ?? 1) > 0.9 && senescence(w, e) < 0.99) return 'DONE';
      job.label = job.why === 'ill'
        ? (v?.ill?.k === 'sarna' ? 'Echado aparte, rascándose' : v?.ill?.k === 'mixo' ? 'Echado en un rincón, con los ojos hinchados' : LYING[job.way] ?? `Echado aparte, ${fem ? 'enferma' : 'enfermo'} y sin hambre`)
        : job.why === 'leg' ? 'Echado, descansando la pata' : 'Echado, recuperando el aliento';
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.resting = false; b.convAt = ctx.tick + (['peste', 'mutageno'].includes(vitalOf(ctx.w, e)?.ill?.k) ? 60 : 300) + Math.floor(ctx.rng() * 400); },
  },

  // Revolcarse en el barro (jabalí, chancho): no transpiran, así que con calor van a la orilla y se embarran enteros. El
  // barro los refresca un buen rato (al sol se seca de a poco) y les saca los bichos de la piel.
  Wallow: {
    label: 'Va a revolcarse en el barro',
    start(ctx, e, job) {
      const t = waterFor(ctx, e);
      job.ok = !!t && goTo(ctx, e, t[0], t[1], { maxNodes: 1500 });
      job.t = 0; job.rolling = 0;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain');
      if (!job.ok) return 'FAIL';
      if (++job.t > 1200) return 'DONE';
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      b.resting = true;
      job.label = 'Revolcándose en el barro: hace calor y no transpira';
      if (++job.rolling > 160) { b.mudUntil = tick + Math.round(TICKS_PER_DAY * 0.35); return 'DONE'; }
      return 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = false; b.wallowAt = ctx.tick + (job.rolling > 160 ? 0 : 600); },
  },
};
