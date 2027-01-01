import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';
import { ONLY_YOUNG } from './prey-age.js';

// El unicornio de las leyendas: qué es, qué come y quién se le anima. Solo sale del menú; cómo vive está en ai/unicorn.js.
// Hay dos: el blanco de los bestiarios de la Edad Media, con barba de chivo y cola de león, y el asno salvaje de la India que
// contó Ctesias hace 2.400 años: el cuerpo blanco, la cabeza roja oscura, los ojos azules y el cuerno blanco, negro y rojo.
export const INDIAN = '#efe9e4';
SPECIES.unicorn = {
  name: 'Unicornio', names: { M: 'Unicornio', F: 'Unicornio hembra', youngM: 'Unicornio cría', youngF: 'Unicornio cría' }, diet: 'grass', walk: 0.046, run: 0.15, scale: 1.12,
  thirstDays: 1.6, hungerDays: 2.2, energyDays: 0.6, napAt: 0.3, alert: 0.5, guards: 26, maxHp: 210, maxAgeDays: 300, adultDays: 24,
  nocturnal: false, sight: 11, meat: 100, berries: true,
  gestationDays: 11, restAfterBirth: 2, litter: [1, 1], mateSeasons: [1], condNeeded: 0.5,   // una vez por año se junta con otro; el resto del tiempo anda solo
  colors: ['#eef0f4', '#eef0f4', INDIAN], spot: '#c9cfda',
};
FOODWEB.unicorn = { name: 'Unicornio', level: 1, eats: ['pasto', 'hojas', 'bayas', 'frutos'] };
CAUSE.unicornio = 'unicorn';
// El león es su enemigo de siempre. Al grande no lo agarra nadie más: los lobos y el oso, solo a la cría.
SPECIES.lion.prey.push('unicorn'); FOODWEB.lion.eats.push('unicorn');
for (const id of ['wolf', 'bear']) { (SPECIES[id].preyYoung ??= []).push('unicorn'); FOODWEB[id].eats.push('unicorn'); (ONLY_YOUNG[id] ??= {}).unicorn = 'cría'; }
