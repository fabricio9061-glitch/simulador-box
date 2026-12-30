import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// La nutria de río: qué es, qué come y quién la come. main.js la importa antes que nada, como a data/diggers.js. Cómo vive está en
// ai/otters.js; cómo nada, en world/otter-swim.js; su guarida en la orilla, en world/warren.js (KIND).
SPECIES.otter = {
  name: 'Nutria', names: { M: 'Nutria', F: 'Nutria hembra', youngM: 'Nutria cachorro', youngF: 'Nutria cachorra' }, diet: 'dig', walk: 0.036, run: 0.088, scale: 0.54, heft: 0.72,   // en tierra es torpe: lo suyo es el agua
  thirstDays: 5, hungerDays: 2, energyDays: 0.8, napAt: 0.3, alert: 0.8, shelter: 'bush', burrow: true, maxHp: 45, maxAgeDays: 130, adultDays: 16, swims: true,
  nocturnal: true, sight: 8, meat: 7,
  gestationDays: 5, restAfterBirth: 5, litter: [2, 3], twinChance: 0, condNeeded: 0.55, colors: ['#6b4a34', '#5f412d', '#76533b'], spot: '#cdb497',
};
FOODWEB.otter = { name: 'Nutria', level: 3, eats: ['carpa', 'trucha', 'pezsol', 'bagre', 'lisa', 'sardina', 'caballa', 'lenguado', 'pezloro', 'frog', 'axolotl', 'crab'] };
CAUSE.nutria = 'otter';
// En tierra la agarran el lobo y el yaguareté; el águila, solo a las crías.
SPECIES.wolf.prey.push('otter'); FOODWEB.wolf.eats.push('otter');
FOODWEB.jaguar?.eats.push('otter');
