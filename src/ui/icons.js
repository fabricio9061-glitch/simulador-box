// Iconos pixel art de 12x12 para la barra de herramientas, armados con letras (como los sprites).
const PAL = {
  k: '#1a1f2e', w: '#f4f1ea', g: '#5fae3e', G: '#3f8a34', l: '#8fd45f', b: '#7a5230', B: '#a8743f', d: '#5e3d22',
  s: '#8f939c', S: '#5f636b', h: '#c4c8cf', y: '#f2c94c', Y: '#e8b23a', o: '#f2a65a', r: '#ff6b6b', R: '#c94040',
  u: '#56b0d6', U: '#2a6fb0', n: '#e8d58a', a: '#9aa6c7', p: '#d8b060', v: '#9a6ad0', m: '#d050a8', P: '#f6a6c1', M: '#c9577f',
};
const ICONS = {
  volcano: [
    '...hh..h....', '..h..hh.....', '.....h......', '....kRRk....', '...kSrrSk...', '...kSSSsk...',
    '..kSSsSssk..', '..kSSSsSsk..', '.kSSsSSSssk.', '.kSSSSsSssk.', 'kSSSSSSSsssk', 'kkkkkkkkkkkk'],
  erupt: [
    '.y..o..y..o.', '..o.yy.o.y..', '.o..yoy..o..', '....kyyk....', '...kSoySk...', '...kSoSsk...',
    '..kSSoSssk..', '..kSoSSsok..', '.kSSoSSsosk.', '.kSoSSSssok.', 'kSoSSSSSsook', 'kkkkkkkkkkkk'],
  move: [
    '..k.........', '..kk........', '..kwk.......', '..kwwk......', '..kwwwk.....', '..kwwwwk....',
    '..kwwwwwk...', '..kwwwkkk...', '..kwkwk.....', '..kk.kwk....', '..k..kwk....', '......kk....'],
  raise: [
    '.....kk.....', '....kyyk....', '...kyyyyk...', '.....yy.....', '.....yy.....', '............',
    '.....kk.....', '....kssk....', '...kshssk...', '..kssssSSk..', '.ksssssSSSk.', 'kkkkkkkkkkkk'],
  lower: [
    '.....yy.....', '.....yy.....', '...kyyyyk...', '....kyyk....', '.....kk.....', '............',
    'kkkk....kkkk', 'nnnnk..knnnn', 'nnnnnkknnnnn', 'nnuUUUUUunnn', 'nnnuUUUUnnnn', 'kkkkkkkkkkkk'],
  wet: [
    '.....kk.....', '....klgk....', '...klggGk...', '...kgggGk...', '..klgggGGk..', '..kgggGGGk..',
    '.klggGGGGGk.', '.kggGGGGGGk.', '..kkkbbkkk..', '.....bb.....', '.....bb.....', '....kkkk....'],
  dry: [
    '.....y......', '..y..y..y...', '...yyyyy....', '..yyYYYyy...', 'yyyYYYYYyyy.', '..yyYYYyy...',
    '...yyyyy....', '..y..y..y...', '.....y......', '............', 'pppppppppppp', 'kpkpkkpkpkkp'],
  farm: [
    '.y...y...y..', 'yYy.yYy.yYy.', '.y...y...y..', '.g...g...g..', '.g...g...g..', 'gg..gg..gg..',
    'dddddddddddd', 'bbbbbbbbbbbb', 'dddddddddddd', 'bbbbbbbbbbbb', 'dddddddddddd', 'kkkkkkkkkkkk'],
  fence: [
    '............', '.kk..kk..kk.', '.BB..BB..BB.', 'kbbkkbbkkbbk', 'BBBBBBBBBBBB', 'kbbkkbbkkbbk',
    '.bb..bb..bb.', 'kbbkkbbkkbbk', 'BBBBBBBBBBBB', 'kbbkkbbkkbbk', '.bb..bb..bb.', '.kk..kk..kk.'],
  wall: [
    '............', 'kkkkkkkkkkkk', 'khhhhkhhhhhk', 'ksssskssssSk', 'kkkkkkkkkkkk', 'khhkhhhhhkhk',
    'ksskssssskSk', 'kkkkkkkkkkkk', 'khhhhkhhhhhk', 'ksssskssssSk', 'kSSSSkSSSSSk', 'kkkkkkkkkkkk'],
  gate: [
    'kkkkkkkkkkkk', 'kdkkkkkkkkdk', 'kdBBBBBBBBdk', 'kdBbBBbBBBdk', 'kdBbBBbBBBdk', 'kdBBBBBBBBdk',
    'kdBbBBbByBdk', 'kdBbBBbBBBdk', 'kdBBBBBBBBdk', 'kdBbBBbBBBdk', 'kdBBBBBBBBdk', 'kkkkkkkkkkkk'],
  hut: [
    '.....kk.....', '....kyyk....', '...kyYYyk...', '..kyYYYYyk..', '.kyYYYYYYyk.', 'kyyyyyyyyyyk',
    'kkkkkkkkkkkk', '.kBBBkkBBBk.', '.kBBBkdkBBk.', '.kbbbkdkbbk.', '.kBBBkdkBBk.', '.kkkkkkkkkk.'],
  barracks: [
    '.r..........', '.rr.........', '.rrr........', '.k..ssssssss', '.k.ssSsssSss', '.kSSSSSSSSSS',
    '.kBBBBBBBBBB', '.kBbBBkkBBbB', '.kBbBBkkBBbB', '.kBbBBkkBBbB', '.kbbbbkkbbbb', 'kkkkkkkkkkkk'],
  mill: [
    '.h...k...h..', '..h..k..h...', '...h.k.h....', 'hhhhhkhhhhh.', '...hbBbh....', '..h.BBB.h...',
    '.h..BdB..h..', '....BdB.....', '...BBBBB....', '...BBBBB....', '..bbbbbbb...', 'kkkkkkkkkkkk'],
  smithy: [
    '........SS..', '.aaaaaaaSSa.', 'aaaaaaaaaaaa', 'kkkkkkkkkkkk', 'khhhhhhhhhhk', 'kh.oohkkhhhk',
    'kh.oohkkhSSk', 'khhhhhkkSSSS', 'kSSSSSkkhSSk', 'kkkkkkkkkkkk', '............', '............'],
  palisade: [
    '.k...k...k..', 'kBk.kBk.kBk.', 'kBbkkBbkkBbk', 'kBbkkBbkkBbk', 'kBbkkBbkkBbk', 'kddddddddddk',
    'kBbkkBbkkBbk', 'kBbkkBbkkBbk', 'kBbkkBbkkBbk', 'kBbkkBbkkBbk', 'kbbkkbbkkbbk', 'kkkkkkkkkkkk'],
  road: [
    '.....kk.....', '....kssk....', '....khsk....', '...kssshk...', '...khsssk...', '..kssShssk..',
    '..khssSssk..', '.kssShsssSk.', '.khsssSshsk.', 'kssShsssSssk', 'khsssShsssSk', 'kkkkkkkkkkkk'],
  healer: [
    '.....RR.....', '....RRRR....', '...RRwwRR...', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwwwRRwwwwwk',
    'kwwRRRRwbbwk', 'kwwwRRwwbbwk', 'kwwwwwwwbbwk', 'kwwwwwwwbbwk', 'kkkkkkkkkkkk', '............'],
  apiary: [
    '.........y.y', '..........k.', '....kkkk....', '...kyyyyk...', '..kYYYYYYk..', '..kyyyyyyk..',
    '.kYYYYYYYYk.', '.kyyyyyyyyk.', '.kYYYkkYYYk.', '.kyyykkyyyk.', 'kkkkkkkkkkkk', 'kBBBBBBBBBBk'],
  plaza: [
    '...hhhhhh...', '.hhsshhsshh.', '.hshh..hhsh.', 'hsh..r...hsh', 'hh..roy...hh', 'hs.rooyr..sh',
    'hs.royyo..sh', 'hh.kbbbbk.hh', 'hsh.ssss.hsh', '.hshhsshhsh.', '.hhsshhsshh.', '...hhhhhh...'],
  tavern: [
    '..wwwwww....', '.wwwwwwww...', '.kwwwwwwk...', '.kyyyyyykkk.', '.kyYyyyyk.k.', '.kyYyyyyk.k.',
    '.kyYyyyyk.k.', '.kyYyyyykkk.', '.kyYyyyyk...', '.kyyyyyyk...', '.kkkkkkkk...', '............'],
  dock: [
    '............', '............', '.k........k.', '.kBBBBBBBBk.', '.kBdBBdBBdk.', '.kkkkkkkkkk.',
    '.kd..kd..kd.', 'uuduuuduuduu', 'UUdUUUdUUdUU', 'uuuuuuuuuuuu', 'UUUUUUUUUUUU', '............'],
  pile: [
    '............', 'd..........d', '............', '...kkkkk....', '..kBBBBBkk..', '..kdBBBBkhk.',
    '.kkkkkkkkhk.', '.kBBBBBkkSk.', '.kdBBBBBkhk.', '.kkkkkkkkkk.', 'd..........d', '............'],
  erase: [
    'kk........kk', 'krk......krk', '.krk....krk.', '..krk..krk..', '...krkkrk...', '....krrk....',
    '....krrk....', '...krkkrk...', '..krk..krk..', '.krk....krk.', 'krk......krk', 'kk........kk'],
  pause: [
    '............', '..kkk..kkk..', '..kuk..kuk..', '..kuk..kuk..', '..kuk..kuk..', '..kuk..kuk..',
    '..kuk..kuk..', '..kuk..kuk..', '..kuk..kuk..', '..kuk..kuk..', '..kkk..kkk..', '............'],
  play: [
    '............', '..kk........', '..kgk.......', '..kggk......', '..kgggk.....', '..kggggk....',
    '..kggggk....', '..kgggk.....', '..kggk......', '..kgk.......', '..kk........', '............'],
  speed: [
    '.kkkkkkkkkk.', '.kaaaaaaaak.', '..kyyyyyyk..', '...kyyyyk...', '....kyyk....', '.....kk.....',
    '.....kk.....', '....k..k....', '...k.yy.k...', '..k.yyyy.k..', '.kaaaaaaaak.', '.kkkkkkkkkk.'],
  view: [
    '............', '....kkkk....', '..kkwwwwkk..', '.kwwwUUwwwk.', 'kwwwUkkUwwwk', 'kwwwUkkUwwwk',
    '.kwwwUUwwwk.', '..kkwwwwkk..', '....kkkk....', '............', '............', '............'],
  nose: [
    'v..v........', '.v..v..v....', 'v..v..v.....', '.......v....', '.....kkkkk..', '...kkBBBBBk.',
    '..kBBBBBBBBk', '.kBBBBBBBkkk', 'kBBBBBBBkkkk', 'kBBbbBBBBkk.', '.kbbbbbkk...', '..kkkkk.....'],
  gear: [
    '....kkkk....', '..k.khhk.k..', '.khkkhhkkhk.', '..khhhhhhk..', 'kkhhkkkkhhkk', 'khhhk..khhhk',
    'khhhk..khhhk', 'kkhhkkkkhhkk', '..khhhhhhk..', '.khkkhhkkhk.', '..k.khhk.k..', '....kkkk....'],
  minimal: [
    'kkkk....kkkk', 'kwwk....kwwk', 'kwk......kwk', 'kk........kk', '....kkkk....', '....kglk....',
    '....kggk....', '....kkkk....', 'kk........kk', 'kwk......kwk', 'kwwk....kwwk', 'kkkk....kkkk'],
  full: [
    '............', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '.kglgggggGk.', '.kggggggGGk.',
    '.kgggggGGGk.', '.kggggGGGGk.', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '............'],
  dice: [
    '.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwRRwwwwRRwk', 'kwRRwwwwRRwk', 'kwwwwwwwwwwk', 'kwwwwRRwwwwk',
    'kwwwwRRwwwwk', 'kwwwwwwwwwwk', 'kwRRwwwwRRwk', 'kwRRwwwwRRwk', 'khhhhhhhhhhk', '.kkkkkkkkkk.'],
  rain: [
    '....kkk.....', '..kkhhhkk...', '.khhhhhhhkk.', 'khhhhhhhhhhk', 'kaaaaaaaaaak', '.kkkkkkkkkk.',
    '..u...u...u.', '.u...u...u..', '...u...u....', '..u...u.....', '............', '............'],
  snow: [
    '.....w......', '...w.w.w....', '....www.....', '.w..www..w..', '..w..w..w...', 'wwwwwwwwwww.',
    '..w..w..w...', '.w..www..w..', '....www.....', '...w.w.w....', '.....w......', '............'],
  flowers: [
    '.....w......', '....wyw...v.', '.rr..w....v.', 'rkrr.g...vv.', '.rr..g....v.', '..g..g..g.g.',
    '..g.lg..lgg.', '.lg..gl..g..', '..g..g...g..', '.lggggggggl.', 'GGGGGGGGGGGG', 'kkkkkkkkkkkk'],
  hive: [
    'bbbbbbbbbbbb', '.....dd.....', '....kyyk....', '...kYYYYk...', '..kyyyyyyk..', '..kYYYYYYk..',
    '.kyyyyyyyyk.', '.kYYYkkYYYk.', '..kyykkyyk..', '..kYYYYYYk..', '...kyyyyk...', '....kkkk....'],
  butterfly: [
    '...k....k...', '....k..k....', '.kkk.kk.kkk.', 'kooookkooook', 'kowookkoowok', 'kooookkooook',
    '.kkookkookk.', '..koykkyok..', '..kookkook..', '...kk..kk...', '............', '............'],
  hopper: [
    '...........k', '..........k.', '..kk.....k..', '.kGGk..kkkk.', 'kGlGGkklllgk', 'kggggggggkgk',
    '.kGGGGGGGGk.', '..kGk.kGk...', '.kGk..kGk...', 'kGk....kGk..', 'kk......kk..', '............'],
  duck: [
    '............', '.......GGG..', '......GGkGyy', '......GGG...', '.......ww...', 'k...BBBBBB..',
    'kkBBBBBBBBB.', '.kbBBuuBBBB.', '..bbbbbbbb..', 'u.uuuuuuuu.u', '.u.u..u..u..', '............'],
  frog: [
    '............', '............', '...kyk..kyk.', '...kgk..kgk.', '..kggggggggk', '.kgGggggGggk',
    '.kggggggggk.', 'kGGkgnnnngk.', 'kGgk.knnk.k.', 'kGk...kk....', '.kk.........', '............'],
  anthill: [
    '............', '.....kk.....', '....kddk....', '...kBddBk...', '..kBBnBBBk..', '..kBnBBBdk..',
    '.kBBBBnBBdk.', '.kBnBBBBBdk.', 'kBBBBBnBBBdk', 'kkkkkkkkkkkk', '.k.k...k.k..', '............'],
  bat: [
    '............', '............', '....k..k....', 'k...kkkk...k', 'kk.kSkkSk.kk', 'kSkkkrkrkkSk',
    'kSSkkkkkkSSk', '.kSSkkkkSSk.', '.k.kSkkSk.k.', '....kkkk....', '.....kk.....', '............'],
  owl: [
    '............', '..k......k..', '..kbk..kbk..', '..kbbbbbbk..', '.kbwwbbwwbk.', '.kbwkybwkbk.',
    '.kbbbyybbbk.', '.kbnbbbbnbk.', '.kbbnbbnbbk.', '..kbbbbbbk..', '...kykkyk...', '............'],
  anteater: [
    '............', '............', 'kk..........', 'khk..kkkk...', 'khhkkssssk..', 'kshksskwsskk',
    '.ksskwksssSk', '..ksssssssk.', '...ksk.ksk..', '...kk...kk..', '............', '............'],
  egg: [
    '............', '............', '.....kk.....', '....kwwk....', '...kwwwhk...', '...kwwwhk...',
    '..kkwwwhkk..', '.kpkkwhkkpk.', 'kpBpkkkkpBpk', '.kpBpBpBpk..', '..kkkkkkkk..', '............'],
  burrow: [
    '............', '............', '............', '....kkkk....', '...kBBBBk...', '..kBdkkdBk..', '.kBdkkkkdBk.',
    '.kbkkkkkkbk.', 'kbbkkkkkkbbk', 'kbbbbbbbbbbk', '.kkkkkkkkkk.', '............'],
  eagle: [
    '............', '....kkk.....', '...kwwwk....', '..kwkwwYk...', '..kwwwwkY...', '.kbbwwwbk...',
    'kbbbbbbbbk..', 'kbdbbbbdbbk.', '.kbbdbbbbk..', '..kbbbbbk...', '...kYkYk....', '............'],
  swallow: [
    '............', 'k..........k', 'kk........kk', '.kUk....kUk.', '..kUUkkUUk..', '...kUrrUk...',
    '...kUwwUk...', '....kUUk....', '....kUUk....', '...kUkkUk...', '..kk....kk..', '............'],
  shark: [
    '............', '.....k......', '....kSk.....', '...kSSk.....', '..kSSSSk....', '.kkkkkkkkkk.',
    'uuuuuuuuuuuu', 'UuuUuuuUuuuU', 'UUUUUUUUUUUU', '............', '............', '............'],
  fish: [
    '............', '............', '............', '.....kkkk...', 'k..khhhhhk..', 'kkkhaahhwkk.',
    'khkaaaahkhhk', 'kkkhaaaaahk.', 'k..khhhhhk..', '.....kkkk...', '............', '............'],
  cricket: [
    'k...........', '.k..........', '..k.........', '...kkkkk....', '..kdbbbbkk..', '.kdbbbbbbdk.',
    'kkkdddddddk.', '..kdk.kdk...', '.kdk..kdk...', 'kdk....kdk..', 'kk......kk..', '............'],
  caterpillar: [
    '............', '............', '............', '.........kk.', '..kk.kk.kgGk', '.kgGkgGkkggk',
    'kggggggggggk', 'kgyggyggyggk', '.kkkkkkkkkk.', '..k.k.k.k...', '............', '............'],
  fly: [
    '............', '............', '..kk...kk...', '.kwwk.kwwk..', '.kwwwkwwwk..', '..kkkkkkk...',
    '.kRkkkkkkk..', '.kkkSkSkk...', '..kkkkkkk...', '..k.k.k.k...', '............', '............'],
  lock: [
    '....kkkk....', '...khhhhk...', '..khk..khk..', '..kh....hk..', '..kh....hk..', '.kkkkkkkkkk.',
    '.kyyyyyyyyk.', '.kyYYkkYYyk.', '.kyYYkkYYyk.', '.kyYYYYYYyk.', '.kYYYYYYYYk.', '.kkkkkkkkkk.'],
  // medallas de la ficha (en vez de emojis): corona, espada, cruz de sanador, calavera, termómetro, lágrima, corazón y estrella
  crown: [
    '............', '............', '.k...kk...k.', 'kyk.kyyk.kyk', 'kyyykyykyyyk', 'kyyyyyyyyyyk',
    'kyRyyuuyyRyk', 'kyyyyyyyyyyk', 'kYYYYYYYYYYk', 'kkkkkkkkkkkk', '............', '............'],
  sword: [
    '..........kk', '.........khk', '........khk.', '.......khk..', '......khk...', '.....khk....',
    '.kk.khk.....', '.kykhk......', '..kyk.......', '.kbkyk......', 'kbk..kk.....', 'kk..........'],
  heal: [
    '....kkkk....', '..kkwwwwkk..', '.kwwwwwwwwk.', '.kwwwGGwwwk.', 'kwwwwggwwwwk', 'kwwGggggGwwk',
    'kwwGggggGwwk', 'kwwwwggwwwwk', '.kwwwGGwwwk.', '.kwwwwwwwwk.', '..kkwwwwkk..', '....kkkk....'],
  skull: [
    '............', '...kkkkkk...', '..kwwwwwwk..', '.kwwwwwwwwk.', '.kwkkwwkkwk.', '.kwkkwwkkwk.',
    '.kwwwkkwwwk.', '..kwwwwwwk..', '...kwwwwk...', '...kwkkwk...', '....kkkk....', '............'],
  sick: [
    '.....kk.....', '....kwwk....', '....kwwk....', '....kwwk....', '....kwRk....', '....kwRk....',
    '....kwRk....', '....kwRk....', '...kRRRRk...', '...kRrRRk...', '...kRRRRk...', '....kkkk....'],
  tear: [
    '.....kk.....', '....kuuk....', '....kuuk....', '...kuuuuk...', '...kuuuuk...', '..kuwuuuuk..',
    '..kuwuuuUk..', '..kuuuuuUk..', '..kuuuuUUk..', '...kuuUUk...', '....kkkk....', '............'],
  heart: [
    '............', '..kk....kk..', '.kPPk..kPPk.', 'kPwPPkkPPPPk', 'kPwPPPPPPPPk', 'kPPPPPPPPPMk',
    '.kPPPPPPPMk.', '..kPPPPPMk..', '...kPPPMk...', '....kPMk....', '.....kk.....', '............'],
  shine: [
    '.....y......', '..y..y..y...', '...yyyyy....', '..yywwyyy...', 'yyywyyyYyyy.', '..yyyyYYy...',
    '............', 'uuUuuwuUuuuU', 'UuuuUuuuuUuu', 'uwuUuuUuuwuu', 'UUuuuuuUuuuU', 'kkkkkkkkkkkk'],
  star: [
    '.....kk.....', '....kyyk....', '....kyyk....', 'kkkkyyyykkkk', 'kyyyyyyyyyyk', '.kyyyyyyyyk.',
    '..kyyyyyyk..', '..kyyyyyyk..', '.kyyyYYyyyk.', '.kyYYkkYYyk.', 'kYYkk..kkYYk', 'kkk......kkk'],
};

const cache = new Map(), canvases = new Map();
// El icono como lienzo de 12x12 (para dibujarlo en el mapa).
export function iconCanvas(name) {
  if (canvases.has(name)) return canvases.get(name);
  const rows = ICONS[name];
  if (!rows) return null;
  const c = document.createElement('canvas'); c.width = 12; c.height = 12;
  const x = c.getContext('2d');
  rows.forEach((r, y) => { for (let i = 0; i < 12; i++) if (r[i] !== '.') { x.fillStyle = PAL[r[i]]; x.fillRect(i, y, 1, 1); } });
  canvases.set(name, c);
  return c;
}
// Devuelve una URL de imagen con el icono (12x12, se escala en CSS con image-rendering: pixelated).
export function iconURL(name) {
  if (cache.has(name)) return cache.get(name);
  const c = iconCanvas(name);
  if (!c) return null;
  const url = c.toDataURL();
  cache.set(name, url);
  return url;
}
