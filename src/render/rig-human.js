// Cuerpo procedural de los aldeanos (como el de los animales y las criaturas chicas): no hay cuadros dibujados de antemano.
// Cada cuadro se arma con un esqueleto simple —cadera, rodillas, tobillos, hombros, codos, manos y cabeza— a partir de:
// · lo que caminó de verdad (el paso avanza con la distancia: los pies no patinan) y si corre (paso largo, inclinado);
// · el terreno (en una cuesta el pie de arriba apoya más alto y el cuerpo se inclina hacia la subida);
// · lo que hace (talar, picar, martillar: el golpe sube lento y baja rápido, con el cuerpo detrás del golpe);
// · cómo está (respira; cansado, con los hombros caídos y la cabeza baja; asustado o tenso, más erguido y alerta);
// · lo que le llama la atención (gira la cabeza hasta donde da un cuello: ver glance) y la edad (los chicos con cabeza grande y
//   piernas cortas; los viejos encorvados, canosos y con paso corto).
// Todo mira a la derecha (de costado); al dibujar se da vuelta si mira a la izquierda. El dibujo es de 32x32.
// La pintura es la misma que la de los animales (flesh.js): seis tonos planos por tela, sombra fría y luz tibia de arriba.
// La cabeza se diseña en píxeles finales (FACE). El peinado, la barba y la ropa salen de la semilla de cada uno (styleOf):
// son siempre los mismos, de cerca, de lejos, dormido y en la ficha.
import { limb as taper } from './flesh.js?v=934';
import { hueShadeHex } from './pixel-light.js?v=934';
import { half } from './plants.js?v=934';
import { R, line, hugs, foreground, background, bake, motion, blink as blinkOf, stepOn, frac, clamp, PI, origin } from './rig-kit.js?v=934';
import { hexMix } from './hd.js';
import { GOOD_COLOR } from '../data/harvest.js';
import { folkBite, folkGrope, RIP } from './zombie-acts.js?v=934';
import { folkBody, folkGesture, folkHurt } from './gestures.js?v=934';
import { rideKey, stroke, gripAt } from './rowing.js?v=934';
import { raceArms } from './race-arms.js?v=934';
import { heldBody } from './in-arms.js?v=934';

// ---- telas y colores ----
const STEPS = [0.46, 0.62, 0.81, 1, 1.15, 1.32], RAMP = new Map();
const ramp = c => { let r = RAMP.get(c); if (!r) RAMP.set(c, r = STEPS.map(k => (k === 1 ? c : hueShadeHex(c, k)))); return r; };   // de la sombra honda (0) al brillo (5)
const PANTS = ['#8a6e50', '#5d6478', '#7d7650', '#5a5470', '#96784e'], BOOT = '#54382a', BELT = '#7a5230', LINEN = '#e6dcc4', WOODC = '#9a6a36';
const MEN = ['short', 'mop', 'short', 'nape'], WOMEN = ['loose', 'braid', 'bun', 'loose', 'braid'];
// Lo propio de cada uno, siempre igual: peinado, barba, color del pantalón, delantal.
function styleOf(o) {
  if (o.look?.race === 'alien') return { hair: 'bald', beard: 0, pants: '#46506a', apron: false, id: `alien${o.look.lamp}` };
  const orc = o.look?.race === 'orc', small = o.look?.race === 'dwarf', n = Math.floor((o.seed ?? 0.37) * 9973), pick = (k, m) => Math.floor(n / k) % m, F = o.sex === 'F';
  if (small) return { hair: F ? 'braid' : 'nape', beard: 0, long: F || o.young ? 0 : 1 + pick(5, 3), cap: o.young ? 0 : pick(11, 3), pants: PANTS[pick(7, PANTS.length)], apron: false, id: n };   // cap: capucha, casquete de hierro o nada
  if (o.look?.race === 'elf') return { hair: F ? ['loose', 'braid', 'loose'][pick(1, 3)] : 'nape', beard: 0, elf: true, wreath: o.young ? 0 : pick(5, 4), pants: ['#6a6248', '#5a6a52', '#7a6a4e'][pick(7, 3)], apron: false, id: n };   // wreath: vincha de hojas, de flores, de plata o nada
  if (o.look?.race === 'neander') return { hair: F ? 'loose' : ['nape', 'mop', 'nape'][pick(1, 3)], beard: F || o.young ? 0 : 2, nea: true, pants: ['#5e4a3a', '#6a5038', '#544234'][pick(7, 3)], apron: false, id: n };   // melena, barba cerrada y cueros
  if (orc) return { hair: F ? 'braid' : o.old ? 'bald' : ['bald', 'nape', 'bald', 'mop'][pick(1, 4)], beard: 0, crest: F || o.young ? 0 : 1 + pick(5, 3), paint: o.young ? 0 : pick(11, 3), orc: true, pants: ['#5e4a3a', '#6a4c34', '#4e463e'][pick(7, 3)], apron: false, id: n };   // crest: cresta, moño alto o pelado; paint: pintura en la cara con el color del campamento
  return { hair: F ? WOMEN[pick(1, 5)] : o.old && pick(1, 3) ? 'bald' : MEN[pick(1, 4)], beard: F || o.young ? 0 : o.old ? 1 + pick(5, 2) : [0, 0, 1, 2, 0, 1][pick(5, 6)],
    pants: PANTS[pick(7, PANTS.length)], apron: F && !o.young && pick(11, 3) === 0, id: n };
}
const pals = new Map();
// Los zombies: la piel que le queda a cada raza (hacia qué color va y cuánto), con el pelo y la ropa sucios.
const DEADSKIN = { neander: ['#93906a', 0.66], alien: ['#868d94', 0.8], orc: ['#c9c7a8', 0.74], dwarf: ['#8d8668', 0.62], elf: ['#a5b387', 0.64], human: ['#8fa268', 0.66] };
const deadSkin = l => hexMix(l.skin ?? '#e9b48a', ...(DEADSKIN[l.race] ?? DEADSKIN.human));
function pal(look, o, dead) {
  const st = styleOf(o), k = [look.color, look.skin, look.hair, st.pants, o.old ? 1 : 0, dead ? 1 : 0, look.z ? 'z' + (look.race ?? '') : '', look.stain ? 's' : ''].join('|');
  let P = pals.get(k);
  if (P) return P;
  if (pals.size > 400) pals.clear();
  const skin = dead ? hexMix(look.skin ?? '#e9b48a', '#a4aeb4', 0.45) : look.skin ?? '#e9b48a', hair0 = look.hair ?? '#5a3620', hair = o.old ? hexMix(hair0, '#d6d2cc', 0.78) : hair0;
  if (look.z) { const sk = deadSkin(look), hr = hexMix(hair, '#5d584c', 0.5), sh = hexMix(look.color ?? '#4f8a3c', '#57523f', 0.42), pt = hexMix(st.pants, '#4a463a', 0.4); P = { skin: ramp(sk), hair: ramp(hr), shirt: ramp(sh), pants: ramp(pt), boot: ramp('#483428'), belt: ramp('#5e442e'), linen: ramp('#a89f86'), skinC: sk, shirtC: sh, pantsC: pt }; }
  else P = { skin: ramp(skin), hair: ramp(hair), shirt: ramp(look.color ?? '#4f8a3c'), pants: ramp(st.pants), boot: ramp(BOOT), belt: ramp(BELT), linen: ramp(LINEN), skinC: skin, shirtC: look.color ?? '#4f8a3c', pantsC: st.pants };
  const H = P.hair, K = P.skin, dark = !look.z && parseInt(hair.slice(1, 3), 16) < 60;   // el pelo casi negro necesita un brillo más claro para tener forma
  P.face = { H: dark ? hexMix(hair, '#8a7f96', 0.42) : H[5], h: dark ? hexMix(hair, '#6a5f78', 0.16) : H[3], g: H[2], G: H[1], S: K[4], s: K[3], d: K[2], D: K[1], n: K[3], e: '#2a2230', m: look.z ? '#4a1a1c' : hexMix(skin, '#8e2f34', 0.5), b: look.z ? K[2] : hexMix(skin, '#e0605a', 0.24), l: '#f7efe2' };
  if (look.stain) P.stain = ramp(hexMix(skin, '#1d1626', 0.82));   // la mano que mató a un unicornio (world/unicorn-curse.js)
  pals.set(k, P);
  return P;
}

// ---- las cabezas, píxel por píxel (de costado miran a la derecha) ----
// H h g G: pelo, del brillo a la sombra; S s d: piel; e: ojo; n: nariz; m: boca; b: mejilla.
const FACE = {
  side: {
    short: ['..HHHH...', '.HHhhhHh.', 'ghhhhhhh.', 'ghhhhSSS.', 'gghhsses.', 'gghdssesn', '.gddsbss.', '..ddssms.', '...dddd..'],
    mop: ['..HHHHH..', '.HHhHhhH.', 'HhhhhhhHh', 'ghhghhhg.', 'ghhghses.', 'gghhdsesn', 'ggghdbss.', '.gg.dsms.', '....ddd..'],
    nape: ['..HHHH...', '.HHhhhhH.', 'hhhhhhhh.', 'ghhhhhSS.', 'ghhhhses.', 'gghhdsesn', 'gghhdbss.', 'ggh.dsms.', '.gg.ddd..'],
    bald: ['..SSSS...', '.SSSSssS.', 'dsssssss.', 'gdsssSSS.', 'ghhsssEs.', 'gghdssesn', '.gddsbss.', '..ddssms.', '...dddd..'],
    fem: ['..HHHH...', '.HHhhhH..', 'HhhhhhhH.', 'hhhhhhSS.', 'ghhhhses.', 'ghhhdsesn', 'gghhdbss.', '.ghhdsms.', '..g.ddd..'],
    kid: ['..HHHH..', '.HhhHhH.', 'ghhhhhhh', 'ghhhgSS.', 'gghdses.', '.ghdsesn', '..ddbsm.', '...ddd..'],
  },
  down: {
    short: ['..HHHH..', '.HHhhhH.', 'ghhhhhhg', 'ghSSSShg', 'gsessesg', 'dsessesd', '.bsddsb.', '.dsmmsd.', '..dddd..'],
    mop: ['.HHHHHH.', 'HHhhHhhH', 'hhhhhhhh', 'hhghghhh', 'gsessesg', 'gsessesg', 'gbsddsbg', '.dsmmsd.', '..dddd..'],
    nape: ['..HHHH..', '.HHhhhH.', 'hhhhhhhh', 'hhSSSShh', 'hsessesh', 'hsessesh', 'gbsddsbg', 'gdsmmsdg', '..dddd..'],
    bald: ['..SSSS..', '.SSSSss.', 'sSSsssss', 'dssssssd', 'gsEssEsg', 'gsessesg', '.bsddsb.', '.dsmmsd.', '..dddd..'],
    fem: ['..HHHH..', '.HHhhhH.', 'HhhhhhhH', 'hhhSShhh', 'hsessesh', 'hsessesh', 'gbssssbg', 'gdsmmsdg', '..dddd..'],
    kid: ['..HHHH..', '.HHhhhH.', 'ghhhhhhg', 'ghhSShhg', 'dsessesd', 'dsessesd', '.bsmmsb.', '..dddd..'],
  },
  up: {
    short: ['..HHHH..', '.HHhhhH.', 'HhhhhhhH', 'hhhhhhhh', 'hhhghhhh', 'ghhhghhg', 'dghhhhgd', '.dggggd.', '..dddd..'],
    bald: ['..SSSS..', '.SSSSss.', 'sSSsssss', 'sssssssd', 'hssssssh', 'hhhhhhhh', 'dghhhhgd', '.dggggd.', '..dddd..'],
    long: ['..HHHH..', '.HHhhhH.', 'HhhhhhhH', 'hhhhhhhh', 'hhhghhhh', 'ghhhghhg', 'ghghhghg', 'gghhghgg', '.gghhgg.'],
    kid: ['..HHHH..', '.HHhhhH.', 'HhhhhhhH', 'hhhghhhh', 'ghhhhhhg', 'dghhhhgd', '.dggggd.', '..dddd..'],
  },
};
// La barba: se pinta arriba de la cara (corta o larga).
const BEARD = { side: [['.........', '..ghhhhh.', '...ghhhm.', '....ggg..'], ['...hhhhh.', '..ghhhhm.', '..gghhhh.', '...ghhh..', '....gg...']],
  down: [['........', '.ghhhhg.', '.ghmmhg.', '..gggg..'], ['.hhhhhh.', '.hhmmhh.', '.ghhhhg.', '..ghhg..', '...gg...']] };
// Las barbas de los enanos: hasta el cinturón. En punta, partida en dos con anillos, o trenzada. (1, 2 y 3)
const LONGBEARD = {
  side: [['..hhhhh..', '.hhHhhhhn', '.ghhHhhhh', '..ghhhhhh', '...ghhhhh', '....ghhh.', '.....gh..'], ['..hhhhh..', '.hhHhhhhn', '.ghhHhhhh', '..ghhhghh', '...hhg.hh', '...hh..hh', '...rr..rr', '....g...g'], ['..hhhhh..', '.hhHhhhhn', '.ghhHhhhh', '..ghhhhh.', '....hHh..', '....ghh..', '....hHh..', '....rrr..', '.....g...']],
  down: [['hhhhhhhh', 'hhhmmhhh', 'hHhhhhHh', 'ghhHhhhg', '.ghhhhg.', '..ghhg..', '...gg...'], ['hhhhhhhh', 'hhhmmhhh', 'hHhhhhHh', 'ghhgghhg', '.hh..hh.', '.hh..hh.', '.rr..rr.', '.g....g.'], ['hhhhhhhh', 'hhhmmhhh', 'hHhhhhHh', 'ghhhhhhg', '..hHhh..', '..ghhg..', '..hHhh..', '..rrrr..', '...gg...']],
};
function map(rows, x, y, C, flip = false, turn = false) {
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    let c = C[rows[j][i]]; if (!c) continue;
    if (turn) R(x + j, y - i, 1, 1, c); else R(x + (flip ? rows[j].length - 1 - i : i), y + j, 1, 1, c);   // turn: acostado boca arriba, la coronilla a la izquierda
  }
}
// La cabeza de un alien: grande, sin pelo, con los ojos negros almendrados y dos antenas con la punta de luz (o.look.lamp dice cómo está).
const STAR = {
  side: ['..SSSSss..', '.SSSSSsss.', 'dSSSssssss', 'dsssssseee', 'ddsssseles', '.ddsssseed', '..ddssssd.', '...ddssm..', '....ddd...'],
  down: ['..SSSSss..', '.SSSSSsss.', 'SSSSssssss', 'sSSsssssss', 'eesssssseE', 'dleesseled', '.deesseed.', '..dssssd..', '...smms...', '....dd....'],
  up: ['..SSSSss..', '.SSSSSsss.', 'SSSSssssss', 'sSSsssssss', 'ssssssssss', 'dssssssssd', '.dssssssd.', '..dssssd..', '...dddd...'],
  kid: { side: ['..SSss..', '.SSSsss.', 'dSSsssee', 'dssssels', 'ddssseed', '.ddssm..', '..ddd...'], down: ['..SSss..', '.SSSsss.', 'SSSsssss', 'eesssseE', 'dleesled', '.dsmmsd.', '..dddd..'], up: ['..SSss..', '.SSSsss.', 'SSSsssss', 'ssssssss', 'dssssssd', '.dssssd.', '..dddd..'] },
};
function alienFace(P, o, view, x, y, q) {
  if (o.look.z) { alienDead(P, o, view, x, y, q); return; }
  const kid = o.young, rows = (kid ? STAR.kid : STAR)[view], W = rows[0].length, X = x + (kid ? 0 : -1), Y = y + (kid ? 0 : -1), up = q.up > 0 && !q.bl ? 1 : 0;
  const C = { ...P.face, e: q.bl ? P.face.d : '#17131f', E: q.bl ? P.face.d : '#17131f', l: q.bl ? P.face.s : '#8fa0c8', m: P.skin[1] }, T = ramp(o.look.lamp ?? '#7ff0e0'), sk = P.skin;
  map(rows, X, Y, C, q.flip, q.turn);
  const a = view === 'side' ? [[4, -1], [7, 1]] : kid ? [[2, -1], [5, 1]] : [[2, -1], [7, 1]], h = kid ? 2 : 3;
  for (const [i0, s] of a) {
    const i = q.flip ? W - 1 - i0 : i0, d = view === 'side' ? 1 : s;
    if (q.turn) { R(X - h, Y - i, h, 1, sk[2]); R(X - h - 1, Y - i - 1, 2, 2, T[3]); R(X - h - 1, Y - i - 1, 1, 1, T[5]); continue; }
    R(X + i, Y - h + 1 + up, 1, h - 1, sk[2]); R(X + i + d, Y - h + up, 1, 1, sk[3]); R(X + i + d + (d > 0 ? 0 : -1), Y - h - 2 + up, 2, 2, T[3]); R(X + i + d + (d > 0 ? 0 : -1), Y - h - 2 + up, 1, 1, T[5]);
  }
  if (o.crown === 2 && !q.turn) { const m = X + (view === 'side' ? (q.flip ? W - 5 : 4) : (W >> 1) - 1); R(m - 1, Y - 3 + up, 4, 2, T[4]); R(m, Y - 4 + up, 2, 4, T[4]); R(m, Y - 3 + up, 2, 2, T[5]); }   // a quien los guía le flota una luz más, entre las antenas
}
// El rayo con que dan forma, riegan y cosechan: las dos manos adelante y la luz que sale de ellas.
function beamOut(P, B, shX, shY, work, lamp) {
  const T = ramp(lamp ?? '#7ff0e0'), y = shY + 4 + Math.round(Math.sin(work * 2 * PI)), x = shX + 6; armTo(P, B, shX, shY + 1, x, y + 1, -1); armTo(P, B, shX, shY + 1, x, y - 1);
  R(x + 1, y - 1, 2, 3, T[4]); R(x + 1, y, 2, 1, T[5]); for (let i = 3; x + i < 32; i++) { const k = (i * 3 + Math.floor(work * 24)) % 6; if (k < 4) R(x + i, y + Math.round(Math.sin(i * 0.9 + work * 12) * 0.7 + i * 0.35), 1, 1, T[k < 2 ? 5 : 3]); }
}
const slab = (x, y) => { R(x - 4, y - 3, 8, 6, IRON[2]); R(x - 4, y - 3, 8, 1, IRON[5]); R(x - 4, y - 2, 7, 3, IRON[3]); R(x + 3, y - 2, 1, 5, IRON[1]); R(x - 4, y + 2, 8, 1, IRON[1]); };   // una piedra cortada
// Uno de los suyos, envuelto, en brazos (ai/jobs/farewell-jobs.js): la cabeza a la derecha, las piernas que cuelgan. n: el largo; en Q, el color del reino si era quien mandaba, y si era chico.
const SHEET = ['#7d7466', '#a1968a', '#c0b39e', '#dccfae', '#ece2c6', '#f8f2de'];
const SKINS = ['#4a3426', '#6a4a32', '#8a6242', '#a67c56', '#b8946a', '#d0b088'];   // el neandertal va en un cuero, no en una tela
const fallen = (x, y, n, Q) => {
  const CLOTH = Q?.[2] ? SKINS : SHEET;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), h = u < 0.08 ? 3 : u < 0.4 ? 4 : u < 0.74 ? 6 : u < 0.8 ? 4 : u < 0.96 ? 5 : 3, sag = u < 0.24 ? Math.round((0.24 - u) * 11) : u > 0.82 ? 1 : 0, top = Math.round(y - h / 2) + sag, tie = i === Math.round(n * 0.14) || i === Math.round(n * 0.42) || i === Math.round(n * 0.7);
    for (let j = 0; j < h; j++) R(x + i, top + j, 1, 1, tie ? (Q?.[0] ?? '#a68a5c') : CLOTH[j === 0 ? 5 : j === h - 1 ? 1 : j === h - 2 ? 2 : (i * 3 + j) % 7 === 0 ? 3 : 4]);
  }
};
const orb = (x, y, w = 0) => { R(x - 2, y - 3, 4, 6, '#5fb4e8'); R(x - 3, y - 2, 6, 4, '#5fb4e8'); R(x - 2, y - 2, 2, 1, '#e8f8ff'); R(x - 1, y + 2, 3, 1, '#3a86c0'); };   // el agua que llevan flotando
const molten = (x, y) => { R(x - 3, y - 4, 6, 8, '#a86a4c'); R(x - 4, y - 3, 8, 6, '#a86a4c'); R(x - 3, y - 3, 5, 5, '#e09a5c'); R(x - 2, y - 3, 3, 3, '#ffd68a'); R(x - 2, y - 3, 1, 1, '#fff6d8'); R(x + 1, y + 2, 2, 1, '#7a4a44'); };   // tierra derretida, flotando entre las manos
const dew = (x, y) => { R(x - 4, y, 9, 2, '#6fa04a'); R(x - 5, y - 1, 2, 2, '#8cc05c'); R(x + 4, y - 1, 2, 2, '#5a8a3c'); R(x - 3, y + 2, 7, 1, '#466e34'); R(x - 3, y - 1, 7, 1, '#7cc4ec'); R(x - 2, y - 1, 2, 1, '#e8f8ff'); };   // el agua de los elfos: en una hoja grande doblada
// Una cabeza entera en (x, y): cara, barba y lo que lleva puesto (casco, corona).
function face(P, st, o, view, x, y, q = {}) {
  if (o.look?.race === 'alien') { alienFace(P, o, view, x, y, q); return; }
  const Z = o.look?.z ? 1 : 0, J = Z && !q.turn ? q.jaw ?? 1 : 0; if (Z && !q.turn) q = { ...q, bl: false, up: 0, lookX: 0 };
  const F = o.sex === 'F', kid = o.young, set = FACE[view], rows = (kid ? set.kid : view === 'up' ? (st.hair === 'bald' ? set.bald : F || st.hair === 'nape' ? set.long : set.short) : F ? set.fem : set[st.hair]).slice();
  const C = { ...P.face, E: P.face.d }, W = rows[0].length, eyes = kid ? 4 : 4;
  if (q.bl) { rows[eyes] = rows[eyes].replace(/e/g, 's'); rows[eyes + 1] = rows[eyes + 1].replace(/e/g, 'D'); }   // párpados bajos
  if (q.up && !q.bl) { const a = rows[eyes - 1], up = i => 'Ssd'.includes(a[i]); if (q.up > 0) { rows[eyes - 1] = [...a].map((c, i) => rows[eyes][i] === 'e' && up(i) ? 'e' : c).join(''); rows[eyes + 1] = rows[eyes + 1].replace(/e/g, 's'); } }   // mira hacia arriba
  map(rows, x, y, C, q.flip, q.turn);
  if (o.look?.wan && !Z && view !== 'up' && !q.turn) {                      // con media vida: los ojos hundidos, con sombra abajo, y la mejilla chupada
    const S = hexMix(P.skinC, '#3c3550', 0.55), s = hexMix(P.skinC, '#3c3550', 0.28);
    for (let i = 0; i < W; i++) { const r = rows[eyes + 1][i]; if (rows[eyes][i] !== 'e' && r !== 'e') continue; const X = x + (q.flip ? W - 1 - i : i); R(X, y + eyes + 2, 1, 1, S); if (!kid && 'Ssd'.includes(rows[eyes + 3]?.[i])) R(X, y + eyes + 3, 1, 1, s); if ('Ssd'.includes(rows[eyes - 1][i])) R(X, y + eyes - 1, 1, 1, s); }
  }
  if (o.bruise && view !== 'up' && !q.turn) {                              // un moretón: el ojo morado y la mejilla hinchada
    const X = view === 'side' ? (q.flip ? W - 1 - rows[4].indexOf('e') : (rows[4] + '').search(/[eE]/)) : 5, M = hexMix(P.skinC, '#54306e', 0.62), L = hexMix(P.skinC, '#a03c5a', 0.5), dir = q.flip ? 1 : -1;
    const ex = X < 0 ? 5 : X; R(x + ex + (view === 'side' ? dir : 1), y + 4, 1, 2, M); R(x + ex, y + 6, 1, 1, M); R(x + ex + (view === 'side' ? dir : 1), y + 6, 1, 1, L);
  }
  if (q.lookX && view === 'down' && !q.bl) for (const i of [2, 5]) { R(x + i, y + eyes, 1, 2, C.s); R(x + i + q.lookX, y + eyes, 1, 2, C.e); }
  if (st.beard && view !== 'up') map(BEARD[view][st.beard - 1], x, y + 5, C, q.flip, q.turn);
  if (st.long && view !== 'up') map(Z ? mangy(LONGBEARD[view][st.long - 1], st.id) : LONGBEARD[view][st.long - 1], x, y + 6 + J, { ...C, r: GOLD[4], q: '#4a3622', Q: '#7d6a3a' }, q.flip, q.turn);
  if (Z && view !== 'up' && !q.turn) deadFace(P, st, o, view, x, y, q, J, rows);
  if (st.cap && !o.helm && !o.crown && !q.turn) (st.cap === 1 ? hood : skullcap)(P, x, y, W, view, q.flip);
  if (st.elf) elfFace(P, st, o, view, x, y, q);
  if ((st.nea || o.look?.nea >= 0.2) && !q.turn) neaFace(P, o, view, x, y, q);
  if (st.orc) orcFace(P, st, o, view, x, y, C, q);
  if (!q.turn && o.helm) helm(x, y, W, view, q.flip); else if (!q.turn && o.crown) (o.crown === 2 ? circlet : crown)(x, y, view, q.flip);
}
// Los neandertales: la frente baja, la ceja que asoma como un alero sobre los ojos y la nariz grande.
function neaFace(P, o, view, x, y, q) {
  if (view === 'up') return; const K = P.skin, kid = o.young, X = (a, w = 1) => x + (q.flip ? (kid ? 8 : 9) - a - w : a);
  if ((o.look.nea ?? 1) < 0.8) {                                            // mitad y mitad: la ceja cortada y la nariz apenas más grande que la de la gente
    const more = o.look.nea > 0.4; if (kid) { if (more) R(view === 'side' ? X(6) : x + 3, y + 5, view === 'side' ? 1 : 2, 1, K[4]); return; }
    if (view === 'side') { if (more) R(X(6, 2), y + 3, 2, 1, P.hair[2]); R(X(8), y + 5, 1, 1, K[4]); if (more) R(X(8), y + 6, 1, 1, K[3]); }
    else { if (more) { R(x + 1, y + 3, 2, 1, P.hair[2]); R(x + 5, y + 3, 2, 1, P.hair[2]); } R(x + 3, y + 5, 2, 1, K[4]); if (more) R(x + 3, y + 6, 2, 1, K[2]); }
    return;
  }
  if (view === 'side') { if (kid) { R(X(6, 2), y + 5, 2, 1, K[4]); return; } R(X(5, 4), y + 3, 4, 1, K[4]); R(X(6, 2), y + 3, 2, 1, P.hair[1]); R(X(8), y + 4, 1, 1, K[2]); R(X(8, 2), y + 5, 2, 1, K[5]); R(X(8, 2), y + 6, 2, 1, K[3]); }
  else { if (kid) { R(x + 3, y + 5, 2, 1, K[4]); return; } R(x + 1, y + 2, 6, 1, K[4]); R(x + 1, y + 3, 6, 1, P.hair[1]); R(x + 3, y + 3, 2, 1, K[3]); R(x + 3, y + 4, 2, 2, K[4]); R(x + 2, y + 6, 4, 1, K[2]); R(x + 3, y + 6, 2, 1, K[5]); }
}
// Los elfos: las orejas largas y en punta, que salen del pelo, y una vincha.
function elfFace(P, st, o, view, x, y, q) {
  if (q.turn) return; const X = (a, w = 1) => x + (q.flip ? 9 - a - w : a), K = P.skin, y0 = y + (o.young ? 3 : 4);
  if (o.look.z && view === 'side') { for (const [a, b, h, k] of [[3, 0, 2, 4], [2, 1, 2, 4], [1, 2, 2, 3], [0, 3, 1, 4], [-1, 4, 1, 4]]) R(X(a), y0 + b, 1, h, K[k]); R(X(2), y0 + 2, 1, 1, K[1]); }   // la oreja, caída
  else if (view === 'side') { for (const [a, b, h, k] of [[3, 0, 2, 4], [2, 0, 2, 4], [1, 0, 2, 4], [0, -1, 2, 5], [-1, -1, 1, 5], [-2, -2, 1, 5]]) R(X(a), y0 + b, 1, h, K[k]); for (const [a, b] of [[3, 2], [2, 2], [1, 2], [0, 1], [-1, 0]]) R(X(a), y0 + b, 1, 1, K[1]); R(X(2), y0 + 1, 1, 1, K[2]); }
  else for (const s of [-1, 1]) { const a = s < 0 ? x - 1 : x + 8; R(a, y0, 1, 2, K[3]); R(a + s, y0, 1, 1, K[4]); R(a + s * 2, y0 - 1, 1, 1, K[5]); }
  if (o.look.z) {                                                          // la vincha marchita, con una hoja colgando, y hongos que le crecen en la piel
    if (st.wreath) { const n = view === 'side' ? 7 : 8, D = st.wreath === 3 ? ramp('#6a675c') : WITHER; for (let i = 0; i < n; i++) if ((i * 5 + st.id) % 4) R(X(i), y + 2, 1, 1, D[2 + i % 2]); if (st.wreath < 3) { R(X(2), y + 1, 1, 1, D[4]); R(X(1), y + 3, 1, 2, D[3]); R(X(0), y + 5, 1, 1, D[2]); R(X(5), y + 1, 1, 1, D[2]); } }
    if (!o.young) { shroom(X(view === 'side' ? 1 : 0, 3), y - 1, 0); if (view === 'side') shroom(X(3, 2), y + 7, 1); else if (view === 'down') shroom(x + 6, y + 7, 1); else shroom(x + 4, y + 4, 0); }
    return;
  }
  if (o.helm || o.crown || !st.wreath) return; const w = view === 'side' ? 7 : 8, T = st.wreath === 1 ? LEAFY : st.wreath === 2 ? BLOOM : IRON; for (let i = 0; i < w; i++) R(X(i), y + 2, 1, 1, st.wreath === 3 ? T[4] : i % 2 ? T[3] : T[4]);
  if (st.wreath < 3) for (let i = 1; i < w; i += st.wreath === 2 ? 2 : 3) R(X(i), y + 1, 1, 1, st.wreath === 2 ? T[5] : LEAFY[5]); else if (view !== 'up') R(X(view === 'side' ? 5 : 4), y + 2, 1, 1, '#8fe0c0');
}
const LEAFY = ramp('#6fa04a'), BLOOM = ramp('#e8a8c8');
// La flauta: un palito cruzado en la boca, con las dos manos y los dedos que suben y bajan.
function flute(P, B, shX, shY, hx, hy, work) {
  const y = hy + 7, x = hx + 8, u = work * 6 % 2 < 1 ? 1 : 0; armTo(P, B, shX, shY + 1, x + 3, y + 2, -1); R(x, y, 9, 1, WOODC_L[4]); R(x, y + 1, 9, 1, WOODC_L[2]); R(x + 8, y, 1, 2, WOODC_L[5]); armTo(P, B, shX, shY + 1, x + 1, y + 2); R(x + 2 + u * 2, y - 1, 1, 1, P.skin[4]);
}
const WOODC_L = ramp('#c89a5c');
// Los orcos: los colmillos de abajo, que asoman siempre; la cresta o el moño alto, y la pintura del campamento en la cara. Sobre los hombros, una piel.
const TUSK = { side: ['.......', '......t', '......t'], down: ['........', '.t....t.', '.t....t.'], kid: ['.....', '.....t'] };
function orcFace(P, st, o, view, x, y, C, q) {
  const kid = o.young, X = (a, w = 1) => x + (q.flip ? 9 - a - w : a);
  if (o.look.z && !q.turn) { orcDead(P, st, o, view, x, y, X, q.jaw ?? 1); return; }
  if (view !== 'up') map(kid && view === 'side' ? TUSK.kid : TUSK[view], x + (view === 'side' ? 1 : 0), y + (kid ? 4 : 5), { t: '#f4ecd2' }, q.flip, q.turn);
  if (q.turn) return;
  if (st.paint && view === 'side') { const c = P.shirt[st.paint === 1 ? 3 : 4]; if (st.paint === 1) R(X(4, 3), y + 6, 3, 1, c); else { R(X(5), y + 2, 1, 2, c); R(X(4), y + 6, 1, 2, c); } }
  else if (st.paint && view === 'down') { const c = P.shirt[st.paint === 1 ? 3 : 4]; if (st.paint === 1) { R(x + 1, y + 6, 2, 1, c); R(x + 5, y + 6, 2, 1, c); } else R(x + 3, y + 1, 2, 3, c); }
  if (view === 'side') R(X(3), y + 4, 1, 2, P.skin[4]), R(X(2), y + 3, 1, 2, P.skin[3]);                 // la oreja, en punta
  else for (const a of [-1, 8]) { R(x + a, y + 4, 1, 2, P.skin[3]); R(x + a, y + 3, 1, 1, P.skin[4]); }
  if (o.helm || o.crown || !st.crest) return; const H = P.hair;
  if (st.crest === 1) { if (view === 'side') { R(X(1, 6), y - 1, 6, 2, H[3]); R(X(2, 5), y - 2, 5, 1, H[4]); R(X(0, 2), y + 1, 2, 3, H[2]); R(X(3, 2), y - 2, 2, 1, H[5]); } else { R(x + 3, y - 2, 2, view === 'up' ? 9 : 4, H[3]); R(x + 3, y - 2, 1, view === 'up' ? 8 : 3, H[5]); } }
  else if (st.crest === 2) { const a = view === 'side' ? X(1, 3) : x + 3; R(a, y - 2, 3, 2, H[3]); R(a, y - 2, 2, 1, H[5]); R(a, y, 3, 1, '#c9ae7a'); if (view !== 'down') { const b = view === 'side' ? X(-1, 2) : x + 3; R(b, y - 1, 2, 5, H[2]); R(b, y - 1, 1, 4, H[4]); } }
}
const FUR = ramp('#7d5f45');
// ---- las caras de los zombies ----
const WITHER = ramp('#8a6b3a'), ROTTEN = '#2b1a16', TOOTH = '#e6dfc2', GORE = '#8c1f22', GORE2 = '#5e1418', PUS = '#dfe59a';
const shroom = (x, y, small) => { if (small) { R(x, y - 1, 2, 1, '#b9573a'); R(x, y, 1, 1, '#e6dabc'); return; } R(x, y - 2, 3, 1, '#c8643f'); R(x - 1, y - 1, 5, 1, '#a84a32'); R(x, y - 2, 1, 1, '#f2dcc0'); R(x + 1, y, 1, 2, '#e6dabc'); };   // un hongo de sombrero rojizo
const mangy = (rows, id) => rows.map((r, j) => [...r].map((c, i) => (c === '.' ? c : (i * 7 + j * 5 + id) % 4 === 0 ? '.' : (i * 3 + j * 11 + id) % 6 === 0 ? 'q' : (i * 5 + j * 3 + id) % 13 === 0 ? 'Q' : c)).join(''));   // la barba rala, con tierra y pasto seco pegados
// La boca abierta (J: cuánto), con los dientes, el ojo hundido y opaco, la herida del cachete y los mechones que se le cayeron.
function maw(P, x, y, w, J, side, flip, wet, o) {
  const X = (a, n = 1) => (flip ? x + w - a - n : x + a), K = P.skin;
  if (J) { R(X(0, w), y, w, J, ROTTEN); for (let i = side ? 0 : 0; i < w; i += 2) R(X(i), y, 1, 1, TOOTH); if (J > 2) R(X(1), y + J - 1, 1, 1, TOOTH); R(X(side ? -1 : 0, side ? w : w), y + J, w, 1, K[2]); if (side) { R(X(-1), y, 1, J, K[1]); R(X(-1, w - 1), y + J + 1, w - 1, 1, K[1]); } }
  if (wet) { R(X(w - 2, 2), y + J, 2, 1, GORE); R(X(w - 1), y + J + 1, 1, 1, GORE); R(X(0), y + J + 1, 1, 2, GORE2); if (!side) R(X(1), y + J + 2, 1, 1, GORE); }
}
function deadFace(P, st, o, view, x, y, q, J, rows) {
  const K = P.skin, kid = o.young, ey = 4, W = rows[0].length, X = (a, n = 1) => (q.flip ? x + W - a - n : x + a), eyes = [...rows[ey]].map((c, i) => (c === 'e' || c === 'E' ? i : -1)).filter(i => i >= 0);
  eyes.forEach((i, k) => {
    R(X(i), y + ey, 1, 1, '#241d1c'); R(X(i), y + ey + 1, 1, 1, view === 'down' && k && !st.orc ? '#241d1c' : PUS);   // de frente, un ojo le falta
    const b = view === 'side' ? -1 : k ? 1 : -1; R(X(i + b), y + ey, 1, 2, K[1]); if (view === 'side') R(X(i), y + ey + 2, 1, 1, K[1]);
  });
  if (view === 'side') {
    if (!st.long && !st.beard) { R(X(4, 1), y + 6, 1, 2, GORE2); R(X(3), y + 6, 1, 1, GORE); }
    if (st.hair !== 'bald' && !st.elf) { R(X(2, 2), y + 1, 2, 1, K[3]); R(X(1), y + 2, 2, 1, K[2]); }
    maw(P, x + (q.flip ? W - 8 : 5), y + 7 - (kid ? 1 : 0), 3, J, true, q.flip, o.ate, o);
    if (q.chunk) { const m = q.flip ? x + W - 11 : x + 7, c = q.chunk; R(m, y + 6 + J, c + 1, 2, '#a32c2c'); R(m, y + 6 + J, c, 1, '#d25a4c'); if (c > 1) { R(m + c, y + 8 + J, 1, 1, '#a32c2c'); R(m + c + 1, y + 7 + J, 1, 1, '#eadfc6'); } if (c > 2) { R(m + 1, y + 8 + J, 1, 2, GORE); } }
  } else {
    if (!st.long && !st.beard) { R(x + 1, y + 6, 1, 1, GORE); R(x + 1, y + 7, 1, 1, GORE2); }
    if (st.hair !== 'bald' && !st.elf) { R(x + 5, y + 1, 2, 1, K[3]); R(x + 5, y + 2, 1, 1, K[2]); }
    maw(P, x + 2, y + 7 - (kid ? 1 : 0), 4, Math.min(2, J), false, false, o.ate, o);
  }
}
// El orco: un colmillo entero y el otro partido, la pintura corrida y la cresta pelada a manchones.
function orcDead(P, st, o, view, x, y, X, J) {
  const kid = o.young, dy = y + (kid ? 6 : 7) + J, c = P.shirt[4], c2 = P.shirt[2], K = P.skin, H = P.hair;
  if (view === 'side') {
    R(X(8), dy - 3, 1, 3, '#f4ecd2'); R(X(6), dy - 1, 1, 1, '#c9b98e'); R(X(5), dy - 1, 1, 1, '#8f7f5a');   // atrás asoma el sano; el de este lado, un muñón
    R(X(3), y + 4, 1, 1, K[4]); R(X(2), y + 4, 1, 1, K[1]);                // la oreja, mordida
    if (st.paint) { R(X(4, 3), y + 3, 3, 1, c); R(X(5), y + 6, 2, 1, c); R(X(4), y + 7, 1, 2, c2); R(X(3), y + 8, 1, 1, c2); }
  } else if (view === 'down') {
    R(x + 6, dy - 3, 1, 3, '#f4ecd2'); R(x + 1, dy - 1, 1, 1, '#c9b98e'); for (const a of [-1, 8]) R(x + a, y + 4, 1, 2, K[3]);
    if (st.paint) { R(x + 1, y + 3, 6, 1, c); R(x + 1, y + 6, 1, 2, c); R(x + 5, y + 6, 2, 1, c2); R(x + 6, y + 7, 1, 1, c); }
  } else for (const a of [-1, 8]) R(x + a, y + 4, 1, 2, K[3]);
  if (o.helm || o.crown || !st.crest) return;
  if (view === 'side') { R(X(1, 2), y - 1, 2, 2, H[3]); R(X(0), y + 1, 1, 3, H[2]); R(X(5, 2), y - 1, 2, 1, H[4]); R(X(2), y - 2, 1, 1, H[4]); } else { R(x + 3, y - 1, 1, 3, H[3]); R(x + 4, y - 2, 1, 2, H[4]); R(x + 5, y, 1, 2, H[2]); }
}
// El alien: gris, los ojos opacos, las antenas colgando para adelante y la luz de las puntas que se prende y se apaga. Al morder se le paran, encendidas.
function alienDead(P, o, view, x, y, q) {
  const kid = o.young, rows = (kid ? STAR.kid : STAR)[view], W = rows[0].length, X0 = x + (kid ? 0 : -1), Y = y + (kid ? 0 : -1), sk = P.skin, f = q.glow ? 3 : q.flick ?? 2, J = q.turn ? 0 : q.jaw ?? 1;
  const L = o.look.lamp ?? '#c4ea62', T = ramp(f === 0 ? '#3d423c' : f === 1 ? hexMix(L, '#3d423c', 0.6) : L), X = (a, n = 1) => (q.flip ? X0 + W - a - n : X0 + a);
  map(rows, X0, Y, { ...P.face, e: q.turn ? P.face.d : '#33383a', E: q.turn ? P.face.d : '#33383a', l: q.turn ? P.face.s : '#c6cf9e', m: P.skin[1] }, q.flip, q.turn);
  if (q.turn) { R(X0 - 2, Y - 2, 2, 1, sk[2]); R(X0 - 3, Y - 1, 2, 2, T[2]); return; }
  if (view === 'side') { R(X(4, 1), Y + 1, 2, 1, sk[1]); R(X(3), Y + 2, 1, 2, sk[1]); R(X(2, 2), Y + 5, 2, 1, sk[1]); if (!kid) R(X(4), Y + 6, 1, 1, GORE2); } else { R(X(2, 2), Y + 1, 2, 1, sk[1]); R(X(6), Y + 2, 1, 2, sk[1]); }   // las venas oscuras
  const ant = q.glow ? [[0, 0], [0, -1], [0, -2], [1, -3]] : [[0, 0], [1, -1], [2, -1], [3, 0], [3, 1]];
  const tip = (x1, y1) => { R(x1, y1, 2, 2, T[3]); R(x1, y1, 1, 1, T[5]); if (q.glow) { R(x1 - 1, y1, 1, 1, T[2]); R(x1 + 2, y1 + 1, 1, 1, T[2]); R(x1, y1 - 1, 2, 1, T[4]); } };
  for (const [i0, s] of view === 'side' ? [[3, 1], [6, 1]] : kid ? [[2, -1], [5, 1]] : [[2, -1], [7, 1]]) {
    const d = view === 'side' ? (q.flip ? -1 : 1) : s, x0 = view === 'side' ? X(i0) : X0 + i0; for (const [a, b] of ant) R(x0 + a * d, Y + b, 1, 1, sk[2]); const [a, b] = ant[ant.length - 1]; tip(x0 + a * d + (d < 0 ? -1 : 0), Y + b + (q.glow ? -2 : 1));
  }
  if (view === 'side') { maw(P, q.flip ? X0 + W - 9 : X0 + 5, Y + 7 - (kid ? 1 : 0), 4, J, true, q.flip, o.ate, o); if (q.chunk) { const m = q.flip ? X0 + W - 11 : X0 + 8; R(m, Y + 6 + J, q.chunk + 1, 2, '#a32c2c'); R(m, Y + 6 + J, q.chunk, 1, '#d25a4c'); } }
  else if (view === 'down') maw(P, X0 + 3, Y + 8 - (kid ? 1 : 0), 4, Math.min(2, J), false, false, o.ate, o);
}
function fur(x, y, w, id) { x = Math.round(x); for (let i = 0; i < w; i++) { const h = 2 + ((i * 5 + id) % 3 > 0 ? 1 : 0) + (i === 0 || i === w - 1 ? 1 : 0); R(x + i, y + (i === 0 || i === w - 1 ? 1 : 0), 1, h, FUR[i % 3 ? 3 : 2]); R(x + i, y + (i === 0 || i === w - 1 ? 1 : 0), 1, 1, FUR[i % 4 ? 4 : 5]); } }
const IRON = ramp('#9aa2ae'), GOLD = ramp('#e2ae3c');
function helm(x, y, W, view, flip) {                                       // casco de hierro con nasal y remaches
  const X = (a, w = 1) => x + (flip ? W - a - w : a), S = view === 'side' ? 0 : 0;
  R(X(2 + S, 4), y - 2, 4, 1, IRON[4]); R(X(1, 6), y - 1, 6, 1, IRON[4]); R(X(3, 2), y - 1, 2, 1, IRON[5]);
  R(X(0, 8), y, 8, 2, IRON[3]); R(X(0, 2), y, 2, 2, IRON[2]); R(X(2, 2), y, 2, 1, IRON[5]);
  R(X(0, 8), y + 2, 8, 1, IRON[1]); for (const a of [1, 4, 6]) R(X(a), y + 2, 1, 1, IRON[4]);
  if (view === 'side') { R(X(7), y + 3, 1, 2, IRON[2]); R(X(0, 3), y + 3, 3, 2, IRON[2]); } else if (view === 'down') { R(x + 3, y + 3, 2, 2, IRON[2]); R(x + 3, y + 3, 1, 2, IRON[3]); }
}
// Lo que llevan los enanos: una capucha del color de su ropa, con la punta caída para atrás, o un casquete de hierro con el borde de cobre.
function hood(P, x, y, W, view, flip) {
  const T = P.shirt, X = (a, w = 1) => x + (flip ? W - a - w : a); R(X(2, 5), y - 2, 5, 1, T[4]); R(X(1, 7), y - 1, 7, 1, T[4]); R(X(0, 8), y, 8, 2, T[3]); R(X(0, 2), y, 2, 2, T[2]); R(X(0, 8), y + 2, 8, 1, T[1]);
  if (view === 'side') { R(X(-1, 2), y + 1, 2, 5, T[2]); R(X(-2, 2), y - 1, 2, 3, T[3]); R(X(-3, 2), y + 1, 2, 2, T[2]); } else if (view === 'up') { R(x, y + 2, 8, 5, T[2]); R(x + 3, y - 1, 3, 6, T[3]); R(x + 3, y + 5, 2, 2, T[4]); } else { R(x - 1, y + 1, 1, 5, T[2]); R(x + 8, y + 1, 1, 5, T[1]); }
}
function skullcap(P, x, y, W, view, flip) {
  const X = (a, w = 1) => x + (flip ? W - a - w : a); R(X(2, 5), y - 2, 5, 1, IRON[4]); R(X(1, 7), y - 1, 7, 1, IRON[3]); R(X(2, 2), y - 1, 2, 1, IRON[5]); R(X(0, 8), y, 8, 2, IRON[3]); R(X(0, 2), y, 2, 2, IRON[2]); R(X(0, 8), y + 2, 8, 1, '#a8683a'); for (const a of [1, 4, 6]) R(X(a), y + 2, 1, 1, '#e0a060');
}
function crown(x, y, view) {                                              // corona de oro con una piedra roja
  const w = view === 'side' ? 7 : 8, x0 = x + (view === 'side' ? 0 : 0);
  R(x0, y, w, 2, GOLD[3]); R(x0, y + 1, w, 1, GOLD[1]); R(x0, y, 2, 1, GOLD[2]); R(x0 + 2, y, 2, 1, GOLD[5]);
  for (const a of [0, 3, w - 1]) { R(x0 + a, y - 2, 1, 2, GOLD[4]); R(x0 + a, y - 2, 1, 1, GOLD[5]); }
  R(x0 + (w >> 1), y, 1, 1, '#c8323e');
}

function circlet(x, y, view) {                                            // quien gobierna un pueblo en nombre del rey: una vincha de plata
  const w = view === 'side' ? 7 : 8;
  R(x, y + 1, w, 1, IRON[4]); R(x, y + 2, w, 1, IRON[2]); R(x + 1, y + 1, 2, 1, IRON[5]);
  if (view !== 'up') R(x + (view === 'side' ? 5 : 3), y + 1, view === 'side' ? 1 : 2, 1, '#4a86d8');
}

const HOE = { hoe: '#8d9098', ihoe: '#8e95a0', bhoe: '#dccfae', whoe: '#8f6134' };
for (const k of Object.keys(HOE)) HOE['hoe-' + k] = HOE[k];
const STEEL = ramp('#aeb5c0'), FLINT = ramp('#8a8f9c'), SHAFT = ramp(WOODC);

// Medidas del cuerpo: adulto, chico, viejo. y: filas desde arriba (el suelo es la fila 31). headY: la coronilla.
// Las medidas de una raza nueva van acá, con su nombre: { young, adult }. Con eso ya camina, pelea, empuja y agarra (gestures.js).
export const BUILDS = {};
function build(young, old, F, race) {
  if (BUILDS[race]) return young ? BUILDS[race].young ?? BUILDS[race].adult : BUILDS[race].adult;
  if (race === 'dwarf') return young ? { head: 7, headY: 14, sh: 22, hip: 26, ank: 29, leg: 3.4, arm: 4, torsoW: 6, stoop: 0, kid: true } : { head: 8, headY: 10, sh: 20, hip: 26, ank: 29, leg: 3.6, arm: 6, torsoW: F ? 9 : 10, stoop: old ? 1 : 0 };   // la cabeza de siempre sobre un cuerpo corto y ancho
  if (race === 'elf') return young ? { head: 7, headY: 11, sh: 19, hip: 24, ank: 29, leg: 5, arm: 4.8, torsoW: 5, stoop: 0, kid: true } : { head: 8, headY: 4, sh: 14, hip: 21.5, ank: 29, leg: 8, arm: 7.4, torsoW: F ? 5 : 6, stoop: 0 };   // altos, finos y derechos: ni de viejos se doblan
  if (race === 'neander') return young ? { head: 7, headY: 13, sh: 21, hip: 26, ank: 29, leg: 3.8, arm: 4.4, torsoW: 6, stoop: 0, kid: true } : { head: 8, headY: 8, sh: 18, hip: 24.5, ank: 29, leg: 5.2, arm: 6.4, torsoW: F ? 8 : 9, stoop: old ? 2 : 1 };   // bajos y anchos, con las piernas y los brazos cortos
  if (race === 'orc') return young ? { head: 7, headY: 11, sh: 19, hip: 25, ank: 29, leg: 4.4, arm: 5, torsoW: 6, stoop: 0, kid: true } : { head: 8, headY: 4, sh: 14, hip: 22, ank: 29, leg: 7.4, arm: 8, torsoW: F ? 8 : 10, stoop: old ? 2 : 0 };   // más altos y anchos que la gente, con los brazos largos
  if (young) return { head: 7, headY: 12, sh: 20, hip: 25, ank: 29, leg: 4.4, arm: 4.5, torsoW: 5, stoop: 0, kid: true };
  return { head: 8, headY: 6, sh: 16, hip: 23, ank: 29, leg: 6.5, arm: 6.8, torsoW: F ? 6 : 7, stoop: old ? 2 : 0 };
}

// o: { look, sex, dir ('side'|'down'|'up'), act ('chop'|'pick'|'hammer'|null), run, young, old, tired (0..1), tense (0..1),
//      lookAt ({ dx, dy } hacia dónde mira, en casillas; null), slope (inclinación del suelo hacia adelante), t (s), pick, seed,
//      helm, crown, sword, shield (1 entero, 2 astillado; block: lo está levantando para parar un golpe), load ('pack' fardo | 'grass' brazado de pasto | 'sheaf' gavilla de trigo | 'game' la caza, con feather y bones) }
// Algo le llama la atención a sus espaldas. Un cuello gira unos 80 grados para cada lado, nunca la media vuelta: la cabeza
// llega hasta el hombro (se la ve de frente) y ahí se queda. Caminando es un vistazo corto y vuelve a
// mirar por dónde va; parado, dura más. Trabajando no deja de mirar lo que hace (por eso humanRig no lo pide con act).
function glance(s, t, back, moving) {
  if (!back) { s.backAt = null; return false; }
  s.backAt ??= t;
  return (t - s.backAt) % 3.6 < (moving ? 0.8 : 2.2);
}
export function humanRig(key, o) {
  if (o.look?.race === 'alien') o = { ...o, sex: 'M', old: false, helm: null, crown: o.crown === 2 ? 2 : 0 };   // hombre o mujer, el cuerpo de un alien es el mismo
  const s = motion(key, o.x, o.y, 0, o.t), ride = o.zombie || o.lie || o.held ? null : o.ride, sat = ride && ride.how !== 'stand' ? ride : null;
  if (ride) { s.v = s.step = 0; if (sat) o = { ...o, act: null, gesture: null, sneak: false, crawl: null }; }   // a bordo lo lleva el bote: no da pasos (rowing.js)
  s.pick = o.pick; s.fps = o.fps ?? 30;
  // El estandarte del enviado: lo lleva en la mano derecha; discutiendo o dando el regalo, en la otra. El paño y la vara los pone banner.js, donde quedó la mano (canvas.pole).
  const flag = o.flag && !sat && !o.lie && !o.crawl && !o.zombie && !o.gesture && !o.held && !o.hold && !o.tied && (!o.act || FLAG_ACTS.has(o.act)) && (!o.load || o.load === 'pack' || o.load === 'game') ? (o.act ? 2 : 1) : 0; s.pole = null; s.flag = flag;
  if (flag) o = { ...o, arms: null, spear: false }; o = { ...o, flag };   // viene en paz: el arma, guardada
  const st = styleOf(o), P = pal(o.look, o, o.lie === 'dead'), B = build(o.young, o.old, o.sex === 'F' || o.look?.race === 'alien', o.look?.race), long = o.sex === 'F' && st.hair !== 'bun', ouch = o.hurt && !o.lie && !o.crawl && !sat ? folkHurt(folkBody(B), o.hurt, o.hurt.own, s.v > 0.12) : null, side = !!ride || o.dir === 'side' || !!o.act || !!o.zombie || !!o.gesture || !!ouch && s.v <= 0.12; if (o.gesture && !o.zombie) o = { ...o, act: null, lookAt: null, sneak: false }; if (o.zombie) o = { ...o, act: null, lookAt: null, sneak: false, ate: o.zombie.ate };
  const who = [o.young ? 1 : 0, o.old ? 1 : 0, o.look.color, o.look.hair, o.look.skin, o.sex, st.id, o.look.z ? 1 : 0, o.look.wan ? 1 : 0, o.look.stain ? 1 : 0].join('|'), gear = [o.helm ? 1 : 0, +(o.crown ?? 0), o.sword ? 1 : 0, (o.load ?? '') + (o.shroud ?? '') + (o.hold?.key ?? '') + (o.tied ? 't' : ''), o.feather ? 1 : 0, o.bones ? 1 : 0, o.bruise ? 1 : 0, o.reel ? 1 : 0, o.bow ? 1 : 0, o.arms ?? '', o.flag, +(o.shield ?? 0), o.shield && o.block ? 1 : 0, bagKey(o), o.pluck ? o.pluck.item + (o.pluck.got ? 1 : 0) + (o.pluck.ate ? 1 : 0) : ''].join('|');
  if (o.crawl && side) {                                              // cuerpo a tierra: se arrastra sobre los codos hacia la foca (ai/jobs/ice-jobs.js)
    const f = Math.floor(stepOn(s, 9, 1.4) * 4) % 4, up = o.crawl === 'peek' ? 0 : 1, bl = blinkOf(s, o.t, 2.5, 6);
    return bake(s, ['crawl', f, up, bl ? 1 : 0, o.spear ? 1 : 0, who].join('|'), 48, 32, () => { origin(8, 0); proneView(P, B, st, o, f, up, bl); });
  }
  if (o.lie) {                                                        // acostado: dormido (respira) o muerto (quieto, pálido)
    if (o.lie === 'writhe') { const f = Math.floor((o.t + (o.seed ?? 0) * 5) * 7) % 6; return bake(s, ['writhe', f, who].join('|'), 32, 32, () => writheView(P, B, st, o, f)); }   // le dio un ataque (writhe.js)
    const dead = o.lie === 'dead', breathe = dead ? 0 : Math.sin((o.t + (o.seed ?? 0) * 7) * 1.1) > 0.3 ? 1 : 0;
    return bake(s, ['lie', dead ? 1 : 0, breathe, who].join('|'), 32, 32, () => lieView(P, B, st, o, breathe));
  }
  const moving = !o.held && s.v > 0.12, run = moving && o.run, held = o.held ? 1 + Math.floor(o.t * 5) % 2 : 0;
  // el paso: un ciclo cada tantos píxeles caminados (los chicos y los viejos, pasos más cortos)
  const cyc = (o.young ? 11 : o.old ? 12 : 16) * (run ? 1.5 : 1);
  const ph = stepOn(s, cyc, run ? 3.2 : 2.2);
  const breathe = Math.sin((o.t + (o.seed ?? 0) * 7) * (o.tense > 0.5 ? 2.6 : 1.6)) > 0.55 ? 1 : 0;   // el pecho sube al inhalar (más rápido si está tenso)
  const bl = blinkOf(s, o.t, o.tense > 0.5 ? 1.5 : 2.5, 6);
  // el golpe de la herramienta: sube despacio (0..0.55), baja de golpe (0.55..0.7) y se recupera
  const work = o.workAt ?? (o.act ? frac(o.t / (o.act === 'hammer' ? 0.55 : o.act === 'thrust' || o.act === 'smoke' || o.act === 'pole' ? 1.4 : o.act === 'speak' ? 2.2 : o.act === 'knife' ? 0.6 : 0.9) + (o.seed ?? 0)) : 0);
  const slope = clamp(o.slope ?? 0, -0.35, 0.35);
  const lk = o.lookAt, behind = glance(s, o.t, side && !o.act && !!lk && lk.dx < -0.4, moving), lookUp = lk ? clamp(-lk.dy, -1, 1) : 0;
  const ph2 = side ? physics(s, B, o, { moving, run, act: o.act, sneak: o.sneak && !o.act, long, tired: o.tired ?? 0, slope }) : null;
  const k2 = ph2 ? ph2.key : '';
  const G = o.zombie ? null : o.gesture, zp = o.zombie ? undeadPose(B, o) : G ? folkGesture(G.way, folkBody(B), G.u, G.pre, G.end, G.gap, G.tall, G) : ouch && !o.act && !o.load && !o.spear && !o.arms && !o.shield && !o.flag ? ouch : null, fl = ouch && zp !== ouch && G?.way !== 'caught' ? ouch : null, zkey = zp ? 'z' + [zp.step, zp.lean, zp.crouch, zp.lift, zp.hx, zp.hy, zp.jaw, zp.chunk, zp.glow, zp.flick, o.ate ? 1 : 0, ...zp.far.map(Math.round), ...zp.near.map(Math.round), ...(zp.kick ?? []).map(Math.round), zp.seat ?? 0, zp.arm ? zp.arm + Math.round(zp.aim * 8) + '/' + Math.round(Math.min(20, zp.tip)) : ''].join() : fl ? 'f' + [fl.step, fl.lean, fl.crouch, fl.hx, fl.hy].join() : '';
  const k = [side ? 's' : o.dir, Math.round(frac(ph) * 16), moving ? (run ? 2 : 1) : 0, breathe, bl ? 1 : 0, o.act ?? '', Math.round(work * 24), Math.round((o.tired ?? 0) * 3), behind ? 1 : 0, Math.round(lookUp * 2), zkey,
    lk && !side ? Math.sign(Math.round(lk.dx * 2)) : 0, Math.round(slope * 10), o.spear ? 1 : 0, o.sneak ? 1 : 0, held, rideKey(sat), who, gear].join('|') + k2;
  const big = !!zp || !!o.hold || !!o.spear || !!o.arms || o.act === 'thrust' || o.act === 'slash' || o.act === 'stab' || !!o.act?.startsWith('hoe');                       // con lanza: lienzo más grande (la lanza es más larga que la persona)
  const [ox, oy] = o.act === 'pole' ? [8, 40] : big || HARVEST.has(o.act) ? [8, 8] : [0, 0];       // la vara llega hasta la copa de una palmera
  if (o.dry) return null;                                                // solo toma impulso: el cuadro que se guarda viene después (humanFrame)
  hugs(side && G && zp && !fl ? G.of : null);                             // lo tiene agarrado: queda entre los dos brazos (embrace.js)
  const out = bake(s, k, 32 + ox * 2, 32 + oy, () => (ox && origin(ox, oy), side) ? sideView(P, B, st, o, { ph, moving, run, breathe, bl, work, act: o.act, tired: o.tired ?? 0, tense: o.tense ?? 0, behind, lookUp, slope, spear: o.spear, sneak: o.sneak && !o.act, phys: ph2, zp, fl, sat, s })
    : frontView(P, B, st, o, o.dir === 'up', { ph, moving, run, breathe, bl, held, tired: o.tired ?? 0, lookX: lk ? Math.sign(Math.round(lk.dx * 2)) : 0, lookUp, spear: o.spear, s }));
  out.grip = sat && sat.how !== 'sit' ? s.grip : null; if (!flag) out.pole = null; else if (s.pole) out.pole = s.pole; return out;
}
// El mismo cuerpo, quieto: para los íconos, la ficha y el mapa de lejos (a la mitad, humanFar). pose: stand | stepA | stepB | lie | dead.
const STILLS = new Map();
export function humanFrame(look, sex, o = {}, keep = true) {
  const key = [look.color, look.hair, look.skin, sex, look.race ? look.race + look.lamp : '', look.z ? 1 : 0, look.wan ? 1 : 0, look.stain ? 1 : 0, look.nea ?? '', o.dir ?? 'down', o.pose ?? 'stand', o.young ? 1 : 0, o.old ? 1 : 0, (o.seed ?? 0.37).toFixed(4), o.pick ? 1 : 0, o.helm ? 1 : 0, +(o.crown ?? 0), o.sword ? 1 : 0, +(o.shield ?? 0), (o.load ?? '') + (o.shroud ?? '') + (o.hold?.key ?? '') + (o.tied ? 't' : ''), bagKey(o), rideKey(o.ride), o.act ? o.act + (o.workAt ?? 0) : '', o.spear ? 1 : 0, o.bow ? 1 : 0, o.arms ?? '', o.flag ? 1 : 0].join('|');
  let c = STILLS.get(key);
  if (c) return c;
  if (STILLS.size > 900) STILLS.clear();
  const step = o.pose === 'stepA' ? 1 : o.pose === 'stepB' ? 2 : 0, me = {}, lie = o.pose === 'lie' ? 'sleep' : o.pose === 'dead' ? 'dead' : null, n = step ? (step === 1 ? 16 : 22) : 24;
  for (let i = 0; i <= n; i++) { c = humanRig(me, { look, sex, seed: 0.37, dir: 'down', tense: 0, ...o, x: step ? i * 0.05 : 0, y: 0, t: i / 30, lie, fps: 1000, dry: i < n && !lie }); if (lie) break; }
  if (keep) STILLS.set(key, c);
  return c;
}
export const humanFar = (look, sex, o) => { const c = humanFrame(look, sex, o), h = half(c); h.grip = c.grip; h.pole = c.pole; return h; };
// De lejos y de a miles (una pelea de 10.000): cada uno mide unos pocos puntos y no hay lugar ni tiempo para un dibujo propio de cada uno. Se comparten
// entre los que se ven casi iguales: mismo pelo, piel y sexo, la ropa redondeada a un tono vecino y uno de ocho peinados. Son unos mil por postura.
// Los que faltan se pintan de a poco (room, en ms por dibujo); hasta entonces se muestra uno parecido.
const CROWD = new Map(), LAST = new WeakMap(); let room = 0, spare = null;
export const CROWDED = 600;                                                // desde cuántas personas a la vista
export const startCrowd = () => { room = 20; };
const near16 = hex => (hex?.length === 7 ? '#' + [1, 3, 5].map(i => Math.min(248, (parseInt(hex.slice(i, i + 2), 16) & 0xf0) + 8).toString(16).padStart(2, '0')).join('') : hex);
export function humanCrowd(who, look, sex, o) {                            // who: un objeto propio de esa persona, para acordarse de lo suyo
  let m = LAST.get(who); if (!m) LAST.set(who, m = { color: null, near: '', q: Math.floor((o.seed ?? 0.37) * 8) / 8 + 0.03, now: null });
  if (m.color !== look.color) { m.color = look.color; m.near = near16(look.color); }
  const key = `${m.near}|${look.hair}|${look.skin}|${sex}|${m.q}|${o.dir}|${o.pose}|${o.young ? 1 : 0}${o.old ? 1 : 0}${o.helm ? 1 : 0}${o.sword ? 1 : 0}${o.lance ? 1 : 0}${o.bow ? 1 : 0}|${+(o.shield ?? 0)}|${o.arms ?? ''}|${look.race ?? ''}|${look.lamp ?? ''}|${look.nea ?? ''}|${look.z ? 1 : 0}`;
  let c = CROWD.get(key);
  if (!c) {
    if (room <= 0 && (m.now ?? spare)) return m.now ?? spare;
    const t = performance.now(); if (CROWD.size > 7000) { let k = 3500; for (const old of CROWD.keys()) { CROWD.delete(old); if (!--k) break; } }
    CROWD.set(key, c = half(humanFrame({ ...look, color: m.near }, sex, { ...o, seed: m.q }, false))); room -= performance.now() - t;
  }
  return m.now = spare = c;
}

// ---- el cuerpo físico (de costado) ----
// Como los animales (body.js): cada pie queda clavado en el suelo donde pisó mientras el cuerpo avanza, y cuando quedó
// atrás se levanta y pisa adelante, calculando dónde va a estar el cuerpo; al frenar acomoda los pies de a uno. La
// inclinación y el agacharse van con resorte (no de golpe); la cabeza sigue a los hombros con un poquito de atraso (al
// arrancar queda atrás, al frenar se va adelante); los brazos son péndulos que siguen balanceándose un poco al parar; el
// pelo largo es una cadena con inercia y peso que flamea al correr y se acomoda solo.
const smooth = k => k * k * (3 - 2 * k);
function physics(s, B, o, q) {
  const dt = clamp(s.dt ?? 0, 0, 0.05);
  const stride = q.run ? 10 : q.sneak ? B.leg - 1 : B.leg + 1.5, duty0 = q.run ? 0.42 : 0.6;
  // Las piernas no dan más de 4,5 ciclos por segundo. A x3 y x10 el cuerpo avanza más que eso: en vez de patinar, cada pie toca
  // menos tiempo y vuela más (hop, de 0 a 1), como en los animales (stepBody, en body.js). El que toca el suelo queda clavado.
  const dtrk = s.step ?? 0; if (dt > 0) s.spd = (s.spd ?? 0) + (dtrk / s.dt - (s.spd ?? 0)) * Math.min(1, dt * 12);
  const cyc = Math.max(stride / duty0, (s.spd ?? 0) / 4.5), duty = stride / cyc, hop = 1 - duty / duty0, lift = (q.run ? 3 : q.sneak ? 1 : 1.6) + hop, far = stride * 0.6 + 0.5;
  const drag = Math.min(dtrk, dt * stride * 4.5 / duty0);                // lo que siente el pelo
  s.trk = (s.trk ?? 0) + dtrk;
  if (!s.ft) s.ft = [{ plant: s.trk - 1, air: false, x: -1, lift: 0 }, { plant: s.trk + 1, air: false, x: 1, lift: 0 }];
  if (q.moving && !q.act) {
    const dph = Math.min(0.45, dtrk / cyc); s.gph = (s.gph ?? 0) + dph;
    s.ft.forEach((F, i) => {
      const u = frac(s.gph + (i ? 0 : 0.5));
      if (u >= duty && !(hop > 0.02 && F.air && u < dph)) {               // (si pisó entre un cuadro y el otro, que se vea la pisada)
        const k = (u - duty) / (1 - duty);
        if (!F.air || F.timed) { F.from = F.air ? F.x + s.trk : F.plant; F.air = true; F.timed = false; }
        const land = s.trk + (1 - k) * (1 - duty) * cyc + stride / 2;
        F.x = F.from + (land - F.from) * smooth(k) - s.trk; if (hop > 0.02) F.x = clamp(F.x, -far, far); F.lift = Math.sin(PI * k) * lift;
      } else { if (F.air) { F.air = false; F.plant = hop > 0.02 ? s.trk + stride * (0.5 - Math.min(1, u / duty)) : F.x + s.trk; } F.x = F.plant - s.trk; F.lift = 0; }
      if (Math.abs(F.x) > far * 1.25) { F.x = clamp(F.x, -far * 1.25, far * 1.25); if (!F.air) F.plant = F.x + s.trk; }   // lo empujaron de golpe: la pierna no se estira más de lo que da, el pie se arrastra
    });
  } else {                                                                 // quieto: los pies que quedaron mal se acomodan, de a uno
    const rest = q.act ? [-2, 2] : [-1, 1];
    let busy = s.ft.some(F => F.air);
    s.ft.forEach((F, i) => {
      if (F.air && !F.timed) { F.timed = true; F.from = F.x + s.trk; F.t = 0; }
      if (F.air) {
        F.t += dt / 0.16; const k = Math.min(1, F.t);
        F.x = clamp(F.from + (s.trk + rest[i] - F.from) * smooth(k) - s.trk, -B.leg, B.leg); F.lift = Math.sin(PI * k) * 1.2;
        if (k >= 1) { F.air = false; F.timed = false; F.plant = F.x + s.trk; F.lift = 0; }
      } else { F.x = clamp(F.plant - s.trk, -B.leg, B.leg); F.plant = F.x + s.trk; if (Math.abs(F.x - rest[i]) > 1.4 && !busy) { F.air = true; F.timed = true; F.from = F.plant; F.t = 0; busy = true; } }
    });
  }
  // el cuerpo sube en el medio del paso (cuando un pie va por el aire) y baja al apoyar
  const up = Math.max(s.ft[0].lift, s.ft[1].lift) / Math.max(lift, 1);
  const bob = q.moving && !q.act ? -Math.round(up) : 0;
  // inclinación y agachada, con resorte
  const lean = (q.run ? 2 : 0) + q.slope * 4 + (q.tired > 0.66 ? 1 : 0) + (q.sneak ? 2 : 0) + (KNEEL.has(q.act) ? 2 : q.act === 'pluck' ? 1 : 0);
  s.ln = (s.ln ?? lean) + (lean - (s.ln ?? lean)) * Math.min(1, dt * 7);
  // la cabeza sigue a los hombros con atraso (resorte)
  const shX = 16 + s.ln, shY = B.sh + bob;
  if (s.hsx == null) { s.hsx = shX; s.hsy = shY; s.hvx = 0; s.hvy = 0; }
  s.hvx += ((shX - s.hsx) * 260 - s.hvx * 20) * dt; s.hvy += ((shY - s.hsy) * 260 - s.hvy * 20) * dt;
  s.hsx += s.hvx * dt; s.hsy += s.hvy * dt;
  const lag = [clamp(s.hsx - shX, -1.5, 1.5), clamp(s.hsy - shY, -1, 1)];
  // los brazos: péndulos que van hacia el balanceo del paso
  const swT = q.moving && !q.act ? Math.sin((s.gph ?? 0) * 2 * PI) * (q.run ? 4 : 2.5) : 0;
  s.sw = s.sw ?? 0; s.swv = s.swv ?? 0;
  s.swv += ((swT - s.sw) * 90 - s.swv * (q.moving ? 14 : 3.5)) * dt; s.sw += s.swv * dt;
  // el pelo largo: una cadena que cuelga de la nuca
  let hair = null;
  if (q.long) {
    const nx = 16 + s.ln + B.stoop - 2.4 + lag[0], ny = B.headY + (B.kid ? 4 : 5) + (B.stoop ? 1 : 0) + bob + lag[1];
    if (!s.hair) s.hair = [0, 1, 2, 3].map(i => ({ x: nx - i * 0.3, y: ny + i * 2.6, px: nx - i * 0.3, py: ny + i * 2.6 }));
    const H = s.hair, g = 22 * dt * dt * 60;
    H[0].x = nx; H[0].y = ny;
    for (let i = 1; i < H.length; i++) {
      const p = H[i], vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86;
      p.px = p.x - drag; p.py = p.y; p.x += vx - drag; p.y += vy + g;
    }
    for (let it = 0; it < 3; it++) for (let i = 1; i < H.length; i++) {
      const a = H[i - 1], b = H[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - 2.6) / d;
      if (i === 1) { b.x -= dx * k; b.y -= dy * k; } else { a.x += dx * k / 2; a.y += dy * k / 2; b.x -= dx * k / 2; b.y -= dy * k / 2; }
      if (b.x > nx + 1) b.x = nx + 1;                                      // no le tapa la cara: queda detrás de la cabeza
    }
    hair = H.map(p => [p.x, p.y]);
  }
  const feet = s.ft.map(F => [F.x, F.lift]);
  const key = '|' + feet.map(([x, l]) => Math.round(x) + ',' + Math.round(l)).join(';') + '|' + Math.round(s.ln * 2) + '|' + lag.map(Math.round).join(',') + '|' + Math.round(s.sw) + (hair ? '|' + hair.map(([x, y]) => Math.round(x) + ',' + Math.round(y)).join(';') : '');
  return { feet, bob, lean: s.ln, lag, sw: s.sw, hair, key };
}

// ---- piezas ----
// Un miembro de dos tramos: devuelve el codo o la rodilla. bend 1 dobla hacia adelante, -1 hacia atrás.
function elbow(x0, y0, x1, y1, len, bend) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, k = d < len ? Math.sqrt(len * len - d * d) / 2 : 0;
  return [(x0 + x1) / 2 + dy / d * k * bend, (y0 + y1) / 2 - dx / d * k * bend];
}
// El brazo: la manga llega al codo; el antebrazo, arremangado; la mano, un punto más ancha.
function armTo(P, B, x0, y0, x1, y1, dim = 0) {
  const [mx, my] = elbow(x0, y0, x1, y1, B.arm + 0.5, -1), w = B.kid ? 2 : 3;
  taper(mx, my, x1, y1, 2, 2, P.skinC, dim);
  taper(x0, y0, mx, my, w, w - 0.4, P.shirtC, dim, !dim, y0 + 2);
  hand(P, x1, y1, dim);
}
const hand = (P, x, y, dim = 0) => { const K = P.stain && !dim ? P.stain : P.skin; R(x - 1, y - 1, 2, 2, K[Math.max(0, 3 + dim)]); R(x - 1, y - 1, 2, 1, K[Math.max(0, 4 + dim)]); };
// La pierna: muslo, pantorrilla metida en la bota y la bota con caña, punta y suela.
function legTo(P, B, x0, y0, ax, ay, dim = 0) {
  const [mx, my] = elbow(x0, y0, ax, ay, B.leg, 1), w = B.kid ? 2 : 3, T = P.boot;
  taper(x0, y0, mx, my, w, w, P.pantsC, dim); taper(mx, my, ax, ay, w, 2, P.pantsC, dim);
  const c = i => T[Math.max(0, i + dim)], bx = Math.round(ax) - 1, by = Math.round(ay);
  if (!B.kid) { R(bx, by - 1, 3, 1, c(4)); R(bx, by - 1, 1, 1, c(2)); }
  R(bx, by, 4, 1, c(3)); R(bx + 2, by, 1, 1, c(4)); R(bx, by + 1, 4, 1, c(1));
}
// Una fila de tela redonda: los costados en sombra, el medio con el tono k.
function cloth(T, x, y, w, k) {
  x = Math.round(x); R(x, y, w, 1, T[clamp(k, 0, 5)]);
  R(x, y, 1, 1, T[clamp(k - 1, 0, 5)]); if (w > 4) { R(x + w - 1, y, 1, 1, T[clamp(k - 1, 0, 5)]); }
}
// La pollera o el faldón de la túnica: de la cintura al ruedo, que sigue a las piernas; con pliegues que no son rayas.
function skirt(P, T, cx, y0, y1, w0, l, r, st) {
  const n = Math.max(1, y1 - y0);
  for (let j = 0; j <= n; j++) {
    const f = Math.pow(j / n, 0.8), a = Math.round(cx - w0 / 2 + (l - (cx - w0 / 2)) * f), b = Math.round(cx + w0 / 2 + (r - (cx + w0 / 2)) * f), w = Math.max(2, b - a);
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w, fold = Math.sin(u * 9 + st.id + j * 0.12);
      let k = u < 0.16 ? 2 : u > 0.88 ? 2 : fold > 0.55 && j > 1 ? 4 : fold < -0.62 && j > 1 ? 2 : 3;
      if (j === n) k--;
      R(a + i, y0 + j, 1, 1, T[k]);
    }
  }
}

// ---- acostado, de costado: boca arriba, la cabeza a la izquierda (al dibujar se da vuelta según hacia dónde mira) ----
// El pecho sube y baja despacio al dormir; el brazo de adelante descansa sobre la panza; los pies con la punta arriba.
function lieView(P, B, st, o, breathe) {
  const G = 30, F = o.sex === 'F', kid = B.kid, HW = kid ? 8 : 9, x0 = kid ? 5 : 1, H = P.hair;
  if (F && st.hair !== 'bun') { R(x0 - 1, G - 2, 6, 2, H[2]); R(x0 + 2, G - 1, 7, 1, H[1]); R(x0 - 1, G - 2, 3, 1, H[3]); }   // el pelo, desparramado
  if (F && st.hair === 'bun') { R(x0 - 1, G - 4, 2, 3, H[2]); }
  face(P, st, o, 'side', x0, G - 1, { turn: true, bl: true });
  const t0 = x0 + HW - 1, tl = kid ? 6 : 8, th = kid ? 5 : 6, top = G - th - breathe, S = P.shirt;
  const l0 = t0 + tl, ll = kid ? 6 : B.leg < 4 ? 6 : 10, skirtTo = F ? ll - 3 : 3;
  // piernas y botas con la punta arriba
  for (let j = 0; j < 4; j++) R(l0, G - 4 + j, ll, 1, P.pants[[4, 3, 3, 1][j]]);
  R(l0 + ll - 2, G - 5, 3, 5, P.boot[3]); R(l0 + ll + 1, G - 6, 1, 5, P.boot[2]); R(l0 + ll, G - 7, 2, 2, P.boot[3]); R(l0 + ll, G - 7, 2, 1, P.boot[4]); R(l0 + ll - 2, G - 1, 4, 1, P.boot[1]);
  // la ropa: el lomo de arriba con luz, abajo la sombra
  for (let i = 0; i < tl + skirtTo; i++) {
    const past = i - tl, y0 = past >= 0 ? G - 5 + (past > 3 ? 1 : 0) : i === 0 ? top + 1 : top, fold = Math.sin(i * 1.7 + st.id) > 0.6;
    for (let y = y0; y < G; y++) R(t0 + i, y, 1, 1, S[y === y0 ? 4 : y >= G - 1 ? 1 : y >= G - 2 ? 2 : fold && past > 0 ? 2 : 3]);
  }
  R(t0 + tl - 1, G - 5, 1, 5, P.belt[3]); R(t0 + tl - 1, G - 1, 1, 1, P.belt[1]);
  // el brazo sobre la panza
  taper(t0 + 1.5, top + 2.5, t0 + 4, G - 2, 2, 2, P.shirtC, -1); taper(t0 + 4, G - 2.5, t0 + tl - 1, top + 2, 2, 2, P.skinC); hand(P, t0 + tl, top + 2);
  if (st.long) { R(t0 - 1, top + 1, 5, 3, H[3]); R(t0 - 1, top + 1, 5, 1, H[5]); R(t0 + 4, top + 2, 2, 1, H[2]); }   // la barba, sobre el pecho
}

// Enfermo por el Mutágeno: en el suelo, de costado. Se encoge con las manos en la panza y se estira arqueado, pateando. f: 0 a 5.
function writheView(P, B, st, o, f) {
  const G = 30, F = o.sex === 'F', kid = B.kid, HW = kid ? 8 : 9, c = [1, 0.7, 0.2, 0, 0.35, 0.8][f], x0 = (kid ? 6 : 3) + Math.round(c * 2), H = P.hair, S = P.shirt, up = f === 3 || f === 4 ? 1 : 0;   // c: qué tan encogido
  if (F && st.hair !== 'bun') { R(x0 - 2, G - 2, 6, 2, H[2]); R(x0 - 1 - up, G - 4, 3, 3, H[1]); R(x0 - 2, G - 2, 3, 1, H[3]); }
  const t0 = x0 + HW - 1, tl = (kid ? 6 : 8) - Math.round(c), th = kid ? 5 : 6, top = G - th - (f % 2), l0 = t0 + tl, ll = kid ? 6 : B.leg < 4 ? 6 : 9;
  // las piernas: la rodilla sube al pecho y se estira de una patada, cada una por su lado
  for (const far of [1, 0]) {
    const k = far ? [0.8, 1, 0.5, 0.1, 0, 0.5][f] : c, kx = l0 + ll * (0.55 - 0.35 * k), ky = G - 2.5 - 6 * k - far, ax = l0 + ll * (1 - 0.55 * k), ay = G - 2 - (far ? 3 : 0) - (k < 0.15 ? 3 : 0);
    taper(l0 - 1, G - 3 - far, kx, ky, 3, 3, P.pants, far ? -1 : 0); taper(kx, ky, ax, ay, 3, 2, P.pants, far ? -1 : 0); R(Math.round(ax), Math.round(ay) - 2, 3, 4, P.boot[far ? 2 : 3]); if (!far) R(Math.round(ax) + 2, Math.round(ay) - 2, 1, 2, P.boot[4]);
  }
  for (let i = 0; i < tl; i++) { const y0 = top + (i === 0 ? 1 : 0) - (c < 0.3 && i > 2 && i < tl - 2 ? 1 : 0); for (let y = y0; y < G; y++) R(t0 + i, y, 1, 1, S[y === y0 ? 4 : y >= G - 1 ? 1 : y >= G - 2 ? 2 : 3]); }   // estirado, el lomo se le arquea
  R(t0 + tl - 1, G - 5, 1, 5, P.belt[3]);
  face(P, st, o, 'side', x0, G - 1 - up, { turn: true, bl: f % 3 !== 1 });
  // un brazo apretado a la panza y el otro que manotea
  const hx = t0 + tl - 1, hy = G - 4; taper(t0 + 1.5, top + 2, t0 + 3, G - 2.5, 2, 2, P.shirtC); taper(t0 + 3, G - 2.5, hx, hy, 2, 2, P.skinC); hand(P, hx, hy);
  const a = [[5, -1], [4, -3], [2, -5], [-1, -6], [1, -5], [4, -2]][f]; taper(t0 + 2, top + 1, t0 + 2 + a[0] * 0.5, top + a[1] * 0.6, 2, 2, P.shirtC); taper(t0 + 2 + a[0] * 0.5, top + a[1] * 0.6, t0 + 2 + a[0], top + a[1], 2, 1, P.skinC); hand(P, t0 + 2 + a[0], top + a[1]);
  if (st.long) { R(t0 - 1, top + 2, 4, 3, H[3]); R(t0 - 1, top + 2, 4, 1, H[5]); }
}

// Boca abajo, mirando a la derecha: la panza en el hielo, los codos adelante y la cabeza asomada. f: el paso (0 a 3); up: cabeza arriba o pegada al suelo.
function proneView(P, B, st, o, f, up, bl) {
  const G = 30, kid = B.kid, S = P.shirt, sw = [0, 1, 0, -1][f], x0 = 1, hx = kid ? 15 : 17, hy = G - (up ? 13 : 11), F = o.sex === 'F';
  if (o.spear) { R(x0 + 6, G - 2, 27, 1, '#8a6238'); R(x0 + 33, G - 3, 2, 2, '#b8bec6'); R(x0 + 35, G - 2, 1, 1, '#dfe4e8'); }
  for (const [k, far] of [[-sw, 1], [sw, 0]]) {                          // las piernas, que empujan de a una
    const lx = x0 - 1 + k, y = G - (far ? 4 : 3); R(lx + 2, y, 9 - k, 1, P.pants[far ? 2 : 4]); R(lx + 2, y + 1, 9 - k, 2, P.pants[far ? 1 : 3]); R(lx - 1, y - 1, 3, 4, P.boot[far ? 1 : 3]); if (!far) R(lx - 1, y - 1, 1, 4, P.boot[4]);
  }
  for (let i = 0; i < 11; i++) { const y0 = G - 6 - (i > 4 ? 1 : 0) - (i > 8 ? 1 : 0); for (let y = y0; y < G; y++) R(x0 + 8 + i, y, 1, 1, S[y === y0 ? 4 : y >= G - 1 ? 1 : y >= G - 2 ? 2 : 3]); }
  R(x0 + 8, G - 6, 1, 6, P.belt[2]);
  taper(x0 + 17, G - 5, x0 + 21 - sw, G - 1.5, 2, 2, P.shirtC, -1);
  if (F && st.hair !== 'bun') { R(hx - 2, hy + 4, 4, 5, P.hair[2]); R(hx - 3, hy + 7, 3, 3, P.hair[1]); }
  R(hx, G - 7, 3, 2, P.skin[2]); face(P, st, o, 'side', hx, hy, { bl, up: 0 });
  taper(x0 + 18, G - 5, x0 + 21 + sw, G - 1.5, 2, 2, P.shirtC); taper(x0 + 21 + sw, G - 1.5, x0 + 26 + sw, G - 2, 2, 2, P.skinC); hand(P, x0 + 27 + sw, G - 2);
}

// En qué anda el zombie: mordiendo (zombie-acts.js), manoteando o levantándose del suelo. o.zombie: { u, foe, gap, low, ate, rise }
function undeadPose(B, o) {
  const z = o.zombie, A = B.arm, q = o.seed ?? 0, race = o.look.race, p = z.u != null ? folkBite(race, z.u, A, z.gap ?? 12, z.low ?? 0, folkBody(B), z.tall) : folkGrope(race, o.t, q, A, z.foe);
  if (z.u == null && z.rise < 1) { const k = 1 - z.rise; p.crouch += Math.round(7 * k); p.lean += Math.round(5 * k); p.hy += Math.round(3 * k); p.far = [3, A * (0.4 + 0.5 * k)]; p.near = [2, A * (0.5 + 0.4 * k)]; }
  const n = Math.sin(o.t * 9 + q * 20) + Math.sin(o.t * 3.7 + q * 40); p.flick = race === 'alien' ? (n > 0.5 ? 2 : n > -0.5 ? 1 : 0) : 0;
  return p;
}
// Los dedos: garras cortas; las del elfo, largas. Con sangre si ya mordió.
function claws(P, o, x, y, long, dim) { const c = o.ate ? GORE : P.skin[dim ? 1 : 2], n = long ? 3 : 1; x = Math.round(x); y = Math.round(y); R(x + 1, y - 1, n, 1, c); R(x + 1, y + (long ? 1 : 0), n, 1, c); if (long) R(x + 1, y, n - 1, 1, P.skin[dim ? 2 : 4]); }

// ---- de costado ----
function sideView(P, B, st, o, q) {
  const { run, work, act } = q, F = o.sex === 'F';
  const still = STILL.has(act), strike = act === 'punch' ? (work > 0.35 && work < 0.65 ? 1 : 0) : act && !still && work > 0.55 && work < 0.8 ? 1 : 0;
  // inclinación del cuerpo: al correr, al subir una cuesta, al golpear; cansado se dobla un poco; el viejo, encorvado
  const sneak = q.sneak ? 1 : 0, kneel = KNEEL.has(act) ? 1 : 0;           // acechando: agachado; carneando: en cuclillas
  const Ph = q.phys;
  const zp = q.zp, sat = q.sat, lean = Math.round(Ph.lean + (sat ? stroke(sat).lean : 0)) + strike + B.stoop + (zp?.lean ?? 0) + (q.fl?.lean ?? 0);
  const bob = Ph.bob - (zp?.lift ?? 0) - (act === 'reach' && work > 0.6 ? 1 : 0);                                                       // sube en el medio del paso
  const crouch = (act && strike ? 1 : 0) + sneak * 3 + kneel * 5 + (zp?.crouch ?? 0) + (q.fl?.crouch ?? 0) + (sat ? Math.round(sat.seat - B.hip) : 0);          // flexiona las rodillas al pegar, al acechar y al carnear
  const hipX = 16 + (zp?.step ?? 0) + (q.fl?.step ?? 0), hipY = B.hip + bob + crouch;
  const shY = B.sh + bob + crouch + (q.tired > 0.66 ? 1 : 0), shX = hipX + lean;
  // cada pie donde quedó clavado (o en el aire, pisando adelante); en la cuesta, el pie de arriba apoya más alto
  const legs = sat?.lap ? [[hipX + 6, B.ank], [hipX + 8, B.ank]] : sat ? [[hipX + 4, hipY + 4], [hipX + 6, hipY + 4]] : zp ? Ph.feet.map(([fx, fy], i) => [16 + fx + zp.step * (zp.lift ? 1 : i ? 1.3 : 0.5), B.ank - fy - zp.lift - Math.round(fx * q.slope)]) : Ph.feet.map(([fx, fy]) => [hipX + fx, B.ank - fy - Math.round(fx * q.slope)]);
  const arm = (far) => {                                                    // brazos (péndulos) que se balancean al revés que las piernas
    const sw = (far ? -1 : 1) * Ph.sw;
    return [shX + 0.5 + sw + (run ? 1 : 0), shY + B.arm - (run ? 2 : 0) - Math.abs(sw) * 0.25];
  };
  const nod = act === 'head' || act === 'pray' ? 1 : act === 'grieve' ? 2 : 0;
  const hx = shX - 4 + (nod ? 1 : 0) + (B.kid ? 1 : 0) + (q.tired > 0.66 ? 1 : 0) + Math.min(1, B.stoop) + Math.round(Ph.lag[0]) - (o.reel && !zp?.hurt && !q.fl ? 2 : 0) + (zp?.hx ?? 0) + (q.fl?.hx ?? 0), hy = B.headY + (zp?.hy ?? 0) + (q.fl?.hy ?? 0) + nod + bob + crouch + (q.tired > 0.66 ? 1 : 0) + (B.stoop ? 1 : 0) + Math.round(Ph.lag[1]);
  if (o.load === 'pack') pack(shX - 4, shY);                                // el fardo del comerciante, a la espalda
  const up = o.shield && (o.block || SHIELDED.has(act));                    // peleando, el escudo va adelante; si no, colgado a la espalda
  if (o.shield && !up && !o.load) shieldEdge(shX - 4, shY + 5, -1, o.shield);
  if (o.bow && act !== 'bow' && !o.load && o.arms !== 'crossbow') bowBack(shX - 3, shY + 3);         // el arco, a la espalda
  if (SORROW.has(act)) sorrow(P, B, shX, shY, hx, hy, act, work, true);
  if (zp) { background(() => armTo(P, B, shX, shY + 1, shX + zp.far[0], shY + zp.far[1], -1)); if (!zp.living) claws(P, o, shX + zp.far[0], shY + zp.far[1], zp.claw, 1); }
  else if (sat) { if (sat.how === 'sit') armTo(P, B, shX, shY + 1, shX + (sat.rod ? 5 : 3), shY + (sat.rod ? 5 : 6), -1); else { q.s.grip = { ...gripAt(sat, shX, shY), skin: [P.skin[3], P.skin[4]], pick: o.pick }; armTo(P, B, shX, shY + 1, ...q.s.grip.top, -1); } }
  else if (o.tied) armTo(P, B, shX, shY + 1, shX + 2, shY + B.arm, -1);
  else if (o.flag === 2) { /* sostiene el estandarte: va más abajo, sobre lo que hace la otra mano */ }
  else if (!act) { const [ax, ay] = arm(true); armTo(P, B, shX, shY + 1, ax, ay, -1); }
  if (zp?.seat) { legs[0] = [hipX + 4 * zp.seat, B.ank]; legs[1] = [hipX + 6 * zp.seat, B.ank]; }   // lo sentaron de un golpe, o cayó de manos
  if (zp?.kick) legs[1] = [hipX + 0.5 + zp.kick[0], hipY + zp.kick[1]];     // la patada
  const [fl, nl] = legs;
  if (HARVEST.has(act)) harvestFar(P, B, shX, shY, act, work);
  legTo(P, B, hipX - 0.5, hipY, fl[0], fl[1], -1);
  legTo(P, B, hipX + 0.5, hipY, nl[0], nl[1]);
  torso(P, B, st, F, hipX, hipY, shX, shY, q, legs); if (zp && !zp.living) rags(P, B, st, o, hipX, hipY, shX, shY);
  if (Ph.hair) hairChain(P, st, zp ? Ph.hair.map(([a, b]) => [a + zp.step + zp.lean + zp.hx, b + zp.hy - zp.lift]) : Ph.hair, crouch);
  R(shX - 1, shY - 2, 3, 2, P.skin[2]); if (st.hair === 'bun' && F) q.behind ? bunTop(P, hx + 4, hy) : bun(P, hx - 1, hy + 2);
  face(P, st, o, q.behind ? 'down' : 'side', hx, hy, { bl: q.bl || o.reel, up: q.lookUp > 0.5 || LOOKUP.has(act) ? 1 : 0, jaw: zp?.jaw, chunk: zp?.chunk, glow: zp?.glow, flick: zp?.flick });
  if (o.bag && !o.load) {
    if (o.bag.bunch) bunch(shX - 4, shY - 3);
    if (o.bag.basket) act && !HARVEST.has(act) ? basket(o.bag, hipX - 9, B.ank - 3) : basket(o.bag, hipX - 3, hipY, shX + 1, shY);
    else if (!o.bag.bunch) bag(o.bag, hipX - 3, hipY - 1, shX + 1, shY);
  }
  if (o.sword && !act && zp?.arm !== 'sword') sword(hipX - 1, hipY - 1);
  if (up) { const k = o.block ? 1 : 0, x = shX + 5 + k, y = shY + 4 - k * 3; armTo(P, B, shX, shY + 1, x - 1, y, -1); shieldEdge(x + 1, y, 1, o.shield); }
  if (o.load === 'game') game(shX - 5, shY - 2, o);
  if (zp) { foreground(() => { const x = shX + zp.near[0], y = shY + zp.near[1]; if (zp.arm) wield(zp.arm, x, y, zp.aim, zp.tip); armTo(P, B, shX, shY + 1, x, y); if (zp.arm) hand(P, x, y); }); if (!zp.living) claws(P, o, shX + zp.near[0], shY + zp.near[1], zp.claw, 0); }
  else if (sat) { if (sat.how === 'sit') armTo(P, B, shX, shY + 1, shX + (sat.rod ? 6 : 4), shY + (sat.rod ? 4 : 6)); else armTo(P, B, shX, shY + 1, ...q.s.grip.low); }
  else if (o.tied) { armTo(P, B, shX, shY + 1, shX + 3, shY + B.arm); R(shX + 1, shY + B.arm - 2, 3, 2, ROPE[1]); R(shX + 1, shY + B.arm - 2, 3, 1, ROPE[0]); }   // las manos atadas adelante (world/captive.js)
  else if (SORROW.has(act)) sorrow(P, B, shX, shY, hx, hy, act, work, false);
  else if (HARVEST.has(act)) harvest(P, B, shX, shY, hipX, hipY, hx, hy, act, work, o.pluck);
  else if (act === 'punch' || act === 'guard' || act === 'shake' || act === 'dance') fists(P, B, shX, shY, act, work, q);
  else if (SWAT.has(act)) { if (o.arms) ARMS.hold(o.arms, P, B, shX, shY, Ph.sw); else if (q.spear) { spearAt(shX + 4, shY + 4, -PI / 2 + 0.1, 15, 9); armTo(P, B, shX, shY + 1, shX + 4, shY + 4); } swatting(P, B, shX, shY, act, work, !o.arms && !q.spear); }
  else if (o.flag === 1) { const x = Math.round(shX + B.arm * 0.95), y = shY + 4; q.s.pole = { x: x - 1, dy: bob }; armTo(P, B, shX, shY + 1, x, y); }
  else if (act === 'pat') { if (o.flag) farPole(P, B, shX, shY, q); else armTo(P, B, shX, shY + 1, shX + 2, shY + B.arm, -1); const u = Math.sin(work * 2 * PI) * 1.6; armTo(P, B, shX, shY + 1, shX + B.arm * 0.75 + u, shY + B.arm * 0.7 - Math.abs(u) * 0.3); }   // en cuclillas, le pasa la mano por el lomo (ai/jobs/pet-jobs.js)
  else if (act === 'beam') beamOut(P, B, shX, shY, work, o.look.lamp);
  else if (act === 'repose') armTo(P, B, shX, shY + 1, shX + 4, shY + B.arm);
  else if (act === 'flute') flute(P, B, shX, shY, hx, hy, work);
  else if (act === 'speak') speaking(P, B, shX, shY, work);
  else if (o.arms === 'crossbow' && act === 'bow') ARMS.act.crossbow(P, B, shX, shY, work);
  else if (ARMS.has(act)) ARMS.act[act](P, B, shX, shY, work);
  else if (act === 'bow') drawnBow(P, B, shX, shY, work);
  else if (act === 'weave') weaving(P, B, shX, shY, work, o.woven);
  else if (act === 'thrust') thrust(P, B, shX, shY, work, up);
  else if (act === 'slash') slash(P, B, shX, shY, work, up);
  else if (act === 'stab') stab(P, B, shX, shY, work, up);
  else if (act === 'knife') knife(P, B, shX, shY, work);
  else if (act === 'mold' || act === 'moldbrick') molding(P, B, shX, shY, work, o.woven ?? 0.5, act === 'moldbrick');
  else if (act === 'kiln') kiln(P, B, shX, shY, work);
  else if (act === 'stir') stir(P, B, shX, shY, work);
  else if (act === 'sip' || act === 'wash' || act === 'draw' || act === 'sift' || act === 'pour' || act === 'fill') atDoor(P, B, shX, shY, hx, hy, work, act);
  else if (act === 'twine') twine(P, B, shX, shY, work);
  else if (act) tool(P, B, shX, shY, work, act);
  else if (o.hold) HELD.side(o.hold, P, B, shX, shY);
  else if (o.load === 'dead') { const n = o.shroud?.[1] ? 12 : 17; fallen(shX + 6 - n / 2 | 0, shY + 5, n, o.shroud); armTo(P, B, shX, shY + 1, shX + 6, shY + 8); }
  else if (o.load === 'slab') { slab(shX + 8, shY + 4); armTo(P, B, shX, shY + 1, shX + 6, shY + 6); }
  else if (o.load === 'melt') { molten(shX + 8, shY + 2); armTo(P, B, shX, shY + 1, shX + 4, shY + 5); }
  else if (o.load === 'orb') { (o.look?.race === 'elf' ? dew : orb)(shX + 8, shY + 3); armTo(P, B, shX, shY + 1, shX + 5, shY + 5); }
  else if (o.load === 'snow') { snowBlock(shX + 6, shY + 2); armTo(P, B, shX, shY + 1, shX + 4, shY + 6); }
  else if (o.load === 'sheaf') { sheaf(shX + 4, shY + 4); armTo(P, B, shX, shY + 1, shX + 5, shY + 4); }
  else if (o.load === 'posy') { posy(shX + 5, shY + 4); armTo(P, B, shX, shY + 1, shX + 5, shY + 6); }
  else if (o.load?.startsWith('alms')) { alms(shX + 7, shY + 4, o.load.slice(5)); armTo(P, B, shX, shY + 1, shX + 5, shY + 6); }
  else if (o.load === 'bucket') { armTo(P, B, shX, shY + 1, shX + 3, shY + B.arm); bucket(shX + 3, shY + B.arm); }
  else if (o.load === 'grass') { grass(shX + 4, shY + 5); armTo(P, B, shX, shY + 1, shX + 5, shY + 5); }
  else if (o.arms) ARMS.hold(o.arms, P, B, shX, shY, Ph.sw);
  else if (q.spear) { const [ax, ay] = arm(false), sx = sneak ? ax + 1 : ax, sy = sneak ? shY + 3 : ay; if (sneak) { spearAt(sx, sy, 0.12, 11, 7); armTo(P, B, shX, shY + 1, sx, sy); } else { spearAt(shX + 4, shY + 4, -PI / 2 + 0.1, 15, 9); armTo(P, B, shX, shY + 1, shX + 4, shY + 4); } }
  else { const [ax, ay] = arm(false); armTo(P, B, shX, shY + 1, ax, ay); }
}
// El tronco: túnica con cinturón; los hombros reciben la luz. La mujer, vestido largo; el hombre, faldón corto sobre el pantalón.
function torso(P, B, st, F, hipX, hipY, shX, shY, q, legs) {
  const top = shY - 1 - q.breathe, waist = hipY - 1, h = Math.max(1, waist - top), w = B.torsoW, S = P.shirt;
  const xs = legs.map(l => l[0]), low = Math.min(legs[0][1], legs[1][1]), fem = F && !q.sneak && !KNEEL.has(q.act), hem = fem ? Math.min(B.ank - (B.kid ? 1 : 2), low + 1) : Math.min(hipY + 1, B.ank - 1);
  skirt(P, S, hipX, waist, hem, w - 1, Math.min(hipX - w / 2 - (fem ? 0.6 : 0), Math.min(...xs) * (fem ? 0.8 : 0.3) + (hipX - 2) * (fem ? 0.2 : 0.7)), Math.max(hipX + w / 2 + (fem ? 0.6 : 0), (Math.max(...xs) + 2) * (fem ? 0.8 : 0.35) + (hipX + 2) * (fem ? 0.2 : 0.65)), st);
  if (st.apron) for (let y = waist + 1; y < hem - 1; y++) { const f = (y - waist) / Math.max(1, hem - waist), r = Math.round(hipX + w / 2 + (Math.max(hipX + w / 2, Math.max(...xs) + 1) - hipX - w / 2) * f * 0.8); R(r - 3, y, 3, 1, P.linen[3]); R(r - 3, y, 1, 1, P.linen[2]); }
  for (let j = 0; j <= h; j++) {                                            // cada fila corrida según la inclinación; hombros redondos, cintura más fina
    const f = 1 - j / h, ww = j === 0 ? w - 2 : j > h * 0.62 ? w - 1 : w, x = hipX - ww / 2 + (shX - hipX) * f;
    cloth(S, x, top + j, ww, j < 2 ? 4 : j > h * 0.62 ? 2 : 3);
  }
  R(Math.round(hipX - (w - 1) / 2), waist, w - 1, 1, P.belt[3]); R(Math.round(hipX - (w - 1) / 2), waist, 1, 1, P.belt[2]); R(Math.round(hipX + w / 2) - 2, waist, 1, 1, GOLD[4]);
  if ((st.orc || st.nea) && !B.kid) fur(shX - w / 2, top - 1, w, st.id);
  R(shX + 1, top, 2, 1, P.linen[3]);                                        // el cuello de la camisa
}
// La ropa rota, con la piel a la vista, y la sangre en el pecho del que ya mordió. Al elfo le crece un hongo en el hombro.
function rags(P, B, st, o, hipX, hipY, shX, shY) {
  const K = P.skin, x = Math.round(shX - B.torsoW / 2); R(x + 1, shY + 2, 2, 2, K[3]); R(x + 1, shY + 4, 1, 1, K[2]); R(x + B.torsoW - 3, hipY - 4, 2, 1, K[2]); R(hipX - 1, hipY, 1, 2, P.pants[1]);
  if (o.ate) { R(shX, shY, 3, 2, GORE); R(shX + 1, shY + 2, 1, 3, GORE); R(shX + 2, shY + 2, 1, 1, GORE2); }
  if (st.elf && !B.kid) shroom(x, shY - 1, 0);
}
function hairChain(P, st, H, crouch) {                                      // el pelo largo, detrás: suelto, o en una trenza atada
  const C = P.face, braid = st.hair === 'braid', n = H.length - 1;
  for (let i = 1; i <= n; i++) {
    const [x0, y0] = H[i - 1], [x1, y1] = H[i];
    if (braid) { taper(x0, y0 + crouch, x1, y1 + crouch, 2, 2, C.h, i % 2 ? 0 : -1); if (i === n) R(x1 - 1, y1 + crouch, 2, 1, '#c8503e'); }
    else { line(x0, y0 + crouch, x1, y1 + crouch, i === n ? C.g : C.h, i === n ? 3 : 4); line(x0 - 1, y0 + crouch, x1 - 1, y1 + crouch, i === n ? C.G : C.g, 1); }
  }
}
function bun(P, x, y) { const C = P.face; R(x - 1, y, 2, 3, C.h); R(x, y - 1, 1, 5, C.h); R(x - 1, y, 2, 1, C.H); R(x - 1, y + 2, 2, 1, C.g); }
const bunTop = (P, cx, y) => { R(cx - 2, y - 2, 4, 2, P.face.h); R(cx - 1, y - 2, 2, 1, P.face.H); };   // el rodete, visto de frente
// Sin herramienta: arrodillado con la cara entre las manos (tiembla al llorar), parado con las manos juntas, o tapándose la nariz.
const HARVEST = new Set(['reach', 'pluck', 'stoop', 'pole', 'hack', 'smoke']), KNEEL = new Set(['repose', 'pat', 'knife', 'grieve', 'stoop', 'weave', 'mold', 'moldbrick', 'pray']), LOOKUP = new Set(['reach', 'pole', 'smoke']);
const STILL = new Set(['sip', 'wash', 'draw', 'sift', 'pour', 'fill', 'beam', 'flute', 'repose', 'pat', 'grieve', 'head', 'cover', 'guard', 'shake', 'pray', 'dance', 'speak', 'bow', 'weave', 'mold', 'moldbrick', 'kiln', 'slap', 'clap', 'shoo', ...HARVEST].filter(a => a !== 'hack')), SORROW = new Set(['grieve', 'head', 'cover', 'pray']);
function sorrow(P, B, shX, shY, hx, hy, act, work, back) {
  const sob = act === 'grieve' && work > 0.5 ? 1 : 0, face = act === 'grieve' ? [hx + 7, hy + 6 + sob] : [hx + 8, hy + 6];
  if (act === 'pray') armTo(P, B, shX, shY + 1, shX + 6, shY + 2 + Math.round(Math.sin(work * 2 * PI) * 0.6), back ? -1 : 0);   // las manos juntas delante del pecho
  else if (act === 'head') armTo(P, B, shX, shY + 1, shX + 3, shY + B.arm - 1, back ? -1 : 0);
  else if (act === 'cover' && back) armTo(P, B, shX, shY + 1, shX - 1, shY + B.arm, -1);
  else armTo(P, B, shX, shY + 1, face[0] - (back ? 0 : 1), face[1] + (back ? 0 : 1), back ? -1 : 0);
}
// ---- lo que cargan ----
const SACK = ramp('#c9a06a'), HIDE = ramp('#a5744a'), MEAT = ramp('#b8473c'), HAY = ramp('#8cba4a'), WHEAT = ramp('#dcb04a');
function pack(x, y) {                                                      // fardo de tela atado, con su manta enrollada arriba
  for (let j = 0; j < 9; j++) { const e = j === 0 || j === 8 ? 1 : 0; for (let i = e; i < 7 - e; i++) R(x - 4 + i, y - 1 + j, 1, 1, SACK[j < 2 ? 4 : j > 6 || i < 1 ? 2 : 3]); }
  R(x - 4, y + 3, 7, 1, SACK[1]); R(x - 1, y - 1, 1, 9, SACK[1]); R(x - 5, y - 4, 8, 3, MEAT[2]); R(x - 5, y - 4, 8, 1, MEAT[4]); R(x - 3, y - 4, 1, 3, SACK[2]); R(x + 1, y - 4, 1, 3, SACK[2]);
}
function game(x, y, o) {                                                   // la caza carneada, envuelta en el cuero al hombro
  for (let j = 0; j < 5; j++) { const e = j === 0 || j === 4 ? 1 : 0; for (let i = e; i < 10 - e; i++) R(x - 2 + i, y + j, 1, 1, i > 7 ? MEAT[j < 2 ? 4 : 3] : HIDE[j < 1 ? 5 : j < 2 ? 4 : j > 3 ? 2 : 3]); }
  R(x + 1, y, 1, 5, HIDE[1]); R(x + 5, y, 1, 5, HIDE[1]);
  if (o.bones) { R(x - 4, y + 1, 3, 1, '#ece3cf'); R(x - 4, y, 1, 3, '#ece3cf'); }
  if (o.feather) { R(x + 2, y - 2, 1, 2, '#f4f1ea'); R(x + 4, y - 1, 1, 1, '#d8d4cc'); }
}
// Un bloque de nieve dura, abrazado contra el pecho.
function snowBlock(x, y) { R(x - 4, y, 9, 7, '#dfe8f2'); R(x - 4, y, 9, 2, '#fbfdff'); R(x + 3, y + 2, 2, 5, '#b8c6de'); R(x - 4, y + 6, 9, 1, '#98a8c8'); }
function sheaf(x, y) {                                                    // la gavilla: tallos largos atados por el medio, con las espigas arriba
  for (let i = 0; i < 9; i++) {
    const k = i - 4, up = 7 - Math.round(Math.abs(k) * 0.7) + (i * 5 % 2), top = Math.round(x + k * 1.2);
    line(x + k * 0.5, y, top, y - up, WHEAT[2 + i % 2]); line(x + k * 0.5, y + 1, Math.round(x + k * 0.8), y + 5, WHEAT[1 + i % 2]);
    R(top, y - up - 1, 1, 3, WHEAT[i % 3 ? 5 : 4]);
  }
  R(x - 3, y, 6, 2, '#8a5a2c'); R(x - 3, y, 6, 1, '#b07a3c');
}
function grass(x, y, w = 9) {                                              // un brazado de pasto recién cortado, atado con paja
  for (let i = 0; i < w; i++) { const k = i - (w - 1) / 2, up = 5 - Math.round(Math.abs(k) * 0.6) + (i * 5 % 3), a = Math.round(x + k), c = HAY[[3, 4, 2, 5, 3][i * 3 % 5]]; line(x + k * 0.6, y, a + Math.sign(k) * 0.5, y - up, c); line(x + k * 0.6, y, a, y + 3, HAY[2]); }
  R(x - 3, y, 6, 1, '#d8b45a');
}
function bucket(x, y) {                                                   // el balde lleno, colgado de la mano: duelas, un zuncho y el agua al ras
  x = Math.round(x); y = Math.round(y); R(x - 2, y, 1, 2, '#6a6f7a'); R(x + 2, y, 1, 2, '#6a6f7a'); R(x - 1, y - 1, 3, 1, '#9aa0aa');
  R(x - 3, y + 2, 7, 1, '#8cc7e4'); R(x - 2, y + 2, 2, 1, '#d4f0fa'); R(x - 3, y + 2, 1, 1, '#c49a62'); R(x + 3, y + 2, 1, 1, '#7a5230');
  for (let j = 3; j < 8; j++) { const k = j > 6 ? 1 : 0; for (let i = -3 + k; i <= 3 - k; i++) R(x + i, y + j, 1, 1, j === 5 ? (i < 0 ? '#9aa0aa' : '#6a6f7a') : i < -1 ? '#c49a62' : i < 2 ? '#a87a48' : '#7a5230'); }
}
function posy(x, y) {                                                     // un ramo de flores del campo
  for (let i = 0; i < 5; i++) line(x, y + 4, x - 4 + i * 2, y - (i & 1 ? 3 : 1), '#4f8a3c'); R(x - 1, y + 2, 3, 2, '#d8b45a');
  [[-4, -2, '#e05a6a'], [-2, -4, '#f4f1ea'], [0, -2, '#f2c94c'], [2, -4, '#b07ae0'], [4, -2, '#f08ab0']].forEach(([a, b, c]) => { R(x + a - 1, y + b, 3, 1, c); R(x + a, y + b - 1, 1, 3, c); R(x + a, y + b, 1, 1, c === '#f2c94c' ? '#a8642c' : '#f8e07a'); });
}
function alms(x, y, k) {                                                   // lo que lleva de ofrenda, en una bandeja de madera
  const C = tint(k); R(x - 5, y + 2, 11, 1, '#b07a3c'); R(x - 4, y + 3, 9, 1, '#7a4e28'); R(x - 3, y - 1, 7, 3, C[3]); R(x - 2, y - 2, 5, 1, C[4]); R(x + 2, y - 1, 2, 3, C[2]);
}
// ---- lo que juntan de los árboles, las matas y los panales ----
const FRUIT = {}, BIG = { coconut: 4, baobab: 3, apple: 3, orange: 3, pitaya: 3, tuna: 3, honey: 3 }, LONG = new Set(['mint', 'aloe', 'chamomile']);
const STUFF = { wood: '#8a5a34', stone: '#9a98a0', iron: '#b0785a', gold: '#e8b83c', obsidian: '#54407c', coal: '#33323c', wheat: '#e0b84a', meat: '#b8473c', fish: '#8fb0c4', egg: '#f0e4cc', wool: '#ece6da', hide: '#a5744a', bones: '#ece3cf', feather: '#d8dce4', bread: '#c88a48', seeds: '#c8a868', milk: '#f4f1ea', fat: '#e8d8a0' };
const tint = item => FRUIT[item] ??= ramp(GOOD_COLOR[item] ?? STUFF[item] ?? (item === 'honey' ? '#e8a92e' : '#c83248'));
function fruit(item, x, y) {                                               // una sola, en la mano o cayendo
  const C = tint(item), n = BIG[item] ?? 2; x = Math.round(x); y = Math.round(y);
  if (item === 'banana') { R(x, y, 1, 3, C[4]); R(x + 1, y + 2, 2, 1, C[3]); return; }
  if (LONG.has(item)) { line(x, y + 2, x + 1, y - 2, '#5f9a4c'); R(x + 1, y - 3, 2, 2, C[4]); return; }
  R(x, y, n, n, C[3]); R(x, y, n - 1, 1, C[5]); R(x + (n > 2 ? 1 : 0), y + n - 1, n - (n > 2 ? 1 : 0), 1, C[1]);
}
const bagKey = o => (o.bag ? o.bag.item + o.bag.n + (o.bag.bunch ? 'b' : '') + (o.bag.basket ? 'c' : '') : '') + (o.woven ?? '');
// La bolsa de tela cruzada: se llena con lo que de verdad lleva encima (n: 0 vacía, 3 llena) y la fruta asoma por la boca.
function bag(b, x, y, sx, sy) {
  x = Math.round(x); y = Math.round(y);
  const w = 5 + (b.n > 1 ? 1 : 0), h = 5 + (b.n > 2 ? 1 : 0), x0 = x - (w >> 1), C = tint(b.item);
  line(sx, sy, x, y, SACK[1]);
  for (let i = 0; i < Math.min(w - 1, b.n * 2); i++) { R(x0 + i + (b.n > 2 ? 0 : 1), y - 1 - (i % 2 && b.n > 1 ? 1 : 0), 1, 2, C[i % 2 ? 3 : 4]); }
  for (let j = 0; j < h; j++) { const e = j === h - 1 ? 1 : 0; for (let i = e; i < w - e; i++) R(x0 + i, y + j, 1, 1, SACK[j === 0 ? 5 : j === h - 1 || i === w - 1 ? 1 : i === 0 || j > 2 ? 2 : 3]); }
}
// La cesta de mimbre, a la cadera con su correa (o apoyada en el suelo, con el asa a la vista, mientras trabaja con las dos manos).
// El tejido va en damero, de dos tonos; arriba asoma lo que trae: fruta, piedras, o los leños parados.
const WICK = ramp('#c08a4a');
function weave(x0, y0, w, h) {
  for (let j = 0; j < h; j++) { const e = j >= h - 2 ? 1 : 0; for (let i = e; i < w - e; i++) R(x0 + i, y0 + j, 1, 1, WICK[j === 0 ? 5 : j === h - 1 ? 1 : ((i >> 1) + j) % 2 ? (i > w - 3 ? 2 : 4) : i > w - 3 ? 1 : 2]); }
}
function heap(b, x0, y, w) {
  const C = tint(b.item); if (!b.n) return;
  if (b.item === 'wood') { for (let i = 0; i < b.n + 1; i++) { const x = x0 + 1 + i * 2, up = 3 + (i * 5 % 3); R(x, y - up, 2, up + 1, C[3]); R(x, y - up, 1, up + 1, C[4]); R(x, y - up, 2, 1, '#d8ae74'); } return; }
  for (let i = 1; i < w - 1; i++) { const up = Math.max(0, b.n - (i === 1 || i === w - 2 ? 1 : 0) - (i % 3 === 0 ? 1 : 0)); if (up) { R(x0 + i, y - up, 1, up + 1, C[i % 2 ? 3 : 2]); R(x0 + i, y - up, 1, 1, C[i % 2 ? 5 : 4]); } }
}
function basket(b, x, y, sx, sy) {
  const w = 8, h = 6, x0 = Math.round(x) - 4; y = Math.round(y) - 1;
  if (sx != null) line(sx, sy, x, y, BELTED, 1);
  else { line(x0 + 1, y, x0 + 2, y - 4, WICK[1]); line(x0 + 2, y - 5, x0 + 5, y - 5, WICK[3]); line(x0 + 6, y, x0 + 5, y - 4, WICK[1]); }
  heap(b, x0, y, w); weave(x0, y, w, h);
}
const BELTED = '#6e4526';
// Tejer una cesta: arrodillado, la cesta crece en el suelo (k: 0 a 3) con las varas paradas, y las dos manos van y vienen.
function weaving(P, B, shX, shY, work, k) {
  const x = shX + 5, y1 = B.ank + 1, h = 2 + (k ?? 0), a = Math.sin(work * 2 * PI) * 2;
  armTo(P, B, shX, shY + 1, x + 3 - a, y1 - h - 1, -1);
  for (let i = 0; i < 4; i++) line(x + i * 2.3, y1 - h, x + i * 2.3 + (i - 1.5) * 0.5, y1 - 8, WICK[i % 2 ? 4 : 2]);
  weave(x - 1, y1 - h, 8, h + 1); line(x + a, y1 - h, x + a + 5, y1 - h - 3, WICK[5]);
  armTo(P, B, shX, shY + 1, x + 2 + a, y1 - h);
}
// El cacho de bananas, al hombro: las manos en filas, con el tallo cortado asomando.
function bunch(x, y) {
  const C = tint('banana'); x = Math.round(x); y = Math.round(y);
  R(x - 3, y + 2, 2, 1, HAY[1]); R(x + 8, y + 3, 2, 1, HAY[1]);
  for (let j = 0; j < 6; j++) for (let i = j === 0 || j === 5 ? 1 : 0; i < (j === 0 || j === 5 ? 8 : 9); i++) R(x - 1 + i, y + j, 1, 1, C[i % 3 === 2 ? 1 : j < 1 ? 5 : j < 3 ? 4 : j < 5 ? 3 : 2]);
}
// El gesto dura lo que tarda en salir cada fruta: work 0, recién arrancada en la mano; baja a la bolsa (o a la boca, con hambre);
// vuelve a subir vacía y tira de la próxima. La fruta de la mano es la que se acaba de descontar del árbol.
const HIGH = { reach: [7, -13], pluck: [8, 2], stoop: [7, 5] };
function harvestFar(P, B, shX, shY, act, work) {                            // el brazo de atrás: sostiene la rama, se apoya o cruza la vara
  const k = B.kid ? 0.75 : 1, pull = work > 0.8 ? 1 : 0;
  if (act === 'reach') armTo(P, B, shX, shY + 1, shX + 7.5 * k, shY - 8 * k + pull, -1);
  else if (act === 'pluck') armTo(P, B, shX, shY + 1, shX + 6 * k, shY + 5, -1);
  else if (act === 'stoop') armTo(P, B, shX, shY + 1, shX + 3, shY + B.arm, -1);
  else if (act === 'hack') armTo(P, B, shX, shY + 1, shX + 7 * k, shY - 2, -1);
  else if (act === 'smoke') armTo(P, B, shX, shY + 1, shX + 2, shY + B.arm - 1, -1);
}
function harvest(P, B, shX, shY, hipX, hipY, hx, hy, act, work, p) {
  const k = B.kid ? 0.75 : 1, item = p?.item ?? 'berries', got = !!p?.got;
  if (act === 'pole') return pole(P, B, shX, shY, hipX, hipY, work, item, got, k);
  if (act === 'hack') {                                                    // corta el tallo del bananero: tajos cortos, en diagonal
    const u = work < 0.55 ? smooth(work / 0.55) : work < 0.68 ? 1 - (work - 0.55) / 0.13 * 1.3 : -0.3 + (work - 0.68) / 0.32 * 0.3, gx = shX + 6 - u * 5, gy = shY + 4 - u * 9, a = 0.35 - u * 1.5;
    line(gx, gy, gx + Math.cos(a) * 6, gy + Math.sin(a) * 6, FLINT[4], 2); line(gx + 1, gy + 1, gx + Math.cos(a) * 6, gy + Math.sin(a) * 6 + 1, FLINT[5]);
    armTo(P, B, shX, shY + 1, gx, gy); return;
  }
  if (act === 'smoke') {                                                   // ahúma el panal con un manojo de ramas encendidas
    const sw = Math.sin(work * 2 * PI), gx = shX + 6 * k + sw, gy = shY - 6 * k, ex = gx + 3, ey = gy - 6;
    line(gx - 1, gy + 2, ex, ey, SHAFT[2], 2); R(ex - 1, ey - 1, 3, 2, '#d8602a'); R(ex, ey - 2, 1, 2, '#ffd070');
    for (let i = 0; i < 3; i++) { const v = frac(work + i / 3), r = v < 0.3 ? 2 : 3; R(ex - 1 + Math.round(Math.sin(v * 5 + i) * 2), ey - 3 - v * 9, r, r - (v > 0.7 ? 1 : 0), i % 2 ? '#c9c4be' : '#aca7a6'); }
    armTo(P, B, shX, shY + 1, gx, gy); return;
  }
  if (!got) work = 0.45 + work * 0.55;                                      // la primera: todavía no arrancó ninguna
  const top = [shX + HIGH[act][0] * k, shY + HIGH[act][1] * k], to = p?.ate ? [hx + 8, hy + 7] : [hipX - 1, hipY - 1];
  const u = work < 0.08 ? 0 : work < 0.34 ? smooth((work - 0.08) / 0.26) : work < 0.5 ? 1 : work < 0.78 ? 1 - smooth((work - 0.5) / 0.28) : 0;
  const mid = [shX + 9 * k, shY + (act === 'stoop' ? 2 : 0)], q = (a, m, b) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * m + u * u * b;
  const tug = work > 0.78 ? Math.round(Math.sin((work - 0.78) / 0.22 * 3 * PI)) : 0, gx = q(top[0], mid[0], to[0]), gy = q(top[1], mid[1], to[1]) + tug;
  if (got && work < (p.ate ? 0.5 : 0.4)) fruit(item, gx - 1 + (act === 'reach' && u < 0.5 ? 0 : 1), gy - 3);
  armTo(P, B, shX, shY + 1, gx, gy);
}
// Bajar cocos, dátiles y pitayas: una vara larga con un gancho en la punta; la otra mano ataja lo que cae.
function pole(P, B, shX, shY, hipX, hipY, work, item, got, k) {
  const jab = work > 0.62 ? Math.abs(Math.sin((work - 0.62) / 0.38 * 2 * PI)) * 2 : 0, gx = shX + 5 * k, gy = shY - 3 * k - jab, tx = gx + 5, ty = gy - 36;
  line(gx - 1.6, gy + 12, tx, ty, SHAFT[2], 1); line(gx - 0.6, gy + 12, tx + 1, ty, SHAFT[4], 1); line(tx - 2, ty + 2, tx + 1, ty, SHAFT[3], 1); line(tx + 1, ty, tx + 3, ty + 1, SHAFT[1], 1);
  const cup = [shX + 9 * k, shY + 6], v = Math.min(1, work / 0.34), back = work < 0.38 ? 0 : work < 0.56 ? smooth((work - 0.38) / 0.18) : work < 0.64 ? 1 : 1 - Math.min(1, (work - 0.64) / 0.2);
  const mx = cup[0] + (hipX - 1 - cup[0]) * (got ? back : 0), my = cup[1] + (hipY - 1 - cup[1]) * (got ? back : 0);
  if (got && work < 0.58) fruit(item, work < 0.34 ? tx + (mx - tx) * v : mx, work < 0.34 ? ty + (my - 3 - ty) * v * v : my - 3);
  armTo(P, B, shX, shY + 1, gx, gy, -1); armTo(P, B, shX, shY + 1, mx, my);
}
function sword(x, y) { line(x - 1, y, x - 5, y + 6, '#5e3d22', 2); line(x - 1, y, x - 4, y + 5, '#8a5a32', 1); R(x - 2, y - 1, 3, 1, GOLD[3]); R(x, y - 3, 1, 2, '#6b4522'); R(x, y - 4, 1, 1, GOLD[4]); }   // la espada en su vaina

// La herramienta en las dos manos: el ángulo sigue al golpe; la cabeza (hacha, pico o martillo) en la punta.
function shaft(x0, y0, x1, y1) { line(x0, y0, x1, y1, SHAFT[2], 2); line(x0 - 0.5, y0 - 0.5, x1 - 0.5, y1 - 0.5, SHAFT[4], 1); }
function swingAt(work, high) {
  if (work < 0.55) { const u = work / 0.55; return 0.4 - (u * u * (3 - 2 * u)) * (high + 0.4); }   // levanta hasta atrás de la cabeza
  if (work < 0.68) { const u = (work - 0.55) / 0.13; return -high + u * u * (high + 0.7); }        // baja de golpe (acelera)
  return 0.7 - (work - 0.68) / 0.32 * 0.3;                                                        // y se queda un momento abajo
}
function tool(P, B, shX, shY, work, act) {
  const high = act === 'hammer' ? 1.5 : 2.5;                                                    // el martillo es corto: sube adelante de la cara, no encima de la cabeza
  const a = swingAt(work, high);
  const reach = B.arm, gx = shX + 1 + Math.cos(a) * reach * 0.8, gy = shY + 2 + Math.sin(a) * reach * 0.8;
  armTo(P, B, shX, shY + 1, gx, gy, -1);                                   // brazo de atrás
  const hoe = act.startsWith('hoe'), L = act === 'hammer' ? 7 : act === 'rock' ? 2 : hoe ? 12 : 10, c = Math.cos(a), s = Math.sin(a), ex = gx + c * L, ey = gy + s * L, nx = -s, ny = c;
  const at = (u, v) => [ex + c * u + nx * v, ey + s * u + ny * v];         // u: a lo largo del mango; v: hacia abajo de la hoja
  const seg = (u0, v0, u1, v1, col, w = 1) => line(...at(u0, v0), ...at(u1, v1), col, w);
  if (act !== 'rock') shaft(gx - c * 2, gy - s * 2, ex, ey);
  if (hoe) {                                                                // la hoja, atravesada en la punta y mirando hacia el que trabaja
    const T = ramp(HOE[act] ?? HOE.hoe);
    seg(0, 0, -0.5, 5, T[2], 3); seg(0.8, 0, 0.3, 4.5, T[4]); seg(-1, 5.5, 1, 5.5, T[5]); R(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2, SHAFT[1]);
  } else if (act === 'rock') { const x = Math.round(ex) - 1, y = Math.round(ey) - 1; R(x, y, 4, 3, FLINT[3]); R(x + 1, y - 1, 2, 1, FLINT[5]); R(x, y, 2, 1, FLINT[4]); R(x + 1, y + 2, 3, 1, FLINT[1]); }   // sin hacha ni pico: a golpes de piedra
  else if (act === 'chop') { for (let v = 0; v <= 4; v++) seg(-1 - v * 0.45, v, 1 + v * 0.45, v, v === 4 ? STEEL[5] : v > 2 ? STEEL[4] : STEEL[2]); seg(-0.5, -1, 0.8, -1, STEEL[1]); }   // el filo, ancho y claro
  else if (act === 'pick') { for (const d of [-1, 1]) { seg(0.6, 0, 0, 3 * d, STEEL[2], 2); seg(0, 3 * d, -1.4, 5 * d, STEEL[3]); seg(1, d, 0.4, 3 * d, STEEL[5]); } seg(0, -0.5, 0, 0.5, STEEL[1], 2); }
  else { seg(0, -2.5, 0, 2.5, STEEL[2], 3); seg(1, -2.5, 1, 2, STEEL[5]); seg(0, 2.8, 0, 3, STEEL[4], 3); }
  armTo(P, B, shX, shY + 1, gx + c * 2, gy + s * 2);                       // brazo de adelante
  hand(P, gx, gy);
}

// Lanza: un palo largo con punta de piedra atada. (x, y) es la mano; a: ángulo; fwd/back: largo hacia adelante y hacia atrás.
function spearAt(x, y, a, fwd, back) {
  const c = Math.cos(a), s = Math.sin(a), tx = x + c * fwd, ty = y + s * fwd;
  line(x - c * back, y - s * back, tx, ty, SHAFT[3], 1);
  line(tx - c * 2, ty - s * 2, tx, ty, SHAFT[1], 2);                      // la atadura de cuero
  line(tx + c, ty + s, tx + c * 2, ty + s * 2, FLINT[3], 3); line(tx + c * 3, ty + s * 3, tx + c * 4, ty + s * 4, FLINT[5], 1); R(Math.round(tx + c * 1.5), Math.round(ty + s * 1.5), 1, 1, FLINT[5]);
}
// Lanzazo: lleva la lanza atrás a la altura del hombro (despacio) y la clava hacia adelante de golpe.
function thrust(P, B, shX, shY, work, oneHand) {
  const u = work < 0.6 ? -(work / 0.6) * 3 : work < 0.72 ? -3 + ((work - 0.6) / 0.12) * 9 : 6 - (work - 0.72) / 0.28 * 6;
  const hx = shX + 3 + u, hy = shY + 2;
  if (!oneHand) armTo(P, B, shX, shY + 1, hx - 4, hy + 1, -1);            // brazo de atrás, sosteniendo (o con el escudo)
  spearAt(hx, hy, 0.08, 11, 9);
  armTo(P, B, shX, shY + 1, hx, hy); if (!oneHand) hand(P, hx - 4, hy + 1);
}
// Espadazo: la levanta por atrás del hombro y la baja de golpe adelante. Con una mano; la otra lleva el escudo, o hace contrapeso.
function slash(P, B, shX, shY, work, shield) {
  const a = swingAt(work, 2.3), c = Math.cos(a), s = Math.sin(a), gx = shX + 1 + c * B.arm * 0.8, gy = shY + 2 + s * B.arm * 0.8, L = 11;
  if (!shield) armTo(P, B, shX, shY + 1, shX - 3, shY + 5, -1);
  line(gx + c, gy + s, gx + c * L, gy + s * L, STEEL[2], 2); line(gx + c * 2, gy + s * 2 - 0.5, gx + c * (L + 1), gy + s * (L + 1) - 0.5, STEEL[5], 1);
  line(gx + c * 1.5 - s * 2, gy + s * 1.5 + c * 2, gx + c * 1.5 + s * 2, gy + s * 1.5 - c * 2, GOLD[3], 1); R(Math.round(gx - c * 2), Math.round(gy - s * 2), 1, 1, GOLD[4]);
  armTo(P, B, shX, shY + 1, gx, gy);
}
// El cuchillo de piedra o hueso, en la mano: mango corto y hoja clara. tip: hasta dónde se ve (lo que se clavó, no).
function dagger(x, y, a, tip = 99) {
  const c = Math.cos(a), s = Math.sin(a), n = Math.min(6, tip); line(x - c * 2, y - s * 2, x + c, y + s, SHAFT[2], 2);
  if (n > 1.5) { line(x + c * 1.5, y + s * 1.5, x + c * Math.min(4.5, n), y + s * Math.min(4.5, n), FLINT[4], 2); if (n > 4) line(x + c * 4, y + s * 4, x + c * n, y + s * n, FLINT[5], 1); }
}
// Cuchillada: lleva la mano atrás, a la cadera, y la clava derecho adelante; la otra va adelante, cubriéndose.
function stab(P, B, shX, shY, work, shield) {
  const u = work < 0.45 ? -work / 0.45 : work < 0.7 ? -1 + (work - 0.45) / 0.25 * 2 : 1 - (work - 0.7) / 0.3, on = u > 0 ? u : 0, x = shX + 2 + (u < 0 ? u * B.arm * 0.7 : u * (B.arm - 1)), y = shY + B.arm * 0.6 - on * 2;
  if (!shield) armTo(P, B, shX, shY + 1, shX + B.arm * 0.65 - on * 2, shY, -1);
  dagger(x, y, -0.35 * (1 - on)); armTo(P, B, shX, shY + 1, x, y); hand(P, x, y);
}
// Cualquier arma en una sola mano, mientras sujeta o lo sujetan (gestures.js, armedHold). a: hacia dónde apunta.
function wield(kind, x, y, a, tip) {
  const c = Math.cos(a), s = Math.sin(a), to = (u, v = 0) => [x + c * u - s * v, y + s * u + c * v];
  if (kind === 'knife') return dagger(x, y, a, tip);
  if (kind === 'sword') { const n = Math.min(12, tip); if (n > 2) { line(...to(1), ...to(n - 1), STEEL[2], 2); line(x + c * 2, y + s * 2 - 0.5, x + c * n, y + s * n - 0.5, STEEL[5], 1); } line(...to(1.5, 2), ...to(1.5, -2), GOLD[3], 1); const [p, q] = to(-2); R(Math.round(p), Math.round(q), 1, 1, GOLD[4]); return; }
  if (kind === 'spear') return spearAt(x, y, a, Math.max(2, Math.min(8, tip - 4)), 10);
  if (kind === 'axe') { shaft(...to(-2), ...to(8)); for (let v = 0; v <= 4; v++) line(...to(7 - v * 0.45, v), ...to(9 + v * 0.45, v), v > 2 ? STEEL[5] : STEEL[2], 1); return; }
  ARMS.wield(kind, x, y, a);
}
// El escudo redondo de tablas, con el borde de cuero cosido y el umbo de hierro en el medio. De canto (de costado se lo ve finito) y de frente.
// (x, y): el medio; d: hacia dónde da la cara; k: 1 entero, 2 astillado.
const PLANK = ramp('#b07a42'), RIM = ramp('#7a4a30'), SHIELDED = new Set(['thrust', 'slash', 'guard', 'stab']);
function shieldEdge(x, y, d, k) {
  x = Math.round(x); y = Math.round(y);
  for (let j = -5; j <= 5; j++) {
    const w = Math.abs(j) === 5 ? 1 : Math.abs(j) > 2 ? 2 : 3; if (k === 2 && (j === -5 || j === 2)) continue;
    for (let i = 0; i < w; i++) R(x + d * i, y + j, 1, 1, i === w - 1 || Math.abs(j) > 3 ? RIM[j < -1 ? 4 : j > 2 ? 2 : 3] : PLANK[j < -1 ? 4 : j > 2 ? 2 : 3]);
  }
  R(x + d * 3, y - 1, 1, 3, STEEL[3]); R(x + d * 3, y - 1, 1, 1, STEEL[5]);
}
function shieldFace(x, y, k) {
  x = Math.round(x); y = Math.round(y);
  for (let j = -5; j < 5; j++) for (let i = -5; i < 5; i++) {
    const r = Math.hypot(i + 0.5, j + 0.5); if (r > 5.1 || (k === 2 && i > 2 && j < -1 && r > 3.9)) continue;
    const lit = j < -1 ? 1 : j > 2 ? -1 : 0;
    R(x + i, y + j, 1, 1, r > 4 ? RIM[3 + lit] : i % 3 === 0 ? PLANK[1] : PLANK[3 + lit]);
  }
  if (k === 2) line(x - 3, y - 3, x - 1, y + 2, PLANK[0], 1);
  R(x - 1, y - 1, 2, 2, STEEL[3]); R(x - 1, y - 1, 1, 1, STEEL[5]);
}
// Carnear: en cuclillas, el cuchillo de piedra va y viene cerca del suelo.
// Trenza tiras de corteza: las dos manos adelante, que se juntan y se separan, con el hilo entre ellas y la punta colgando.
function twine(P, B, shX, shY, work) {
  const k = Math.round(1.5 + Math.sin(work * 2 * PI) * 1.5), y = shY + 5, x = shX + 5;
  armTo(P, B, shX, shY + 1, x - 1, y + 1, -1);
  line(x - 1, y + 1, x + 2 + k, y - k + 1, '#c9a66a'); line(x - 1, y + 2, x - 2, y + 6, '#a8834a');
  armTo(P, B, shX, shY + 1, x + 2 + k, y - k + 1);
}
// Modela barro, arrodillado: la vasija sube entre las dos manos que la rodean (k: 0 a 1), o los ladrillos que salen del molde y quedan en fila.
const CLAY = ['#3a2620', '#573a2c', '#74503a', '#92684a', '#b08660'];
function molding(P, B, shX, shY, work, k, brick) {
  const x = Math.round(shX + 7), y1 = Math.round(B.ank + 1), a = Math.sin(work * 2 * PI);
  if (brick) {
    armTo(P, B, shX, shY + 1, x - 1 + a, y1 - 3, -1);
    for (let i = 0; i < Math.ceil(k * 4); i++) { const bx = x + (i % 2) * 5 + 3, by = y1 - (i >> 1) * 3 - 2; R(bx, by, 4, 3, CLAY[1]); R(bx, by, 4, 1, CLAY[3]); R(bx, by + 1, 3, 1, CLAY[2]); }
    R(x - 2, y1 - 1, 4, 2, CLAY[2]); R(x - 2, y1 - 1, 4, 1, CLAY[4]);
    armTo(P, B, shX, shY + 1, x + 1 + a, y1 - 3); return;
  }
  const h = 3 + Math.round(k * 6);
  armTo(P, B, shX, shY + 1, x + 5, y1 - h * 0.6 + a, -1);
  for (let j = 0; j < h; j++) { const v = h < 2 ? 1 : j / (h - 1), half = k > 0.6 && j < 2 ? 1.6 : 2 + 1.4 * Math.sin(Math.min(1, v + 0.15) * PI); for (let i = -3; i <= 3; i++) if (Math.abs(i) <= half) R(x + 2 + i, y1 - h + 1 + j, 1, 1, CLAY[i < -1 ? 4 : i < 1 ? 3 : i < 3 ? 2 : 1]); }
  R(x + 1, y1 - h + 1, 3, 1, CLAY[0]);
  armTo(P, B, shX, shY + 1, x - 1, y1 - h * 0.6 - a);
}
// Cuece las piezas: una fogata baja, tapada con leña, que acomoda con un palo largo.
const COALS = ['#ff9a3c', '#ffd35e', '#e2582c'];
function kiln(P, B, shX, shY, work) {
  const a = work * 2 * PI, x = Math.round(shX + 9), y1 = Math.round(B.ank + 1), hx = shX + 5 + Math.cos(a), hy = shY + 5 + Math.sin(a) * 0.7, f = Math.floor(work * 6);
  armTo(P, B, shX, shY + 1, hx - 3, hy + 1, -1);
  for (let j = 0; j < 6; j++) { const w = 12 - j * 1.7; R(Math.round(x + 6 - w / 2), y1 - j, Math.round(w), 1, j % 2 ? '#4a3324' : '#6b4a32'); }
  for (let i = 0; i < 6; i++) R(x + 1 + (i * 5 + f) % 10, y1 - (i * 3) % 5, 1, 1, COALS[(i + f) % 3]);
  R(x + 4, y1 - 5, 2, 2, CLAY[3]); R(x + 7, y1 - 4, 2, 2, CLAY[3]);
  line(hx - 3, hy - 1, x + 3 + Math.cos(a), y1 - 3, '#94704c', 1);
  armTo(P, B, shX, shY + 1, hx, hy);
}
// Revuelve la olla: el palo largo adentro, y las dos manos que dan la vuelta.
function stir(P, B, shX, shY, work) {
  const a = work * 2 * PI, hx = shX + 5 + Math.cos(a) * 2, hy = shY + 4 + Math.sin(a);
  armTo(P, B, shX, shY + 1, hx, hy + 2, -1);
  line(hx, hy - 3, shX + 9 + Math.cos(a) * 1.5, B.ank - 4, '#94704c', 1);
  armTo(P, B, shX, shY + 1, hx, hy);
}
// En el pozo y en el molino. 'draw': tira de la soga del balde, una mano y la otra; 'sip': se lleva el jarro a la boca; 'wash': se echa agua en la cara; 'sift': cierne la harina.
function atDoor(P, B, shX, shY, hx, hy, work, act) {
  const s = Math.sin(work * 2 * PI);
  if (act === 'draw') { const a = shY + 3 + s * 4, b = shY + 3 - s * 4, x = shX + 6; line(x, shY - 6, x, shY + B.arm + 5, '#c9a66b', 1); armTo(P, B, shX, shY + 1, x, a, -1); armTo(P, B, shX, shY + 1, x, b); return; }
  if (act === 'sip') { const up = Math.max(0, s), x = shX + 6 - up * 2, y = shY + 5 - up * 7; armTo(P, B, shX, shY + 1, shX + 1, shY + B.arm, -1); armTo(P, B, shX, shY + 1, x, y); R(x, y - 2, 3, 3, '#a8643c', 1); R(x, y - 2, 3, 1, '#8fd0ee', 1); return; }
  if (act === 'wash') { const up = Math.max(0, s), y = shY + 5 - up * 7, x = shX + 5 - up; armTo(P, B, shX, shY + 1, x, y + 1, -1); armTo(P, B, shX, shY + 1, x, y); if (s > -0.2) for (let i = 0; i < 3; i++) R(x + i - 1, y + 2 + ((work * 24 + i * 3) % 7), 1, 1, '#a9def5', 1); return; }
  if (act === 'pour') {                                                     // vuelca el balde: inclinado, con el chorro cayendo adelante
    const x = shX + 4, y = shY + 3 + Math.round(s * 0.6); armTo(P, B, shX, shY + 1, x + 1, y + 4, -1);
    for (let i = 0; i < 5; i++) { R(x + i, y + 1 - (i >> 1), 1, 5, i === 0 ? '#c49a62' : i === 4 ? '#7a5230' : '#a87a48', 1); R(x + i, y + 3 - (i >> 1), 1, 1, '#8a8f98', 1); }
    R(x + 5, y, 2, 1, '#8fd0ee', 1); for (let i = 0; i < 7; i++) R(x + 6 + (i > 1 ? 1 : 0), y + 1 + i, i % 3 === Math.floor(work * 9) % 3 ? 1 : 2, 1, i % 3 === Math.floor(work * 9) % 3 ? '#d4f0fa' : '#8cc7e4', 1);
    armTo(P, B, shX, shY + 1, x + 1, y); return;
  }
  if (act === 'fill') {                                                     // deja caer el pasto (o el trigo) de a brazadas
    const d = Math.max(0, s) * 3, x = shX + 5, y = shY + 4 - d; armTo(P, B, shX, shY + 1, x, y + 1, -1); grass(x + 1, y, 7); armTo(P, B, shX, shY + 1, x, y + 1);
    for (let i = 0; i < 4; i++) R(x + i * 2 - 1, y + 4 + ((work * 20 + i * 5) % 7), 1, 2, HAY[2 + i % 3], 1); return;
  }
  const k = Math.round(s * 1.6), y = shY + 5; armTo(P, B, shX, shY + 1, shX + 4 + k, y, -1); R(shX + 3 + k, y - 1, 9, 2, '#b98a52', 1); R(shX + 4 + k, y - 2, 7, 1, '#f3ead2', 1); armTo(P, B, shX, shY + 1, shX + 5 + k, y);
  for (let i = 0; i < 4; i++) R(shX + 5 + k + i * 1.6, y + 2 + ((work * 20 + i * 5) % 9), 1, 1, '#f6efdc', 1);
}
function knife(P, B, shX, shY, work) {
  const k = Math.sin(work * 2 * PI) * 2, hx = shX + 4, hy = shY + B.arm + 1 + k;
  armTo(P, B, shX, shY + 1, hx - 2, hy + 1, -1);
  line(hx + 1, hy + 1, hx + 4, hy + 2, FLINT[4], 1); R(hx + 4, hy + 2, 1, 1, FLINT[5]);
  armTo(P, B, shX, shY + 1, hx, hy);
}

// A las piñas: los dos puños en guardia, delante de la cara; el de adelante sale derecho y vuelve. 'shake': discute con el puño en alto.
const FLAG_ACTS = new Set(['shake', 'pat']);
function farPole(P, B, shX, shY, q) { const x = Math.round(shX + B.arm); q.s.pole = { x: x - 1, dy: 0 }; armTo(P, B, shX, shY + 1, x, shY + 5, -1); }
function fists(P, B, shX, shY, act, work, q) {
  if (act === 'dance') { const k = Math.round(Math.sin(work * 2 * PI) * 3); armTo(P, B, shX, shY + 1, shX - 5, shY - 3 + k, -1); armTo(P, B, shX, shY + 1, shX + 6, shY - 3 - k); return; }   // los brazos en alto, uno sube y el otro baja
  if (act === 'shake' && q?.s.flag) { const k = Math.round(Math.sin(work * 4 * PI)); farPole(P, B, shX, shY, q); armTo(P, B, shX, shY + 1, shX + 3, shY - 2 + k); return; }   // con el estandarte en la otra
  if (act === 'shake') { const k = Math.round(Math.sin(work * 4 * PI)); armTo(P, B, shX, shY + 1, shX + 1, shY + B.arm, -1); armTo(P, B, shX, shY + 1, shX + 6, shY - 4 + k); return; }
  const u = act !== 'punch' ? 0 : work < 0.3 ? -(work / 0.3) * 3 : work < 0.45 ? -3 + (work - 0.3) / 0.15 * 7 : work < 0.6 ? 4 : 4 * (1 - (work - 0.6) / 0.4), up = u > 0 ? -u * 0.3 : 0;
  const by = act === 'guard' ? Math.round(Math.sin(work * 2 * PI) * 0.7) : 0;
  armTo(P, B, shX, shY + 1, shX + 4, shY - 1 - by, -1);
  const x = Math.min(4.5 + u, B.arm * 1.2);                                 // hasta donde le da el brazo: el de un chico o un enano es más corto
  armTo(P, B, shX, shY + 1, shX + x, shY + 1 + up + by); hand(P, shX + x + 0.5, shY + 1 + up + by);
}
// Una mosca o un mosquito (world/swat.js). 'slap': la mano sube abierta y cae en el cuello o el hombro. 'clap': abre los brazos y los junta delante de la cara.
// 'shoo': la mano va y viene al lado de la cara. El golpe llega en la mitad. free: sin nada en las manos.
const SWAT = new Set(['slap', 'clap', 'shoo']);
function swatting(P, B, shX, shY, act, work, free) {
  const A = B.arm, k = work < 0.4 ? smooth(work / 0.4) : work < 0.5 ? 1 - (work - 0.4) / 0.1 : 0, back = work > 0.7 ? smooth((work - 0.7) / 0.3) : 0;   // k: lo levantada que está la mano; back: la vuelta a su lugar
  const rest = [shX + 1, shY + A], go = (x, y) => [x + (rest[0] - x) * back, y + (rest[1] - y) * back];
  if (act === 'clap') {
    const mx = shX + A * 0.85, my = shY - 2, far = go(mx - k * A * 0.25, my - k * A * 0.55), near = go(mx + k * A * 0.05, my + k * A * 0.75);
    armTo(P, B, shX, shY + 1, far[0], far[1], -1); armTo(P, B, shX, shY + 1, near[0], near[1]); return;
  }
  if (free) armTo(P, B, shX, shY + 1, shX - 1, shY + A, -1);
  const [x, y] = act === 'slap' ? go(shX + 2.5 + k * A * 0.6, shY - 1 - k * A * 0.5) : go(shX + A * 0.75 + Math.sin(work * 5 * PI) * A * 0.42, shY - A * 0.55);
  armTo(P, B, shX, shY + 1, x, y); if (act === 'slap') hand(P, x + 1, y);
}
// Habla para que lo escuchen: una mano abierta que sube y baja acompañando lo que dice; de a ratos, las dos.
function speaking(P, B, shX, shY, work) {
  const k = Math.sin(work * 2 * PI), both = work > 0.5, y = shY + 2 - Math.max(0, k) * 5;
  if (both) armTo(P, B, shX, shY + 1, shX + 3, shY + 3 + k * 2, -1); else armTo(P, B, shX, shY + 1, shX - 1, shY + B.arm, -1);
  armTo(P, B, shX, shY + 1, shX + 6 - Math.abs(k), y); hand(P, shX + 6 - Math.abs(k), y);
}
// El arco: madera curva con la cuerda; al tensar, la mano de atrás la trae hasta la mejilla y las puntas se doblan. Suelta en 0,8.
const BOWW = ramp('#a86a34'), STRING = '#f2ead6';
function drawnBow(P, B, shX, shY, work) {
  const pull = work < 0.62 ? smooth(work / 0.62) : work < 0.8 ? 1 : 0, loose = work >= 0.8, gx = shX + 7, gy = shY + 1, bend = 2 + pull * 1.6, H = 7 - pull * 0.7;
  const sx = gx - bend, hx = sx - pull * 4.5;
  armTo(P, B, shX, shY + 1, loose ? shX - 1 : Math.max(shX - 1.5, hx), gy - (loose ? 1 : 0), -1);
  for (let j = -7; j <= 7; j++) { const v = j / 7, y = gy + v * H; R(Math.round(gx + 1 - bend * v * v), Math.round(y), 1, 1, BOWW[Math.abs(j) > 5 ? 2 : j < 0 ? 4 : 3]); if (Math.abs(j) < 3) R(Math.round(gx - bend * v * v), Math.round(y), 1, 1, BOWW[1]); }
  line(sx + 1, gy - H, loose ? sx + 1 : hx, gy, STRING, 1); line(loose ? sx + 1 : hx, gy, sx + 1, gy + H, STRING, 1);
  if (!loose) { line(hx, gy, gx + 3, gy, SHAFT[4], 1); R(Math.round(gx + 4), Math.round(gy), 1, 1, FLINT[5]); R(Math.round(hx), Math.round(gy) - 1, 2, 1, '#f4f1ea'); }
  armTo(P, B, shX, shY + 1, gx, gy); hand(P, gx + 1, gy + 1); if (!loose) hand(P, hx + 1, gy + 1);
}
// Al hombro: el arco cruzado en la espalda y el carcaj con las plumas asomando.
function bowBack(x, y, flat = false) {
  for (let j = -6; j <= 6; j++) { const v = j / 6; R(Math.round(x - 2 + 2.4 * v * v), y + j, 1, 1, BOWW[j < -2 ? 4 : 2]); }
  if (!flat) { line(x + 1, y - 6, x + 1, y + 6, '#cfc4a8', 1); }
  R(x, y - 4, 2, 7, P2[2]); R(x, y - 4, 1, 7, P2[3]); R(x, y - 6, 1, 2, '#f4f1ea'); R(x + 1, y - 5, 1, 1, '#c8503e');
}
const P2 = ramp('#7a4a2c');

const HELD = heldBody({ pal, styleOf, face, taper, hand, armTo });               // una persona viva en brazos (in-arms.js)
const ARMS = raceArms({ ramp, armTo, hand, shaft, swingAt });               // las armas propias de cada raza (race-arms.js)

// ---- de frente o de espaldas ----
const ROPE = ['#d9bd84', '#a07f4a'];
function frontView(P, B, st, o, back, q) {
  const { ph, moving, run } = q, F = o.sex === 'F', S = P.shirt, kid = B.kid;
  const sw = moving ? Math.sin(ph * 2 * PI) : 0, bob = moving && Math.abs(sw) < 0.4 ? -1 : 0;
  const sway = moving ? Math.round(sw * 0.6) : 0;                          // la cadera se corre sobre el pie que apoya
  const cx = 16 + sway, hipY = B.hip + bob, tw = o.look?.race === 'orc' ? (kid ? 6 : F ? 8 : 10) : o.look?.race === 'dwarf' ? (kid ? 6 : F ? 9 : 10) : o.look?.race === 'neander' ? (kid ? 6 : F ? 8 : 10) : kid || o.look?.race ? 6 : F ? 6 : 8, x0 = cx - tw / 2, tired = q.tired > 0.66 ? 1 : 0;
  const kick = q.held;                                                     // por el aire: patalea con los brazos en alto
  const lift = kick ? [kick & 1 ? 3 : 0, kick & 1 ? 0 : 3] : [moving && sw > 0.2 ? Math.round(sw * (run ? 3 : 2)) : 0, moving && sw < -0.2 ? Math.round(-sw * (run ? 3 : 2)) : 0];
  const lw = kid ? 2 : 3, lx = [cx - lw - (kid ? 0 : 0), cx + (kid ? 0 : 0)];
  if (o.shield && !back && !o.load) shieldFace(cx, B.sh + 5 + bob, o.shield);   // de frente asoma por los costados del cuerpo
  if (o.bow && !back && !o.load && o.arms !== 'crossbow') bowBack(cx + tw / 2 + 1, B.sh + 1 + bob, true);
  if (o.hold && back) HELD.front(o.hold, P, B, cx, B.sh - 1 + bob, true);
  if (o.load === 'dead' && back) fallen(cx - (o.shroud?.[1] ? 8 : 13), B.sh + 4 + bob, o.shroud?.[1] ? 16 : 26, o.shroud);   // de espaldas asoman la cabeza y los pies
  if (o.load === 'pack' && !back) { R(cx - 5, B.sh - 2 + bob, 10, 3, MEAT[2]); R(cx - 5, B.sh - 2 + bob, 10, 1, MEAT[4]); }
  // piernas y botas: la que está en el aire muestra la suela más arriba
  for (const i of [0, 1]) {
    const x = lx[i], y = B.ank - lift[i], T = P.pants, K = P.boot, d = lift[i] ? -1 : 0;
    for (let j = hipY; j < y; j++) { R(x, j, lw, 1, T[3 + d]); R(i ? x + lw - 1 : x, j, 1, 1, T[2 + d]); }
    R(i ? x : x + lw - 1, hipY, 1, y - hipY, T[1]);                        // la sombra entre las piernas
    if (!kid) R(x, y - 1, lw, 1, K[4 + d]);
    R(x - (i ? 0 : 1) * (kid ? 0 : 0), y, lw, 2, K[3 + d]); R(x, y + 1, lw, 1, K[1]); if (!back) R(x + (i ? 0 : lw - 2), y, 1, 1, K[4]);
  }
  if (o.flag) q.s.pole = { x: back ? cx + Math.ceil(tw / 2) + 5 : cx - Math.ceil(tw / 2) - 6, dy: bob };
  const top = B.sh - 1 + bob - q.breathe + tired, waist = hipY - 1, hem = F ? B.ank - (kid ? 1 : 2) + bob : hipY + 1, sk = moving ? sw * 0.8 : 0;
  const aL = moving ? Math.round(-sw * (run ? 2 : 1)) : 0;
  if (F && st.hair !== 'bun' && !back) lock(P, st, kid, cx, B.headY + bob + tired + B.stoop, true);
  skirt(P, S, cx, waist, hem, tw - 1, cx - tw / 2 - (F ? 1.4 : 0.3) + sk, cx + tw / 2 + (F ? 1.4 : 0.3) + sk, st);
  if (st.apron && !back) for (let y = waist + 1; y < hem - 1; y++) { R(cx - 2, y, 4, 1, P.linen[3]); R(cx - 2, y, 1, 1, P.linen[4]); R(cx + 1, y, 1, 1, P.linen[2]); }
  for (let y = top; y <= waist; y++) { const j = y - top, w = j === 0 ? tw - 2 : y > waist - 3 && !kid ? tw - (F ? 1 : 1) : tw; cloth(S, cx - w / 2 + (w % 2 ? 0.5 : 0), y, w, j < 2 ? 4 : y > waist - 2 ? 2 : 3); }
  R(x0 + 1, waist, tw - 2, 1, P.belt[3]); if (!back) R(cx - 1, waist, 2, 1, GOLD[4]);
  if (!back) { R(cx - 1, top, 2, 1, P.skin[2]); R(cx - 2, top, 1, 1, P.linen[4]); R(cx + 1, top, 1, 1, P.linen[4]); R(cx - 1, top + 1, 2, 1, F ? P.linen[3] : P.skin[2]); if (!kid && !F) R(cx - 1, top + 2, 1, 1, P.linen[2]); }
  // brazos: manga hasta el codo, antebrazo y mano
  const aH = Math.round(B.arm), aw = kid ? 1 : 2, carry = (o.load === 'posy' || o.load?.startsWith('alms') || o.load === 'grass' || o.load === 'sheaf' || o.load === 'snow' || o.load === 'orb' || o.load === 'melt' || o.load === 'slab' || o.load === 'dead' || o.hold) && !back;
  for (const i of [0, 1]) {
    const x = i ? cx + Math.ceil(tw / 2) - (F && !kid ? 0 : 0) : cx - Math.ceil(tw / 2) - aw, y = top + 1 + (i ? -aL : aL), sl = Math.round(aH * 0.5);
    if (carry) { R(x, y, aw, sl, S[2]); continue; }
    if (o.flag && !i === !back) { const d = back ? 1 : -1, X = cx + d * Math.ceil(tw / 2); armTo(P, B, X, top + 2, q.s.pole.x + 1, top + 4); continue; }   // la mano derecha, abierta al costado, con la vara
    if (o.tied) { R(x, top + 1, aw, sl + 1, S[3]); R(x, top + 1, aw, 1, S[4]); if (!back) for (let k = 0; k <= 3; k++) R(Math.round(x + (cx - 1 + i - x) * k / 3), top + 1 + sl + Math.round((waist - 2 - top - sl) * k / 3), aw, 2, P.skin[i ? 2 : 3]); continue; }
    if (kick) {                                                            // la manga para arriba y la mano abierta, una más alta que la otra
      const X = x + (i ? 1 : -1), Y = y + 1 - (((kick + i) & 1) ? 1 : 0);
      R(x, y, aw, 2, S[3]); R(X, Y - sl, aw, sl + 1, S[3]); R(X, Y - sl, 1, sl, S[4]); R(X + (i ? 1 : -1), Y - aH, aw, aH - sl, P.skin[3]); R(X + (i ? 1 : -1), Y - aH, aw, 1, P.skin[4]);
      continue;
    }
    R(x, y, aw, sl + 1, S[3]); R(x, y, aw, 1, S[4]); R(i ? x + aw - 1 : x, y + 1, 1, sl, S[2]);
    R(x, y + sl + 1, aw, aH - sl, P.skin[3]); R(i ? x + aw - 1 : x, y + sl + 1, 1, aH - sl, P.skin[2]); R(x, y + aH, aw, 1, P.skin[4]); if (P.stain && !i === !back) { R(x, y + aH - 1, aw, 1, P.stain[3]); R(x, y + aH, aw, 1, P.stain[4]); }   // la mano que mató al unicornio
  }
  if (o.load === 'bucket') bucket(back ? cx - Math.ceil(tw / 2) - 1 : cx + Math.ceil(tw / 2) + 1, top + aH);
  if (o.tied && !back) { R(cx - 2, waist - 1, 4, 2, P.skin[3]); R(cx - 2, waist - 2, 4, 2, ROPE[1]); R(cx - 2, waist - 2, 4, 1, ROPE[0]); }
  if (carry && o.hold) HELD.front(o.hold, P, B, cx, top, false);
  else if (carry) { o.load === 'dead' ? fallen(cx - (o.shroud?.[1] ? 8 : 13), top + 5, o.shroud?.[1] ? 16 : 26, o.shroud) : o.load === 'slab' ? slab(cx, top + 5) : o.load === 'melt' ? molten(cx, top + 3) : o.load === 'orb' ? (o.look?.race === 'elf' ? dew : orb)(cx, top + 4) : o.load === 'snow' ? snowBlock(cx, top + 2) : o.load === 'posy' ? posy(cx, top + 5) : o.load?.startsWith('alms') ? alms(cx, top + 5, o.load.slice(5)) : o.load === 'sheaf' ? sheaf(cx, top + 6) : grass(cx, top + 6, 10); R(cx - 4, top + 6, 3, 2, P.skin[3]); R(cx + 1, top + 6, 3, 2, P.skin[3]); }
  if (st.nea && !kid) fur(cx - tw / 2 - 1, top - 1, tw + 2, st.id);
  if (st.orc && !kid) { fur(cx - tw / 2 - 2, top - 1, tw + 4, st.id); if (!back && !F) { R(cx - 1, top + 2, 1, 1, '#efe6cc'); R(cx + 1, top + 2, 1, 1, '#efe6cc'); } }
  if (o.shield && back && !o.load) shieldFace(cx, top + 6, o.shield);
  if (o.bow && back && !o.load && o.arms !== 'crossbow') {                                           // de espaldas: el arco cruzado, de un hombro a la cadera, y el carcaj
    for (let j = -7; j <= 7; j++) { const v = j / 7, k = (1 - v * v) * 2.4; R(Math.round(cx - 0.5 + j * 0.55 - k), Math.round(top + 5 + j * 0.8 + k * 0.6), 1, 1, BOWW[j < -1 ? 4 : 2]); }
    R(cx + 1, top + 1, 2, 7, P2[2]); R(cx + 1, top + 1, 1, 7, P2[3]); R(cx + 1, top - 1, 1, 2, '#f4f1ea'); R(cx + 2, top, 1, 1, '#c8503e');
  }
  if (o.load === 'pack' && back) { pack(cx + 1, top + 1); }
  if (o.load === 'game') game(cx - 2, top - 1, o);
  if (o.bag && !o.load) {
    const s = back ? -1 : 1;
    if (o.bag.bunch) bunch(cx - (back ? -3 : 5), top - 2);
    if (o.bag.basket || !o.bag.bunch) (o.bag.basket ? basket : bag)(o.bag, cx + s * (tw / 2 + (o.bag.basket ? 1 : 0)), hipY, cx - s * (tw / 2 - 1), top + 1);
  }
  if (o.sword) back ? sword(cx + 4, waist) : sword(cx + tw / 2 + 2, waist);
  if (o.arms && !o.load && !q.held) ARMS.front(o.arms, P, cx - tw / 2 - 2, cx + tw / 2 + 1, top + aH - aL, back);
  if (q.spear) { const sx = cx + tw / 2 + 1, sy = top + aH - aL; spearAt(sx, sy, -PI / 2, 17, 8); hand(P, sx + 1, sy); }
  const hy = B.headY + bob + tired + B.stoop;
  if (!B.kid) R(cx - 1, top - 1, 2, 1, P.skin[2]);
  face(P, st, o, back ? 'up' : 'down', cx - 4, hy, { bl: q.bl, lookX: q.lookX, up: q.lookUp > 0.5 ? 1 : 0 });
  if (F && st.hair === 'bun') { const C = P.face; if (back) { R(cx - 2, hy + 1, 4, 4, C.h); R(cx - 1, hy, 2, 1, C.H); R(cx - 2, hy + 1, 3, 1, C.H); R(cx - 2, hy + 4, 4, 1, C.G); } else bunTop(P, cx, hy); }
  else if (F) lock(P, st, kid, cx, hy, !back, true);
}
// El pelo largo de frente (dos mechones que caen a los costados, o la trenza sobre un hombro) y de espaldas (toda la melena).
function lock(P, st, kid, cx, hy, front, over = false) {
  const C = P.face, n = kid ? 4 : 6, y0 = hy + (kid ? 6 : 8);
  if (front && !over) return;
  if (st.hair === 'braid') {
    const x = front ? cx + 2 : cx - 1;
    for (let j = 0; j < n + 1; j++) { R(x, y0 + j, 2, 1, j % 2 ? C.g : C.h); if (j % 2 === 0) R(x + (j % 4 ? 1 : 0), y0 + j, 1, 1, C.H); }
    R(x, y0 + n, 2, 1, '#c8503e'); R(x, y0 + n + 1, 2, 1, C.g);
    return;
  }
  if (front) { for (const i of [0, 1]) { const x = i ? cx + 3 : cx - 5; for (let j = -2; j < n - 1; j++) { R(x, y0 + j, 2, 1, C.h); R(i ? x + 1 : x, y0 + j, 1, 1, C.g); } R(i ? x : x + 1, y0 + n - 1, 1, 1, C.g); } return; }
  for (let j = 0; j < n; j++) { const e = j > n - 2 ? 1 : 0; for (let i = e; i < 8 - e; i++) R(cx - 4 + i, y0 + j, 1, 1, i === 0 || i === 7 ? C.G : (i * 3 + (j >> 1)) % 5 === 0 || j === n - 1 ? C.g : C.h); }
}
