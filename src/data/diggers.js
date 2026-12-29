import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// La suricata, el tejón de la miel (ratel) y el cerdo hormiguero (aardvark): los tres viven de escarbar la tierra seca. Acá está lo que los define: sus valores, qué
// comen y quién los come. main.js lo importa antes que nada: así las listas que se arman al empezar ya los encuentran.
// Cómo viven está en ai/meerkats.js, ai/ratel.js y ai/aardvarks.js; la madriguera, en world/warren.js (KIND).
SPECIES.meerkat = {
  name: 'Suricata', names: { M: 'Suricata', F: 'Suricata hembra', youngM: 'Suricatita', youngF: 'Suricatita' }, diet: 'dig', walk: 0.038, run: 0.12, scale: 0.42, heft: 0.56,
  thirstDays: 7, hungerDays: 2.7, energyDays: 1, napAt: 0.25, alert: 0.6, shelter: 'bush', burrow: true, herd: true, eatsEggs: true, maxHp: 14, maxAgeDays: 75, adultDays: 8, trail: 60,   // (trail: el macho en celo recorre las madrigueras de otros grupos) el agua la saca de lo que come
  nocturnal: false, sight: 12, meat: 3,                                  // ve muy lejos: el antifaz oscuro le saca el reflejo del sol
  gestationDays: 4, restAfterBirth: 0.7, litter: [3, 5], twinChance: 0, breedFed: 0.45, condNeeded: 0.55, urge: 0.6, mateRest: 0.2,
  colors: ['#b89a6e', '#a98a62', '#c4a87c'], spot: '#6a5238',
};
SPECIES.ratel = {
  name: 'Tejón de la miel', names: { M: 'Tejón de la miel', F: 'Tejona de la miel', youngM: 'Tejoncito', youngF: 'Tejoncita' }, diet: 'meat', walk: 0.042, run: 0.09, scale: 0.58, heft: 0.7,
  thirstDays: 5, hungerDays: 2.6, energyDays: 0.7, napAt: 0.3, alert: 0.6, shelter: 'bush', burrow: true, maxHp: 75, maxAgeDays: 160, adultDays: 24,
  nocturnal: false, sight: 9, meat: 9, attack: 12, prey: ['mouse', 'snake'], preyYoung: ['rabbit'], eatsEggs: true, honey: true, berries: true, guards: 20,
  gestationDays: 6, restAfterBirth: 5, litter: [1, 1], twinChance: 0.05, condNeeded: 0.6,   // una cría sola, que queda más de un año con la madre
  colors: ['#2a2422', '#241f1e', '#322a26'], spot: '#cfc8ba',
};
// El cerdo hormiguero: vive solo, es de noche y come casi nada más que termitas y hormigas (ai/aardvarks.js).
SPECIES.aardvark = {
  name: 'Cerdo hormiguero', names: { M: 'Cerdo hormiguero', F: 'Cerda hormiguera', youngM: 'Cerdito hormiguero', youngF: 'Cerdita hormiguera' }, diet: 'dig', walk: 0.036, run: 0.1, scale: 0.8, heft: 0.92,
  thirstDays: 9, hungerDays: 2.4, energyDays: 0.8, napAt: 0.3, alert: 0.7, shelter: 'bush', burrow: true, maxHp: 90, maxAgeDays: 190, adultDays: 26,   // casi no toma agua: la saca de lo que come
  nocturnal: true, sight: 6, meat: 16,                                   // ve muy poco; se guía por la nariz y las orejas
  gestationDays: 7, restAfterBirth: 5, litter: [1, 1], twinChance: 0.02, condNeeded: 0.55, colors: ['#b39a84', '#a68c76', '#bca48e'], spot: '#5c463a',
};
FOODWEB.aardvark = { name: 'Cerdo hormiguero', level: 2, eats: ['termite', 'ant', 'isoca', 'torito'] };
CAUSE['cerdo hormiguero'] = 'aardvark';
FOODWEB.meerkat = { name: 'Suricata', level: 2, eats: ['beetle', 'isoca', 'torito', 'cricket', 'caterpillar', 'hopper', 'spider', 'maggot', 'termite', 'ant', 'fly', 'butterfly', 'worm', 'scorpion', 'lizard', 'huevos', 'bayas', 'frutos'] };
FOODWEB.ratel = { name: 'Tejón de la miel', level: 3, eats: ['mouse', 'hedgehog', 'snake', 'rabbit', 'caterpillar', 'cricket', 'hopper', 'beetle', 'spider', 'termite', 'scorpion', 'lizard', 'isoca', 'torito', 'huevos', 'miel', 'bayas', 'frutos', 'carroña'] };
CAUSE.suricata = 'meerkat'; CAUSE.tejón = 'ratel'; CAUSE['tejón de la miel'] = 'ratel';
// A la suricata la cazan desde el aire el águila, y por tierra el zorro; la serpiente se mete en la madriguera por las crías.
for (const [id, list] of [['fox', 'prey'], ['snake', 'preyYoung']]) { SPECIES[id][list].push('meerkat'); FOODWEB[id].eats.push('meerkat'); }
FOODWEB.eagle?.eats.push('meerkat');
FOODWEB.jaguar?.eats.push('ratel', 'aardvark');
SPECIES.wolf.prey.push('aardvark'); FOODWEB.wolf.eats.push('aardvark');
