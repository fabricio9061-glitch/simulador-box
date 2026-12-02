// Elige la tarea con mayor puntaje según el estado del animal (IA por utilidad).
import { SPECIES } from '../data/species.js';
import { threatNear, carcassNear, preyNear } from './senses.js';

const need = v => (1 - v) ** 2;           // 0 si está lleno, 1 si está vacío

function options(ctx, e) {
  const { w, clock } = ctx;
  const sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs');
  const restTime = sp.nocturnal ? !clock.isNight : clock.isNight;
  const eatJob = sp.diet === 'grass' ? 'Graze' : 'Hunt';
  const eating = w.get(e, 'Brain').job?.type === eatJob;
  const smell = sp.sight * (n.hunger < 0.5 ? 2.5 : 1.5);        // con hambre rastrea más lejos
  const foodVisible = sp.diet === 'grass' || carcassNear(w, e, smell) || preyNear(w, e, smell);
  return {
    Flee: sp.prey ? 0 : threatNear(w, e) ? 2 : 0,
    // empieza a comer con hambre; una vez comiendo, sigue hasta llenarse
    [eatJob]: !foodVisible ? 0 : n.hunger < (eating ? 0.97 : sp.diet === 'grass' ? 0.85 : 0.6) ? need(n.hunger) * 1.6 + 0.2 : 0,
    Sleep: n.energy < 0.12 ? 1.6 : restTime ? 0.4 + need(n.energy) * 0.5 : need(n.energy) ** 1.5,
    Wander: 0.08,
  };
}

export function think(ctx, e) {
  const brain = ctx.w.get(e, 'Brain'), scores = options(ctx, e);
  for (const [job, until] of Object.entries(brain.cooldown ?? {})) if (ctx.tick < until) scores[job] = 0;
  const current = brain.job?.type;
  const INERTIA = { Sleep: 0.3, Hunt: 0.4, Flee: 0.4 };           // no abandonar una persecución a medias
  if (current && scores[current] > 0) scores[current] += INERTIA[current] ?? 0.15;
  let best = 'Wander', top = -1;
  for (const [job, s] of Object.entries(scores)) if (s > top) { top = s; best = job; }
  return best;
}
