import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// Sobek: el cocodrilo al que le cae el Mutágeno (world/mutagen.js). El nombre es el del dios cocodrilo de los egipcios. No nace ni aparece solo, y no tiene crías: es siempre uno
// que antes era un cocodrilo. Cómo vive está en ai/sobek.js y cómo se dibuja, en render/sobek-body.js.
// Con una presa grande tira muchos días: un cocodrilo de verdad pasa meses sin comer.
export const COATS = ['#66704a', '#6e6a4c', '#58694f'];
const GAME = ['cow', 'moose', 'unicorn', 'deer', 'elephant', 'boar', 'pig', 'cerdoli', 'sheep', 'goat', 'bear', 'lion', 'wolf', 'gorilla'].filter(id => SPECIES[id]);
SPECIES.sobek = {
  name: 'Sobek', names: { M: 'Sobek', F: 'Sobek hembra', youngM: 'Sobek', youngF: 'Sobek' }, mutant: 'caiman', diet: 'meat', walk: 0.036, run: 0.17, scale: 3.1,
  fem: 0.92, femHp: 0.9, thirstDays: 6, hungerDays: 8, energyDays: 2, napAt: 0.2, alert: 0.4, shelter: 'tree', deep: true, guards: 90, maxHp: 1350, maxAgeDays: 160, adultDays: 1,
  nocturnal: true, sight: 13, meat: 520, attack: 160, meal: 40, rush: 8, prey: GAME, hungryPrey: ['human'],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: COATS, spot: '#39422c',
};
FOODWEB.sobek = { name: 'Sobek', level: 4, eats: [...GAME, 'human', 'carroña'] };
CAUSE.sobek = 'sobek';
// Le escapan todos, menos los otros mutantes, que lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'sobek'];
