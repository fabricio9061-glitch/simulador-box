// Lo que le pasa a alguien, dibujado sobre la cabeza: enfermo (según de qué), en tratamiento, lastimado, nervioso, en crisis y dormido.
// Una sola familia para todos. El ánimo es siempre una nube (gris con rayo, azul con lluvia, roja que chispea) o el remolino del que
// anda perdido; la salud es una cosa que se reconoce (termómetro, bicho verde, trébol, cruz de hojas, venda).
// Mismo punto que el cuerpo del que lo lleva, luz de arriba a la izquierda y borde del color de cada parte, nunca negro.
// Un estado nuevo: su dibujo en ART (hasta 13x13, sin el borde, que se pone solo) y quién lo lleva, en statesOf.
import { hueShadeHex } from './pixel-light.js';

const PAL = {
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
  radiacion: [520, ['.....CCC.....', '...CCCCBBB...', '..CDCCBBBDB..', '.CDDDBBBDDDB.', '.DDDDBBBDDDD.', 'CDDDDBDBDDDDA', 'CDDDDDDDDDDDA', 'CBBBBBDBBAAAA', '.BBBBDDDAAAA.', '.BBBBDDDAAAA.', '..BBDDDDDAA..', '...BDDDDDA...', '.....AAA.....'],
    ['.....www.....', '...wwwwCCC...', '..wDwwCCCDC..', '.wDDDCCCDDDC.', '.DDDDCCCDDDD.', 'wDDDDCDCDDDDB', 'wDDDDDDDDDDDB', 'wCCCCCDCCBBBB', '.CCCCDDDBBBB.', '.CCCCDDDBBBB.', '..CCDDDDDBB..', '...CDDDDDB...', '.....BBB.....']],
  tratado: [600, ['...uuuu...', '.uuuJJutt.', '.uuuJIttt.', 'uuuuJItttt', 'uJJJIIIHHt', 'uIIIIHHGGs', 'uuttIHttts', '.uttHGtts.', '.tttHGtss.', '...ssss...']],
  herido: [600, ['.......NNN.', '......NNMMN', '.....NNMMML', '....uuuMML.', '...uLutLL..', '..NuuLuuL..', '.NMuLutt...', 'NNMMttt....', 'NMMML......', '.MML.......']],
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
const frameAt = (k, ms) => { const f = framesOf(k); return f[Math.floor(ms / ART[k][0]) % f.length]; };

// Qué se le ve a un aldeano: primero la salud, después el ánimo.
export function statesOf(sick, mood, tick) {
  const out = [];
  if (sick) out.push(sick.treatedUntil > tick ? 'tratado' : ART[sick.kind] ? sick.kind : 'infeccion');
  if (mood?.break) out.push(ART[mood.break.kind] ? mood.break.kind : 'apatia');
  else if (mood?.stress > 0.75) out.push('nervioso');
  return out;
}

// Los de este cuadro se juntan y se dibujan al final, encima de todos: así nadie tapa el ícono de otro.
// Si dos se pisan, el de más atrás sube lo justo (de a poco, sin saltar).
let queue = [];
const lift = new Map();
// id: de quién es; x, y: el punto sobre su cabeza; q: cuánto mide un punto de su cuerpo.
export function pushStates(id, states, x, y, q, ms) { if (states.length) queue.push({ id, states, x, y, q, ms }); }
export function drawStates(ctx) {
  const placed = [];
  queue.sort((a, b) => b.y - a.y);
  for (const s of queue) {
    const imgs = s.states.map(k => frameAt(k, s.ms)), w = (imgs.reduce((n, i) => n + i.width, 0) + imgs.length - 1) * s.q, h = Math.max(...imgs.map(i => i.height)) * s.q, x = s.x - w / 2;
    let y = s.y - h;
    for (let n = 0; n < 4; n++) { const o = placed.find(p => x < p[0] + p[2] && x + w > p[0] && y < p[1] + p[3] && y + h > p[1]); if (!o) break; y = o[1] - h; }
    placed.push([x, y, w, h]);
    const want = (s.y - h - y) / s.q, was = lift.get(s.id) ?? want, up = Math.abs(want - was) < 0.3 ? want : was + (want - was) * 0.15;
    lift.set(s.id, up);
    const bob = Math.round(Math.sin(s.ms / 420) * 0.8) * s.q;               // sube y baja de a un punto
    let at = x;
    for (const i of imgs) { ctx.drawImage(i, at, s.y - (i.height + up) * s.q + bob, i.width * s.q, i.height * s.q); at += (i.width + 1) * s.q; }
  }
  if (lift.size > 400) lift.clear();
  queue = [];
}
// Uno suelto, con el pie en (x, y): el de las criaturas chicas.
export function drawState(ctx, k, x, y, q, ms) {
  const i = frameAt(k, ms);
  ctx.drawImage(i, x - i.width * q / 2, y - i.height * q + Math.round(Math.sin(ms / 420) * 0.8) * q, i.width * q, i.height * q);
}
// Dormido: tres zetas que suben y se apagan. deep: sueño profundo (invernando), más grandes y lentas. side: hacia qué lado.
export function drawZ(ctx, x, y, q, ms, side = 1, deep = false) {
  const period = deep ? 2800 : 2000, was = ctx.globalAlpha;
  for (let k = 0; k < 3; k++) {
    const t = ((ms + k * period / 3) % period) / period, i = framesOf(deep || t > 0.4 ? 'Z' : 'z')[0], m = deep ? 1.25 : 1;
    ctx.globalAlpha = was * Math.min(1, t * 8, (1 - t) * 1.8);
    ctx.drawImage(i, x + side * Math.round(t * 13 + Math.sin(t * 6 + k)) * q - i.width * q * m / 2, y - Math.round(t * 27) * q - i.height * q * m, i.width * q * m, i.height * q * m);
  }
  ctx.globalAlpha = was;
}
// Para la ficha: el mismo dibujo, centrado en 16x16.
const urls = new Map();
export function stateURL(k) {
  if (!urls.has(k)) { const c = document.createElement('canvas'), i = framesOf(k)[0]; c.width = c.height = 16; c.getContext('2d').drawImage(i, (16 - i.width) >> 1, (16 - i.height) >> 1); urls.set(k, c.toDataURL()); }
  return urls.get(k);
}
