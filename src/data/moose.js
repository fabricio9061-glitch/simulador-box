import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';
import { ONLY_YOUNG } from './prey-age.js';

// El alce: qué es, qué come y quién lo come. main.js lo importa antes que nada, como a data/diggers.js. Cómo vive está en ai/moose.js.
SPECIES.moose = {
  name: 'Alce', names: { M: 'Alce', F: 'Alce hembra', youngM: 'Alce cría', youngF: 'Alce cría' }, diet: 'grass', walk: 0.045, run: 0.128, scale: 1.3,
  thirstDays: 3, hungerDays: 2.4, energyDays: 0.5, napAt: 0.3, alert: 0.45, shelter: 'forest', rut: 'astas', guards: 26, maxHp: 230, maxAgeDays: 140, adultDays: 24,
  nocturnal: false, sight: 8, meat: 130, berries: true,                    // ve poco; se guía por el oído y la nariz
  gestationDays: 9, restAfterBirth: 1, litter: [1, 1], twinChance: 0.25, mateSeasons: [2], condNeeded: 0.5,   // una vez por año: la brama en el tercer cuarto y la cría al empezar el siguiente
  colors: ['#5a4030', '#4c3628', '#6a4c38'], spot: '#8a6a50',
};
FOODWEB.moose = { name: 'Alce', level: 1, eats: ['hojas', 'pasto', 'bayas', 'frutos', 'hongos'] };
CAUSE.alce = 'moose';
// Al grande lo cazan los lobos en manada; el oso y el oso polar, solo a la cría.
SPECIES.wolf.prey.push('moose'); FOODWEB.wolf.eats.push('moose');
(SPECIES.bear.preyYoung ??= []).push('moose'); FOODWEB.bear.eats.push('moose'); (ONLY_YOUNG.bear ??= {}).moose = 'cría';
FOODWEB.human.eats.push('moose');
