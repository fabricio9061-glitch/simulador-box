// Lo que se saca y se pone desde Terreno (world/nature-tools.js). put: el número con que se planta el árbol (PLANTED, en world/trees.js) o el de
// la piedra (ORE, en world/ores.js). look: el dibujo del ícono [forma, hojas, variante]. Un árbol o un mineral nuevo se suma solo acá.
const TREES = [
  ['oak', 'Roble', 1, 'De copa redonda y buena sombra', '#45863d', ['oak', 'green0', 0]],
  ['redoak', 'Roble rojizo', 4, 'Un roble de hojas rojizas, como los de los cerros', '#a43a36', ['oak', 'maple0', 1]],
  ['birch', 'Abedul', 2, 'De tronco blanco y hojas finas', '#95c75a', ['birch', 'birch0', 0]],
  ['pine', 'Pino', 3, 'Siempre verde: aguanta el frío y la nieve', '#265a42', ['pine', 'pine', 0]],
  ['apple', 'Manzano', 5, 'Da manzanas, que duran muchos días', '#e2553c', ['apple', 'apple0', 0]],
  ['cherrytree', 'Cerezo', 6, 'Da cerezas, que maduran rápido y duran poco', '#eaacc2', ['cherry', 'blossom', 0]],
  ['orange', 'Naranjo', 7, 'Da naranjas todo el año', '#f2952e', ['orange', 'citrus', 0]],
  ['walnut', 'Nogal', 8, 'Da nueces, que no se echan a perder', '#9bab48', ['walnut', 'gold0', 0]],
  ['olive', 'Olivo', 9, 'Da aceitunas, que los aldeanos prensan para hacer aceite', '#8a9e7a', ['olive', 'olive', 0]],
  ['banana', 'Bananero', 10, 'Da un cacho de bananas por tallo', '#f2d24c', ['banana', 'banana', 0]],
  ['coco', 'Cocotero', 11, 'La palmera de la playa: da cocos', '#62a848', ['palm', 'palm', 0]],
  ['date', 'Palmera de dátiles', 13, 'La palmera de los oasis: da dátiles', '#c07a34', ['date', 'date', 0]],
  ['acacia', 'Acacia', 16, 'De copa ancha y chata, como las de la sabana', '#879843', ['acacia', 'acacia', 0]],
  ['baobab', 'Baobab', 17, 'De tronco enorme, que guarda agua', '#92b24e', ['baobab', 'baobab', 0]],
  ['mesquite', 'Mezquite', 18, 'Árbol bajo del desierto, de sombra liviana', '#9cb25a', ['mesquite', 'mesquite0', 0]],
  ['saguaro', 'Cactus gigante', 12, 'Da pitayas. Talado, tarda años en volver', '#4e8a4a', ['saguaro', 'saguaro', 0]],
  ['ceiba', 'Ceiba', 15, 'El gigante de la selva', '#55913e', ['ceiba', 'ceiba', 0]],
  ['mahogany', 'Caoba', 14, 'La que forma el techo de la selva', '#266a3e', ['mahogany', 'mahogany', 0]],
  ['fern', 'Helecho gigante', 19, 'Un helecho con tronco, alto como un árbol', '#6bb448', ['fern', 'fern', 0]],
];
const STONES = [
  ['rock', 'Piedra', 1, 'Una roca suelta: los aldeanos la pican para casas, caminos y herramientas', '#9d9896', 'Piedras sueltas', 'Saca las piedras sueltas que toques. La montaña no: esa se baja con Hundir'],
  ['iron', 'Hierro', 2, 'Una veta de hierro: con él la herrería hace hachas, picos y espadas', '#b07c62', 'Vetas de hierro', 'Saca solo las vetas de hierro'],
  ['gold', 'Oro', 3, 'Una veta de oro: los pueblos lo guardan y lo usan para comerciar', '#e2b94c', 'Vetas de oro', 'Saca solo las vetas de oro'],
  ['coal', 'Carbón', 5, 'Una veta de carbón. Va en la montaña o cerca: los aldeanos lo sacan por una mina que abren al pie', '#5a5a68', 'Vetas de carbón', 'Saca solo las vetas de carbón'],
  ['obsidian', 'Obsidiana', 4, 'Vidrio negro de volcán, con mucho filo para herramientas', '#8f80c0', 'Obsidiana', 'Saca solo la obsidiana'],
];
const cut = (id, what, label, tip, color) => ({ id: 'cut_' + id, label: 'Quitar ' + label, name: label, tip, color, nature: 'cut', what });
export const NATURE = [
  cut('tree', 'tree', 'árboles', 'Saca los árboles que toques, de cualquier clase, y también los tocones y los cactus gigantes. Se van con raíz: ahí no vuelven a crecer solos', '#45863d'),
  ...STONES.map(([id, , k, , color, many, tip]) => cut(id, k, many[0].toLowerCase() + many.slice(1), tip, color)),
  ...TREES.map(([id, label, put, tip, color, look]) => ({ id: 'put_' + id, label, tip: `${tip}. Aparece ya grande donde toques; arrastrando se plantan varios`, color, nature: 'tree', put, look })),
  ...STONES.map(([id, label, put, tip, color]) => ({ id: 'put_' + id, label, tip, color, nature: 'ore', put })),
];
