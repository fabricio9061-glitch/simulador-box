import { animalFrame } from './hd-animals.js';
import { outlineOf, rimOf } from './pixel-light.js';
// Sprites pixel art de 16x12 mirando a la derecha, armados con letras.
// Cada especie tiene un cuerpo (filas 0-7) y patas (filas 8-11) que cambian por cuadro.
// Letras: W cuerpo, L cuerpo claro, w cuerpo oscuro, S mancha, H cuerno, h cuerno claro, T cola,
// E ojo abierto, N nariz, n nariz oscura, M hocico, U ubre, K pezuña, A oreja, D hocico oscuro,
// f pata lejana, . vacío.

const COW_BODY = [
  '...........H..H.',
  '..........AWWWWA',
  '.LLLLLLLLLWWWEW.',
  'TWWSSSWWWWWWWWMN',
  'TWSSSSWWWWSWWMMn',
  '.WWSSWWWWSSWw...',
  '.WWWWWWWWWWW....',
  '.wwwwwwwUUww....',
];
// f = pata del lado lejano (más oscura), w = pata cercana: al caminar se alternan.
const COW_LEGS = {
  stand: ['..fw....UUfw....', '..fw......fw....', '..fw......fw....', '..KK......KK....'],
  stepA: ['..fw....UUfw....', '.f..w....f..w...', '.f..w....f..w...', '.K..K....K..K...'],
  stepB: ['..wf....UUwf....', '.w..f....w..f...', '.w..f....w..f...', '.K..K....K..K...'],
};
const WOLF_BODY = [
  '...........A.A..',
  '...........AWA..',
  'T.........LWWWW.',
  'TT.LLLLLLLWWEWW.',
  '.TTWWWWWWWWWWWDD',
  '..WWWWWWWWWWWw..',
  '..WWWWWWWWWLL...',
  '..wwwwwwwwwLL...',
];
const WOLF_LEGS = {
  stand: ['...fw.....fw....', '...fw.....fw....', '...fw.....fw....', '...KK.....KK....'],
  stepA: ['...fw.....fw....', '..f..w...f..w...', '..f..w...f..w...', '..K..K...K..K...'],
  stepB: ['...wf.....wf....', '..w..f...w..f...', '..w..f...w..f...', '..K..K...K..K...'],
};
const RABBIT_BODY = [
  '................',
  '................',
  '................',
  '..........AA....',
  '..........AA....',
  '.........WWWW...',
  '...LLLLLWWWEWN..',
  '..TWWWWWWWWWWM..',
];
const RABBIT_LEGS = {
  stand: ['..TWWWWWWWWW....', '...wwwwwwww.....', '...fw....fw.....', '..KK....KK......'],
  stepA: ['..TWWWWWWWWW....', '...wwwwwwww.....', '..f.w...f.w.....', '.K..K..K..K.....'],
  stepB: ['..TWWWWWWWWW....', '...wwwwwwww.....', '...wf....wf.....', '...KK....KK.....'],
};
const BEAR_BODY = [
  '..........A..A..',
  '.........AWWWWA.',
  '..LLLLLLLWWWEWW.',
  '.LWWWWWWWWWWWWDD',
  'WWWWWWWWWWWWWWD.',
  'WWWWWWWWWWWWWW..',
  'WWWWWWWWWWWWW...',
  '.wwwwwwwwwwww...',
];
const BEAR_LEGS = {
  stand: ['.fww.....fww....', '.fww.....fww....', '.fww.....fww....', '.KKK.....KKK....'],
  stepA: ['.fww.....fww....', 'f..ww...f..ww...', 'f..ww...f..ww...', 'K..KK...K..KK...'],
  stepB: ['.wwf.....wwf....', '.ww..f...ww..f..', '.ww..f...ww..f..', '.KK..K...KK..K..'],
};
// Oveja: L lana, W cara oscura. Gallina: H cresta, D pico, T cola.
const SHEEP_BODY = [
  '................',
  '..........AWA...',
  '...LLLLLLLWWWW..',
  '.LLLLLLLLLWWEWN.',
  'LLLLLLLLLLLWWWM.',
  'LLLLLLLLLLLL....',
  '.LLLLLLLLLLL....',
  '..SSSSSSSSS.....',
];
const SHEEP_LEGS = {
  stand: ['...fw.....fw....', '...fw.....fw....', '...fw.....fw....', '...KK.....KK....'],
  stepA: ['...fw.....fw....', '..f..w...f..w...', '..f..w...f..w...', '..K..K...K..K...'],
  stepB: ['...wf.....wf....', '..w..f...w..f...', '..w..f...w..f...', '..K..K...K..K...'],
};
const CHICKEN_BODY = [
  '................',
  '................',
  '................',
  '..........HH....',
  '.........WWWW...',
  '.........WEWWN..',
  '...TT...WWWWD...',
  '..TTWWWWWWWW....',
];
const CHICKEN_LEGS = {
  stand: ['...TWWWWWWW.....', '....wwwwww......', '.....K..K.......', '....KK.KK.......'],
  stepA: ['...TWWWWWWW.....', '....wwwwww......', '....K....K......', '...KK...KK......'],
  stepB: ['...TWWWWWWW.....', '....wwwwww......', '......KK........', '.....KKKK.......'],
};
// Aldeano: R pelo, F piel, E ojo, C camisa, c camisa oscura (brazo), P pantalón, K zapato.
const DEER_BODY = [
  '..........H..H..',
  '..........HHHH..',
  '..........AWWA..',
  '...........WEWM.',
  '..........WWWMMN',
  '.TLLLLLLLWWW....',
  '.TWWWWWWWWWW....',
  '..wwMMMMwww.....',
];
const DEER_LEGS = {
  stand: ['..f.w....f.w....', '..f.w....f.w....', '..f.w....f.w....', '..K.K....K.K....'],
  stepA: ['..f.w....f.w....', '.f...w..f...w...', '.f...w..f...w...', '.K...K..K...K...'],
  stepB: ['..w.f....w.f....', '.w...f..w...f...', '.w...f..w...f...', '.K...K..K...K...'],
};
const GOAT_BODY = [
  '................',
  '...........hh...',
  '..........h.....',
  '..........AWWW..',
  '...........WEWM.',
  '.TLLLLLLLLWWWMN.',
  '.TWWWWWWWWWWD...',
  '..wwwwwwwwwwD...',
];
const GOAT_LEGS = {
  stand: ['...fw.....fw....', '...fw.....fw....', '...fw.....fw....', '...KK.....KK....'],
  stepA: ['...fw.....fw....', '..f..w...f..w...', '..f..w...f..w...', '..K..K...K..K...'],
  stepB: ['...wf.....wf....', '..w..f...w..f...', '..w..f...w..f...', '..K..K...K..K...'],
};
const BOAR_BODY = [
  '................',
  '................',
  '...SSSSSSSS.A...',
  '..SWWWWWWWWWWA..',
  '.TWWWWWWWWWWEW..',
  'TWWWWWWWWWWWWMMN',
  '.WWWWWWWWWWWWhM.',
  '.wwwwwwwwwwww...',
];
const BOAR_LEGS = {
  stand: ['..fw......fw....', '..fw......fw....', '..fw......fw....', '..KK......KK....'],
  stepA: ['..fw......fw....', '.f..w....f..w...', '.f..w....f..w...', '.K..K....K..K...'],
  stepB: ['..wf......wf....', '.w..f....w..f...', '.w..f....w..f...', '.K..K....K..K...'],
};
const HUMAN_BODY = [
  '......RRR.......',
  '.....RRRRR......',
  '.....RFFEF......',
  '.....RFFFF......',
  '......FFF.......',
  '.....CCCCC......',
  '.....CcCCF......',
  '.....CcCCF......',
];
const HUMAN_LEGS = {
  stand: ['......PPP.......', '......P.P.......', '......P.P.......', '......K.K.......'],
  stepA: ['......PPP.......', '.....P...P......', '.....P...P......', '.....K...K......'],
  stepB: ['......PPP.......', '......PP........', '......PP........', '......KK........'],
};
const SHAPES = { cow: { body: COW_BODY, legs: COW_LEGS }, wolf: { body: WOLF_BODY, legs: WOLF_LEGS }, fox: { body: WOLF_BODY, legs: WOLF_LEGS },
  rabbit: { body: RABBIT_BODY, legs: RABBIT_LEGS }, sheep: { body: SHEEP_BODY, legs: SHEEP_LEGS }, chicken: { body: CHICKEN_BODY, legs: CHICKEN_LEGS }, bear: { body: BEAR_BODY, legs: BEAR_LEGS },
  deer: { body: DEER_BODY, legs: DEER_LEGS }, goat: { body: GOAT_BODY, legs: GOAT_LEGS }, boar: { body: BOAR_BODY, legs: BOAR_LEGS }, pig: { body: BOAR_BODY, legs: BOAR_LEGS }, human: { body: HUMAN_BODY, legs: HUMAN_LEGS } };

const mix = (hex, to, t) => {
  const a = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), b = [1, 3, 5].map(i => parseInt(to.slice(i, i + 2), 16));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Arma las 12 filas de un cuadro. pose: 'stand' | 'stepA' | 'stepB' | 'lie' | 'dead'.
function rows(species, sex, pose, blink) {
  const { body, legs } = SHAPES[species];
  let b = body.slice();
  if (species === 'cow' && sex === 'M') b = b.map(r => r.replace(/U/g, 'w'));            // el toro no tiene ubre
  if (species === 'cow' && sex === 'F') b = b.map(r => r.replace(/H/g, 'h'));            // la vaca, cuernos claros y cortos
  if (species === 'cow' && sex === 'F') b[0] = '...........h..h.';
  if (species === 'human') return humanRows(sex, pose, blink);
  if (species === 'deer' && sex === 'F') b = b.map((r, i) => i < 2 ? '................' : r);   // la cierva no tiene astas
  const closed = blink || pose === 'lie';
  if (closed) b = b.map(r => r.replace('E', 'e'));
  if (pose === 'dead') b = b.map(r => r.replace('E', 'x'));
  if (pose === 'lie' || pose === 'dead') {
    const ground = species === 'cow' || species === 'bear' ? '.wKwwwwwwKww....' : species === 'rabbit' ? '..wwKwwwKww.....' : '..wKwwwwwwKw....';   // patas dobladas
    if (species === 'chicken') return ['................', '................', '................', '................', '................', ...b.slice(3), '...TWWWWWWW.....', '....wwwwww......'];
    if (species === 'rabbit') return ['................', '................', '................', '................', '................', ...b.slice(3), '..TWWWWWWWWW....', ground];
    return ['................', '................', '................', ...b, ground];
  }
  let l = legs[pose].slice();
  if (!(species === 'cow' && sex === 'F')) l = l.map(r => r.replace(/U/g, '.'));
  return [...b, ...l];
}

function humanRows(sex, pose, blink) {
  let b = HUMAN_BODY.slice();
  if (sex === 'F') { b[3] = '....RRFFFF......'; b[4] = '....RRFFF.......'; b[5] = '....RCCCCC......'; }   // pelo largo
  if (blink) b = b.map(r => r.replace('E', 'e'));
  if (pose === 'lie' || pose === 'dead') {                                  // acostado de lado
    const eye = pose === 'dead' ? 'x' : 'e';
    return ['................', '................', '................', '................', '................', '................',
      '................', '..RRR...........', `.RRF${eye}FCCCCCPPPPK.`.slice(0, 16), '.RRFFFCCCCCPPPPK.'.slice(0, 16), '..wwwwwwwwwwwww..'.slice(0, 16), '................'];
  }
  return [...b, ...HUMAN_LEGS[pose]];
}

export const animalPalette = (species, look) => ({ wd: look.color ? mix(look.color, '#000000', 0.14) : undefined, ...palette(species, look) });
function palette(species, look) {
  if (species === 'human') {
    return { R: look.hair, F: look.skin, E: '#1a1418', e: mix(look.skin, '#000000', 0.35), x: '#5a2020',
      C: look.color, c: mix(look.color, '#000000', 0.25), P: '#3b3b55', K: '#2a2020', w: 'rgba(0,0,0,0.18)' };
  }
  const color = look.color;
  const cow = species === 'cow', darkEye = cow || ['rabbit', 'bear', 'sheep', 'chicken', 'deer', 'goat', 'boar', 'pig', 'mouse'].includes(species);
  if (species === 'deer' || species === 'goat' || species === 'boar' || species === 'pig') {
    const deer = species === 'deer', goat = species === 'goat';
    return { W: color, L: mix(color, '#ffffff', 0.3), w: mix(color, '#000000', 0.28), S: mix(color, '#000000', 0.5), T: deer ? '#f4efe6' : species === 'pig' ? mix(color, '#a04848', 0.3) : mix(color, '#000000', 0.2),
      H: deer ? '#8a6a48' : '#6e6258', h: goat ? '#9a8e80' : '#f2ead8', E: '#1a1418', e: mix(color, '#000000', 0.5), x: '#5a2020',
      N: deer || goat ? '#2a2422' : '#c98a7a', n: '#2a2422', M: deer ? '#f4efe6' : goat ? mix(color, '#ffffff', 0.2) : species === 'pig' ? mix(color, '#c06868', 0.25) : '#8a6a5a',
      f: mix(color, '#000000', 0.45), K: '#2a2020', A: mix(color, '#000000', 0.3), D: mix(color, '#000000', 0.35) };
  }
  if (species === 'sheep') return { L: color, S: mix(color, '#000000', 0.15), W: '#3a3430', A: '#3a3430', E: '#f4f1ea', e: '#3a3430', x: '#5a2020', N: '#2a2422', M: '#4a4440', f: '#2e2a28', w: '#3a3430', K: '#1e1a18' };
  if (species === 'snake') return { W: color, L: mix(color, '#ffffff', 0.3), w: mix(color, '#000000', 0.28), S: mix(color, '#000000', 0.5), M: mix(color, '#f0e0a0', 0.55),
    D: '#1a1418', E: '#e8c040', e: mix(color, '#000000', 0.5), x: '#5a2020', N: '#d23a4a', T: color, K: '#2a2020', A: color, f: color, H: color, h: color, n: color, U: color };
  if (species === 'chicken') return { W: color, w: mix(color, '#000000', 0.2), T: mix(color, '#000000', 0.35), H: '#d23a3a', E: '#1a1418', e: mix(color, '#000000', 0.4), x: '#5a2020', N: '#e8b23a', D: '#d23a3a', K: '#e8b23a' };
  return {
    W: color, L: mix(color, '#ffffff', 0.35), w: mix(color, '#000000', 0.28),
    S: cow ? '#4a4060' : mix(color, '#000000', 0.45), T: mix(color, '#000000', 0.2),
    H: '#7a5230', h: '#d8c8a8', E: darkEye ? '#1a1418' : '#f2c94c', e: mix(color, '#000000', 0.5), x: '#5a2020',
    N: species === 'rabbit' || species === 'mouse' ? '#e88a9a' : '#e8907a', n: '#b8605a', M: cow ? '#f2c6b4' : species === 'fox' ? '#f4f1ea' : species === 'rabbit' || species === 'mouse' ? '#f2d8cc' : species === 'bear' ? '#a8845c' : '#cfcfd4', f: mix(color, '#000000', 0.45), U: '#e58a7a', K: '#3a2a20', A: mix(color, '#000000', 0.35), D: '#222226',
  };
}

const cache = new Map();
// Devuelve un canvas de 16x12 con el cuadro pedido (se guarda en caché).
// look = genes del animal (color; y pelo y piel en los aldeanos).
export function spriteFrame(species, sex, look, pose, blink = false) {
  const key = `${species}|${sex}|${look.color}|${look.hair}|${look.skin}|${pose}|${blink}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 16; c.height = 12;
  if (!SHAPES[species]) {                                                // especies nuevas: su arte de cerca, reducido a la mitad
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(animalFrame(species, sex, look, pose, blink), 0, 0, 16, 12);
    cache.set(key, c); return c;
  }
  const ctx = c.getContext('2d'), pal = palette(species, look);
  rows(species, sex, pose, blink).forEach((r, y) => {
    for (let x = 0; x < 16; x++) { const ch = r[x]; if (ch && ch !== '.') { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); } }
  });
  cache.set(key, c);
  return c;
}
export const SPRITE_W = 16, SPRITE_H = 12;

// Versión con contorno de 1 píxel (2 px más ancha y más alta), para que resalte sobre el pasto.
const outlineCache = new WeakMap();
// La tinta oscura de siempre (casi negra) ya no se usa: como los animales, el borde es un tono oscuro del color de cada
// pedazo (la copa del árbol, verde oscuro; el tronco, marrón oscuro; la piedra, gris oscuro). El amarillo de elegido queda.
const BLACK_INKS = new Set(['rgba(11,17,34,0.8)', '#20161a', '#3a2616', '#2b1d13']);
export function outlined(src, color) {
  let byColor = outlineCache.get(src);
  if (!byColor) outlineCache.set(src, byColor = new Map());
  let c = byColor.get(color);
  if (c) return c;
  if (BLACK_INKS.has(color)) { c = toneOutlined(src); byColor.set(color, c); return c; }
  const ink = document.createElement('canvas'); ink.width = src.width; ink.height = src.height;
  const ix = ink.getContext('2d');
  ix.drawImage(src, 0, 0); ix.globalCompositeOperation = 'source-in'; ix.fillStyle = color; ix.fillRect(0, 0, ink.width, ink.height);
  c = document.createElement('canvas'); c.width = src.width + 2; c.height = src.height + 2;
  const x = c.getContext('2d');
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(ink, dx, dy);
  x.drawImage(src, 1, 1);
  byColor.set(color, c);
  return c;
}

// Construcciones y arbustos (también 16x12). O borde, B madera, b madera oscura, Y paja, y paja oscura,
// D puerta, G hoja, g hoja oscura, R baya.
const STRUCT = {
  hut: [
    '.......YY.......',
    '.....YYYYYY.....',
    '...YYYYyYYYYY...',
    '.YYYYyYYYYyYYYY.',
    'yyyyyyyyyyyyyyyy',
    '..BBBBBBBBBBBB..',
    '..BbBBBDDBBBbB..',
    '..BbBBBDDBBBbB..',
    '..BbBBBDDBBBbB..',
    '..bbbbbDDbbbbb..',
    '................',
    '................',
  ],
  house: [
    '...........SS...',
    '....TTTTTTTSSTT.',
    '...TTTtTTTTTtTT.',
    '..TTTTTTTTTTTTTT',
    '.tttttttttttttt.',
    '..BBBBBBBBBBBB..',
    '..BWWBBBDDBWWB..',
    '..BWWBBBDDBWWB..',
    '..BbBBBBDDBBbB..',
    '..bbbbbbDDbbbb..',
    '................',
    '................',
  ],
  stonehouse: [
    '............SS..',
    '..LLLLLLLLLLSSL.',
    '.LLLlLLLLLLlLLLL',
    'LLLLLLLLLLLLLLLL',
    'llllllllllllllll',
    '.ssssssssssssss.',
    '.sWWsSssDDssWWs.',
    '.sWWssSsDDsSWWs.',
    '.sSsssssDDsssSs.',
    '.SSSSSSSDDSSSSS.',
    '................',
    '................',
  ],
  barracks: [
    '.R..............',
    '.RR.............',
    '.RRR.SSSSSSSSS..',
    '.k..SsssssssssS.',
    '.k.SsSsssSsssSsS',
    '.kSSSSSSSSSSSSSS',
    '.kBBBBBBBBBBBBB.',
    '.kBbBBBDDDBBBbB.',
    '.kBbBBBDDDBBBbB.',
    '.kBbBBBDDDBBBbB.',
    '.kbbbbbDDDbbbbb.',
    '................',
  ],
  camp: [
    '................',
    '................',
    '....R...........',
    '...RYR.....BBBB.',
    '...RYYR....BbbB.',
    '..RYYYR....BBBB.',
    '..bRYRb...BBBBBB',
    '.bbbbbbb..BbbBbb',
    '..ssss....BBBBBB',
    '..........bbbbbb',
    '................',
    '................',
  ],
  mill: [
    '......CC........',
    '..C...C...C.....',
    '...C..C..C......',
    '....C.C.C.......',
    'CCCCCC.CCCCCC...',
    '....CbBbC.......',
    '...C.BBB.C......',
    '..C.BBDBB..C....',
    '.C..BBDBB...C...',
    '....BBBBB.......',
    '...bbbbbbb......',
    '................',
  ],
  smithy: [
    '...........SS...',
    '..LLLLLLLLLSSL..',
    '.LLLLLLLLLLLLLL.',
    'LLLLLLLLLLLLLLLL',
    '.ssssssssssssss.',
    '.sOOsSssDDsSSSs.',
    '.sOOssSsDDssKKs.',
    '.sSsssssDDsKKKK.',
    '.SSSSSSSDDSSkSS.',
    '................',
    '................',
    '................',
  ],
  dock: [
    '................',
    '................',
    '................',
    '..y.........y...',
    '..yBBBBBBBBBBBB.',
    '..BbBBbBBbBBbBB.',
    '..BBBBBBBBBBBBB.',
    '..BbBBbBBbBBbBB.',
    '..bbbbbbbbbbbbb.',
    '..b...b...b...b.',
    '..b...b...b...b.',
    '................',
  ],
  raft: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...BBBBBBBBBB...',
    '..bBBbBBbBBbBb..',
    '..BBBBBBBBBBBB..',
    '...bbbbbbbbbb...',
    '................',
    '................',
  ],
  boat: [
    '.......k........',
    '.......kCC......',
    '.......kCCC.....',
    '.......kCCCC....',
    '.......kCCCCC...',
    '.......kCCCCCC..',
    '.......k........',
    '.BBBBBBBBBBBBBB.',
    '..BbbbbbbbbbbB..',
    '...BBBBBBBBBB...',
    '....bbbbbbbb....',
    '................',
  ],
  cargo: [
    '....k......k....',
    '...kCCC...kCCC..',
    '...kCCCC..kCCCC.',
    '...kCCCC..kCCCC.',
    '...kCCC...kCCC..',
    '...k..OO..k.....',
    'B..kyOOyy.kyy..B',
    'BBBBBBBBBBBBBBBB',
    '.BbRbbbbbbbbbbB.',
    '..BBBBBBBBBBBB..',
    '...bbbbbbbbbb...',
    '................',
  ],
  healer: [
    '.......RR.......',
    '......RRRR......',
    '.....RRCCRR.....',
    '..TTTTTTTTTTTT..',
    '.TTTTTTTTTTTTTT.',
    '..CCCCCCCCCCCC..',
    '..CCRCCCCCDDCC..',
    '..CRRRCCCCDDCC..',
    '..CCRCCCCCDDCC..',
    '..CCCCCCCCDDCC..',
    '..ssssssssssss..',
    '................',
  ],
  memorial: [
    '................',
    '......ssss......',
    '.....sCCCCs.....',
    '....sCCSSCCs....',
    '....sCSSSSCs....',
    '....sCCSSCCs....',
    '....sCCSSCCs....',
    '....sCCCCCCs....',
    '....sSSSSSSs....',
    '..RgKKKKKKKKgY..',
    '...gG......Gg...',
    '................',
  ],
  storage: [
    '................',
    '................',
    '....RRgRRR......',
    '..RRRgRRRRRR....',
    '.BBBBBBBBBBBBB..',
    '.BbbbbbbbbbbbB..',
    '.BBBBBBBBBBBBB..',
    '.BbbbbbbbbbbbB..',
    '.BBBBBBBBBBBBB..',
    '.b...........b..',
    '................',
    '................',
  ],
  bush: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '.....gGGGg......',
    '....gGGGGGGg....',
    '...gGGGGGGGGg...',
    '...ggGGGGGGgg...',
    '....gggggggg....',
    '................',
    '................',
  ],
};
const STRUCT_PAL = { B: '#9a6a3a', b: '#6e4826', Y: '#e2c060', y: '#b8923a', D: '#3a2616', G: '#4f9a3c', g: '#2e6a2a', R: '#d23a4a',
  T: '#dd7b32', t: '#9a4f1f', S: '#5f636b', W: '#f2d27a', s: '#a3a7b0', L: '#e8903f', l: '#a85a24', k: '#3a2616', O: '#f2a65a', K: '#4a4e57', C: '#ece6d6' };
const BERRY_SPOTS = [[6, 6], [9, 6], [5, 7], [10, 7], [8, 8]];

export function structureFrame(kind, berries = 0) {
  const key = `S|${kind}|${berries}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 16; c.height = 12;
  const ctx = c.getContext('2d');
  STRUCT[kind].forEach((r, y) => { for (let x = 0; x < 16; x++) if (r[x] !== '.') { ctx.fillStyle = STRUCT_PAL[r[x]]; ctx.fillRect(x, y, 1, 1); } });
  if (kind === 'bush') { ctx.fillStyle = STRUCT_PAL.R; for (let i = 0; i < berries; i++) ctx.fillRect(BERRY_SPOTS[i][0], BERRY_SPOTS[i][1], 1, 1); }
  cache.set(key, c);
  return c;
}

// Borde de 1 píxel con el tono oscuro del pedazo de al lado (sin negro): cada píxel transparente que toca uno pintado toma
// su color, oscurecido. Así el contorno se lee sobre el pasto pero sigue el color de cada parte.
export function toneOutlined(src) {
  const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const x = c.getContext('2d'); x.drawImage(src, 1, 1);
  const img = x.getImageData(0, 0, w + 2, h + 2), d = img.data, W = w + 2, out = new Uint8ClampedArray(d);
  // el borde sale del color de la parte de al lado, oscuro y frío, y más claro arriba (pixel-light.js); el cuerpo, con luz de borde
  const P = new Uint32Array(d.buffer), O = new Uint32Array(out.buffer);
  for (let y = 0; y < h + 2; y++) for (let i = 0; i < W; i++) {
    const o = (y * W + i) * 4;
    if (d[o + 3] > 40) {
      if (y > 0 && y < h + 1 && d[o + 3] > 120 && d[o - W * 4 + 3] <= 40 && d[o + W * 4 + 3] > 120) O[y * W + i] = rimOf(P[y * W + i]);
      continue;
    }
    let best = -1, ba = 0, lit = false;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const X = i + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= h + 2) continue;
      const q = (Y * W + X) * 4;
      if (d[q + 3] > ba) { ba = d[q + 3]; best = Y * W + X; lit = dy === 1; }
    }
    if (best < 0 || ba < 120) continue;
    O[y * W + i] = (outlineOf(P[best] | 0xff000000, lit) & 0x00ffffff | 0xf0000000) >>> 0;
  }
  x.putImageData(new ImageData(out, W, h + 2), 0, 0);
  return c;
}
