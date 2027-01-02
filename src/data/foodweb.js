// La cadena alimentaria (pirámide trófica): quién come a quién. Es la única fuente de verdad: las listas de presas de
// cada especie (lobos, zorros, osos, serpientes, jaguares, cocodrilos, águilas, búhos...) salen de acá.
// Cada especie (salvo los superpredadores) tiene al menos un depredador y come algo que existe.
//
// Niveles: 0 productores (plantas, algas) · 1 herbívoros (y los bichos que comen plantas) · 2 los que comen bichos o
// presas chicas · 3 cazadores medianos · 4 superpredadores · 5 las personas: armadas, le ganan a cualquiera. Aparte: carroñeros y descomponedores (comen cuerpos).
// 'carroña' = cualquier cuerpo que quedó (también el de una persona).

export const PRODUCERS = {
  pasto: 'Pasto', hojas: 'Hojas y brotes', frutos: 'Frutos de los árboles', bayas: 'Bayas', hongos: 'Hongos', semillas: 'Semillas',
  nectar: 'Néctar de las flores', algas: 'Algas', sol: 'Luz del sol', plancton: 'Plancton (algas microscópicas del mar)', miel: 'Miel de las colmenas', huevos: 'Huevos (de gallina y de pato)', cultivos: 'Cultivos', huevas: 'Huevas (huevos de peces)', alevines: 'Alevines (peces recién nacidos)', sangre: 'Sangre y sudor de los animales', bosta: 'Bosta de los que pastan',
};

export const FOODWEB = {
  // 1 · herbívoros
  cow: { name: 'Vaca', level: 1, eats: ['pasto', 'hojas', 'frutos', 'bayas'] },
  sheep: { name: 'Oveja', level: 1, eats: ['pasto', 'hojas', 'frutos', 'bayas'] },
  goat: { name: 'Cabra', level: 1, eats: ['hojas', 'pasto', 'frutos', 'bayas'] },
  deer: { name: 'Ciervo', level: 1, eats: ['pasto', 'hojas', 'frutos', 'bayas', 'hongos'] },
  elephant: { name: 'Elefante', level: 1, eats: ['pasto', 'hojas', 'frutos', 'bayas'] },
  rabbit: { name: 'Conejo', level: 1, eats: ['pasto', 'cultivos', 'hojas', 'bayas', 'frutos', 'hongos'] },
  mouse: { name: 'Ratón', level: 1, eats: ['semillas', 'isoca', 'cultivos', 'bayas', 'cricket', 'caterpillar', 'hopper', 'maggot', 'beetle', 'spider', 'worm', 'frutos', 'hongos'] },   // el ratón de campo: semillas, frutos y bichos
  pig: { name: 'Cerdo', level: 1, eats: ['pasto', 'frutos', 'bayas', 'hongos', 'cultivos', 'huevos', 'carroña', 'caterpillar', 'cricket', 'hopper', 'worm'] },   // come de todo (bichos: casi nunca)
  boar: { name: 'Jabalí', level: 1, eats: ['pasto', 'frutos', 'bayas', 'hongos', 'cultivos', 'huevos', 'carroña', 'caterpillar', 'cricket', 'hopper', 'worm'] },   // come de todo, como el cerdo (bichos: casi nunca)
  tadpole: { name: 'Renacuajo', level: 1, eats: ['algas', 'wriggler', 'maggot', 'nymph'] },
  carpa: { name: 'Carpa', level: 1, eats: ['algas', 'wriggler', 'maggot', 'nymph', 'tadpole', 'fly', 'mosquito', 'alevines', 'huevas'], kind: 'pfish', sp: 0 },
  sardina: { name: 'Sardina', level: 1, eats: ['algas', 'plancton', 'krill', 'huevas', 'coral'], kind: 'pfish', sp: 2 },   // cuela plancton (y alguna larva de krill, y los huevos que flotan)
  urchin: { name: 'Erizo de mar', level: 1, eats: ['algas'] },            // si nadie se los come, dejan el fondo pelado (world/shellfish.js)
  clam: { name: 'Almeja', level: 1, eats: ['plancton'] },
  coral: { name: 'Coral', level: 1, eats: ['sol', 'plancton'] },          // el sol lo aprovechan las algas que viven adentro de él (world/corals.js)
  krill: { name: 'Krill', level: 1, eats: ['plancton'] },
  lisa: { name: 'Lisa', level: 1, eats: ['algas'], kind: 'pfish', sp: 4 },
  pezloro: { name: 'Pez loro', level: 1, eats: ['algas', 'coral'], kind: 'pfish', sp: 6 },   // raspa las algas con el pico
  tortoise: { name: 'Tortuga de tierra', level: 1, eats: ['pasto', 'bayas', 'frutos', 'hongos'] },   // de grande casi nadie le abre el caparazón
  bee: { name: 'Abeja', level: 1, eats: ['nectar'], bug: true },
  butterfly: { name: 'Mariposa', level: 1, eats: ['nectar'], bug: true },
  caterpillar: { name: 'Oruga', level: 1, eats: ['hojas', 'pasto'], bug: true },
  hopper: { name: 'Saltamontes', level: 1, eats: ['pasto'], bug: true },
  cricket: { name: 'Grillo', level: 1, eats: ['pasto'], bug: true },
  termite: { name: 'Termita', level: 1, eats: ['pasto'], bug: true },
  ant: { name: 'Hormiga', level: 1, eats: ['semillas', 'carroña', 'bayas', 'maggot'], bug: true },
  // 2 · comen bichos o presas chicas
  chicken: { name: 'Gallina', level: 2, eats: ['semillas', 'isoca', 'torito', 'cultivos', 'butterfly', 'fly', 'mosquito', 'dragonfly', 'ant', 'termite', 'hopper', 'cricket', 'caterpillar', 'bayas', 'frutos', 'maggot', 'beetle', 'spider', 'worm'] },   // la mosca, cuando está posada
  duck: { name: 'Pato', level: 2, eats: ['algas', 'tadpole', 'carpa', 'pezsol', 'huevas', 'frog', 'fly', 'mosquito', 'dragonfly', 'butterfly', 'ant', 'hopper', 'cricket', 'caterpillar', 'wriggler', 'maggot', 'beetle', 'spider', 'nymph', 'worm'] },
  frog: { name: 'Rana', level: 2, eats: ['fly', 'mosquito', 'isoca', 'torito', 'butterfly', 'caterpillar', 'hopper', 'cricket', 'ant', 'termite', 'bee', 'dragonfly', 'nymph', 'maggot', 'beetle', 'spider', 'worm'] },
  swallow: { name: 'Golondrina', level: 2, eats: ['fly', 'mosquito', 'butterfly', 'bee', 'dragonfly', 'hopper', 'spider'] },
  bat: { name: 'Murciélago', level: 2, eats: ['fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'beetle'] },
  monkey: { name: 'Mono', level: 2, eats: ['frutos', 'hojas', 'bayas', 'hongos', 'caterpillar', 'cricket', 'hopper', 'spider'] },
  parrot: { name: 'Loro', level: 1, eats: ['frutos', 'semillas', 'hojas'] },   // con el pico abre nueces y cocos
  sloth: { name: 'Perezoso', level: 1, eats: ['hojas'] },
  toucan: { name: 'Tucán', level: 2, eats: ['frutos', 'semillas', 'bayas', 'huevos', 'caterpillar', 'cricket', 'hopper', 'spider', 'heron', 'parrot'] },   // roba huevos y pichones de los nidos solos
  piranha: { name: 'Piraña', level: 2, eats: ['carroña', 'algas', 'carpa', 'pezsol', 'alevines', 'tadpole', 'fly', 'mosquito', 'wriggler', 'maggot', 'nymph'], kind: 'pfish', sp: 5 },   // sobre todo limpia lo que se murió en el agua
  globo: { name: 'Pez globo', level: 2, eats: ['algas', 'krill', 'huevas', 'coral'], kind: 'pfish', sp: 7 },   // se infla: solo el tiburón se lo come
  pezsol: { name: 'Pez sol', level: 2, eats: ['algas', 'wriggler', 'maggot', 'nymph', 'fly', 'mosquito', 'tadpole', 'alevines', 'huevas'], kind: 'pfish', sp: 10 },
  bagre: { name: 'Bagre', level: 2, eats: ['carroña', 'algas', 'huevas', 'tadpole', 'alevines', 'carpa', 'pezsol', 'wriggler', 'maggot', 'nymph'], kind: 'pfish', sp: 11 },   // de noche, a los bigotazos por el fondo
  anteater: { name: 'Oso hormiguero', level: 2, eats: ['ant', 'termite'] },
  chameleon: { name: 'Camaleón', level: 2, eats: ['fly', 'mosquito', 'cricket', 'hopper', 'caterpillar', 'butterfly', 'spider', 'beetle', 'dragonfly', 'bee', 'ant', 'termite'] },
  lizard: { name: 'Lagartija', level: 2, eats: ['cricket', 'hopper', 'spider', 'caterpillar', 'beetle', 'butterfly', 'fly', 'mosquito', 'maggot', 'termite', 'ant'] },
  squirrel: { name: 'Ardilla', level: 1, eats: ['semillas', 'frutos', 'hongos', 'bayas', 'hojas'] },
  fairy: { name: 'Hada', level: 1, eats: ['néctar', 'frutos', 'bayas', 'ofrendas'] },   // y lo que le dejan (world/fairies.js)
  hedgehog: { name: 'Erizo africano', level: 2, eats: ['cricket', 'hopper', 'beetle', 'spider', 'caterpillar', 'maggot', 'isoca', 'torito', 'scorpion', 'termite', 'ant', 'frutos', 'bayas', 'worm'] },
  mole: { name: 'Topo de nariz estrellada', level: 2, eats: ['worm', 'nymph', 'isoca', 'torito', 'wriggler', 'maggot', 'cricket', 'beetle', 'spider', 'caterpillar', 'tadpole', 'ant', 'termite', 'alevines'] },   // (de los peces, solo los recién nacidos que se arriman a la orilla)
  scorpion: { name: 'Escorpión', level: 2, eats: ['cricket', 'hopper', 'caterpillar', 'ant', 'termite', 'fly', 'butterfly', 'spider', 'scorpion', 'beetle'] },   // al acecho, de noche; con hambre, también a otros más chicos
  spider: { name: 'Araña', level: 2, eats: ['fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'bee', 'dragonfly', 'termite', 'ant', 'spider'], bug: true },   // lo que cae en su tela; la hembra a veces se come al macho
  crab: { name: 'Cangrejo', level: 2, eats: ['algas', 'turtle', 'crab', 'carroña'] },   // las tortuguitas recién nacidas, y los cangrejitos (se comen entre ellos: así no llenan la playa)
  turtle: { name: 'Tortuga marina', level: 2, eats: ['algas', 'sardina', 'lisa'] },
  whale: { name: 'Ballena', level: 2, eats: ['krill'] },   // la más grande come de lo más chico: cuela krill con las barbas (a la cría la puede atacar un tiburón; a la grande solo le hacen frente las personas, en un barco ballenero)
  penguin: { name: 'Pingüino', level: 3, eats: ['sardina', 'caballa', 'krill'] },
  // 3 · cazadores medianos
  seaotter: { name: 'Nutria marina', level: 3, eats: ['urchin', 'clam', 'crab', 'lenguado'] },   // los abre arriba de su panza, muchas veces con una piedra; al cangrejo lo desarma con las manos; el lenguado, solo si falta lo demás (world/sea-otters.js)
  axolotl: { name: 'Ajolote', level: 3, eats: ['wriggler', 'maggot', 'nymph', 'tadpole', 'alevines', 'carpa', 'pezsol', 'axolotl'] },   // chupa lo que le pasa cerca; con hambre, a otro mucho más chico
  octopus: { name: 'Pulpo', level: 3, eats: ['crab', 'clam', 'sardina', 'pezloro', 'lenguado', 'octopus'] },   // salta del agua para agarrar al cangrejo; al pez que pasa cerca le cae encima con los brazos abiertos; con mucha hambre, a otro más chico (world/octopus.js)
  seal: { name: 'Foca', level: 3, eats: ['sardina', 'caballa', 'lisa', 'lenguado', 'pezloro', 'krill'] },
  leopard: { name: 'Foca leopardo', level: 4, eats: ['krill', 'sardina', 'lisa', 'caballa', 'lenguado', 'penguin', 'seal'] },   // de las focas, solo las que no crecieron; espera en el borde del hielo (world/leopards.js)
  fox: { name: 'Zorro', level: 3, eats: ['squirrel', 'rabbit', 'mouse', 'chicken', 'frog', 'worm', 'beetle', 'cricket', 'hopper', 'caterpillar', 'duck', 'crab', 'scorpion', 'lizard', 'mole', 'turtle', 'tortoise', 'huevos', 'bayas', 'frutos', 'carroña', 'snake'] },   // a la víbora la caza a veces (y se arriesga a que lo pique)
  snake: { name: 'Serpiente', level: 3, eats: ['mouse', 'rabbit', 'chicken', 'frog', 'duck', 'crab', 'tortoise', 'huevos'] },   // a una persona la muerde solo para defenderse
  owl: { name: 'Búho', level: 3, eats: ['squirrel', 'mouse', 'rabbit', 'frog', 'bat', 'swallow', 'cricket', 'hopper', 'scorpion', 'mole', 'hedgehog', 'worm'] },
  heron: { name: 'Garza', level: 3, eats: ['carpa', 'pezsol', 'trucha', 'piranha', 'frog', 'tadpole', 'axolotl'] },   // sobre todo peces de la orilla; también ranas y renacuajos
  trucha: { name: 'Trucha', level: 3, eats: ['carpa', 'pezsol', 'piranha', 'alevines', 'tadpole', 'nymph', 'wriggler', 'maggot', 'frog', 'axolotl', 'fly', 'mosquito', 'trucha', 'duck'], kind: 'pfish', sp: 1 },
  caballa: { name: 'Caballa', level: 3, eats: ['sardina', 'krill', 'alevines'], kind: 'pfish', sp: 3 },
  lenguado: { name: 'Lenguado', level: 3, eats: ['sardina', 'krill', 'alevines'], kind: 'pfish', sp: 8 },   // espera enterrado en la arena
  mero: { name: 'Mero', level: 3, eats: ['sardina', 'lisa', 'caballa', 'pezloro', 'lenguado', 'octopus', 'alevines'], kind: 'pfish', sp: 9 },
  // 4 · superpredadores
  wolf: { name: 'Lobo', level: 4, eats: ['cow', 'sheep', 'goat', 'deer', 'rabbit', 'boar', 'pig', 'duck', 'crab', 'carroña', 'fox', 'bayas', 'frutos'] },   // al zorro lo mata si lo agarra (le compite la comida)
  bear: { name: 'Oso', level: 4, eats: ['bayas', 'trucha', 'miel', 'frutos', 'hongos', 'carpa', 'bagre', 'pasto', 'ant', 'caterpillar', 'beetle', 'worm', 'deer', 'boar', 'rabbit', 'cow', 'sheep', 'pig', 'duck', 'crab', 'carroña', 'wolf', 'fox', 'human'] },   // casi todo lo que come son plantas, bichos y pescado (National Park Service); lobos y zorros: rara vez (sobre todo los chicos; los grandes se defienden)
  jaguar: { name: 'Jaguar', level: 4, eats: ['deer', 'elephant', 'boar', 'rabbit', 'pig', 'fox', 'monkey', 'sloth', 'parrot', 'toucan', 'turtle', 'tortoise', 'anteater', 'caiman', 'human', 'carroña'] },
  polar: { name: 'Oso polar', level: 4, eats: ['seal', 'penguin', 'carroña'] },   // espera a las focas en el borde del agua
  caiman: { name: 'Cocodrilo', level: 4, eats: ['carpa', 'trucha', 'piranha', 'pezsol', 'bagre', 'frog', 'axolotl', 'tadpole', 'cricket', 'hopper', 'caterpillar', 'beetle', 'dragonfly', 'fly', 'duck', 'monkey', 'sloth', 'parrot', 'toucan', 'anteater', 'caiman', 'human', 'rabbit', 'deer', 'elephant', 'pig', 'boar', 'sheep', 'goat', 'mouse', 'fox', 'chicken'] },   // el cocodrilo de verdad come sobre todo peces y bichos; aves, de vez en cuando
  orca: { name: 'Orca', level: 5, eats: ['seal', 'leopard', 'penguin', 'seaotter', 'sardina', 'caballa', 'lisa', 'mero', 'pezloro', 'lenguado', 'shark'] },   // en familia; a la foca de un iceberg la bajan con una ola (world/orcas.js)
  shark: { name: 'Tiburón', level: 4, eats: ['sardina', 'lisa', 'caballa', 'pezloro', 'mero', 'lenguado', 'globo', 'octopus', 'duck', 'turtle', 'seal', 'seaotter', 'penguin', 'whale', 'human', 'deer', 'cow', 'sheep', 'goat', 'pig', 'boar', 'rabbit', 'fox', 'monkey', 'jaguar', 'anteater', 'wolf', 'bear'] },   // todo lo que entra al mar
  eagle: { name: 'Águila', level: 4, eats: ['squirrel', 'rabbit', 'mouse', 'chicken', 'snake', 'duck', 'frog', 'crab', 'lizard', 'turtle', 'tortoise', 'monkey', 'sloth', 'parrot', 'toucan', 'penguin', 'seaotter', 'owl', 'caiman', 'carpa', 'trucha', 'piranha', 'pezsol', 'bagre', 'sardina', 'lisa', 'caballa', 'pezloro', 'carroña'] },
  dragon: { name: 'Dragón', level: 5, eats: ['sheep', 'cow', 'goat', 'pig', 'cerdoli', 'deer', 'boar', 'human', 'carroña'] },   // se lleva el ganado en las garras (world/dragon.js)
  human: { name: 'Persona', level: 5, eats: ['cultivos', 'bayas', 'miel', 'frutos', 'hongos', 'huevos', 'cow', 'sheep', 'goat', 'pig', 'chicken', 'duck', 'deer', 'boar', 'rabbit', 'carpa', 'trucha', 'piranha', 'pezsol', 'bagre', 'sardina', 'lisa', 'caballa', 'pezloro', 'lenguado', 'mero', 'whale', 'seal'] },
  // carroñeros y descomponedores
  beetle: { name: 'Escarabajo', level: 2, eats: ['maggot', 'carroña', 'beetle'], bug: true },   // caza las larvas y los huevos de mosca de los cadáveres; con hambre, a las crías de los suyos
  vulture: { name: 'Buitre', level: 4, eats: ['carroña'], scavenger: true },
  dragonfly: { name: 'Libélula', level: 2, eats: ['fly', 'mosquito', 'butterfly', 'bee', 'termite'], bug: true },
  worm: { name: 'Lombriz', level: 1, eats: ['pasto', 'hojas'], bug: true },   // hojas y pasto muertos (world/worms.js)
  isoca: { name: 'Isoca', level: 1, eats: ['pasto'], bug: true },          // larva del bicho torito, bajo tierra (world/toritos.js)
  torito: { name: 'Bicho torito', level: 1, eats: ['pasto'], bug: true },   // comió de chico: de adulto vive de eso
  nymph: { name: 'Cría de libélula', level: 2, eats: ['wriggler', 'maggot', 'tadpole', 'alevines', 'nymph'], bug: true },   // bajo el agua dulce (world/dragonflies.js)
  maggot: { name: 'Larva de mosca', level: 1, eats: ['carroña', 'bosta', 'frutos'], bug: true, scavenger: true },   // en lo que se pudre (world/rot.js)
  wriggler: { name: 'Larva de mosquito', level: 1, eats: ['algas'], bug: true },   // en el agua quieta (world/mosquitoes.js)
  fly: { name: 'Mosca', level: 1, eats: ['carroña', 'bosta', 'frutos', 'nectar', 'sangre'], bug: true, scavenger: true },
  mosquito: { name: 'Mosquito', level: 1, eats: ['nectar', 'pasto', 'sangre'], bug: true },   // la sangre, solo las hembras
};

// Cómo aparece cada depredador como causa de muerte (stats.deathsOf): sirve para comprobar que la tabla se cumple.
export const CAUSE = { dragón: 'dragon',
  lobo: 'wolf', oso: 'bear', foca: 'seal', 'foca leopardo': 'leopard', 'nutria marina': 'seaotter', pulpo: 'octopus', ajolote: 'axolotl', pingüino: 'penguin', 'oso polar': 'polar', zorro: 'fox', serpiente: 'snake', jaguar: 'jaguar', cocodrilo: 'caiman', tiburón: 'shark', orca: 'orca',
  sardina: 'sardina', águila: 'eagle', búho: 'owl', buitre: 'vulture', garza: 'heron', golondrina: 'swallow', murciélago: 'bat', rana: 'frog', pato: 'duck',
  gallina: 'chicken', trucha: 'trucha', carpa: 'carpa', caballa: 'caballa', lenguado: 'lenguado', mero: 'mero', 'pez sol': 'pezsol', bagre: 'bagre', 'pez globo': 'globo', tortuga: 'turtle', 'oso hormiguero': 'anteater', cazado: 'human',
  tucán: 'toucan', piraña: 'piranha', pirañas: 'piranha', carneada: 'human', soldados: 'human', mono: 'monkey', ballena: 'whale', cangrejo: 'crab', escorpión: 'scorpion', camaleón: 'chameleon', lagartija: 'lizard', hada: 'fairy', ardilla: 'squirrel', erizo: 'hedgehog', topo: 'mole', escarabajo: 'beetle', araña: 'spider', renacuajo: 'tadpole', libélula: 'dragonfly', 'cría de libélula': 'nymph', ratón: 'mouse', jabalí: 'boar', cerdo: 'pig',
};

// Las que come solo de chicas (pichones, tortuguitas): data/prey-age.js.
export const eats = (a, b) => !!FOODWEB[a]?.eats.includes(b);
export const predatorsOf = b => Object.keys(FOODWEB).filter(a => eats(a, b));
// Presas de una especie dentro de un conjunto dado (por ejemplo, las especies de la granja/monte: SPECIES).
export const preyIn = (a, ids) => (FOODWEB[a]?.eats ?? []).filter(b => ids.includes(b));
// El pez de cada especie (pond-life: sp 0..11).
export const FISH_ID = ['carpa', 'trucha', 'sardina', 'caballa', 'lisa', 'piranha', 'pezloro', 'globo', 'lenguado', 'mero', 'pezsol', 'bagre'];
