import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El perro y el gato: qué son, qué comen y quién los come. main.js lo importa antes que nada, como a data/otters.js.
// No aparecen solos en ningún bioma: salen únicamente del menú (y de las crías que tengan). Cómo viven está en ai/pets.js;
// cómo los trata la gente, en ai/jobs/pet-jobs.js.
SPECIES.dog = {
  name: 'Perro', names: { M: 'Perro', F: 'Perra', youngM: 'Cachorro de perro', youngF: 'Cachorra de perro' }, diet: 'meat', walk: 0.05, run: 0.125, scale: 0.76,
  thirstDays: 3, hungerDays: 3.8, energyDays: 0.8, napAt: 0.3, alert: 0.95, shelter: 'bush', deep: true, guards: 10, maxHp: 50, maxAgeDays: 120, adultDays: 14,
  nocturnal: false, sight: 11, meat: 18, attack: 9, prey: ['rabbit', 'mouse'], meal: 8,
  gestationDays: 8, restAfterBirth: 4, litter: [2, 4], twinChance: 0, condNeeded: 0.55, breedFed: 0.5,
  colors: ['#c08a52', '#e6dccb', '#4a3c36', '#a8673a', '#8f8a86', '#d9b26e'], spot: '#f3ece0',
};
SPECIES.cat = {
  name: 'Gato', names: { M: 'Gato', F: 'Gata', youngM: 'Gatito', youngF: 'Gatita' }, diet: 'meat', walk: 0.04, run: 0.13, scale: 0.48, heft: 0.56,
  thirstDays: 5, hungerDays: 3.2, energyDays: 0.45, napAt: 0.45, alert: 1, shelter: 'bush', guards: 6, maxHp: 24, maxAgeDays: 130, adultDays: 10,   // duerme o descansa más de la mitad del día
  nocturnal: true, sight: 10, meat: 5, attack: 7, prey: ['mouse'], preyYoung: ['rabbit'], meal: 2.2,
  gestationDays: 7, restAfterBirth: 4, litter: [2, 4], twinChance: 0, condNeeded: 0.55, breedFed: 0.5,
  colors: ['#d98f45', '#8c8a88', '#34302f', '#efe8dc', '#a07a58', '#c9b08e'], spot: '#f6f1e8',
};
FOODWEB.dog = { name: 'Perro', level: 3, eats: ['rabbit', 'mouse', 'mole', 'carroña', 'bayas', 'frutos'] };   // y las sobras que le dan
FOODWEB.cat = { name: 'Gato', level: 3, eats: ['mouse', 'squirrel', 'rabbit', 'mole', 'chameleon', 'lizard', 'cricket', 'hopper', 'carroña'] };
CAUSE.perro = 'dog'; CAUSE.gato = 'cat';
// Al perro y al gato sueltos los agarran el lobo y el jaguar.
for (const id of ['dog', 'cat']) { SPECIES.wolf.prey.push(id); FOODWEB.wolf.eats.push(id); FOODWEB.jaguar?.eats.push(id); }
export const isPet = id => id === 'dog' || id === 'cat';
export const PET_NAMES = {
  dog: { M: ['Toby', 'Rocco', 'Pancho', 'Negro', 'Bruno', 'Chicho', 'Duque', 'Simba'], F: ['Luna', 'Canela', 'Lola', 'Chispa', 'Nala', 'Olivia', 'Mora', 'Frida'] },
  cat: { M: ['Michi', 'Félix', 'Simón', 'Tigre', 'Bigotes', 'Salem', 'Milo', 'Coco'], F: ['Misu', 'Pelusa', 'Nube', 'Cleo', 'Kira', 'Mía', 'Uma', 'Perla'] },
};
export const COLLARS = ['#d23a4a', '#3a78c8', '#3f9a58', '#e0a030', '#8a58b8'];
