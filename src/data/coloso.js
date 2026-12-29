import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El coloso: el gorila al que le cae el Mutágeno (world/mutagen.js). No nace ni aparece solo en ninguna isla, y no tiene crías: es siempre uno que
// antes era gorila. main.js lo importa después de data/gorilla.js. Cómo vive está en ai/coloso.js.
SPECIES.coloso = {
  name: 'Coloso', names: { M: 'Coloso', F: 'Coloso hembra', youngM: 'Coloso', youngF: 'Coloso' }, mutant: 'gorilla', diet: 'grass', walk: 0.05, run: 0.12, scale: 5,
  fem: 0.88, femHp: 0.75, thirstDays: 3, hungerDays: 1.6, energyDays: 1, napAt: 0.25, alert: 0.3, shelter: 'tree', deep: true, guards: 90, maxHp: 1500, maxAgeDays: 280, adultDays: 40,
  nocturnal: false, sight: 13, meat: 600, gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0, wean: 0.6,
  colors: SPECIES.gorilla.colors, spot: SPECIES.gorilla.spot,
};
FOODWEB.coloso = { name: 'Coloso', level: 1, eats: ['hojas', 'pasto', 'frutos'] };
CAUSE.coloso = 'coloso';
// Le escapan todos menos los suyos y el elefante.
for (const [id, sp] of Object.entries(SPECIES)) if (!['coloso', 'gorilla', 'elephant'].includes(id)) sp.fears = [...sp.fears ?? [], 'coloso'];
