// Los íconos de las secciones de la ficha y de lo que va adentro: 9x9 puntos que se ven al doble (18x18), la misma familia que las
// marcas del mapa (render/mind-icons.js). Sin contorno negro: cada forma con su luz arriba a la izquierda y su sombra abajo.
// Uno nuevo: su dibujo en ICONS, con los colores de PAL. Si acá no está, se busca entre los de las marcas.
import { mindIcon, MIND_ICONS } from '../render/mind-icons.js?v=741';
import { hueShadeHex } from '../render/pixel-light.js?v=741';

const PAL = {
  y: '#fbe08a', o: '#efbe4c', O: '#b98228',               // oro
  w: '#fbfbf2', s: '#cdd6cc', S: '#93a294', k: '#5c7068',              // papel, hueso, nube
  g: '#c4ea92', l: '#86c65c', L: '#4d8f37', a: '#a8dcf2', b: '#5fa8dc', B: '#36709e',   // hoja, agua
  h: '#ffc2cc', r: '#ec7488', R: '#b04460', e: '#f08a68', E: '#c4503e', F: '#8a3034',   // rosa, rojo
  m: '#d8aa78', n: '#b27e50', N: '#7c5236', i: '#eef4f8', I: '#a4b4c4', J: '#6c7e94',   // madera, hierro
};
const ICONS = {
  calm: ['...o.....', '.o.....o.', '...yyo...', '..yyyoo..', 'o.yyoooo.', '..ywwoo..', '..wwwwws.', '.wwwwwwss', '.sssssSS.'],   // sol que asoma detrás de una nube
  tense: ['...iiI...', '..iiiIII.', '.iiiIIIIJ', 'iiIIIIJJJ', '.JJJJJJJ.', '....yo...', '...yoo...', '....oO...', '....O....'],  // nube con rayo, como en render/status-icons.js
  think: ['..wwwww..', '.wwwwwww.', 'wwwwwwwws', 'wwkwkwkws', 'wwwwwwwss', '.swwwsss.', '..ss.....', '.....ww..', '......ws.'],
  pals: ['..gl.....', '.glll.ab.', '.lllLabbb', '..lL.bbbB', '.glll.bB.', 'gllllabbb', 'lllllLbbB', 'llllLLbBB', '.........'],
  heart: ['.........', '.hr...rr.', 'hhrr.rrrR', 'hrrrrrrrR', 'rrrrrrrRR', '.rrrrrRR.', '..rrrRR..', '...rRR...', '....R....'],
  self: ['..mm.nn..', '..mn.nn..', 'mm.....nn', 'mn.mmn.nN', '..mmnnn..', '.mmnnnnN.', '.mnnnnnN.', '.nnNNNnN.', '.........'],
  star: ['....y....', '....y....', '...yyo...', 'yyyyyoooo', '.yyyyooO.', '..yyooO..', '..yyooO..', '.yyO.OoO.', '.yO...OO.'],
  life: ['.mmmmnnN.', '..i...I..', '..iyyoI..', '...iyI...', '....o....', '...i.I...', '..i.o.I..', '..iyooI..', '.mnnnnNN.'],
  book: ['.........', '.www.wss.', 'wwwwswsss', 'wSSwsSSss', 'wwwwswsss', 'wSSwsSSss', 'wwwwswsss', 'EewwswsEE', '.EEEEEEE.'],
  shield: ['..mmmmn..', '.mnnnnnN.', 'mnnNnNnnN', 'mnnNnNnnN', 'mnnNiInnN', 'nnnNIJnnN', 'nnnNnNnnN', '.nnNnNNN.', '..NNNNN..'],   // redondo, de tablas, con el umbo de hierro
  sword: ['.......ii', '......iiI', '.....iiI.', '....iiI..', 'o..iiI...', '.oiiI....', '..oI.....', '.nNoo....', 'nN..o....'],
  home: ['....e....', '...eeE...', '..eeeEE..', '.eeeeEEE.', 'eeeeeEEEF', '.wwwwwss.', '.wwnnwss.', '.wwnNwss.', '.wwnNsss.'],
  chest: ['.........', '.mmmmnnn.', 'mmmmnnnnN', 'mnnnnnnNN', 'NNNyyNNNN', 'mnnyOnnnN', 'mnnnnnnNN', 'nnnnnnNNN', '.........'],
  axe: ['...ii....', '..iiIn...', '.iiIInn..', '.iIIJ.n..', '..IJ.nn..', '....mn...', '...mn....', '..mn.....', '.mN......'],
  pick: ['..iiiiI..', '.iIIIIIJ.', 'iI..mn.IJ', 'I...mn..J', '....mn...', '....mn...', '....mn...', '....mN...', '....mN...'],
  scroll: ['.wwwwwss.', 'wwwwwwssS', '.wkkkksS.', '.wwwwss..', '.wkkkss..', '.wwwwss..', '.wkkkss..', 'wwwwsssS.', '.SSSSSS..'],
  skull: ['.........', '..wwwss..', '.wwwwwss.', '.wkkwkkS.', '.wkkwkkS.', '.swwkwsS.', '..wwwsS..', '..wSwSS..', '.........'],
  drake: ['i.....i..', '.iI..iI..', '..eeeE...', '.heeeEE..', '.eykeyEE.', 'heeeeeEEF', 'eFeFeEEEF', '.w.w.EEF.', '....EEF..'],   // cabeza de dragón
  crown: ['....y....', 'y...y...o', 'y..yyo..o', 'yy.yyo.oo', 'yyyyyoooo', 'yyeyyaooO', 'yyyyooooO', 'OOOOOOOOO', '.........'],
  info: ['..aaabb..', '.aawwbbb.', 'aaawwbbbB', 'aabbbbbbB', 'abwwwbbbB', 'abbwwbbBB', 'bbbwwbbBB', '.bwwwwBB.', '..BBBBB..'],
  plan: ['.m.......', '.mee.....', '.meeeE...', '.meeeEEE.', '.meeEEE..', '.meEE....', '.m.......', '.N.......', '.N.......'],
  flag: ['.o.......', '.khhe....', '.kheeeeE.', '.kheeeEE.', '.keeeEEE.', '.keeEEEF.', '.k..EEFF.', '.k.......', '.k.......'],
  want: ['.........', '..ee.....', '.eeee..e.', '.eeEEe.e.', 'e.oo.Ee.E', 'eeoyooEEE', 'eoyyyooEF', '.oyyyoEF.', '..ooooF..'],
  bone: ['.ww......', 'wwws.....', 'wwwws....', '.swwws...', '...wwws..', '....wwwws', '.....swws', '......wsS', '......sS.'],
  seed: ['..y......', '.yoo..y..', '.yoO.yoo.', '..O..yoO.', '...y..O..', '..yoo..y.', '..yoO.yoo', '...O..yoO', '.......O.'],
  egg: ['...ww....', '..wwww...', '.wwwwss..', '.wwwwss..', 'wwwwwsss.', 'wwwwwsss.', '.wwwsss..', '..ssSS...', '.........'],
  fruit: ['....nL...', '....nlL..', '.heeeEE..', 'heeeeeEE.', 'heeeeEEE.', 'eeeeeEEF.', 'eeeeEEFF.', '.eeEEFF..', '..EE.F...'],
  algae: ['.g....g..', '.lL...lL.', '..lL.lL..', '..lL.lL..', '.lL...lL.', '.lL.g.lL.', '..lLlLl..', '..lLlLL..', '.LLLLLLL.'],
  blood: ['....e....', '....e....', '...heE...', '..heeEE..', '.heeeeEE.', '.eeeeeEF.', '.eeeeEEF.', '..eEEEF..', '...FFF...'],
  bread: ['.........', '..yyyoo..', '.ymymyoo.', 'yyyyyoooO', 'yooooooOO', 'oooooooOO', '.OOOOOOO.', '.........', '.........'],
  milk: ['..wwwss..', '..SSSSS..', '...wwS...', '..wwwwS..', '.wwwwwsS.', '.wwwwwsS.', '.wwwwssS.', '.wwwsssS.', '..SSSSS..'],
  log: ['.........', '..mmmmnn.', '.ymmmnnnN', 'yOymnnnnN', 'yyymnnnNN', 'yOynnnNNN', '.yynNNNN.', '.........', '.........'],
  rock: ['.........', '...iiI...', '..iiiIII.', '.iiiIIIIJ', '.iiIIIIJJ', 'iiIIIIJJJ', 'iIIIIJJJJ', '.JJJJJJJ.', '.........'],
  pot: ['..heeE...', '..eFFF...', '...eE....', '..heEE...', '.heeeEE..', '.heeEEF..', '.eeeEEF..', '..eEEF...', '..EEFF...'],
  brick: ['.........', '.hhhhhhh.', '.eeFeeeF.', '.EEFEEEF.', '.eFeeeFe.', '.EFEEEFE.', '.eeFeeeF.', '.EEFEEEF.', '.........'],
  sack: ['...nn....', '..mNNn...', '...mn....', '..mmmn...', '.mmmmnn..', 'mmmmnnnN.', 'mmmnnnnN.', 'mmnnnnNN.', '.nnnNNN..'],
  tuft: ['.........', '..www.ws.', '.wwwwwsss', 'wwwwwwsss', 'wwwwwssSs', '.wwwwsssS', 'wwwsssSS.', '.sssSSS..', '.........'],
  gene: ['e.....b..', '.e...bb..', '..eabB...', '...eB....', '..bBe....', '.bB..e...', 'bB....e..', '.bB..eE..', '..bBeE...'],
  up: ['.........', '....e....', '...eeE...', '..eeeEE..', '.eeeeEEE.', 'eeeeeEEEE', '...eE....', '...eE....', '...EE....'],
  down: ['...gl....', '...lL....', '...lL....', 'gggllLLLL', '.ggllLLL.', '..gllLL..', '...lLL...', '....L....', '.........'],
  wind: ['.........', '...ww....', '.....w...', 'wwwwws...', '.........', 'sssssssw.', '........w', '.wwww..ws', '.....sss.'],
};
const dyes = c => ({ h: hueShadeHex(c, 1.35), e: c, E: hueShadeHex(c, 0.82), F: hueShadeHex(c, 0.62), i: hueShadeHex(c, 1.3), I: c, J: hueShadeHex(c, 0.68), w: hueShadeHex(c, 1.2), s: c, S: hueShadeHex(c, 0.75), m: hueShadeHex(c, 1.2), n: c, N: hueShadeHex(c, 0.7) });
const urls = new Map();
// La dirección del dibujo. tint: de qué color va lo que se tiñe (una fruta, una piedra, una bolsa).
export function cardIcon(name, tint = '') {
  const key = name + tint;
  if (urls.has(key)) return urls.get(key);
  let url = null;
  if (!tint && MIND_ICONS.includes(name)) url = mindIcon(name).toDataURL();
  else if (ICONS[name]) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), pal = tint ? { ...PAL, ...dyes(tint) } : PAL; c.width = c.height = 9;
    ICONS[name].forEach((r, j) => { for (let i = 0; i < 9; i++) if (r[i] && r[i] !== '.') { x.fillStyle = pal[r[i]]; x.fillRect(i, j, 1, 1); } });
    url = c.toDataURL();
  }
  urls.set(key, url);
  return url;
}
export const CARD_ICONS = Object.keys(ICONS);
