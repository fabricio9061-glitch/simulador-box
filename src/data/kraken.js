import { SPECIES } from './species.js';
import { FOODWEB, CAUSE } from './foodweb.js';

// El Kraken: el pulpo al que le cae el Mutágeno (world/mutagen.js). No nace ni aparece solo, y no tiene crías: es siempre uno que antes era un pulpo.
// Sigue siendo del mar, como la orca y la ballena (un Critter), así que no tiene entrada en SPECIES. Cómo vive está en world/kraken.js y cómo se dibuja, en render/kraken-body.js.
FOODWEB.kraken = { name: 'Kraken', level: 6, eats: ['seal', 'leopard', 'shark', 'orca', 'penguin', 'seaotter', 'turtle', 'octopus', 'sardina', 'caballa', 'lisa', 'mero', 'pezloro', 'lenguado', 'human'] };
CAUSE.kraken = 'kraken';
for (const sp of Object.values(SPECIES)) if (!sp.mutant) sp.fears = [...sp.fears ?? [], 'kraken'];
