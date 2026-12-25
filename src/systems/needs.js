import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { dryAir } from '../world/desert.js';
import { hungerMul, tireMul, healMul } from '../ai/vitality.js';

// Hambre y energía bajan con el tiempo; dormir recupera energía. Vacías, dañan la salud.
// En invierno el cuerpo de los que comen pasto gasta menos: se mueven poco y bajan el ritmo (el ciervo de verdad baja
// mucho el ritmo del corazón en las noches de invierno); el ratón, dormido en su nido, se adormece del todo y casi no gasta.
const WINTER_SAVE = 0.7, TORPOR = 0.3;
export function needsSystem(w, rainNow = false, season = 0, grid = null, night = false) {
  for (const e of w.query('Needs', 'Species')) {
    const n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
    const g = w.get(e, 'Genes'), brain = w.get(e, 'Brain'), running = w.get(e, 'Mover')?.run;
    const vit = w.has(e, 'Vital');                                     // enfermo gasta más; viejo se cansa antes (ai/vitality.js)
    const hungerRate = (vit ? hungerMul(w, e) : 1) / (sp.hungerDays * TICKS_PER_DAY), energyRate = 1 / (sp.energyDays * TICKS_PER_DAY * g.stamina);
    const save = (season === 3 && sp.diet === 'grass' && sp.wildWinter !== false && !w.has(e, 'Livestock') ? WINTER_SAVE : 1)
      * (brain?.asleep && brain.job?.huddle ? 0.85 : 1);              // apiñados en invierno: se dan calor y gastan menos
    if (brain.asleep) {
      n.hunger -= hungerRate * (brain.hibernating ? 0.1 : save < 1 && sp.torpor && brain.inDen ? TORPOR : 0.5 * save);
      const deep = sp.deep && n.hunger > 0.75 ? 0.55 : 1;                // un carnívoro bien comido duerme más hondo y más largo
      n.energy = Math.min(1, n.energy + energyRate * 3 * deep);
    } else if (brain.resting) {                                          // echado sin dormir: gasta poco y descansa algo
      n.hunger -= hungerRate * 0.8 * (w.has(e, 'Pregnancy') ? 1.3 : 1) * save;
      n.energy = Math.min(1, n.energy + energyRate * 0.5);
    } else {
      n.hunger -= hungerRate * (running ? 1.6 : 1) * (w.has(e, 'Pregnancy') ? 1.3 : 1) * save;
      n.energy -= energyRate * (running ? 2.5 : 1) * (vit ? tireMul(w, e) : 1);
    }
    if (sp.thirstDays && !w.get(e, 'Livestock')?.penned) {               // sed (el ganado del corral toma del bebedero)
      n.thirst = Math.max(0, (n.thirst ?? 1) - 1 / (sp.thirstDays * TICKS_PER_DAY) * (brain.hibernating ? 0.1 : brain.asleep ? 0.4 : running ? 1.6 : 1) * (grid && !brain.hibernating && !brain.inside && w.has(e, 'Position') ? dryAir(grid, w.get(e, 'Position').x, w.get(e, 'Position').y, night) : 1));   // hibernando casi no pierde agua (la saca de la grasa)
      if (rainNow && n.thirst < 1) n.thirst = Math.min(1, n.thirst + 0.4 / TICKS_PER_DAY);   // con lluvia lamen charcos y pasto mojado
    } else if (n.thirst != null) n.thirst = 1;
    n.hunger = Math.max(0, n.hunger); n.energy = Math.max(0, n.energy);
    n.cond = (n.cond ?? n.hunger) + (n.hunger - (n.cond ?? n.hunger)) / (3 * TICKS_PER_DAY);   // cómo viene comiendo estos días (la reserva del cuerpo)
    const hp = w.get(e, 'Health');
    if (hp.venom > 0) {                                                   // lo picó una víbora: el veneno le duele un rato (ai/fight.js)
      const d = Math.min(hp.venom, 0.03 + hp.venom * 0.004);
      hp.venom = hp.venom - d < 0.05 ? 0 : hp.venom - d; hp.hp -= d; hp.cause = 'serpiente';
    }
    if (n.thirst === 0) { hp.hp -= hp.max / (1.5 * TICKS_PER_DAY); hp.cause = 'sed'; }
    else if (n.hunger === 0) { hp.hp -= hp.max / TICKS_PER_DAY; hp.cause = 'hambre'; }        // muere en 1 día sin comer
    else if (n.energy === 0 && w.has(e, 'Person')) { hp.hp -= hp.max / (3 * TICKS_PER_DAY); hp.cause = 'agotamiento'; }   // los animales rendidos se desploman a dormir, no mueren
    else if (n.hunger > 0.5 && (n.thirst ?? 1) > 0.3 && hp.hp > 0 && hp.hp < hp.max && !(hp.venom > 0)) hp.hp = Math.min(hp.max, hp.hp + hp.max / (2 * TICKS_PER_DAY) * (w.has(e, 'Sick') ? 0.25 : 1) * (vit ? healMul(w, e) : 1));  // se cura comido
  }
}
