// La cadena alimentaria (pirámide trófica): quién come a quién. Es la única fuente de verdad: las listas de presas de
// cada especie (lobos, zorros, osos, serpientes, jaguares, cocodrilos, águilas, búhos...) salen de acá, y el Resumen dibuja
// la pirámide con esto. Cada especie (salvo los superpredadores) tiene al menos un depredador y come algo que existe.
//
// Niveles: 0 productores (plantas, algas) · 1 herbívoros (y los bichos que comen plantas) · 2 los que comen bichos o
// presas chicas · 3 cazadores medianos · 4 superpredadores · 5 las personas: armadas, le ganan a cualquiera. Aparte: carroñeros y descomponedores (comen cuerpos).
// 'carroña' = cualquier cuerpo que quedó (también el de una persona).

export const PRODUCERS = {
  pasto: 'Pasto', hojas: 'Hojas y brotes', frutos: 'Frutos de los árboles', bayas: 'Bayas', semillas: 'Semillas',
  nectar: 'Néctar de las flores', algas: 'Algas', plancton: 'Plancton (algas microscópicas del mar)', miel: 'Miel de las colmenas', huevos: 'Huevos (de gallina y de pato)', cultivos: 'Cultivos', alevines: 'Alevines (peces recién nacidos)', sangre: 'Sangre y sudor de los animales',
};

export const FOODWEB = {
  // 1 · herbívoros
  cow: { name: 'Vaca', level: 1, eats: ['pasto'] },
  sheep: { name: 'Oveja', level: 1, eats: ['pasto'] },
  goat: { name: 'Cabra', level: 1, eats: ['pasto', 'hojas'] },
  deer: { name: 'Ciervo', level: 1, eats: ['pasto', 'hojas', 'bayas'] },
  elephant: { name: 'Elefante', level: 1, eats: ['pasto', 'hojas'] },
  rabbit: { name: 'Conejo', level: 1, eats: ['pasto', 'cultivos', 'bayas'] },
  mouse: { name: 'Ratón', level: 1, eats: ['semillas', 'cultivos', 'bayas', 'cricket', 'caterpillar', 'hopper'] },   // el ratón de campo: semillas, frutos y bichos
  pig: { name: 'Cerdo', level: 1, eats: ['pasto', 'bayas', 'cultivos', 'huevos', 'carroña', 'caterpillar', 'cricket'] },   // come de todo (bichos: casi nunca)
  boar: { name: 'Jabalí', level: 1, eats: ['pasto', 'bayas', 'cultivos', 'huevos', 'carroña', 'caterpillar', 'cricket'] },   // come de todo, como el cerdo (bichos: casi nunca)
  tadpole: { name: 'Renacuajo', level: 1, eats: ['algas'] },
  carpa: { name: 'Carpa', level: 1, eats: ['algas', 'tadpole', 'fly', 'alevines'], kind: 'pfish', sp: 0 },
  sardina: { name: 'Sardina', level: 1, eats: ['algas', 'plancton', 'krill'], kind: 'pfish', sp: 2 },   // cuela plancton (y alguna larva de krill)
  krill: { name: 'Krill', level: 1, eats: ['plancton'] },
  lisa: { name: 'Lisa', level: 1, eats: ['algas'], kind: 'pfish', sp: 4 },
  tortoise: { name: 'Tortuga de tierra', level: 1, eats: ['pasto', 'bayas'] },   // de grande casi nadie le abre el caparazón
  bee: { name: 'Abeja', level: 1, eats: ['nectar'], bug: true },
  butterfly: { name: 'Mariposa', level: 1, eats: ['nectar'], bug: true },
  caterpillar: { name: 'Oruga', level: 1, eats: ['hojas', 'pasto'], bug: true },
  hopper: { name: 'Saltamontes', level: 1, eats: ['pasto'], bug: true },
  cricket: { name: 'Grillo', level: 1, eats: ['pasto'], bug: true },
  ant: { name: 'Hormiga', level: 1, eats: ['semillas', 'carroña', 'bayas'], bug: true },
  // 2 · comen bichos o presas chicas
  chicken: { name: 'Gallina', level: 2, eats: ['semillas', 'cultivos', 'butterfly', 'fly', 'ant', 'hopper', 'cricket', 'caterpillar', 'bayas'] },   // la mosca, cuando está posada
  duck: { name: 'Pato', level: 2, eats: ['algas', 'tadpole', 'carpa', 'frog', 'fly', 'ant', 'hopper', 'cricket', 'caterpillar'] },
  frog: { name: 'Rana', level: 2, eats: ['fly', 'butterfly', 'caterpillar', 'hopper', 'cricket', 'ant', 'bee'] },
  swallow: { name: 'Golondrina', level: 2, eats: ['fly', 'butterfly', 'bee', 'hopper'] },
  bat: { name: 'Murciélago', level: 2, eats: ['fly', 'butterfly', 'hopper', 'cricket'] },
  monkey: { name: 'Mono', level: 2, eats: ['frutos', 'hojas', 'bayas', 'caterpillar', 'cricket', 'hopper'] },
  parrot: { name: 'Loro', level: 1, eats: ['frutos', 'semillas', 'hojas'] },   // con el pico abre nueces y cocos
  sloth: { name: 'Perezoso', level: 1, eats: ['hojas'] },
  toucan: { name: 'Tucán', level: 2, eats: ['frutos', 'semillas', 'bayas', 'huevos', 'caterpillar', 'cricket', 'hopper', 'heron', 'parrot'] },   // roba huevos y pichones de los nidos solos
  piranha: { name: 'Piraña', level: 2, eats: ['carroña', 'algas', 'carpa', 'tadpole', 'fly'], kind: 'pfish', sp: 5 },   // sobre todo limpia lo que se murió en el agua
  anteater: { name: 'Oso hormiguero', level: 2, eats: ['ant'] },
  scorpion: { name: 'Escorpión', level: 2, eats: ['cricket', 'hopper', 'caterpillar', 'ant', 'fly', 'butterfly', 'scorpion'] },   // al acecho, de noche; con hambre, también a otros más chicos
  crab: { name: 'Cangrejo', level: 2, eats: ['algas', 'turtle', 'carroña'] },   // las tortuguitas recién nacidas
  turtle: { name: 'Tortuga marina', level: 2, eats: ['algas', 'sardina', 'lisa'] },
  whale: { name: 'Ballena', level: 2, eats: ['krill'] },   // la más grande come de lo más chico: cuela krill con las barbas (a la cría la puede atacar un tiburón; a la grande solo le hacen frente las personas, en un barco ballenero)
  penguin: { name: 'Pingüino', level: 3, eats: ['sardina', 'caballa', 'krill'] },
  // 3 · cazadores medianos
  seal: { name: 'Foca', level: 3, eats: ['sardina', 'caballa', 'lisa', 'krill'] },
  fox: { name: 'Zorro', level: 3, eats: ['rabbit', 'chicken', 'mouse', 'frog', 'duck', 'crab', 'scorpion', 'turtle', 'tortoise', 'huevos', 'bayas', 'snake'] },   // a la víbora la caza a veces (y se arriesga a que lo pique)
  snake: { name: 'Serpiente', level: 3, eats: ['mouse', 'rabbit', 'chicken', 'frog', 'duck', 'crab', 'tortoise', 'huevos'] },   // a una persona la muerde solo para defenderse
  owl: { name: 'Búho', level: 3, eats: ['mouse', 'rabbit', 'frog', 'bat', 'swallow', 'cricket', 'hopper', 'scorpion'] },
  heron: { name: 'Garza', level: 3, eats: ['frog', 'tadpole', 'carpa', 'trucha', 'piranha'] },   // la cazadora de ranas: las prefiere; si no hay, un pez de la orilla
  trucha: { name: 'Trucha', level: 3, eats: ['carpa', 'piranha', 'tadpole', 'frog', 'fly', 'trucha', 'duck'], kind: 'pfish', sp: 1 },
  caballa: { name: 'Caballa', level: 3, eats: ['sardina', 'krill'], kind: 'pfish', sp: 3 },
  // 4 · superpredadores
  wolf: { name: 'Lobo', level: 4, eats: ['cow', 'sheep', 'goat', 'deer', 'rabbit', 'boar', 'pig', 'duck', 'crab', 'carroña', 'fox'] },   // al zorro lo mata si lo agarra (le compite la comida)
  bear: { name: 'Oso', level: 4, eats: ['cow', 'sheep', 'deer', 'rabbit', 'boar', 'pig', 'human', 'duck', 'crab', 'bayas', 'miel', 'carroña', 'wolf', 'fox'] },   // lobos y zorros: rara vez (sobre todo los chicos; los grandes se defienden)
  jaguar: { name: 'Jaguar', level: 4, eats: ['deer', 'elephant', 'boar', 'rabbit', 'pig', 'fox', 'monkey', 'sloth', 'parrot', 'toucan', 'turtle', 'tortoise', 'anteater', 'caiman', 'human', 'carroña'] },
  polar: { name: 'Oso polar', level: 4, eats: ['seal', 'penguin', 'carroña'] },   // espera a las focas en el borde del agua
  caiman: { name: 'Cocodrilo', level: 4, eats: ['carpa', 'trucha', 'piranha', 'frog', 'tadpole', 'cricket', 'duck', 'monkey', 'sloth', 'parrot', 'toucan', 'caiman', 'human', 'rabbit', 'deer', 'elephant', 'pig', 'boar', 'sheep', 'goat', 'mouse', 'fox', 'chicken'] },   // el cocodrilo de verdad come sobre todo peces y bichos; aves, de vez en cuando
  shark: { name: 'Tiburón', level: 4, eats: ['sardina', 'lisa', 'caballa', 'duck', 'turtle', 'seal', 'penguin', 'whale', 'human', 'deer', 'cow', 'sheep', 'goat', 'pig', 'boar', 'rabbit', 'fox', 'monkey', 'jaguar', 'anteater', 'wolf', 'bear'] },   // todo lo que entra al mar
  eagle: { name: 'Águila', level: 4, eats: ['rabbit', 'mouse', 'chicken', 'snake', 'duck', 'frog', 'crab', 'turtle', 'tortoise', 'monkey', 'sloth', 'parrot', 'toucan', 'penguin', 'owl', 'caiman', 'carpa', 'trucha', 'piranha', 'sardina', 'lisa', 'caballa', 'carroña'] },
  human: { name: 'Persona', level: 5, eats: ['cultivos', 'bayas', 'miel', 'cow', 'sheep', 'goat', 'pig', 'chicken', 'deer', 'boar', 'rabbit', 'carpa', 'trucha', 'piranha', 'sardina', 'lisa', 'caballa', 'whale'] },
  // carroñeros y descomponedores
  vulture: { name: 'Buitre', level: 4, eats: ['carroña'], scavenger: true },
  fly: { name: 'Mosca', level: 1, eats: ['carroña', 'nectar', 'pasto', 'sangre'], bug: true, scavenger: true },
};

// Cómo aparece cada depredador como causa de muerte (stats.deathsOf): sirve para comprobar que la tabla se cumple.
export const CAUSE = {
  lobo: 'wolf', oso: 'bear', foca: 'seal', pingüino: 'penguin', 'oso polar': 'polar', zorro: 'fox', serpiente: 'snake', jaguar: 'jaguar', cocodrilo: 'caiman', tiburón: 'shark',
  águila: 'eagle', búho: 'owl', buitre: 'vulture', garza: 'heron', golondrina: 'swallow', murciélago: 'bat', rana: 'frog', pato: 'duck',
  gallina: 'chicken', trucha: 'trucha', carpa: 'carpa', caballa: 'caballa', tortuga: 'turtle', 'oso hormiguero': 'anteater', cazado: 'human',
  tucán: 'toucan', piraña: 'piranha', pirañas: 'piranha', carneada: 'human', soldados: 'human', mono: 'monkey', ballena: 'whale', cangrejo: 'crab', escorpión: 'scorpion', jabalí: 'boar', cerdo: 'pig',
};

// Las que come solo de chicas (pichones, tortuguitas): data/prey-age.js.
export const eats = (a, b) => !!FOODWEB[a]?.eats.includes(b);
export const predatorsOf = b => Object.keys(FOODWEB).filter(a => eats(a, b));
// Presas de una especie dentro de un conjunto dado (por ejemplo, las especies de la granja/monte: SPECIES).
export const preyIn = (a, ids) => (FOODWEB[a]?.eats ?? []).filter(b => ids.includes(b));
// El pez de cada especie (pond-life: sp 0..5).
export const FISH_ID = ['carpa', 'trucha', 'sardina', 'caballa', 'lisa', 'piranha'];
