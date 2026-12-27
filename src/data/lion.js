import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';
import { ONLY_YOUNG } from './prey-age.js';

// El león: qué es, qué come y quién lo come. main.js lo importa antes que nada, como a data/moose.js. Cómo vive está en ai/lions.js.
SPECIES.lion = {
  name: 'León', names: { M: 'León', F: 'Leona', youngM: 'Leoncito', youngF: 'Leoncita' }, diet: 'meat', walk: 0.045, run: 0.135, scale: 1.15,
  thirstDays: 4, hungerDays: 5, energyDays: 0.5, napAt: 0.45, alert: 0.5, shelter: 'tree', deep: true, pack: true, guards: 24, maxHp: 170, maxAgeDays: 110, adultDays: 24,
  nocturnal: true, sight: 14, meat: 80, attack: 26, meal: 20,
  rush: 5, sprint: 110,                                                   // se arrima caminando, corre recién al final y se cansa enseguida (ai/jobs/animal-jobs.js: Hunt)
  gestationDays: 10, restAfterBirth: 2, litter: [1, 3], twinChance: 0, condNeeded: 0.65, wean: 0.38,
  prey: ['cow', 'deer', 'boar', 'pig', 'cerdoli', 'goat', 'sheep', 'aardvark', 'rabbit'], preyYoung: ['elephant'], hungryPrey: ['human'],
  colors: ['#cfa05c', '#c2914f', '#dab06e'], spot: '#a8783e',
};
FOODWEB.lion = { name: 'León', level: 4, eats: [...SPECIES.lion.prey, 'elephant', 'human', 'carroña'] };
CAUSE['león'] = 'lion';
(ONLY_YOUNG.lion ??= {}).elephant = 'cría';                               // y solo entre varias (ai/senses.js)
// El que termina en el mar abierto, como cualquier animal grande.
FOODWEB.shark.eats.push('lion');
SPECIES.human.fears.push('lion');
