// Las medallas de los logros: un aro de bronce, plata u oro con una escena adentro, hecha con los dibujos del juego (el mismo animal, la misma
// casa). Si una especie o un edificio se redibuja, su medalla cambia sola. Sin ganar, la misma medalla en gris; las secretas, con un candado.
import { readPixels } from '../render/read-pixels.js';
import { beastFrame } from '../render/beasts.js?v=944';
import { humanFrame } from '../render/rig-human.js?v=944';
import { portrait } from '../render/portrait.js?v=944';
import { berryBushFrame, half, saplingFrame, treeFrame } from '../render/plants.js?v=944';
import { herbFrame } from '../render/herbs.js?v=944';
import { boatArt } from '../render/yard.js?v=944';
import { SPECIES } from '../data/species.js';
import { potsFrame } from '../render/pots.js?v=944';
import { hash } from '../core/rng.js';
import { shipPic, wreckPic } from '../render/mothership.js?v=944';
import { iconCanvas } from './icons.js?v=944';
import { altarFrame } from '../render/shrine.js?v=944';
import { tombFrame } from '../render/tombs.js?v=944';
import { mineCanvas } from '../render/mine.js?v=944';
import { ruinFrame } from '../render/ruins.js?v=944';
import { lifeCanvas } from './icons-life.js?v=944';
import { landCanvas } from './icons-land.js?v=944';
import { townCanvas } from './icons-town.js?v=944';

export const SIZE = 48;
const hx = s => s.split(' ').map(c => '#' + c), { hypot, max, min, round } = Math;
const RIM = [null, hx('4a2a2c 74443a 9c6446 c08656 dcae78 f6dcb0'), hx('3a4258 5c667e 8690a6 b0bac8 d6dee4 f8fcfa'), hx('6a4028 9a6628 c8902c e8b63e f8d766 fff4b8')];
// Cielo (de arriba a abajo) y suelo (del borde con luz a la sombra) de cada grupo.
const SCENE = {
  wild: [hx('7fb8d8 9accdf b9dfe2'), hx('98cc64 6fb04a 4f963f 3c7a3a')], people: [hx('7a5a8a c07a7c eaa878'), hx('b8a45c 8f8a48 6c7440 4e5c38')],
  realm: [hx('5a86b8 80a8cc b0cadc'), hx('8cbc5c 64a048 4a8640 386c3a')], god: [hx('2c2a50 4c3c6a 8a5670'), hx('7a6a68 5c505a 463e4c 34303e')], secret: [hx('16323e 1e4a54 2c6a6c'), hx('5a9a80 3e7a6c 2e6058 224a4a')],
  rescue: [hx('7fb8d8 9accdf b9dfe2'), hx('98cc64 6fb04a 4f963f 3c7a3a')], power: [hx('2c2a50 4c3c6a 8a5670'), hx('7a6a68 5c505a 463e4c 34303e')], world: [hx('5a86b8 80a8cc b0cadc'), hx('8cbc5c 64a048 4a8640 386c3a')],
  cherry: [hx('8a9ccc c4a8cc ecc4d4'), hx('f4b8cc d890ac a8708c 7a4c68')], ash: [hx('3a2430 7a3a34 c8683c'), hx('6a5a58 4c4044 383038 282430')],   // los cerezos; un incendio
  frost: [hx('8ea6c4 aec4d8 d0dfe8'), hx('ffffff dfe9f2 bccfe0 98b0c8')], ice: [hx('8ea6c4 aec4d8 d0dfe8'), hx('a8dce8 5a9cc0 3f7ca8 2f628c')], sea: [hx('7fb8d8 9accdf b9dfe2'), hx('8fd0e0 3a86c8 2c6cac 24568c')],
  deep: [hx('5aa8cc 3c84b4 2c6a9c'), hx('e2d3ae cbb78e a8926a 7e6b4a')],   // el fondo de la costa: agua y arena
  night: [hx('1c2c58 1a3a6a 18305a'), hx('8a86a0 6c6a88 545272 3c3a58')],   // lo mismo, de noche
  savanna: [hx('e0a060 ecbc78 f6dc9c'), hx('e6cf78 c9b95a a8944a 84743c')], desert: [hx('3a3560 5a4a78 8c6480'), hx('eec486 dca764 b8844e 94683e')], jungle: [hx('3f8a80 5aa890 86c8a0'), hx('4f9c58 2c7348 235c3c 1a4630')],
};
const LAND = { ronda: 'night', piegrande: 'jungle', tortuga: 'savanna', pez: 'sea', zafo: 'savanna', salvavidas: 'sea', hielito: 'frost', varados: 'sea', llamas: 'ash', mojado: 'ash', bombero: 'ash', separa: 'people', pesada: 'sea', amigo: 'people', rosa: 'cherry', celestina: 'world', domicilio: 'savanna', gallinero: 'world', citaciega: 'world', cocopueblo: 'people', coleccion: 'world', valiente: 'savanna', hormiga: 'world', calor: 'desert', islita: 'sea', puente: 'sea', lavatierra: 'sea', oasis: 'desert', elefhielo: 'ice', tortugavuela: 'savanna',
  rugido: 'savanna', leoncito: 'savanna', pichon: 'frost', hielo: 'ice', blanco: 'frost', orcas: 'sea', crac: 'savanna', velorio: 'savanna', escuela: 'savanna', pinzas: 'desert', perezoso: 'jungle', boa: 'jungle', pisada: 'desert', piedrita: 'frost', carnada: 'sea', lago: 'sea', soga: 'sea', alcecito: 'frost', planta: 'frost', cruce: 'ice', rompehielos: 'ice', puas: 'savanna', espuma: 'savanna', torre: 'savanna', baobab: 'savanna', clan: 'savanna', crecida: 'sea', nadadora: 'sea', martillo: 'sea', cunamar: 'sea', balsa: 'sea', pradera: 'deep', corriente: 'deep', hondo: 'deep', limpieza: 'deep', colonia: 'deep', pedazo: 'deep', nochecoral: 'night', color: 'deep', lentos: 'deep', pulpocangrejo: 'sea', puertapiedra: 'deep', tinta: 'deep', invisible: 'deep', ochobrazos: 'deep', ajolote: 'sea', ajolotepata: 'sea', ajolotecria: 'sea', coraje: 'sea', lombrihoja: 'night', lombricitas: 'night', manadanueva: 'savanna', vuelvecasa: 'ice', arrebato: 'sea' };   // las que pasan en una tierra con sus propios colores
const make = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function trim(src) {                                                    // el dibujo sin lo vacío de alrededor
  const W = src.width, H = src.height, d = readPixels(src.getContext('2d')).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
  if (x1 < 0) return src;
  const [c, g] = make(x1 - x0 + 1, y1 - y0 + 1); g.drawImage(src, -x0, -y0); return c;
}
const COL = { camazotz: '#5d4c4a', socavon: '#8c8c96', encono: '#8a9a5e', raigon: '#6f7f4e', amasijo: '#8a7ac0', engendro: '#b08a72', lobizon: '#6b7078', aracne: '#6e4c34', sobek: '#66704a', atomo: '#8d6f4a', bigfoot: '#6e4a34', coloso: '#6e4a5a', gorilla: '#4a4446', lion: '#cfa05c', bear: '#6b4a2e', rabbit: '#b59a7a', wolf: '#8d9299', fox: '#d9772b', deer: '#a8703f', moose: '#5a4030', unicorn: '#eef0f4', cow: '#c98b5a', sheep: '#eeeae0', cerdoli: '#7a5d4c', goat: SPECIES.goat.colors[0], elephant: SPECIES.elephant.colors[0], meerkat: SPECIES.meerkat.colors[0], otter: SPECIES.otter.colors[0], dog: SPECIES.dog.colors[0], cat: SPECIES.cat.colors[0], snake: SPECIES.snake.colors[0], boa: SPECIES.boa.colors[0] };
const beast = (id, sex = 'M', young = false, color = COL[id]) => beastFrame(id, { sex, color, young, q: 0.37, shrink: (young ? 0.65 : sex === 'F' ? SPECIES[id].fem ?? 1 : 1) * (SPECIES[id].scale ?? 1) });
const who = (color, sex = 'M', o = {}) => humanFrame({ color, hair: o.hair ?? '#5a3a22', skin: '#d9a47a' }, sex, o);
const bowl = () => { const [c, g] = make(11, 7); for (const [x, y, w, h, q] of [[1, 2, 9, 3, '#8a5638'], [2, 5, 7, 1, '#6a3e2a'], [0, 1, 11, 1, '#b87a50'], [1, 0, 9, 1, '#f8f4ea'], [3, 0, 3, 1, '#ffffff'], [1, 3, 2, 1, '#b87a50']]) { g.fillStyle = q; g.fillRect(x, y, w, h); } return c; };   // el cuenco de leche de las hadas
const steak = () => { const [c, g] = make(15, 9); for (const [x, y, w, h, q] of [[0, 7, 15, 2, '#4f7c3a'], [2, 6, 11, 1, '#6f9c4c'], [1, 2, 7, 5, '#8f2f2c'], [1, 2, 7, 1, '#c65a4e'], [7, 1, 7, 5, '#a03a34'], [7, 1, 7, 1, '#d06a5c'], [3, 4, 3, 1, '#e8b0a0'], [9, 3, 3, 1, '#e8b0a0'], [13, 2, 1, 3, '#f0e4cc']]) { g.fillStyle = q; g.fillRect(x, y, w, h); } return c; };   // la carne que le dejan al dragón
const RED = '#c0504d', BLUE = '#4a78a8', GREEN = '#5a8a4a', OCHRE = '#c8963c';
// Qué se ve en cada una: [dibujo, x del centro, y del pie, espejo, entero aunque el aro lo corte]. El centro de la medalla es 24, y el suelo empieza en 32.
const ART = {
  cronica: () => [[landCanvas('annals'), 24, 44]],
  cria: () => [[beast('deer', 'F'), 20, 38], [beast('deer', 'F', true), 34, 40]], crias: () => [[beast('rabbit'), 14, 34], [beast('rabbit', 'F'), 34, 35, 1], [beast('rabbit', 'F', true), 19, 41], [beast('rabbit', 'M', true), 30, 42, 1]],
  caceria: () => [[beast('wolf'), 24, 38]], viejo: () => [[portrait('tortoise'), 24, 38]], osera: () => [[beast('bear'), 24, 40, 0, 1]], nuez: () => [[portrait('monkey'), 24, 39]],
  cerdoli: () => [[beast('cerdoli'), 27, 34], [beast('cerdoli', 'F', true), 21, 41]], ballenita: () => [[portrait('whale'), 23, 37, 0, 1]], duelo: () => [[portrait('jaguar'), 21, 31], [portrait('caiman'), 26, 41, 1, 1]],
  anio: () => [[half(treeFrame('oak', 'green0', 1)), 24, 39]], cinco: () => [[half(treeFrame('oak', 'orange', 0)), 15, 36], [half(treeFrame('oak', 'green0', 2)), 33, 36], [half(treeFrame('pine', 'pine', 0)), 24, 41]],
  todas: () => [[portrait('owl'), 13, 31], [portrait('duck'), 35, 33, 1], [beast('fox'), 22, 41]],
  reloj: () => [[humanFrame({ color: '#a37c54', hair: '#6e3a20', skin: '#e0ac86', race: 'neander' }, 'M', { seed: 0.05 }), 24, 40]],
  orc: () => [[humanFrame({ color: '#8a4636', hair: '#2e2620', skin: '#8a9a5e', race: 'orc' }, 'M', { seed: 0.05 }), 24, 40]],
  elf: () => [[humanFrame({ color: '#5f8a4a', hair: '#e2c878', skin: '#f0d3b8', race: 'elf' }, 'F', { seed: 0.05 }), 24, 40]],
  dwarf: () => [[humanFrame({ color: '#a8483a', hair: '#b8562a', skin: '#d99a78', race: 'dwarf' }, 'M', { seed: 0.05 }), 24, 40]],
  alien: () => [[humanFrame({ color: '#5a6ab0', skin: '#8fcf9c', race: 'alien', lamp: '#7ff0e0' }, 'M', {}), 24, 40]],
  persona: () => [[who(RED), 24, 40]], fogata: () => [[townCanvas('camp'), 24, 40]], techo: () => [[townCanvas('hut'), 24, 40]],
  hijo: () => [[who(GREEN, 'F'), 18, 39], [who(OCHRE, 'M', { young: true }), 31, 41]], nieto: () => [[who(BLUE, 'M', { old: true, hair: '#b0a8a0' }), 13, 38], [who(RED, 'F'), 24, 38], [who(OCHRE, 'M', { young: true }), 35, 40]],
  rebano: () => [[beast('cow', 'F'), 27, 35], [beast('sheep', 'F'), 18, 41]], oficio: () => [[townCanvas('smithy'), 24, 40]],
  suenos: () => [[who(BLUE, 'F'), 24, 41], [iconCanvas('star'), 13, 22], [iconCanvas('star'), 35, 20]], invierno: () => [[townCanvas('hut2'), 24, 41], [iconCanvas('snow'), 12, 21], [iconCanvas('snow'), 37, 19]],
  veinte: () => [[townCanvas('hut2'), 16, 36], [townCanvas('hut'), 33, 40]], sesenta: () => [[townCanvas('mill'), 24, 28], [townCanvas('hut3'), 12, 36], [townCanvas('hut3'), 37, 36], [townCanvas('hut'), 24, 43]],
  castillo: () => [[townCanvas('hall', '#d23a4a'), 24, 42]], muralla: () => [[townCanvas('wall'), 24, 39]], talleres: () => [[townCanvas('mill'), 24, 41]],
  obsidiana: () => [[iconCanvas('obsidian') ?? shard(), 24, 39]], puerto: () => [[Object.values(boatArt('boat')).find(o => o?.getContext), 24, 39]], corona: () => [[who(RED, 'M', { crown: 1 }), 24, 41]],
  heredero: () => [[who(RED, 'M', { crown: 1, old: true, hair: '#b0a8a0' }), 16, 39], [who(BLUE, 'F', { crown: 1 }), 32, 41]], pueblos: () => [[townCanvas('hall', '#d23a4a'), 24, 32], [townCanvas('hut2'), 9, 42], [townCanvas('hut'), 39, 42]],
  volcan: () => [[landCanvas('erupt'), 24, 44, 0, 1]], tierra: () => [[landCanvas('raise'), 24, 44, 0, 1]], arca: () => [[beast('sheep', 'F'), 15, 34], [portrait('jaguar'), 32, 35, 1], [portrait('frog'), 15, 41], [portrait('tortoise'), 30, 42]],
  cero: () => [[saplingFrame('oak', 'green0', 1), 24, 39]],
  varado: () => [[portrait('shark'), 24, 38, 0, 1]], actor: () => [[portrait('duck'), 14, 39], [beast('fox'), 31, 37, 1]], panal: () => [[portrait('bee'), 24, 32]], nadar: () => [[portrait('shark'), 24, 41, 0, 1], [iconCanvas('skull'), 24, 22]],
  cueva: () => [[beast('bear'), 9, 37, 0, 1], [beast('bear', 'F'), 41, 41, 1, 1]], rayo: () => [[half(treeFrame('oak', 'green1', 1)), 24, 40], [bolt(), 26, 26]],
  mudanza: () => [[half(beast('goat', 'F')), 36, 32], [beast('goat'), 19, 41]], enboca: () => [[portrait('caiman'), 24, 40, 0, 1]], panzaarriba: () => [[turned(half(portrait('tortoise'))), 33, 37], [half(portrait('tortoise')), 16, 38]],
  golondrinas: () => [[portrait('eagle'), 25, 38], [half(portrait('swallow')), 13, 20], [half(portrait('swallow')), 35, 18, 1]], carnada: () => [[portrait('heron'), 21, 38], [portrait('trucha'), 34, 43]],
  pichon: () => [[portrait('penguin'), 18, 38], [portrait('penguin'), 31, 40, 1]], hielo: () => [[lifeCanvas('iceberg'), 24, 41, 0, 1], [portrait('seal'), 24, 30]], blanco: () => [[beast('fox', 'M', false, '#f0f2f6'), 24, 39]],
  orcas: () => [[portrait('orca'), 24, 40, 0, 1]], crac: () => [[half(beast('elephant')), 18, 38], [half(treeFrame('oak', 'green0', 0)), 37, 40]], velorio: () => [[half(beast('elephant')), 16, 37], [half(beast('elephant', 'F', true)), 33, 37, 1], [bones(), 25, 41]],
  escuela: () => [[beast('meerkat', 'F'), 17, 39], [beast('meerkat', 'M', true), 32, 41, 1]], pinzas: () => [[portrait('scorpion'), 14, 33], [portrait('scorpion'), 34, 33, 1]],
  perezoso: () => [[portrait('sloth'), 24, 36]], boa: () => [[beastFrame('boa', { color: COL.boa, pose: 'lie', shrink: SPECIES.boa.scale ?? 1 }), 24, 41, 0, 1]],
  cesta: () => [[who(GREEN, 'F'), 17, 40], [basket(), 33, 41]], cana: () => [[who(BLUE), 16, 40], [rod(), 31, 36], [portrait('trucha'), 38, 42]],
  entretodos: () => [[townCanvas('hut2'), 24, 35], [who(RED), 12, 42], [who(GREEN, 'F'), 36, 42]], cuento: () => [[townCanvas('camp'), 24, 42], [who(OCHRE, 'F'), 10, 38], [who(BLUE), 38, 38]],
  paces: () => [[who(RED), 16, 40], [who(BLUE), 32, 40], [iconCanvas('heart'), 24, 20]], adios: () => [[tombFrame({ rite: 'bury', seed: 1 }), 29, 40], [who(BLUE, 'F'), 13, 41]],
  lago: () => [[portrait('carpa'), 17, 37], [portrait('trucha'), 31, 41, 1]], noquiero: () => [[who(RED, 'M', { crown: 1 }), 14, 38], [who(OCHRE), 32, 41], [cross(), 24, 18]],
  mina: () => [[mineCanvas({ x: 3, y: 4, prog: 1, got: 20 }), 24, 41, 0, 1]], arreglo: () => [[half(ruinFrame({ was: 'hut', level: 2, how: 'old', wear: 0.35 }).c), 15, 38], [townCanvas('hut2'), 32, 41]], lampara: () => [[townCanvas('hut3'), 24, 40], [lamp(), 24, 21]],
  ballenero: () => [[Object.values(boatArt('whaler')).find(o => o?.getContext), 24, 41]], alianza: () => [[who(RED, 'M', { crown: 1 }), 14, 40], [who(BLUE, 'F', { crown: 1 }), 34, 40], [iconCanvas('star'), 24, 20]],
  paz: () => [[iconCanvas('sword'), 24, 24], [who(RED), 14, 41], [who(BLUE), 34, 41]], coronas: () => [[who(RED, 'M', { crown: 1 }), 11, 38], [who(GREEN, 'F', { crown: 1 }), 24, 41], [who(BLUE, 'M', { crown: 1 }), 37, 38]],
  mano: () => [[landCanvas('hand'), 24, 43, 0, 1]], meteoro: () => [[landCanvas('meteor'), 24, 43, 0, 1]], balanza: () => [[landCanvas('balance'), 24, 43, 0, 1]], sana: () => [[landCanvas('waste'), 24, 44, 0, 1], [saplingFrame('oak', 'green0', 1), 24, 32]],
  pinceles: () => [[landCanvas('cherry'), 24, 44, 0, 1]], noe: () => [[beast('elephant'), 27, 34], [portrait('penguin'), 12, 39], [beast('fox'), 33, 42], [portrait('frog'), 21, 42]],
  topo: () => [[portrait('mole'), 24, 39, 0, 1]], torito: () => [[half(portrait('isoca')), 14, 41], [portrait('torito'), 27, 36]], libelula: () => [[portrait('dragonfly'), 24, 27], [half(portrait('nymph')), 24, 41]],
  tela: () => [[web(), 24, 41], [half(portrait('spider')), 24, 32]], colores: () => [[portrait('chameleon'), 15, 34], [tinted(portrait('chameleon'), '#e8a02c'), 33, 40, 1]], zorritos: () => [[beast('fox', 'F'), 19, 36], [beast('fox', 'M', true), 36, 41, 1]],
  crecida: () => [[portrait('trucha'), 17, 33], [portrait('carpa'), 30, 41]], nadadora: () => [[beast('otter', 'F', true), 24, 37, 0, 1]],
  rugido: () => [[beast('lion'), 24, 40, 0, 1]], leoncito: () => [[beast('lion', 'F'), 17, 38], [beast('lion', 'M', true), 35, 42, 1]],
  alcecito: () => [[beast('moose', 'M', true), 24, 41, 0, 1]], planta: () => [[beast('moose'), 16, 39], [half(beast('wolf')), 37, 40, 1]], cruce: () => [[lifeCanvas('iceberg'), 34, 32, 0, 1], [portrait('penguin'), 15, 40]],
  puas: () => [[portrait('hedgehog'), 24, 38]], torre: () => [[landCanvas('mound'), 24, 44, 0, 1]], baobab: () => [[half(treeFrame('baobab', 'baobab', 0)), 34, 37], [half(beast('elephant')), 15, 40]],
  clan: () => [[beast('meerkat', 'F'), 12, 37], [beast('meerkat'), 24, 35], [beast('meerkat', 'M', true), 36, 39, 1]], mascota: () => [[beast('dog'), 17, 38], [beast('cat', 'F', false, '#8a8a92'), 32, 42, 1]], ladrido: () => [[beast('dog'), 17, 40], [half(beast('wolf')), 37, 34]],
  vasijas: () => [[townCanvas('camp'), 24, 35], [potsFrame(3, 0, 0), 24, 42]], ladrillo: () => [[townCanvas('hut3b'), 24, 40]], escudo: () => [[shield(), 24, 38]], guardia: () => [[who(RED), 14, 40], [half(beast('bear')), 34, 39]],
  hermanos: () => [[iconCanvas('sword'), 24, 21], [who(RED), 12, 38], [who(RED), 24, 41], [who(RED), 36, 38]], puntales: () => [[mineCanvas({ x: 3, y: 4, prog: 1, got: 0 }), 24, 39, 0, 1], [pebble(), 15, 42], [pebble(), 22, 43, 1], [pebble(), 33, 42]], planes: () => [[townCanvas('hut'), 24, 40], [cross(), 24, 24]],
  tortuga: () => [[turned(half(portrait('tortoise'))), 24, 41], [landCanvas('handOpen'), 25, 31]], sol: () => [[landCanvas('sun'), 24, 44, 0, 1]], elementos: () => [[half(landCanvas('fire')), 14, 26], [half(landCanvas('water')), 34, 26], [half(landCanvas('lava')), 14, 42], [half(landCanvas('quake')), 34, 42]],
  enjambre: () => [[landCanvas('hive'), 24, 42]], rompehielos: () => [[lifeCanvas('iceberg'), 24, 41, 0, 1], [crack(), 24, 37]], cena: () => [[portrait('spider'), 19, 35], [half(portrait('spider')), 36, 41, 1], [iconCanvas('heart'), 34, 22]], espuma: () => [[portrait('hedgehog'), 22, 39], [foam(), 35, 38]],
  martillo: () => [[portrait('seaotter'), 27, 40, 0, 1], [pebble(), 22, 28]], cunamar: () => [[portrait('seaotter'), 24, 40, 0, 1], [half(portrait('seaotter')), 25, 29]], balsa: () => [[portrait('seaotter'), 21, 37], [portrait('seaotter'), 27, 43, 1], [kelp(), 9, 44], [kelp(), 40, 44, 1]],
  pradera: () => [[kelp(), 11, 36], [kelp(), 38, 35, 1], [portrait('seaotter'), 24, 22], [portrait('urchin'), 16, 42], [portrait('urchin'), 32, 41]], corriente: () => [[half(portrait('urchin')), 11, 18], [half(portrait('clam')), 23, 22], [half(portrait('urchin')), 33, 28], [portrait('urchin'), 24, 42]], hondo: () => [[portrait('seaotter'), 24, 22], [portrait('clam'), 24, 42]],
  ronda: () => [[herbFrame('shroom', 3, 0), 11, 36], [herbFrame('shroom', 2, 1), 37, 36], [portrait('fairy'), 24, 36], [herbFrame('shroom', 3, 2), 17, 44], [herbFrame('shroom', 3, 1), 31, 44]], cuenco: () => [[bowl(), 15, 42], [portrait('fairy'), 31, 40, 1]],
  unileyenda: () => [[beast('unicorn'), 24, 30], [who(RED, 'F'), 11, 43], [who(BLUE), 24, 44], [who(OCHRE), 37, 43]], guardauni: () => [[half(beast('unicorn')), 37, 40], [who(GREEN), 22, 41], [iconCanvas('sword'), 9, 30]],
  floresuni: () => [[tombFrame({ rite: 'bury', beast: 1, seed: 1 }), 24, 40]], perdonuni: () => [[beast('unicorn'), 30, 41], [half(who('#8a8a96')), 10, 42]],
  plantado: () => [[half(portrait('dragon')), 33, 34], [who(RED), 13, 42]], tributo: () => [[half(portrait('dragon')), 27, 30], [steak(), 24, 43, 0, 1]], teniarazon: () => [[beast('bigfoot'), 24, 38], [who(BLUE), 10, 43], [who(OCHRE, 'F'), 38, 43, 1]], lasespera: () => [[who(GREEN, 'F'), 14, 42], [portrait('fairy'), 33, 30, 1]],
  agualimpia: () => [[beast('unicorn'), 21, 42], [half(landCanvas('water')), 38, 41]], falda: () => [[who(GREEN, 'F'), 11, 41], [beast('unicorn'), 31, 41, 1]],
  olvido: () => [[portrait('squirrel'), 16, 41], [saplingFrame('oak', 'green0', 1), 35, 41]], truco: () => [[portrait('squirrel'), 16, 41], [half(portrait('squirrel')), 37, 40, 1]],
  ajolote: () => [[portrait('axolotl'), 24, 38]], ajolotepata: () => [[kelp(), 8, 42], [portrait('axolotl'), 26, 38]], ajolotecria: () => [[half(portrait('axolotl')), 24, 30], [half(half(portrait('axolotl'))), 11, 43], [half(half(portrait('axolotl'))), 24, 45], [half(half(portrait('axolotl'))), 37, 43]],
  pulpocangrejo: () => [[half(portrait('octopus')), 17, 28], [portrait('crab'), 31, 42]], puertapiedra: () => [[half(portrait('octopus')), 24, 32], [pebble(), 13, 42], [pebble(), 24, 44, 1], [pebble(), 35, 42]],
  tinta: () => [[inkCloud(), 32, 34], [half(portrait('octopus')), 16, 40]], invisible: () => [[kelp(), 9, 42], [half(portrait('octopus')), 24, 38], [kelp(), 40, 43, 1]], ochobrazos: () => [[half(portrait('octopus')), 24, 33], [half(half(portrait('octopus'))), 12, 43], [half(half(portrait('octopus'))), 24, 45], [half(half(portrait('octopus'))), 36, 43]],
  coraje: () => [[half(beast('deer', 'F')), 14, 34], [portrait('caiman'), 30, 42, 1]], arrebato: () => [[portrait('seaotter'), 23, 42, 0, 1], [portrait('clam'), 23, 28]],
  lombrihoja: () => [[wormy(), 19, 41], [leaf(), 32, 34]], lombricitas: () => [[wormy(), 15, 40], [wormy(), 33, 40, 1], [iconCanvas('heart'), 24, 22]], hocico: () => [[beast('boar'), 20, 36], [wormy(), 33, 44]],
  rama: () => [[half(treeFrame('oak', 'green0', 1)), 35, 38], [beast('bear'), 15, 41], [apple(), 24, 25]], manadanueva: () => [[beast('lion'), 27, 40, 1], [half(beast('lion', 'F')), 9, 34]],
  vuelvecasa: () => [[lifeCanvas('iceberg'), 37, 29, 0, 1], [wading(beast('wolf')), 19, 40]],
  limpieza: () => [[portrait('coral20'), 24, 43], [portrait('pezloro'), 20, 25], [half(portrait('urchin')), 37, 42]], colonia: () => [[half(portrait('coral11')), 13, 40], [half(half(portrait('coral00'))), 25, 41], [half(portrait('coral22')), 36, 42]], pedazo: () => [[portrait('coral00'), 17, 42], [half(portrait('coral00')), 36, 43, 1]],
  nochecoral: () => [[portrait('coral30'), 24, 43], ...[[13, 16], [19, 21], [24, 13], [29, 19], [35, 15], [33, 25], [15, 26], [24, 25]].map(([x, y]) => [egg(), x, y])], color: () => [[tinted(portrait('coral00'), '#ffffff'), 14, 42], [portrait('coral01'), 34, 42, 1]], lentos: () => [[portrait('coral21'), 13, 42], [portrait('coral12'), 35, 42, 1], [iconCanvas('sword'), 24, 24]],
  muerta: () => [[turned(beast('snake')), 24, 38, 0, 1]], piedrita: () => [[portrait('penguin'), 20, 39], [pebble(), 34, 40]], pisada: () => [[portrait('scorpion'), 24, 33]], soga: () => [[portrait('whale'), 23, 38, 0, 1], [rope(), 34, 33]],
  // al rescate
  pez: () => [[hand(), 27, 25], [portrait('trucha'), 24, 38]], perdido: () => [[beast('elephant', 'F'), 27, 36], [half(beast('elephant', 'F', true)), 12, 42]], zafo: () => [[half(beast('lion')), 14, 40], [hand(), 34, 25], [half(beast('deer', 'F')), 33, 32]],
  salvavidas: () => [[wading(who(BLUE)), 17, 40], [ring(), 33, 41]], sed: () => [[beast('deer', 'F'), 21, 36], [pond(), 31, 44]], hielito: () => [[iconCanvas('snow'), 13, 21], [hand(), 27, 24], [portrait('chameleon'), 24, 38]],
  varados: () => [[portrait('orca'), 23, 35, 0, 1], [pond(), 34, 45], [pond(), 14, 46]], llamas: () => [[flame(), 15, 30], [flame(), 24, 28], [flame(), 32, 31], [beast('sheep', 'F'), 24, 39], [pond(), 24, 45]], mojado: () => [[who(RED), 24, 42], [drops(), 24, 24]],
  bombero: () => [[half(treeFrame('oak', 'green1', 1)), 24, 41], [flame(), 14, 41], [flame(), 35, 42], [drops(), 24, 20]], garras: () => [[half(portrait('dragon')), 24, 28], [beast('sheep'), 24, 42]], dragon: () => [[portrait('dragon'), 24, 41, 0, 1]], lejos: () => [[half(townCanvas('hut2')), 12, 32], [half(townCanvas('hut')), 24, 32], [half(beast('bear')), 29, 42], [cross(), 37, 24]], separa: () => [[who(RED), 11, 41], [who(BLUE), 37, 41], [hand(), 24, 34]],
  // tu mano
  coleccion: () => [[hand(), 24, 22], [half(beast('elephant')), 14, 33], [portrait('penguin'), 33, 33], [half(beast('fox')), 15, 42], [portrait('frog'), 31, 42]], valiente: () => [[beast('lion'), 24, 40, 0, 1], [hand(), 24, 21]], pesada: () => [[portrait('whale'), 23, 38, 0, 1], [hand(), 24, 22]],
  hormiga: () => [[hand(), 24, 27], [portrait('ant'), 24, 38]], domicilio: () => [[beast('lion', 'F'), 19, 35], [hand(), 34, 30], [beast('rabbit', 'F', false, '#e8dcc4'), 33, 42, 1]], gallinero: () => [[beast('fox'), 16, 37], [beast('chicken', 'F', false, '#f4f0e4'), 34, 42, 1]],
  celestina: () => [[beast('goat'), 12, 41], [beast('goat', 'F', false, '#b08a5e'), 35, 41, 1], [iconCanvas('heart'), 24, 21]], citaciega: () => [[beast('boar'), 15, 34], [beast('pig', 'F', false, SPECIES.pig.colors[0]), 32, 42, 1], [iconCanvas('heart'), 33, 21]],
  amigo: () => [[beast('dog'), 14, 41], [who(OCHRE, 'M', { young: true }), 31, 41], [iconCanvas('heart'), 23, 21]], rosa: () => [[half(landCanvas('cherry')), 35, 33], [tinted(portrait('chameleon'), '#d0386c'), 22, 41]], calor: () => [[portrait('penguin'), 24, 40], [iconCanvas('sun') ?? landCanvas('sun'), 37, 19]],
  // tus poderes
  choque: () => [[half(landCanvas('lava')), 24, 43], [drops(), 24, 22]], vaca: () => [[twister(), 27, 43, 0, 1], [half(beast('cow', 'F')), 17, 26]], calesita: () => [[twister(), 24, 43, 0, 1], [half(beast('sheep', 'F')), 12, 20], [half(beast('fox')), 36, 28, 1], [portrait('frog'), 14, 37]],
  rayocaza: () => [[beast('wolf'), 17, 41], [bolt(), 17, 28], [half(beast('rabbit')), 36, 40]], rebelion: () => [[who(RED, 'M', { crown: 1 }), 24, 33], [who(GREEN, 'F'), 12, 42], [who(OCHRE), 36, 42], [iconCanvas('sword'), 24, 44]],
  rezo: () => [[landCanvas('pray'), 24, 42]], diosquerido: () => [[half(landCanvas('faith')), 24, 24], [who(OCHRE, 'F'), 12, 42], [who(GREEN), 24, 43], [who(BLUE, 'F'), 36, 42]], diostemido: () => [[half(landCanvas('bolt')), 24, 24], [who(RED), 12, 42], [who(BLUE, 'F'), 36, 42]],
  ofrenda: () => [[half(altarFrame({ lv: 2, parts: 0, god: 'you', race: 'human', gifts: ['bread', 'flowers'] })), 24, 42]], porcarino: () => [[half(altarFrame({ lv: 2, parts: 0, god: 'you', race: 'human', gifts: ['flowers', 'flowers', 'honey'] })), 24, 37], [who(OCHRE, 'F'), 10, 42], [who(GREEN), 38, 42], [iconCanvas('heart'), 24, 15]],
  perdon: () => [[landCanvas('pray'), 24, 42], [iconCanvas('heart'), 24, 16]], senegaron: () => [[half(landCanvas('bolt')), 24, 22], [who(RED), 10, 41], [who(GREEN, 'F'), 19, 43], [who(BLUE), 29, 43], [who(OCHRE, 'F'), 38, 41]],
  cumplido: () => [[townCanvas('hut'), 32, 37], [who(OCHRE, 'F'), 14, 41]], todosuna: () => [[townCanvas('hut2'), 24, 32], [who(RED), 10, 39], [who(BLUE, 'F'), 19, 42], [who(GREEN), 29, 42], [who(OCHRE, 'F'), 38, 39]],
  nave: () => [[half(landCanvas('ship')), 24, 30]], navesuelta: () => [[ufo(), 24, 20], [bolt(), 14, 26], [half(beast('cow', 'F')), 28, 41]], navemano: () => [[ufo(), 24, 17], [half(beast('sheep', 'F')), 17, 34], [hand(), 32, 36]],
  platocae: () => [[wreckPic({ k: 'plato', n: 1, sd: 0 }), 24, 38]], naveflecha: () => [[ufo(), 24, 16], [who(OCHRE), 15, 42], [who(GREEN, 'F'), 33, 42]], navecae: () => [[half(wreckPic({ k: 'madre', n: 0, sd: 0 })), 24, 38]],
  mercadomano: () => [[townCanvas('market'), 24, 40], [hand(), 34, 22]],
  ola: () => [[half(landCanvas('wave')), 24, 30]], avisaola: () => [[who(BLUE), 15, 41], [half(landCanvas('wave')), 31, 34]],
  elegido: () => [[portrait('dragon'), 32, 30, 0, 1], [who(BLUE), 16, 43], [iconCanvas('star'), 26, 14]], leyenda: () => [[tombFrame({ rite: 'bury', seed: 2 }), 33, 42], [who(OCHRE), 18, 43], [iconCanvas('crown'), 19, 14]],
  revive: () => [[tombFrame({ rite: 'bury', seed: 1 }), 24, 42], [iconCanvas('star'), 24, 20]], ultimorama: () => [[half(treeFrame('oak', 'green0', 1)), 24, 33], [who(OCHRE, 'F'), 24, 43], [iconCanvas('star'), 24, 13]], reencuentro: () => [[who(BLUE), 17, 41], [who(OCHRE, 'F'), 31, 41], [iconCanvas('heart'), 24, 17]],
  milagro: () => [[bolt(), 12, 27], [who(OCHRE, 'F'), 24, 38], [iconCanvas('star'), 36, 14]], seguidores: () => [[iconCanvas('star'), 24, 13], [who(RED), 9, 41], [who(BLUE), 39, 41], [who(OCHRE, 'F'), 24, 42]],
  envos: () => [[beast('bear'), 23, 41], [iconCanvas('heart'), 24, 15]],
  firma: () => [[scroll(), 24, 26], [who(RED, 'M', { crown: 1 }), 12, 42], [who(BLUE, 'F', { crown: 1 }), 36, 42]],
  // hacer mundo
  islita: () => [[isle(), 24, 41], [half(treeFrame('palm', 'palm', 0)), 24, 37]], puente: () => [[isle(), 8, 42], [isle(), 40, 42], [plank(), 24, 41], [half(treeFrame('palm', 'palm', 0)), 10, 37], [half(treeFrame('palm', 'palm', 0)), 38, 37]], lavatierra: () => [[isle(true), 24, 42], [half(landCanvas('lava')), 24, 30]],
  oasis: () => [[pond(), 24, 42], [pond(), 18, 41], [half(treeFrame('palm', 'palm', 0)), 34, 37]], tresreinos: () => [[townCanvas('hall', '#4a78a8'), 24, 31], [townCanvas('hut2'), 11, 43], [townCanvas('hut'), 37, 43], [iconCanvas('crown'), 24, 16]],
  // secretos
  majestad: () => [[hand(), 24, 23], [who(RED, 'M', { crown: 1 }), 24, 41]], elefhielo: () => [[lifeCanvas('iceberg'), 24, 43, 0, 1], [half(beast('elephant')), 24, 31]], cocopueblo: () => [[half(townCanvas('hut2')), 11, 32], [half(townCanvas('hall', '#d23a4a')), 26, 32], [portrait('caiman'), 24, 42, 0, 1]],
  piegrande: () => [[half(treeFrame('pine', 'pine', 0)), 10, 36], [half(treeFrame('pine', 'pine', 0)), 39, 35], [beast('bigfoot'), 24, 41], [half(treeFrame('oak', 'green0', 0)), 36, 45]],
  otravez: () => [[hand(), 24, 25], [beast('sheep', 'F'), 24, 39]], tortugavuela: () => [[turned(half(portrait('tortoise'))), 24, 26], [half(landCanvas('tornado')), 24, 45]],
};
function shapes(w, h, list) { const [c, g] = make(w, h); for (const [col, pts] of list) { g.fillStyle = col; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [p, q] = pts[j]; if (b > y + 0.5 !== q > y + 0.5 && x + 0.5 < (p - a) * (y + 0.5 - b) / (q - b) + a) t = !t; } if (t) g.fillRect(x, y, 1, 1); } } return c; }
const bolt = () => shapes(12, 22, [['#f8d766', [[7, 0], [1, 12], [5, 12], [3, 22], [12, 8], [7, 8], [11, 0]]], ['#fff4c8', [[7, 0], [3, 10], [6, 10], [9, 0]]]]);
const shard = () => shapes(26, 24, [['#211b31', [[0, 24], [3, 12], [8, 8], [12, 24]]], ['#493d6c', [[3, 12], [8, 8], [7, 24], [3, 24]]], ['#15111f', [[8, 24], [10, 5], [15, 0], [20, 7], [21, 24]]], ['#31284b', [[10, 5], [15, 0], [15, 24], [9, 24]]], ['#6f629c', [[12, 4], [15, 0], [14, 14], [12, 20]]], ['#a196cc', [[14, 2], [15, 0], [15, 9]]], ['#211b31', [[18, 24], [20, 13], [24, 10], [26, 24]]], ['#6f629c', [[20, 13], [24, 10], [22, 24], [20, 24]]]]);

const turned = src => { const [c, g] = make(src.width, src.height); g.translate(0, src.height); g.scale(1, -1); g.drawImage(src, 0, 0); return c; };   // patas para arriba
const web = () => { const [c, g] = make(34, 34); g.fillStyle = 'rgba(244,250,255,0.75)'; for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) { const u = x - 16.5, v = y - 16.5, d = hypot(u, v), a = Math.atan2(v, u) / Math.PI * 4, k = Math.abs(a - round(a)), r = d * (1 + 0.12 * (0.5 - k)); if (d < 17 && (k * d < 0.72 || (d > 3 && r % 4.4 < 1))) g.fillRect(x, y, 1, 1); } return c; };   // la tela: ocho hilos y sus vueltas
const tinted = (src, col) => { const [c, g] = make(src.width, src.height); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.6; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };
const shield = () => { const [c, g] = make(26, 26), W = hx('4a2a2c 74443a 9c6446 c08656 dcae78'), I = hx('3a4258 5c667e 8690a6 b0bac8 f8fcfa'); for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const u = x - 12.5, v = y - 12.5, d = hypot(u, v), l = -(u + v) / (d || 1) / 1.42; if (d > 13) continue; const p = d < 4.5 ? I[max(0, min(4, round(2 + l * d / 2.4)))] : d > 10.8 ? W[d > 12 ? 0 : l > 0.2 ? 2 : 1] : x % 6 === 2 ? W[1] : W[max(0, min(4, round(2.7 + l * 0.9 - (hash(x / 6 | 0, 1, 4) - 0.5))))]; g.fillStyle = p; g.fillRect(x, y, 1, 1); } return c; };   // tablas, borde de cuero y umbo de hierro
const crack = () => shapes(12, 20, [['#24568c', [[5, 0], [7, 0], [5, 6], [9, 10], [6, 14], [8, 20], [5, 20], [3, 14], [6, 10], [2, 6]]], ['#24568c', [[7, 9], [12, 6], [12, 7], [8, 11]]], ['#24568c', [[4, 13], [0, 16], [0, 17], [5, 15]]]]);
const foam = () => { const [c, g] = make(12, 9); for (const [x, y, r] of [[3, 6, 2.6], [7, 5, 3.2], [10, 7, 1.8], [5, 3, 1.8]]) for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { const d = hypot(i + 0.5 - x, j + 0.5 - y); if (d < r) { g.fillStyle = i + j < x + y - r * 0.4 ? '#ffffff' : d > r - 0.9 ? '#b0c4d8' : '#e4eef6'; g.fillRect(i, j, 1, 1); } } return c; };
const basket = () => shapes(13, 12, [['#6a4a2a', [[2, 5], [3, 1], [6, 0], [10, 1], [11, 5], [9, 5], [9, 2], [4, 2], [4, 5]]], ['#8a6236', [[0, 4], [13, 4], [11, 12], [2, 12]]], ['#b88a50', [[1, 5], [12, 5], [12, 7], [1, 7]]], ['#a87a42', [[2, 9], [11, 9], [11, 10], [2, 10]]], ['#d8b070', [[1, 5], [6, 5], [6, 6], [1, 6]]]]);
const rod = () => shapes(18, 24, [['#6a4a2a', [[0, 22], [13, 0], [15, 0], [2, 24]]], ['#a87a42', [[0, 22], [13, 0], [14, 0], [1, 23]]], ['#e8eef0', [[14, 1], [15, 1], [15, 22], [14, 22]]]]);
const cross = () => shapes(12, 12, [['#7a2a2e', [[0, 2], [2, 0], [6, 4], [10, 0], [12, 2], [8, 6], [12, 10], [10, 12], [6, 8], [2, 12], [0, 10], [4, 6]]], ['#d8484a', [[1, 2], [2, 1], [6, 5], [10, 1], [11, 2], [7, 6], [11, 10], [10, 11], [6, 7], [2, 11], [1, 10], [5, 6]]]]);
const egg = () => shapes(3, 3, [['#f0a0a8', [[0, 0], [3, 0], [3, 3], [0, 3]]], ['#ffe0dc', [[0, 0], [2, 0], [2, 1], [0, 1]]]]);   // los huevos rosados que suben
const kelp = () => { const [c, g] = make(9, 22); for (let y = 0; y < 22; y++) { const x = 4 + round(Math.sin(y / 3.4) * 1.6); g.fillStyle = '#4f7a34'; g.fillRect(x, y, 2, 1); if (y % 4 === 1) { g.fillStyle = '#86a845'; g.fillRect(x + (y % 8 === 1 ? 2 : -2), y, 2, 2); } } return c; };   // un alga larga
const lamp = () => shapes(10, 13, [['#f8d766', [[5, 0], [8, 5], [7, 8], [3, 8], [2, 5]]], ['#fff4c8', [[5, 3], [6, 6], [5, 8], [4, 6]]], ['#9a6628', [[0, 8], [10, 8], [8, 12], [2, 12]]], ['#e8b63e', [[1, 8], [6, 8], [5, 10], [2, 10]]]]);
const bones = () => shapes(16, 6, [['#a89c84', [[0, 1], [3, 1], [12, 3], [15, 3], [15, 6], [12, 6], [3, 4], [0, 4]]], ['#f0e8d4', [[0, 1], [3, 1], [12, 3], [15, 3], [15, 5], [12, 4], [3, 3], [0, 3]]]]);
const inkCloud = () => { const [c, g] = make(24, 20); g.fillStyle = 'rgba(28,22,44,0.8)'; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 8; g.fillRect(round(10 + Math.cos(a) * r), round(8 + Math.sin(a) * r * 0.75), 4, 4); } return c; };   // la tinta del pulpo
const wormy = () => shapes(20, 14, [['#8a4a44', [[0, 14], [1, 7], [5, 4], [9, 6], [11, 9], [14, 8], [15, 3], [18, 1], [20, 3], [18, 9], [14, 12], [9, 12], [6, 8], [4, 9], [4, 14]]], ['#d08a78', [[1, 14], [2, 8], [5, 5], [8, 7], [10, 10], [14, 9], [16, 4], [18, 2], [19, 3], [17, 8], [14, 11], [10, 11], [6, 7], [3, 9], [3, 14]]], ['#f0b4a0', [[2, 8], [5, 5], [7, 6], [5, 6], [3, 9]]], ['#f0b4a0', [[9, 9], [12, 9], [12, 11], [10, 11]]]]);   // una lombriz con su anillo claro
const leaf = () => shapes(13, 10, [['#3c5a26', [[0, 9], [3, 3], [9, 0], [13, 1], [11, 7], [5, 10]]], ['#7a9a3c', [[2, 8], [4, 4], [9, 1], [12, 2], [10, 6], [5, 9]]], ['#c4d070', [[1, 9], [11, 2], [12, 3], [2, 9]]]]);
const apple = () => shapes(7, 8, [['#7a2a2e', [[0, 3], [2, 1], [5, 1], [7, 3], [6, 7], [1, 7]]], ['#d8484a', [[1, 3], [2, 2], [5, 2], [6, 4], [5, 6], [2, 6]]], ['#ffb0a0', [[2, 3], [3, 3], [3, 4], [2, 4]]], ['#4a3020', [[3, 0], [4, 0], [4, 2], [3, 2]]]]);
const wading = src => { const t = trim(src), [c, g] = make(t.width + 6, t.height); g.drawImage(t, 3, 0, t.width, round(t.height * 0.6), 3, round(t.height * 0.4), t.width, round(t.height * 0.6)); g.fillStyle = 'rgba(226,242,250,0.9)'; g.fillRect(0, t.height - 1, t.width + 6, 1); g.fillRect(3, t.height - 3, 3, 1); g.fillRect(t.width - 1, t.height - 3, 3, 1); return c; };   // con el agua hasta el lomo
const pebble = () => shapes(8, 6, [['#5c667e', [[0, 6], [1, 2], [4, 0], [7, 2], [8, 6]]], ['#b0bac8', [[1, 4], [2, 2], [4, 1], [5, 3], [3, 5]]]]);
const hand = () => half(landCanvas('handOpen'));
const pond = () => shapes(20, 8, [['#e8f4fa', [[0, 4], [4, 0], [15, 0], [20, 4], [16, 8], [4, 8]]], ['#3a86c8', [[1, 4], [5, 1], [15, 1], [19, 4], [15, 7], [5, 7]]], ['#8fd0e0', [[5, 2], [11, 2], [11, 3], [4, 3]]]]);
const ring = () => { const [c, g] = make(14, 14); for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const u = x - 6.5, v = y - 6.5, d = hypot(u, v); if (d > 7 || d < 3) continue; g.fillStyle = Math.abs(u) < 1.6 || Math.abs(v) < 1.6 ? (u + v > 3 ? '#b03a3e' : '#e05a54') : u + v > 3 ? '#b0bac8' : '#fbfdff'; g.fillRect(x, y, 1, 1); } return c; };   // el salvavidas
const flame = () => shapes(12, 16, [['#c8402c', [[0, 11], [3, 4], [4, 7], [7, 0], [9, 6], [11, 4], [12, 11], [9, 16], [3, 16]]], ['#f08a34', [[2, 11], [4, 8], [7, 3], [9, 9], [10, 11], [8, 15], [4, 15]]], ['#f8d766', [[4, 12], [6, 8], [8, 12], [7, 15], [5, 15]]]]);
const drops = () => { const [c, g] = make(22, 14); for (const [x, y] of [[1, 2], [6, 7], [11, 1], [15, 8], [20, 3], [2, 10], [10, 10]]) { g.fillStyle = '#3a86c8'; g.fillRect(x, y, 2, 4); g.fillStyle = '#c8ecf8'; g.fillRect(x, y, 1, 2); } return c; };
const ufo = () => half(shipPic('madre', 0));
const twister = () => { const [c, g] = make(34, 32); for (let y = 0; y < 32; y++) { const k = y / 31, R = 16 * (1 - k) ** 1.2 + 2, m = 17 + Math.sin(y / 5) * 2.2 * (1 - k * 0.4); for (let x = 0; x < 34; x++) { const u = (x + 0.5 - m) / R; if (Math.abs(u) > 1) continue; const b = (y + u * 2.4) % 5; g.fillStyle = b < 1.4 ? '#e4e8ec' : u < -0.3 ? '#b8c0c8' : u < 0.5 ? '#949ca8' : '#6c7480'; g.fillRect(x, y, 1, 1); } } return c; };   // el embudo del tornado
const scroll = () => shapes(18, 16, [['#8a6236', [[0, 1], [3, 0], [18, 0], [18, 3], [15, 15], [12, 16], [0, 16], [0, 13]]], ['#f4e6c8', [[2, 2], [16, 1], [14, 14], [1, 14]]], ['#a08868', [[5, 4], [13, 4], [13, 5], [5, 5]]], ['#a08868', [[5, 7], [13, 7], [13, 8], [5, 8]]], ['#c0504d', [[9, 10], [12, 10], [12, 13], [9, 13]]]]);
const isle = burnt => shapes(24, 11, [['#e8f4fa', [[0, 7], [5, 1], [18, 1], [24, 7], [19, 11], [5, 11]]], [burnt ? '#2c2430' : '#e2d3ae', [[2, 7], [6, 2], [17, 2], [22, 7], [18, 10], [6, 10]]], [burnt ? '#4c4048' : '#6fb04a', [[5, 6], [8, 1], [16, 1], [19, 6], [15, 8], [8, 8]]], [burnt ? '#e8703c' : '#98cc64', [[7, 4], [9, 1], [15, 1], [13, 4]]]]);
const plank = () => shapes(18, 7, [['#e2d3ae', [[0, 0], [18, 0], [18, 7], [0, 7]]], ['#6fb04a', [[0, 1], [18, 1], [18, 5], [0, 5]]], ['#98cc64', [[0, 1], [18, 1], [18, 2], [0, 2]]]]);   // la lengua de tierra que une dos islas
const rope = () => shapes(16, 14, [['#6a4a2a', [[14, 0], [16, 1], [8, 8], [9, 11], [4, 14], [3, 12], [7, 10], [6, 7]]], ['#d8b070', [[14, 0], [15, 1], [7, 8], [8, 10], [4, 13], [3, 12], [7, 10], [6, 7]]]]);

function draw(a) {
  const [c, g] = make(SIZE), [sky, land] = SCENE[LAND[a.id] ?? a.group] ?? SCENE.wild, rim = RIM[a.tier], M = SIZE / 2;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {        // adentro del aro: cielo en tres franjas y una lomita
    if (hypot(x + 0.5 - M, y + 0.5 - M) > 20) continue;
    const top = 30 + ((x - M) / 14) ** 2 * 1.4 + (hash(x >> 1, 3, 7) - 0.5) * 1.2, k = y - top;
    g.fillStyle = k < 0 ? sky[y < 15 + (hash(x >> 2, 1, 2) - 0.5) * 3 ? 0 : y < 23 + (hash(x >> 2, 2, 2) - 0.5) * 3 ? 1 : 2] : land[k < 1.2 ? 0 : k < 6 + hash(x >> 1, 5, 1) * 2 ? 1 : k < 11 ? 2 : 3];
    g.fillRect(x, y, 1, 1);
  }
  g.globalCompositeOperation = 'source-atop'; g.imageSmoothingEnabled = false;   // el dibujo no se sale de la escena
  for (const [img, x, y, flip, whole] of ART[a.id]()) {
    let t = trim(img); if (!whole && (t.width > 38 || t.height > 34)) t = half(t);
    const X = round(x - t.width / 2), Y = y - t.height;
    if (flip) { g.save(); g.translate(X + t.width, Y); g.scale(-1, 1); g.drawImage(t, 0, 0); g.restore(); } else g.drawImage(t, X, Y);
  }
  g.globalCompositeOperation = 'source-over';
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {        // el aro: redondeado, con la luz de arriba a la izquierda
    const u = x + 0.5 - M, v = y + 0.5 - M, d = hypot(u, v); if (d > 23.6 || d < 18.8) continue;
    const across = (d - 21.2) / 2.4, l = -(u + v) / d / 1.42;             // across: -1 adentro, 1 afuera
    const t = d > 22.8 ? (l > 0.2 ? 2 : l > -0.4 ? 1 : 0) : 2.5 + l * across * 2.1 + (1 - across * across) * 0.9 + l * 0.7;
    g.fillStyle = rim[max(0, min(5, round(t)))]; g.fillRect(x, y, 1, 1);
  }
  return c;
}
// Sin ganar: la misma, en los verdes grises del panel y con poco contraste. secret: además tapada, con un candado.
function dull(c, secret) {
  const [o, g] = make(SIZE); g.drawImage(c, 0, 0);
  const im = readPixels(g), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const x = (i / 4) % SIZE + 0.5 - SIZE / 2, y = Math.floor(i / 4 / SIZE) + 0.5 - SIZE / 2, l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, k = secret && hypot(x, y) < 18.8 ? 0.12 : 0.1 + round(l * 7) / 7 * 0.52;
    d[i] = 20 + k * 170; d[i + 1] = 29 + k * 178; d[i + 2] = 24 + k * 160;
  }
  g.putImageData(im, 0, 0);
  if (secret) { const l = iconCanvas('lock'); g.globalAlpha = 0.75; g.drawImage(l, round((SIZE - l.width) / 2), round((SIZE - l.height) / 2)); }
  return o;
}
const urls = new Map();
export function medal(a, won = true) {
  const key = a.id + won;
  if (!urls.has(key)) { const c = draw(a); urls.set(key, (won ? c : dull(c, a.group === 'secret')).toDataURL()); }
  return urls.get(key);
}
