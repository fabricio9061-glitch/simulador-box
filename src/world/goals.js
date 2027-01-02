import { voiceOf } from './polity.js?v=939';
import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { BUILD } from './build.js';
import { lifeStage } from '../entities/spawn.js';
import { pensOf } from './ranch.js?v=939';

// Metas de la aldea: el líder no solo reacciona, se propone algo y lo va cumpliendo por pasos. Cada paso pone a más
// gente en la tarea que hace falta (talar, minar, sembrar, construir, domar). Cuando un paso se cumple pasa al
// siguiente; cuando termina la meta (o deja de tener sentido) elige otra. Se ve en el panel del líder y en el registro.
const has = (w, e) => e != null && w.has(e, 'Structure');
const pending = (grid, v, k) => grid.planList.some(i => grid.plan[i] === k && grid.planOwner[i] === (v.id ?? 0));

function facts(w, grid, v) {
  const st = v.storage != null ? w.get(v.storage, 'Inventory') : null;
  let people = 0, adults = 0, beds = 0, used = 0;
  for (const e of w.query('Person', 'Health')) { people++; if (lifeStage(w, e) !== 'young') adults++; }
  for (const h of v.huts) if (has(w, h)) { const s = w.get(h, 'Structure'); beds += s.beds ?? 0; used += s.owners?.length ?? 0; }
  return { st, people, adults, freeBeds: beds - used, wood: countOf(st, 'wood'), stone: countOf(st, 'stone'), wheat: countOf(st, 'wheat'),
    livestock: pensOf(grid, v).reduce((a, p) => a + p.cows, 0), pens: pensOf(grid, v).length };   // los suyos: antes contaba los de todos los pueblos
}

export const GOALS = [
  { id: 'houses', name: 'Casas para las familias nuevas', when: (w, g, v, f) => f.freeBeds <= 0 && f.people >= 3,
    steps: [
      { label: 'juntar 12 de madera', task: 'logger', done: (w, g, v, f) => f.wood >= 12 || pending(g, v, BUILD.HUT) },
      { label: 'levantar las chozas', task: 'builder', done: (w, g, v, f) => f.freeBeds > 0 && !pending(g, v, BUILD.HUT) },
    ] },
  { id: 'herd', name: 'Criar animales en un corral', when: (w, g, v, f) => (f.pens > 0 || pending(g, v, BUILD.FENCE)) && f.livestock < 3,   // antes que el molino: leche, huevos, lana y carne todos los días
    steps: [
      { label: 'juntar madera para la cerca', task: 'logger', done: (w, g, v, f) => f.wood >= 10 || (f.pens > 0 && !pending(g, v, BUILD.FENCE)) },
      { label: 'cerrar el corral', task: 'builder', done: (w, g, v, f) => f.pens > 0 && !pending(g, v, BUILD.FENCE) },
      { label: 'domar 3 animales', task: 'herder', done: (w, g, v, f) => f.livestock >= 3 },
    ] },
  { id: 'mill', name: 'Hacer pan: un molino', when: (w, g, v, f) => !has(w, v.mill) && v.huts.length >= 3,
    steps: [
      { label: 'cosechar 20 de trigo', task: 'farmer', done: (w, g, v, f) => f.wheat >= 20 || pending(g, v, BUILD.MILL) },
      { label: 'juntar 12 de madera', task: 'logger', done: (w, g, v, f) => f.wood >= 12 || pending(g, v, BUILD.MILL) },
      { label: 'construir el molino', task: 'builder', done: (w, g, v) => has(w, v.mill) },
    ] },
  { id: 'smithy', name: 'Herramientas: una herrería', when: (w, g, v, f) => !has(w, v.smithy) && f.adults >= 8,
    steps: [
      { label: 'juntar 15 de piedra', task: 'miner', done: (w, g, v, f) => f.stone >= 15 || pending(g, v, BUILD.SMITHY) },
      { label: 'construir la herrería', task: 'builder', done: (w, g, v) => has(w, v.smithy) },
    ] },
  { id: 'stonewall', name: 'Muralla de piedra', when: (w, g, v, f) => v.walled && !v.stoneWalls && f.people >= 14,
    steps: [
      { label: 'juntar 20 de piedra', task: 'miner', done: (w, g, v, f) => f.stone >= 20 || v.stoneWalls },
      { label: 'cambiar la empalizada por piedra', task: 'builder', done: (w, g, v) => v.stoneWalls && !pending(g, v, BUILD.WALL) },
    ] },
];

export function goalSystem(w, grid, v, tick) {
  if (!v?.center || v.storage == null || tick % 600) return null;
  const f = facts(w, grid, v), day = Math.floor(tick / TICKS_PER_DAY) + 1, log = t => (v.log ??= []).push({ day, text: t });
  let g = v.goal && GOALS.find(x => x.id === v.goal.id);
  if (g) {
    const s = g.steps[v.goal.step];
    if (s?.done(w, grid, v, f)) {
      v.goal.step++;
      if (v.goal.step >= g.steps.length) { log(`¡Meta cumplida: ${g.name.toLowerCase()}!`); v.goal = null; g = null; }
      else log(`Meta "${g.name}": paso ${v.goal.step + 1} de ${g.steps.length}, ${g.steps[v.goal.step].label}`);
    } else if (!g.when(w, grid, v, f) && v.goal.step === 0) { v.goal = null; g = null; }   // ya no hace falta
    else if (tick - v.goal.since > 8 * TICKS_PER_DAY) {          // no se pudo: aprende a no intentarlo enseguida
      log(`${voiceOf(v)} abandonó la meta "${g.name}" y la dejará para más adelante`);
      (v.goalFail ??= {})[g.id] = tick; v.goal = null; g = null;
    }
  }
  if (!g) {
    const tried = x => tick - (v.goalFail?.[x.id] ?? -1e9) < 12 * TICKS_PER_DAY;   // lo que falló hace poco, todavía no
    g = GOALS.find(x => x.id !== v.lastGoal && !tried(x) && x.when(w, grid, v, f)) ?? GOALS.find(x => !tried(x) && x.when(w, grid, v, f));
    if (!g) return null;
    v.goal = { id: g.id, step: 0, since: tick }; v.lastGoal = g.id;
    log(`${voiceOf(v)} se propuso una meta: ${g.name.toLowerCase()} (primero, ${g.steps[0].label})`);
  }
  return v.goal;
}

// Para el reparto de tareas: la tarea del paso actual pesa más.
export function goalTask(v) {
  const g = v?.goal && GOALS.find(x => x.id === v.goal.id);
  return g?.steps[v.goal.step]?.task ?? null;
}
export function goalText(v) {
  const g = v?.goal && GOALS.find(x => x.id === v.goal.id);
  return g ? `${g.name} · paso ${v.goal.step + 1}/${g.steps.length}: ${g.steps[v.goal.step].label}` : '';
}
