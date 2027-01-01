import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';
import { TRAITS } from '../systems/genetics.js';

// El atomosaurio: la lagartija a la que le cae el Mutágeno (world/mutagen.js). No nace ni aparece solo en ninguna isla, y no tiene crías: es siempre uno que
// antes era una lagartija, con su mismo color. main.js lo importa después de data/coloso.js. Cómo vive está en ai/atomo.js y cómo se dibuja, en render/atomo-body.js.
// Come de vez en cuando y mucho, como el dragón de Komodo: en una comida le entra casi todo lo que necesita por varios días.
export const COATS = ['#8d6f4a', '#84806f', '#74834a'];                  // los tres colores de la lagartija (render/lizard-body.js)
const GAME = ['cow', 'moose', 'unicorn', 'deer', 'elephant', 'boar', 'pig', 'cerdoli', 'sheep', 'goat', 'bear', 'lion', 'wolf', 'coloso'].filter(id => SPECIES[id]);
SPECIES.atomo = {
  name: 'Atomosaurio', names: { M: 'Atomosaurio', F: 'Atomosaurio hembra', youngM: 'Atomosaurio', youngF: 'Atomosaurio' }, mutant: 'lizard', diet: 'meat', walk: 0.05, run: 0.19, scale: 4.4,
  fem: 0.92, femHp: 0.9, thirstDays: 5, hungerDays: 5, energyDays: 1, napAt: 0.25, alert: 0.3, shelter: 'tree', deep: true, guards: 90, maxHp: 1400, maxAgeDays: 160, adultDays: 1,
  nocturnal: false, sight: 14, meat: 560, attack: 160, meal: 40, rush: 8, prey: GAME.filter(id => id !== 'coloso'), hungryPrey: ['human'],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: COATS, spot: '#4c3828',
};
FOODWEB.atomo = { name: 'Atomosaurio', level: 4, eats: [...SPECIES.atomo.prey, 'human', 'carroña'] };
CAUSE.atomosaurio = 'atomo';
// Le escapan todos, menos el coloso, que lo mira de frente.
for (const [id, sp] of Object.entries(SPECIES)) if (!['atomo', 'coloso'].includes(id)) sp.fears = [...sp.fears ?? [], 'atomo'];
export const traitsOf = mi => Object.fromEntries(TRAITS.map((k, i) => [k, mi?.[i] ?? 0.5]));
