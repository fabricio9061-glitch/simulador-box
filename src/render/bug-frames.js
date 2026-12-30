// Los insectos, cada uno en su lienzo chico (el mismo píxel que los demás animales): pocas posturas por especie, guardadas.
// insects.js elige la postura según lo que hace el bicho en el mundo y la mueve; acá solo está cómo se ve.
const KEPT = new Map();
// Lienzo desde filas de letras. pal: letra → color. Se guarda por clave.
function rows(key, list, pal) {
  let c = KEPT.get(key);
  if (c) return c;
  const W = Math.max(...list.map(r => r.length)), H = list.length;
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  list.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const v = pal[r[i]]; if (v) { x.fillStyle = v; x.fillRect(i, j, 1, 1); } } });
  KEPT.set(key, c);
  return c;
}
const WING = 'rgba(226,240,252,0.88)', WING2 = 'rgba(176,206,232,0.78)';

// abeja: rayas, pecho peludo, dos pares de alas de vidrio
const BEE = { Y: '#f4c436', y: '#d2922a', D: '#3a2616', F: '#e0a848', f: '#a8742e', K: '#241810', w: WING, v: WING2 };
export const beeFrame = up => rows('bee' + up, up ? ['..vw...', '..vww..', '.YDYFf.', 'yDYDFFK', '.DyDfK.'] : ['.......', 'vww....', '.vYwFf.', 'yDYDFFK', '.DyDfK.'], BEE);

// mosca: cuerpo gris azulado con brillo, ojo rojo grande
const FLY = { G: '#5c6676', g: '#3a4250', k: '#23272f', r: '#b83a34', R: '#e2705e', w: WING, v: WING2 };
export const flyFrame = (fly, up) => rows('fly' + fly + up, !fly ? ['vww...', 'gGwGR.', 'kgGgrr', '.k.k.k'] : up ? ['.vw...', '..ww..', 'gGGGR.', 'kgggrr'] : ['......', 'vwww..', 'gGGGR.', 'kgggrr'], FLY);

// la que cayó al agua: alas abiertas, pegadas a la superficie; se sacuden al patalear. dead: panza arriba, con las patas encogidas
export const wetFlyFrame = (up, dead) => rows('wetfly' + (dead ? 'x' : up), dead ? ['..k.k.k..', 'vwgggGrwv', '.vw...wv.'] : up ? ['ww.....ww', '.vw...wv.', '..gGGGR..', '..kgggrr.'] : ['.........', 'vww...wwv', '..gGGGR..', '...gggrr.'], FLY);

export const wetBeeFrame = (up, dead) => rows('wetbee' + (dead ? 'x' : up), dead ? ['...k.k.k..', 'vw.YDYFf.v', '.vyDYDFFK.'] : up ? ['.ww....ww..', '..vw..wv...', '..YDYDFfK..', '...yDyDff..'] : ['...........', 'vwww..wwwv.', '..YDYDFfK..', '...yDyDff..'], { ...BEE, k: '#241810' });
// la oruga mojada: se dobla para un lado y para el otro. L: sus colores
export const wetCaterpillarFrame = (L, w) => rows('wetcat' + L[0] + w, w ? ['..abab....', '.ab..abah.', 'a......bhe'] : ['a......bh.', '.ab..abahe', '..abab....'], { a: L[0], b: L[1], h: L[1], e: '#141018' });
// la hormiga en el agua: el cuerpo largo sobre la superficie y las patas abiertas, que reman de a tres. dead: encogida, panza arriba
export const wetAntFrame = (up, dead) => rows('wetant' + (dead ? 'x' : up), dead ? ['...k.kk.k..', '..ooDodDDo.', '...DD.D....'] : up ? ['..k...k..k.', '...k..k.k..', '.oDDdoDodDn', '.DDDDdDoDD.', '..k..k..k..', '.k..k....k.'] : ['...k.k...k.', '....kk..k..', '.oDDdoDodDn', '.DDDDdDoDD.', '...k..k..k.', '...k...k..k'], { D: '#40221a', d: '#56301f', o: '#7c4a34', k: '#3a2418', n: '#8a5a40' });
// la termita que quedó en el agua: quieta, con las patas recogidas. big: soldado; bride: la que voló a fundar
export const wetTermiteFrame = (big, bride) => rows('wetterm' + big + bride, big ? ['.sPPPp.hHHm.', 'PPPPPpphHHHm', '.ppPp..hhHm.'] : ['.sPPp.hH.', 'PPPPpphHm', '.ppp..hh.'], bride ? { P: '#6e4630', p: '#583622', s: '#8a5c40', H: '#4a2c20', h: '#382018', m: '#382018' } : { P: '#ecd8b0', p: '#cbb285', s: '#fbf0d4', H: big ? '#8a3f1c' : '#c0702c', h: big ? '#6c2f14' : '#a05820', m: '#5a3626' });
// el mismo dibujo con las últimas filas bajo el agua (se ven apenas); over: muerto, panza arriba
export function sunkFrame(key, img, cut, over) {
  const id = 'sunk' + key + (over ? 'x' : ''); let c = KEPT.get(id); if (c) return c;
  c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'), H = img.height, W = img.width;
  if (over) { x.translate(0, H); x.scale(1, -1); }
  x.drawImage(img, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(0, H - cut, W, cut);
  KEPT.set(id, c); return c;
}

// larva de mosca en la carne: blanca, gordita, sin patas; la onda le corre por el lomo. big: ya casi crecida
const GRUB = { a: '#fbf4dc', b: '#ecdfb4', c: '#cdb884', d: '#a08a5a', h: '#6a4a30' };
export const grubFrame = (w, big) => rows('grub' + w + big, big ? [['..aa....', 'aabbaab.', 'bcbbcbbh', '.ccdccd.'], ['....aa..', '.abaabb.', 'bbcbbcbh', '.cdccdc.']][w] : [['.aa..', 'bbbbh', '.cc..'], ['..aa.', 'bbbbh', '..cc.']][w], GRUB);
// la que vive en el agua: cuelga cabeza abajo de la superficie y se dobla para un lado y para el otro
const WRIG = { h: '#54492c', a: '#8d8152', b: '#6f6540', t: '#c9c08c' };
export const wrigglerFrame = w => rows('wrig' + w, [['.t..', '..a.', '..b.', '.a..', 'bab.', '.hh.', '.hh.'], ['.t..', '.a..', '.b..', '.a..', 'bab.', '.hh.', '.hh.'], ['.t..', 'a...', 'b...', '.a..', 'bab.', '.hh.', '.hh.']][w], WRIG);
// pupa: en tierra, un barrilito marrón con anillos; en el agua, una coma gorda
export const grubPupaFrame = wet => rows('grubpupa' + (wet ? 1 : 0), wet ? ['t.t..', '.hhh.', 'hbbhh', 'hbh.a', '.h.ab', '...b.'] : ['.oppo.', 'oqpqpo', 'rprprr', '.rrrr.'], { ...WRIG, o: '#a8642e', p: '#c8843e', q: '#e2a860', r: '#7a4420' });
// libélula de costado, con las cuatro alas abiertas (dos para arriba y dos para abajo). up 1: alas altas; 0: a media altura; 2: posada, alas tendidas
const DRAGON = { M: { a: '#2f7fb4', b: '#5fc0e4', c: '#1f4f78', T: '#5a9a4a', t: '#3c7034' }, F: { a: '#a8803a', b: '#d8b060', c: '#6a4a24', T: '#7a9a48', t: '#566e32' }, new: { a: '#d8ccA8', b: '#efe6cc', c: '#a89a78', T: '#d0d0a8', t: '#a8a880' } };
export const dragonFrame = (who, up) => rows('dragon' + who + up, [
  ['..............', '......ww.ww...', '.......vw.vw..', 'cabcabcatTTEe.', '.......wv.wv..', '......ww.ww...', '..............'],
  ['.....w...w....', '.....vw..vw...', '......vw.vw...', 'cabcabcatTTEe.', '......wv.wv...', '.....wv..wv...', '.....w...w....'],
  ['..............', '....www.ww....', '......vvwvv...', 'cabcabcatTTEe.', '......wvwwv...', '.....k..k.k...', '..............']][up], { ...DRAGON[who], E: '#7a3a2a', e: '#c8694a', k: '#2a221c', w: WING, v: WING2 });
// la cría: chata y parda, con tres pares de patas y la cola en punta. st 0: quieta; 1: camina; 2: la mandíbula afuera
export const nymphFrame = st => rows('nymph' + st, [['............', '..bcbbTTt...', 'cbababTTthe.', '..cbbcTTt...', '...k.k.k....'], ['............', '..bcbbTTt...', 'cbababTTthe.', '..cbbcTTt...', '..k.k.k.....'], ['............', '..bcbbTTt...', 'cbababTThejj', '..cbbcTTt..j', '...k.k.k....']][st], { a: '#a08a54', b: '#7e6a3e', c: '#55462a', T: '#8c7a48', t: '#6a5a34', h: '#76643a', e: '#1c1612', j: '#d8c48a', k: '#463a22' });
// isoca: gorda, blanca, doblada en C, con la cabeza marrón y la cola oscura de la tierra que tragó. st 0 y 1: se arrastra; 2: enroscada
const ISOCA = { a: '#fffaea', b: '#efe2c2', c: '#cdb98e', d: '#8d8378', h: '#a85a28', H: '#6e3414', k: '#8a5a34' };
export const isocaFrame = st => rows('isoca' + st, [['..aabb....', '.dabbabhh.', 'ddcbcbcHhk', '.dc.kk.k..'], ['...aabb...', '.daabbbhh.', 'ddccbcbHhk', '..ck.kk...'], ['..abba..', '.bbccbb.', 'dd....hh', 'dd...Hhk', '.dc..k..']][st], ISOCA);
// bicho torito de costado: negro lustroso, y el macho con el cuerno largo que se curva para atrás y el corto del lomo. st 0 y 1: patas; 2: el lomo abierto, volando
const TORO = { k: '#17100e', a: '#3a2620', b: '#5e4034', c: '#a07a62', f: '#7a4a30', w: WING, v: WING2 };
export const toritoFrame = (sex, st) => rows('torito' + sex + st, (sex === 'M'
  ? [['...........k.', '........k..kk', '..abbb.ka..k.', '.abcbbakaa.k.', 'kaabbakkaaak.', '.kkkkkkkkkk..', '.f..f..f.....'], ['...........k.', '........k..kk', '..abbb.ka..k.', '.abcbbakaa.k.', 'kaabbakkaaak.', '.kkkkkkkkkk..', '..f..f..f....']]
  : [['...........', '..abbb.aa..', '.abcbbakba.', 'kaabbakkaak', '.kkkkkkkkk.', '.f..f..f...'], ['...........', '..abbb.aa..', '.abcbbakba.', 'kaabbakkaak', '.kkkkkkkkk.', '..f..f..f..'], ['..vww......', '.vwwwb.aa..', '..babbakba.', '.fbabbkkaak', '...ffkkkkk.', '...........']])[st], TORO);
// huevos de mosca: granitos de arroz amontonados
export const flyEggFrame = wet => rows('flyegg' + (wet ? 1 : 0), wet ? ['..dada.', 'dadadad', '.adada.'] : ['.ab.ba.', 'abaabab', '.babba.'], { a: '#fffbea', b: '#e2d6b0', d: '#5c5236' });

// escarabajo: una gota negra y brillante, con las patas de adelante dentadas. fly: levanta los élitros y saca las alas; play: patas y cabeza escondidas
const BEE2 = { K: '#1c1a26', D: '#2c2a3a', M: '#454258', H: '#8c8aae', W: '#d6d8ec', r: '#6a4430', o: '#4a3026', w: WING, v: WING2 };
export const beetleFrame = (step, play) => rows('beetle' + (play ? 'x' : step), play ? ['..DMMD..', '.DMHWMD.', 'KDMMMMDK', '.KKKKKK.'] : ['..DMMD....', '.DMHWMDD..', 'KDMMMMDDr.', '.KKKKKKKKr', step ? '.o..o.o...' : '..o..o..o.'], BEE2);
export const beetleFlyFrame = up => rows('beetlefly' + up, up ? ['.vw.vw....', '..wwDwM...', '..DDDMHD..', '.KDDDDDDr.', '..KKKKKKKr'] : ['....D.M...', 'vwwwDDMM..', '.vDDDMHD..', '.KDDDDDDr.', '..KKKKKKKr'], BEE2);
// su cría: larga y clara, con la cabeza marrón y mandíbulas; y donde se enterró, un montoncito de tierra removida
export const beetleGrubFrame = w => rows('beetlegrub' + w, [['..aa..aa..', 'abbaabbahH', '.cc.cc.chh', '.d.d..d...'], ['.aa..aa...', 'abbaabbahH', 'cc.cc.cchh', '..d.d..d..']][w], { a: '#f4e8c4', b: '#e2d09c', c: '#b89c66', d: '#7a5a3a', h: '#7a3e22', H: '#a85c34' });
export const beetleHoleFrame = () => rows('beetlehole', ['...ab...', '.abbcab.', 'abcddcba', '.c.cc.c.'], { a: '#b08a5c', b: '#8e6a44', c: '#6c4e32', d: '#3a281c' });

// reina de las hormigas con alas (el vuelo nupcial)
export const queenFrame = up => rows('queen' + up, up ? ['..vw....', '..vww...', '.AAaBbBa', 'aAAA.k.k'] : ['........', 'vwww....', '.AAaBbBa', 'aAAA.k.k'], { A: '#6a3c26', a: '#44241a', B: '#7c4a30', b: '#56301f', k: '#33190f', w: WING, v: WING2 });

// mariposa vista de arriba: B = { wing, edge, dot }. open: 0 cerrada (de costado, hacia arriba) … 3 abierta del todo
const lum = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
export function butterflyFrame(B, open) {
  const key = 'bf' + B.wing + B.edge + open;
  let c = KEPT.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 11; c.height = 9;
  const x = c.getContext('2d'), P = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); }, hi = lum(B.wing, 1.35), lo = lum(B.wing, 0.78), body = '#33241c';
  if (!open) {                                                              // cerradas: se ve la cara de abajo, más apagada, con la venita
    for (const [j, a, b] of [[0, 3, 4], [1, 2, 5], [2, 2, 6], [3, 2, 6], [4, 3, 6], [5, 3, 5], [6, 4, 5]]) for (let i = a; i <= b; i++) P(i, j, i === a || j === 0 ? B.edge : (i + j) % 4 === 0 ? lo : lum(B.wing, 0.9));
    P(3, 2, B.dot); P(4, 7, body); P(5, 7, body); P(6, 6, body); P(7, 5, body); P(8, 4, body);
  } else {
    const W = open + 1;
    for (const sd of [-1, 1]) for (let i = 1; i <= W; i++) {
      const f = i / W, X = 5 + sd * i, top = Math.round(3.4 - f * 2.6);
      for (let j = top; j <= 4; j++) P(X, j, i === W && j < 4 ? B.edge : j === top ? (i > 1 ? B.edge : hi) : i === 1 ? lo : j === top + 1 ? hi : B.wing);   // el ala de adelante, con su borde
      if (i > 1 && i === W - (open > 1 ? 1 : 0)) P(X, top + 1, B.dot);
      if (i < W || open < 2) { const bot = i === 1 ? 6 : 7; for (let j = 5; j <= bot; j++) P(X, j, j === bot ? B.edge : i === 1 ? lo : B.wing); }   // la de atrás, redonda
    }
    for (let j = 2; j < 7; j++) P(5, j, j === 3 ? '#6a5040' : body);
    P(4, 1, body); P(6, 1, body); P(3, 0, body); P(7, 0, body);           // las antenas
  }
  KEPT.set(key, c);
  return c;
}

// saltamontes y grillo de costado (miran a la derecha): la pata grande doblada, a medio estirar o estirada
const HOP = { a: '#4a6a24', G: '#8cc84a', g: '#6aa63a', d: '#467e28', W: '#a8b84e', w: '#84983a', b: '#dcdc8a', e: '#2a1a14', L: '#9ad458', l: '#5a9430', r: '#c06a4a' };
const HOPY = { ...HOP, G: '#b0dc6c', g: '#90c850', d: '#689e3a', W: '#a4d060', w: '#90c850', L: '#c0e680' };
const CRI = { a: '#6a4a34', G: '#7a5434', g: '#5c3e26', d: '#3c2818', W: '#9a7044', w: '#6e4c2e', b: '#b08a5c', e: '#140c08', L: '#8a6240', l: '#4a321f', r: '#2c1c10' };
const FOLD = ['.........aa', '...L....a..', '..LlWWGGg..', '.LlWWwGGeG.', 'LlwwwgggGg.', 'l.lbbbbdl..', '.rr.d..d.d.'];
const HALF = ['.........aa', '........a..', '..LLWWGGg..', 'LLlWWwGGeG.', 'lwwwwgggGg.', 'l..bbbbdl..', 'rr..d..d.d.'];
const LONG = ['.........aa', '........a..', '....WWGGg..', '..LLWwGGeG.', 'LLllwgggGg.', 'l...bbbd.d.', 'r..........'];
export const hopperFrame = (young, leg) => rows('hop' + (young ? 1 : 0) + leg, [FOLD, HALF, LONG][leg], young ? HOPY : HOP);
export const cricketFrame = (leg, sing) => rows('cri' + leg + sing, sing ? [sing > 1 ? '..WWw....aa' : '.........aa', sing > 1 ? '...Lww..a..' : '..WWWw..a..', ...FOLD.slice(2)] : [FOLD, HALF, LONG][leg], CRI);

// araña de jardín vista de atrás, cabeza abajo como espera en su tela: panza redonda con la cruz blanca y patas con anillos. side: la misma,
// de costado, para caminar. c: de qué color salió; el macho, flaco y de patas largas.
const SPI = [['#f0a45a', '#cc7434', '#93481f'], ['#c89868', '#9a6840', '#643e26'], ['#dcc260', '#ab8c38', '#725a24'], ['#cfa08e', '#a06656', '#693c36']];
const SPF = [['.l........l.', '..l.hOOo.l..', 'l..lhWOol..l', '.l.hWWWOo.l.', '..lhOWOool..', '...OOWOoo...', '...oOOood...', '.lllkTTklll.', 'l..mkTTkm..l', '..m..kk..m..', '.l..l..l..l.', '.l.l....l.l.'],
  ['..l......l..', '..l.hOOo.l..', '.l.lhWOol.l.', 'l..hWWWOo..l', '.l.hOWOoo.l.', '..lOOWOool..', '...oOOood...', '.lllkTTklll.', '.l.mkTTkm.l.', 'l.m..kk..m.l', '..l..ll..l..', '..l.l..l.l..']];
const SPM = [['.l........l.', '..l......l..', 'l..l.hO.l..l', '.l.lhWOol.l.', '..l.OWOo.l..', '....oOod....', '.lllkTTklll.', 'l..mkTTkm..l', '.m..mkkm..m.', 'l...k..k...l', '..ll....ll..'],
  ['..l......l..', '..l......l..', '.l.l.hO.l.l.', 'l..lhWOol..l', '.l..OWOo..l.', '....oOod....', '.lllkTTklll.', '.l.mkTTkm.l.', 'l.m.mkkm.m.l', '..l.k..k.l..', '.l.l....l.l.']];
export function spiderFrame(c, step, sex, side = false) {
  const [O, o, d] = SPI[c % SPI.length], key = `spi${c % SPI.length}${step}${sex}${side ? 's' : ''}`; let f = (sex === 'M' ? SPM : SPF)[step];
  if (side) { const H = f.length, W = f[0].length; f = Array.from({ length: W }, (_, y) => Array.from({ length: H }, (_, x) => f[x][W - 1 - y]).join('')); }   // acostada: la cabeza para la derecha
  return rows(key, f, { h: '#ffd9a0', O, o, d, W: '#fff6e2', l: '#8a5a38', m: '#d8a870', k: '#5c3a26', T: '#a87a50' });
}
// la bolsa de huevos: seda amarilla esponjosa
export const sacFrame = () => rows('spisac', ['..aab...', '.aabbbc.', 'aabbabcc', 'abbabbcd', 'bbabbccd', '.bbcccd.', '..ccdd..'], { a: '#fff3b8', b: '#f0d47c', c: '#d0a850', d: '#9a7434' });
// una presa envuelta en seda
export const packetFrame = big => rows('spipk' + (big ? 1 : 0), big ? ['..aaab..', '.aabaabc', 'aabaabcc', '.bbccdd.'] : ['.aab.', 'aabbc', '.bcd.'], { a: '#fbfbff', b: '#dfe4ee', c: '#b4bccd', d: '#858ea4' });
