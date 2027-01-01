import { FOODWEB, preyIn, eats } from './foodweb.js';
// Valores base por especie. Tiempos en días de juego; velocidades en casillas por tick.
// herd / pack: viven en grupo y necesitan compañía. guards: la madre defiende a sus crías (daño por golpe).
// rut: los machos pelean en la época de celo (astas o cuernos); el que pierde no se aparea por un día.
// scale: el largo del dibujo respecto de la vaca. heft: cuánto se hace notar (lo que se lo ve, oye y huele, y su ícono) cuando el dibujo
// cambió de tamaño y el animal no (v574): así una medida de arte no toca el equilibrio.
export const SPECIES = {
  cow: {
    name: 'Vaca', names: { M: 'Toro', F: 'Vaca', youngM: 'Ternero', youngF: 'Ternera' }, diet: 'grass', walk: 0.045, run: 0.085, tameable: true, product: 'milk',
    thirstDays: 2.5, hungerDays: 2, energyDays: 0.45, napAt: 0.3, alert: 0.45, shelter: 'tree', herd: true, rut: 'cuernos', guards: 7, maxHp: 100, maxAgeDays: 120, adultDays: 20,
    nocturnal: false, sight: 7, meat: 60,
    gestationDays: 6, restAfterBirth: 0.5, litter: [1, 1], twinChance: 0.15,
    colors: ['#f4f1ea', '#c98b5a', '#8a5634'], spot: '#2e2620',
  },
  wolf: {
    name: 'Lobo', names: { M: 'Lobo', F: 'Loba', youngM: 'Lobito', youngF: 'Lobita' }, diet: 'meat', walk: 0.05, run: 0.12,
    thirstDays: 3, hungerDays: 5, energyDays: 0.7, napAt: 0.3, alert: 0.85, shelter: 'forest', deep: true, pack: true, guards: 12, maxHp: 80, maxAgeDays: 100, adultDays: 25,
    nocturnal: true, sight: 14, meat: 35, attack: 16,
    gestationDays: 12, restAfterBirth: 2, litter: [1, 2], twinChance: 0,
    prey: ['cow', 'rabbit', 'sheep', 'deer', 'goat', 'boar', 'pig'],   // el jabalí también: los lobos cazan en manada presas que se defienden
    condNeeded: 0.6, // crían si vienen comiendo bien (si escasea la presa, no)
    colors: ['#8d9299', '#6b7078', '#b8b2a6'], spot: '#2b2b2e',
  },
  sheep: {
    name: 'Oveja', names: { M: 'Carnero', F: 'Oveja', youngM: 'Cordero', youngF: 'Cordera' }, diet: 'grass', walk: 0.04, run: 0.09, scale: 0.75,
    thirstDays: 2.5, hungerDays: 2, energyDays: 0.45, napAt: 0.3, alert: 0.45, shelter: 'tree', herd: true, rut: 'cuernos', maxHp: 60, maxAgeDays: 100, adultDays: 15, tameable: true, product: 'wool',
    nocturnal: false, sight: 7, meat: 40,
    gestationDays: 7, restAfterBirth: 0.5, litter: [1, 2], twinChance: 0,
    colors: ['#eeeae0', '#e2dccd', '#d8d2c4', '#4a4440'], spot: '#2e2a28',
  },
  chicken: {
    name: 'Gallina', names: { M: 'Gallo', F: 'Gallina', youngM: 'Pollito', youngF: 'Pollita' }, diet: 'grass', walk: 0.03, run: 0.08, scale: 0.5,
    thirstDays: 2, hungerDays: 2, energyDays: 0.35, napAt: 0.3, alert: 0.5, shelter: 'bush', herd: true, roosts: true, maxHp: 12, maleHp: 1.4, maxAgeDays: 60, adultDays: 8, tameable: true, product: 'egg', eggs: true,
    nocturnal: false, sight: 6, meat: 4, fears: ['snake'],   // a la víbora la cuida (por los pollitos y los huevos)
    trail: 30,         // el gallo canta y las gallinas lo oyen de lejos: así se encuentran las que quedaron solas
    berries: true,     // como la gallina silvestre de verdad: semillas, bichos y los frutos que caen de las matas
    gestationDays: 1, restAfterBirth: 1, litter: [1, 3], clutch: [4, 8], twinChance: 0, hatchDays: 3, breedFed: 0.45,   // clutch: la silvestre junta varios huevos y los empolla
    colors: ['#f4f1ea', '#c8783a', '#8a5634'], spot: '#d23a3a',
  },
  rabbit: {
    name: 'Conejo', names: { M: 'Conejo', F: 'Coneja', youngM: 'Conejito', youngF: 'Conejita' }, diet: 'grass', walk: 0.04, run: 0.13, scale: 0.5,
    thirstDays: 3, hungerDays: 2, energyDays: 0.35, napAt: 0.3, alert: 0.55, shelter: 'bush', burrow: true, crops: true, maxHp: 20, maxAgeDays: 50, adultDays: 7,
    nocturnal: false, sight: 7, meat: 8,
    gestationDays: 3, restAfterBirth: 0.4, litter: [3, 6], twinChance: 0, trail: 30,   // se encuentran por el olor (trail); la coneja vuelve a quedar preñada enseguida (descansa 0,4 de una preñez)
    breedFed: 0.42, urge: 0.6, mateRest: 0.15, greenWater: 0.6,   // como el ratón: cría aunque no esté lleno, el macho busca a la hembra con ganas (y a las horas puede de nuevo) y casi toda el agua la saca del pasto
    colors: ['#b59a7a', '#9a8a78', '#e8e2d6'], spot: '#6e5a48',
  },
  fox: {
    name: 'Zorro', names: { M: 'Zorro', F: 'Zorra', youngM: 'Zorrito', youngF: 'Zorrita' }, diet: 'meat', walk: 0.05, run: 0.125, scale: 0.62,
    thirstDays: 3, hungerDays: 3, energyDays: 0.6, napAt: 0.3, alert: 0.85, shelter: 'bush', deep: true, guards: 5, maxHp: 40, maxAgeDays: 80, adultDays: 15,
    nocturnal: true, sight: 12, meat: 12, attack: 10, prey: ['rabbit', 'chicken', 'mouse'], meal: 6, berries: true, eatsEggs: true,   // bueno para aves, conejos y roedores; si escasean, come moras
    gestationDays: 8, restAfterBirth: 2, litter: [2, 4], twinChance: 0,   // camadas de 2 a 4 zorritos, una por año (descansa 2 preñeces)
    condNeeded: 0.6, mateSeasons: [3], breedFed: 0.45,   // una vez por año (mateSeasons: en qué cuarto del año, world/climate.js), si vienen comiendo bien, aunque esa noche no estén llenos
    colors: ['#d9772b', '#c0622a', '#e08a3c'], spot: '#f4f1ea',
  },
  bear: {
    name: 'Oso', names: { M: 'Oso', F: 'Osa', youngM: 'Osito', youngF: 'Osita' }, diet: 'meat', walk: 0.04, run: 0.1, scale: 1.2,
    thirstDays: 3.5, hungerDays: 6, energyDays: 0.9, napAt: 0.3, alert: 0.7, shelter: 'forest', deep: true, maxHp: 220, maxAgeDays: 200, adultDays: 40,
    nocturnal: false, sight: 10, meat: 90, attack: 30, prey: ['cow', 'rabbit', 'sheep', 'deer', 'boar', 'pig'], hungryPrey: ['human'], berries: true, den: true, honey: true, guards: 30,
    gestationDays: 25, restAfterBirth: 3, litter: [1, 2], twinChance: 0,
    condNeeded: 0.6, mateSeasons: [1], winterBirth: 2,   // las crías nacen en la osera, unos 2 días entrado el último cuarto del año
    colors: ['#6b4a2e', '#5a3c24', '#7d5a3a'], spot: '#3a2616',
  },
  deer: {
    name: 'Ciervo', names: { M: 'Ciervo', F: 'Cierva', youngM: 'Cervatillo', youngF: 'Cervatilla' }, diet: 'grass', walk: 0.05, run: 0.14, scale: 1.05,
    thirstDays: 2.5, hungerDays: 2, energyDays: 0.45, napAt: 0.3, alert: 0.4, shelter: 'forest', herd: true, rut: 'astas', maxHp: 70, maxAgeDays: 110, adultDays: 18,
    nocturnal: false, sight: 10, meat: 45, berries: true,                 // pasta y ramonea: también come moras y frutos de las matas
    gestationDays: 9, restAfterBirth: 1, litter: [1, 1], twinChance: 0.1,
    colors: ['#a8703f', '#b98250', '#8e5c34'], spot: '#f4efe6',
  },
  goat: {
    name: 'Cabra', names: { M: 'Chivo', F: 'Cabra', youngM: 'Cabrito', youngF: 'Cabrita' }, diet: 'grass', walk: 0.045, run: 0.11, scale: 0.7, tameable: true, product: 'milk',
    thirstDays: 3, hungerDays: 2.2, energyDays: 0.45, napAt: 0.3, alert: 0.45, shelter: 'tree', herd: true, rut: 'cuernos', maxHp: 50, maxAgeDays: 100, adultDays: 14,
    nocturnal: false, sight: 9, meat: 30,
    gestationDays: 7, restAfterBirth: 0.5, litter: [1, 2], twinChance: 0,
    colors: ['#e8e2d6', '#8a6a4a', '#4a4038', '#c9b08a'], spot: '#2e2620',
  },
  boar: {
    name: 'Jabalí', names: { M: 'Jabalí', F: 'Jabalí hembra', youngM: 'Jabalí bebé', youngF: 'Jabalí bebé' }, diet: 'grass', walk: 0.04, run: 0.11, scale: 0.8, berries: true, omni: true, eatsEggs: true, crops: true,
    thirstDays: 3, hungerDays: 2.5, energyDays: 0.5, napAt: 0.3, alert: 0.6, shelter: 'forest', deep: true, herd: true, guards: 10, maxHp: 90, maxAgeDays: 110, adultDays: 16,
    nocturnal: true, sight: 8, meat: 50, wallows: true,   // ve bien de noche, que es cuando más anda (ai/temper.js: nightClock); no transpira: con calor se revuelca en el barro
    gestationDays: 10, restAfterBirth: 1, litter: [2, 3], twinChance: 0, condNeeded: 0.55,   // la que viene flaca no entra en celo
    colors: ['#5a4434', '#6b5240', '#4a382a'], spot: '#c9a878',
  },
  // Cerdo: el jabalí domesticado. Come de todo (pasto, raíces, bayas, bellotas, huevos), hoza la tierra y se revuelca en el
  // barro. Se doma y vive en el corral de la aldea; da carne. Lo cazan lobos, osos y jaguares.
  pig: {
    name: 'Cerdo', names: { M: 'Cerdo', F: 'Cerda', youngM: 'Lechón', youngF: 'Lechona' }, diet: 'grass', walk: 0.035, run: 0.09, scale: 0.8, berries: true, eatsEggs: true, omni: true, tameable: true, product: 'meat',
    thirstDays: 2.6, hungerDays: 2.4, energyDays: 0.5, napAt: 0.35, wean: 0.55, alert: 0.4, shelter: 'tree', herd: true, guards: 6, maxHp: 80, maxAgeDays: 110, adultDays: 16,
    nocturnal: false, sight: 6, meat: 55, wallows: true,
    gestationDays: 8, restAfterBirth: 1, litter: [3, 7], twinChance: 0, condNeeded: 0.62,   // la cerda que vive suelta tiene de 4 a 6 lechones por camada (a veces más)
    colors: ['#f0b4a4', '#e8a898', '#d8a088'], spot: '#5a4038',
  },
  // Ratón de campo: come pasto, semillas y el trigo de los campos; cría mucho y rápido. Lo cazan el zorro, la serpiente y el búho.
  mouse: {
    name: 'Ratón de campo', names: { M: 'Ratón', F: 'Ratona', youngM: 'Ratoncito', youngF: 'Ratoncita' }, diet: 'grass', walk: 0.035, run: 0.11, scale: 0.2, heft: 0.32,
    thirstDays: 3, hungerDays: 1.5, energyDays: 0.35, napAt: 0.3, alert: 0.6, shelter: 'bush', maxHp: 6, maxAgeDays: 24, adultDays: 3, bite: 0.25, seeds: true,
    berries: true,     // como el ratón de campo de verdad: semillas, frutos de los arbustos y bichos (grillos, orugas)
    nocturnal: true, sight: 6, meat: 1, trail: 40,   // en celo el macho anda mucho más lejos que la hembra (el de campo de verdad usa el triple de terreno): así se encuentran aunque queden pocos
    gestationDays: 1.5, restAfterBirth: 0.3, litter: [3, 5], twinChance: 0,
    mateSeasons: [0, 1, 2], offFed: 0.75,   // en el último cuarto del año solo cría la que viene muy bien comida; las demás descansan de criar un cuarto del año, como los de verdad: sin eso llenan la isla
    breedFed: 0.4, urge: 0.65, mateRest: 0.15, greenWater: 0.8,   // los ratones comen de a poco y crían igual (el macho, a las horas puede de nuevo); el agua la sacan de las semillas tiernas y del rocío
    colors: ['#8a7460', '#9a8270', '#6e5a48', '#a89078'], spot: '#e8dccb',
  },
  // Serpiente: acecha quieta entre el pasto, se acerca sin que la vean y ataca de golpe (no persigue). Come poco y rara vez.
  snake: {
    name: 'Culebra', names: { M: 'Culebra macho', F: 'Culebra', youngM: 'Culebrita', youngF: 'Culebrita' }, diet: 'meat', walk: 0.03, run: 0.07, scale: 0.55,
    thirstDays: 6, hungerDays: 8, energyDays: 0.8, napAt: 0.3, alert: 0.7, shelter: 'bush', maxHp: 22, maxAgeDays: 120, adultDays: 12,
    nocturnal: false, sight: 7, meat: 3, attack: 14, prey: ['mouse', 'rabbit'], preyYoung: ['chicken'], eatsEggs: true, stealth: 0.35, strike: 1.7, meal: 2,   // con una presa se llena; una gallina grande no le entra: solo pollitos y huevos
    gestationDays: 10, restAfterBirth: 1.4, litter: [2, 3], twinChance: 0, condNeeded: 0.55,   // una puesta por año, si viene comiendo bien (10 días de huevos + 14 de descanso)
    colors: ['#7a5a30', '#6a6a38', '#8a4a2a', '#5a5a48'], spot: '#d8c070',
  },
  // Elefante de la sabana: vive en familias de hembras emparentadas que sigue a la más vieja; el macho grande anda solo o con
  // otros machos. Come sin parar pasto, hojas, ramas y corteza, y a veces voltea un árbol para comérselo (ai/elephants.js).
  elephant: {
    name: 'Elefante', names: { M: 'Elefante', F: 'Elefanta', youngM: 'Elefantito', youngF: 'Elefantita' }, diet: 'grass', walk: 0.045, run: 0.095, scale: 2.3, heft: 2, fem: 0.86,
    thirstDays: 1.8, hungerDays: 1, energyDays: 1.1, napAt: 0.25, alert: 0.4, shelter: 'tree', herd: true, guards: 45, maxHp: 700, maxAgeDays: 330, adultDays: 36, grows: true,
    nocturnal: false, sight: 9, meat: 500, wallows: true, bite: 2,         // no transpira: se embarra y abanica las orejas
    rut: 'colmillos', gestationDays: 20, restAfterBirth: 1.6, litter: [1, 1], twinChance: 0.01,   // casi dos años de preñez y una cría cada cuatro o cinco
    colors: ['#8b8683', '#7e7b7d', '#978b80', '#857a72'], spot: '#5e5856',
  },
  human: {
    name: 'Aldeano', names: { M: 'Hombre', F: 'Mujer', youngM: 'Niño', youngF: 'Niña' }, diet: 'village', opensGates: true, walk: 0.05, run: 0.09,
    hungerDays: 3.5, energyDays: 1.3, thirstDays: 2.4, maxHp: 100, maxAgeDays: 300, adultDays: 4,   // la infancia y el embarazo son cortos a propósito (v887): con 20 y 6 días no se llegaba a ver crecer un pueblo
    nocturnal: false, sight: 8, fov: 1.9, meat: 0, fears: ['wolf', 'bear'], carry: 8,   // ven ~220° hacia adelante, como cualquier persona
    gestationDays: 3, restAfterBirth: 0.5, litter: [1, 1], twinChance: 0.15,
    colors: ['#c0504d', '#4f81bd', '#9bbb59', '#8064a2', '#e0a030'],          // camisa
    hair: ['#2b1d14', '#5a3a22', '#a0703a', '#d8b060', '#1a1a1a'],
    skin: ['#f1c8a5', '#d9a47a', '#a8703f', '#6e4526'],
  },
};

// Las presas de los cazadores salen de la cadena alimentaria (foodweb.js): una sola tabla para todo el juego.
// A una persona la atacan solo con mucha hambre (hungryPrey).
for (const [id, sp] of Object.entries(SPECIES)) {
  if (!FOODWEB[id] || !sp.prey) continue;
  const ids = Object.keys(SPECIES);
  sp.prey = preyIn(id, ids).filter(b => b !== 'human' && !sp.preyYoung?.includes(b));   // (preyYoung: de esos, solo las crías)
  if (eats(id, 'human')) sp.hungryPrey = ['human'];
}
