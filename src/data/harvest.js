// Lo que dan los árboles y las plantas de la isla: frutales, olivos, girasoles, algodón y plantas medicinales.
// Acá está todo lo de cada uno en un solo lugar (nombre, cuándo madura, dónde crece, para qué sirve lo que da); la cuenta de lo
// que cuelga de cada planta está en world/harvest.js y los dibujos en render/plants.js y render/herbs.js. No importa nada del juego.
// En la isla no hay estaciones: cada planta da todo el año, a su ritmo (la cereza rápido y poco tiempo, la nuez despacio).
import { B } from '../world/biomes.js';
import { MEAT_GOODS } from './meats.js';

// Cosas nuevas que se guardan. food: cuánto quita el hambre · spoil: parte que se pierde por día · value: para comerciar.
// La aceituna cruda es amarga: no se come, se prensa. El aceite llena mucho y no se echa a perder.
export const GOODS = {
  cherry: { name: 'cerezas', one: 'cereza', food: 0.08, spoil: 0.12, value: 0.7, color: '#e0405a' },
  banana: { name: 'bananas', one: 'banana', food: 0.16, spoil: 0.12, value: 0.8, color: '#f2d24c' },
  apple: { name: 'manzanas', one: 'manzana', food: 0.14, spoil: 0.03, value: 0.8, color: '#e2553c' },
  orange: { name: 'naranjas', one: 'naranja', food: 0.14, spoil: 0.04, value: 0.8, color: '#f2952e' },
  coconut: { name: 'cocos', one: 'coco', food: 0.24, spoil: 0.01, value: 1.2, color: '#b98a5a' },
  walnut: { name: 'nueces', one: 'nuez', food: 0.18, spoil: 0, value: 1.1, color: '#c89a62' },
  pitaya: { name: 'pitayas', one: 'pitaya', food: 0.12, spoil: 0.12, value: 0.9, color: '#d8324e' },
  tuna: { name: 'tunas', one: 'tuna', food: 0.1, spoil: 0.07, value: 0.7, color: '#d8447a' },
  biznaga: { name: 'frutos de biznaga', one: 'fruto de biznaga', food: 0.06, spoil: 0.03, value: 0.6, color: '#eccb4a' },
  glow: { name: 'hongos de luz', one: 'hongo de luz', food: 0.2, spoil: 0.004, value: 1.5, color: '#66e0c0' },   // de la cúpula de los aliens (world/alien-folk.js)
  shroom: { name: 'setas', one: 'seta', food: 0.17, spoil: 0.02, value: 1, color: '#d8b48a' },   // del sótano de los enanos (world/dwarf-folk.js)
  date: { name: 'dátiles', one: 'dátil', food: 0.16, spoil: 0.005, value: 1.3, color: '#c07a34' },
  baobab: { name: 'frutos de baobab', one: 'fruto de baobab', food: 0.2, spoil: 0, value: 1.3, color: '#a89a5c' },   // la pulpa ya viene seca adentro de la cáscara: no se echa a perder
  dfish: { name: 'pescado seco', one: 'pescado seco', food: 0.18, spoil: 0, value: 1.2, color: '#c88a48' },     // del secadero (world/drying.js): perdió el agua, alimenta igual y aguanta meses
  dmeat: { name: 'carne seca', one: 'tira de carne seca', food: 0.22, spoil: 0, value: 1.3, color: '#8c4a36' },
  ...MEAT_GOODS,                                                         // cada carne, fresca y seca (data/meats.js)
  oil: { name: 'aceite', one: 'aceite', food: 0.3, spoil: 0, value: 2.4, color: '#d8c23c' },
  blubber: { name: 'grasa de foca y ballena', one: 'grasa de foca y ballena', spoil: 0.03, value: 0.8, color: '#f0d9c4' },   // no se come: se derrite en una olla y da aceite (world/whaling.js), o arde en la lámpara de un iglú (world/ice-folk.js)
  olive: { name: 'aceitunas', one: 'aceituna', spoil: 0.04, value: 0.7, color: '#8a9a44' },
  sunseed: { name: 'semillas de girasol', one: 'semilla de girasol', spoil: 0, value: 0.6, color: '#e8c890' },
  cotton: { name: 'algodón', one: 'algodón', spoil: 0, value: 1.3, color: '#f4f1ea' },
  pea: { name: 'arvejas', one: 'vaina de arvejas', food: 0.1, spoil: 0.01, value: 0.7, color: '#8fc44e' },       // secas, las arvejas y las habas aguantan casi todo
  bean: { name: 'habas', one: 'vaina de habas', food: 0.16, spoil: 0.002, value: 0.9, color: '#a8b060' },
  carrot: { name: 'zanahorias', one: 'zanahoria', food: 0.13, spoil: 0.015, value: 0.8, color: '#ee8a34' },
  cabbage: { name: 'repollos', one: 'repollo', food: 0.22, spoil: 0.025, value: 0.9, color: '#a4d08a' },
  squash: { name: 'zapallos', one: 'zapallo', food: 0.28, spoil: 0.02, value: 1.1, color: '#e07a2c' },
  vseeds: { name: 'semillas de huerta', one: 'semilla de huerta', spoil: 0, value: 0.6, color: '#b89a6a' },       // de todas las verduras: no se comen, se guardan para la próxima siembra
  chamomile: { name: 'manzanilla', one: 'manzanilla', spoil: 0, value: 1.4, color: '#f8e08a' },
  mint: { name: 'menta', one: 'menta', spoil: 0, value: 1.2, color: '#8fd48a' },
  aloe: { name: 'hojas de aloe', one: 'hoja de aloe', spoil: 0.03, value: 1.4, color: '#8ec8a0' },
};
const pick = (k, f = x => x) => Object.fromEntries(Object.entries(GOODS).filter(([, g]) => g[k]).map(([id, g]) => [id, f(g[k])]));
export const GOOD_FOODS = pick('food'), GOOD_SPOIL = pick('spoil'), GOOD_VALUE = pick('value'), GOOD_NAMES = pick('name'), GOOD_ONE = pick('one'), GOOD_COLOR = pick('color');
export const GOOD_FOOD_LIST = Object.keys(GOOD_FOODS);

// Cada planta. max: cuánto llega a tener encima · grow: cuánto madura por día ·
// fall: qué parte de lo maduro se cae por día · wild: dónde nace sola (los árboles, en trees.js) · land: dónde se la puede plantar · tree: el número con que se planta (world/trees.js).
export const PLANTS = [null,
  { id: 'apple', tree: 5, name: 'Manzano', art: 'el', item: 'apple', max: 8, grow: 0.65, fall: 0.08, start: 0, land: [B.meadow, B.forest, B.hills, B.cherry], verb: 'Juntando manzanas',
    when: 'Da manzanas todo el año, de a pocas', about: 'Florece blanco antes de dar.', use: 'Bien guardadas, las manzanas aguantan muchos días.' },
  { id: 'cherry', tree: 6, name: 'Cerezo', art: 'el', item: 'cherry', max: 10, grow: 0.8, fall: 0.1, start: 1, land: [B.meadow, B.forest, B.cherry], verb: 'Juntando cerezas',
    when: 'Las cerezas maduran rápido y se caen rápido', about: 'En el cerezal está siempre lleno de flores rosadas.', use: 'Las cerezas se comen enseguida, porque duran poco.' },
  { id: 'orange', tree: 7, name: 'Naranjo', art: 'el', item: 'orange', max: 8, grow: 0.6, fall: 0.08, start: 5, land: [B.meadow, B.savanna, B.beach], verb: 'Juntando naranjas',
    when: 'Da naranjas todo el año', about: 'Hojas verdes y brillantes, y flores blancas con mucho perfume.', use: 'Las naranjas duran unos cuantos días sin echarse a perder.' },
  { id: 'walnut', tree: 8, name: 'Nogal', art: 'el', item: 'walnut', max: 8, grow: 0.55, fall: 0.08, start: 0, land: [B.forest, B.hills, B.meadow, B.cherry], verb: 'Juntando nueces',
    when: 'Las nueces tardan en madurar y después se caen solas', about: 'Árbol grande, de copa ancha.', use: 'Las nueces llenan mucho y no se echan a perder.' },
  { id: 'olive', tree: 9, name: 'Olivo', art: 'el', item: 'olive', max: 10, grow: 0.8, fall: 0.06, start: 2, land: [B.savanna, B.hills, B.meadow], verb: 'Juntando aceitunas',
    when: 'Las aceitunas maduran de a poco y aguantan en la rama', about: 'Tronco retorcido y hojas plateadas todo el año. Aguanta bien la sequía.', use: 'Crudas son muy amargas: los aldeanos las prensan para hacer aceite.' },
  { id: 'banana', tree: 10, name: 'Bananero', art: 'el', item: 'banana', max: 10, grow: 1.1, fall: 0.05, start: 6, land: [B.beach, B.meadow, B.savanna, B.jungle], verb: 'Cortando un cacho de bananas', stalk: true,
    when: 'Da bananas todo el año', about: 'No es un árbol de madera: es una hierba gigante.', use: 'Cada tallo da un solo cacho. Al cosecharlo se corta, y del pie sale un hijuelo que lo reemplaza.' },
  { id: 'palm', tree: 11, name: 'Cocotero', art: 'el', item: 'coconut', max: 4, grow: 0.4, fall: 0.05, start: 3, land: [B.beach], verb: 'Bajando cocos',
    when: 'Da cocos todo el año', about: 'Palmera que crece en la arena, cerca del mar.', use: 'El coco llena mucho y dura semanas.' },
  { id: 'saguaro', tree: 12, name: 'Cactus gigante', art: 'el', item: 'pitaya', max: 6, grow: 0.45, fall: 0.1, start: 0, land: [B.desert], verb: 'Bajando pitayas',
    when: 'Las pitayas maduran después de las flores blancas', about: 'Guarda agua en el tronco: con la lluvia se hincha y en la seca se arruga. Tarda décadas en echar brazos, y muchos crecen a la sombra de un mezquite.', use: 'Las pitayas son la fruta más fresca del desierto.' },
  { id: 'date', tree: 13, name: 'Palmera de dátiles', art: 'la', item: 'date', max: 8, grow: 0.55, fall: 0.08, start: 0, land: [B.desert, B.savanna, B.meadow], verb: 'Bajando dátiles',
    when: 'Los dátiles maduran despacio, en racimos', about: 'La palmera de los oasis: la cabeza al sol y las raíces donde hay agua.', use: 'Los dátiles llenan mucho y duran casi todo el año.' },
  { id: 'sunflower', name: 'Girasol', art: 'el', item: 'sunseed', max: 3, grow: 0.3, fall: 0.1, start: 0, verb: 'Juntando semillas de girasol',
    when: 'Las semillas maduran cuando se seca la flor', about: 'Flor alta que mira al sol. Cuando madura agacha la cabeza, cargada de semillas.', use: 'Con las semillas los aldeanos hacen aceite en la prensa.' },
  { id: 'cotton', herb: 1, name: 'Algodón', art: 'el', item: 'cotton', max: 3, grow: 0.35, fall: 0.04, start: 0, wild: [B.savanna], land: [B.savanna, B.meadow], verb: 'Juntando algodón',
    when: 'Los capullos se van abriendo de a uno', about: 'Mata de sabana. Cuando el capullo madura se abre y asoma la fibra blanca con las semillas adentro.', use: 'Con el algodón los aldeanos tejen abrigos y hacen vendas.' },
  { id: 'chamomile', herb: 2, name: 'Manzanilla', art: 'la', item: 'chamomile', max: 3, grow: 0.4, fall: 0.04, start: 1, wild: [B.meadow], land: [B.meadow, B.savanna, B.cherry], verb: 'Juntando manzanilla', cure: true,
    when: 'Florece todo el año', about: 'Florcitas blancas con el centro amarillo, en la pradera.', use: 'El sanador hace té con las flores secas para los que tienen gripe.' },
  { id: 'mint', herb: 3, name: 'Menta', art: 'la', item: 'mint', max: 3, grow: 0.4, fall: 0.04, start: 1, wild: [B.forest, B.hills, B.cherry], land: [B.forest, B.meadow, B.hills, B.cherry], verb: 'Juntando menta', cure: true,
    when: 'Tiene hojas todo el año y rebrota de la raíz', about: 'Crece a la sombra del bosque y en las lomas.', use: 'El sanador la usa en vapores y té para aliviar la gripe.' },
  { id: 'aloe', herb: 4, name: 'Aloe', art: 'el', item: 'aloe', max: 3, grow: 0.3, fall: 0, start: 2, wild: [B.savanna, B.beach, B.desert], land: [B.savanna, B.beach, B.meadow, B.desert], verb: 'Cortando hojas de aloe', cure: true,
    when: 'Tiene hojas todo el año', about: 'Planta de hojas gruesas llenas de gel, de lugares secos.', use: 'El sanador pone el gel sobre las heridas y las mordidas infectadas.' },
  { id: 'nopal', herb: 5, name: 'Nopal', art: 'el', item: 'tuna', max: 6, grow: 0.45, fall: 0.1, start: 0, wild: [], land: [B.desert, B.savanna], verb: 'Juntando tunas', drops: true,
    when: 'Las tunas maduran de a poco', about: 'Cactus de pencas chatas, que son tallos: guardan agua y hacen el trabajo de las hojas, que se volvieron espinas.', use: 'Las tunas se comen peladas. Las que caen las aprovechan los animales, que así también toman agua.' },
  { id: 'barrel', herb: 6, name: 'Biznaga', art: 'la', item: 'biznaga', max: 3, grow: 0.22, fall: 0.04, start: 1, wild: [], land: [B.desert], verb: 'Juntando frutos de biznaga', drops: true,
    when: 'Sus frutos amarillos aguantan meses en la planta', about: 'Cactus redondo como un barril, con costillas y espinas ganchudas. Florece en una corona, arriba.', use: 'Los frutos son chicos y ácidos, pero están cuando no hay otra cosa.' },
  { id: 'shroom', herb: 7, name: 'Hongos', art: 'los', item: 'shroom', max: 5, grow: 0.5, fall: 0.15, start: 1, wild: [], land: [B.forest, B.cherry, B.jungle], verb: 'Juntando setas', drops: true, wet: true,
    when: 'Con la lluvia brotan casi de golpe, y cuando está seco asoman pocos', about: 'Lo que se ve es solo el fruto. El hongo vive bajo la tierra, comiéndose la madera y las hojas caídas del bosque, y así las vuelve suelo.', use: '' },
  { id: 'baobab', tree: 17, name: 'Baobab', art: 'el', item: 'baobab', max: 10, grow: 0.35, fall: 0.06, start: 4, verb: 'Bajando frutos de baobab',
    when: 'Sus frutos cuelgan de un cabo largo hasta que el viento los tira', about: 'Vive cientos de años y guarda agua en el tronco. Abre sus flores blancas de noche.', use: 'Adentro de la cáscara dura hay una pulpa seca y ácida, que llena y no se echa a perder. Los elefantes lo sacuden para que caigan los frutos.' },
];
export const PLANT_OF = Object.fromEntries(PLANTS.map((p, k) => [p?.id, k]).slice(1));          // nombre corto -> número
export const HERB_K = [0, ...PLANTS.filter(p => p?.herb).map(p => PLANT_OF[p.id])];               // grid.herb -> número en PLANTS
export const FROM_ITEM = Object.fromEntries(PLANTS.map((p, k) => [p?.item, k]).slice(1));        // de qué planta sale cada cosa
export const FRUIT_SHAPES = new Set(PLANTS.filter(p => p?.tree).map(p => p.id));
export const isFruit = kind => !!kind && FRUIT_SHAPES.has(kind[0]);
// Qué se siembra en los campos (grid.crop). seed: lo que se gasta al sembrar · out: lo que da cada casilla · days: de semilla a cosecha (si no dice, GROW_DAYS, world/farm.js) ·
// veg: verdura de la huerta · soil: días que deja la tierra mejor (las legumbres le devuelven nitrógeno) · bloom: de cuánto a cuánto de su crecimiento está en flor (las flores dan néctar) · bees: lo que da de más si la visitaron las abejas · top: cuánto levanta la planta madura, para el borde del campo elegido.
export const CROPS = [
  { id: 'wheat', name: 'trigo', seed: 'seeds', out: { wheat: 6, seeds: 2 } },
  { id: 'sunflower', name: 'girasoles', seed: 'sunseed', out: { sunseed: 5 }, bloom: [0.78, 1], bees: 1 },
  { id: 'cotton', name: 'algodón', seed: 'cotton', out: { cotton: 4 }, bloom: [0.55, 0.8], top: 3 },          // el capullo ya trae las semillas entre la fibra
  { id: 'pea', name: 'arvejas', seed: 'vseeds', out: { pea: 6, vseeds: 2 }, days: 4, veg: true, bloom: [0.66, 0.95], soil: 8, top: 5, about: 'Son de lo primero que se puede cosechar. Las secas se guardan mucho tiempo, y la tierra queda mejor para lo que se siembre después.' },
  { id: 'bean', name: 'habas', seed: 'vseeds', out: { bean: 6, vseeds: 2 }, days: 7, veg: true, bloom: [0.66, 1], bees: 1, soil: 8, top: 5, about: 'Llenan mucho y secas casi no se echan a perder. También dejan mejor la tierra.' },
  { id: 'carrot', name: 'zanahorias', seed: 'vseeds', out: { carrot: 5, vseeds: 2 }, days: 4.5, veg: true, top: 3, about: 'Crecen rápido y, guardadas en un lugar fresco, aguantan mucho.' },
  { id: 'cabbage', name: 'repollos', seed: 'vseeds', out: { cabbage: 4, vseeds: 2 }, days: 6, veg: true, top: 3, about: 'Cada repollo llena bastante, pero dura menos que las legumbres.' },
  { id: 'squash', name: 'zapallos', seed: 'vseeds', out: { squash: 3, vseeds: 2 }, days: 7, veg: true, bloom: [0.66, 1], bees: 2, top: 3, about: 'La planta se arrastra por el suelo, con hojas grandes y flores amarillas. Es de lo que más llena.' },
];
// Qué remedio sirve para cada enfermedad, del mejor al que ayuda menos.
export const REMEDIES = { gripe: ['chamomile', 'mint'], infeccion: ['aloe', 'cotton'] };
export const REMEDY_TEXT = { chamomile: 'té de manzanilla', mint: 'té de menta', aloe: 'gel de aloe', cotton: 'vendas de algodón' };

// Lo que lleva construir un barco ballenero (world/whaling.js): mucha madera, hierro para los arpones y lana para las velas.
export const WHALER_COST = { wood: 30, iron: 6, wool: 3 };
