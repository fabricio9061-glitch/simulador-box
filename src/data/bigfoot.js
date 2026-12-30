import { TICKS_PER_DAY } from '../core/time.js';
import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// Pie Grande. Ninguna isla empieza con uno y no tiene crías. Se lo pone desde el menú Vida, y además hay uno que aparece solo cada tanto y se va (pedido
// del dueño, 30 dic: world/bigfoot-visit.js).
// Lo que se cuenta de él (dos metros y medio a tres, en dos patas, peludo, sin cuello, los brazos largos, el olor, anda de noche, golpea los troncos y tira
// piedras, deja huellas enormes y se va cuando lo miran) es lo que se ve acá. Cómo vive está en ai/bigfoot.js; qué hace la gente que lo ve, en
// world/bigfoot-sight.js; el cuerpo, en render/bigfoot-body.js.
SPECIES.bigfoot = {
  name: 'Pie Grande', names: { M: 'Pie Grande', F: 'Pie Grande', youngM: 'Pie Grande', youngF: 'Pie Grande' }, legend: true, diet: 'grass', walk: 0.058, run: 0.115, scale: 1,
  fem: 0.92, femHp: 0.85, thirstDays: 2.5, hungerDays: 1.8, energyDays: 1.5, napAt: 0.25, alert: 0.9, shelter: 'tree', deep: true, guards: 6, maxHp: 420, maxAgeDays: 320, adultDays: 48,
  nocturnal: true, sight: 13, meat: 110, berries: true, bite: 1.5, gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6,
  colors: ['#6e4a34', '#5c4032', '#7d5638', '#4b3a34'], spot: '#8a6a50',
};
FOODWEB.bigfoot = { name: 'Pie Grande', level: 1, eats: ['hojas', 'bayas', 'frutos', 'trucha', 'carpa', 'bagre'] };
CAUSE['pie grande'] = 'bigfoot';
FOODWEB.shark.eats.push('bigfoot');                                       // el que termina en el mar abierto, como cualquier animal grande

export const PRINTS = 1.4 * TICKS_PER_DAY;                                // cuánto duran sus huellas (la lluvia las borra antes)
export const KNOCK_EVERY = 16;                                            // un golpe en el tronco cada tantos ticks: lo siguen él (ai/bigfoot.js) y su dibujo
for (const id of ['sheep', 'goat', 'chicken', 'rabbit', 'deer', 'dog', 'cat']) if (SPECIES[id]) SPECIES[id].fears = [...SPECIES[id].fears ?? [], 'bigfoot'];   // el olor y el tamaño los espantan
