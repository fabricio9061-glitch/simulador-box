// Lo que dan los árboles y las plantas de la isla: frutales, olivos, girasoles, algodón y plantas medicinales.
// Acá está todo lo de cada uno en un solo lugar (nombre, cuándo madura, dónde crece, para qué sirve lo que da); la cuenta de lo
// que cuelga de cada planta está en world/harvest.js y los dibujos en render/plants.js y render/herbs.js. No importa nada del juego.
// Las épocas salen de cómo es cada especie de verdad: la cereza madura a fines de primavera, la manzana y la nuez en otoño, la
// aceituna de otoño a invierno, la naranja en invierno; la banana y el coco dan todo el año.
import { B } from '../world/biomes.js';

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
  date: { name: 'dátiles', one: 'dátil', food: 0.16, spoil: 0.005, value: 1.3, color: '#c07a34' },
  oil: { name: 'aceite', one: 'aceite', food: 0.3, spoil: 0, value: 2.4, color: '#d8c23c' },
  olive: { name: 'aceitunas', one: 'aceituna', spoil: 0.04, value: 0.7, color: '#8a9a44' },
  sunseed: { name: 'semillas de girasol', one: 'semilla de girasol', spoil: 0, value: 0.6, color: '#e8c890' },
  cotton: { name: 'algodón', one: 'algodón', spoil: 0, value: 1.3, color: '#f4f1ea' },
  chamomile: { name: 'manzanilla', one: 'manzanilla', spoil: 0, value: 1.4, color: '#f8e08a' },
  mint: { name: 'menta', one: 'menta', spoil: 0, value: 1.2, color: '#8fd48a' },
  aloe: { name: 'hojas de aloe', one: 'hoja de aloe', spoil: 0.03, value: 1.4, color: '#8ec8a0' },
};
const pick = (k, f = x => x) => Object.fromEntries(Object.entries(GOODS).filter(([, g]) => g[k]).map(([id, g]) => [id, f(g[k])]));
export const GOOD_FOODS = pick('food'), GOOD_SPOIL = pick('spoil'), GOOD_VALUE = pick('value'), GOOD_NAMES = pick('name'), GOOD_ONE = pick('one'), GOOD_COLOR = pick('color');
export const GOOD_FOOD_LIST = Object.keys(GOOD_FOODS);

// Cada planta. max: cuánto llega a tener encima · grow: cuánto madura por día en primavera, verano, otoño e invierno ·
// fall: qué parte de lo maduro se cae por día · wild: dónde nace sola (los árboles, en trees.js) · land: dónde se la puede plantar · tree: el número con que se planta (world/trees.js).
export const PLANTS = [null,
  { id: 'apple', tree: 5, name: 'Manzano', art: 'el', item: 'apple', max: 8, grow: [0, 0.6, 2, 0], fall: [0.6, 0, 0.04, 0.35], start: 0, land: [B.meadow, B.forest, B.hills, B.cherry], verb: 'Juntando manzanas',
    when: 'Las manzanas maduran desde fines del verano y sobre todo en otoño', about: 'Florece blanco en primavera y pierde las hojas en invierno.', use: 'Bien guardadas, las manzanas aguantan buena parte del invierno.' },
  { id: 'cherry', tree: 6, name: 'Cerezo', art: 'el', item: 'cherry', max: 10, grow: [1.6, 1.4, 0, 0], fall: [0, 0.08, 0.5, 0.5], start: 1, land: [B.meadow, B.forest, B.cherry], verb: 'Juntando cerezas',
    when: 'Es el primero en dar: las cerezas maduran de la primavera al verano', about: 'En primavera se llena de flores rosadas.', use: 'Las cerezas se comen enseguida, porque duran poco.' },
  { id: 'orange', tree: 7, name: 'Naranjo', art: 'el', item: 'orange', max: 8, grow: [0.6, 0, 0.3, 1.5], fall: [0.04, 0.25, 0.1, 0.02], start: 5, land: [B.meadow, B.savanna, B.beach], verb: 'Juntando naranjas',
    when: 'Las naranjas maduran en invierno, cuando casi no hay otra fruta', about: 'Tiene hojas verdes todo el año.', use: 'Son la fruta fresca del invierno.' },
  { id: 'walnut', tree: 8, name: 'Nogal', art: 'el', item: 'walnut', max: 8, grow: [0, 0.3, 1.8, 0], fall: [0.5, 0, 0.08, 0.3], start: 0, land: [B.forest, B.hills, B.meadow, B.cherry], verb: 'Juntando nueces',
    when: 'Las nueces caen en otoño', about: 'Árbol grande, de copa ancha, que se pone amarillo en otoño.', use: 'Las nueces llenan mucho y no se echan a perder.' },
  { id: 'olive', tree: 9, name: 'Olivo', art: 'el', item: 'olive', max: 10, grow: [0, 0, 2, 1.2], fall: [0.3, 0.3, 0.02, 0.05], start: 2, land: [B.savanna, B.hills, B.meadow], verb: 'Juntando aceitunas',
    when: 'Las aceitunas maduran en otoño y se juntan hasta el invierno', about: 'Tronco retorcido y hojas plateadas todo el año. Aguanta bien la sequía.', use: 'Crudas son muy amargas: los aldeanos las prensan para hacer aceite.' },
  { id: 'banana', tree: 10, name: 'Bananero', art: 'el', item: 'banana', max: 10, grow: [1.2, 1.5, 1.2, 0.4], fall: [0.05, 0.05, 0.05, 0.05], start: 6, land: [B.beach, B.meadow, B.savanna, B.jungle], verb: 'Cortando un cacho de bananas', stalk: true,
    when: 'Da bananas todo el año, más despacio en invierno', about: 'No es un árbol de madera: es una hierba gigante.', use: 'Cada tallo da un solo cacho. Al cosecharlo se corta, y del pie sale un hijuelo que lo reemplaza.' },
  { id: 'palm', tree: 11, name: 'Cocotero', art: 'el', item: 'coconut', max: 4, grow: [0.4, 0.5, 0.4, 0.3], fall: [0.05, 0.05, 0.05, 0.05], start: 3, land: [B.beach], verb: 'Bajando cocos',
    when: 'Da cocos todo el año', about: 'Palmera que crece en la arena, cerca del mar.', use: 'El coco llena mucho y dura semanas.' },
  { id: 'saguaro', tree: 12, name: 'Cactus gigante', art: 'el', item: 'pitaya', max: 6, grow: [0, 1.6, 0.2, 0], fall: [1, 0.12, 0.4, 1], start: 0, land: [B.desert], verb: 'Bajando pitayas',
    when: 'Las pitayas maduran en verano, después de las flores blancas de la primavera', about: 'Guarda agua en el tronco: con la lluvia se hincha y en la seca se arruga. Tarda décadas en echar brazos, y muchos crecen a la sombra de un mezquite.', use: 'Las pitayas son la fruta más fresca del desierto.' },
  { id: 'date', tree: 13, name: 'Palmera de dátiles', art: 'la', item: 'date', max: 8, grow: [0, 0.4, 1.8, 0], fall: [0.4, 0, 0.05, 0.25], start: 0, land: [B.desert, B.savanna, B.meadow], verb: 'Bajando dátiles',
    when: 'Los dátiles maduran del fin del verano al otoño', about: 'La palmera de los oasis: la cabeza al sol y las raíces donde hay agua.', use: 'Los dátiles llenan mucho y duran casi todo el año.' },
  { id: 'sunflower', name: 'Girasol', art: 'el', item: 'sunseed', max: 3, grow: [0, 0.7, 0.3, 0], fall: [1, 0, 0.12, 1], start: 0, verb: 'Juntando semillas de girasol',
    when: 'Las semillas maduran del verano al principio del otoño', about: 'Flor alta que mira al sol. Cuando madura agacha la cabeza, cargada de semillas.', use: 'Con las semillas los aldeanos hacen aceite en la prensa.' },
  { id: 'cotton', herb: 1, name: 'Algodón', art: 'el', item: 'cotton', max: 3, grow: [0, 0.5, 0.9, 0], fall: [0.5, 0, 0.02, 0.25], start: 0, wild: [B.savanna], land: [B.savanna, B.meadow], verb: 'Juntando algodón',
    when: 'Los capullos se abren desde fines del verano hasta el otoño', about: 'Mata de sabana. Cuando el capullo madura se abre y asoma la fibra blanca con las semillas adentro.', use: 'Con el algodón los aldeanos tejen abrigos y hacen vendas.' },
  { id: 'chamomile', herb: 2, name: 'Manzanilla', art: 'la', item: 'chamomile', max: 3, grow: [0.6, 0.7, 0.2, 0], fall: [0, 0.02, 0.15, 0.4], start: 1, wild: [B.meadow], land: [B.meadow, B.savanna, B.cherry], verb: 'Juntando manzanilla', cure: true,
    when: 'Florece en primavera y verano', about: 'Florcitas blancas con el centro amarillo, en la pradera.', use: 'El sanador hace té con las flores secas para los que tienen gripe.' },
  { id: 'mint', herb: 3, name: 'Menta', art: 'la', item: 'mint', max: 3, grow: [0.6, 0.6, 0.4, 0], fall: [0, 0, 0.1, 0.4], start: 1, wild: [B.forest, B.hills, B.cherry], land: [B.forest, B.meadow, B.hills, B.cherry], verb: 'Juntando menta', cure: true,
    when: 'Tiene hojas de primavera a otoño y rebrota de la raíz', about: 'Crece a la sombra del bosque y en las lomas.', use: 'El sanador la usa en vapores y té para aliviar la gripe.' },
  { id: 'aloe', herb: 4, name: 'Aloe', art: 'el', item: 'aloe', max: 3, grow: [0.4, 0.4, 0.3, 0.1], fall: [0, 0, 0, 0], start: 2, wild: [B.savanna, B.beach, B.desert], land: [B.savanna, B.beach, B.meadow, B.desert], verb: 'Cortando hojas de aloe', cure: true,
    when: 'Tiene hojas todo el año', about: 'Planta de hojas gruesas llenas de gel, de lugares secos.', use: 'El sanador pone el gel sobre las heridas y las mordidas infectadas.' },
  { id: 'nopal', herb: 5, name: 'Nopal', art: 'el', item: 'tuna', max: 6, grow: [0, 1.1, 0.7, 0], fall: [0.6, 0.08, 0.15, 0.4], start: 0, wild: [], land: [B.desert, B.savanna], verb: 'Juntando tunas', drops: true,
    when: 'Las tunas maduran del verano al otoño', about: 'Cactus de pencas chatas, que son tallos: guardan agua y hacen el trabajo de las hojas, que se volvieron espinas.', use: 'Las tunas se comen peladas. Las que caen las aprovechan los animales, que así también toman agua.' },
  { id: 'barrel', herb: 6, name: 'Biznaga', art: 'la', item: 'biznaga', max: 3, grow: [0.1, 0.3, 0.4, 0.1], fall: [0.03, 0.03, 0.05, 0.05], start: 1, wild: [], land: [B.desert], verb: 'Juntando frutos de biznaga', drops: true,
    when: 'Sus frutos amarillos aguantan meses en la planta', about: 'Cactus redondo como un barril, con costillas y espinas ganchudas. Florece en una corona, arriba.', use: 'Los frutos son chicos y ácidos, pero están cuando no hay otra cosa.' },
];
export const PLANT_OF = Object.fromEntries(PLANTS.map((p, k) => [p?.id, k]).slice(1));          // nombre corto -> número
export const HERB_K = [0, ...PLANTS.filter(p => p?.herb).map(p => PLANT_OF[p.id])];               // grid.herb -> número en PLANTS
export const FROM_ITEM = Object.fromEntries(PLANTS.map((p, k) => [p?.item, k]).slice(1));        // de qué planta sale cada cosa
export const FRUIT_SHAPES = new Set(PLANTS.filter(p => p?.tree).map(p => p.id));
export const isFruit = kind => !!kind && FRUIT_SHAPES.has(kind[0]);
// Qué se siembra en los campos además de trigo (grid.crop). seed: lo que se gasta al sembrar · out: lo que da cada casilla.
export const CROPS = [
  { id: 'wheat', name: 'trigo', seed: 'seeds', out: { wheat: 5, seeds: 2 } },
  { id: 'sunflower', name: 'girasoles', seed: 'sunseed', out: { sunseed: 5 } },
  { id: 'cotton', name: 'algodón', seed: 'cotton', out: { cotton: 4 } },          // el capullo ya trae las semillas entre la fibra
];
// Qué remedio sirve para cada enfermedad, del mejor al que ayuda menos.
export const REMEDIES = { gripe: ['chamomile', 'mint'], infeccion: ['aloe', 'cotton'] };
export const REMEDY_TEXT = { chamomile: 'té de manzanilla', mint: 'té de menta', aloe: 'gel de aloe', cotton: 'vendas de algodón' };
