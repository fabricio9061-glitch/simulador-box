// Lo que le pasa a alguien, dibujado en su ficha: enfermo (según de qué), en tratamiento, lastimado, nervioso, en crisis y dormido.
// hasta la v341 iba sobre la cabeza; el dueño lo pidió solo en la ficha (v342): en el mapa no se dibuja nada arriba de nadie.
// Una sola familia para todos. El ánimo es siempre una nube (gris con rayo, azul con lluvia, roja que chispea) o el remolino del que
// anda perdido; la salud es una cosa que se reconoce (termómetro, bicho verde, trébol, cruz de hojas, venda).
// Luz de arriba a la izquierda y borde del color de cada parte, nunca negro.
// Un estado nuevo: su dibujo en ART (hasta 13x13, sin el borde, que se pone solo) y quién lo lleva, en statesOf.
import { hueShadeHex } from './pixel-light.js?v=734';

const PAL = {
  // el Mutágeno
  1: '#7c2a68', 2: '#c04a9a', 3: '#e878bc', 4: '#fbd0e8',
  // nube: gris, azul y roja, de la sombra a la luz
  a: '#6f7c9c', b: '#96a4c0', c: '#bfcadd', d: '#e6ecf4',
  e: '#3f5688', f: '#5874a8', g: '#7f9bca', h: '#b0c6e4',
  i: '#7c2438', j: '#ac3540', k: '#d8584a', l: '#f49a72',
  // rayo, lluvia, remolino
  y: '#f8d766', Y: '#e09a30', w: '#fff6c8', r: '#8ed0ee', R: '#4f9fd0',
  m: '#6a4a9c', n: '#9474c8', o: '#c0a4ea', p: '#ece0fc',
  // vidrio, mercurio, papel
  s: '#a3b0ca', t: '#d4dcea', u: '#fbfcf8', v: '#e0483f', V: '#a82c3a', x: '#ff9a80',
  // verdes, trébol, venda
  G: '#3c7a3a', H: '#5fa044', I: '#8cc65a', J: '#c8ec90', K: '#28502f',
  A: '#b27a28', B: '#e8b83e', C: '#fbe480', D: '#3c3244',
  q: '#ff9cac', Q: '#e8556e', P: '#b0304e',
  L: '#b89670', M: '#dcbc92', N: '#f4dfba',
};
const CLOUD = ['....ddd....', '..ddcccd...', '.dccccccdd.', 'dccccccbccb', 'cbbbccbbbba', '.aabbaaaaa.'];
const dye = (rows, to) => rows.map(r => r.replace(/[abcd]/g, k => to['abcd'.indexOf(k)]));
const BLUE = dye(CLOUD, 'efgh'), RED = dye(CLOUD, 'ijkl');
// Cada estado, con sus cuadros (el segundo número: cuántos milisegundos dura cada uno).
const ART = {
  nervioso: [420, [...CLOUD, '.....wy....', '....wyY....', '....yyyY...', '.....yY....', '.....Y.....'],
    [...CLOUD, '.....wy....', '....wyY....', '....yyyY...', '.....yY....', '.....Y.....'],
    [...dye(CLOUD, 'bcdd'), '.....ww....', '....www....', '....wwwy...', '.....wy....', '.....y.....']],
  apatia: [170, [...BLUE, '..r........', '..R...r....', '......R..r.', '.........R.', '...........'],
    [...BLUE, '...........', '..r........', '..R...r....', '......R..r.', '.........R.'],
    [...BLUE, '.........r.', '.........R.', '..r........', '..R...r....', '......R....'],
    [...BLUE, '......r....', '......R..r.', '.........R.', '..r........', '..R...r....']],
  furia: [150, [...RED, '..wy...wy..', '.wyY..wyY..', '..yyY..yyY.', '..yY...yY..', '..Y....Y...'],
    [...dye(CLOUD, 'jkll'), '..ww...ww..', '.www..www..', '..wwy..wwy.', '..wy...wy..', '..y....y...'],
    [...RED, '...........', '...........', '...........', '...........', '...........']],
  vagar: [200, ['...pppp...', '.ppooooo..', '.po....on.', 'po..pp..nn', 'po.po.n.nn', 'oo.on.n.nm', 'on..nnn.nm', '.nn....mm.', '..nnnmmm..'],
    ['..pppp....', '.pooooon..', 'po....onn.', 'po.pp..nn.', 'oo.p.o..nm', 'oo.on.n.nm', '.nn..nn.m.', '.nnn...mm.', '...nmmm...']],
  gripe: [460, ['........uu.', '.......utts', '......utvs.', '.....utvs..', '....utvs...', '...utvs....', '..uvvs.....', '.uxvVs.....', '.uvVVs.....', '..sss......'],
    ['........uu.', '.......uvts', '......uxvs.', '.....uxvs..', '....uxvs...', '...uxvs....', '..uxvs.....', '.uxvvs.....', '.uvvVs.....', '..sss......']],
  infeccion: [380, ['....I.....', '.I..J..H..', '..JJJII...', '..JIIIIH..', 'IIIKIIKHHG', '..IIIIHH..', '..IHKKHG..', '...HHGG...', '.H..G..G..', '....G.....'],
    ['..........', '..I.J.H...', '..JJJIIH..', '.JJIIIIHH.', '.IIKIIKHG.', '.IIIIIHHG.', '..IHKKHG..', '..HHHGG...', '..H.G.G...', '..........']],
  peste: [560, ['..ttuuut..', '.tuuuuuut.', 'tuuuuuuuts', 'tuKKuKKuts', 'tuKKuKKuts', '.tuuKuuts.', '..tuuuts..', '..uKuKus..', '..tststs..'],
    ['..ttuuut..', '.tuuuuuut.', 'tuuuuuuuts', 'tuKKuKKuts', 'tuKIuIKuts', '.tuuKuuts.', '..tuuuts..', '..uKuKus..', '..tststs..']],
  zombie: [620, ['..HHHHH..', '.HIIIIIH.', 'HIJIIIIIG', 'HIKKIKKIG', 'HIKvIvKIG', 'HIIIIIIHG', '.HuKuKuG.', '.GIIPPHG.', '..GGPGG..'],
    ['..HHHHH..', '.HIIIIIH.', 'HIJIIIIIG', 'HIKKIKKIG', 'HIvKIKvIG', 'HIIIIIIHG', '.HKKKKKG.', '.GuIPuHG.', '..GGPGG..']],
  // Enfermo por el Mutágeno (world/mutagen-sick.js): una gota rosada que burbujea. mancha: la marca que le quedó.
  mutageno: [420, ['....2.....', '...222....', '...232....', '..22322...', '..23432...', '.2234332..', '.2344332..', '.2K43K21..', '.2333321..', '..22211...'],
    ['....2.....', '...222....', '...232....', '..22432...', '..23332...', '.2333432..', '.2334432..', '.2K33K21..', '.2343321..', '..22211...']],
  mancha: [900, ['..22......', '.2332..2..', '.23332.32.', '..2332....', '......22..', '.2...2332.', '232..2332.', '.22...22..']],
  radiacion: [520, ['.....CCC.....', '...CCCCBBB...', '..CDCCBBBDB..', '.CDDDBBBDDDB.', '.DDDDBBBDDDD.', 'CDDDDBDBDDDDA', 'CDDDDDDDDDDDA', 'CBBBBBDBBAAAA', '.BBBBDDDAAAA.', '.BBBBDDDAAAA.', '..BBDDDDDAA..', '...BDDDDDA...', '.....AAA.....'],
    ['.....www.....', '...wwwwCCC...', '..wDwwCCCDC..', '.wDDDCCCDDDC.', '.DDDDCCCDDDD.', 'wDDDDCDCDDDDB', 'wDDDDDDDDDDDB', 'wCCCCCDCCBBBB', '.CCCCDDDBBBB.', '.CCCCDDDBBBB.', '..CCDDDDDBB..', '...CDDDDDB...', '.....BBB.....']],
  tratado: [600, ['...uuuu...', '.uuuJJutt.', '.uuuJIttt.', 'uuuuJItttt', 'uJJJIIIHHt', 'uIIIIHHGGs', 'uuttIHttts', '.uttHGtts.', '.tttHGtss.', '...ssss...']],
  herido: [600, ['.......NNN.', '......NNMMN', '.....NNMMML', '....uuuMML.', '...uLutLL..', '..NuuLuuL..', '.NMuLutt...', 'NNMMttt....', 'NMMML......', '.MML.......']],
  // La suerte que le dio quien juega (world/bless.js): una herradura de oro que brilla, y un ojo violeta que mira para los dos lados.
  suerte: [520, ['.BB.....AB.', 'BCC.....BBA', 'BwC.....BBA', 'BCB.....BBA', 'BCB.....BAA', 'BCB.....BBA', '.BCB...BBA.', '.BBCCCBBBA.', '..ABBBBAA..', '....AAA....'],
    ['.BB.....AB.', 'BCC.....BCA', 'BCC.....CwC', 'BCB.....BCA', 'BCB.....BAA', 'BCB.....BBA', '.BwB...BBA.', '.BBCCCBBBA.', '..ABBBBAA..', '....AAA....']],
  malasuerte: [700, ['....mmm....', '..mnnnnnm..', '.mnpuuupnm.', 'mnpuDDuuunm', 'mnuuDwDuunm', '.mnuuDDuum.', '..mnnuunm..', '....mmm....', '...o...n...', '....n.o....'],
    ['....mmm....', '..mnnnnnm..', '.mnpuuupnm.', 'mnuuuDDupnm', 'mnuuDwDuunm', '.mnuuDDuum.', '..mnnuunm..', '....mmm....', '....n.o....', '...o...n...']],
  // El que volvió de la muerte (world/risen.js): una brasa que se apagaba y prende otra vez, con su aro de luz.
  volvio: [420, ['...BCCCB...', '..B.....B..', '...ABBBA...', '...........', '.....y.....', '....yCY....', '...yCwCY...', '...YwuwY...', '...YCwCY...', '....YYY....'],
    ['...CwwwC...', '..C.....C..', '...BCCCB...', '.....y.....', '....yC.....', '....CwY....', '...ywuCY...', '...YuuwY...', '...YCwCY...', '....YYY....']],
  // Lo que siente (world/feelings.js): el sol del contento, el corazón, el corazón partido del duelo, la lágrima, la llama del enojo,
  // el sobresalto del miedo, los tufos del asco, la estrella del orgullo, la pregunta del curioso y los puntos del que se aburre.
  alegria: [320, ['.....y.....', '.y.......y.', '...CyyY....', '..CwyyyY...', '..wyyyyY...', 'y.CyyyyY..y', '..yyyyYA...', '...YYYA....', '.y.......y.', '.....y.....'],
    ['...........', '..y.....y..', '...CyyY....', '..CwyyyY...', '.ywyyyyYy..', '..CyyyyY...', '..yyyyYA...', '...YYYA....', '..y.....y..', '...........']],
  amor: [300, ['.qQQ...QQP.', 'qxqQQ.QQQPP', 'qqQQQQQQQPP', 'QQQQQQQQPPP', '.QQQQQQPPP.', '..QQQQPPP..', '...QQPPP...', '....PPP....', '.....P.....'],
    ['...........', '..qQ...QP..', '.qxQQ.QQPP.', '.qQQQQQQPP.', '.QQQQQQPPP.', '..QQQQPPP..', '...QQPPP...', '....PPP....', '.....P.....']],
  duelo: [700, ['.gfe...fee.', 'ghgfe..ffee', 'ggff...fffe', 'gffff..feee', '.fffe..fee.', '..ffee.ee..', '...fe..e...', '....ee.....', '.....e.....'],
    ['gfe.....fee', 'hgfe...ffee', 'gff....fffe', 'ffff...feee', '.ffe...fee.', '..fee..ee..', '...e...e...', '....e......', '...........']],
  tristeza: [260, ['....r....', '....r....', '...rrR...', '...rrR...', '..rrrRR..', '..urrRR..', '.uurrRRf.', '.urrrRRf.', '..rrRRf..', '...fff...'],
    ['.........', '....r....', '....r....', '...rrR...', '..rrrRR..', '..urrRR..', '.uurrRRf.', '.urrrRRf.', '..rrRRf..', '...fff...'],
    ['....r....', '...rrR...', '...rrR...', '..rrrRR..', '..urrRR..', '.uurrRRf.', '.urrrRRf.', '..rrRRf..', '...fff...', '.........']],
  enojo: [140, ['.....l....', '....ll..l.', '..l.lkl...', '..lklkk...', '.lkkykkk..', '.kkyyykkj.', '.kkywyykj.', '.kywwyykj.', '..kywykj..', '...jjj....'],
    ['....l.....', '.l..ll....', '....lkl...', '...lkkkl..', '.llkykkk..', '.kkyyykkj.', '.kkyywykj.', '.kyywwykj.', '..kywykj..', '...jjj....']],
  miedo: [110, ['...ppo..', '..uppoo.', '..uppoo.', '..uppoo.', '...ppon.', '...ppn..', '...pon..', '........', '...ppn..', '...oon..'],
    ['..ppo...', '.uppoo..', '.uppoo..', '.uppoo..', '..ppon..', '..ppn...', '..pon...', '........', '..ppn...', '..oon...']],
  asco: [420, ['..J.....J..', '...J...J...', '..I...I....', '...........', ...dye(CLOUD, 'GHIJ')],
    ['.J.....J...', '..J.....J..', '...I...I...', '...........', ...dye(CLOUD, 'GHIJ')]],
  orgullo: [380, ['.....C.....', '....CwB....', '....CBB....', 'CCCCCBBBBBB', '.CwCBBBBBA.', '..CCBBBBA..', '..CBBBBBA..', '.CBBBABBBA.', '.CBAA.AABA.', '.AA.....AA.'],
    ['.....w.....', '....wwC....', '....wCC....', 'wwwwwCCCCCC', '.wwwCCCCCB.', '..wwCCCCB..', '..wCCCCCB..', '.wCCCBCCCB.', '.wCBB.BBCB.', '.BB.....BB.']],
  curioso: [520, ['..CCCy..', '.CCyyyy.', '.Cy..yyY', '......yY', '....yyY.', '...yyY..', '...yY...', '........', '...yY...', '...YY...'],
    ['........', '..CCCy..', '.CCyyyy.', '.Cy..yyY', '....yyY.', '...yyY..', '...yY...', '........', '...yY...', '...YY...']],
  aburrido: [420, ['...........', 'uut........', 'uts........', 'tss........'], ['...........', 'uut.uut....', 'uts.uts....', 'tss.tss....'], ['...........', 'uut.uut.uut', 'uts.uts.uts', 'tss.tss.tss']],
  // El calor, el frío y la cría en camino (v733): el termómetro lleno con su sol, el copo y el biberón.
  calor: [600, ['....uu......', '...u..u..Y..', '...u..u.YyY.', '...uv.u..Y..', '...uv.u.....', '...uv.u..Y..', '...uv.u.YyY.', '..u.vv.u.Y..', '..uvxvvu....', '..uvvvvu....', '...uvvu.....', '....uu......']],
  frio: [600, ['.....r.....', '..r.rrr.r..', '...r.r.r...', '.r..rrr..r.', 'rrrrrurrrrr', '.r..rrr..r.', '...r.r.r...', '..r.rrr.r..', '.....r.....']],
  cria: [600, ['....33....', '...3443...', '....33....', '..YYYYYY..', '...uuuu...', '..uuuuuu..', '..u3333u..', '..u3443u..', '..u3333u..', '..u3333u..', '...uuuu...']],
  z: [600, ['pppp', '..p.', '.p..', 'pppp']], Z: [600, ['pppppp', '....p.', '...p..', '..p...', '.p....', 'pppppp']],
};

// Un cuadro como lienzo: el dibujo y, alrededor, un punto del mismo color que toca, oscurecido.
function bake(rows) {
  const W = Math.max(...rows.map(r => r.length)) + 2, H = rows.length + 2, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), at = (i, j) => PAL[rows[j - 1]?.[i - 1]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const own = at(i, j), near = own ?? at(i, j + 1) ?? at(i + 1, j) ?? at(i - 1, j) ?? at(i, j - 1);
    if (near) { x.fillStyle = own ?? hueShadeHex(near, 0.42); x.fillRect(i, j, 1, 1); }
  }
  return c;
}
const baked = new Map();
function framesOf(k) {
  if (!baked.has(k)) baked.set(k, ART[k].slice(1).map(bake));
  return baked.get(k);
}

// Qué se le ve a un aldeano: primero la salud, después el ánimo.
export function statesOf(sick, mood, tick) {
  const out = [];
  if (sick) out.push(sick.treatedUntil > tick ? 'tratado' : ART[sick.kind] ? sick.kind : 'infeccion');
  if (mood?.break) out.push(ART[mood.break.kind] ? mood.break.kind : 'apatia');
  else if (mood?.stress > 0.75) out.push('nervioso');
  return out;
}

// Para la ficha: el mismo dibujo, centrado en 16x16.
const urls = new Map();
export function stateURL(k) {
  if (!ART[k]) k = 'infeccion';
  if (!urls.has(k)) { const c = document.createElement('canvas'), i = framesOf(k).at(k === 'aburrido' ? -1 : 0); c.width = c.height = 16; c.getContext('2d').drawImage(i, (16 - i.width) >> 1, (16 - i.height) >> 1); urls.set(k, c.toDataURL()); }
  return urls.get(k);
}
