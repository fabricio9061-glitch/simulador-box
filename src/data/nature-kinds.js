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
// Lo que no es árbol ni piedra (world/nature-small.js). Hormiguero, Termitero, Panal y Flores variadas se ponen con su propia herramienta (TOOLS, en ui/tools.js).
const SMALL = [
  ['flower', 'flores', 'Saca las flores que toques. Si quedan otras cerca, con los días pueden volver a nacer de sus semillas', '#e070b8'],
  ['herb', 'plantas chicas', 'Saca nopales, biznagas, aloe, algodón, manzanilla y menta. Se van con raíz', '#5f9a5a'],
  ['shroom', 'hongos', 'Saca los hongos que toques, con lo que tienen bajo la tierra', '#b87848'],
  ['bush', 'matas de bayas', 'Saca las matas de bayas que toques, con raíz', '#c04a5a'],
  ['lily', 'nenúfares', 'Saca la mata entera de nenúfares, con todas sus hojas. La rana que esté encima cae al agua', '#4a8a58'],
  ['weed', 'algas', 'Saca las algas del fondo, en los lagos y en el mar. Es comida de peces, patos y tortugas: si sacás muchas, les va a faltar', '#4e9670'],
  ['coral', 'corales', 'Saca la colonia de coral que toques, o su esqueleto si ya murió. Los peces que se escondían ahí buscan otro lugar', '#e0705a'],
  ['ant', 'hormigueros', 'Saca el hormiguero, no las hormigas: salen con su reina y buscan otro lugar para cavar', '#b08a5a'],
  ['mound', 'termiteros', 'Saca la torre. La reina y el rey salen y pueden cavar otra; las demás termitas no viven sin termitero', '#a8583a'],
  ['hive', 'panales', 'Saca el panal, no las abejas: salen con su reina y buscan otro árbol. Los del colmenar no: esos son del pueblo', '#d9a03a'],
  ['web', 'telarañas', 'Saca la tela, no la araña: baja por un hilo y decide dónde tejer otra. Si hay una bolsa de huevos, queda colgada', '#c8d4dc'],
  ['nest', 'nidos de aves', 'Saca el nido de águila, búho, garza, buitre o golondrina. Si hay huevos o pichones, los padres los pasan a otro lugar cercano', '#9c7a50'],
  ['burrow', 'madrigueras', 'Saca la madriguera de cualquier animal. Los que están adentro salen sin lastimarse, y cada uno decide adónde va', '#8a6a46'],
  ['den', 'oseras', 'Saca la osera. Si hay un oso adentro, sale sin lastimarse y decide adónde va. Las cuevas de piedra no se sacan', '#6a5a4a'],
];
const PLANT = [
  ['nopal', 'Nopal', 'El cactus de paletas: da tunas. Va en el desierto y la sabana', '#4e8a4a'],
  ['barrel', 'Biznaga', 'Un cactus redondo con frutos amarillos. Va en el desierto', '#54825a'],
  ['aloe', 'Aloe', 'Sus hojas curan heridas y quemaduras. Va en la sabana, el desierto, la playa y la pradera', '#5fa07a'],
  ['cotton', 'Algodón', 'Con él los aldeanos hacen ropa. Va en la sabana y la pradera', '#e8e4d8'],
  ['chamomile', 'Manzanilla', 'Una flor que cura. Va en la pradera, la sabana y el cerezal', '#f4d870'],
  ['mint', 'Menta', 'Hojas que curan. Va en el bosque, la pradera, las colinas y el cerezal', '#6cc07a'],
  ['shroom', 'Hongos', 'Setas que se comen. Brotan con la lluvia. Van en el bosque, el cerezal y la selva', '#b87848'],
  ['bush', 'Mata de bayas', 'Da bayas para la gente y para muchos animales. Va en el bosque, la pradera, el cerezal y la selva', '#c04a5a'],
  ['lily', 'Nenúfares', 'Flotan en los lagos y lagunas, cerca de la orilla. Las ranas se les paran encima', '#4a8a58'],
];
// Cada flor por separado: el id es el de FLOWERS (world/insects.js), y crece en los biomas que dice ahí. «Flores variadas» (flowers, en ui/tools.js) las mezcla.
const FLOWER = [
  ['poppy', 'Amapola', 'Roja, de pétalos finos. Va en la pradera y la sabana', '#e0483c'],
  ['daisy', 'Margarita', 'Blanca con el centro amarillo. Va en la pradera, las colinas, el bosque y el cerezal', '#f4f1e6'],
  ['dandelion', 'Diente de león', 'Amarillo, y después un pompón de semillas que lleva el viento. Va en la pradera, la sabana y las colinas', '#f5cc34'],
  ['lavender', 'Lavanda', 'Espigas violetas. Va en la sabana y las colinas', '#9a78d8'],
  ['sunflower', 'Girasol', 'Alto y de cabeza grande: necesita lugar alrededor. Va en la pradera y la sabana', '#fbd84c'],
  ['bluebell', 'Campanilla', 'Campanitas azules que cuelgan del tallo. Va en el bosque y el cerezal', '#6a78e0'],
  ['heather', 'Brezo', 'Una mata baja cubierta de florcitas rosadas. Va en las colinas', '#c65aa8'],
  ['marigold', 'Flor del desierto', 'Espera la lluvia para abrirse. Va en el desierto', '#f2a92e'],
  ['heliconia', 'Heliconia', 'Roja y amarilla, de la selva. Va solo en la selva', '#d8323e'],
];
// Lo que va bajo el agua (world/weeds.js y world/corals.js).
const SEA = [
  ['weed', 'Algas', 'Comida para peces, patos y tortugas, y cama de las nutrias marinas. Van en lo bajito de los lagos y del mar', '#4e9670'],
  ['staghorn', 'Coral cuerno de ciervo', 'Crece rápido y entre sus ramas se esconden los peces chicos, pero las tormentas lo quiebran', '#dc9048'],
  ['tablecoral', 'Coral mesa', 'Crece a lo ancho para juntar sol, y abajo se esconden los peces chicos', '#93b85a'],
  ['braincoral', 'Coral cerebro', 'Redondo y con surcos. Crece muy lento, y de noche quema al vecino que se le arrima', '#b8a448'],
  ['starcoral', 'Coral estrella', 'Cada estrellita es una boca. Aguanta bien el calor', '#62a890'],
];
const HOME = [
  ['burrow', 'Madriguera', 'Una madriguera vacía, ya cavada. Se la queda el que la encuentre: conejos, suricatas, zorros, tejones o cerdos hormigueros. Si nadie la usa, con los días se derrumba', '#8a6a46'],
  ['den', 'Osera', 'Una osera vacía, ya cavada. Un oso que ande buscando dónde dormir se la puede quedar. Si nadie la usa, con los días se hunde', '#6a5a4a'],
  ['twig', 'Nido de ramas', 'Un nido vacío arriba de un árbol. Se lo queda el búho, la garza o el águila que lo encuentre y lo quiera. Si nadie lo usa, el viento lo deshace', '#9c7a50'],
  ['mud', 'Nido de barro', 'Un nido vacío de golondrina: va bajo el techo de una casa, en un árbol grande o en un peñasco. Se lo queda la pareja que ande buscando', '#a38464'],
  ['web', 'Telaraña', 'Una tela vacía, entre dos plantas o contra un tronco. Atrapa bichos, y se la queda la araña que la encuentre. Si no, en unos días se deshace', '#c8d4dc'],
];
export const NATURE = [
  cut('tree', 'tree', 'árboles', 'Saca los árboles que toques, de cualquier clase, y también los tocones y los cactus gigantes. Se van con raíz: ahí no vuelven a crecer solos', '#45863d'),
  ...STONES.map(([id, , k, , color, many, tip]) => cut(id, k, many[0].toLowerCase() + many.slice(1), tip, color)),
  ...SMALL.map(([id, label, tip, color]) => cut(id, id, label, tip, color)),
  ...PLANT.map(([id, label, tip, color]) => ({ id: 'put_' + id, label, tip, color, nature: 'plant', put: id })),
  ...FLOWER.map(([id, label, tip, color]) => ({ id: 'put_' + id, label, tip: `${tip}. Da néctar a las abejas y las mariposas`, color, nature: 'flower', put: id })),
  ...SEA.map(([id, label, tip, color]) => ({ id: 'put_' + id, label, tip: id === 'weed' ? tip : `${tip}. Va en el mar, en agua bajita y tibia`, color, nature: 'sea', put: id })),
  ...HOME.map(([id, label, tip, color]) => ({ id: 'put_' + id, label, tip, color, nature: 'home', put: id })),
  ...TREES.map(([id, label, put, tip, color, look]) => ({ id: 'put_' + id, label, tip: `${tip}. Aparece ya grande donde toques; arrastrando se plantan varios`, color, nature: 'tree', put, look })),
  ...STONES.map(([id, label, put, tip, color]) => ({ id: 'put_' + id, label, tip, color, nature: 'ore', put })),
];
