import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Encono: el orco al que le cae el Mutágeno (world/mutagen.js). Encono es el rencor que se guarda y crece. No nace ni aparece solo, y no tiene crías: es siempre un orco que tenía
// nombre, toldo y lugar en el círculo de los duelos. Cómo vive está en ai/encono.js y cómo se dibuja, en render/encono-body.js, con sus medidas verdaderas (scale 1).
const H = SPECIES.human;
SPECIES.encono = {
  name: 'Encono', names: { M: 'Encono', F: 'Encono', youngM: 'Encono', youngF: 'Encono' }, mutant: 'human', diet: 'meat', walk: 0.036, run: 0.092, scale: 1, seed: 0.46,
  fem: 0.96, femHp: 1, thirstDays: 2.6, hungerDays: 2.2, energyDays: 1.4, napAt: 0.3, alert: 0.6, shelter: 'forest', deep: true, guards: 90, maxHp: 1250, maxAgeDays: H.maxAgeDays, adultDays: H.adultDays,
  sight: 13, meat: 150, attack: 100, meal: 40, rush: 8, prey: [], hungryPrey: [],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: ['#8a9a5e', '#a08a68'], spot: '#c05a9c',
};
const GAME = ['cow', 'sheep', 'goat', 'pig', 'cerdoli', 'boar', 'deer', 'moose', 'unicorn', 'elephant', 'lion', 'gorilla', 'bear', 'wolf', 'dog', 'fox', 'chicken', 'rabbit'];
FOODWEB.encono = { name: 'Encono', level: 5, eats: [...GAME, 'human', 'carroña'] };
CAUSE.encono = 'encono';
// Le escapan todos, también los que lo querían; los otros mutantes lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'encono'];
