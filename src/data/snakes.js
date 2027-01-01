import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// Cuatro serpientes, cada una en su bioma: la culebra (pradera y bosque), la víbora cornuda (desierto), la cobra (sabana) y la boa
// (selva). Acá está lo que las define; cómo vive y caza cada una, en ai/snakes.js. main.js lo importa después de diggers.js.
// eggLayer: pone sus huevos en un lugar tibio y escondido y se va (la boa pare crías vivas). burySand: se entierra en la arena.
// hood: abre el capuchón. squeeze: no pica, aprieta. perches: se cuelga en los árboles.
const base = SPECIES.snake;
Object.assign(base, {
  name: 'Culebra', names: { M: 'Culebra macho', F: 'Culebra', youngM: 'Culebrita', youngF: 'Culebrita' },
  attack: 9, prey: ['mouse'], preyYoung: ['rabbit', 'chicken'], eatsEggs: false, swims: true, eggLayer: true, gestationDays: 5, hatchDays: 5, restAfterBirth: 2.8, colors: ['#6f7a45', '#7a7448', '#5d6a40', '#80794f'], spot: '#e8cf5a',
});
SPECIES.viper = {
  ...base, name: 'Víbora cornuda', names: { M: 'Víbora cornuda macho', F: 'Víbora cornuda', youngM: 'Viborita', youngF: 'Viborita' }, scale: 0.44, walk: 0.026, run: 0.06,
  thirstDays: 20, hungerDays: 14, maxHp: 16, maxAgeDays: 110, nocturnal: true, sight: 5, trail: 45, meat: 2, attack: 16, prey: ['mouse'], preyYoung: ['rabbit', 'meerkat'], eatsEggs: false, stealth: 0.3, strike: 1.5, meal: 1.2,
  swims: false, burySand: true, litter: [2, 3], colors: ['#c9a468', '#d1ae76', '#bd955c', '#d8b988'], spot: '#8a6238',   // el agua la saca de lo que come
};
SPECIES.cobra = {
  ...base, name: 'Cobra', names: { M: 'Cobra macho', F: 'Cobra', youngM: 'Cobrita', youngF: 'Cobrita' }, scale: 0.68, walk: 0.034, run: 0.082,
  hungerDays: 9, maxHp: 30, maxAgeDays: 130, sight: 8, meat: 4, attack: 20, prey: ['mouse', 'snake', 'viper'], preyYoung: ['chicken', 'meerkat', 'rabbit'], eatsEggs: true, stealth: 0.5, strike: 1.9, meal: 2,
  swims: false, hood: true, colors: ['#8a6a34', '#7a5a2c', '#a07c40', '#5c4a30'], spot: '#3a2a1c',
};
SPECIES.boa = {
  ...base, name: 'Boa', names: { M: 'Boa macho', F: 'Boa', youngM: 'Boíta', youngF: 'Boíta' }, scale: 0.86, walk: 0.024, run: 0.05,
  thirstDays: 8, hungerDays: 16, maxHp: 55, maxAgeDays: 200, adultDays: 18, nocturnal: true, sight: 6, meat: 10, attack: 5, prey: ['mouse', 'rabbit', 'chicken'], preyYoung: ['pig', 'boar', 'cerdoli'], eatsEggs: false, stealth: 0.3, strike: 1.8, meal: 3,
  eggLayer: false, hatchDays: undefined, gestationDays: 12, restAfterBirth: 1.6, litter: [2, 4], swims: true, squeeze: true, perches: true, colors: ['#b08a5c', '#a67f50', '#bd9a6c', '#9c7a56'], spot: '#4a2e20',
};
FOODWEB.snake = { name: 'Culebra', level: 3, eats: ['lizard', 'chameleon', 'frog', 'mouse', 'rabbit', 'chicken', 'tortoise', 'carroña'] };
FOODWEB.viper = { name: 'Víbora cornuda', level: 3, eats: ['mouse', 'lizard', 'scorpion', 'cricket', 'hopper', 'rabbit', 'meerkat', 'carroña'] };
FOODWEB.cobra = { name: 'Cobra', level: 3, eats: ['chameleon', 'lizard', 'mouse', 'snake', 'viper', 'frog', 'chicken', 'meerkat', 'rabbit', 'tortoise', 'huevos', 'carroña'] };
FOODWEB.boa = { name: 'Boa', level: 3, eats: ['squirrel', 'chameleon', 'mouse', 'rabbit', 'chicken', 'pig', 'boar', 'cerdoli', 'monkey', 'parrot', 'toucan', 'frog', 'carroña'] };
CAUSE.culebra = 'snake'; CAUSE['víbora cornuda'] = 'viper'; CAUSE.cobra = 'cobra'; CAUSE.boa = 'boa';
// Quién las come: el tejón de la miel, a las venenosas sobre todo; el águila las levanta del suelo; el jaguar, a la boa.
SPECIES.ratel.prey.push('viper', 'cobra'); FOODWEB.ratel.eats.push('viper', 'cobra');
FOODWEB.eagle?.eats.push('viper', 'cobra');
SPECIES.chicken.fears = [...(SPECIES.chicken.fears ?? []), 'cobra', 'boa'];
