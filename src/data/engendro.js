import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Engendro: la persona a la que le cae el Mutágeno (world/mutagen.js y world/person-mutant.js). No nace ni aparece solo, y no tiene crías: es siempre alguien que tenía nombre, casa
// y familia. Mide más del doble que una persona. Cómo vive está en ai/engendro.js y cómo se dibuja, en render/engendro-body.js, con sus medidas verdaderas (scale 1).
// seed: el tamaño con que arranca a crecer, que es el de una persona. Los días de vida son los mismos de antes: no vive más por ser enorme.
const H = SPECIES.human, GAME = ['cow', 'moose', 'unicorn', 'deer', 'boar', 'pig', 'cerdoli', 'sheep', 'goat', 'dog', 'wolf', 'fox', 'bear', 'lion', 'gorilla', 'rabbit', 'chicken'].filter(id => SPECIES[id]);
SPECIES.engendro = {
  name: 'Engendro', names: { M: 'Engendro', F: 'Engendro', youngM: 'Engendro', youngF: 'Engendro' }, mutant: 'human', diet: 'meat', berries: true, walk: 0.036, run: 0.115, scale: 1, seed: 0.44,
  fem: 0.94, femHp: 0.95, thirstDays: 2.4, hungerDays: 2.2, energyDays: 1.2, napAt: 0.3, alert: 0.35, shelter: 'forest', deep: true, guards: 90, maxHp: 1050, maxAgeDays: H.maxAgeDays, adultDays: H.adultDays,
  nocturnal: false, sight: 12, meat: 260, attack: 110, meal: 30, rush: 6, prey: GAME, hungryPrey: ['human'],
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6, colors: H.skin, spot: '#7c3f7c',
};
FOODWEB.engendro = { name: 'Engendro', level: 5, eats: [...GAME, 'human', 'carroña', 'cultivos', 'bayas'] };
CAUSE.engendro = 'engendro';
// Le escapan todos, también los que lo querían; los otros mutantes lo miran de frente.
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'engendro'];
