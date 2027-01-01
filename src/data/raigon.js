import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Raigón: el elfo al que le cae el Mutágeno (world/mutagen.js). Un raigón es una raíz gruesa y vieja, de las que quedan en la tierra cuando ya no hay árbol. No nace ni aparece solo, y no
// tiene crías: es siempre un elfo que tenía nombre, casa viva y un árbol suyo. Cómo vive está en ai/raigon.js, sus raíces en world/roots.js y el dibujo en render/raigon-body.js (scale 1).
const H = SPECIES.human;
SPECIES.raigon = {
  name: 'Raigón', names: { M: 'Raigón', F: 'Raigón', youngM: 'Raigón', youngF: 'Raigón' }, mutant: 'human', diet: 'meat', walk: 0.029, run: 0.066, scale: 1, seed: 0.44,
  fem: 0.97, femHp: 1, thirstDays: 1.8, hungerDays: 2.8, energyDays: 1.6, napAt: 0.25, alert: 0.4, shelter: 'forest', deep: true, guards: 90, maxHp: 1200, maxAgeDays: H.maxAgeDays, adultDays: H.adultDays,
  sight: 13, meat: 40, attack: 90, meal: 30, rush: 6, prey: [], hungryPrey: [],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: ['#f0d3b8', '#c08d66'], spot: '#c05a9c',
};
const GAME = ['cow', 'sheep', 'goat', 'pig', 'cerdoli', 'boar', 'deer', 'moose', 'unicorn', 'elephant', 'lion', 'gorilla', 'bear', 'wolf', 'dog', 'fox', 'chicken', 'rabbit'];
FOODWEB.raigon = { name: 'Raigón', level: 5, eats: [...GAME, 'human', 'sol'] };
CAUSE.raigon = 'raigón';
// Le escapan todos, también los que lo querían; los otros mutantes lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'raigon'];
