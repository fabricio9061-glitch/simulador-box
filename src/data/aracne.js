import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// Aracne: la araña de jardín a la que le cae el Mutágeno (world/mutagen.js). El nombre es el de la tejedora del cuento griego. No nace ni aparece sola, y no pone huevos: es siempre
// una que antes era una araña común. Mide como una vaca, y con las patas abiertas ocupa el triple. Cómo vive está en ai/aracne.js, sus telas en world/snares.js y el dibujo en
// render/aracne-body.js.
// Los cuatro pelajes son los de la araña de jardín, más oscuros, en el mismo orden (Critter.c).
export const COATS = ['#8a5232', '#6e4c34', '#7a6432', '#74463e'];
const GAME = ['cow', 'deer', 'boar', 'pig', 'cerdoli', 'sheep', 'goat', 'wolf', 'fox', 'dog', 'gorilla', 'lion', 'bear', 'rabbit', 'chicken'].filter(id => SPECIES[id]);
SPECIES.aracne = {
  name: 'Aracne', names: { M: 'Aracne macho', F: 'Aracne', youngM: 'Aracne', youngF: 'Aracne' }, mutant: 'spider', diet: 'meat', walk: 0.05, run: 0.15, scale: 1.25,
  fem: 1.15, femHp: 1.2, thirstDays: 6, hungerDays: 7, energyDays: 2, napAt: 0.2, alert: 0.8, shelter: 'tree', deep: true, guards: 80, maxHp: 560, maxAgeDays: 90, adultDays: 1,
  nocturnal: true, sight: 9, meat: 90, attack: 80, meal: 30, rush: 7, prey: GAME, hungryPrey: ['human'],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: COATS, spot: '#efe4cc',
};
FOODWEB.aracne = { name: 'Aracne', level: 4, eats: [...GAME, 'human'] };
CAUSE.aracne = 'aracne';
// Le escapan todos, menos los otros mutantes.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'aracne'];
