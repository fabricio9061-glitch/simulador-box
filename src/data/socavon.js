import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Socavón: el enano al que le cae el Mutágeno (world/mutagen.js). Un socavón es el hueco que queda cuando se hunde la tierra. No nace ni aparece solo, y no tiene crías: es siempre un
// enano que tenía nombre, casa y oficio en la mina. Cómo vive está en ai/socavon.js y cómo se dibuja, en render/socavon-body.js, con sus medidas verdaderas (scale 1).
// seed: el tamaño con que arranca a crecer, que es el de un enano.
const H = SPECIES.human;
SPECIES.socavon = {
  name: 'Socavón', names: { M: 'Socavón', F: 'Socavón', youngM: 'Socavón', youngF: 'Socavón' }, mutant: 'human', diet: 'meat', walk: 0.03, run: 0.078, scale: 1, seed: 0.4,
  fem: 0.95, femHp: 1, thirstDays: 4, hungerDays: 3, energyDays: 1.4, napAt: 0.3, alert: 0.4, shelter: 'forest', deep: true, guards: 90, maxHp: 1300, maxAgeDays: H.maxAgeDays, adultDays: H.adultDays,
  nocturnal: true, sight: 8, meat: 60, attack: 100, meal: 30, rush: 6, prey: [], hungryPrey: [],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: ['#c98a68', '#b47a5c'], spot: '#c05a9c',
};
FOODWEB.socavon = { name: 'Socavón', level: 5, eats: ['roca', 'hierro', 'oro', 'carbón'] };
CAUSE.socavon = 'socavón';
// Le escapan todos, también los que lo querían; los otros mutantes lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'socavon'];
