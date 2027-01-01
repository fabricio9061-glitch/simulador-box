import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Lobizón: el lobo al que le cae el Mutágeno (world/mutagen.js). El nombre es el del hombre lobo de los cuentos del Río de la Plata. No nace ni aparece solo, y no tiene crías:
// es siempre uno que antes era un lobo. Parado mide más del doble que una persona agachada: anda en dos patas y corre en cuatro. Cómo vive está en ai/lobizon.js y cómo se dibuja,
// en render/lobizon-body.js, con sus medidas verdaderas (scale 1). seed: el tamaño con que arranca a crecer, que es el del lobo.
const GAME = ['cow', 'moose', 'unicorn', 'deer', 'boar', 'pig', 'cerdoli', 'sheep', 'goat', 'dog', 'wolf', 'fox', 'bear', 'lion', 'gorilla', 'rabbit', 'chicken'].filter(id => SPECIES[id]);
SPECIES.lobizon = {
  name: 'Lobizón', names: { M: 'Lobizón', F: 'Lobizona', youngM: 'Lobizón', youngF: 'Lobizona' }, mutant: 'wolf', diet: 'meat', walk: 0.056, run: 0.185, scale: 1, seed: 0.5,
  fem: 0.93, femHp: 0.9, thirstDays: 3, hungerDays: 3.5, energyDays: 1.2, napAt: 0.3, alert: 0.9, shelter: 'forest', deep: true, guards: 90, maxHp: 760, maxAgeDays: 130, adultDays: 25,
  nocturnal: true, sight: 15, meat: 130, attack: 110, meal: 30, rush: 9, prey: GAME, hungryPrey: ['human'],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: SPECIES.wolf.colors, spot: SPECIES.wolf.spot,
};
FOODWEB.lobizon = { name: 'Lobizón', level: 4, eats: [...GAME, 'human', 'carroña'] };
CAUSE.lobizon = 'lobizon';
// Le escapan todos, también los de su manada; los otros mutantes lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'lobizon'];
