import { toxHeal } from '../world/mad.js';
import { woundOf } from '../world/bite-wound.js';
import { bleeding } from '../world/hunting.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hotNow } from '../world/climate.js';
import { dryAir } from '../world/desert.js';
import { hungerMul, tireMul, healMul } from '../ai/vitality.js';
import { hourOf } from '../core/calendar.js?v=923';
import { lifeStage } from '../entities/spawn.js';
import { dueSleep, sleepStep, windStep } from '../ai/sleep.js';
import { thrift } from '../world/cold-blood.js?v=923';

// El hambre, la sed, el cansancio, el sueño y el aliento. Qué es cada uno: ai/sleep.js. Vacíos, el hambre, la sed y (en la gente) el sueño dañan la salud.
const PATIENT = new Set(['aracne', 'sobek']);                          // no se echan a dormir: descansan la cabeza mientras esperan quietos
export function needsSystem(w, rainNow = false, grid = null, night = false) {
  const hot = !!grid && hotNow(grid, hourOf(grid.tickNow ?? 0));
  for (const e of w.query('Needs', 'Species')) {
    const n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
    const g = w.get(e, 'Genes'), brain = w.get(e, 'Brain'), running = w.get(e, 'Mover')?.run && w.get(e, 'Mover').path.length > 0;
    const vit = w.has(e, 'Vital');                                     // enfermo gasta más; viejo se cansa antes (ai/vitality.js)
    const hungerRate = (vit ? hungerMul(w, e) : 1) * (brain?.warm == null ? 1 : thrift(brain)) / (sp.hungerDays * TICKS_PER_DAY), energyRate = 1 / (sp.energyDays * TICKS_PER_DAY * g.stamina);
    const id = w.get(e, 'Species').id, young = lifeStage(w, e) === 'young', moving = w.get(e, 'Mover')?.path.length > 0, folk = w.has(e, 'Person');
    if (n.sleep == null) n.sleep = dueSleep(hourOf(grid?.tickNow ?? 0), night !== !!sp.nocturnal);
    n.sleep = sleepStep(n.sleep, id, brain.asleep || (brain.resting && PATIENT.has(id)), young);
    windStep(n, id, running, brain.asleep || brain.resting || !moving, g.stamina, hot);
    const save = brain?.asleep && brain.job?.huddle ? 0.85 : 1;       // apiñados en el frío: se dan calor y gastan menos
    if (brain.asleep) {
      n.hunger -= hungerRate * 0.5 * save;
      n.energy = Math.min(1, n.energy + energyRate * 5);
    } else if (brain.resting) {                                          // echado sin dormir: gasta poco y descansa algo
      n.hunger -= hungerRate * 0.8 * (w.has(e, 'Pregnancy') ? 1.3 : 1) * save;
      n.energy = Math.min(1, n.energy + energyRate * 4);           // echarse un rato alcanza para reponer el cuerpo; el sueño, no
    } else {
      n.hunger -= hungerRate * (running ? 1.6 : 1) * (w.has(e, 'Pregnancy') ? 1.3 : 1) * save;
      n.energy -= energyRate * (running ? 2.5 : moving ? 0.6 : folk ? 0.45 : 0.1) * (vit ? tireMul(w, e) : 1);
    }
    if (sp.thirstDays) {                                                // sed (el ganado del corral también: toma del bebedero, world/troughs.js)
      n.thirst = Math.max(0, (n.thirst ?? 1) - 1 / (sp.thirstDays * TICKS_PER_DAY) * (brain.asleep ? 0.4 : running ? 1.6 : 1) * (grid && !brain.inside && w.has(e, 'Position') ? dryAir(grid, w.get(e, 'Position').x, w.get(e, 'Position').y, night) : 1));
      if (rainNow && n.thirst < 1) n.thirst = Math.min(1, n.thirst + 0.4 / TICKS_PER_DAY);   // con lluvia lamen charcos y pasto mojado
    } else if (n.thirst != null) n.thirst = 1;
    n.hunger = Math.max(0, n.hunger); n.energy = Math.max(0, n.energy);
    n.cond = (n.cond ?? n.hunger) + (n.hunger - (n.cond ?? n.hunger)) / (3 * TICKS_PER_DAY);   // cómo viene comiendo estos días (la reserva del cuerpo)
    const hp = w.get(e, 'Health');
    if (hp.venom > 0) {                                                   // lo picó una víbora: el veneno le duele un rato (ai/fight.js)
      const d = Math.min(hp.venom, 0.03 + hp.venom * 0.004);
      hp.venom = hp.venom - d < 0.05 ? 0 : hp.venom - d; hp.hp -= d; hp.cause = hp.venomBy ?? 'serpiente';
    }
    if (n.thirst === 0) { hp.hp -= hp.max / (1.5 * TICKS_PER_DAY); hp.cause = 'sed'; }
    else if (n.hunger === 0) { hp.hp -= hp.max / TICKS_PER_DAY; hp.cause = 'hambre'; }        // muere en 1 día sin comer
    else if (n.sleep === 0 && folk) { hp.hp -= hp.max / (3 * TICKS_PER_DAY); hp.cause = 'agotamiento'; }   // los animales rendidos se desploman a dormir, no mueren
    else if (n.hunger > 0.5 && (n.thirst ?? 1) > 0.3 && hp.hp > 0 && hp.hp < hp.max && !(hp.venom > 0) && toxHeal(brain) && !woundOf(brain, grid?.tickNow ?? 0) && !bleeding(brain, grid?.tickNow ?? 0)) hp.hp = Math.min(hp.max, hp.hp + hp.max / (2 * TICKS_PER_DAY) * (w.has(e, 'Sick') ? 0.25 : 1) * (vit ? healMul(w, e) : 1));  // se cura comido
  }
}
