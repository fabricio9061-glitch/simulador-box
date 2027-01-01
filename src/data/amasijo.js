import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Amasijo: el alien al que le cae el Mutágeno (world/mutagen.js). No nace ni aparece solo, y no tiene crías: es siempre un alien que tenía nombre, vaina y gente que lo quería.
// El cuerpo se le deshizo en una masa blanda, y lo que piensa mueve las cosas. Cómo vive está en ai/amasijo.js y cómo se dibuja, en render/amasijo-body.js, con sus medidas (scale 1).
const H = SPECIES.human;
SPECIES.amasijo = {
  name: 'Amasijo', names: { M: 'Amasijo', F: 'Amasijo', youngM: 'Amasijo', youngF: 'Amasijo' }, mutant: 'human', diet: 'meat', walk: 0.03, run: 0.072, scale: 1, seed: 0.5,
  fem: 0.97, femHp: 1, thirstDays: 1.8, hungerDays: 2.6, energyDays: 1.5, napAt: 0.3, alert: 0.7, shelter: 'forest', deep: true, guards: 90, maxHp: 1000, maxAgeDays: H.maxAgeDays, adultDays: H.adultDays,
  sight: 14, meat: 120, attack: 80, meal: 40, rush: 5, prey: [], hungryPrey: [],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: ['#8fcf9c', '#74c6c0', '#a797da'], spot: '#c05a9c',
};
const GAME = ['cow', 'sheep', 'goat', 'pig', 'cerdoli', 'boar', 'deer', 'moose', 'unicorn', 'elephant', 'lion', 'gorilla', 'bear', 'wolf', 'dog', 'fox', 'chicken', 'rabbit'];
FOODWEB.amasijo = { name: 'Amasijo', level: 5, eats: [...GAME, 'human', 'carroña'] };
CAUSE.amasijo = 'amasijo';
// Le escapan todos, también los que lo querían; los otros mutantes lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'amasijo'];
