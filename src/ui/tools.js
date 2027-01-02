import { RACES } from '../data/races.js?v=931';
import { NATURE } from '../data/nature-kinds.js?v=931';
import { RACE_ORDER, RACE_WORKS } from '../data/race-works.js?v=931';
import { ICE_WORKS } from '../data/ice-works.js?v=931';
// Herramientas, agrupadas por categoría. brush = pincel de terreno, zone = granja, build = obra, spawn = criatura.
export const TOOLS = [
  { id: 'move',  label: 'Mover',    color: '#9aa6c7', cat: null },
  { id: 'raise', label: 'Levantar', color: '#7d8c4b', cat: 'terrain', brush: 'raise' },
  { id: 'lower', label: 'Hundir',   color: '#2459a0', cat: 'terrain', brush: 'lower' },
  { id: 'wet',   label: 'Bosque',   color: '#3f8a34', cat: 'terrain', brush: 'wet' },
  { id: 'cherry', label: 'Cerezos', color: '#eba6c0', cat: 'terrain', brush: 'cherry' },
  { id: 'jungle', label: 'Selva', color: '#2c7348', cat: 'terrain', brush: 'jungle' },
  { id: 'frost', label: 'Nieve', color: '#dfe9f2', cat: 'terrain', brush: 'frost' },
  { id: 'iceisle', label: 'Isla de hielo', color: '#a8d3ea', cat: 'terrain', brush: 'iceisle' },
  { id: 'savanna', label: 'Sabana', color: '#c9b95a', cat: 'terrain', brush: 'savanna' },
  { id: 'dry',   label: 'Sequía',   color: '#b9c35b', cat: 'terrain', brush: 'dry' },
  { id: 'desert', label: 'Desierto', color: '#dca764', cat: 'terrain', brush: 'desert' },
  { id: 'waste', label: 'Radiactiva', color: '#a8a45a', cat: 'terrain', brush: 'waste' },
  ...NATURE.map(n => ({ ...n, cat: 'terrain' })),                             // quitar y poner árboles, plantas, nidos, piedras y minerales (data/nature-kinds.js)
  { id: 'hand', label: 'Mano', color: '#e6be94', cat: 'god', god: 'hand' },
  { id: 'bolt', label: 'Rayo', color: '#f8d766', cat: 'god', god: 'bolt' },
  { id: 'ship', label: 'Nave nodriza', color: '#5fc4c4', cat: 'god', god: 'ship' },
  { id: 'tornado', label: 'Tornado', color: '#98806a', cat: 'god', god: 'tornado' },
  { id: 'rain', label: 'Lluvia', color: '#66728a', cat: 'god', god: 'rain' },
  { id: 'sun', label: 'Sol', color: '#f2b43c', cat: 'god', god: 'sun' },
  { id: 'water', label: 'Agua', color: '#6cabd0', cat: 'god', god: 'water' },
  { id: 'fire', label: 'Fuego', color: '#ee8e3a', cat: 'god', god: 'fire' },
  { id: 'lava', label: 'Lava', color: '#e2542a', cat: 'god', god: 'lava' },
  { id: 'quake', label: 'Terremoto', color: '#8a6646', cat: 'god', god: 'quake' },
  { id: 'wave', label: 'Gran ola', color: '#3a86b4', cat: 'god', god: 'wave' },
  { id: 'balance', label: 'Balanza', color: '#ecbb42', cat: 'god', god: 'balance' },
  { id: 'bless', label: 'Bendición', color: '#f0c85a', cat: 'god', god: 'bless' },
  { id: 'curse', label: 'Maldición', color: '#6e5490', cat: 'god', god: 'curse' },
  { id: 'whisper', label: 'Susurro', color: '#b8a0f0', cat: 'god', god: 'whisper' },
  { id: 'revive', label: 'Revivir', color: '#ffe48a', cat: 'god', god: 'revive' },
  { id: 'plague', label: 'Peste', color: '#8a9440', cat: 'god', god: 'plague' },
  { id: 'zombie', label: 'Zombie', color: '#6f9a4a', cat: 'god', god: 'zombie' },
  { id: 'mutagen', label: 'Mutágeno', color: '#c04a9a', cat: 'god', god: 'mutagen' },
  { id: 'antidote', label: 'Antídoto', color: '#48b8cc', cat: 'god', god: 'antidote' },
  { id: 'rewind', label: 'Reloj', color: '#c79a4a', cat: 'god', god: 'rewind' },
  { id: 'immune', label: 'Inmunidad', color: '#5fb8a8', cat: 'god', god: 'immune' },
  { id: 'dynamite', label: 'Dinamita', color: '#c0483a', cat: 'god', god: 'dynamite' },
  { id: 'bomb', label: 'Bomba', color: '#4a5266', cat: 'god', god: 'bomb' },
  { id: 'nuke', label: 'Bomba gigante', color: '#b9c43c', cat: 'god', god: 'nuke' },
  { id: 'meteor', label: 'Meteorito', color: '#c8622e', cat: 'god', god: 'meteor' },
  { id: 'shower', label: 'Lluvia de meteoritos', color: '#e88a3a', cat: 'god', god: 'shower' },
  { id: 'volcano', label: 'Volcán', color: '#5a4a44', cat: 'god', god: 'volcano' },
  { id: 'erupt', label: 'Erupción', color: '#ff8c1a', cat: 'god', god: 'erupt' },
  { id: 'farm',  label: 'Granja',   color: '#a0703c', cat: 'build', zone: 'farm' },
  { id: 'fence', label: 'Cerca',    color: '#8a5a2b', cat: 'build', build: 1 },
  { id: 'palisade', label: 'Empalizada', color: '#8a5a2b', cat: 'build', build: 11 },
  { id: 'wall',  label: 'Muro',     color: '#8f939c', cat: 'build', build: 2 },
  { id: 'gate',  label: 'Puerta',   color: '#c58b4a', cat: 'build', build: 3 },
  { id: 'trough', label: 'Bebedero', color: '#5fa6d0', cat: 'build', build: 22 },
  { id: 'manger', label: 'Comedero', color: '#63a644', cat: 'build', build: 23 },
  { id: 'road',  label: 'Camino',   color: '#9a8f80', cat: 'build', build: 10 },
  { id: 'hut',   label: 'Choza',    color: '#d9a441', cat: 'build', build: 4 },
  { id: 'barracks', label: 'Cuartel', color: '#8f939c', cat: 'build', build: 5 },
  { id: 'mill',  label: 'Molino',   color: '#ece6d6', cat: 'build', build: 6 },
  { id: 'smithy', label: 'Herrería', color: '#4a4e57', cat: 'build', build: 7 },
  { id: 'healer', label: 'Sanación', color: '#f4f1ea', cat: 'build', build: 9 },
  { id: 'bridge', label: 'Puente', color: '#9a6e46', cat: 'build', build: 18 },
  { id: 'dock', label: 'Muelle', color: '#7a5230', cat: 'build', build: 8 },
  { id: 'plaza', label: 'Plaza', color: '#b4ab9c', cat: 'build', build: 14 },
  { id: 'apiary', label: 'Colmenar', color: '#e0b452', cat: 'build', build: 13 },
  { id: 'tavern', label: 'Taberna', color: '#b8562e', cat: 'build', build: 15 },
  { id: 'press', label: 'Prensa', color: '#9aa04a', cat: 'build', build: 16 },
  { id: 'lookout', label: 'Torre de vigía', color: '#9a6e46', cat: 'build', build: 17 },
  { id: 'rack', label: 'Secadero', color: '#b98c58', cat: 'build', build: 20 },
  { id: 'market', label: 'Puesto de mercado', color: '#c8893c', cat: 'build', build: 19 },
  { id: 'castle', label: 'Castillo', color: '#b9b2a4', cat: 'build', build: 21 },
  ...ICE_WORKS.map(q => ({ id: q.id, label: q.label, color: q.color, cat: 'build', folk: 'ice', ice: q.id })),   // lo de la gente de la isla de hielo (data/ice-works.js)
  ...RACE_WORKS.map(q => ({ id: q.id, label: q.label, color: q.color, cat: 'build', folk: q.race, work: q })),   // las de cada raza (data/race-works.js)
  { id: 'pile', label: 'Acopio', color: '#a0703c', cat: 'build', zone: 'pile' },
  { id: 'erase', label: 'Derribar', color: '#ff6b6b', cat: 'build', erase: true },
  { id: 'human', label: 'Aldeano',  color: '#c0504d', cat: 'life', role: 'tame', spawn: 'human' },
  { id: 'alien', label: 'Alien', color: '#8fcf9c', cat: 'life', role: 'tame', spawn: 'human', race: 'alien' },
  { id: 'orc', label: 'Orco', color: '#8a9a5e', cat: 'life', role: 'tame', spawn: 'human', race: 'orc' },
  { id: 'elf', label: 'Elfo', color: '#7fae5a', cat: 'life', role: 'tame', spawn: 'human', race: 'elf' },
  { id: 'dwarf', label: 'Enano', color: '#c98a54', cat: 'life', role: 'tame', spawn: 'human', race: 'dwarf' },
  { id: 'cow',   label: 'Vaca',     color: '#f4f1ea', cat: 'life', role: 'tame', spawn: 'cow' },
  { id: 'sheep',  label: 'Oveja',   color: '#eeeae0', cat: 'life', role: 'tame', spawn: 'sheep' },
  { id: 'goat',  label: 'Cabra',    color: '#e8e2d6', cat: 'life', role: 'tame', spawn: 'goat' },
  { id: 'pig',   label: 'Cerdo',    color: '#f0b4a4', cat: 'life', role: 'tame', spawn: 'pig' },
  { id: 'chicken', label: 'Gallina', color: '#c8783a', cat: 'life', role: 'tame', spawn: 'chicken' },
  { id: 'dog', label: 'Perro', color: '#c08a52', cat: 'life', role: 'tame', spawn: 'dog' },
  { id: 'cat', label: 'Gato', color: '#d98f45', cat: 'life', role: 'tame', spawn: 'cat' },
  { id: 'rabbit', label: 'Conejo',  color: '#b59a7a', cat: 'life', role: 'wild', spawn: 'rabbit' },
  { id: 'mouse', label: 'Ratón',    color: '#8a7460', cat: 'life', role: 'wild', spawn: 'mouse' },
  { id: 'deer',  label: 'Ciervo',   color: '#a8703f', cat: 'life', role: 'wild', spawn: 'deer' },
  { id: 'moose', label: 'Alce', color: '#5a4030', cat: 'life', role: 'wild', spawn: 'moose' },
  { id: 'boar',  label: 'Jabalí',   color: '#5a4434', cat: 'life', role: 'wild', spawn: 'boar' },
  { id: 'cerdoli', label: 'Cerdolí', color: '#7a5d4c', cat: 'life', role: 'wild', spawn: 'cerdoli' },
  { id: 'meerkat', label: 'Suricata', color: '#b89a6e', cat: 'life', role: 'wild', spawn: 'meerkat' },
  { id: 'squirrel', label: 'Ardillas', color: '#b4582c', cat: 'life', role: 'wild', bug: 'squirrel' },
  { id: 'hedgehog', label: 'Erizos africanos', color: '#c7ab84', cat: 'life', role: 'wild', bug: 'hedgehog' },
  { id: 'mole', label: 'Topos nariz de estrella', color: '#4a3c3a', cat: 'life', role: 'wild', bug: 'mole' },
  { id: 'monkey', label: 'Monos', color: '#8a5a32', cat: 'life', role: 'wild', bug: 'monkey' },
  { id: 'sloth', label: 'Perezoso', color: '#9a8a6a', cat: 'life', role: 'wild', bug: 'sloth' },
  { id: 'bat', label: 'Murciélagos', color: '#6a5446', cat: 'life', role: 'wild', bug: 'bat' },
  { id: 'aardvark', label: 'Cerdo hormiguero', color: '#b39a84', cat: 'life', role: 'wild', spawn: 'aardvark' },
  { id: 'anteater', label: 'Oso hormiguero', color: '#7e6e5c', cat: 'life', role: 'wild', bug: 'anteater' },
  { id: 'gorilla', label: 'Gorila', color: '#4a4446', cat: 'life', role: 'wild', spawn: 'gorilla' },
  { id: 'unicorn', label: 'Unicornio', color: '#eef0f4', cat: 'life', role: 'myth', spawn: 'unicorn' },
  { id: 'bigfoot', label: 'Pie Grande', color: '#6e4a34', cat: 'life', role: 'myth', spawn: 'bigfoot' },
  { id: 'elephant', label: 'Elefante', color: '#8b8683', cat: 'life', role: 'wild', spawn: 'elephant' },
  { id: 'wolf',  label: 'Lobo',     color: '#8d9299', cat: 'life', role: 'hunt', spawn: 'wolf' },
  { id: 'lion', label: 'León', color: '#cfa05c', cat: 'life', role: 'hunt', spawn: 'lion' },
  { id: 'fox',   label: 'Zorro',    color: '#d9772b', cat: 'life', role: 'hunt', spawn: 'fox' },
  { id: 'bear',  label: 'Oso',      color: '#6b4a2e', cat: 'life', role: 'hunt', spawn: 'bear' },
  { id: 'dragon', label: 'Dragón', color: '#a63a2e', cat: 'life', role: 'myth', bug: 'dragon' },
  { id: 'fairy', label: 'Hadas', color: '#e6a6dc', cat: 'life', role: 'myth', bug: 'fairy' },
  { id: 'polar', label: 'Oso polar', color: '#f0ead8', cat: 'life', role: 'hunt', bug: 'polar' },
  { id: 'jaguar', label: 'Jaguar', color: '#e8a83a', cat: 'life', role: 'hunt', bug: 'jaguar' },
  { id: 'ratel', label: 'Tejón de la miel', color: '#cfc8ba', cat: 'life', role: 'hunt', spawn: 'ratel' },
  { id: 'snake', label: 'Culebra', color: '#6f7a45', cat: 'life', role: 'cold', spawn: 'snake' },
  { id: 'viper', label: 'Víbora cornuda', color: '#c9a468', cat: 'life', role: 'cold', spawn: 'viper' },
  { id: 'cobra', label: 'Cobra', color: '#8a6a34', cat: 'life', role: 'cold', spawn: 'cobra' },
  { id: 'boa', label: 'Boa', color: '#b08a5c', cat: 'life', role: 'cold', spawn: 'boa' },
  { id: 'chameleon', label: 'Camaleones', color: '#4e9a45', cat: 'life', role: 'cold', bug: 'chameleon' },
  { id: 'lizard', label: 'Lagartijas', color: '#8d6f4a', cat: 'life', role: 'cold', bug: 'lizard' },
  { id: 'tortoise', label: 'Tortuga de tierra', color: '#c89a4a', cat: 'life', role: 'cold', bug: 'tortoise' },
  { id: 'turtle', label: 'Tortuga marina', color: '#3a8048', cat: 'life', role: 'cold', bug: 'turtle' },
  { id: 'caiman', label: 'Cocodrilo', color: '#5a6a2a', cat: 'life', role: 'cold', bug: 'caiman' },
  { id: 'frog', label: 'Ranas', color: '#5a9e3c', cat: 'life', role: 'cold', bug: 'frog' },
  { id: 'axolotl', label: 'Ajolotes', color: '#f0a8b4', cat: 'life', role: 'cold', bug: 'axolotl' },
  { id: 'fish', label: 'Peces', color: '#7c8f86', cat: 'life', role: 'water', bug: 'fish' },
  { id: 'piranha', label: 'Pirañas', color: '#c8503a', cat: 'life', role: 'water', bug: 'piranha' },
  { id: 'shark', label: 'Tiburón', color: '#5f636b', cat: 'life', role: 'water', bug: 'shark' },
  { id: 'orca', label: 'Orca', color: '#1c2229', cat: 'life', role: 'water', bug: 'orca' },
  { id: 'whale', label: 'Ballena', color: '#2e3842', cat: 'life', role: 'water', bug: 'whale' },
  { id: 'seal', label: 'Focas', color: '#a8b0b8', cat: 'life', role: 'water', bug: 'seal' },
  { id: 'leopard', label: 'Foca leopardo', color: '#5d6a76', cat: 'life', role: 'water', bug: 'leopard' },
  { id: 'otter', label: 'Nutria', color: '#6b4a34', cat: 'life', role: 'water', spawn: 'otter' },
  { id: 'octopus', label: 'Pulpo', color: '#b4694c', cat: 'life', role: 'water', bug: 'octopus' },
  { id: 'seaotter', label: 'Nutria marina', color: '#5a4032', cat: 'life', role: 'water', bug: 'seaotter' },
  { id: 'urchin', label: 'Erizos de mar', color: '#6a3f86', cat: 'life', role: 'water', bug: 'urchin' },
  { id: 'clam', label: 'Almejas', color: '#cdbb98', cat: 'life', role: 'water', bug: 'clam' },
  { id: 'krill', label: 'Krill', color: '#e88a7a', cat: 'life', role: 'water', bug: 'krill' },
  { id: 'crab', label: 'Cangrejos', color: '#d04a3a', cat: 'life', role: 'water', bug: 'crab' },
  { id: 'duck', label: 'Patos', color: '#2f7a46', cat: 'life', role: 'birds', bug: 'duck' },
  { id: 'penguin', label: 'Pingüinos', color: '#2c3440', cat: 'life', role: 'birds', bug: 'penguin' },
  { id: 'parrot', label: 'Loros', color: '#d8342c', cat: 'life', role: 'birds', bug: 'parrot' },
  { id: 'toucan', label: 'Tucán', color: '#f08a24', cat: 'life', role: 'birds', bug: 'toucan' },
  { id: 'owl', label: 'Búho', color: '#7a5230', cat: 'life', role: 'birds', bug: 'owl' },
  { id: 'eagle', label: 'Águila', color: '#5a3a1e', cat: 'life', role: 'birds', bug: 'eagle' },
  { id: 'vulture', label: 'Buitre', color: '#3a3030', cat: 'life', role: 'birds', bug: 'vulture' },
  { id: 'heron', label: 'Garza', color: '#8e98a4', cat: 'life', role: 'birds', bug: 'heron' },
  { id: 'swallow', label: 'Golondrinas', color: '#2a6fb0', cat: 'life', role: 'birds', bug: 'swallow' },
  { id: 'bee', label: 'Abejas', color: '#e8b030', cat: 'life', role: 'small', bug: 'bee' },
  { id: 'ant', label: 'Hormigas', color: '#40221a', cat: 'life', role: 'small', bug: 'ant' },
  { id: 'termite', label: 'Termitas', color: '#c0702c', cat: 'life', role: 'small', bug: 'termite' },
  { id: 'torito', label: 'Bichos toritos', color: '#3a2a22', cat: 'life', role: 'small', bug: 'torito' },
  { id: 'isoca', label: 'Isocas', color: '#e8dcc0', cat: 'life', role: 'small', bug: 'isoca' },
  { id: 'worm', label: 'Lombrices', color: '#d08a78', cat: 'life', role: 'small', bug: 'worm' },
  { id: 'beetle', label: 'Escarabajos', color: '#2c2a38', cat: 'life', role: 'small', bug: 'beetle' },
  { id: 'butterfly', label: 'Mariposas', color: '#f08a24', cat: 'life', role: 'small', bug: 'butterfly' },
  { id: 'caterpillar', label: 'Orugas', color: '#7ab83a', cat: 'life', role: 'small', bug: 'caterpillar' },
  { id: 'dragonfly', label: 'Libélulas', color: '#3fa8c8', cat: 'life', role: 'small', bug: 'dragonfly' },
  { id: 'nymph', label: 'Crías de libélula', color: '#8a7a4a', cat: 'life', role: 'small', bug: 'nymph' },
  { id: 'fly', label: 'Moscas', color: '#3a3a40', cat: 'life', role: 'small', bug: 'fly' },
  { id: 'mosquito', label: 'Mosquitos', color: '#8a7a68', cat: 'life', role: 'small', bug: 'mosquito' },
  { id: 'wriggler', label: 'Larvas de mosquito', color: '#8d8152', cat: 'life', role: 'small', bug: 'wriggler' },
  { id: 'maggot', label: 'Larvas de mosca', color: '#ecdfb4', cat: 'life', role: 'small', bug: 'maggot' },
  { id: 'hopper', label: 'Saltamontes', color: '#6aa83a', cat: 'life', role: 'small', bug: 'hopper' },
  { id: 'cricket', label: 'Grillos', color: '#5a3a22', cat: 'life', role: 'small', bug: 'cricket' },
  { id: 'spider', label: 'Arañas', color: '#a8642e', cat: 'life', role: 'small', bug: 'spider' },
  { id: 'scorpion', label: 'Escorpiones', color: '#c9a04a', cat: 'life', role: 'small', bug: 'scorpion' },
  { id: 'anthill', label: 'Hormiguero', color: '#b08a5a', cat: 'terrain', bug: 'anthill' },
  { id: 'mound', label: 'Termitero', color: '#a8583a', cat: 'terrain', bug: 'mound' },
  { id: 'hive', label: 'Panal', color: '#d9a03a', cat: 'terrain', bug: 'hive' },
  { id: 'flowers', label: 'Flores variadas', color: '#e070b8', cat: 'terrain', bug: 'flowers' },
];
// Grupos de la pestaña Vida: por qué clase de animal es, no por bioma. En «Todas» van uno al lado del otro con un separador, en el orden de esta
// lista; adentro, en el orden de TOOLS. Las fichas se acomodan de a dos (arriba y abajo): los parecidos van seguidos.
export const ROLES = [
  { id: 'all', label: 'Todas' },
  { id: 'tame', label: 'Gente y ganado' },
  { id: 'wild', label: 'Salvajes' },
  { id: 'hunt', label: 'Cazadores' },
  { id: 'myth', label: 'Mitología' },                           // los de leyenda, juntos (pedido del dueño, 30 dic)
  { id: 'cold', label: 'Reptiles y ranas' },
  { id: 'water', label: 'Agua' },
  { id: 'birds', label: 'Aves' },
  { id: 'small', label: 'Bichos' },
];
// Grupos de las otras pestañas. Una herramienta nueva que no esté acá cae en el último.
const PACKS = {
  terrain: [['Relieve', 'raise lower'], ['Verdes', 'wet cherry jungle savanna'], ['Secos', 'dry desert waste'], ['Hielo', 'frost iceisle'], ...[['Quitar', 'cut'], ['Poner flores', 'flower', 'flowers '], ['Poner plantas y hongos', 'plant'], ['Poner algas y corales', 'sea'], ['Poner nidos, telas y madrigueras', 'home', 'anthill mound hive '], ['Poner árboles', 'tree'], ['Poner piedras y minerales', 'ore']].map(([name, k, first = '']) => [name, first + NATURE.filter(n => n.nature === k).map(n => n.id).join(' ')])],
  build: [['Campos y caminos', 'farm pile road bridge erase'], ['Muros y corrales', 'fence palisade wall gate trough manger'], ['Casas', 'hut castle barracks lookout healer tavern plaza dock'], ['Talleres', 'mill smithy apiary press rack market'], ['Isla de hielo', ICE_WORKS.map(q => q.id).join(' ')], ...RACE_ORDER.map(r => [RACES[r].plural[0].toUpperCase() + RACES[r].plural.slice(1), RACE_WORKS.filter(q => q.race === r).map(q => q.id).join(' ')])],
  civ: [['Pueblos', 'home jobs asks'], ['Qué pasa en cada uno', 'gov econ faith pray news chief'], ['Reinos', 'realms goods'], ['Familias', 'kin'], ['En el mapa', 'borders routes plans']],
  view: [['Cámara', 'fit follow'], ['El mundo', 'sum annals'], ['En el mapa', 'smell heat signs names shaders through'], ['Pantalla', 'min']],
  god: [['Criaturas', 'hand whisper bless curse revive plague zombie mutagen antidote immune rewind balance'], ['Cielo', 'rain sun bolt tornado ship'], ['Elementos', 'water wave fire lava volcano erupt quake'], ['Explosiones', 'dynamite bomb nuke meteor shower']],
};
export const CATS = [
  { id: 'terrain', label: 'Terreno', brush: true },
  { id: 'build', label: 'Construir', brush: true },
  { id: 'life', label: 'Vida' },
  { id: 'civ', label: 'Civilizaciones' },
  { id: 'god', label: 'Divinidad' },
  { id: 'view', label: 'Ver' },
];
// Las 6 del menú radial (clic derecho).
export const RADIAL = ['move', 'raise', 'lower', 'fence', 'cow', 'human'];

import { MAX_SPEED, paceName } from '../core/pace.js?v=931';
import { iconURL } from './icons.js?v=931';
import { townIcon } from './icons-town.js?v=931';
import { landIcon } from './icons-land.js?v=931';
import { iconHD } from './icons-hd.js?v=931';
import { lifeIcon } from './icons-life.js?v=931';
import { makeScenes, sceneOf } from './menu-scenes.js?v=931';

// Íconos del mismo estilo que la vaca o el zorro: los de hd-animals (icons) y los dibujados en icons-life.js.
export const art = (t, icons) => icons?.[t.race ?? t.spawn] ?? landIcon(t.id) ?? townIcon(t.id) ?? lifeIcon(t.id) ?? iconHD(t.id) ?? iconURL(t.id);
// Ayuda que aparece al pasar el ratón por cada ficha.
const TIPS = {
  move: 'Mover la cámara y elegir aldeanos, animales o edificios', raise: 'Levanta el terreno: del agua a la playa y de la llanura a la colina',
  lower: 'Hunde el terreno para hacer lagos y mar', wet: 'Más humedad: crecen pasto y bosque', dry: 'Seca el suelo: el bosque pasa a pradera y a sabana',
  hand: 'Agarrá a cualquier criatura, llevala por el aire y soltala donde quieras', bolt: 'Cae un rayo donde toques: quema, prende fuego y espanta a todos los de alrededor',
  ship: 'Baja una nave con tres platillos. Se lleva por la luz a personas y animales, y no los devuelve más. Tocá otro lugar para que vaya. Con rayos y bombas suelta a los que tiene, y se cae',
  tornado: 'Un tornado que deambula: levanta criaturas por el aire, arranca árboles y voltea lo que es de madera', rain: 'Hace llover en todo el mundo (en la tierra nevada, nevar). Usala de nuevo para despejar',
  sun: 'Lo contrario de la lluvia: despeja y trae un día de sol fuerte en todo el mundo. Bajan las lagunas, el pasto crece menos y el fuego corre más. Usalo de nuevo para que afloje',
  water: 'Un chaparrón donde toques: apaga incendios, enfría la lava, riega los campos y llena las lagunas', fire: 'Una bola de fuego: prende lo que toque y se propaga si hay con qué. Se apaga con Agua o con lluvia',
  lava: 'Un chorro de lava que corre cuesta abajo, quema y se hace roca. En el mar, echando varias, asoma tierra nueva. En el hielo, lo derrite y se hunde', wave: 'Tocá una costa: el mar se retira, entra tres veces y se lleva lo que encuentra. Muchos animales la sienten venir; la gente, no siempre. Cuanto más alto y más lejos de la orilla, más a salvo', quake: 'Tiembla la tierra: se abren grietas, caen casas, muros y árboles, y todos corren. La piedra cae antes que la madera',
  balance: 'Se lleva a la mitad de todos los que viven, elegidos al azar: personas, animales e insectos. No se puede deshacer',
  bless: 'Marcás a uno y vive más sano y con más suerte: sus heridas cierran rápido, acierta más y a veces se salva de milagro. No cura enfermedades. Los demás se dan cuenta y lo siguen',
  revive: 'Tocá un cuerpo o una tumba y el que murió vuelve a ser quien era, con sus recuerdos. Unos corren a abrazarlo, otros le tienen miedo. Del que se comieron entero o ya se pudrió no queda a quién traer',
  curse: 'Marcás a uno y todo le sale mal: se enferma, se cura lento y los golpes le duelen más. Los demás se dan cuenta y lo evitan. Con Bendición se le saca',
  whisper: 'Tocá a una persona, un animal o un insecto y metele una idea en la cabeza. Siempre te hace caso, cada uno a su manera',
  zombie: 'Infectás a uno, grande o chico, y al rato se convierte en zombie: camina lento, muerde y contagia a los demás. El Antídoto lo cura',
  mutagen: 'Un químico que hace mutar a algunas criaturas. Tocá a un gorila o a una lagartija y se convierte en un gigante; el de la lagartija echa un aliento atómico. También mutan el pulpo, el cocodrilo, la araña, el lobo y el murciélago. Les cambia también la cabeza: atacan a todos, hasta a su familia, y destruyen lo que se cruzan. Después buscan un lugar para ellos solos. A los que no pueden mutar los enferma: se retuercen y quedan débiles unos días. Los fuertes se salvan, con una marca para siempre; los débiles pueden morir. El Antídoto lo arregla todo',
  antidote: 'Tocá a un mutante y se achica hasta volver a ser lo que era. Tocá a uno enfermo por el Mutágeno y se cura en el momento, igual que el que tiene gripe o peste. Tocá a un infectado o a un zombie y se cura: vuelve a ser quien era, con sus recuerdos, y queda inmune',
  rewind: 'Mueve el tiempo de uno solo. Tocá a una persona y va para atrás; tocá a un mono y va para adelante: los dos terminan siendo neandertales, con otro cuerpo y otra cabeza. Viven en grupo alrededor de un fuego. Tocalo de nuevo y vuelve a ser quien era',
  immune: 'Tocá a uno y el virus zombie no le hace nada: ni se contagia ni se convierte. Igual lo pueden morder, lastimar y matar. Tocalo de nuevo para sacársela',
  plague: 'Enfermás a uno y se contagia de verdad, por cercanía: las pulgas la pasan de un animal a otro y a la gente. Algunos se curan y no se la agarran nunca más',
  dynamite: 'Dinamita con la mecha prendida: explota a los pocos segundos y deja un pozo', bomb: 'Una bomba que cae del cielo: voltea árboles y casas, y deja un cráter',
  nuke: 'Arrasa todo alrededor y deja la tierra radiactiva: enferma al que se queda, y sana de a poco desde el borde. Con Bosque se limpia',
  meteor: 'Cae prendido fuego, abre un cráter y deja una veta de hierro en el medio', shower: 'Una docena de meteoritos chicos, uno atrás del otro, alrededor de donde toques',
  frost: 'Pone tierra nevada: suelo blanco, pinos separados y frío. Ahí no crecen los cultivos y la gente necesita abrigo y leña. Con Bosque se saca',
  iceisle: 'Levanta una isla de hielo en el mar, con picos y paredes azules: la casa de los osos polares, las focas y los pingüinos. Solo va sobre el mar. Con Hundir se saca',
  jungle: 'Pone selva: ceibas gigantes, lianas, helechos y bananeros, siempre verde. Con Bosque se saca',
  savanna: 'Pone sabana: pasto alto y dorado, acacias, baobabs y termiteros. Con Bosque se saca',
  desert: 'Pone desierto: dunas, cactus y calor. Alrededor de un lago nace un oasis. Con Bosque se saca',
  waste: 'Pone tierra radiactiva: el bosque se seca, el que se queda se enferma y con los días crecen cosas raras. No sana sola: con Bosque se limpia',
  volcano: 'Levanta un volcán dormido donde hagas clic. Despierta solo, cada tantos días', erupt: 'Hace entrar en erupción al volcán más cercano al clic: la lava baja por la ladera',
  farm: 'Marca campos: los aldeanos aran, siembran y cosechan trigo', fence: 'Cerca de madera: encierra al ganado',
  trough: 'Bebedero para un corral: los aldeanos lo llenan a baldes', manger: 'Comedero para un corral: los aldeanos lo llenan de pasto cortado o trigo',
  wall: 'Muro de piedra: frena a los lobos', gate: 'Puerta: los aldeanos pasan y los animales no', hut: 'Choza con 2 camas. Sin camas libres no nacen hijos',
  barracks: 'Cuartel: entrena soldados contra lobos y osos, y ahí hacen sus lanzas y escudos', mill: 'Molino: hace pan con trigo', smithy: 'Herrería: hachas, picos y espadas',
  palisade: 'Empalizada: troncos con punta (1 de madera). Frena a los lobos antes de tener piedra',
  road: 'Camino de piedra: 1 de piedra por casilla. Por los caminos se camina más rápido',
  healer: 'Casa de sanación: un sanador trata la gripe y las mordidas infectadas',
  bridge: 'Puente (2 de madera por casilla): tocá el agua entre dos orillas, a 8 casillas como mucho',
  dock: 'Muelle en la orilla: arma balsas y botes de pesca',
  plaza: 'Plaza con fogón (8 de piedra, claro de 5x5): al atardecer se juntan a charlar, cantar y bailar',
  apiary: 'Colmenar (6 de madera): colmenas de paja con abejas que hacen miel con las flores de alrededor',
  press: 'Prensa de aceite (10 de piedra): 4 aceitunas o 5 semillas de girasol dan 2 de aceite, que llena mucho y no se echa a perder',
  rack: 'Secadero (5 de madera): cuelgan pescado y carne al sol, y secos no se echan a perder',
  castle: 'Castillo (30 de piedra): la casa de quien guía el pueblo y su familia, aparte del campamento. Uno por pueblo',
  market: 'Puesto de mercado (8 de madera): los que vienen de otros pueblos van ahí a cambiar cosas, y alguien los atiende',
  lookout: 'Torre de vigía (10 de madera): alguien sube a mirar y avisa si se acercan leones, lobos, osos o enemigos',
  tavern: 'Taberna (14 de madera): de noche se toma hidromiel y cerveza, con música; adentro hace calor', pile: 'Zona de acopio: dejan ahí la carga si les queda más cerca', erase: 'Borra obras, campos y zonas de acopio. En Modo Dios, con un toque también saca una casa o un taller',
  cow: 'Vacas y toros: se doman, dan leche', wolf: 'Lobos: cazan vacas, ovejas y conejos', sheep: 'Ovejas: dan lana', chicken: 'Gallinas: ponen huevos',
  rabbit: 'Conejos: se reproducen rápido; los cazan zorros, lobos, osos, serpientes y búhos', fox: 'Zorros: buenos cazadores de gallinas, patos, conejos y ratones',
  mouse: 'Ratones de campo: comen semillas y el trigo de los campos, y crían mucho. Los cazan zorros, serpientes y búhos',
  snake: 'Culebra: vive en la pradera y el bosque, nada muy bien y caza ranas y ratones. No tiene veneno: si la agarran, se hace la muerta',
  viper: 'Víbora cornuda: vive en el desierto. Se entierra en la arena con los ojos y los cuernitos afuera, y espera a que pase un ratón. Es venenosa',
  cobra: 'Cobra: vive en la sabana. Caza ratones y otras serpientes. Si alguien se le arrima, se para y abre el capuchón: es venenosa',
  boa: 'Boa: vive en la selva, casi siempre enroscada en un árbol. No tiene veneno: atrapa a la presa y la aprieta', bear: 'Osos: fuertes; cada uno elige una cueva o cava su osera, donde duerme y tiene la cría; a veces dos pelean por la misma cueva', human: 'Aldeano: se suma a la aldea',
  gorilla: 'Gorilas: viven en familia en la selva, con un macho de lomo plateado que los guía. Comen hojas y tallos, y cada noche se arman un nido nuevo. Para avisar, el macho se golpea el pecho',
  unicorn: 'Unicornios: solo están si los ponés vos. Andan solos y son mansos con los demás animales. Con el cuerno limpian el agua antes de tomar, y el enfermo que toma ahí mejora. Su enemigo es el león: lo embisten con el cuerno. A veces uno apoya la cabeza en la falda de una muchacha tranquila y se duerme. El que lo ve no se lo olvida: cada uno lo toma a su manera y lo cuenta. Y alguno puede querer el cuerno',
  bigfoot: 'Pie Grande: el que soltás desde acá se queda en la isla. Dicen que a veces anda otro, de paso, por lo más cerrado del bosque. Es tímido: de día se esconde en el monte y sale de noche. Golpea los troncos, tira piedras y deja huellas enormes. No todos los que lo ven reaccionan igual',
  lion: 'Leones: viven en manada en la sabana. Duermen casi todo el día a la sombra, cazan juntos cuando baja el sol y rugen para que se sepa dónde viven',
  moose: 'Alces: viven en la tierra nevada, cada uno por su lado. Comen ramitas y corteza; frente a los lobos muchas veces se plantan y patean',
  deer: 'Ciervos: andan en manada por el bosque, comen pasto, hojas, bayas y fruta, y huyen rápido; los cazan lobos, osos y aldeanos', goat: 'Cabras: trepan colinas y montañas y les gustan más las hojas que el pasto; se doman y dan leche',
  meerkat: 'Suricatas: viven en grupo en una madriguera. Mientras unas escarban, otra vigila parada en un lugar alto y avisa. Les enseñan a las crías a comer escorpiones',
  ratel: 'Tejón de la miel: anda solo, rompe panales, come serpientes y no le escapa a nadie. Se cava una cama nueva casi todas las noches',
  dog: 'Perro: no vive solo en ningún lado, se suelta desde acá. Anda cerca de la gente, pide comida, avisa si viene un lobo o un zorro, y una familia puede adoptarlo',
  cat: 'Gato: no vive solo en ningún lado, se suelta desde acá. Caza ratones, duerme mucho, elige a quién querer, y una familia puede adoptarlo',
  otter: 'Nutria: vive en la orilla de lagunas y del mar. Pesca buceando, come lo grande en tierra, juega en el agua y les enseña a nadar a sus crías',
  aardvark: 'Cerdo hormiguero: de noche abre los termiteros con las garras y come termitas con su lengua larga. Cada pocos días cava otra madriguera, y la vieja la usan los demás',
  elephant: 'Elefantes: las hembras viven en familia y siguen a la más vieja; los machos andan solos. Comen pasto, ramas, bayas y la fruta de todos los árboles, a veces voltean uno, y le tienen miedo a las abejas',
  boar: 'Jabalíes: hozan en el bosque y comen bayas y fruta caída; las crías tienen rayas',
  pig: 'Cerdos: comen de todo, hozan y se revuelcan en el barro; se doman y viven en el corral',
  cerdoli: 'Cerdolíes: la cruza de jabalí y cerdo. Nacen solos si un jabalí y un cerdo se encuentran; andan más cerca de los pueblos y hozan los campos',
  flowers: 'Flores silvestres mezcladas, las que van en cada tierra: dan néctar a las abejas y las mariposas, que las polinizan',
  hive: 'Panal en un árbol de hoja: sus abejas juntan néctar y hacen miel. Los osos la roban y los aldeanos la cosechan',
  spider: 'Arañas: cada una teje su tela entre dos plantas y no deja que otra se arrime; comen lo que queda pegado',
  dragonfly: 'Libélulas: cazan moscas, mariposas y abejas en el aire. Cada macho defiende un pedazo de orilla, y ponen sus huevos en el agua',
  torito: 'Bichos toritos: salen al atardecer; los machos se empujan con el cuerno y las hembras cavan un nido con paja',
  worm: 'Lombrices: viven en galerías bajo la tierra húmeda y de noche asoman a buscar hojas. Las comen topos, erizos, gallinas y ranas',
  isoca: 'Isocas: las larvas del bicho torito. Viven bajo tierra, comen raíces y de noche suben a comer pasto',
  nymph: 'Crías de libélula: viven bajo el agua dulce, comen larvas de mosca y una noche salen a volar',
  mosquito: 'Mosquitos: de día descansan a la sombra y al atardecer salen. Las hembras pican y ponen los huevos en el agua quieta',
  wriggler: 'Larvas de mosquito: cuelgan de la superficie del agua quieta y comen algas; se las comen los peces, los patos y las crías de libélula',
  maggot: 'Larvas de mosca: comen carne, bosta o fruta podrida, y se hacen moscas; en el agua se ahogan',
  beetle: 'Escarabajos: huelen la carroña y vuelan hasta ahí a comerse las larvas y los huevos de mosca. De día se entierran, y si los asustan se hacen los muertos',
  butterfly: 'Mariposas: revolotean de flor en flor tomando néctar',
  hopper: 'Saltamontes: comen pasto y saltan si alguien se acerca. Las gallinas y las ranas se los comen',
  duck: 'Patos: nadan en lagos, estanques y en el mar cerca de la costa; crían en agua dulce',
  frog: 'Ranas: en la orilla de lagos y estanques; cazan moscas con la lengua y croan de noche',
  owl: 'Búho: vive en un árbol del bosque; de noche caza ratones, conejos y murciélagos',
  eagle: 'Águila: anida en árboles altos, mejor en cerros; caza patos, conejos, ratones, serpientes y gallinas sueltas',
  swallow: 'Golondrinas: cazan mariposas, moscas y saltamontes al vuelo',
  anteater: 'Oso hormiguero: va de hormiguero en hormiguero comiéndose las hormigas; si se las come todas, el hormiguero se muere',
  tortoise: 'Tortuga de tierra: camina despacio comiendo pasto, bayas y fruta caída, toma sol a la mañana y, si algo la asusta, se mete en el caparazón.',
  heron: 'Garza: se para en la orilla de las lagunas, quieta, y ensarta ranas y renacuajos con el pico; anida arriba de un árbol cerca del agua',
  vulture: 'Buitre: anida en los riscos de la montaña y planea buscando cadáveres; limpia la carroña antes de que se pudra',
  fish: 'Peces: tocá un lago o el mar y se suman a sus peces. Cada vez que tocás sale otra especie. En tierra no pueden respirar y se mueren',
  orca: 'Orca: vive en familia, con la hembra más vieja de guía. Come peces, pingüinos y focas; a la foca que está arriba de un iceberg la bajan entre varias, con una ola',
  whale: 'Ballena franca: vive en el mar abierto, sube a soplar, cuela krill con las barbas; las madres tienen la cría cerca de la costa',
  krill: 'Krill: un enjambre de krill (cada puntito es un krill con su vida que vale por miles iguales a él). Comen plancton, mudan y crecen, ponen huevos; de día bajan a lo hondo y de noche suben. Los comen ballenas, sardinas y caballas',
  shark: 'Tiburón: va en el mar, cerca de la costa; come peces y algún pato. Fuera del agua salada se muere',
  turtle: 'Tortugas marinas: viven en el mar; una vez por año, de noche, las hembras salen a la playa a enterrar sus huevos',
  scorpion: 'Escorpiones: de día se esconden en la cueva que cavan en la arena; de noche salen a cazar bichos y pican al que los pisa. La madre lleva a las crías en el lomo',
  chameleon: 'Camaleones: viven en las matas y los árboles, cazan insectos con la lengua y toman el color del suelo, la mata o el árbol donde están',
  lizard: 'Lagartijas: toman sol en las piedras, corren atrás de los bichos y viven en una grieta. Si algo las agarra, sueltan la cola y se escapan',
  squirrel: 'Ardillas: viven en los árboles y saltan de copa en copa. Entierran semillas para después, y de las que se olvidan nacen árboles',
  hedgehog: 'Erizos africanos: de día duermen hechos una bola y de noche caminan olfateando bichos y escorpiones. Si se asustan se cierran en una bola de púas',
  mole: 'Topos de nariz estrellada: cavan galerías cerca del agua, tocan todo con los dedos rosados de la nariz y comen lombrices, isocas y otras larvas. También nadan',
  crab: 'Cangrejos: cavan su cueva en la playa; salen al atardecer y de noche a comer lo que deja el mar',
  caiman: 'Cocodrilo: vive en los lagos grandes, flota quieto con los ojos afuera, caza patos, ranas, peces y a los que bajan a tomar agua, y sale a la orilla a tomar sol',
  axolotl: 'Ajolotes: viven en el fondo de los lagos y solo llegan si los ponés vos. De día se esconden entre las plantas y de noche cazan larvas y renacuajos de un sorbo. Si pierden una pata, les vuelve a crecer',
  octopus: 'Pulpo: vive solo en el fondo de la costa, en la cueva que cava y tapa con piedras. Sale de noche a cazar cangrejos y almejas, se pone del color del fondo y, si lo atacan, larga tinta',
  seaotter: 'Nutria marina: vive en el mar sin madriguera. Flota panza arriba, abre almejas y erizos (muchas con una piedra), duerme envuelta en algas y lleva a su cría sobre la panza',
  urchin: 'Erizos de mar: caminan despacito por el fondo de la costa comiendo algas. Si son demasiados, lo dejan pelado',
  clam: 'Almejas: viven enterradas en la arena, cerca de la playa, y cuelan el plancton del agua',
  seal: 'Focas: pescan en el mar frío y salen a descansar a la isla de hielo o a la orilla con nieve; la cría nace blanca y toma la teta en la costa', leopard: 'Foca leopardo: grande y solitaria. Come kril y peces, y espera en el borde del hielo a los pingüinos y a las focas jóvenes que se tiran al agua',
  penguin: 'Pingüinos: hacen la colonia en la costa nevada, con nidos de piedritas; la pareja empolla y pesca por turnos',
  dragon: 'Dragón: vive en la roca de la montaña y duerme casi todo el día. Al atardecer baja en picada sobre las ovejas y las vacas, se las lleva en las garras y las come en su guarida. Larga fuego si lo molestan, y se acuerda de quién lo lastimó',
  fairy: 'Hadas: como en las leyendas, chiquitas, orgullosas y difíciles de ver. Solo aparecen si las ponés vos. Viven en un árbol y duermen de día; de noche, si son varias, bailan en ronda y ahí sale un círculo de hongos. Curan, hacen travesuras y se ofenden. Al que les deja comida le traen suerte',
  polar: 'Oso polar: espera quieto al borde del agua a que se asome una foca, y casi siempre se le escapa; nada muy bien y vive solo',
  jaguar: 'Jaguar: el gran felino del bosque; vive solo, descansa en las ramas y al atardecer caza monos, ciervos, jabalíes y conejos',
  parrot: 'Loro: vive en bandada y en pareja para toda la vida; come frutas y parte semillas duras con el pico, y cría en el hueco de un árbol viejo',
  toucan: 'Tucán: tira la fruta para arriba y la ataja con el pico; también come bichos, y huevos o pichones de otros nidos. Cría en un hueco',
  sloth: 'Perezoso: vive colgado de los árboles comiendo hojas, muy despacio; baja una vez por semana, y ahí es cuando más lo cazan',
  piranha: 'Pirañas: de agua dulce, en cardumen. Comen sobre todo lo que se muere en el agua; con hambre y poca agua pueden morder. En el mar no aguantan',
  monkey: 'Mono: aparece donde tocás y camina hasta los árboles; se une a la tropa más cercana. Comen frutas, brotes, bayas, grillos, saltamontes y orugas, y dan la alarma si ven un cazador',
  anthill: 'Hormiguero: las hormigas hacen filas hasta la comida (cadáveres, bayas, néctar, semillas) y la llevan al nido. Si lo pisan, pican',
  ant: 'Hormigas: una reina con sus obreras, sin nido. Exploran, se ponen de acuerdo y cavan un hormiguero',
  bee: 'Abejas: un enjambre con su reina. Se cuelga de una rama mientras las exploradoras buscan un árbol para el panal',
  termite: 'Termitas: una pareja que recién perdió las alas. Se buscan, cavan juntas y fundan un termitero, donde van a ser la reina y el rey',
  mound: 'Termitero: una torre de barro con su reina, su rey, obreras y soldados. Cortan pasto seco de noche, arreglan la torre y la defienden',
};
for (const q of [...RACE_WORKS, ...ICE_WORKS]) TIPS[q.id] = q.tip;
for (const n of NATURE) TIPS[n.id] = n.tip;
// Con el dedo, cómo se usan los que no son «tocá el mapa».
const HOW = { hand: 'Agarrá una criatura y arrastrala', whisper: 'Tocá a alguien para hablarle' };
const tile = (t, icons, lock) => `<button class="tile${lock ? ' locked' : ''}" data-t="${t.id}" aria-pressed="false" aria-label="${t.label}" data-tip="${lock ? `Se desbloquea con ${lock}` : TIPS[t.id] ?? ''}"><img src="${(t.cat === 'life' && sceneOf(t.id)) || art(t, icons)}" alt=""><span>${t.label}</span></button>`;
const TAB_ICON = { terrain: 'raise', build: 'fence', life: null, civ: 'hall', god: 'divine', view: 'view' };
const TAB_TIP = { terrain: 'Levantar, hundir, bosque, cerezos, selva, nieve, isla de hielo, sequía, desierto y tierra radiactiva. También quitar y poner flores, plantas, nidos, madrigueras, árboles, piedras y minerales', god: 'Agarrar criaturas con la mano, rayos, tornados, la nave nodriza, lluvia, sol, agua, fuego, lava, terremotos, la bendición y la maldición, revivir, la peste, la enfermedad zombie, el Mutágeno, el antídoto, el Reloj, la balanza, bombas, meteoritos y volcanes',
  build: 'Granjas, chozas, cercas, muros, lo que levanta cada raza y para qué pueblo es', life: 'Todas las especies, ordenadas por grupos: elegí un grupo o buscá por nombre', civ: 'Los pueblos, los oficios de su gente, los pedidos que les hacés, cómo se gobiernan, su economía, en qué creen, las noticias, quién manda a los soldados, los reinos y los planos de lo que construyen',
  view: 'Cámara, seguir, historial, olores, carteles, nombres, shaders e interfaz mínima' };
const BUTTONS = new Set(['civ', 'view']);                           // pestañas de botones (ui.viewButtons, según su cat) y no de herramientas
export const sized = t => !!(t.brush || t.erase || t.nature === 'cut' || (t.zone && t.zone !== 'pile'));
const BRUSHES = [1, 3, 6, 10];
const PHONE = matchMedia('(max-width:700px),(max-height:520px)');   // celular (vertical u horizontal)
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Un grupo de fichas en dos filas. Los nombres se ven con el botón de la izquierda (.names).
const pack = (name, html) => html ? `<div class="pack" role="group"${name ? ` aria-label="${name}"` : ''}>${html}</div>` : '';
const packsOf = (cat, list, draw) => {
  const groups = PACKS[cat];
  if (!groups) return pack('', list.map(draw).join(''));
  const at = t => { const i = groups.findIndex(g => g[1].split(' ').includes(t.id)); return i < 0 ? groups.length - 1 : i; };
  const place = t => { const i = groups[at(t)][1].split(' ').indexOf(t.id); return i < 0 ? 99 : i; };
  return groups.map((g, i) => pack(g[0], list.filter(t => at(t) === i).sort((a, b) => place(a) - place(b)).map(draw).join(''))).join('');
};

// Interfaz de herramientas (v551): una barra abajo con las pestañas asomadas arriba (Terreno, Construir, Vida, Civilizaciones, Divinidad, Ver).
// Al tocar una se abre el cajón: a la izquierda cerrar y ver los nombres, y después las fichas, solo el dibujo, en dos filas por grupos.
// Afuera de la barra, en el borde izquierdo de la pantalla (ui.sideEl), el pincel y lo que tenés en la mano, con una cruz para soltarlo.
// Todo el menú se baja arrastrándolo (o tocando la manija) y queda solo la manija; con lo que tenías en la mano se sigue.
// La velocidad va arriba, junto al reloj (ui.speedEl).
// ui = { onPick(tool), icons, brushValue(), onBrush(v), speeds, speed, onSpeed(s), viewButtons, speedEl, infoEl, sideEl }
export function buildPanel(el, ui) {
  let tab = null, tool = TOOLS[0], speed = ui.speed, lastSpeed = speed || 1, role = 'all', query = '', named = false, down = false, scenes = false;   // named: las fichas con su nombre; down: el menú entero bajado, solo queda la manija
  const $ = s => el.querySelector(s);
  el.innerHTML = `<div class="dock" role="tablist"></div><div class="base"><button class="grab"><i></i></button><div class="drawer" id="drawer" hidden></div></div>`;
  let hidden = [];
  const docks = () => ['terrain', 'build', 'life', 'civ', 'god', 'view'].filter(id => !hidden.includes(id));
  const label = id => CATS.find(c => c.id === id).label;
  const drawDock = () => {
    $('.dock').innerHTML = docks().map(id => `<button class="dk" role="tab" data-c="${id}" data-tip="${TAB_TIP[id]}" aria-label="${label(id)}"><img src="${TAB_ICON[id] ? landIcon(TAB_ICON[id]) ?? townIcon(TAB_ICON[id]) : ui.icons.cow}" alt=""><span>${label(id)}</span></button>`).join('');
    sync();
  };
  // Velocidad: pausa, x1 / x3 / x10 y Máx, siempre a la vista junto al reloj.
  const sp = ui.speedEl;
  sp.innerHTML = ui.speeds.map(s => `<button class="spd" data-s="${s}" ${s ? `title="${s === MAX_SPEED ? 'Máx: lo más rápido que pueda tu aparato. Se dibuja menos, pero nadie se saltea nada' : `Velocidad x${s}`}"` : 'id="pauseBtn" title="Pausa (espacio)"'} aria-label="${s ? 'Velocidad ' + paceName(s) : 'Pausa'}">${s ? paceName(s) : `<img src="${iconURL('pause')}" alt="">`}</button>`).join('') + '<button class="spd cyc" data-cyc></button>';   // .cyc: en el celular, un solo botón que va pasando por las velocidades
  const syncSpeed = () => {
    sp.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === speed));
    const c = sp.querySelector('.cyc'); c.textContent = paceName(speed || lastSpeed); c.setAttribute('aria-pressed', speed > 0); c.setAttribute('aria-label', `Velocidad ${paceName(speed || lastSpeed)}: tocá para cambiarla`);
    const p = sp.querySelector('#pauseBtn img'); p.src = iconURL(speed ? 'pause' : 'play'); sp.querySelector('#pauseBtn').title = speed ? 'Pausa (espacio)' : 'Seguir (espacio)';
  };
  const setSpeed = s => { speed = s; if (s) lastSpeed = s; ui.onSpeed(s); syncSpeed(); };
  sp.addEventListener('click', e => {
    if (e.target.closest('[data-cyc]')) { const run = ui.speeds.filter(Boolean); setSpeed(speed ? run[(run.indexOf(speed) + 1) % run.length] : lastSpeed); return; }
    const b = e.target.closest('[data-s]'); if (!b) return; const s = +b.dataset.s; setSpeed(s === 0 && !speed ? lastSpeed : s);
  });

  // Un solo botón de pincel: el punto blanco es su tamaño y cada toque pasa al siguiente (después del más grande, vuelve al más chico).
  const nearBrush = () => BRUSHES.reduce((a, n) => Math.abs(n - ui.brushValue()) < Math.abs(a - ui.brushValue()) ? n : a, BRUSHES[0]);
  const TOUCH = matchMedia('(pointer:coarse)');
  // El costado: de arriba a abajo, el pincel (si lo que usás tiene tamaño), para qué pueblo es la obra (cada toque pasa al siguiente) y lo que tenés en la mano.
  const side = ui.sideEl; let sideKey = '';
  const syncSide = () => {
    const on = tool.id !== 'move', open = down ? null : tab, build = open === 'build' || (on && tool.cat === 'build' && !tool.erase), T = build ? ui.towns?.() : null, mine = T?.list.find(t => t.id === T.now);
    const brush = (open === 'terrain' && !((tool.nature || tool.bug) && !sized(tool))) || (on && sized(tool)), now = build && ui.instant?.(), key = `${tool.id}|${brush}|${mine ? `${mine.id}${mine.name}${mine.color}${T.list.length}` : ''}|${now}`;
    if (key !== sideKey) {
      sideKey = key;
      side.innerHTML = `${brush ? '<button class="sbox bsz" data-brush><i></i></button>' : ''}${mine ? `<button class="sbox stown" data-nexttown${T.list.length < 2 ? ' disabled' : ' title="Cambiar de pueblo"'}><i style="background:${mine.color}"></i><small>Para</small><b>${mine.name}</b></button>` : ''}${on ? `<div class="sbox hand"><img src="${(tool.cat === 'life' && sceneOf(tool.id)) || art(tool, ui.icons)}" alt=""><b${tool.label.split(' ').some(p => p.length > 9) ? ' class="lg"' : ''}>${tool.label}</b>${now && tool.cat === 'build' && !tool.erase ? '<small>Al instante</small>' : ''}<button class="hx" data-drop aria-label="Dejar ${tool.label}" title="Dejar (Esc)"><img src="${iconURL('drop')}" alt=""></button></div>` : ''}`;
      syncBrush();
    }
    side.hidden = !side.firstChild;
    document.body.classList.toggle('holding', on && !open); document.body.classList.toggle('talking', on && !open && tool.id === 'whisper');   // con el Susurro la ficha no se esconde: ahí están las ideas
  };
  const sync = () => {
    syncSide();
    el.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool.id));
    el.querySelectorAll('[data-c]').forEach(b => {
      const c = b.dataset.c;
      b.setAttribute('aria-selected', c === tab); b.classList.toggle('has', tool.cat === c);   // puntito: la herramienta elegida es de esa pestaña
    });
  };
  const lifeTiles = () => {
    const q = norm(query.trim());
    const list = TOOLS.filter(t => t.cat === 'life' && (q ? norm(t.label).includes(q) : role === 'all' || t.role === role));
    const draw = t => tile(t, ui.icons, ui.lockOf?.(t.id));
    if (q || role !== 'all') return pack('', list.map(draw).join(''));
    return ROLES.map(r => pack(r.label, list.filter(t => t.role === r.id).map(draw).join(''))).join('');
  };
  // La tira de especies: las flechas (PC) se apagan en las puntas y desaparecen si entra todo.
  const syncStrip = () => {
    const box = $('.strip'), t = $('.tiles.many');
    if (!box) return;
    box.classList.toggle('fits', t.scrollWidth <= (box.clientWidth || t.clientWidth) + 1);   // en el celular .strip no tiene caja propia
    const [l, r] = box.querySelectorAll('.sarr');
    l.disabled = t.scrollLeft < 2; r.disabled = t.scrollLeft > t.scrollWidth - t.clientWidth - 2;
  };
  const fillLife = () => {
    const html = lifeTiles(), d = $('#drawer');
    d.querySelector('.tiles').innerHTML = html; d.querySelector('.tiles').scrollTo(0, 0); syncStrip();
    d.querySelector('.empty').hidden = !!html;
    d.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-selected', !query && b.dataset.r === role));
    sync();
  };
  // La misma tira de dos filas para todas las pestañas: se desliza con el dedo, la rueda o las flechas.
  const strip = (html, cls = '') => `<div class="strip"><button class="sarr" data-sarr="-1" aria-label="Ver los anteriores">‹</button><div class="tiles many${cls}">${html}</div><button class="sarr" data-sarr="1" aria-label="Ver los que siguen">›</button></div>`;
  const viewTile = v => `<button class="tile" data-v="${v.id}" aria-pressed="${!!v.on?.()}" aria-label="${v.label}" data-tip="${v.tip ?? ''}"><img src="${landIcon(v.icon) ?? iconURL(v.icon)}" alt=""><span>${v.label}</span></button>`;
  const openTab = (id, again = false) => {                              // again: el mismo cajón, con algo nuevo
    if (hidden.includes(id)) id = null;
    tab = id;
    const d = $('#drawer');
    el.classList.toggle('open', !!id);
    if (!again) { role = 'all'; query = ''; if (id === 'build') ui.towns?.(true); }
    if (!id) { d.hidden = true; d.innerHTML = ''; sync(); return; }
    // El buscador y los grupos de Vida se ven con los nombres puestos; si no, todas las barras son iguales.
    const top = id === 'life' ? `<div class="filters"><label class="search"><svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><circle cx="5.5" cy="5.5" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 8.5l3 3" stroke="currentColor" stroke-width="1.6"/></svg><input id="find" placeholder="Buscar" enterkeyhint="search" autocomplete="off" autocorrect="off" aria-label="Buscar especie" value="${query}"></label>${
      ROLES.map(r => `<button class="fchip" data-r="${r.id}">${r.label}</button>`).join('')}</div>` : '';
    const html = id === 'life' ? '' : BUTTONS.has(id) ? packsOf(id, ui.viewButtons.filter(v => (v.cat ?? 'view') === id), viewTile) : packsOf(id, TOOLS.filter(t => t.cat === id), t => tile(t, ui.icons, ui.lockOf?.(t.id)));
    d.innerHTML = `<div class="ends"><button class="shut" data-shut aria-label="Cerrar el menú" title="Cerrar el menú"><img src="${iconURL('back')}" alt=""></button><button class="names" data-tall title="${id === 'life' ? 'Ver los nombres y buscar' : 'Ver los nombres'}" aria-label="${id === 'life' ? 'Ver los nombres y buscar' : 'Ver los nombres'}"><img src="${iconURL('names')}" alt=""></button></div>${top}${strip(html, id === 'life' ? ' beings' : '')}${id === 'life' ? '<p class="empty" hidden>No hay ninguna especie con ese nombre</p>' : ''}`;
    d.hidden = false; setTall(named);
    ui.onOpen?.();
    if (id === 'life') { fillLife(); if (!scenes) { scenes = true; makeScenes(TOOLS.filter(t => t.cat === 'life').map(t => [t.id, art(t, ui.icons)])).then(() => { sideKey = ''; if (tab === 'life') { const x = $('.tiles').scrollLeft; fillLife(); $('.tiles').scrollLeft = x; } else sync(); }); } } else sync();
    const row = d.querySelector('.tiles'), on = row.querySelector('[data-t][aria-pressed=true]');
    if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;   // que se vea la que tenías elegida
    row.addEventListener('scroll', syncStrip); syncStrip();
    row.addEventListener('wheel', e => { if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); row.scrollLeft += e.deltaMode ? e.deltaY * 30 : e.deltaY; }, { passive: false });
    if (id === 'life') {
      const f = d.querySelector('#find');
      f.addEventListener('input', () => { query = f.value; fillLife(); });
      f.addEventListener('keydown', e => { if (e.key === 'Escape') { query = ''; f.value = ''; fillLife(); f.blur(); } if (e.key === 'Enter') d.querySelector('.tiles [data-t]')?.click(); });
    }
    sync();
  };
  // Con nombres: la misma barra, con el nombre debajo de cada dibujo; queda así al cambiar de pestaña. Al sacarlos, Vida vuelve a mostrar a todos.
  const setTall = on => {
    const d = $('#drawer'); named = on; d.classList.toggle('tall', on); d.querySelector('.names').setAttribute('aria-pressed', on);
    if (!on && tab === 'life' && (role !== 'all' || query)) { role = 'all'; query = ''; d.querySelector('#find').value = ''; fillLife(); }
    syncStrip();
  };
  // Bajar y subir el menú entero. Al subirlo vuelve como estaba: la misma pestaña, corrida hasta el mismo lugar.
  let kept = 0;
  const setDown = on => {
    const row = $('.tiles'), g = $('.grab'), name = on ? 'Subir el menú' : 'Bajar el menú';
    if (on && !down && row) kept = row.scrollLeft;
    down = on; el.classList.toggle('down', on); g.title = name; g.setAttribute('aria-label', name); g.setAttribute('aria-expanded', !on);
    if (!on && row) { row.scrollLeft = kept; syncStrip(); }
    sync();
  };
  const syncBrush = () => side.querySelectorAll('[data-brush]').forEach(b => {
    const n = nearBrush(), d = 5 + Math.round(Math.sqrt(n) * 5) + 'px', i = BRUSHES.indexOf(n) + 1;
    b.firstChild.style.width = b.firstChild.style.height = d;
    b.title = 'Cambiar el tamaño del pincel'; b.setAttribute('aria-label', `Tamaño del pincel: ${i} de ${BRUSHES.length}. Tocá para cambiarlo`);
  });
  const pick = id => {
    if (hidden.includes(TOOLS.find(t => t.id === id)?.cat)) return;   // herramienta de una pestaña oculta
    const lock = ui.lockOf?.(id);
    if (lock) { ui.onLocked?.(TOOLS.find(t => t.id === id), lock); return; }
    tool = TOOLS.find(t => t.id === id); ui.onPick(tool);
    if (tool.id !== 'move' && tool.cat !== tab && !down) openTab(tool.cat);
    if (tool.id !== 'move' && TOUCH.matches && ui.onAbout) ui.onAbout(`<small>${tool.cat === 'life' ? 'Soltar en el mapa' : 'Herramienta'}</small><strong>${tool.label}</strong>${HOW[tool.id] ?? TIPS[tool.id] ?? ''}`);   // las fichas van sin nombre: con el dedo, se dice qué es al elegirla
    sync();
  };
  const onClick = e => {
    if (dragged) { dragged = false; return; }                            // soltó el arrastre arriba de un botón
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('grab')) setDown(!down);
    else if (b.dataset.t) pick(b.dataset.t === tool.id && tool.id !== 'move' ? 'move' : b.dataset.t);   // tocar de nuevo la herramienta activa la suelta
    else if (b.dataset.c) openTab(b.dataset.c === tab ? null : b.dataset.c);                     // tocar la pestaña abierta cierra el cajón
    else if (b.dataset.r) { role = b.dataset.r; query = ''; const f = $('#find'); if (f) f.value = ''; fillLife(); }
    else if ('brush' in b.dataset) { ui.onBrush(BRUSHES[(BRUSHES.indexOf(nearBrush()) + 1) % BRUSHES.length]); syncBrush(); }
    else if (b.dataset.v) { ui.viewButtons.find(v => v.id === b.dataset.v).onClick(); el.querySelectorAll('[data-v]').forEach(q => q.setAttribute('aria-pressed', !!ui.viewButtons.find(v => v.id === q.dataset.v).on?.())); }
    else if ('shut' in b.dataset) openTab(null);
    else if ('tall' in b.dataset) setTall(!$('#drawer').classList.contains('tall'));
    else if ('drop' in b.dataset) pick('move');
    else if ('nexttown' in b.dataset) {
      const { now, list } = ui.towns(); ui.onTown(list[(list.findIndex(t => t.id === now) + 1) % list.length].id);
      const lock = tool.cat === 'build' && ui.lockOf?.(tool.id);          // ese pueblo todavía no la sabe hacer
      if (lock) { ui.onLocked?.(tool, lock); pick('move'); }
      if (tab) { const x = $('.tiles').scrollLeft; openTab(tab, true); $('.tiles').scrollLeft = x; } else sync();
    }
    else if (b.dataset.sarr) { const t = $('.tiles.many'); t.scrollBy({ left: b.dataset.sarr * t.clientWidth * 0.8, behavior: 'smooth' }); }
    if ((b.dataset.t || b.dataset.v) && tab && PHONE.matches && (b.dataset.v ? !ui.viewButtons.find(v => v.id === b.dataset.v).stay : tool.id !== 'move')) openTab(null);   // celular: al elegir algo del cajón, se cierra y queda el mapa libre (el puntito del dock dice de qué pestaña es). Los que se tocan varias veces seguidas (stay) lo dejan abierto
  };
  // Arrastrarlo: con el mouse, desde cualquier parte; con el dedo, desde la manija o las pestañas (en las fichas el dedo las desliza).
  let from = null, dragged = false;
  const DRAG = 5, HIDE = 45;                                             // px para que cuente como arrastre, y para que se baje (menos si se agarró casi en el borde de la pantalla)
  el.addEventListener('pointerdown', e => {
    dragged = false;
    if (e.button || !e.isPrimary || e.target.closest('input') || (e.pointerType !== 'mouse' && !e.target.closest('.grab,.dock'))) return;
    from = { x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointermove', e => {
    if (!from || !e.isPrimary) return;
    const dy = e.clientY - from.y;
    if (!dragged) {
      if (Math.abs(dy) < DRAG || Math.abs(dy) < Math.abs(e.clientX - from.x)) return;
      dragged = true; el.setPointerCapture(e.pointerId); el.classList.add('drag');
    }
    el.style.translate = `0 ${down ? Math.max(-14, Math.min(0, dy)) : Math.max(0, dy)}px`;
  });
  const letGo = e => {
    if (!from || !e.isPrimary) return;
    const dy = e.clientY - from.y, room = innerHeight - from.y; from = null; el.style.translate = ''; el.classList.remove('drag');
    if (dragged && e.type === 'pointerup' && (down ? dy < -DRAG : dy > Math.min(HIDE, room / 2))) setDown(!down);
  };
  el.addEventListener('pointerup', letGo); el.addEventListener('pointercancel', letGo);
  el.addEventListener('dragstart', e => e.preventDefault());             // si no, el navegador arrastra el dibujo de la ficha
  el.addEventListener('click', onClick); side.addEventListener('click', onClick);
  new ResizeObserver(() => { document.body.style.setProperty('--barh', el.offsetHeight + 'px'); syncStrip(); }).observe(el);   // la ficha y el cartel terminan donde empieza la barra
  // Con el teclado del celular abierto, el cajón sube hasta quedar justo encima (si no, tapa los resultados de la búsqueda).
  const vv = window.visualViewport;
  const onKeyboard = () => {
    const kb = Math.round(window.innerHeight - vv.height - vv.offsetTop), up = document.activeElement?.id === 'find' && kb > 120;
    document.body.classList.toggle('kb', up);
    document.body.style.setProperty('--kb', (up ? kb : 0) + 'px'); document.body.style.setProperty('--vvh', vv.height + 'px');
  };
  vv?.addEventListener('resize', onKeyboard); vv?.addEventListener('scroll', onKeyboard);
  el.addEventListener('focusout', () => setTimeout(() => vv && onKeyboard(), 50));
  // Al pasar el mouse por una ficha, su descripción sale en el cartel de abajo a la derecha (no flota encima).
  const info = ui.infoEl; let saved = null;
  el.addEventListener('pointerover', e => {
    const b = e.target.closest('[data-tip]');
    if (!b || !info || e.pointerType !== 'mouse') return;
    if (saved == null) saved = info.innerHTML;
    const name = b.getAttribute('aria-label') ?? '', kind = b.dataset.c ? 'Botón' : b.dataset.v ? 'Vista' : TOOLS.find(t => t.id === b.dataset.t)?.cat === 'life' ? 'Soltar en el mapa' : 'Herramienta';
    info.innerHTML = `<small>${kind}</small><strong>${name}</strong>${b.dataset.tip}`; info.classList.add('on');
  });
  el.addEventListener('pointerout', e => { if (saved != null && !e.relatedTarget?.closest?.('[data-tip]')) { info.innerHTML = saved; saved = null; } });
  drawDock(); openTab(null); setDown(false); syncSpeed();
  // Pestañas ocultas (en una pelea del simulador no se construye ni se suelta a nadie).
  const hideCats = ids => {
    hidden = ids; drawDock();
    if (ids.includes(tab)) openTab(null);
    if (tool.cat && ids.includes(tool.cat)) pick('move');
  };
  return { pick, setSpeed, close: () => openTab(null), get isOpen() { return !!tab && !down; }, hideCats, isHidden: cat => hidden.includes(cat), get speed() { return speed; }, togglePause() { setSpeed(speed ? 0 : lastSpeed); }, refresh() { if (tab && !BUTTONS.has(tab)) { const x = $('.tiles').scrollLeft; openTab(tab, true); $('.tiles').scrollLeft = x; } else syncSide(); } };
}

// Menú radial alrededor del cursor. Devuelve { open(x, y, target), close(), isOpen }.
export function buildRadial(el, ui) {
  let target = null;
  const close = () => { el.hidden = true; el.innerHTML = ''; };
  const open = (x, y, entityLabel) => {
    target = entityLabel;
    const R = 96, W = el.parentElement.clientWidth, H = el.parentElement.clientHeight, m = R + 40;   // que el menú entre en la pantalla
    x = W > 2 * m ? Math.min(W - m, Math.max(m, x)) : W / 2; y = H > 2 * (R + 40) ? Math.min(H - R - 40, Math.max(R + 28, y)) : H / 2;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const list = RADIAL.filter(id => !ui.hidden?.(TOOLS.find(q => q.id === id)?.cat));   // sin herramientas de pestañas ocultas
    el.innerHTML = `<div class="hub glass">${entityLabel ? `<button class="btn" data-v="inspect" style="padding:2px;font-size:11px;min-height:0">Ver ficha</button>` : (matchMedia('(pointer:coarse)').matches ? 'Tocá afuera para cerrar' : 'Esc<br>cierra')}</div>`
      + list.map((id, k) => {
        const t = TOOLS.find(q => q.id === id), a = -Math.PI / 2 + k * 2 * Math.PI / list.length;
        return `<button class="btn opt" data-t="${id}" style="left:${Math.cos(a) * R}px;top:${Math.sin(a) * R}px;animation-delay:${k * 18}ms"><img src="${art(t, ui.icons)}" alt="">${t.label}<kbd>${k + 1}</kbd></button>`;
      }).join('');
    el.hidden = false;
  };
  el.addEventListener('pointerdown', e => e.stopPropagation());
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.t) ui.onPick(b.dataset.t);
    else if (b.dataset.v === 'inspect') ui.onInspect(target);
    close();
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  return { open, close, get isOpen() { return !el.hidden; }, key(n) { const id = RADIAL.filter(id => !ui.hidden?.(TOOLS.find(q => q.id === id)?.cat))[n - 1]; if (id) { ui.onPick(id); close(); } } };
}
