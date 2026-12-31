import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';
import { ONLY_YOUNG } from './prey-age.js';

// El gorila: qué es, qué come y quién lo come. main.js lo importa antes que nada, como a data/lion.js. Cómo vive está en ai/gorillas.js.
// Las medidas salen de los de verdad: el macho pesa unos 180 kg y la hembra la mitad; viven 35 a 40 años; la preñez dura ocho meses y medio, nace
// uno solo y la madre tarda unos cuatro años en tener otro; el macho recién a los 12 a 15 años tiene el lomo plateado.
SPECIES.gorilla = {
  name: 'Gorila', names: { M: 'Gorila', F: 'Gorila hembra', youngM: 'Gorila bebé', youngF: 'Gorila bebé' }, diet: 'grass', walk: 0.04, run: 0.125, scale: 1.12,
  fem: 0.8, femHp: 0.6,                                                   // la hembra: cuánto mide y cuánto aguanta al lado del macho
  thirstDays: 4, hungerDays: 2, energyDays: 0.55, napAt: 0.3, alert: 0.4, shelter: 'tree', deep: true, herd: true, guards: 30, maxHp: 260, maxAgeDays: 280, adultDays: 40, grows: true,
  nocturnal: false, sight: 10, meat: 90, berries: true, bite: 1.4,        // casi no toma agua: la saca de los tallos
  gestationDays: 6, restAfterBirth: 3, litter: [1, 1], twinChance: 0.01, condNeeded: 0.55, wean: 0.6,
  colors: ['#4a4446', '#453d3c', '#424149'], spot: '#a6a7ad',
};
FOODWEB.gorilla = { name: 'Gorila', level: 1, eats: ['hojas', 'pasto', 'bayas', 'frutos', 'hongos', 'termite'] };
CAUSE.gorila = 'gorilla';
// Al grande no lo caza nadie. A la cría que quedó sola, el jaguar (en la selva de verdad, el leopardo).
(ONLY_YOUNG.jaguar ??= {}).gorilla = 'cría'; FOODWEB.jaguar.eats.push('gorilla');
// El que termina en el mar abierto, como cualquier animal grande: no sabe nadar.
FOODWEB.shark.eats.push('gorilla');
