import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// Camazotz: el murciélago al que le cae el Mutágeno (world/mutagen.js). El nombre es el del murciélago de la noche de los mayas (el Popol Vuh). No nace ni aparece solo y no tiene
// crías: es siempre uno que antes era un murciélago. Sigue siendo una criatura chica (Critter) porque vuela, así que no tiene entrada en SPECIES.
// Cómo vive está en world/camazotz.js y cómo se dibuja, en render/camazotz-body.js.
FOODWEB.camazotz = { name: 'Camazotz', level: 6, eats: ['human', 'sheep', 'cow', 'goat', 'pig', 'deer', 'boar', 'wolf', 'fox', 'rabbit', 'monkey', 'bat', 'owl', 'duck', 'eagle', 'vulture', 'heron', 'jaguar', 'carroña'] };
CAUSE.camazotz = 'camazotz';
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'camazotz'];
